#!/usr/bin/env bash
set -euo pipefail
base=${HANS_ASR_DIR:-/tmp/hans-asr}
mkdir -p "$base/model"
npm install --prefix "$base" --ignore-scripts --no-audit --no-fund @skillninja/shortmovie-telop-model-p0@1.0.0 @skillninja/shortmovie-telop-model-p1@1.0.0 @skillninja/shortmovie-telop-model-p2@1.0.0 @skillninja/shortmovie-telop-model-p3@1.0.0
for n in 0 1 2 3; do cat "$base/node_modules/@skillninja/shortmovie-telop-model-p$n/model.bin.part$n"; done > "$base/model/model.bin"
echo 'ca732cb1379efc49417d028465f543d83a39de2c61f3027678de103dc404ce73  '"$base/model/model.bin" | sha256sum -c -
cp "$base/node_modules/@skillninja/shortmovie-telop-model-p0/"{config.json,tokenizer.json,vocabulary.json,preprocessor_config.json} "$base/model/"
python3 -m pip install --target "$base/python" 'faster-whisper==1.1.1' requests
printf 'Run: PYTHONPATH="%s/python" python3 scripts/hans_asr/transcribe.py --model "%s/model" --audio <path> --out <output.json>\n' "$base" "$base"
