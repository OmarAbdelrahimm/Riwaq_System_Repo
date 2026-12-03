# اختبار قابل للتكرار — مثال تعليمي وليس لقطة نهائية

## المتطلبات
Blender 4.2 LTS كامل من المصدر الرسمي مع مكتبات نظام رسمية، أو `bpy==4.2.23` يعمل داخل Python 3.11. لا يثبت النموذج نافذة Blender التفاعلية أو GPU. FFmpeg اختياري للترميز. الأوامر من جذر المستودع. وحدات Blender في المثال تقريبًا بالمتر؛ الزوايا راديان.

```bash
python3 .agents/skills/riwaq-blender-cinema/tools/test_validate.py
python3 .agents/skills/riwaq-blender-cinema/tools/validate.py .agents/skills/riwaq-blender-cinema/examples/shots.json
OUT_DIR=/tmp/riwaq-course RENDER_MODE=stills SAMPLES=8 \
  blender -b --factory-startup --disable-autoexec --python-exit-code 1 \
  --python "$PWD/.agents/skills/riwaq-blender-cinema/examples/build_demo.py"
```

بديل `bpy` المُثبت في venv النظام (لا تخلط مكتبات Python غير المتوافقة):

```bash
OUT_DIR=/tmp/riwaq-course RENDER_MODE=stills SAMPLES=8 python3 -u .agents/skills/riwaq-blender-cinema/examples/build_demo.py
```

في sandbox التجريبي لهذه الجلسة فقط، جرى استخدام `PYTHONPATH=/tmp/hans-bpy LD_LIBRARY_PATH=/tmp/hans-blender-libs OMP_NUM_THREADS=2` قبل `python3`. هذه المجلدات مؤقتة، ومكتبات GL من مصدر غير رسمي لم تدقق أمنيًا. انظر `references/ENVIRONMENT.md`. لتبديل manifest عبر `SHOT_SPEC=/path/shots.json`. القيم الصحيحة لـ `RENDER_MODE`: `none` ملفات فقط؛ `stills` 3 إطارات لكل لقطة؛ `all` جميع إطارات كل لقطة. تتحقق الأداة من جدول نصف مفتوح متصل، أسماء ASCII آمنة، أبعاد زوجية، وعدسات موجبة. لا تخلط المخرجات القديمة والجديدة في مجلد واحد.

الناتج `SH010.blend`, `SH020.blend`, مجلد إطار لكل لقطة و`timeline.json`. كل ملف Blender يبدأ من الإطار 1 وينتهي عند duration؛ جدول المونتاج 0-based ويبدأ SH020 بعد SH010 بلا تداخل. التنقل وإخراج stills قابل للاختبار؛ تشغيل واجهة GUI/Rigging/Remotion غير مضمن.

لرندر جميع إطارات SH010 من ملف موجود بـ Blender CLI، اضبط output بعد تحميل الملف، ثم `-a` **آخرًا** (الأوامر من صفحة CLI في المصادر):

```bash
mkdir -p /tmp/riwaq-course/all_sh010
blender -b --disable-autoexec /tmp/riwaq-course/SH010.blend \
  -o '/tmp/riwaq-course/all_sh010/####' -F PNG -s 1 -e 16 -a
ffmpeg -framerate 30 -start_number 1 -i '/tmp/riwaq-course/all_sh010/%04d.png' \
  -c:v libx264 -crf 17 -pix_fmt yuv420p -movflags +faststart /tmp/riwaq-course/SH010-silent.mp4
```
هذا المثال صامت. فحصك الفعلي لـ frame count، استمرارية الملفات والتشغيل مهم؛ FFmpeg قد يخرج عند أول ملف مفقود. لا تستخدم `-shortest` لتقصير صوت أصلي دون قصد. نموذج الإطارات مفيد لتجريب الكاميرا والإضاءة، لا بديلًا عن أداء شخصيات.

## فحص rig مستورد دون تغيير الملف

```bash
ASSET_GLB=/path/to/trusted-model.glb python3 .agents/skills/riwaq-blender-cinema/examples/inspect_glb.py
```
يفحص أسماء العظام وأنماط الدوران والـmeshes وارتباطات Armature وactions ويطبع JSON. هو ليس فحص أمني أو ترخيص أو جودة skinning، ولا يصدر الأصل. يعمل تحت `bpy` داخل Python أو عبر Blender `--python` مع ضبط `ASSET_GLB`؛ لا تفتح الأصل المجهول كملف موثوق. اختبرنا القراءة على الحصان السابق: 42 عظمة، mesh فيها 1903 vertex و42 vertex group، وaction؛ ليس إثباتًا لصلاحية الأداء أو صحة الرخصة.
