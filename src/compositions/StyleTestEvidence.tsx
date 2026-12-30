import React from "react";
import { AbsoluteFill, Img, Sequence, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { ThemeProvider, useTheme } from "../engine/theme";
import type { Brand } from "../engine/types";
import { FilmLook } from "../components/doc";
import { DOC_EASE, src } from "../components/doc/util";
import { mp, SITES, NEFUD, ar, INK, GOLD, GOLD_L, PARCH, RED, STONE } from "./e4/E4Kit";
import mapJson from "../../episode/E4_WHAT_THE_SAND_KEEPS/edit/map_arabia_ne50m.json";

/**
 * STYLE TEST 01: «مسرح الأدلة» (owner, 2026-12-30: «جرب بعينة صغيرة اسرع قبل ما نكبر»).
 * Silent, ~16.5 s, not for publishing. Content = E4 material that has already been verified, so the test judges the
 * LOOK only. Every figure maps to FACT_CHECK E4 (C03/C05/C07) and the licensed assets in ASSET_LOG E4.
 * Grammar taken from explainer-video styles (rebuilt in Remotion, no code copied):
 *  shot 1 ColdFusion (hero under hard light, archive mount + scan, then caption) + SunnyV2 (counter);
 *  shot 2 Vox (paper plate pitches to plan view, locator + black place tag, lens lifted to the site photo, gold strip);
 *  shot 3 Manim (side by side on identical axes) + Kinetic (common axis, hatching = uncertainty, counter = band);
 *  shot 4 SunnyV2 / «myth redaction» (one red pencil strike, used once).
 * Pseudo-3D = CSS perspective only (no new packages).
 */

export const STYLE_TEST_DURATION_S = 16.6;
const F = "projects/E4_WHAT_THE_SAND_KEEPS/fig/";
const CREDIT_FIG = "Guagnin et al. 2025, Nature Communications · CC BY 4.0";
const MAP = mapJson as unknown as { w: number; h: number; countries: { name: string; d: string }[] };

const useT = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return frame / fps;
};
const k = (t: number, a: number, b: number, ease = DOC_EASE) =>
  interpolate(t, [a, b], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: ease });
const lin = (t: number, a: number, b: number) => k(t, a, b, (x) => x);

/* ───────── shared bits ───────── */
const Credit: React.FC<{ text: string; dark?: boolean }> = ({ text, dark = true }) => {
  const { bodyFont } = useTheme();
  return (
    <div style={{ position: "absolute", left: 96, bottom: 54, fontFamily: bodyFont, fontSize: 22, color: dark ? "rgba(243,235,219,.66)" : "#5E5546", direction: "rtl", background: dark ? "rgba(28,27,25,.55)" : "rgba(243,235,219,.78)", padding: "3px 12px", borderRadius: 3 }}>{text}</div>
  );
};
const TestTag: React.FC = () => {
  const { bodyFont } = useTheme();
  return (
    <div style={{ position: "absolute", right: 96, top: 60, fontFamily: bodyFont, fontSize: 20, color: "rgba(243,235,219,.75)", border: "1.5px solid rgba(243,235,219,.35)", padding: "3px 12px", borderRadius: 4, direction: "rtl", background: "rgba(28,27,25,.45)" }}>
      عينة أسلوب ٠١ · بلا صوت · ليست للنشر
    </div>
  );
};
/** Gold highlight strip that leads the word (right → left, Arabic reading order). */
const Strip: React.FC<{ t: number; at: number; children: React.ReactNode; size: number; font: string; weight?: number; color?: string }> = ({ t, at, children, size, font, weight = 700, color = INK }) => {
  const s = k(t, at, at + 0.45), w = k(t, at + 0.12, at + 0.55);
  return (
    <span style={{ position: "relative", display: "inline-block", padding: `0 ${size * 0.28}px` }}>
      <span style={{ position: "absolute", top: "12%", bottom: "8%", right: 0, width: `${s * 100}%`, background: GOLD }} />
      <span style={{ position: "relative", fontFamily: font, fontWeight: weight, fontSize: size, color, opacity: w }}>{children}</span>
    </span>
  );
};

