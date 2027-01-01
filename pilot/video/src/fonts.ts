import {continueRender, delayRender, staticFile} from "remotion";

// Cairo (SIL OFL) is copied to public/fonts by scripts/sync-assets.mjs from @fontsource/cairo.
export const FONT = "Cairo";

const FACES: [string, string][] = [
  ["400", "fonts/cairo-arabic-400-normal.woff2"],
  ["700", "fonts/cairo-arabic-700-normal.woff2"],
  ["900", "fonts/cairo-arabic-900-normal.woff2"],
];

const handle = delayRender("Loading Cairo");

Promise.all(
  FACES.map(async ([weight, file]) => {
    const face = new FontFace(FONT, `url(${staticFile(file)})`, {weight});
    await face.load();
    (document.fonts as unknown as {add(f: FontFace): void}).add(face);
  }),
)
  .then(() => continueRender(handle))
  .catch((err) => {
    throw err;
  });
