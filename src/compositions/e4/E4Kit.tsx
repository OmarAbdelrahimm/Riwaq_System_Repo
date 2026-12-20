import React from "react";
import { AbsoluteFill, Img, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { useTheme } from "../../engine/theme";
import { LaidPaper } from "../../components/doc";
import { DOC_EASE, DRAW_EASE, prog, src } from "../../components/doc/util";
import mapJson from "../../../episode/E4_WHAT_THE_SAND_KEEPS/edit/map_arabia_ne50m.json";

/**
 * E4 «ما الذي تحفظه الرمال؟» — graphics kit for the REVIEW cut (v1, 2026-12-20).
 * Owner rules (E4): maps, explanatory graphics and licensed images only — NO generated scenes, no generated light.
 * Every figure of Guagnin et al. 2025 (Nature Communications, CC BY 4.0) carries its credit on screen.
 * Explanatory drawings that could be mistaken for evidence carry «رسم توضيحي».
 * Colour code (PRODUCTION_PLAN_G4 §2): measured = gold fill · estimated = parchment, dashed frame · open = seal red.
 */

export const INK = "#1C1B19", GOLD = "#A98A4B", GOLD_L = "#C2A469", PARCH = "#F3EBDB", RED = "#B23A2E", STONE = "#8A7F6B";
export const WHITE_TR = "#F4F1EA", BLUE_TR = "#5DB7DE";
const AR = "٠١٢٣٤٥٦٧٨٩";
/** Arabic-Indic digits; «.» → «٫» between digits, «,» → «٬». */
export const ar = (s: string | number) =>
  String(s).replace(/(\d)\.(\d)/g, "$1٫$2").replace(/(\d),(\d)/g, "$1٬$2").replace(/[0-9]/g, (d) => AR[+d]);

const useT = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return { t: frame / fps, frame, fps };
};
const fadeIn = (t: number, at: number, d = 0.45) => interpolate(t, [at, at + d], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: DOC_EASE });

/* ───────────────────────── small overlays ───────────────────────── */

export const Credit: React.FC<{ text?: string; dark?: boolean }> = ({ text = "الصورة: Guagnin et al. 2025, Nature Communications — CC BY 4.0", dark = true }) => {
  const { bodyFont } = useTheme();
  return (
    // v2: legible credit (owner 2026-12-20) — larger, full-contrast text on a soft plate
    <div style={{ position: "absolute", left: 36, bottom: 30, fontFamily: bodyFont, fontSize: 27, fontWeight: 500, color: dark ? "#F3EBDB" : "#1C1B19", background: dark ? "rgba(20,19,17,.66)" : "rgba(243,235,219,.82)", padding: "5px 14px", borderRadius: 4, direction: "rtl", letterSpacing: 0.2 }}>
      {text}
    </div>
  );
};

export const Illus: React.FC<{ dark?: boolean; text?: string }> = ({ dark = false, text = "رسم توضيحي" }) => {
  const { bodyFont } = useTheme();
  return (
    <div style={{ position: "absolute", right: 44, top: 34, fontFamily: bodyFont, fontSize: 22, padding: "4px 14px", borderRadius: 4, border: `1.5px solid ${dark ? "rgba(243,235,219,.5)" : "rgba(28,27,25,.35)"}`, color: dark ? "rgba(243,235,219,.8)" : "rgba(28,27,25,.62)", direction: "rtl" }}>
      {text}
    </div>
  );
};

/** chapter kicker: small gold rule + chapter name, top-right, ~3.2 s */
export const Kicker: React.FC<{ text: string; at?: number; hold?: number; dark?: boolean }> = ({ text, at = 0.2, hold = 3.2, dark = true }) => {
  const { t } = useT();
  const { headlineFont } = useTheme();
  const o = fadeIn(t, at) * (1 - fadeIn(t, at + hold, 0.5));
  if (o <= 0) return null;
  return (
    <div style={{ position: "absolute", right: 70, top: 58, direction: "rtl", opacity: o, transform: `translateY(${(1 - fadeIn(t, at, 0.6)) * -12}px)` }}>
      <div style={{ width: 90 * fadeIn(t, at + 0.1, 0.6), height: 3, background: GOLD, marginBottom: 12, marginLeft: "auto" }} />
      <div style={{ fontFamily: headlineFont, fontWeight: 700, fontSize: 46, color: dark ? PARCH : INK, textShadow: dark ? "0 2px 10px rgba(0,0,0,.7)" : "none" }}>{text}</div>
    </div>
  );
};

export type Tag = "m" | "e" | "o";
export const TAG_LABEL: Record<Tag, string> = { m: "قِيس", e: "قدّره الباحثون", o: "مفتوح" };
export const TagChip: React.FC<{ kind: Tag; label?: string; size?: number }> = ({ kind, label, size = 30 }) => {
  const { bodyFont } = useTheme();
  const st: React.CSSProperties =
    kind === "m" ? { background: GOLD, color: INK, border: `2px solid ${GOLD}` }
      : kind === "e" ? { background: "rgba(243,235,219,.92)", color: INK, border: `2.5px dashed ${STONE}` }
        : { background: RED, color: PARCH, border: `2px solid ${RED}` };
  return <span style={{ ...st, fontFamily: bodyFont, fontWeight: 700, fontSize: size, padding: `${size * 0.12}px ${size * 0.5}px`, borderRadius: 6, whiteSpace: "nowrap", display: "inline-block" }}>{label ?? TAG_LABEL[kind]}</span>;
};

/** caption slip on top of a picture (screen-space, bottom third) */
export const Slip: React.FC<{ lines: { text: string; at: number; tag?: Tag; size?: number }[]; y?: number; x?: number; w?: number; align?: "right" | "center" }> = ({ lines, y = 760, x, w = 1180, align = "right" }) => {
  const { t } = useT();
  const { bodyFont } = useTheme();
  const first = Math.min(...lines.map((l) => l.at));
  const o = fadeIn(t, first);
  if (o <= 0) return null;
  const left = x ?? (align === "center" ? (1920 - w) / 2 : 1920 - 70 - w);
  return (
    <div style={{ position: "absolute", left, top: y, width: w, direction: "rtl", opacity: o, background: "rgba(28,27,25,.80)", borderRight: `5px solid ${GOLD}`, padding: "20px 30px", boxShadow: "0 12px 40px rgba(0,0,0,.45)", textAlign: align === "center" ? "center" : "right" }}>
      {lines.map((l, i) => {
        const a = fadeIn(t, l.at);
        return (
          <div key={i} style={{ opacity: a, transform: `translateY(${(1 - a) * 10}px)`, fontFamily: bodyFont, fontSize: l.size ?? 38, color: PARCH, lineHeight: 1.45, marginTop: i ? 6 : 0, display: "flex", gap: 16, alignItems: "center", justifyContent: align === "center" ? "center" : "flex-start" }}>
            {l.tag && <TagChip kind={l.tag} size={24} />}
            <span>{l.text}</span>
          </div>
        );
      })}
    </div>
  );
};

/* ───────────────────────── figure (camera on a licensed figure) ───────────────────────── */

export type Cam = { x: number; y: number; z: number };
/**
 * A licensed figure under a slow camera. `fit="contain"` puts low-res figures on a blurred bed of themselves
 * (never upscaled past ~1.6×); `fit="cover"` fills the frame (only for the ≥1500 px sources).
 */
