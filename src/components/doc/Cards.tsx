import React from "react";
import { AbsoluteFill, Img, random, useCurrentFrame, useVideoConfig } from "remotion";
import { useTheme } from "../../engine/theme";
import { DOC_EASE, DRAW_EASE, jit, prog, src } from "./util";
import { TypewriterText } from "./Annotate";

/**
 * Riwaq Cards & Collage kit v2 (owner request 2026-12-08: «زيادة البطاقات والعناصر والصور»).
 * Every card lives on a real ground (laid paper or a defocused chapter photo) — never a flat fill
 * (owner rule 2026-12-06). No tags/HUD/file IDs: a card carries content only (a name, a number,
 * a quote, a date), never meta text. All cards move (slow push / settle), so pacing_qc never flags FROZEN.
 *
 *   LaidPaper     laid-paper ground (fibres + chain lines + warm falloff), library version of the E2 one
 *   PhotoBed      defocused, sepia-toned chapter photo used as a ground for cards
 *   TapeStrip / PinHead   collage fasteners
 *   PhotoPrint    a mounted photo print that drops/slides onto the desk and settles (building block)
 *   PhotoDeal     3–6 prints dealt onto the desk on the beat; then one comes forward, the rest defocus
 *   PortraitArch  portrait in the رِواق pointed-arch window + name (Amiri) + years (Plex Mono)
 *   FigureCard    a big number that counts up on a paper slip + optional ≤4-word hand note
 *   QuoteSlip     a quote typed onto a torn strip, one stressed word gets a marker sweep
 *   CompareCards  two prints side by side; focus alternates between them on the given beats
 */

const AR_DIG = "٠١٢٣٤٥٦٧٨٩";
export const toArabicDigits = (s: string | number) => String(s).replace(/[0-9]/g, (d) => AR_DIG[+d]);

/* ───────── grounds ───────── */

export const LaidPaper: React.FC<{ tone?: number; seed?: string; push?: number; dur?: number; children?: React.ReactNode }> = ({ tone = 0, seed = "lp", push = 0.03, dur = 5, children }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const p = prog(frame, fps, 0, dur, (x) => x);
  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      <AbsoluteFill style={{ transform: `scale(${1 + push * p}) rotate(${jit(seed + "r") * 0.5}deg)` }}>
        <AbsoluteFill style={{ background: `radial-gradient(ellipse at 45% 40%, #F6EFDF 0%, #EDE0C6 ${55 - tone * 10}%, #D3BC92 100%)` }} />
        <svg width={width} height={height} style={{ position: "absolute", inset: 0, mixBlendMode: "multiply", opacity: 0.55 }}>
          <filter id={`lpf-${seed}`}>
            <feTurbulence type="fractalNoise" baseFrequency="0.012 0.05" numOctaves={4} seed={Math.floor(random(seed) * 90)} />
            <feColorMatrix type="matrix" values="0 0 0 0 0.55  0 0 0 0 0.42  0 0 0 0 0.26  0 0 0 0.55 0" />
          </filter>
          <rect width={width} height={height} filter={`url(#lpf-${seed})`} />
          {Array.from({ length: 14 }).map((_, i) => (
            <line key={i} x1={(i + 0.5) * (width / 14)} x2={(i + 0.5) * (width / 14) + 6} y1={0} y2={height} stroke="#8C6A43" strokeOpacity={0.07} strokeWidth={2} />
          ))}
        </svg>
        <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 50%, rgba(0,0,0,0) 55%, rgba(74,47,29,.30) 100%)" }} />
        {children}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

export const PhotoBed: React.FC<{ image: string; dur?: number; blur?: number; light?: number; seed?: string }> = ({ image, dur = 5, blur = 7, light = 0.45, seed = "pb" }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = prog(frame, fps, 0, dur, (x) => x);
  const dir = random(seed) > 0.5 ? 1 : -1;
  return (
    <AbsoluteFill style={{ overflow: "hidden", background: "linear-gradient(135deg,#3a2c1f,#1c1712 60%,#3a2a1c)" }}>
      <Img src={src(image)} style={{ position: "absolute", inset: -60, width: "calc(100% + 120px)", height: "calc(100% + 120px)", objectFit: "cover", transform: `scale(${1.04 + 0.05 * p}) translateX(${dir * (p - 0.5) * 40}px)`, filter: `blur(${blur}px) sepia(.5) saturate(.85) contrast(1.06) brightness(${light})` }} />
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 46%, rgba(40,28,18,0) 0%, rgba(28,22,16,.55) 90%)" }} />
      <AbsoluteFill style={{ background: "linear-gradient(160deg, rgba(194,164,105,.22) 0%, rgba(28,27,25,0) 45%, rgba(74,47,29,.25) 100%)" }} />
    </AbsoluteFill>
  );
};

