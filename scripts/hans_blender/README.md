# Experimental headless Blender build

Run on compatible Linux with Python 3.11, `gh` and pip. Prefer Blender 4.2 LTS desktop or its `bpy` wheel with **official OS X/GL dependencies** in a trusted production environment. `setup.sh` is a sandbox-only fallback; it downloads third-party precompiled graphics libraries from a pinned eXtern-OS snapshot and `libxkbcommon` from the PyPI opencv-python wheel. Hashes reproduce tested bytes but are not proof of upstream authenticity. Nothing is installed system-wide. It is not a security-vetted Blender desktop installation.

```sh
scripts/hans_blender/setup.sh
base=/tmp/hans-blender
PYTHONPATH="$base/python" LD_LIBRARY_PATH="$base/lib" OMP_NUM_THREADS=2 \
  WIDTH=640 HEIGHT=360 SAMPLES=20 \
  OUTPUT="$PWD/exports/hans_premium/scene.png" \
  BLEND="$PWD/exports/hans_premium/scene.blend" \
  python3 -u work/hans_premium/blender/scene.py
```

Build script needs the horse GLB at `work/hans_premium/scene3d/horse_cc_by.glb` and CC0 assets in `work/hans_premium/blender/assets/`. Original horse and attribution are preserved in `scene3d`; see `work/hans_premium/blender/SOURCES_AND_STATUS.md`. The .blend packs its horse texture. `render_preview.py` is an unsynced low-resolution Cycles CPU animation test; set `BLEND` and `FRAME_DIR`. In the successful session, a preexisting temporary layout `/tmp/hans-bpy`, `/tmp/hans-blender-libs`, `/tmp/hans-opencv` was used; the setup script installs the same version and pinned binary bytes in a fresh layout, and was re-run end-to-end successfully for import in /tmp/riwaq-blender-repro; it can fail if upstream packages/filenames change. Large model files belong in the existing storage workflow, not Git.
