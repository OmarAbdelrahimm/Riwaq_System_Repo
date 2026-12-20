#!/usr/bin/env bash
# Install / restore Popost (https://github.com/PopostAI/popost, npm "popost") in this sandbox.
# Owner request 2026-12-20. Idempotent: safe to re-run after a sandbox reset (which wipes /tmp and global npm).
#
#   bash scripts/setup_popost.sh      then in every shell:   . /tmp/popost-env.sh
#
# What it does:
#   1. npm install -g popost@4.6.31 (pinned; auto-update off) + `popost install` (Skill → ~/.agents/skills/popost)
#   2. ffmpeg via imageio-ffmpeg (/tmp/ffmpeg) and headless Chromium from npm @sparticuz/chromium (/tmp/chromium)
#   3. a Chromium wrapper (/tmp/chrome-wrap: libs + --no-sandbox) and fontconfig with Arabic system fonts
#      (Popost's own font library has Latin and Chinese only; Arabic text otherwise renders as boxes)
#   4. `popost video doctor`
# Limits of this sandbox: popost.ai is not reachable, so link parsing, login, cloud generation/TTS/transcription and
# `popost link platforms` fail; local projects, rendering, measure/compare/look work. Social links cannot be downloaded
# here either: give Popost a local video file.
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

cat > /tmp/chrome-wrap <<'EOF'
#!/bin/bash
export LD_LIBRARY_PATH=/tmp/al/lib:/tmp${LD_LIBRARY_PATH:+:$LD_LIBRARY_PATH}
export FONTCONFIG_FILE=/tmp/fonts.conf
exec /tmp/chromium --no-sandbox --disable-dev-shm-usage --no-zygote "$@"
EOF
chmod +x /tmp/chrome-wrap
cat > /tmp/popost-env.sh <<'EOF'
export POPOST_NO_AUTO_UPDATE=1
export POPOST_FFMPEG=/tmp/ffmpeg
export POPOST_CHROME=/tmp/chrome-wrap
export PATH=/tmp/fakebin:$PATH
EOF
. /tmp/popost-env.sh
(cd /tmp && popost video doctor)