/* ───────── fasteners ───────── */

export const TapeStrip: React.FC<{ x: number; y: number; w?: number; rot?: number; opacity?: number }> = ({ x, y, w = 140, rot = -4, opacity = 1 }) => (
  <div style={{ position: "absolute", left: x - w / 2, top: y - 18, width: w, height: 36, transform: `rotate(${rot}deg)`, background: "linear-gradient(180deg, rgba(240,232,208,.78), rgba(225,212,182,.70))", boxShadow: "0 2px 5px rgba(0,0,0,.2)", opacity, clipPath: "polygon(2% 8%, 98% 0, 100% 92%, 0 100%)" }} />
);

export const PinHead: React.FC<{ x: number; y: number; r?: number; colorKey?: string; opacity?: number }> = ({ x, y, r = 11, colorKey = "seal_red", opacity = 1 }) => {
  const { color } = useTheme();
  return <div style={{ position: "absolute", left: x - r, top: y - r, width: r * 2, height: r * 2, borderRadius: "50%", opacity, background: `radial-gradient(circle at 35% 30%, #ffffffaa 0 18%, ${color(colorKey)} 40%, #4a120c 100%)`, boxShadow: "2px 6px 8px rgba(0,0,0,.45)" }} />;
};

/* ───────── PhotoPrint ───────── */

export const PhotoPrint: React.FC<{
  image: string;
  x: number; y: number; // centre px
  w: number; h: number; // picture size px (border added)
  rot?: number;
  at?: number;
  from?: "drop" | "right" | "left" | "below";
  fastener?: "tape" | "pin" | "none";
  filter?: string;
  border?: number;
  /** 0..1 — defocus/dim this print (used when another print takes focus) */
  defocus?: number;
  lift?: number; // extra scale when in focus
  focal?: { x: number; y: number }; // object-position %
  seed?: string;
}> = ({ image, x, y, w, h, rot = 0, at = 0, from = "drop", fastener = "tape", filter = "", border = 14, defocus = 0, lift = 1, focal, seed = "pp" }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const a = prog(frame, fps, at, at + 0.55, DOC_EASE);
  if (frame / fps < at) return null;
  const off = { drop: [0, -40, 1.12], right: [520, 30, 1], left: [-520, 30, 1], below: [0, 420, 1] }[from];
  const dx = off[0] * (1 - a), dy = off[1] * (1 - a), ds = 1 + (off[2] - 1) * (1 - a);
  const shadow = from === "drop" ? 10 + 18 * a : 22;
  return (
    <div style={{ position: "absolute", left: x - w / 2 - border, top: y - h / 2 - border, padding: border, background: "linear-gradient(170deg,#f7f0e1,#e5d8ba)", transform: `translate(${dx}px, ${dy}px) rotate(${rot + jit(seed) * 2 * (1 - a)}deg) scale(${ds * lift})`, boxShadow: `0 ${shadow}px ${shadow * 1.8}px rgba(0,0,0,${0.32 + 0.12 * a})`, opacity: Math.min(1, a * 1.6), filter: defocus > 0 ? `blur(${2.6 * defocus}px) brightness(${1 - 0.35 * defocus})` : undefined, zIndex: Math.round(lift * 10) }}>
      <Img src={src(image)} style={{ display: "block", width: w, height: h, objectFit: "cover", objectPosition: focal ? `${focal.x}% ${focal.y}%` : "50% 40%", filter: `${filter} contrast(1.04)` }} />
      {fastener === "tape" && <TapeStrip x={border + w / 2} y={-2} rot={jit(seed + "t") * 7} opacity={a} />}
      {fastener === "pin" && <PinHead x={border + w / 2} y={border * 0.7} opacity={a} />}
    </div>
  );
};

