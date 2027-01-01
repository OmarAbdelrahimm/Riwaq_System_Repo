"""Transcribe audio in pilot/asr/input with faster-whisper (language=ar, word timestamps).

Runs every model in ASR_MODELS (default: large-v3,medium) so the two can be cross-checked.

Outputs per model: pilot/asr/output/<model>/<name>.{words.json,words.srt,segments.srt,txt}

Usage: python pilot/asr/transcribe.py [file ...]
"""
import gc
import glob
import json
import os
import sys
import time

from faster_whisper import WhisperModel

MODELS = [m.strip() for m in os.environ.get("ASR_MODELS", "large-v3,medium").split(",") if m.strip()]
IN_DIR = "pilot/asr/input"
OUT_ROOT = "pilot/asr/output"
AUDIO_EXT = (".mp3", ".wav", ".m4a", ".flac", ".ogg")


def srt_time(sec: float) -> str:
    ms = int(round(sec * 1000))
    h, ms = divmod(ms, 3600000)
    m, ms = divmod(ms, 60000)
    s, ms = divmod(ms, 1000)
    return f"{h:02}:{m:02}:{s:02},{ms:03}"


def write_srt(path, cues):
    with open(path, "w", encoding="utf-8") as f:
        for i, (start, end, text) in enumerate(cues, 1):
            f.write(f"{i}\n{srt_time(start)} --> {srt_time(end)}\n{text}\n\n")


CUTS_PATH = "pilot/asr/reference/cuts.json"


def cut_points(path):
    """Pause-based segment boundaries from make_cuts.py (empty list if none for this file)."""
    if not os.path.exists(CUTS_PATH):
        return []
    with open(CUTS_PATH, encoding="utf-8") as f:
        cuts = json.load(f)
    if cuts.get("input") != os.path.basename(path):
        return []
    print(f"using {len(cuts['segments'])} pause-based segments from {CUTS_PATH}", flush=True)
    return cuts["clip_timestamps"]


def run_model(model_name, files):
    out_dir = os.path.join(OUT_ROOT, model_name)
    os.makedirs(out_dir, exist_ok=True)
    t0 = time.time()
    model = WhisperModel(model_name, device="cpu", compute_type="int8")
    print(f"[{model_name}] loaded in {time.time() - t0:.0f}s", flush=True)
    for path in files:
        name = os.path.splitext(os.path.basename(path))[0]
        t1 = time.time()
        clips = cut_points(path)
        segments_iter, info = model.transcribe(
            path,
            language="ar",
            word_timestamps=True,
            beam_size=5,
            vad_filter=False,
            condition_on_previous_text=False,
            clip_timestamps=clips if clips else "0",
        )
        segments, words = [], []
        for seg in segments_iter:  # generator: consume fully
            segments.append({"start": round(seg.start, 3), "end": round(seg.end, 3), "text": seg.text.strip()})
            for w in seg.words or []:
                token = w.word.strip()
                if token:
                    words.append({"word": token, "start": round(w.start, 3),
                                  "end": round(w.end, 3), "prob": round(w.probability, 3)})
        result = {
            "file": os.path.basename(path),
            "model": model_name,
            "language": info.language,
            "language_probability": round(info.language_probability, 3),
            "duration": round(info.duration, 3),
            "words": words,
            "segments": segments,
        }
        with open(os.path.join(out_dir, f"{name}.words.json"), "w", encoding="utf-8") as f:
            json.dump(result, f, ensure_ascii=False, indent=2)
        write_srt(os.path.join(out_dir, f"{name}.words.srt"), [(w["start"], w["end"], w["word"]) for w in words])
        write_srt(os.path.join(out_dir, f"{name}.segments.srt"), [(s["start"], s["end"], s["text"]) for s in segments])
        with open(os.path.join(out_dir, f"{name}.txt"), "w", encoding="utf-8") as f:
            f.write(" ".join(w["word"] for w in words) + "\n")
        print(f"[{model_name}] {name}: {len(words)} words, {info.duration:.2f}s audio, "
              f"took {time.time() - t1:.0f}s", flush=True)
    del model
    gc.collect()


def main(files):
    for m in MODELS:
        run_model(m, files)


if __name__ == "__main__":
    targets = sys.argv[1:] or sorted(
        p for p in glob.glob(os.path.join(IN_DIR, "*")) if p.lower().endswith(AUDIO_EXT)
    )
    if not targets:
        sys.exit("no audio files found in " + IN_DIR)
    main(targets)