/* ───────── shot 1: hero under hard light + archive mount + counter ───────── */
const Shot1: React.FC = () => {
  const t = useT();
  const { bodyFont, headlineFont } = useTheme();
  const tilt = interpolate(t, [0, 3.6], [-9, -3]);
  const push = interpolate(t, [0, 3.6], [1, 1.045]);
  const scan = lin(t, 0.35, 1.75); // scan runs right → left
  const cap = k(t, 1.75, 2.2);
  const n = Math.round(130 * k(t, 0.9, 2.6, (x) => 1 - Math.pow(1 - x, 3)));
  const IW = 880, IH = 594; // Fig. 2B 800×540
  return (
    <AbsoluteFill style={{ background: INK }}>
      {/* hard key light from upper left, falling off into ink */}
      <AbsoluteFill style={{ background: "radial-gradient(ellipse 62% 70% at 30% 38%, rgba(243,235,219,.16) 0%, rgba(243,235,219,.05) 45%, rgba(0,0,0,0) 70%)" }} />
      <AbsoluteFill style={{ perspective: 1600 }}>
        <div style={{ position: "absolute", left: 130, top: 190, width: IW + 40, height: IH + 40, transform: `rotateY(${tilt}deg) scale(${push})`, transformOrigin: "60% 50%" }}>
          {/* the mount */}
          <div style={{ position: "absolute", inset: 0, background: "rgba(243,235,219,.08)", border: "1px solid rgba(243,235,219,.28)", boxShadow: "30px 40px 70px rgba(0,0,0,.65), inset 0 0 0 1px rgba(255,255,255,.05)", backdropFilter: "blur(2px)" }} />
          <div style={{ position: "absolute", left: 20, top: 20, width: IW, height: IH, overflow: "hidden" }}>
            <Img src={src(F + "S01_Fig2B_PUB.jpg")} style={{ width: IW, height: IH, filter: `brightness(${0.78 + 0.22 * scan}) saturate(${0.75 + 0.25 * scan})` }} />
            {/* scan line */}
            {scan > 0 && scan < 1 && (
              <div style={{ position: "absolute", top: 0, bottom: 0, right: `${scan * 100}%`, width: 3, background: "rgba(243,235,219,.95)", boxShadow: "0 0 22px 6px rgba(194,164,105,.55)" }} />
            )}
            {/* glass sheen */}
            <div style={{ position: "absolute", inset: 0, background: "linear-gradient(115deg, rgba(255,255,255,.10) 0%, rgba(255,255,255,0) 28%, rgba(255,255,255,0) 70%, rgba(255,255,255,.06) 100%)" }} />
          </div>
          {/* caption on the mount edge, only after the scan */}
          <div style={{ position: "absolute", right: 22, bottom: -46, opacity: cap, transform: `translateY(${(1 - cap) * 8}px)`, fontFamily: bodyFont, fontSize: 26, color: PARCH, direction: "rtl" }}>
            جمل بالحجم الطبيعي · جبل عرنان، النفود
          </div>
        </div>
      </AbsoluteFill>
      {/* counter column (right, Arabic reading starts here) */}
      <div style={{ position: "absolute", right: 110, top: 300, width: 640, textAlign: "right", direction: "rtl" }}>
        <div style={{ fontFamily: headlineFont, fontWeight: 700, fontSize: 210, lineHeight: 1, color: PARCH, opacity: k(t, 0.8, 1.1) }}>{ar(n)}</div>
        <div style={{ marginTop: 18, opacity: k(t, 1.2, 1.6) }}>
          <span style={{ fontFamily: headlineFont, fontWeight: 700, fontSize: 64, color: PARCH }}>نقشًا بالحجم الطبيعي</span>
          <div style={{ height: 5, marginTop: 6, background: GOLD, width: `${k(t, 2.6, 3.1) * 100}%`, marginRight: 0, marginLeft: "auto" }} />
        </div>
        <div style={{ marginTop: 22, fontFamily: bodyFont, fontSize: 32, color: GOLD_L, opacity: k(t, 2.4, 2.8) }}>من {ar(176)} نقشًا في {ar(62)} لوحة</div>
      </div>
      <Credit text={CREDIT_FIG + " · Fig. 2B"} />
    </AbsoluteFill>
  );
};