export const Fig: React.FC<{ img: string; dur: number; a?: Cam; b?: Cam; fit?: "cover" | "contain"; credit?: string | false; dim?: number; children?: React.ReactNode; maxW?: number; aspect?: number }> = ({ img, dur, a = { x: 0.5, y: 0.5, z: 1 }, b, fit = "cover", credit, dim = 0, children, maxW = 1500, aspect = 16 / 9 }) => {
  const { frame, fps } = useT();
  const p = prog(frame, fps, 0, dur, DOC_EASE);
  const B = b ?? { ...a, z: a.z * 1.06 };
  const z = a.z + (B.z - a.z) * p, fx = a.x + (B.x - a.x) * p, fy = a.y + (B.y - a.y) * p;
  // v2: `aspect` = the contain box aspect (pass the image aspect to show the WHOLE figure panel, nothing cropped)
  const boxW = fit === "cover" ? 1920 : maxW, boxH = fit === "cover" ? 1080 : Math.min(1000, maxW / aspect);
  const tx = (0.5 - fx) * boxW * (z - 1), ty = (0.5 - fy) * boxH * (z - 1);
  return (
    <AbsoluteFill style={{ overflow: "hidden", background: INK }}>
      {fit === "contain" && (
        <Img src={src(img)} style={{ position: "absolute", inset: -80, width: "calc(100% + 160px)", height: "calc(100% + 160px)", objectFit: "cover", filter: "blur(28px) brightness(.38) saturate(.8)", transform: `scale(${1.05 + 0.04 * p})` }} />
      )}
      <div style={{ position: "absolute", left: (1920 - boxW) / 2, top: (1080 - boxH) / 2, width: boxW, height: boxH, overflow: "hidden", boxShadow: fit === "contain" ? "0 30px 80px rgba(0,0,0,.6)" : undefined }}>
        <Img src={src(img)} style={{ width: "100%", height: "100%", objectFit: "cover", transform: `translate(${tx}px, ${ty}px) scale(${z})`, transformOrigin: "50% 50%" }} />
        {dim > 0 && <AbsoluteFill style={{ background: `rgba(20,18,15,${dim})` }} />}
      </div>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 50%, rgba(0,0,0,0) 60%, rgba(0,0,0,.35) 100%)" }} />
      {children}
      {credit !== false && <Credit text={credit} />}
    </AbsoluteFill>
  );
};

/* ───────────────────────── map ───────────────────────── */

const MAP = mapJson as unknown as { bbox: [number, number, number, number]; w: number; h: number; countries: { name: string; d: string }[] };
const [LON0, LON1, LAT0, LAT1] = MAP.bbox;
export const mp = (lon: number, lat: number) => ({ x: ((lon - LON0) / (LON1 - LON0)) * MAP.w, y: ((LAT1 - lat) / (LAT1 - LAT0)) * MAP.h });
export type LL = [number, number];
export type Pin = { ll: LL; label: string; sub?: string; at: number; num?: string; side?: "l" | "r"; main?: boolean; dy?: number };
export type Route = { from: LL; to: LL; at: number; label?: string; dashed?: boolean; arrow?: boolean; curve?: number; ldx?: number; ldy?: number };
export type MapCam = { lon: number; lat: number; z: number };

/* approximate positions (schematic map; on screen: «المواقع تقريبية») */
export const SITES = {
  misma: [41.25, 27.9] as LL, arnaan: [41.0, 28.05] as LL, hail: [41.69, 27.52] as LL,
  jubbah: [40.94, 28.02] as LL, shuwaymis: [40.05, 26.95] as LL,
  alathar: [38.3, 28.05] as LL, kam: [39.5, 28.35] as LL,
  rubLake: [47.8, 21.0] as LL, levant: [36.4, 31.9] as LL, redSea: [36.9, 26.0] as LL,
};
export const NEFUD = { c: [40.4, 28.45] as LL, rx: 2.3, ry: 0.95 };
export const RUB = { c: [50.3, 20.2] as LL, rx: 5.4, ry: 2.4 };

