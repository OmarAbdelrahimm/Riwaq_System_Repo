# Chromium in the Arena sandbox

On the tested Debian 12 x86_64 sandbox with Node 22, GCC, make, Git and npm,
run from the repository root:

```bash
bash scripts/chromium/setup.sh
```

This builds Mozilla NSS/NSPR from pinned source revisions, installs pinned
Playwright, Sparticuz Chromium and Three.js under `/tmp/riwaq-chromium`, and
runs `smoke.cjs`. It requires network access to GitHub and npm. It does not
modify system packages, disable TLS verification or commit binaries. Build logs
are in that temporary directory. Set `CHROMIUM_SETUP_DIR` before running to
choose another directory; it must allow execution. `/tmp` can be wiped when
the sandbox is refreshed, so rerun the setup after a reset. The Chromium
package itself extracts its executable and SwiftShader files under `/tmp`.

For later shell commands, set paths in each new shell (adjust the setup dir if
changed):

```bash
base=/tmp/riwaq-chromium
libdir=$(find "$base/dist" -name libnss3.so -printf '%h\n' -quit)
export LD_LIBRARY_PATH="$libdir${LD_LIBRARY_PATH:+:$LD_LIBRARY_PATH}"
export NODE_PATH="$base/node/node_modules"
node scripts/chromium/smoke.cjs
```

The smoke test launches a real browser, renders a Three.js r160 cube via WebGL 2,
reads its pixels, then starts a separate Chromium process and connects using
`playwright.chromium.connectOverCDP('http://localhost:9222')`. Port 9222 must
be free. The debug endpoint is bound to loopback and is stopped after testing;
it is not an endpoint on the user's own machine. Never expose CDP publicly.
These browser launches use `--no-sandbox`, required in this environment; only
use them with trusted local content, in an isolated sandbox. SwiftShader is
software rendering, not a hardware GPU. This is a runtime smoke test, not a
complete NSS security test or a verification of the episode's production.

Tested results: Chromium 158.0.8127.0, Playwright 1.65.2, Three.js r160,
WebGL 2.0 via ANGLE Vulkan SwiftShader. Rendered center pixel was
`[205,88,221,255]`, background `[24,48,74,255]`. CDP connected and read a
page from the default context. NSS and NSPR are pinned in `setup.sh`; their
upstream licenses are in their respective source checkouts. The code builds
NSS libraries, not the full NSS command/test suite.