/* ───────── PhotoDeal ───────── */

export const PhotoDeal: React.FC<{
  images: string[];
  dur: number;
  ground?: React.ReactNode;
  start?: number;
  gap?: number;
  /** index that comes forward at focusAt */
  focusIndex?: number;
  focusAt?: number;
  filter?: string;
  seed?: string;
}> = ({ images, dur, ground, start = 0.2, gap = 0.45, focusIndex, focusAt, filter = "sepia(.25)", seed = "deal" }) => {
  const frame = useCurrentFrame();
  const { fps, width: W, height: H } = useVideoConfig();
  const n = images.length;
  // RTL reading: first print lands on the right
  const layout = Array.from({ length: n }).map((_, i) => {
    const cols = n <= 3 ? n : Math.ceil(n / 2);
    const row = n <= 3 ? 0 : Math.floor(i / cols);
    const col = i % cols;
    const rows = n <= 3 ? 1 : 2;
    const cw = (W * 0.84) / cols;
    const x = W * 0.92 - cw * (col + 0.5) + jit(seed + "x" + i) * 26;
    const y = rows === 1 ? H * 0.5 + jit(seed + "y" + i) * 40 : H * (0.3 + row * 0.42) + jit(seed + "y" + i) * 22;
    const pw = Math.min(cw * 0.78, rows === 1 ? 470 : 380);
    return { x, y, w: pw, h: pw * 0.72, rot: jit(seed + "r" + i) * 5 };
  });
  const fk = focusAt != null ? prog(frame, fps, focusAt, focusAt + 0.7, DOC_EASE) : 0;
  const cam = prog(frame, fps, 0, dur, (x) => x);
  const fl = focusIndex != null ? layout[focusIndex] : null;
  const camX = fl ? (W / 2 - fl.x) * 0.35 * fk : 0, camY = fl ? (H / 2 - fl.y) * 0.35 * fk : 0;
  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      {ground ?? <LaidPaper seed={seed} dur={dur} />}
      <AbsoluteFill style={{ transform: `translate(${camX}px, ${camY}px) scale(${1 + 0.035 * cam + 0.06 * fk})` }}>
        {images.map((im, i) => {
          const isF = i === focusIndex;
          const L = layout[i];
          return (
            <PhotoPrint key={i} image={im} x={isF ? L.x + (W / 2 - L.x) * 0.45 * fk : L.x} y={isF ? L.y + (H / 2 - L.y) * 0.45 * fk : L.y} w={L.w} h={L.h} rot={isF ? L.rot * (1 - fk) : L.rot} at={start + i * gap} from={i % 3 === 0 ? "drop" : i % 3 === 1 ? "right" : "below"} fastener={i % 2 ? "pin" : "tape"} filter={filter} defocus={focusIndex != null && !isF ? fk : 0} lift={isF ? 1 + 0.45 * fk : 1} seed={seed + i} />
          );
        })}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/* ───────── PortraitArch ───────── */

/** pointed arch (رِواق) window path in a w×h box */
const archPath = (w: number, h: number) => {
  const sh = w * 0.62; // shoulder height from top
  return `M 0 ${h} L 0 ${sh} C 0 ${sh * 0.45}, ${w * 0.28} ${sh * 0.12}, ${w / 2} 0 C ${w * 0.72} ${sh * 0.12}, ${w} ${sh * 0.45}, ${w} ${sh} L ${w} ${h} Z`;
};

export const PortraitArch: React.FC<{
  image: string;
  name: string;
  years?: string;
  dur: number;
  ground?: React.ReactNode;
  side?: "right" | "left";
  at?: number;
  filter?: string;
  focal?: { x: number; y: number };
  seed?: string;
}> = ({ image, name, years, dur, ground, side = "right", at = 0.2, filter = "sepia(.2) contrast(1.05)", focal = { x: 50, y: 30 }, seed = "pa" }) => {
  const frame = useCurrentFrame();
  const { fps, width: W, height: H } = useVideoConfig();
  const { color, headlineFont, monoFont } = useTheme();
  const a = prog(frame, fps, at, at + 0.7, DOC_EASE);
  const line = prog(frame, fps, at + 0.5, at + 1.0, DRAW_EASE);
  const tN = prog(frame, fps, at + 0.6, at + 1.1, DOC_EASE);
  const tY = prog(frame, fps, at + 0.9, at + 1.3, DOC_EASE);
  const inner = prog(frame, fps, 0, dur, (x) => x);
  const aw = 520, ah = 700;
  const ax = side === "right" ? W * 0.66 : W * 0.34;
  const id = `arch-${seed}`;
  const textX = side === "right" ? W * 0.12 : W * 0.56;
  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      {ground ?? <LaidPaper seed={seed} dur={dur} />}
      <div style={{ position: "absolute", left: ax - aw / 2, top: H / 2 - ah / 2 + 20 * (1 - a), width: aw, height: ah, opacity: a, filter: "drop-shadow(0 26px 36px rgba(0,0,0,.5))" }}>
        <svg width={aw} height={ah} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
          <defs>
            <clipPath id={id}><path d={archPath(aw, ah)} /></clipPath>
          </defs>
          <path d={archPath(aw, ah)} transform={`translate(-16,-16) scale(${(aw + 32) / aw},${(ah + 32) / ah})`} fill="#efe4cb" />
          <g clipPath={`url(#${id})`}>
            <image href={src(image)} x={-aw * 0.04 * inner} y={-ah * 0.03 * inner} width={aw * (1 + 0.08 * inner)} height={ah * (1 + 0.06 * inner)} preserveAspectRatio={`xMidYMid slice`} style={{ filter }} />
          </g>
          <path d={archPath(aw, ah)} fill="none" stroke={color("gold")} strokeWidth={5} />
          <path d={archPath(aw, ah)} transform={`translate(10,10) scale(${(aw - 20) / aw},${(ah - 20) / ah})`} fill="none" stroke={color("gold_light")} strokeOpacity={0.6} strokeWidth={1.5} />
        </svg>
      </div>
      <div style={{ position: "absolute", left: textX, top: H * 0.38, width: W * 0.32, direction: "rtl", textAlign: "right" }}>
        <div style={{ fontFamily: headlineFont, fontWeight: 700, fontSize: 100, lineHeight: 1.15, color: color("ink_deep"), opacity: tN, transform: `translateY(${(1 - tN) * 18}px)` }}>{name}</div>
        <div style={{ height: 4, width: `${line * 70}%`, marginRight: 0, marginLeft: "auto", background: color("gold"), margin: "18px 0 18px auto" }} />
        {years && <div style={{ fontFamily: monoFont, fontSize: 44, color: color("gold"), letterSpacing: 2, direction: "ltr", textAlign: "right", opacity: tY }}>{years}</div>}
      </div>
    </AbsoluteFill>
  );
};