export const MapView: React.FC<{
  dur: number; a: MapCam; b?: MapCam; pins?: Pin[]; routes?: Route[]; regions?: { c: LL; text: string; at?: number; rx?: number; ry?: number; hi?: boolean }[];
  ribbon?: { text: string; at: number }; note?: boolean; scale?: { at: number; km: number; from: LL; to: LL; label: string };
  transect?: { at: number; pts: LL[]; label?: string };
}> = ({ dur, a, b, pins = [], routes = [], regions = [], ribbon, note = true, scale, transect }) => {
  const { t, frame, fps } = useT();
  const { bodyFont, headlineFont } = useTheme();
  const p = prog(frame, fps, 0, Math.min(dur, 6), DOC_EASE);
  const B = b ?? { ...a, z: a.z * 1.04 };
  const cam = { lon: a.lon + (B.lon - a.lon) * p, lat: a.lat + (B.lat - a.lat) * p, z: a.z + (B.z - a.z) * p };
  const c = mp(cam.lon, cam.lat);
  const S = (ll: LL) => { const q = mp(ll[0], ll[1]); return { x: 960 + (q.x - c.x) * cam.z, y: 540 + (q.y - c.y) * cam.z }; };
  const kmPx = (km: number) => (km / 111) * (MAP.w / (LON1 - LON0)) * cam.z / Math.cos((cam.lat * Math.PI) / 180) * Math.cos((cam.lat * Math.PI) / 180);
  void kmPx;
  return (
    <AbsoluteFill style={{ background: "#1E2427", overflow: "hidden" }}>
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
        <defs>
          <pattern id="dots" width="9" height="9" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.3" fill="#C9A86A" opacity="0.45" /></pattern>
          <radialGradient id="seaG" cx="50%" cy="45%" r="75%"><stop offset="0%" stopColor="#26313A" /><stop offset="100%" stopColor="#151A1E" /></radialGradient>
        </defs>
        <rect width={1920} height={1080} fill="url(#seaG)" />
        <g transform={`translate(960 540) scale(${cam.z}) translate(${-c.x} ${-c.y})`}>
          {MAP.countries.map((k, i) => (
            <path key={i} d={k.d} fill={k.name === "Saudi Arabia" ? "#4A3F2E" : "#3A3328"} stroke="#8F7A55" strokeWidth={1.1} vectorEffect="non-scaling-stroke" strokeOpacity={0.7} />
          ))}
        </g>
        {regions.map((r, i) => {
          const q = S(r.c), o = fadeIn(t, r.at ?? 0);
          const rx = ((r.rx ?? 2) * MAP.w) / (LON1 - LON0) * cam.z, ry = ((r.ry ?? 1) * MAP.h) / (LAT1 - LAT0) * cam.z;
          return (
            <g key={i} opacity={o}>
              <ellipse cx={q.x} cy={q.y} rx={rx} ry={ry} fill="url(#dots)" stroke={r.hi ? GOLD_L : "#C9A86A"} strokeOpacity={r.hi ? 0.9 : 0.45} strokeWidth={r.hi ? 2.5 : 1.5} strokeDasharray="7 7" />
              <text x={q.x} y={q.y + 10} textAnchor="middle" fontFamily={headlineFont} fontSize={34} fill="#E8D9B8" opacity={0.85} style={{ direction: "rtl" } as any}>{r.text}</text>
            </g>
          );
        })}
        {transect && (() => {
          const pts = transect.pts.map(S); const len = pts.reduce((s, q, i) => (i ? s + Math.hypot(q.x - pts[i - 1].x, q.y - pts[i - 1].y) : 0), 0);
          const d = prog(frame, fps, transect.at, transect.at + 1.6, DRAW_EASE);
          return <path d={"M" + pts.map((q) => `${q.x},${q.y}`).join("L")} fill="none" stroke={PARCH} strokeWidth={4} strokeDasharray={`${len}`} strokeDashoffset={len * (1 - d)} strokeLinecap="round" opacity={0.9} />;
        })()}
        {routes.map((r, i) => {
          const A = S(r.from), Bq = S(r.to);
          const mx = (A.x + Bq.x) / 2, my = (A.y + Bq.y) / 2 - (r.curve ?? 0.18) * Math.hypot(Bq.x - A.x, Bq.y - A.y);
          const d = prog(frame, fps, r.at, r.at + 1.2, DRAW_EASE);
          const L = Math.hypot(Bq.x - A.x, Bq.y - A.y) * 1.15;
          const ang = Math.atan2(Bq.y - my, Bq.x - mx);
          return (
            <g key={i}>
              <path d={`M${A.x},${A.y} Q${mx},${my} ${Bq.x},${Bq.y}`} fill="none" stroke={GOLD_L} strokeWidth={4} strokeDasharray={r.dashed ? "14 10" : `${L}`} strokeDashoffset={r.dashed ? 0 : L * (1 - d)} opacity={r.dashed ? d : 1} strokeLinecap="round" />
              {r.arrow !== false && d > 0.95 && <path d={`M0,0 L-22,-11 L-22,11 Z`} fill={GOLD_L} transform={`translate(${Bq.x} ${Bq.y}) rotate(${(ang * 180) / Math.PI})`} />}
            </g>
          );
        })}
        {scale && (() => {
          const A = S(scale.from), Bq = S(scale.to), o = fadeIn(t, scale.at);
          return (
            <g opacity={o}>
              <line x1={A.x} y1={A.y} x2={Bq.x} y2={Bq.y} stroke={PARCH} strokeWidth={3} strokeDasharray="10 8" />
              <circle cx={A.x} cy={A.y} r={7} fill={PARCH} /><circle cx={Bq.x} cy={Bq.y} r={7} fill={PARCH} />
            </g>
          );
        })()}
      </svg>
      {routes.filter((r) => r.label).map((r, i) => {
        const A = S(r.from), Bq = S(r.to), o = fadeIn(t, r.at + 1.0);
        return <div key={i} style={{ position: "absolute", left: (A.x + Bq.x) / 2 - 220 + (r.ldx ?? 0), top: (A.y + Bq.y) / 2 - 90 - 0.18 * Math.hypot(Bq.x - A.x, Bq.y - A.y) * 0.5 + (r.ldy ?? 0), width: 440, textAlign: "center", opacity: o, fontFamily: bodyFont, fontWeight: 700, fontSize: 36, color: GOLD_L, textShadow: "0 2px 8px rgba(0,0,0,.9)", direction: "rtl" }}>{r.label}</div>;
      })}
      {scale && (() => { const A = S(scale.from), Bq = S(scale.to); return <div style={{ position: "absolute", left: (A.x + Bq.x) / 2 - 200, top: Math.min(A.y, Bq.y) - 70, width: 400, textAlign: "center", opacity: fadeIn(t, scale.at + 0.3), fontFamily: bodyFont, fontWeight: 700, fontSize: 38, color: PARCH, textShadow: "0 2px 8px rgba(0,0,0,.9)", direction: "rtl" }}>{scale.label}</div>; })()}
      {transect?.label && <div style={{ position: "absolute", left: 0, right: 0, top: 120, textAlign: "center", opacity: fadeIn(t, transect.at + 1.4), fontFamily: bodyFont, fontSize: 34, color: PARCH, direction: "rtl", textShadow: "0 2px 8px rgba(0,0,0,.9)" }}>{transect.label}</div>}
      {pins.map((pn, i) => {
        const q = S(pn.ll), o = fadeIn(t, pn.at, 0.35), pop = interpolate(t, [pn.at, pn.at + 0.25, pn.at + 0.45], [0, 1.25, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
        const left = pn.side === "l";
        return (
          <div key={i} style={{ position: "absolute", left: q.x, top: q.y, opacity: o }}>
            <div style={{ position: "absolute", left: -13, top: -13, width: 26, height: 26, borderRadius: 13, background: pn.main ? RED : GOLD, border: `3px solid ${PARCH}`, transform: `scale(${pop})`, boxShadow: "0 0 0 8px rgba(0,0,0,.25)", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: bodyFont, fontSize: 14, color: PARCH, fontWeight: 700 }} />
            {pn.num && <div style={{ position: "absolute", left: -60, top: -64, width: 120, textAlign: "center", fontFamily: bodyFont, fontWeight: 700, fontSize: 30, color: GOLD_L, textShadow: "0 2px 6px #000" }}>{pn.num}</div>}
            <div style={{ position: "absolute", top: -34 + (pn.dy ?? 0), [left ? "right" : "left"]: 30, whiteSpace: "nowrap", direction: "rtl", background: "rgba(28,27,25,.86)", padding: "8px 18px", borderRight: `4px solid ${pn.main ? RED : GOLD}`, boxShadow: "0 8px 24px rgba(0,0,0,.5)" } as React.CSSProperties}>
              <div style={{ fontFamily: bodyFont, fontWeight: 700, fontSize: 32, color: PARCH }}>{pn.label}</div>
              {pn.sub && <div style={{ fontFamily: bodyFont, fontSize: 25, color: "#D9CBAA", marginTop: 2 }}>{pn.sub}</div>}
            </div>
          </div>
        );
      })}
      {ribbon && (
        <div style={{ position: "absolute", left: 0, right: 0, bottom: 70, display: "flex", justifyContent: "center", opacity: fadeIn(t, ribbon.at) }}>
          <div style={{ background: "rgba(243,235,219,.94)", color: INK, fontFamily: headlineFont, fontWeight: 700, fontSize: 44, padding: "12px 44px", direction: "rtl", boxShadow: "0 12px 40px rgba(0,0,0,.5)", borderTop: `4px solid ${GOLD}` }}>{ribbon.text}</div>
        </div>
      )}
      {note && <div style={{ position: "absolute", left: 40, bottom: 26, fontFamily: bodyFont, fontSize: 21, color: "rgba(243,235,219,.6)", direction: "rtl" }}>خريطة: Natural Earth · المواقع تقريبية</div>}
    </AbsoluteFill>
  );
};

/* ───────────────────────── paper cards ───────────────────────── */

export const CardLine: React.FC<{ text: string; at: number; tag?: Tag; size?: number; t: number; font?: string; color?: string; bold?: boolean }> = ({ text, at, tag, size = 58, t, font, color = INK, bold }) => {
  const { headlineFont } = useTheme();
  const a = fadeIn(t, at, 0.5);
  return (
    <div style={{ opacity: a, transform: `translateY(${(1 - a) * 18}px)`, display: "flex", alignItems: "center", gap: 26, direction: "rtl", fontFamily: font ?? headlineFont, fontWeight: bold ? 700 : 400, fontSize: size, color, lineHeight: 1.35 }}>
      {tag && <TagChip kind={tag} size={Math.max(26, size * 0.5)} />}
      <span>{text}</span>
    </div>
  );
};

/** text card on laid paper: optional title + lines that arrive on their own beats */
export const TextCard: React.FC<{ dur: number; title?: string; titleAt?: number; lines: { text: string; at: number; tag?: Tag; size?: number; bold?: boolean; color?: string }[]; credit?: string; align?: "center" | "right"; seed?: string; illus?: boolean }> = ({ dur, title, titleAt = 0.15, lines, credit, align = "right", seed = "tc", illus }) => {
  const { t } = useT();
  const { headlineFont } = useTheme();
  return (
    <AbsoluteFill>
      <LaidPaper seed={seed} dur={dur} push={0.035} />
      <AbsoluteFill style={{ padding: "110px 150px", display: "flex", flexDirection: "column", justifyContent: "center", alignItems: align === "center" ? "center" : "flex-end", gap: 30 }}>
        {title && (
          <div style={{ opacity: fadeIn(t, titleAt), direction: "rtl", textAlign: align === "center" ? "center" : "right" }}>
            <div style={{ fontFamily: headlineFont, fontWeight: 700, fontSize: 72, color: INK }}>{title}</div>
            <div style={{ height: 4, width: 160 * fadeIn(t, titleAt + 0.2, 0.7), background: GOLD, marginTop: 14, marginLeft: align === "center" ? "auto" : "auto", marginRight: align === "center" ? "auto" : 0 }} />
          </div>
        )}
        {lines.map((l, i) => <CardLine key={i} {...l} t={t} />)}
      </AbsoluteFill>
      {credit && <Credit text={credit} dark={false} />}
      {illus && <Illus />}
    </AbsoluteFill>
  );
};

/** one big statement; `second` arrives later */
export const Statement: React.FC<{ dur: number; text: string; second?: { text: string; at: number; color?: string }; dark?: boolean; img?: string; size?: number; credit?: string }> = ({ dur, text, second, dark = false, img, size = 92, credit }) => {
  const { t, frame, fps } = useT();
  const { headlineFont } = useTheme();
  const p = prog(frame, fps, 0, dur, (x) => x);
  const fg = dark || img ? PARCH : INK;
  return (
    <AbsoluteFill style={{ background: INK }}>
      {img ? (
        <Img src={src(img)} style={{ position: "absolute", inset: -40, width: "calc(100% + 80px)", height: "calc(100% + 80px)", objectFit: "cover", filter: "brightness(.33) saturate(.7) blur(2px)", transform: `scale(${1.04 + 0.05 * p})` }} />
      ) : dark ? null : <LaidPaper seed={"st" + text.length} dur={dur} />}
      <AbsoluteFill style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 34, padding: "0 140px", transform: `scale(${1 + 0.025 * p})` }}>
        <div style={{ opacity: fadeIn(t, 0.15, 0.6), fontFamily: headlineFont, fontWeight: 700, fontSize: size, color: fg, direction: "rtl", textAlign: "center", lineHeight: 1.3, textShadow: img ? "0 3px 18px rgba(0,0,0,.8)" : "none" }}>{text}</div>
        {second && <div style={{ opacity: fadeIn(t, second.at, 0.6), transform: `translateY(${(1 - fadeIn(t, second.at, 0.6)) * 16}px)`, fontFamily: headlineFont, fontSize: size * 0.62, color: second.color ?? (img || dark ? GOLD_L : RED), direction: "rtl", textAlign: "center", lineHeight: 1.35 }}>{second.text}</div>}
      </AbsoluteFill>
      {credit && <Credit text={credit} dark={!!(img || dark)} />}
    </AbsoluteFill>
  );
};