/* ───────── shot 2: map plate pitches to plan view, locator + tag, lens to the site photo ───────── */
const Shot2: React.FC = () => {
  const t = useT();
  const { bodyFont, headlineFont } = useTheme();
  const p = k(t, 0, 2.6);
  const pitch = 34 * (1 - p);
  const A = { lon: 45, lat: 23.5, z: 1.0 }, B = { lon: 41.2, lat: 28.2, z: 2.5 };
  const cam = { lon: A.lon + (B.lon - A.lon) * p, lat: A.lat + (B.lat - A.lat) * p, z: A.z * Math.pow(B.z / A.z, p) };
  const c = mp(cam.lon, cam.lat);
  const S = (ll: [number, number]) => { const q = mp(ll[0], ll[1]); return { x: 960 + (q.x - c.x) * cam.z, y: 540 + (q.y - c.y) * cam.z }; };
  const ms = S(SITES.misma), an = S(SITES.arnaan), nf = S(NEFUD.c);
  const flat = k(t, 2.5, 2.8);
  const lens = k(t, 3.0, 3.6, (x) => 1 - Math.pow(1 - x, 3));
  const L = { x: 1480, y: 430, r: 210 };
  return (
    <AbsoluteFill style={{ background: "#151A1E", overflow: "hidden" }}>
      <AbsoluteFill style={{ perspective: 1500, perspectiveOrigin: "50% 30%" }}>
        <AbsoluteFill style={{ transform: `rotateX(${pitch}deg) scale(${1 + pitch / 120})`, transformOrigin: "50% 60%" }}>
          <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
            <defs>
              <radialGradient id="st_sea" cx="50%" cy="45%" r="75%"><stop offset="0%" stopColor="#24313A" /><stop offset="100%" stopColor="#131719" /></radialGradient>
              <filter id="st_sh" x="-5%" y="-5%" width="110%" height="110%"><feDropShadow dx="0" dy="10" stdDeviation="9" floodColor="#000" floodOpacity="0.55" /></filter>
            </defs>
            <rect width={1920} height={1080} fill="url(#st_sea)" />
            <g transform={`translate(960 540) scale(${cam.z}) translate(${-c.x} ${-c.y})`} filter="url(#st_sh)">
              {MAP.countries.map((q, i) => (
                <path key={i} d={q.d} fill={q.name === "Saudi Arabia" ? "#E6D7B6" : "#CDBD98"} stroke="#8F7A55" strokeWidth={1.2} vectorEffect="non-scaling-stroke" />
              ))}
            </g>
            {/* Nefud: soft ochre region (approximate, schematic) */}
            <ellipse cx={nf.x} cy={nf.y} rx={NEFUD.rx * (1920 / 37) * cam.z} ry={NEFUD.ry * (1080 / 19) * cam.z} fill={GOLD} opacity={0.22 * k(t, 1.2, 2.2)} />
          </svg>
        </AbsoluteFill>
      </AbsoluteFill>
      {/* labels only once the plate is flat → screen positions are exact */}
      <div style={{ position: "absolute", left: nf.x - 330, top: nf.y - 150, width: 400, textAlign: "center", direction: "rtl", opacity: flat }}>
        <Strip t={t} at={2.6} size={44} font={headlineFont}>صحراء النفود</Strip>
      </div>
      {[{ q: an, name: "جبل عرنان", dx: -250, dy: 46 }, { q: ms, name: "جبل المِسْمى", dx: 40, dy: 50 }].map((s, i) => {
        const o = k(t, 2.7 + i * 0.25, 3.0 + i * 0.25);
        return (
          <React.Fragment key={i}>
            <div style={{ position: "absolute", left: s.q.x - 11, top: s.q.y - 11, width: 22, height: 22, borderRadius: 11, background: GOLD_L, border: `3px solid ${INK}`, transform: `scale(${o})`, boxShadow: "0 0 0 7px rgba(194,164,105,.25)" }} />
            <div style={{ position: "absolute", left: s.q.x + s.dx, top: s.q.y + s.dy, opacity: o, background: INK, color: PARCH, fontFamily: bodyFont, fontWeight: 700, fontSize: 30, padding: "4px 16px", borderRadius: 18, direction: "rtl", whiteSpace: "nowrap" }}>{s.name}</div>
          </React.Fragment>
        );
      })}
      {/* lens lifted to the site photo (Fig. 3A), leader from the Misma locator */}
      {lens > 0 && (
        <>
          <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
            <line x1={ms.x} y1={ms.y} x2={ms.x + (L.x - L.r * 0.7 - ms.x) * lens} y2={ms.y + (L.y + L.r * 0.7 - ms.y) * lens} stroke={INK} strokeWidth={2.5} />
          </svg>
          <div style={{ position: "absolute", left: L.x - L.r, top: L.y - L.r, width: L.r * 2, height: L.r * 2, borderRadius: L.r, overflow: "hidden", border: `5px solid ${PARCH}`, boxShadow: "0 22px 50px rgba(0,0,0,.6)", transform: `scale(${lens})` }}>
            <Img src={src(F + "S01_Fig3A_PUB.jpg")} style={{ position: "absolute", width: 793 * 0.92, height: 609 * 0.92, left: -150, top: -40 }} />
          </div>
          <div style={{ position: "absolute", left: L.x - 260, top: L.y + L.r + 22, width: 520, textAlign: "center", opacity: k(t, 3.5, 3.9), direction: "rtl" }}>
            <span style={{ fontFamily: bodyFont, fontSize: 27, color: PARCH, background: INK, padding: "4px 14px", borderRadius: 4 }}>جبل المِسْمى · صورة جوية للموقع</span>
          </div>
        </>
      )}
      <Credit dark={false} text={"خريطة: Natural Earth · المواقع تقريبية · الصورة: " + CREDIT_FIG + " · Fig. 3A"} />
    </AbsoluteFill>
  );
};

