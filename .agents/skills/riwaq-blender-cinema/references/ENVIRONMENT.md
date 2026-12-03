# بيئة الاختبار وإعادة الإعداد

## المثبت والمجرب
- `bpy==4.2.23` من PyPI، Python 3.11، Cycles CPU في sandbox Linux. هذا مكون Blender البرمجي headless، لا يثبت توفر تطبيق GUI أو GPU. ليست نسخة نظام دائمة.
- فُقدت مكتبات X/GL في النظام. جربنا بيئة مؤقتة فيها مكتبات ELF من `eXtern-OS/eXternOS-Base` على GitHub عند `ec0e026a2b09225b5a85369c3627aedaf6dc2a5f`، و`libxkbcommon` المضمّن في wheel `opencv-python==4.11.0.86` من PyPI. **مصدر غير رسمي، لم يُدقَّق أمنيًا**؛ لا تنقله إلى إنتاج أو جهاز المستخدم. بصمات الملفات تُثبت التطابق مع ما جرى اختباره فقط، لا الأصالة. الأولوية لمكتبات التوزيعة الموثوقة وحزمة Blender الرسمية.
- `tools/sandbox_setup_experimental.sh` يعيد إنشاء fallback في `/tmp/hans-blender` افتراضيًا أو `BLENDER_RUNTIME_DIR`، ويستخدم `gh`, `pip`, TLS الافتراضي وhash لكل binary. اختبرناه منفصلًا في `/tmp/riwaq-blender-repro` وأكمل import لـ bpy 4.2.23؛ هذه ليست بيئة رسمية أو audit. النسخ المؤقتة لا تصمد بالضرورة بعد انتهاء sandbox. تجنب أي تنفيذ للأصل المجهول أو تحميل scripts تلقائيًا. لا تستخدم wheel آخر عشوائيًا للحصول على `.so`.
- البنية المؤقتة الناتجة: `PYTHONPATH=$base/python LD_LIBRARY_PATH=$base/lib OMP_NUM_THREADS=2 python3 ...`. عند غياب هذه المكتبات افتح error log وافحص `ldd`؛ لا توقف TLS/تغير proxy أو تنزل executable مجهولًا. أي منصة أو بنية جهاز أخرى قد تحتاج تبعيات رسمية مختلفة.
- FFmpeg عبر `imageio-ffmpeg` في `/tmp/riwaq-video`; Node/Chromium/Playwright مسارات مؤقتة ومعلوماتها في `scripts/chromium/README.md` إن توفرت. ليست جزءًا من المهارة ولا تدّعي أن أجهزة أخرى مجهزة؛ لكل أداة تثبيت معزول وتراخيص خاصة. لا تُضمّن MP3 أو Blender أو مكتبات ELF أو أصول كبيرة في Git.

## تحقق قابل للتكرار
اتبع `examples/README.md`، ولا تستخدم fallback إلا في sandbox مقبول للمخاطر وبعد مراجعة. لتثبيت بيئة موثوقة استخدم Blender الرسمي مع اعتماديات نظام موثوقة وفق إرشادات Blender/التوزيعة. البرنامج المثبت لا يغني عن قياس الوقت/الذاكرة والجودة الفعلية لكل إنتاج.