/* ───────────────────────── diagrams ───────────────────────── */

const rockPattern = (id: string) => (
  <filter id={id}>
    <feTurbulence type="fractalNoise" baseFrequency="0.018 0.06" numOctaves={4} seed={7} />
    <feColorMatrix type="matrix" values="0 0 0 0 0.36  0 0 0 0 0.24  0 0 0 0 0.16  0 0 0 0.6 0" />
    <feComposite in2="SourceGraphic" operator="in" />
  </filter>
);

/** a simple camel outline (naturalistic, side view) in a 0..400 × 0..300 box, feet at y=300 */
export const CAMEL_D =
  "M60,120 C52,96 58,70 78,62 C92,56 104,64 108,78 C112,92 112,108 120,118 C134,134 150,112 166,82 C182,52 222,40 252,58 C276,72 290,100 304,118 C318,136 336,140 346,160 C352,176 350,196 342,206 L338,300 M318,212 L322,300 M150,180 C140,196 138,214 140,228 L136,300 M168,186 L172,300 M150,180 C190,200 260,206 318,212 M108,78 C96,90 86,112 84,132 C82,150 96,170 120,176 C130,178 142,178 150,180";

/** stage-driven varnish explainer: dark varnish → fresh light line → varnish creeps back */
export const Varnish: React.FC<{ dur: number; engraveAt: number; returnAt: number; returnDur?: number; labels?: boolean; credit?: string }> = ({ dur, engraveAt, returnAt, returnDur = 4, labels = true, credit }) => {
  const { t, frame, fps } = useT();
  const { bodyFont, headlineFont } = useTheme();
  const e = prog(frame, fps, engraveAt, engraveAt + 1.8, DRAW_EASE);
  const r = prog(frame, fps, returnAt, returnAt + returnDur, (x) => x);
  const lineCol = `rgb(${Math.round(232 - r * 150)},${Math.round(206 - r * 140)},${Math.round(160 - r * 110)})`;
  const push = 1 + 0.04 * prog(frame, fps, 0, dur, (x) => x);
  const L = 1500;
  const stage = t < engraveAt ? 0 : t < returnAt ? 1 : 2;
  const caps = ["سطح الصخر: طبقة داكنة رقيقة", "النقش يكشف الحجر الفاتح تحتها", "الطبقة الداكنة تعود… ببطء شديد"];
  return (
    <AbsoluteFill style={{ background: "#2A1E16", overflow: "hidden" }}>
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0, transform: `scale(${push})` }}>
        <defs>{rockPattern("rk")}<linearGradient id="rkG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#6B4A33" /><stop offset="1" stopColor="#3E2A1E" /></linearGradient></defs>
        <rect width={1920} height={1080} fill="url(#rkG)" />
        <rect width={1920} height={1080} fill="#000" filter="url(#rk)" opacity={0.9} />
        <g transform="translate(560 250) scale(2.0)">
          <path d={CAMEL_D} fill="none" stroke="#1A120C" strokeOpacity={0.35} strokeWidth={22} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={L} strokeDashoffset={L * (1 - e)} transform="translate(2 3)" />
          <path d={CAMEL_D} fill="none" stroke={lineCol} strokeWidth={16} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={L} strokeDashoffset={L * (1 - e)} />
        </g>
      </svg>
      {labels && (
        <div style={{ position: "absolute", right: 80, bottom: 90, direction: "rtl", background: "rgba(28,27,25,.82)", borderRight: `5px solid ${GOLD}`, padding: "16px 30px" }}>
          <div style={{ fontFamily: bodyFont, fontSize: 26, color: GOLD_L, marginBottom: 4 }}>{ar(stage + 1)} / ٣</div>
          <div style={{ fontFamily: headlineFont, fontWeight: 700, fontSize: 50, color: PARCH }}>{caps[stage]}</div>
        </div>
      )}
      <Illus dark />
      {credit && <Credit text={credit} />}
      {void t}
    </AbsoluteFill>
  );
};

/** cliff elevation: two engraved surfaces at 34 m and 39 m, ~23 m long, narrow sloping ledge, drone (from Fig. 3 caption + text) */
export const Cliff: React.FC<{ dur: number; marksAt?: number; lenAt?: number; ledgeAt?: number; droneAt?: number; zoomLedge?: number }> = ({ dur, marksAt = 0.4, lenAt = 2.2, ledgeAt = 99, droneAt = 99, zoomLedge }) => {
  // FRONT ELEVATION, to scale (1 m = 15 px): panels at 34 m and 39 m above the ground, each above a narrow ledge;
  // the 23 m width is shown as a ground scale bar (not attributed to a specific panel). Cliff top height is schematic.
  const { t, frame, fps } = useT();
  const { bodyFont } = useTheme();
  const base = 960, mPx = 15;
  const y34 = base - 34 * mPx, y39 = base - 39 * mPx, top = base - 46 * mPx;
  const A = { x: 1000, w: 23 * mPx }, B = { x: 1460, w: 15 * mPx }, ph = 3 * mPx;
  const z = zoomLedge !== undefined ? 1 + 1.1 * prog(frame, fps, zoomLedge, zoomLedge + 2.5, DOC_EASE) : 1 + 0.03 * prog(frame, fps, 0, dur, (x) => x);
  const zo = zoomLedge !== undefined ? `${A.x + A.w / 2}px ${y34}px` : "50% 50%";
  const o = (at: number) => fadeIn(t, at);
  const drone = droneAt < 90 ? prog(frame, fps, droneAt, droneAt + 3, DOC_EASE) : 0;
  const face = `M0,1080 L0,${base} L520,${base} C640,${base - 30} 720,${base - 140} 790,${base - 300} L820,${top + 30} L880,${top} L1920,${top - 20} L1920,1080 Z`;
  const lbl: React.CSSProperties = { position: "absolute", fontFamily: bodyFont, fontWeight: 700, fontSize: 42, color: PARCH, textShadow: "0 2px 8px #000", direction: "rtl" };
  return (
    <AbsoluteFill style={{ background: "linear-gradient(#2C3A44,#5E6B6E 70%,#B9A27A)", overflow: "hidden" }}>
      <div style={{ position: "absolute", inset: 0, transform: `scale(${z})`, transformOrigin: zo }}>
        <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
          <defs>{rockPattern("ck")}</defs>
          <path d={face} fill="#8A5E3E" />
          <path d={face} fill="#000" filter="url(#ck)" opacity={0.8} />
          <rect x={0} y={base} width={1920} height={120} fill="#C8A874" />
          {/* narrow ledges (always visible, highlighted later) */}
          {[{ x: A.x - 30, w: A.w + 60, y: y34 }, { x: B.x - 30, w: B.w + 60, y: y39 }].map((l, i) => (
            <g key={i}>
              <rect x={l.x} y={l.y} width={l.w} height={6} fill="#5A3B26" />
              <rect x={l.x} y={l.y} width={l.w} height={6} fill={RED} opacity={o(ledgeAt)} />
            </g>
          ))}
          {/* engraved panels on the face, above the ledges */}
          <g opacity={o(marksAt)}>
            <rect x={A.x} y={y34 - ph} width={A.w} height={ph} fill="rgba(243,235,219,.14)" stroke={PARCH} strokeWidth={3} strokeDasharray="10 7" />
            <rect x={B.x} y={y39 - ph} width={B.w} height={ph} fill="rgba(243,235,219,.14)" stroke={PARCH} strokeWidth={3} strokeDasharray="10 7" />
          </g>
          {/* height rulers */}
          <g opacity={o(marksAt)} stroke={PARCH} strokeWidth={3}>
            <line x1={A.x - 60} y1={base} x2={A.x - 60} y2={y34} /><line x1={A.x - 78} y1={y34} x2={A.x - 42} y2={y34} /><line x1={A.x - 78} y1={base} x2={A.x - 42} y2={base} />
            <line x1={B.x + B.w + 60} y1={base} x2={B.x + B.w + 60} y2={y39} /><line x1={B.x + B.w + 42} y1={y39} x2={B.x + B.w + 78} y2={y39} /><line x1={B.x + B.w + 42} y1={base} x2={B.x + B.w + 78} y2={base} />
          </g>
          {/* 23 m scale bar on the ground */}
          <g opacity={o(lenAt)} stroke={GOLD_L} strokeWidth={4}>
            <line x1={A.x} y1={base + 40} x2={A.x + A.w} y2={base + 40} />
            <line x1={A.x} y1={base + 28} x2={A.x} y2={base + 52} /><line x1={A.x + A.w} y1={base + 28} x2={A.x + A.w} y2={base + 52} />
          </g>
          {/* human scale on the ground: 1.7 m */}
          <g transform={`translate(420 ${base - 1.7 * mPx})`}><rect x={-3} y={4} width={6} height={1.7 * mPx - 4} fill={PARCH} /><circle cx={0} cy={1} r={4} fill={PARCH} /></g>
          {drone > 0 && (
            <g transform={`translate(${560 + drone * 700} ${y39 - 120 - 30 * Math.sin(drone * 3)})`}>
              <rect x={-26} y={-5} width={52} height={10} rx={5} fill={PARCH} />
              <line x1={-38} y1={-11} x2={-16} y2={-11} stroke={PARCH} strokeWidth={3} /><line x1={16} y1={-11} x2={38} y2={-11} stroke={PARCH} strokeWidth={3} />
              <path d="M-14,7 L60,90 L-40,90 Z" fill={PARCH} opacity={0.12} />
            </g>
          )}
        </svg>
        <div style={{ ...lbl, left: A.x - 60 - 230, top: (base + y34) / 2 - 30, width: 200, textAlign: "right", opacity: o(marksAt) }}>{ar("34")} م</div>
        <div style={{ ...lbl, left: B.x + B.w + 80, top: (base + y39) / 2 - 30, width: 200, textAlign: "left", opacity: o(marksAt + 0.3) }}>{ar("39")} م</div>
        <div style={{ ...lbl, left: A.x - 200, top: base + 58, width: A.w + 400, textAlign: "center", fontSize: 34, color: INK, textShadow: "none", opacity: o(lenAt) }}>عرض اللوحة ≈ {ar("23")} م (بالمقياس نفسه)</div>
        <div style={{ position: "absolute", left: 360, top: base + 24, width: 120, textAlign: "center", fontFamily: bodyFont, fontSize: 24, color: INK }}>إنسان {ar("1.7")} م</div>
        {ledgeAt < 90 && <div style={{ ...lbl, left: A.x - 20, top: y34 + 24, opacity: o(ledgeAt + 0.3), fontSize: 36, background: "rgba(178,58,46,.92)", padding: "4px 16px", textShadow: "none" }}>حافة ضيقة مائلة: {ar("30")}–{ar("50")} سم</div>}
      </div>
      {droneAt < 90 && <div style={{ ...lbl, left: 0, right: 0, top: 110, textAlign: "center", fontWeight: 500, fontSize: 38, opacity: o(droneAt + 0.5) }}>التوثيق اليوم: طائرة مسيّرة ونموذج ثلاثي الأبعاد</div>}
      <Illus dark text="رسم توضيحي بالمقياس · الأبعاد من Guagnin et al. 2025" />
    </AbsoluteFill>
  );
};