/* ───────── FigureCard ───────── */

export const FigureCard: React.FC<{
  value: number;
  from?: number;
  unit?: string;
  prefix?: string;
  note?: string;
  dur: number;
  ground?: React.ReactNode;
  at?: number;
  countDur?: number;
  arabicDigits?: boolean;
  seed?: string;
}> = ({ value, from = 0, unit, prefix, note, dur, ground, at = 0.3, countDur = 1.4, arabicDigits = true, seed = "fc" }) => {
  const frame = useCurrentFrame();
  const { fps, width: W, height: H } = useVideoConfig();
  const { color, headlineFont, bodyFont, handFont } = useTheme();
  const a = prog(frame, fps, at, at + 0.5, DOC_EASE);
  const c = prog(frame, fps, at + 0.3, at + 0.3 + countDur, (x) => 1 - Math.pow(1 - x, 3));
  const n = Math.round(from + (value - from) * c);
  const txt = arabicDigits ? toArabicDigits(n) : String(n);
  const nt = prog(frame, fps, at + 0.3 + countDur, at + 0.9 + countDur, DRAW_EASE);
  const cw = 860, ch = note ? 540 : 470;
  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      {ground ?? <LaidPaper seed={seed} dur={dur} />}
      <div style={{ position: "absolute", left: W / 2 - cw / 2, top: H / 2 - ch / 2 + 30 * (1 - a), width: cw, height: ch, opacity: a, transform: `rotate(${-1.5 + jit(seed) * 1.2}deg) scale(${1 + 0.03 * prog(frame, fps, 0, dur, (x) => x)})`, background: "linear-gradient(172deg,#f6eedc,#e6d6b4)", boxShadow: "0 30px 60px rgba(0,0,0,.45)", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", direction: "rtl" }}>
        <TapeStrip x={cw * 0.18} y={0} rot={-8} />
        <TapeStrip x={cw * 0.82} y={0} rot={6} />
        <div style={{ display: "flex", alignItems: "baseline", gap: 24 }}>
          {prefix && <span style={{ fontFamily: bodyFont, fontSize: 54, color: color("stone") }}>{prefix}</span>}
          <span style={{ fontFamily: headlineFont, fontWeight: 700, fontSize: 230, lineHeight: 1, color: color("ink_deep"), fontVariantNumeric: "tabular-nums" }}>{txt}</span>
        </div>
        {unit && <div style={{ fontFamily: headlineFont, fontSize: 64, color: color("gold"), marginTop: 6 }}>{unit}</div>}
        {note && <div style={{ position: "absolute", left: 44, bottom: 22, fontFamily: handFont, fontSize: 54, color: color("seal_red"), transform: "rotate(-4deg)", opacity: nt, clipPath: `inset(0 0 0 ${(1 - nt) * 100}%)` }}>{note}</div>}
      </div>
    </AbsoluteFill>
  );
};

/* ───────── QuoteSlip ───────── */

export const QuoteSlip: React.FC<{
  text: string;
  /** substring that gets the marker sweep after typing */
  stress?: string;
  dur: number;
  ground?: React.ReactNode;
  at?: number;
  cps?: number;
  size?: number;
  seed?: string;
}> = ({ text, stress, dur, ground, at = 0.3, cps = 16, size = 96, seed = "qs" }) => {
  const frame = useCurrentFrame();
  const { fps, width: W, height: H } = useVideoConfig();
  const { color, headlineFont } = useTheme();
  const a = prog(frame, fps, at, at + 0.5, DOC_EASE);
  const typed = at + 0.35 + Array.from(text).length / cps;
  const sw = prog(frame, fps, typed + 0.15, typed + 0.55, DRAW_EASE);
  const done = frame / fps >= typed;
  let body: React.ReactNode = <TypewriterText text={text} at={at + 0.35} cps={cps} size={size} font="headline" colorKey="ink_deep" cursor={false} />;
  if (done && stress && text.includes(stress)) {
    const [pre, post] = [text.slice(0, text.indexOf(stress)), text.slice(text.indexOf(stress) + stress.length)];
    body = (
      <span style={{ fontFamily: headlineFont, fontSize: size, color: color("ink_deep") }}>
        {pre}
        <span style={{ position: "relative", display: "inline-block" }}>
          <span style={{ position: "absolute", right: 0, top: "22%", height: "62%", width: `${sw * 100}%`, background: color("seal_red"), opacity: 0.28, transform: "skewX(-8deg)" }} />
          <span style={{ position: "relative" }}>{stress}</span>
        </span>
        {post}
      </span>
    );
  }
  const torn = `polygon(${Array.from({ length: 31 }).map((_, i) => `${(i / 30) * 100}% ${(Math.abs(jit(seed + "t" + i)) * 9).toFixed(1)}%`).join(",")}, ${Array.from({ length: 31 }).map((_, i) => `${100 - (i / 30) * 100}% ${(100 - Math.abs(jit(seed + "b" + i)) * 9).toFixed(1)}%`).join(",")})`;
  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      {ground ?? <LaidPaper seed={seed} dur={dur} />}
      <div style={{ position: "absolute", left: W * 0.1, right: W * 0.1, top: H / 2 - 150, opacity: a, transform: `translateX(${(1 - a) * 60}px) rotate(${-1 + jit(seed) * 0.8}deg) scale(${1 + 0.025 * prog(frame, fps, 0, dur, (x) => x)})`, filter: "drop-shadow(0 22px 30px rgba(0,0,0,.45))" }}>
        <div style={{ clipPath: torn, background: "linear-gradient(176deg,#f8f1e2,#eadcbf)", padding: "60px 70px", direction: "rtl", textAlign: "center", lineHeight: 1.5 }}>
          <span style={{ fontFamily: headlineFont, fontSize: size * 1.3, color: color("gold"), verticalAlign: "-0.2em", marginLeft: 16 }}>«</span>
          {body}
          <span style={{ fontFamily: headlineFont, fontSize: size * 1.3, color: color("gold"), verticalAlign: "-0.2em", marginRight: 16 }}>»</span>
        </div>
      </div>
    </AbsoluteFill>
  );
};

