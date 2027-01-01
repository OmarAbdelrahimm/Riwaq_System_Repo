// Copies the inputs the project needs into public/ (git-ignored):
//   public/photos/  <- ../images/approved/*.jpg   (approved, licence-checked photos)
//   public/fonts/   <- node_modules/@fontsource/cairo (Cairo, SIL OFL)
// Audio is NOT copied here. Put the narration WAV at public/audio/vo_0_30_v2.wav yourself.
import {copyFileSync, existsSync, mkdirSync, readdirSync} from "node:fs";
import {dirname, join, resolve} from "node:path";
import {fileURLToPath} from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, "..");
const approved = resolve(root, "../images/approved");
const photosOut = join(root, "public/photos");
const fontsIn = join(root, "node_modules/@fontsource/cairo/files");
const fontsOut = join(root, "public/fonts");

mkdirSync(photosOut, {recursive: true});
mkdirSync(fontsOut, {recursive: true});

let photos = 0;
for (const f of readdirSync(approved)) {
  if (f.toLowerCase().endsWith(".jpg")) {
    copyFileSync(join(approved, f), join(photosOut, f));
    photos++;
  }
}

const faces = ["cairo-arabic-400-normal.woff2", "cairo-arabic-700-normal.woff2", "cairo-arabic-900-normal.woff2"];
for (const f of faces) {
  const src = join(fontsIn, f);
  if (!existsSync(src)) throw new Error(`missing font file: ${src} (run npm install first)`);
  copyFileSync(src, join(fontsOut, f));
}

const audio = join(root, "public/audio/vo_0_30_v2.wav");
console.log(`photos: ${photos} copied to public/photos`);
console.log(`fonts: ${faces.length} copied to public/fonts`);
console.log(`audio: ${existsSync(audio) ? "found (pass --props='{\"hasAudio\":true}' to render it)" : "not present (video-only render)"}`);