/** trench cross-section under an engraved boulder (ARN3; schematic from the published description) */
export const Trench: React.FC<{ dur: number; cut?: number; fill?: number; tools?: number; samples?: number; hearth?: number; ring?: number; label?: { text: string; at: number }[]; zoom?: { at: number; x: number; y: number; z: number } }> = ({ dur, cut = 0.3, fill = 99, tools = 99, samples = 99, hearth = 99, ring = 99, label = [], zoom }) => {
  const { t, frame, fps } = useT();
  const { bodyFont } = useTheme();
  const G = 640; // ground line
  const f = prog(frame, fps, fill, fill + 2.6, DOC_EASE);
  const zz = zoom ? 1 + (zoom.z - 1) * prog(frame, fps, zoom.at, zoom.at + 2.2, DOC_EASE) : 1 + 0.03 * prog(frame, fps, 0, dur, (x) => x);
  const o = (at: number) => fadeIn(t, at);
  return (
    <AbsoluteFill style={{ background: "linear-gradient(#2B3238,#4C5052 55%,#2A2420)", overflow: "hidden" }}>
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0, transform: `scale(${zz})`, transformOrigin: zoom ? `${zoom.x}px ${zoom.y}px` : "50% 50%" }}>
        <defs>{rockPattern("tr")}</defs>
        {/* boulder */}
        <path d={`M380,${G + 220} L420,180 C520,120 1180,110 1320,170 L1400,${G + 220} Z`} fill="#7A5236" />
        <path d={`M380,${G + 220} L420,180 C520,120 1180,110 1320,170 L1400,${G + 220} Z`} fill="#000" filter="url(#tr)" opacity={0.8} />
        {/* two camels (outline) — legs go below the sand line */}
        <g transform="translate(470 300) scale(1.25)"><path d={CAMEL_D} fill="none" stroke={WHITE_TR} strokeWidth={6} strokeLinecap="round" opacity={0.95} /></g>
        <g transform="translate(860 330) scale(1.1)"><path d={CAMEL_D} fill="none" stroke={WHITE_TR} strokeWidth={6} strokeLinecap="round" opacity={0.85} /></g>
        {/* ancient sand layers (rise with `fill`) */}
        <rect x={0} y={G + 160 - 160 * f} width={1920} height={1080} fill="#C9A46E" opacity={0.96} />
        <rect x={0} y={G + 230} width={1920} height={1080} fill="#B08A57" />
        <rect x={0} y={G + 300} width={1920} height={1080} fill="#9C7647" />
        {[0, 1, 2].map((i) => <line key={i} x1={0} x2={1920} y1={G + 230 + i * 70} y2={G + 230 + i * 70} stroke="#5E4428" strokeOpacity={0.5} strokeWidth={2} />)}
        {/* modern surface */}
        <rect x={0} y={G} width={1920} height={10} fill="#E0C48E" opacity={f} />
        {/* trench 2 m × 1 m */}
        <g opacity={o(cut)}>
          <rect x={560} y={G} width={500} height={300} fill="rgba(20,16,12,.25)" stroke={PARCH} strokeWidth={4} strokeDasharray="16 10" />
        </g>
        {/* tools */}
        {[[620, 860], [700, 880], [760, 850], [830, 875], [900, 860], [960, 882], [1010, 855]].map(([x, y], i) => (
          <path key={i} d={`M${x},${y} l14,-8 l12,10 l-10,10 z`} fill="#3A2C20" stroke={PARCH} strokeWidth={2} opacity={o(tools + i * 0.12)} />
        ))}
        {/* samples */}
        {[[680, 800], [940, 810]].map(([x, y], i) => (
          <g key={i} opacity={o(samples + i * 0.5)}><circle cx={x} cy={y} r={18} fill={GOLD} stroke={INK} strokeWidth={3} /><circle cx={x} cy={y} r={34} fill="none" stroke={GOLD_L} strokeWidth={2} opacity={0.7} /></g>
        ))}
        {/* hearth in trench 2 */}
        <g opacity={o(hearth)}>
          <rect x={1180} y={G} width={300} height={260} fill="rgba(20,16,12,.25)" stroke={PARCH} strokeWidth={4} strokeDasharray="16 10" />
          <ellipse cx={1330} cy={G + 190} rx={70} ry={22} fill="#2A1B12" />
          <circle cx={1300} cy={G + 180} r={9} fill="#5A3A26" /><circle cx={1350} cy={G + 186} r={8} fill="#5A3A26" />
        </g>
        {/* 200 m ring */}
        <g opacity={o(ring)}><ellipse cx={900} cy={G - 60} rx={820} ry={420} fill="none" stroke={GOLD_L} strokeWidth={4} strokeDasharray="18 12" /></g>
      </svg>
      {o(cut) > 0 && <div style={{ position: "absolute", left: 560, top: G + 312, width: 500, textAlign: "center", opacity: o(cut + 0.3) * (t < tools ? 1 : 0.0), fontFamily: bodyFont, fontWeight: 700, fontSize: 38, color: PARCH, textShadow: "0 2px 8px #000" }}>خندق: {ar(2)} م × {ar(1)} م</div>}
      {label.map((l, i) => (
        <div key={i} style={{ position: "absolute", right: 80, top: 90 + i * 84, opacity: o(l.at), direction: "rtl", fontFamily: bodyFont, fontWeight: 700, fontSize: 40, color: PARCH, background: "rgba(28,27,25,.84)", padding: "8px 24px", borderRight: `5px solid ${GOLD}` }}>{l.text}</div>
      ))}
      <Illus dark text="رسم توضيحي من وصف الدراسة" />
    </AbsoluteFill>
  );
};

