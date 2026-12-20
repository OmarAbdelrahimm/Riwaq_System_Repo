#!/usr/bin/env bash
# Install / restore the media toolchain in this sandbox: Popost + Cinetic (owner requests 2026-12-20).
#   Popost  https://github.com/PopostAI/popost  (npm "popost", pinned)      reference analysis, transcript, compare
#   Cinetic https://github.com/Leonxlnx/cinetic (pinned commit, MIT)       motion direction, FX, type, pace, review
# Idempotent: safe to re-run after a sandbox reset (which wipes /tmp, ~/.agents and global npm).
#
#   bash scripts/setup_media_tools.sh      then in every shell:   . /tmp/popost-env.sh
#   Cinetic Studio tools:  cinetic-py ~/.agents/skills/cinetic-studio/scripts/<tool>.py ...
#   Cinetic 2 films:       node ~/.agents/skills/cinetic/kit/scripts/new-film.mjs <dir> --name X   (CINETIC_BROWSER set)
#
# How the two work together on Riwaq: tools/cinetic/README_POPOST_CINETIC.md
#
# What it does:
#   1. npm install -g popost@4.6.31 (pinned; auto-update off) + `popost install` (Skill → ~/.agents/skills/popost)
#   2. ffmpeg via imageio-ffmpeg (/tmp/ffmpeg) and headless Chromium from npm @sparticuz/chromium (/tmp/chromium)
#   3. a Chromium wrapper (/tmp/chrome-wrap: libs + --no-sandbox) and fontconfig with Arabic system fonts
#      (Popost's own font library has Latin and Chinese only; Arabic text otherwise renders as boxes)
#   4. local transcription (Whisper-small, CTranslate2 int8, MIT) as POPOST_ASR_CMD: faster-whisper from PyPI, weights
#      from npm @skillninja/shortmovie-telop-model-p0..p3 (sha256 checked) -> /tmp/whisper-small; adapter
#      scripts/popost_asr_whisper.py. Needed because `popost video transcriber prepare` downloads from GitHub release
#      assets (objects.githubusercontent.com), which this sandbox blocks.
#   5. Cinetic (skills cinetic-studio + cinetic into ~/.agents/skills) with two Riwaq patches for Arabic
#      (tools/cinetic/*.patch: bidi runs in lettering.py; Arabic-safe Words in the Remotion kit), its Python deps,
#      ffprobe (npm @ffprobe-installer/linux-x64) and a no-op GL/EGL stub (tools/cinetic/glstub.c) so skia-python
#      loads without GPU libraries (CPU raster only).
#   6. `popost video doctor` and Cinetic's own test suite (evals/studio.py)
# Limits of this sandbox (network allowlist: github.com, npm, PyPI only): popost.ai is cut at the TLS handshake, so
# link parsing, login, cloud generation/TTS/transcription and `popost link platforms` fail; local projects, rendering,
# measure/compare/look and local transcription work. Social links cannot be downloaded here either: give a local file.
set -euo pipefail
REPO=$(cd "$(dirname "$0")/.." && pwd)
VER=4.6.31
export NODE_EXTRA_CA_CERTS=/etc/ssl/certs/ca-certificates.crt POPOST_NO_AUTO_UPDATE=1

if [[ "$(popost --version 2>/dev/null)" != "$VER" ]]; then
  npm install -g "popost@$VER" --no-audit --no-fund --loglevel=error
fi
popost install >/dev/null && echo "popost $(popost --version), Skill in ~/.agents/skills/popost"

if [[ ! -x /tmp/ffmpeg ]]; then
  [[ -x /tmp/venv/bin/python ]] || python3 -m venv /tmp/venv
  /tmp/venv/bin/pip install -q imageio-ffmpeg
  ln -sf "$(/tmp/venv/bin/python -c 'import imageio_ffmpeg as f;print(f.get_ffmpeg_exe())')" /tmp/ffmpeg
fi
mkdir -p /tmp/fakebin && ln -sf /tmp/ffmpeg /tmp/fakebin/ffmpeg

