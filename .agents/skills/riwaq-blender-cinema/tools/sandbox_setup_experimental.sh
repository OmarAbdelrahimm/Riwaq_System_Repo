#!/usr/bin/env bash
# Experimental headless bpy bootstrap for the Arena Debian 12 environment.
# X/GL libs are third-party mirror binaries, NOT official distro packages.
# Prefer verified native OS libraries outside this isolated sandbox.
set -euo pipefail
base=${BLENDER_RUNTIME_DIR:-/tmp/hans-blender}
mkdir -p "$base/python" "$base/opencv" "$base/lib"
python3 -m pip install --target "$base/python" 'bpy==4.2.23'
python3 -m pip install --target "$base/opencv" --no-deps 'opencv-python==4.11.0.86'
repo='repos/eXtern-OS/eXternOS-Base/contents/squashfs-root/usr/lib/x86_64-linux-gnu'
rev=ec0e026a2b09225b5a85369c3627aedaf6dc2a5f
while read -r sha file; do
 gh api "$repo/$file?ref=$rev" --jq .content | base64 -d > "$base/lib/$file"
 echo "$sha  $base/lib/$file" | sha256sum -c -
done <<'SUMS'
9d5d5b0e7691fb158c535d892ceb3efb18101f906bb389ebff3299884a9415c9 libGL.so.1.0.0
49014a53a095e06895628bffb5530dae963ccdc803f8752d587d77e08e793f01 libGLX.so.0.0.0
2ac91fdda3fd504f2368855bb15d9f5a14ed66a3966774c3eb8965bb8e6af7ba libGLdispatch.so.0.0.0
c06648502add0e968228fcd8906da1a8793efc00a3ca07bc3aac158452e742e9 libICE.so.6.3.0
5d5045a70d2150dd59711ce63f3063bbfb46255488aa2b28ba285ebda7f3739f libSM.so.6.0.1
0331d2c2593544d480e9f0e3451ecb752a0507efdb45e977dd7fe19a90bd680c libXfixes.so.3.1.0
a2e3ace85f64773b4de5c99b5cc1ac338f7b7228b1fb2e7f35924c7beba54bb1 libXi.so.6.1.0
cc7418b319483ce6cf9d0cd704c125690d61dd2093dc395ceaa2139291d079cb libXrender.so.1.3.0
f410f7be922d1f4e1f8b43d569702a88c04b525cfaab5c74b151a0e1c7d36bd0 libXxf86vm.so.1.0.0
SUMS
cd "$base/lib"
for pair in 'libGL.so.1.0.0 libGL.so.1' 'libGLX.so.0.0.0 libGLX.so.0' 'libGLdispatch.so.0.0.0 libGLdispatch.so.0' 'libICE.so.6.3.0 libICE.so.6' 'libSM.so.6.0.1 libSM.so.6' 'libXfixes.so.3.1.0 libXfixes.so.3' 'libXi.so.6.1.0 libXi.so.6' 'libXrender.so.1.3.0 libXrender.so.1' 'libXxf86vm.so.1.0.0 libXxf86vm.so.1'; do set -- $pair; ln -sf "$1" "$2"; done
echo "1fcb38a646bd1ce1daaf682ad29b72e65bfdf67a06335b278f8e99d0b7530212  $base/opencv/opencv_python.libs/libxkbcommon-71ae2972.so.0.0.0" | sha256sum -c -
ln -sf "$base/opencv/opencv_python.libs/libxkbcommon-71ae2972.so.0.0.0" libxkbcommon.so.0
PYTHONPATH="$base/python" LD_LIBRARY_PATH="$base/lib" python3 -c 'import bpy; print("Headless Blender bpy",bpy.app.version_string)'
