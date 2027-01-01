"""Merge the four original chapter WAVs into one narration master.

Order: ch1, ch2, ch3, then ch4+5 split at the middle of the pause 75.58-76.63 s
(between "طب والقطر؟" and "بعد الحرب المنطقة اتقسمت").
The only change to the audio: PAUSE seconds of digital silence at the three joins
that had no gap (chapter 1->2, 2->3, 3->4). Everything else is copied sample for sample.

Usage: python pilot/asr/merge_narration.py <source_dir> <out_dir>
Writes <out_dir>/ruwaq-full-narration.wav and <out_dir>/chapter_map.json
"""
import json
import os
import sys
import wave

PAUSE = 0.6          # seconds of silence inserted at each chapter join
SPLIT = 76.10        # middle of the 75.58-76.63 s pause inside ch4+5
FILES = ["الفصل الاول.wav", "الفصل الثاني.wav", "الفصل الثالث.wav", "الفصل الرابع والخامس.wav"]


def main(src, out):
    os.makedirs(out, exist_ok=True)
    params, parts = None, []   # parts: (label, bytes)
    for name in FILES:
        w = wave.open(os.path.join(src, name), "rb")
        p = w.getparams()
        data = w.readframes(p.nframes)
        w.close()
        if params is None:
            params = p
        assert (p.nchannels, p.sampwidth, p.framerate) == (params.nchannels, params.sampwidth, params.framerate)
        if "الرابع" in name:
            nb = p.sampwidth * p.nchannels
            cut = int(round(SPLIT * p.framerate)) * nb
            parts.append(("ch4", data[:cut]))
            parts.append(("ch5", data[cut:]))
        else:
            parts.append((name, data))
    nb = params.sampwidth * params.nchannels
    silence = b"\x00" * int(round(PAUSE * params.framerate)) * nb
    chunks, chapters, t = [], [], 0.0
    names = ["ch1", "ch2", "ch3", "ch4", "ch5"]
    for i, (label, data) in enumerate(parts):
        if i in (1, 2, 3):        # joins ch1->ch2, ch2->ch3, ch3->ch4 (ch4->ch5 is the natural pause)
            chunks.append(silence)
            t += PAUSE
        d = len(data) / nb / params.framerate
        chapters.append({"part": names[i], "source": label, "start": round(t, 3), "end": round(t + d, 3)})
        chunks.append(data)
        t += d
    out_wav = os.path.join(out, "ruwaq-full-narration.wav")
    w = wave.open(out_wav, "wb")
    w.setparams(params)
    w.writeframes(b"".join(chunks))
    w.close()
    json.dump(chapters, open(os.path.join(out, "chapter_map.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    for c in chapters:
        print(c["part"], c["start"], c["end"])
    print("total", round(t, 3), "->", out_wav)


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