if [[ ! -x /tmp/chromium || ! -d /tmp/al/lib ]]; then
  rm -rf /tmp/chr && mkdir -p /tmp/chr && (cd /tmp/chr && npm pack @sparticuz/chromium --silent >/dev/null && tar xzf sparticuz-chromium-*.tgz)
  (cd /tmp/chr/package/bin && node -e '
    const z=require("zlib"),fs=require("fs");
    for (const [s,d] of [["chromium.br","/tmp/chromium"],["al2023.tar.br","/tmp/al2023.tar"],["swiftshader.tar.br","/tmp/swiftshader.tar"],["fonts.tar.br","/tmp/fonts.tar"]])
      fs.writeFileSync(d, z.brotliDecompressSync(fs.readFileSync(s)));')
  chmod +x /tmp/chromium && mkdir -p /tmp/al && tar xf /tmp/al2023.tar -C /tmp/al && tar xf /tmp/swiftshader.tar -C /tmp
  tar xf /tmp/fonts.tar -C /tmp     # /tmp/fonts.conf + /tmp/fonts/Open_Sans
fi
mkdir -p /tmp/fonts/arabic
cp "$REPO"/public/fonts/{Amiri-Regular,Amiri-Bold,IBMPlexSansArabic-Regular,IBMPlexSansArabic-Medium,IBMPlexSansArabic-Bold}.ttf /tmp/fonts/arabic/

WHISPER_SHA=ca732cb1379efc49417d028465f543d83a39de2c61f3027678de103dc404ce73
if [[ "$(sha256sum /tmp/whisper-small/model.bin 2>/dev/null | cut -d' ' -f1)" != "$WHISPER_SHA" ]]; then
  rm -rf /tmp/wsm /tmp/whisper-small && mkdir -p /tmp/wsm /tmp/whisper-small
  for i in 0 1 2 3; do
    (cd /tmp/wsm && npm pack "@skillninja/shortmovie-telop-model-p$i@1.0.0" --silent >/dev/null \
      && mkdir -p "p$i" && tar xzf "skillninja-shortmovie-telop-model-p$i-1.0.0.tgz" -C "p$i")
  done
  cp /tmp/wsm/p0/package/{config.json,preprocessor_config.json,tokenizer.json,vocabulary.json,LICENSE} /tmp/whisper-small/
  cat /tmp/wsm/p0/package/model.bin.part0 /tmp/wsm/p1/package/model.bin.part1 \
      /tmp/wsm/p2/package/model.bin.part2 /tmp/wsm/p3/package/model.bin.part3 > /tmp/whisper-small/model.bin
  rm -rf /tmp/wsm
  [[ "$(sha256sum /tmp/whisper-small/model.bin | cut -d' ' -f1)" == "$WHISPER_SHA" ]] || { echo "whisper sha256 mismatch" >&2; exit 1; }
fi
/tmp/venv/bin/python -c 'import faster_whisper' 2>/dev/null || /tmp/venv/bin/pip install -q faster-whisper
printf '#!/bin/bash\nexec /tmp/venv/bin/python %s/scripts/popost_asr_whisper.py "$@"\n' "$REPO" > /tmp/popost-asr
chmod +x /tmp/popost-asr

cat > /tmp/chrome-wrap <<'EOF'
#!/bin/bash
export LD_LIBRARY_PATH=/tmp/al/lib:/tmp${LD_LIBRARY_PATH:+:$LD_LIBRARY_PATH}
export FONTCONFIG_FILE=/tmp/fonts.conf
exec /tmp/chromium --no-sandbox --disable-dev-shm-usage --no-zygote "$@"
EOF
chmod +x /tmp/chrome-wrap
# ---- Cinetic -------------------------------------------------------------------------------------------------------
CINETIC_COMMIT=3f7836b6b7b49f09c4b9768d8930b1ca8004164b   # 2026-12-19, v3 + Remotion kit 2
[[ -d /tmp/cinetic/.git ]] || git clone -q --depth 1 https://github.com/Leonxlnx/cinetic.git /tmp/cinetic
(cd /tmp/cinetic \
  && { git cat-file -e "$CINETIC_COMMIT^{commit}" 2>/dev/null || git fetch -q --depth 1 origin "$CINETIC_COMMIT"; } \
  && git checkout -q -f "$CINETIC_COMMIT" && git clean -qfdx skills \
  && patch -s -p1 < "$REPO/tools/cinetic/lettering_bidi.patch" \
  && patch -s -p1 < "$REPO/tools/cinetic/kit_type_arabic.patch")
mkdir -p ~/.agents/skills && rm -rf ~/.agents/skills/cinetic-studio ~/.agents/skills/cinetic
cp -r /tmp/cinetic/skills/cinetic-studio /tmp/cinetic/skills/cinetic ~/.agents/skills/
/tmp/venv/bin/python -c 'import numpy, scipy, skia, uharfbuzz, cv2, PIL' 2>/dev/null \
  || /tmp/venv/bin/pip install -q numpy scipy skia-python uharfbuzz opencv-python-headless pillow || true
mkdir -p /tmp/skialib
if [[ ! -f /tmp/skialib/libGL.so.1 ]]; then
  gcc -shared -fPIC -O1 -o /tmp/skialib/libGL.so.1 "$REPO/tools/cinetic/glstub.c" && cp /tmp/skialib/libGL.so.1 /tmp/skialib/libEGL.so.1
fi
if [[ ! -x /tmp/ffprobe ]]; then
  rm -rf /tmp/ffp && mkdir -p /tmp/ffp && (cd /tmp/ffp && npm pack @ffprobe-installer/linux-x64@5.2.0 --silent >/dev/null && tar xzf ffprobe-installer-linux-x64-*.tgz)
  cp /tmp/ffp/package/ffprobe /tmp/ffprobe && chmod +x /tmp/ffprobe
fi
ln -sf /tmp/ffprobe /tmp/fakebin/ffprobe
printf '#!/bin/bash\nexport LD_LIBRARY_PATH=/tmp/skialib${LD_LIBRARY_PATH:+:$LD_LIBRARY_PATH}\nexport PATH=/tmp/fakebin:$PATH\nexec /tmp/venv/bin/python "$@"\n' > /tmp/fakebin/cinetic-py
chmod +x /tmp/fakebin/cinetic-py

cat > /tmp/popost-env.sh <<'EOF'
export POPOST_NO_AUTO_UPDATE=1
export CINETIC_BROWSER=/tmp/chrome-wrap
export CINETIC_GL=swangle
export NODE_EXTRA_CA_CERTS=/etc/ssl/certs/ca-certificates.crt
export POPOST_FFMPEG=/tmp/ffmpeg
export POPOST_CHROME=/tmp/chrome-wrap
export POPOST_ASR_CMD=/tmp/popost-asr
export PATH=/tmp/fakebin:$PATH
EOF
. /tmp/popost-env.sh
(cd /tmp && popost video doctor) | head -c 300; echo
(cd /tmp/cinetic && cinetic-py evals/studio.py 2>&1 | grep -vi fontconfig | tail -1)
