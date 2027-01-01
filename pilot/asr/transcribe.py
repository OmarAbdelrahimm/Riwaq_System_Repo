"""Transcribe every audio file in pilot/asr/input with faster-whisper.

Outputs (pilot/asr/output/<name>.*):
  <name>.words.json     word-level timestamps + probabilities
  <name>.words.srt      one SRT cue per word (timing from the audio)
  <name>.segments.srt   one SRT cue per segment
  <name>.txt            plain transcript (reference only; the script is the authority)

Usage: python pilot/asr/transcribe.py [file ...]
"""
import glob
import json
import os
import sys

from faster_whisper import WhisperModel

MODEL_NAME = os.environ.get("ASR_MODEL", "medium")
IN_DIR = "pilot/asr/input"
OUT_DIR = "pilot/asr/output"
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


def main(files):
    os.makedirs(OUT_DIR, exist_ok=True)
    model = WhisperModel(MODEL_NAME, device="cpu", compute_type="int8")
    for path in files:
        name = os.path.splitext(os.path.basename(path))[0]
        segments_iter, info = model.transcribe(
            path,
            language="ar",
            word_timestamps=True,
            beam_size=5,
            vad_filter=False,
            condition_on_previous_text=False,
        )
        segments, words = [], []
        for seg in segments_iter:  # generator: consume fully
            segments.append({"start": round(seg.start, 3), "end": round(seg.end, 3), "text": seg.text.strip()})
            for w in seg.words or []:
                token = w.word.strip()
                if not token:
                    continue
                words.append({
                    "word": token,
                    "start": round(w.start, 3),
                    "end": round(w.end, 3),
                    "prob": round(w.probability, 3),
                })
        result = {
            "file": os.path.basename(path),
            "model": MODEL_NAME,
            "language": info.language,
            "language_probability": round(info.language_probability, 3),
            "duration": round(info.duration, 3),
            "words": words,
            "segments": segments,
        }
        with open(os.path.join(OUT_DIR, f"{name}.words.json"), "w", encoding="utf-8") as f:
            json.dump(result, f, ensure_ascii=False, indent=2)
        write_srt(os.path.join(OUT_DIR, f"{name}.words.srt"),
                  [(w["start"], w["end"], w["word"]) for w in words])
        write_srt(os.path.join(OUT_DIR, f"{name}.segments.srt"),
                  [(s["start"], s["end"], s["text"]) for s in segments])
        with open(os.path.join(OUT_DIR, f"{name}.txt"), "w", encoding="utf-8") as f:
            f.write(" ".join(w["word"] for w in words) + "\n")
        print(f"{name}: {len(words)} words, {info.duration:.2f}s, lang={info.language}")


if __name__ == "__main__":
    targets = sys.argv[1:] or sorted(
        p for p in glob.glob(os.path.join(IN_DIR, "*")) if p.lower().endswith(AUDIO_EXT)
    )
    if not targets:
        sys.exit("no audio files found in " + IN_DIR)
    main(targets)