/* ───────── shot 3: side by side on identical axes; hatching = uncertainty ───────── */
const AX = { k0: 10, k1: 14 }; // thousand years ago; older to the RIGHT (E4 convention)
const Panel: React.FC<{ x: number; title: string; sub: string; t: number; at: number; rows?: { label: string; c: number; e: number; txt: string; at: number }[]; empty?: boolean }> = ({ x, title, sub, t, at, rows = [], empty }) => {
  const { bodyFont, headlineFont } = useTheme();
  const W = 760, X = (ka: number) => x + ((ka - AX.k0) / (AX.k1 - AX.k0)) * W;
  const o = k(t, at, at + 0.4);
  return (
    <>
      <div style={{ position: "absolute", left: x, width: W, top: 190, textAlign: "center", opacity: o, direction: "rtl" }}>
        <div style={{ fontFamily: headlineFont, fontWeight: 700, fontSize: 54, color: INK }}>{title}</div>
        <div style={{ fontFamily: bodyFont, fontSize: 28, color: STONE, marginTop: 4 }}>{sub}</div>
      </div>
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0, opacity: o }}>
        <defs>
          <pattern id="st_hatch" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="5" height="12" fill={GOLD} opacity="0.75" /></pattern>
        </defs>
        <line x1={x} y1={820} x2={x + W} y2={820} stroke={INK} strokeWidth={2} />
        {[10, 11, 12, 13, 14].map((v) => <line key={v} x1={X(v)} y1={812} x2={X(v)} y2={828} stroke={INK} strokeWidth={2} />)}
        {rows.map((r, i) => {
          const y = 460 + i * 230, g = k(t, r.at, r.at + 1.1, (z) => 1 - Math.pow(1 - z, 3));
          return (
            <g key={i}>
              <rect x={X(r.c - r.e * g)} y={y - 26} width={Math.max(2, X(r.c + r.e * g) - X(r.c - r.e * g))} height={52} fill="url(#st_hatch)" stroke={GOLD} strokeWidth={2} opacity={k(t, r.at, r.at + 0.12)} />
              <circle cx={X(r.c)} cy={y} r={13 * k(t, r.at, r.at + 0.25)} fill={INK} stroke={PARCH} strokeWidth={3} />
            </g>
          );
        })}
        {empty && <rect x={x + 8} y={400} width={W - 16} height={370} fill="none" stroke={RED} strokeWidth={3} strokeDasharray="14 12" opacity={k(t, at + 0.5, at + 0.9)} />}
      </svg>
      {[10, 11, 12, 13, 14].map((v) => (
        <div key={v} style={{ position: "absolute", left: X(v) - 40, top: 836, width: 80, textAlign: "center", fontFamily: bodyFont, fontSize: 28, color: INK, opacity: o }}>{ar(v)}</div>
      ))}
      <div style={{ position: "absolute", left: x, width: W, top: 882, textAlign: "center", fontFamily: bodyFont, fontSize: 24, color: STONE, opacity: o, direction: "rtl" }}>ألف سنة مضت · الأقدم إلى اليمين</div>
      {rows.map((r, i) => {
        const y = 460 + i * 230, g = k(t, r.at, r.at + 1.1, (z) => 1 - Math.pow(1 - z, 3));
        return (
          <React.Fragment key={i}>
            <div style={{ position: "absolute", left: x, width: W, top: y - 86, textAlign: "center", fontFamily: bodyFont, fontWeight: 500, fontSize: 28, color: INK, direction: "rtl", opacity: k(t, r.at - 0.2, r.at + 0.2) }}>{r.label}</div>
            <div style={{ position: "absolute", left: x, width: W, top: y + 32, textAlign: "center", fontFamily: headlineFont, fontWeight: 700, fontSize: 40, color: INK, direction: "rtl", opacity: k(t, r.at, r.at + 0.3) }}>
              {ar(r.c.toFixed(r.txt === "2" ? 2 : 1))} ± {ar((r.e * g).toFixed(r.txt === "2" ? 2 : 1))} <span style={{ fontFamily: bodyFont, fontWeight: 400, fontSize: 26 }}>ألف سنة</span>
            </div>
          </React.Fragment>
        );
      })}
      {empty && (
        <div style={{ position: "absolute", left: x, width: W, top: 470, textAlign: "center", direction: "rtl", opacity: k(t, at + 0.7, at + 1.1) }}>
          <div style={{ fontFamily: headlineFont, fontWeight: 700, fontSize: 96, color: RED, lineHeight: 1 }}>؟</div>
          <div style={{ fontFamily: headlineFont, fontWeight: 700, fontSize: 44, color: INK, marginTop: 10 }}>لا تأريخ مباشر</div>
          <div style={{ fontFamily: bodyFont, fontSize: 27, color: STONE, marginTop: 8 }}>المؤرَّخ هو ما حولها</div>
        </div>
      )}
    </>
  );
};
const Shot3: React.FC = () => {
  const t = useT();
  const { bodyFont } = useTheme();
  return (
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 40%, #F6EFDF 0%, #EDE0C6 60%, #D9C59E 100%)" }}>
      {/* right = first in Arabic reading order: what was measured */}
      <Panel x={1040} t={t} at={0.1} title="ما قيس" sub="آثار نشاط بشري" rows={[
        { label: "رواسب عند قاعدة نقش · المِسْمى (OSL)", c: 12.0, e: 1.8, txt: "1", at: 0.6 },
        { label: "موقد · جبل عرنان (كربون مشع)", c: 11.44, e: 0.18, txt: "2", at: 1.5 },
      ]} />
      <div style={{ position: "absolute", left: 958, top: 200, width: 4, height: 700, background: "rgba(28,27,25,.18)" }} />
      <Panel x={120} t={t} at={1.0} title="ما لم يُقس" sub="النقوش نفسها" empty />
      <div style={{ position: "absolute", right: 96, bottom: 54, fontFamily: bodyFont, fontSize: 22, color: STONE, direction: "rtl" }}>الخطوط المائلة = هامش الخطأ · {CREDIT_FIG}</div>
    </AbsoluteFill>
  );
};

