// Contact-sheet stills for E4Review: node scripts/stills_E4.mjs <out_dir> <scale> <sec> [sec...]  (needs bundle at /tmp/e4s/bundle, chromium at /tmp/chromium)
import { renderStill, selectComposition, openBrowser } from "@remotion/renderer";
const [,, out, scale, ...secs] = process.argv;
const serveUrl = "/tmp/e4s/bundle";
const browser = await openBrowser("chrome", { browserExecutable: "/tmp/chromium", chromiumOptions: { gl: "swiftshader" } });
const comp = await selectComposition({ serveUrl, id: "E4Review", inputProps: {}, puppeteerInstance: browser });
for (const s of secs) {
  const frame = Math.min(comp.durationInFrames - 1, Math.round(parseFloat(s) * 30));
  const t0 = Date.now();
  await renderStill({ composition: comp, serveUrl, frame, output: `${out}/f${String(frame).padStart(6, "0")}.jpg`, imageFormat: "jpeg", jpegQuality: 80, scale: parseFloat(scale), puppeteerInstance: browser });
  console.log("ok", s, frame, Date.now() - t0, "ms");
}
await browser.close({ silent: true });