/** luminescence explainer: a grain in sunlight → buried → its "clock" runs until the lab reads it */
export const Osl: React.FC<{ dur: number; buryAt?: number; labAt?: number }> = ({ dur, buryAt = 2.2, labAt = 5.2 }) => {
  const { t, frame, fps } = useT();
  const { bodyFont, headlineFont } = useTheme();
  const b = prog(frame, fps, buryAt, buryAt + 1.8, DOC_EASE);
  const clock = t < buryAt + 1.2 ? 0 : (t - buryAt - 1.2) * 70;
  const lab = fadeIn(t, labAt);
  const cap = t < buryAt ? "حبة الرمل في ضوء الشمس: «ساعتها» صفر" : t < labAt ? "دُفنت في الظلام: الساعة تبدأ العدّ" : "في المختبر: نقرأ كم مرّ منذ آخر ضوء";
  return (
    <AbsoluteFill style={{ background: "linear-gradient(#2E3B45,#1C1B19)", overflow: "hidden" }}>
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0, transform: `scale(${1 + 0.03 * prog(frame, fps, 0, dur, (x) => x)})` }}>
        {/* sun rays */}
        <g opacity={1 - b}>{Array.from({ length: 9 }).map((_, i) => <line key={i} x1={600 + i * 90} y1={0} x2={860 + i * 20} y2={520} stroke="#F1D99A" strokeWidth={6} opacity={0.35} />)}</g>
        {/* sand layers coming down */}
        <rect x={0} y={1080 - 520 * b} width={1920} height={600} fill="#B89260" />
        {[0, 1, 2, 3].map((i) => <line key={i} x1={0} x2={1920} y1={1080 - 520 * b + 110 * (i + 1)} y2={1080 - 520 * b + 110 * (i + 1)} stroke="#6E5233" strokeWidth={2} opacity={0.5 * b} />)}
        <circle cx={960} cy={600} r={64} fill="#E8D3A2" stroke="#8C6A43" strokeWidth={5} />
        {/* clock */}
        <g transform="translate(960 600)" opacity={b}>
          <circle r={34} fill="none" stroke={INK} strokeWidth={4} />
          <line x1={0} y1={0} x2={Math.sin((clock * Math.PI) / 180) * 26} y2={-Math.cos((clock * Math.PI) / 180) * 26} stroke={RED} strokeWidth={5} strokeLinecap="round" />
        </g>
        <g opacity={lab}><rect x={1240} y={360} width={420} height={260} rx={14} fill="#2B2A27" stroke={GOLD} strokeWidth={4} /><path d="M1280,560 L1360,520 L1420,540 L1500,450 L1620,430" fill="none" stroke={GOLD_L} strokeWidth={6} /></g>
      </svg>
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 110, textAlign: "center", direction: "rtl", fontFamily: headlineFont, fontWeight: 700, fontSize: 54, color: PARCH, textShadow: "0 2px 10px #000" }}>{cap}</div>
      <div style={{ position: "absolute", right: 80, top: 80, direction: "rtl", fontFamily: bodyFont, fontSize: 34, color: GOLD_L }}>التأريخ بالتألق الضوئي (OSL)</div>
      <Illus dark />
    </AbsoluteFill>
  );
};

/** measured dates on a ka axis with error bars (values: S01 Table 1 + text) */
export const DatesCard: React.FC<{ dur: number; items: { label: string; v: number; err: number; at: number; c14?: boolean }[]; title?: string; foot?: { text: string; at: number } }> = ({ dur, items, title = "قِيس", foot }) => {
  const { t } = useT();
  const { bodyFont, headlineFont } = useTheme();
  const k0 = 9.5, k1 = 15; // axis ka (older → right, RTL reading)
  const X = (k: number) => 260 + ((k - k0) / (k1 - k0)) * 1400;
  return (
    <AbsoluteFill>
      <LaidPaper seed="dates" dur={dur} />
      <div style={{ position: "absolute", right: 150, top: 90, display: "flex", gap: 24, alignItems: "center", direction: "rtl" }}>
        <TagChip kind="m" label={title} size={40} />
        <span style={{ fontFamily: headlineFont, fontWeight: 700, fontSize: 56, color: INK }}>أعمار مختبرية بهوامش خطئها</span>
      </div>
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
        <line x1={X(k0)} x2={X(k1)} y1={860} y2={860} stroke={INK} strokeWidth={3} />
        {[10, 11, 12, 13, 14, 15].map((k) => (
          <g key={k}><line x1={X(k)} x2={X(k)} y1={850} y2={872} stroke={INK} strokeWidth={3} /></g>
        ))}
        {items.map((it, i) => {
          const y = 300 + i * 140, o = fadeIn(t, it.at), d = fadeIn(t, it.at + 0.2, 0.8);
          return (
            <g key={i} opacity={o}>
              <line x1={X(it.v - it.err * d)} x2={X(it.v + it.err * d)} y1={y} y2={y} stroke={it.c14 ? RED : GOLD} strokeWidth={10} strokeLinecap="round" opacity={0.7} />
              <circle cx={X(it.v)} cy={y} r={16} fill={it.c14 ? RED : GOLD} stroke={INK} strokeWidth={3} />
              <line x1={X(it.v)} x2={X(it.v)} y1={y + 20} y2={860} stroke={INK} strokeOpacity={0.18} strokeWidth={2} strokeDasharray="6 8" />
            </g>
          );
        })}
      </svg>
      {[10, 11, 12, 13, 14, 15].map((k) => <div key={k} style={{ position: "absolute", left: X(k) - 60, top: 884, width: 120, textAlign: "center", fontFamily: bodyFont, fontSize: 30, color: INK }}>{ar(k)}</div>)}
      <div style={{ position: "absolute", left: 0, right: 0, top: 940, textAlign: "center", fontFamily: bodyFont, fontSize: 28, color: STONE, direction: "rtl" }}>ألف سنة مضت ←  الأقدم إلى اليمين</div>
      {items.map((it, i) => (
        <div key={i} style={{ position: "absolute", left: X(it.v) - 300, top: 300 + i * 140 - 78, width: 600, textAlign: "center", opacity: fadeIn(t, it.at + 0.3), fontFamily: bodyFont, fontWeight: 700, fontSize: 36, color: INK, direction: "rtl" }}>
          {ar(it.v.toFixed(it.c14 ? 2 : 1))} ± {ar(it.err.toFixed(it.c14 ? 2 : 1))} ألف سنة <span style={{ fontWeight: 400, color: STONE }}>· {it.label}</span>
        </div>
      ))}
      {foot && <div style={{ position: "absolute", left: 0, right: 0, bottom: 40, textAlign: "center", opacity: fadeIn(t, foot.at), fontFamily: bodyFont, fontSize: 30, color: INK, direction: "rtl" }}>{foot.text}</div>}
      <Credit text="المصدر: Guagnin et al. 2025، الجدول 1" dark={false} />
    </AbsoluteFill>
  );
};

/** share of identifiable engraved animals (S01: camels 72 %, ibex 12 %, equids 10 %, gazelles 5 %) */
export const Fauna: React.FC<{ dur: number; at?: number }> = ({ dur, at = 0.4 }) => {
  const { t } = useT();
  const { bodyFont, headlineFont } = useTheme();
  const rows = [["جمال", 72], ["وعول", 12], ["حمير برية", 10], ["غزلان", 5]] as const;
  return (
    <AbsoluteFill>
      <LaidPaper seed="fauna" dur={dur} />
      <div style={{ position: "absolute", right: 150, top: 110, fontFamily: headlineFont, fontWeight: 700, fontSize: 60, color: INK, direction: "rtl" }}>الحيوانات المنقوشة التي أمكن تمييزها</div>
      {rows.map(([n, v], i) => {
        const a = fadeIn(t, at + i * 0.7, 0.9);
        return (
          <div key={i} style={{ position: "absolute", right: 150, top: 280 + i * 150, width: 1620, height: 100, direction: "rtl", display: "flex", alignItems: "center", gap: 30 }}>
            <div style={{ width: 260, fontFamily: headlineFont, fontWeight: 700, fontSize: 52, color: INK, textAlign: "right", opacity: fadeIn(t, at + i * 0.7) }}>{n}</div>
            <div style={{ height: 70, width: (v / 72) * 1100 * a, background: i === 0 ? GOLD : STONE, boxShadow: "0 6px 16px rgba(0,0,0,.2)" }} />
            <div style={{ fontFamily: bodyFont, fontWeight: 700, fontSize: 50, color: INK, opacity: fadeIn(t, at + i * 0.7 + 0.6) }}>{ar(v)}٪</div>
          </div>
        );
      })}
      <Credit text="المصدر: Guagnin et al. 2025" dark={false} />
    </AbsoluteFill>
  );
};

