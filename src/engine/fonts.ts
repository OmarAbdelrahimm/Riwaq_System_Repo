import { loadFont } from "@remotion/fonts";
import { continueRender, delayRender, staticFile } from "remotion";

/**
 * تحميل الخطوط الرسمية قبل أي ريندر — بدونه الكابشنز العربية تخرج بأحرف مقطّعة.
 * الخطوط بترخيص OFL داخل public/fonts.
 */
const AR = "U+0600-06FF,U+0750-077F,U+08A0-08FF,U+200C-200E,U+2010-2011,U+FB50-FDFF,U+FE70-FEFC";
const LAT = "U+0000-00FF,U+0131,U+0152-0153,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2122,U+2212";

const FONTS: { family: string; file: string; weight: string; unicodeRange?: string }[] = [
  { family: "Amiri", file: "fonts/Amiri-Bold.ttf", weight: "700" },
  { family: "Amiri", file: "fonts/Amiri-Regular.ttf", weight: "400" },
  { family: "IBM Plex Sans Arabic", file: "fonts/IBMPlexSansArabic-Bold.ttf", weight: "700" },
  { family: "IBM Plex Sans Arabic", file: "fonts/IBMPlexSansArabic-Medium.ttf", weight: "500" },
  { family: "IBM Plex Sans Arabic", file: "fonts/IBMPlexSansArabic-Regular.ttf", weight: "400" },
  // brand 2.0 — handwritten notes (Ruqaa = the classic Arabic hand) · OFL
  { family: "Aref Ruqaa", file: "fonts/aref-ruqaa-arabic-400-normal.woff2", weight: "400", unicodeRange: AR },
  { family: "Aref Ruqaa", file: "fonts/aref-ruqaa-arabic-700-normal.woff2", weight: "700", unicodeRange: AR },
  { family: "Aref Ruqaa", file: "fonts/aref-ruqaa-latin-400-normal.woff2", weight: "400", unicodeRange: LAT },
  // brand 2.0 — typewriter dates / archive references (Latin digits) · OFL
  { family: "IBM Plex Mono", file: "fonts/ibm-plex-mono-latin-400-normal.woff2", weight: "400" },
  { family: "IBM Plex Mono", file: "fonts/ibm-plex-mono-latin-500-normal.woff2", weight: "500" },
];

const handle = delayRender("Riwaq: تحميل الخطوط الرسمية");

Promise.all(
  FONTS.map((f) =>
    loadFont({ family: f.family, url: staticFile(f.file), weight: f.weight, unicodeRange: f.unicodeRange })
  )
)
  .then(() => continueRender(handle))
  .catch(() => continueRender(handle));
