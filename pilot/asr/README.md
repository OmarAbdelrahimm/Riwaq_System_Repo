# ASR pilot: تفريغ صوتي بتوقيت الكلمات

أداة ثابتة تشتغل على GitHub Actions، وبتطلّع توقيت كل كلمة من الصوت، وبتقارن التفريغ بالسكربت المعتمد.

## القواعد
- **النص المعتمد هو السكربت** (`pilot/asr/reference/script_section3.txt`، وهو القسم [3] من `ruwaq-hejaz-voiceover.txt`). التفريغ بيستخدم للتوقيت بس.
- الكابشن يتبني من نص السكربت، مش من التفريغ.
- الموديل: `faster-whisper` على CPU، نموذج `medium` (int8)، `language=ar`، `word_timestamps=True`.

## التشغيل
1. ارفع ملف الصوت (mp3 أو wav) داخل `pilot/asr/input/` على الفرع `arena/ddd1621f-riwaq-system-repo`، وعمل push.
   أو من تبويب **Actions → ASR pilot → Run workflow**.
2. الـworkflow بيشتغل تلقائياً ويعمل commit للنتائج في `pilot/asr/output/`.
3. اقرأ `pilot/asr/output/<اسم الملف>.compare.md` الأول: فيه أرقام المقارنة وكل بند مشكوك فيه بتوقيته.

## الملفات الناتجة (`pilot/asr/output/`)
| الملف | المحتوى |
|---|---|
| `<name>.words.json` | كل كلمة بتوقيتها (`start`, `end`) واحتمال صحتها (`prob`) |
| `<name>.words.srt` | SRT كل كلمة في cue لوحدها (للمراجعة) |
| `<name>.segments.srt` | SRT على مستوى الجملة |
| `<name>.txt` | التفريغ الخام (للمرجعية فقط) |
| `<name>.compare.md` | **بنود المراجعة**: كلمات ناقصة، أو مختلفة، أو زيادة، أو ثقة منخفضة |
| `<name>.compare.json` | نفس المقارنة بصيغة JSON مع العدادات |
| `<name>.aligned.json` | كل كلمة من السكربت بتوقيتها، والمصدر (`asr` أو `interpolated`) |
| `<name>.aligned.srt` | SRT مبني على كلمات السكربت (الأساس للكابشن) |

## معنى البنود في `compare.md`
- **تفريغ بثقة منخفضة**: الكلمة اتطابقت مع السكربت بس احتمال التفريغ أقل من 0.6.
- **كلمة مختلفة في التفريغ**: الصوت قال كلمة غير اللي في السكربت في نفس المكان.
- **كلمة من السكربت مش ملقاها في الصوت**: ممكن يكون الراوي حذفها، أو التفريغ فاتها. التوقيت هنا مقدّر (بين جارتين).
- **كلمة في الصوت مش في السكربت**: زيادة في الصوت.
- **after_audio** في العدادات: كلمات السكربت اللي بعد آخر كلمة في الملف. دي مش خطأ، والملف بيغطي جزء بس.

## حدود معروفة
- توقيت Whisper للكلمات ممكن يبعد عن الحقيقي بحوالي 0.1–0.3 ثانية. لو الكابشن محتاج دقة أعلى، راجعه على الفيديو قبل الاعتماد.
- الموديل بيتعامل مع اللهجة المصرية بدرجات متفاوتة، فالكلمات المختلفة في الكتابة (مثلاً "اتقسم" / "اتقسّم") بتتعالج بتطبيع الحروف والتشكيل، لكن فروق النطق الحقيقية هتظهر في `compare.md`.
- ملاحظة: مقارنة الكلمات بتتعمل على النص المطبّع (من غير تشكيل وعلامات ترقيم)، فالفرق في الرسم مش بيتعد خطأ.

## تشغيل محلي (اختياري)
```bash
pip install -r pilot/asr/requirements.txt
python pilot/asr/transcribe.py pilot/asr/input/<file>.mp3
python pilot/asr/compare.py pilot/asr/output/<file>.words.json
```

## Full narration run (Riwaq EP1, four chapter files)

1. `merge_narration.py <google_drive dir> <out dir>`: merges the four original WAVs in order, splits ch4+5 at the pause 75.58–76.63 s (middle = 76.10 s), inserts 0.6 s of digital silence at the three joins that had no gap (the only audio change). Output: `ruwaq-full-narration.wav` + `chapter_map.json` (copied to `reference/`).
2. Encode to mp3 into `input/ruwaq-full-narration.mp3` (push to `pilot/asr/input/` triggers the workflow).
3. `make_cuts.py input/ruwaq-full-narration.mp3`: pause-based cuts into `reference/cuts.json` (faster-whisper `clip_timestamps`). Segments: 22–49 s, never cut inside a pause.
4. Workflow runs `transcribe.py` (large-v3, medium) and `compare.py` (large-v3 vs the text of record `reference/script_section3.txt`).
5. `make_listen_list.py` → `output/review/LISTEN_ruwaq-full-narration.md` (listen-only list, spelling variants removed).
6. `storyboard_timing.py` → `output/review/storyboard_timing.json`; `make_storyboard_md.py` → `output/review/STORYBOARD_ruwaq-ep1_timing.md`.

The medium model is a cross-check only; its word stream is noisier, so it does not drive the listen list.
