#!/usr/bin/env bash
# Build missing NSS/NSPR libraries and install Chromium + Playwright locally.
# The temporary directory may be wiped by the host; run this script again then.
set -euo pipefail
base="${CHROMIUM_SETUP_DIR:-/tmp/riwaq-chromium}"
nss_rev=8d3f542d585405b9619a22715e78311af4a84a45
nspr_rev=c2ab284e757b7df433211cf20acb12ad6090b33e
mkdir -p "$base"
clone_pinned() {
  local url="$1" dest="$2" rev="$3"
  if [[ ! -d "$dest/.git" ]]; then git clone --no-checkout "$url" "$dest"; fi
  git -C "$dest" fetch --depth=1 origin "$rev"
  git -C "$dest" checkout --detach "$rev"
  [[ "$(git -C "$dest" rev-parse HEAD)" == "$rev" ]]
}
clone_pinned https://github.com/mozilla/nss.git "$base/nss" "$nss_rev"
clone_pinned https://github.com/mozilla/nspr.git "$base/nspr" "$nspr_rev"
# Legacy NSS build; no parallel make because recursive get_objs can corrupt output.
export BUILD_OPT=1 USE_64=1 NSS_DISABLE_GTESTS=1
make -C "$base/nss" build_nspr > "$base/build-nspr.log" 2>&1
make -C "$base/nss" prepare_build > "$base/build-prepare.log" 2>&1
make -C "$base/nss/lib" libs > "$base/build-libs.log" 2>&1
npm install --prefix "$base/node" --no-audit --no-fund playwright@1.65.2 @sparticuz/chromium@158.0.0 three@0.160.1
libdir=$(find "$base/dist" -type f -name libnss3.so -printf '%h\n' -quit)
# NSS output contains symlinks, which -type f does not match: resolve directory from symlink instead.
if [[ -z "$libdir" ]]; then libdir=$(find "$base/dist" -name libnss3.so -printf '%h\n' -quit); fi
[[ -n "$libdir" && -e "$libdir/libnspr4.so" && -e "$libdir/libnssutil3.so" ]]
export LD_LIBRARY_PATH="$libdir${LD_LIBRARY_PATH:+:$LD_LIBRARY_PATH}"
export NODE_PATH="$base/node/node_modules"
printf 'NSS libraries: %s\n' "$libdir"
node "$(dirname "$0")/smoke.cjs"