/** seasonal playa: a shallow basin that fills and dries */
export const Playa: React.FC<{ dur: number; cycles?: boolean; caption?: string; capAt?: number }> = ({ dur, cycles = true, caption, capAt = 0.5 }) => {
  const { t, frame, fps } = useT();
  const { headlineFont } = useTheme();
  const w = cycles ? 0.5 - 0.5 * Math.cos((t / 3.2) * Math.PI * 2) : prog(frame, fps, 0.5, 2.5, DOC_EASE) * 0.8;
  return (
    <AbsoluteFill style={{ background: "linear-gradient(#3A4A55,#8A8170 60%,#BFA176)", overflow: "hidden" }}>
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0, transform: `scale(${1 + 0.03 * prog(frame, fps, 0, dur, (x) => x)})` }}>
        <path d="M0,600 C300,590 520,610 640,640 C800,700 1120,700 1280,640 C1400,610 1620,590 1920,600 L1920,1080 L0,1080 Z" fill="#C8A874" />
        <clipPath id="basin"><path d="M640,640 C800,700 1120,700 1280,640 Z" /></clipPath>
        <rect x={600} y={700 - 60 * w} width={720} height={80} fill="#5C8BA0" opacity={0.85 * Math.min(1, w * 1.6)} clipPath="url(#basin)" />
        <path d="M640,640 C800,700 1120,700 1280,640" fill="none" stroke="#8C6A43" strokeWidth={4} />
        {[0, 1, 2].map((i) => <path key={i} d={`M${700 + i * 160},${676 + (i % 2) * 6} l40,6 l30,-8`} stroke="#7A5A35" strokeWidth={2} fill="none" opacity={1 - w} />)}
      </svg>
      {caption && <div style={{ position: "absolute", left: 0, right: 0, bottom: 120, textAlign: "center", opacity: fadeIn(t, capAt), direction: "rtl", fontFamily: headlineFont, fontWeight: 700, fontSize: 56, color: INK }}>{caption}</div>}
      <Illus />
    </AbsoluteFill>
  );
};

/** 25 → 8 ka timeline: LGM, the empty gap, the Nefud point, the humid phase (older on the right) */
export const Timeline: React.FC<{ dur: number; gapAt?: number; qAt?: number; dotAt?: number; humidAt?: number; waterAt?: number }> = ({ dur, gapAt = 99, qAt = 99, dotAt = 99, humidAt = 0.6, waterAt = 99 }) => {
  const { t, frame, fps } = useT();
  const { bodyFont, headlineFont } = useTheme();
  const X = (k: number) => 1760 - ((26 - k) / (26 - 7)) * 1600; // 26 ka right → 7 ka left
  const Y = 560;
  const push = 1 + 0.03 * prog(frame, fps, 0, dur, (x) => x);
  const o = (at: number) => fadeIn(t, at);
  return (
    <AbsoluteFill>
      <LaidPaper seed="tl" dur={dur} />
      <AbsoluteFill style={{ transform: `scale(${push})` }}>
        <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
          <line x1={X(26)} x2={X(7)} y1={Y} y2={Y} stroke={INK} strokeWidth={4} />
          {[25, 20, 15, 10].map((k) => <line key={k} x1={X(k)} x2={X(k)} y1={Y - 14} y2={Y + 14} stroke={INK} strokeWidth={3} />)}
          <rect x={X(25) < X(20) ? X(25) : X(20)} y={Y - 80} width={Math.abs(X(20) - X(25))} height={50} fill={STONE} opacity={0.75 * o(0.3)} />
          <rect x={X(10)} y={Y - 80} width={Math.abs(X(10) - X(20))} height={50} fill="none" stroke={RED} strokeWidth={4} strokeDasharray="14 10" opacity={o(gapAt)} />
          <rect x={X(7)} y={Y - 80} width={Math.abs(X(7) - X(10))} height={50} fill="#6E9A84" opacity={0.75 * o(humidAt)} />
          <rect x={X(13)} y={Y + 40} width={Math.abs(X(13) - X(16))} height={18} fill="#5C8BA0" opacity={0.8 * o(waterAt)} />
          <circle cx={X(12)} cy={Y - 55} r={24 * o(dotAt)} fill={GOLD} stroke={INK} strokeWidth={4} />
        </svg>
        {[25, 20, 15, 10].map((k) => <div key={k} style={{ position: "absolute", left: X(k) - 70, top: Y + 26, width: 140, textAlign: "center", fontFamily: bodyFont, fontSize: 32, color: INK }}>{ar(k)}</div>)}
        <div style={{ position: "absolute", left: 0, right: 0, top: Y + 80, textAlign: "center", fontFamily: bodyFont, fontSize: 28, color: STONE, direction: "rtl" }}>ألف سنة مضت · الأقدم إلى اليمين</div>
        <div style={{ position: "absolute", left: X(20), width: Math.abs(X(25) - X(20)), top: Y - 160, textAlign: "center", opacity: o(0.3), fontFamily: bodyFont, fontWeight: 700, fontSize: 32, color: INK, direction: "rtl" }}>ذروة العصر الجليدي الأخير</div>
        <div style={{ position: "absolute", left: X(10), width: Math.abs(X(20) - X(10)), top: Y - 160, textAlign: "center", opacity: o(gapAt), fontFamily: bodyFont, fontWeight: 700, fontSize: 34, color: RED, direction: "rtl" }}>لا مواقع أثرية مؤرّخة في شمال الجزيرة</div>
        <div style={{ position: "absolute", left: X(10) - 20, width: Math.abs(X(20) - X(10)) + 40, top: Y - 300, textAlign: "center", opacity: o(qAt), fontFamily: headlineFont, fontWeight: 700, fontSize: 64, color: RED, direction: "rtl" }}>افتراض: هل هُجرت المنطقة؟</div>
        <div style={{ position: "absolute", left: X(7) - 10, width: Math.abs(X(10) - X(7)) + 20, top: Y - 160, textAlign: "center", opacity: o(humidAt), fontFamily: bodyFont, fontWeight: 700, fontSize: 30, color: INK, direction: "rtl" }}>المرحلة الرطبة</div>
        <div style={{ position: "absolute", left: X(12) - 260, width: 520, top: Y - 260, textAlign: "center", opacity: o(dotAt + 0.3), fontFamily: headlineFont, fontWeight: 700, fontSize: 52, color: INK, direction: "rtl" }}>النفود ≈ {ar(12)} ألف سنة</div>
        <div style={{ position: "absolute", left: X(13) - 40, width: Math.abs(X(16) - X(13)) + 80, top: Y + 130, textAlign: "center", opacity: o(waterAt), fontFamily: bodyFont, fontWeight: 700, fontSize: 30, color: "#36667A", direction: "rtl" }}>عودة الماء السطحي: ≈ {ar(16)} (المِسْمى) · ≈ {ar(13)} (عرنان)</div>
      </AbsoluteFill>
      <Credit text="المصدر: Guagnin et al. 2025" dark={false} />
    </AbsoluteFill>
  );
};