/* ───────── shot 4: the one redaction ───────── */
const Shot4: React.FC = () => {
  const t = useT();
  const { bodyFont, headlineFont } = useTheme();
  const strike = k(t, 0.9, 1.45, (x) => 1 - Math.pow(1 - x, 2));
  const after = k(t, 1.7, 2.2);
  // hand-drawn pencil path (right → left), slight wobble; seal red, thin = well under 3 % of frame
  const x0 = 1500, x1 = 420, y = 452;
  const pts = Array.from({ length: 24 }, (_, i) => { const u = i / 23; return [x0 + (x1 - x0) * u, y + Math.sin(u * 9.4) * 4 + (u - 0.5) * 10]; });
  const d = pts.map((p, i) => (i ? "L" : "M") + p[0].toFixed(1) + "," + p[1].toFixed(1)).join(" ");
  const len = 1100;
  return (
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 40%, #F6EFDF 0%, #EDE0C6 60%, #D9C59E 100%)" }}>
      <div style={{ position: "absolute", left: 0, right: 0, top: 300, textAlign: "center", direction: "rtl", fontFamily: bodyFont, fontSize: 30, color: STONE, opacity: k(t, 0, 0.3) }}>صياغة شائعة في التغطيات</div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 370, textAlign: "center", direction: "rtl", fontFamily: headlineFont, fontWeight: 700, fontSize: 96, color: INK, opacity: k(t, 0.05, 0.4) * (1 - 0.45 * after) }}>
        «النقوش عمرها ١٢ ألف سنة»
      </div>
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
        <path d={d} fill="none" stroke={RED} strokeWidth={9} strokeLinecap="round" strokeDasharray={len} strokeDashoffset={len * (1 - strike)} />
      </svg>
      <div style={{ position: "absolute", left: 0, right: 0, top: 610, textAlign: "center", direction: "rtl", opacity: after, transform: `translateY(${(1 - after) * 14}px)` }}>
        <div style={{ fontFamily: bodyFont, fontSize: 30, color: STONE, marginBottom: 10 }}>ما تقوله الدراسة</div>
        <div style={{ fontFamily: headlineFont, fontWeight: 700, fontSize: 62, color: INK }}>
          المؤرَّخ <Strip t={t} at={2.1} size={62} font={headlineFont}>نشاط بشري</Strip> قرب النقوش… لا كل نقش
        </div>
      </div>
      <Credit dark={false} text={CREDIT_FIG} />
    </AbsoluteFill>
  );
};

const SHOTS: [React.FC, number, number][] = [
  [Shot1, 0, 3.7],
  [Shot2, 3.7, 8.4],
  [Shot3, 8.4, 12.9],
  [Shot4, 12.9, STYLE_TEST_DURATION_S],
];

export const StyleTestEvidence: React.FC<{ brand: Brand }> = ({ brand }) => {
  const { fps, width, height } = useVideoConfig();
  return (
    <ThemeProvider brand={brand} width={width} height={height} aspect="16x9">
      <AbsoluteFill style={{ backgroundColor: INK }}>
        {SHOTS.map(([C, a, b], i) => (
          <Sequence key={i} from={Math.round(a * fps)} durationInFrames={Math.round((b - a) * fps)}>
            <C />
          </Sequence>
        ))}
        <FilmLook grain={0.14} vignette={0.16} />
        <TestTag />
      </AbsoluteFill>
    </ThemeProvider>
  );
};