/* ───────── CompareCards ───────── */

export const CompareCards: React.FC<{
  a: { image: string; note?: string; focal?: { x: number; y: number }; filter?: string };
  b: { image: string; note?: string; focal?: { x: number; y: number }; filter?: string };
  dur: number;
  ground?: React.ReactNode;
  /** beats: focus goes to "a" (right) / "b" (left) at these seconds */
  beats?: { at: number; on: "a" | "b" }[];
  seed?: string;
  /** v3 (E3 director pass): notes on a parchment slip in ink — legible on any ground; defocused card's note dims to 80 % only */
  slip?: boolean;
}> = ({ a, b, dur, ground, beats = [], seed = "cc", slip = false }) => {
  const frame = useCurrentFrame();
  const { fps, width: W, height: H } = useVideoConfig();
  const { color, handFont } = useTheme();
  // focus weight for a (1 = a in focus, 0 = b), neutral 0.5 before the first beat
  let wa = 0.5;
  for (const bt of [...beats].sort((x, y) => x.at - y.at)) {
    const k = prog(frame, fps, bt.at, bt.at + 0.6, DOC_EASE);
    if (k <= 0) break;
    wa = wa + ((bt.on === "a" ? 1 : 0) - wa) * k;
  }
  const da = Math.max(0, (0.5 - wa) * 2), db = Math.max(0, (wa - 0.5) * 2);
  const pw = 640, ph = 470;
  const divider = prog(frame, fps, 0.2, 0.9, DRAW_EASE);
  const notes = prog(frame, fps, 1.2, 1.7, DOC_EASE);
  const card = (c: typeof a, x: number, rot: number, defocus: number, lift: number, at: number, from: "right" | "left", s: string) => (
    <>
      <PhotoPrint image={c.image} x={x} y={H * 0.47} w={pw} h={ph} rot={rot} at={at} from={from} fastener="tape" filter={c.filter ?? "sepia(.2)"} defocus={defocus} lift={lift} focal={c.focal} seed={seed + s} />
      {c.note && !slip && <div style={{ position: "absolute", left: x - pw / 2, width: pw, top: H * 0.47 + ph / 2 + 44, textAlign: "center", fontFamily: handFont, fontSize: 56, color: color("parchment"), direction: "rtl", opacity: notes * (1 - 0.6 * defocus), textShadow: "0 2px 10px rgba(0,0,0,.8)" }}>{c.note}</div>}
      {c.note && slip && (
        <div style={{ position: "absolute", left: x - pw / 2, width: pw, top: H * 0.47 + ph / 2 + 34, display: "flex", justifyContent: "center", opacity: notes * (1 - 0.2 * defocus) }}>
          <div style={{ padding: "8px 34px 12px", background: "linear-gradient(175deg,#f5ecd8,#e6d6b6)", boxShadow: "0 10px 22px rgba(0,0,0,.5)", transform: `rotate(${rot * -0.6}deg) translateY(${(1 - notes) * 18}px)`,
            fontFamily: handFont, fontSize: 60, lineHeight: 1.15, color: color("ink_deep"), direction: "rtl" }}>{c.note}</div>
        </div>
      )}
    </>
  );
  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      {ground ?? <LaidPaper seed={seed} dur={dur} />}
      <AbsoluteFill style={{ transform: `scale(${1 + 0.03 * prog(frame, fps, 0, dur, (x) => x)}) translateX(${(wa - 0.5) * -60}px)` }}>
        <div style={{ position: "absolute", left: W / 2 - 1.5, top: H * 0.5 - (H * 0.62 * divider) / 2, width: 3, height: H * 0.62 * divider, background: `linear-gradient(180deg, transparent, ${color("gold")} 15%, ${color("gold")} 85%, transparent)` }} />
        {card(a, W * 0.73, 2.2, da, 1 + 0.08 * Math.max(0, wa - 0.5) * 2, 0.15, "right", "a")}
        {card(b, W * 0.27, -2.4, db, 1 + 0.08 * Math.max(0, 0.5 - wa) * 2, 0.45, "left", "b")}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