/** finds board: schematic icons (NOT photos of the finds) */
export const Finds: React.FC<{ dur: number; items: { kind: "point" | "bead" | "pigment" | "grind" | "shell" | "tool"; label: string; at: number }[]; title?: string }> = ({ dur, items, title }) => {
  const { t, frame, fps } = useT();
  const { bodyFont, headlineFont } = useTheme();
  const icon = (k: string) => {
    switch (k) {
      case "point": return <path d="M60,6 L84,70 L72,150 L48,150 L36,70 Z" fill="#9A8B74" stroke={INK} strokeWidth={4} />;
      case "bead": return <g><circle cx={60} cy={80} r={46} fill="#5E8C6A" stroke={INK} strokeWidth={4} /><circle cx={60} cy={80} r={12} fill="#EDE0C6" stroke={INK} strokeWidth={3} /></g>;
      case "pigment": return <path d="M20,110 L40,50 L90,40 L108,90 L80,128 Z" fill="#4F8F6E" stroke={INK} strokeWidth={4} />;
      case "grind": return <g><ellipse cx={60} cy={110} rx={56} ry={22} fill="#8C7A62" stroke={INK} strokeWidth={4} /><ellipse cx={60} cy={78} rx={30} ry={14} fill="#A8957A" stroke={INK} strokeWidth={4} /></g>;
      case "shell": return <path d="M20,140 C40,100 70,50 100,14 L108,20 C86,60 60,110 34,146 Z" fill="#EFE6D2" stroke={INK} strokeWidth={4} />;
      default: return <path d="M20,90 C20,50 50,30 80,36 C108,42 112,80 100,108 C88,134 40,136 20,90 Z" fill="#9C8466" stroke={INK} strokeWidth={4} />;
    }
  };
  const n = items.length, gap = 1500 / n;
  return (
    <AbsoluteFill>
      <LaidPaper seed="finds" dur={dur} />
      {title && <div style={{ position: "absolute", right: 150, top: 110, fontFamily: headlineFont, fontWeight: 700, fontSize: 60, color: INK, direction: "rtl", opacity: fadeIn(t, 0.1) }}>{title}</div>}
      {items.map((it, i) => {
        const a = fadeIn(t, it.at, 0.5), cx = 1710 - gap / 2 - i * gap;
        return (
          <div key={i} style={{ position: "absolute", left: cx - 180, top: 360, width: 360, opacity: a, transform: `translateY(${(1 - a) * 30}px) scale(${1 + 0.03 * prog(frame, fps, 0, dur, (x) => x)})`, textAlign: "center" }}>
            <svg width={240} height={240} viewBox="0 0 120 160" style={{ filter: "drop-shadow(0 10px 14px rgba(0,0,0,.3))" }}>{icon(it.kind)}</svg>
            <div style={{ fontFamily: bodyFont, fontWeight: 700, fontSize: 38, color: INK, direction: "rtl", marginTop: 20, lineHeight: 1.3 }}>{it.label}</div>
          </div>
        );
      })}
      <Illus text="رسوم توضيحية · ليست صور القطع" />
    </AbsoluteFill>
  );
};

/** footprints in mud (schematic) */
export const Footprints: React.FC<{ dur: number }> = ({ dur }) => {
  const { t, frame, fps } = useT();
  const { bodyFont } = useTheme();
  const foot = "M0,-40 C14,-40 18,-20 16,0 C14,24 10,40 0,42 C-10,40 -14,22 -14,0 C-14,-22 -12,-40 0,-40 Z";
  return (
    <AbsoluteFill style={{ background: "#8E7A5E", overflow: "hidden" }}>
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0, transform: `scale(${1.02 + 0.05 * prog(frame, fps, 0, dur, (x) => x)})` }}>
        {Array.from({ length: 7 }).map((_, i) => (
          <g key={i} transform={`translate(${520 + i * 150} ${560 + (i % 2 ? -60 : 60)}) rotate(${-80}) scale(1.6)`} opacity={fadeIn(t, 0.3 + i * 0.35)}>
            <path d={foot} fill="#5E4E3A" opacity={0.8} />
          </g>
        ))}
        <g opacity={fadeIn(t, 3)} transform="translate(1500 300)"><ellipse rx={70} ry={58} fill="#5E4E3A" opacity={0.7} /><ellipse cx={170} cy={60} rx={66} ry={54} fill="#5E4E3A" opacity={0.7} /></g>
      </svg>
      <div style={{ position: "absolute", right: 80, bottom: 90, direction: "rtl", fontFamily: bodyFont, fontWeight: 700, fontSize: 42, color: PARCH, background: "rgba(28,27,25,.84)", padding: "10px 26px", borderRight: `5px solid ${GOLD}`, opacity: fadeIn(t, 0.6) }}>سبع بصمات بشرية · وآثار فيلة وجمال</div>
      <Illus dark />
    </AbsoluteFill>
  );
};

/** two-column board: what the evidence shows / does not show */
export const TwoCol: React.FC<{ dur: number; yes: { text: string; at: number }[]; no: { text: string; at: number }[] }> = ({ dur, yes, no }) => {
  const { t } = useT();
  const { headlineFont, bodyFont } = useTheme();
  const col = (title: string, rows: { text: string; at: number }[], c: string, x: number, mark: string) => (
    <div style={{ position: "absolute", left: x, top: 150, width: 760, direction: "rtl" }}>
      <div style={{ fontFamily: headlineFont, fontWeight: 700, fontSize: 64, color: c, borderBottom: `4px solid ${c}`, paddingBottom: 10 }}>{title}</div>
      {rows.map((r, i) => (
        <div key={i} style={{ opacity: fadeIn(t, r.at), transform: `translateY(${(1 - fadeIn(t, r.at)) * 14}px)`, fontFamily: bodyFont, fontWeight: 500, fontSize: 42, color: INK, marginTop: 30, display: "flex", gap: 18, lineHeight: 1.35 }}>
          <span style={{ color: c, fontWeight: 700 }}>{mark}</span><span>{r.text}</span>
        </div>
      ))}
    </div>
  );
  return (
    <AbsoluteFill>
      <LaidPaper seed="twocol" dur={dur} />
      {col("تثبته الأدلة", yes, GOLD, 1010, "✓")}
      {col("لا تثبته", no, RED, 150, "✗")}
      <div style={{ position: "absolute", left: 958, top: 170, width: 3, height: 760, background: "rgba(28,27,25,.2)" }} />
    </AbsoluteFill>
  );
};

/** episode title card (≤ 2.3 s) */
export const TitleCard: React.FC<{ dur: number }> = ({ dur }) => {
  const { t, frame, fps } = useT();
  const { headlineFont } = useTheme();
  const o = fadeIn(t, 0.1, 0.5) * (1 - fadeIn(t, dur - 0.45, 0.4));
  return (
    <AbsoluteFill style={{ background: INK, alignItems: "center", justifyContent: "center" }}>
      <div style={{ opacity: o, transform: `scale(${1 + 0.03 * prog(frame, fps, 0, dur, (x) => x)})`, textAlign: "center" }}>
        <div style={{ width: 120 * fadeIn(t, 0.2, 0.8), height: 3, background: GOLD, margin: "0 auto 26px" }} />
        <div style={{ fontFamily: headlineFont, fontWeight: 700, fontSize: 120, color: PARCH, direction: "rtl" }}>ما الذي تحفظه الرمال؟</div>
      </div>
    </AbsoluteFill>
  );
};

export const SourceCard: React.FC<{ dur: number }> = ({ dur }) => {
  const { t } = useT();
  const { headlineFont, bodyFont, monoFont } = useTheme();
  // v2 (owner 2026-12-20): journal + date only, read quickly; the DOI goes into the video description.
  const rows = [
    { text: "Nature Communications · سبتمبر ٢٠٢٥", at: 0.5, mono: false },
  ];
  return (
    <AbsoluteFill>
      <LaidPaper seed="src" dur={dur} />
      <div style={{ position: "absolute", left: 300, right: 300, top: 330, background: "linear-gradient(172deg,#f6eedc,#e6d6b4)", boxShadow: "0 30px 60px rgba(0,0,0,.35)", padding: "60px 70px", direction: "rtl", transform: `rotate(-0.8deg)` }}>
        <div style={{ fontFamily: headlineFont, fontWeight: 700, fontSize: 58, color: INK, opacity: fadeIn(t, 0.1) }}>نُشرت النتائج</div>
        {rows.map((r, i) => <div key={i} style={{ marginTop: 26, opacity: fadeIn(t, r.at), fontFamily: r.mono ? monoFont : bodyFont, fontSize: r.mono ? 32 : 42, color: r.mono ? STONE : INK, direction: r.mono ? "ltr" : "rtl", textAlign: "right" }}>{r.text}</div>)}
      </div>
    </AbsoluteFill>
  );
};

/** full-frame fade to black over the last `d` seconds of the parent sequence */
export const FadeOut: React.FC<{ dur: number; d?: number }> = ({ dur, d = 1.6 }) => {
  const { t } = useT();
  return <AbsoluteFill style={{ background: "#000", opacity: interpolate(t, [dur - d, dur], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) }} />;
};
