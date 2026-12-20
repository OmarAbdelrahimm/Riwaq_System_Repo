#!/usr/bin/env python3
"""POPOST_ASR_CMD adapter: local faster-whisper (Whisper-small, CTranslate2 int8) for Popost.

Popost calls:   <cmd> <audio.wav> <out.json> [language]
It must write:  {"language": "ar", "words": [{"text", "start", "end", "confidence"}]}  (seconds)

Why this exists: popost.ai (hosted transcription) and the GitHub release assets that `popost video transcriber prepare`
downloads are not reachable from this sandbox. The Whisper-small weights come from npm instead
(@skillninja/shortmovie-telop-model-p0..p3, MIT, sha256 checked by scripts/setup_media_tools.sh) — the same model used
for the E3 v4.2 splice audit. It is a second "ear" for words and timestamps, not a substitute for listening.

Env: POPOST_WHISPER_MODEL (default /tmp/whisper-small), POPOST_TOOL_THREADS (Popost sets it), POPOST_WHISPER_BEAM (5).
"""
import json
import os
import sys


def main() -> int:
    if len(sys.argv) < 3:
        print("usage: popost_asr_whisper.py <audio.wav> <out.json> [language]", file=sys.stderr)
        return 2
    audio, out = sys.argv[1], sys.argv[2]
    lang = sys.argv[3] if len(sys.argv) > 3 and sys.argv[3] else None

    from faster_whisper import WhisperModel

    model = WhisperModel(
        os.environ.get("POPOST_WHISPER_MODEL", "/tmp/whisper-small"),
        device="cpu",
        compute_type="int8",
        cpu_threads=int(os.environ.get("POPOST_TOOL_THREADS", "2")),
    )
    segments, info = model.transcribe(
        audio,
        language=lang,
        word_timestamps=True,
        beam_size=int(os.environ.get("POPOST_WHISPER_BEAM", "5")),
        vad_filter=False,
        condition_on_previous_text=False,
    )
    words = []
    for seg in segments:
        for w in seg.words or []:
            text = w.word
            if not text.strip():
                continue
            words.append({
                "text": text,
                "start": round(float(w.start), 3),
                "end": round(float(max(w.end, w.start)), 3),
                "confidence": round(float(w.probability), 3),
            })
    with open(out, "w", encoding="utf-8") as f:
        json.dump({"language": lang or info.language, "words": words}, f, ensure_ascii=False)
    print(f"{len(words)} words, language {lang or info.language} ({info.language_probability:.2f})", file=sys.stderr)
    return 0


if __name__ == "__main__":
    sys.exit(main())
