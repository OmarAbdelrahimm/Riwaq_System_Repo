import React from "react";
import { AbsoluteFill, Img, useCurrentFrame, useVideoConfig, interpolate } from "remotion";
import { useTheme } from "../../engine/theme";
import { prog, DOC_EASE, DRAW_EASE, src, jit } from "./util";
import { toArabicDigits } from "./Cards";

/**
 * Riwaq motion-graphics kit (E3, 2026-12-09). ORIGINAL designs, made in-house. Owner asked for
 * "motion graphics like Pinterest". We studied pinned documentary styles (annotated photos, radial data glyphs,
 * unit/dot charts, dark waveform UIs, split-flap counters) and rebuilt the IDEA in the Riwaq brand. No pin is
 * copied, traced or shown.
 *   ShockBoard     — the 30-switch generator, drawn (15→450 V), lights up to N, group labels in Arabic
 *   DotGrid        — unit chart (e.g. 26 of 40), dots fill in reading order (RTL)
 *   RadialSessions — 136 radial ticks = the 136 analysed sessions (75 obedient / 61 disobedient, S03 Table 1-3);
 *                    two inner arcs fill to the REAL aggregate shares (48.4 % vs 30.6 %). No invented per-session data.
 *   ReelDeck       — two spinning tape reels + tape path + VU needle (vector)
 *   BigStat        — split-flap style number that flips to its target
 *   PhotoAnnotate  — photo with numbered, hand-drawn call-outs that draw on one by one
 * Timings are in SECONDS relative to the parent <Sequence>. Brand: ink/parchment/gold, seal_red ≤ 3 % (accents only).
 */

/** Arabic digits + Arabic decimal separator (٫) + Arabic percent sign (٪). */
const AR = (v: string | number) => toArabicDigits(v).replace(/\./g, "٫").replace(/%/g, "٪");
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));

/* ───────────────────────── ShockBoard ───────────────────────── */
export const ShockBoard: React.FC<{
  lit?: number;            // switches lit at the end (0..30)
  at?: number; dur?: number;
  focus?: number;          // 1-based switch to ring in gold (optional)
  x?: number; y?: number; w?: number;
  showLabels?: boolean;
  /** lite replications (Burger 2009 / Grzyb 2017): switches above this count are greyed out */
  cap?: number;
}> = ({ lit = 30, at = 0.3, dur = 3, focus, x = 160, y = 330, w = 1600, showLabels = true, cap }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { color, bodyFont, monoFont, headlineFont } = useTheme();
  const n = 30;
  const step = w / n;
  const p = prog(frame, fps, at, at + dur, DOC_EASE);
  const litNow = Math.floor(p * lit + 1e-6);
  const groups = ["خفيفة", "متوسطة", "قوية", "قوية جدًا", "شديدة", "بالغة الشدة", "خطر: صعقة بالغة"];
  const h = 300;
  return (
    <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
      <defs>
        <linearGradient id="sbPanel" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#6c7470" />
          <stop offset="1" stopColor="#4b524f" />
        </linearGradient>
      </defs>
      <rect x={x - 40} y={y - 60} width={w + 80} height={h + 120} rx={14} fill="url(#sbPanel)" stroke="#2b2f2d" strokeWidth={4} />
      <text x={x} y={y - 22} fill="#d9dccf" fontFamily={monoFont} fontSize={20} letterSpacing={3}>SHOCK GENERATOR · 15 – 450 VOLTS</text>
      {Array.from({ length: n }).map((_, i) => {
        // LTR order like the real panel (15 V on the left)
        const cx = x + step * i + step / 2;
        const on = i < litNow;
        const isFocus = focus === i + 1;
        const flick = on && i === litNow - 1 ? 0.75 + 0.25 * Math.sin(frame * 1.7) : 1;
        const capped = cap !== undefined && i >= cap;
        return (
          <g key={i} opacity={capped ? 0.22 : 1}>
            <circle cx={cx} cy={y + 40} r={11} fill={on ? color("seal_red") : "#2a2d2b"} opacity={on ? flick : 1} />
            {on && <circle cx={cx} cy={y + 40} r={22} fill={color("seal_red")} opacity={0.18 * flick} />}
            <rect x={cx - step * 0.32} y={y + 80} width={step * 0.64} height={34} rx={3} fill="#e9e4d4" />
            <text x={cx} y={y + 104} textAnchor="middle" fontFamily={monoFont} fontSize={15} fill="#2a2d2b">{15 * (i + 1)}</text>
            <rect x={cx - 7} y={y + 140} width={14} height={60} rx={4} fill="#c9ccc3" stroke="#1e211f" strokeWidth={2}
              transform={on ? `rotate(0 ${cx} ${y + 200})` : `rotate(0 ${cx} ${y + 200})`} />
            <rect x={cx - 7} y={on ? y + 168 : y + 140} width={14} height={32} rx={4} fill={on ? "#8d918a" : "#f2f0e8"} />
            {isFocus && <circle cx={cx} cy={y + 170} r={34} fill="none" stroke={color("gold_light")} strokeWidth={5}
              strokeDasharray={220} strokeDashoffset={220 * (1 - prog(frame, fps, at + dur, at + dur + 0.8, DRAW_EASE))} />}
          </g>
        );
      })}
      {cap !== undefined && (
        <line x1={x + step * cap} x2={x + step * cap} y1={y - 40} y2={y + 220} stroke={color("seal_red")} strokeWidth={5}
          strokeDasharray={300} strokeDashoffset={300 * (1 - prog(frame, fps, at, at + 0.6, DRAW_EASE))} />
      )}
      {showLabels && groups.map((g, k) => {
        const i0 = k * 4, i1 = Math.min(k * 4 + 3, 27);
        const x0 = x + step * i0 + 6, x1 = x + step * (i1 + 1) - 6;
        return (
          <g key={g}>
            <line x1={x0} x2={x1} y1={y + 232} y2={y + 232} stroke="#e9e4d4" strokeWidth={2} opacity={0.7} />
            <text x={(x0 + x1) / 2} y={y + 266} textAnchor="middle" fontFamily={bodyFont} fontSize={k === 6 ? 19 : 21}
              fill={k === 6 ? "#f0c9a8" : "#e9e4d4"} direction="rtl">{g}</text>
          </g>
        );
      })}
      {showLabels && (
        <text x={x + step * 29} y={y + 266} textAnchor="middle" fontFamily={headlineFont} fontSize={26} fill={color("seal_red")}>XXX</text>
      )}
    </svg>
  );
};

/* ───────────────────────── DotGrid ───────────────────────── */
export const DotGrid: React.FC<{
  total: number; lit: number;
  cols?: number; at?: number; dur?: number;
  cx?: number; cy?: number; gap?: number; r?: number;
  litKey?: string; offKey?: string;
  caption?: string; // e.g. "٢٦ من ٤٠"
  dark?: boolean;
}> = ({ total, lit, cols = 10, at = 0.3, dur = 2.2, cx = 960, cy = 520, gap = 74, r = 26, litKey = "seal_red", offKey = "sepia_archive", caption, dark }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { color, headlineFont } = useTheme();
  const rows = Math.ceil(total / cols);
  const w = (cols - 1) * gap, h = (rows - 1) * gap;
  const p = prog(frame, fps, at, at + dur, (t) => t);
  return (
    <AbsoluteFill>
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
        {Array.from({ length: total }).map((_, i) => {
          const row = Math.floor(i / cols), col = i % cols;
          const x = cx + w / 2 - col * gap; // RTL fill
          const y = cy - h / 2 + row * gap;
          const appear = clamp01((frame / fps - at + 0.0) * 4 - i * 0.02);
          const isLit = i < lit && p * total >= i + 1;
          return (
            <g key={i} opacity={appear}>
              {/* little figure: head + shoulders */}
              <circle cx={x} cy={y - r * 0.45} r={r * 0.42} fill={isLit ? color(litKey) : "none"} stroke={isLit ? color(litKey) : color(offKey)} strokeWidth={3} />
              <path d={`M${x - r * 0.75},${y + r * 0.85} Q${x},${y - r * 0.15} ${x + r * 0.75},${y + r * 0.85} Z`}
                fill={isLit ? color(litKey) : "none"} stroke={isLit ? color(litKey) : color(offKey)} strokeWidth={3} />
            </g>
          );
        })}
      </svg>
      {caption && (
        <div style={{ position: "absolute", left: 0, right: 0, top: cy + h / 2 + 70, textAlign: "center", direction: "rtl",
          fontFamily: headlineFont, fontSize: 84, color: dark ? color("parchment") : color("ink_deep"),
          opacity: prog(frame, fps, at + dur, at + dur + 0.5) }}>
          {caption}
        </div>
      )}
    </AbsoluteFill>
  );
};

/* ───────────────────────── RadialSessions ───────────────────────── */
export const RadialSessions: React.FC<{
  at?: number; cx?: number; cy?: number; R?: number;
  obedient?: number; total?: number;
  shareA?: number; shareB?: number;  // inner arcs (0..1)
  labelA?: string; labelB?: string;
  showArcs?: boolean;
}> = ({ at = 0.2, cx = 960, cy = 540, R = 360, obedient = 75, total = 136, shareA = 0.484, shareB = 0.306, labelA = "تسلسلات مخالِفة — المطيعون", labelB = "الرافضون", showArcs = true }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { color, headlineFont, bodyFont } = useTheme();
  const t = frame / fps;
  const arc = (r: number, frac: number) => {
    const a0 = -Math.PI / 2, a1 = a0 - Math.PI * 2 * frac; // counter-clockwise = RTL feel
    const large = frac > 0.5 ? 1 : 0;
    const x0 = cx + r * Math.cos(a0), y0 = cy + r * Math.sin(a0);
    const x1 = cx + r * Math.cos(a1), y1 = cy + r * Math.sin(a1);
    return `M${x0},${y0} A${r},${r} 0 ${large} 0 ${x1},${y1}`;
  };
  const pA = prog(frame, fps, at + 2.0, at + 3.6, DOC_EASE);
  const pB = prog(frame, fps, at + 2.4, at + 4.0, DOC_EASE);
  return (
    <AbsoluteFill>
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
        {Array.from({ length: total }).map((_, i) => {
          const a = -Math.PI / 2 - (i / total) * Math.PI * 2;
          const ob = i < obedient;
          const show = clamp01((t - at) * 2.2 - i * 0.012);
          const len = (ob ? 70 : 44) + 10 * jit("rs" + i) * 0; // fixed lengths: category only, no fake data
          const r0 = R, r1 = R + len * show;
          return (
            <line key={i} x1={cx + r0 * Math.cos(a)} y1={cy + r0 * Math.sin(a)} x2={cx + r1 * Math.cos(a)} y2={cy + r1 * Math.sin(a)}
              stroke={ob ? color("gold_light") : color("sepia_archive")} strokeWidth={5} strokeLinecap="round" />
          );
        })}
        {showArcs && (
          <>
            <circle cx={cx} cy={cy} r={R - 70} fill="none" stroke="rgba(243,235,219,.12)" strokeWidth={26} />
            <path d={arc(R - 70, shareA * pA)} fill="none" stroke={color("seal_red")} strokeWidth={26} strokeLinecap="round" />
            <circle cx={cx} cy={cy} r={R - 120} fill="none" stroke="rgba(243,235,219,.12)" strokeWidth={18} />
            <path d={arc(R - 120, shareB * pB)} fill="none" stroke={color("sepia_archive")} strokeWidth={18} strokeLinecap="round" />
          </>
        )}
      </svg>
      <div style={{ position: "absolute", left: cx - 220, width: 440, top: cy - 120, textAlign: "center", direction: "rtl", color: color("parchment") }}>
        {showArcs ? (
          <>
            <div style={{ fontFamily: headlineFont, fontSize: 104, lineHeight: 1 }}>{AR(Math.round(shareA * 1000 * pA) / 10)}٪</div>
            <div style={{ fontFamily: bodyFont, fontSize: 30, opacity: 0.9, marginTop: 8 }}>{labelA}</div>
            <div style={{ fontFamily: bodyFont, fontSize: 30, opacity: 0.65 * pB, marginTop: 10 }}>{labelB}: {AR(Math.round(shareB * 1000 * pB) / 10)}٪</div>
          </>
        ) : (
          <>
            <div style={{ fontFamily: headlineFont, fontSize: 120, lineHeight: 1 }}>{AR(Math.round(total * prog(frame, fps, at, at + 2.0, DOC_EASE)))}</div>
            <div style={{ fontFamily: bodyFont, fontSize: 32, opacity: 0.9, marginTop: 8 }}>جلسة كاملة</div>
          </>
        )}
      </div>
    </AbsoluteFill>
  );
};

/* ───────────────────────── ReelDeck ───────────────────────── */
export const ReelDeck: React.FC<{ x?: number; y?: number; scale?: number; speed?: number; vu?: number; at?: number }> = ({ x = 960, y = 520, scale = 1, speed = 1, vu = 0.6, at = 0 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { color, monoFont } = useTheme();
  const t = Math.max(0, frame / fps - at);
  const reel = (cx: number, rot: number, fill: number) => (
    <g transform={`translate(${cx},0) rotate(${rot})`}>
      <circle r={190} fill="#d8d3c4" stroke="#2a2a28" strokeWidth={5} />
      <circle r={190 * fill} fill="#4a3424" />
      <circle r={190} fill="none" stroke="#2a2a28" strokeWidth={2} opacity={0.5} />
      {[0, 120, 240].map((a) => (
        <path key={a} d="M0,-150 A150,150 0 0,1 75,-130 L30,-50 A58,58 0 0,0 0,-58 Z" fill="#1c1b19" transform={`rotate(${a})`} opacity={0.9} />
      ))}
      <circle r={42} fill="#efe9da" stroke="#2a2a28" strokeWidth={4} />
      <circle r={12} fill="#2a2a28" />
    </g>
  );
  const rotL = t * 140 * speed, rotR = t * 110 * speed;
  const needle = -40 + 80 * (vu * (0.65 + 0.35 * Math.abs(Math.sin(t * 7.1) * Math.sin(t * 3.3))));
  return (
    <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
      <g transform={`translate(${x},${y}) scale(${scale})`}>
        <rect x={-560} y={-270} width={1120} height={620} rx={26} fill="#8b8576" stroke="#2a2a28" strokeWidth={6} />
        <rect x={-540} y={-250} width={1080} height={430} rx={14} fill="#c7c1b0" />
        <g transform="translate(0,-40)">
          {reel(-280, rotL, 0.82)}
          {reel(280, rotR, 0.48)}
          <path d="M-280,150 L-120,210 L120,210 L280,90" fill="none" stroke="#4a3424" strokeWidth={6} />
          <rect x={-70} y={190} width={140} height={34} rx={4} fill="#3a3a36" />
        </g>
        <g transform="translate(330,265)">
          <rect x={-110} y={-62} width={220} height={110} rx={8} fill="#f3ebdb" stroke="#2a2a28" strokeWidth={3} />
          <path d="M-80,30 A90,90 0 0,1 80,30" fill="none" stroke="#2a2a28" strokeWidth={2} />
          <path d="M40,-5 A90,90 0 0,1 80,30" fill="none" stroke={color("seal_red")} strokeWidth={5} />
          <line x1={0} y1={40} x2={0} y2={-48} stroke="#1c1b19" strokeWidth={3} transform={`rotate(${needle} 0 40)`} />
          <text x={0} y={-30} textAnchor="middle" fontFamily={monoFont} fontSize={16} fill="#2a2a28">VU</text>
        </g>
        {[-420, -340, -260, -180].map((bx, k) => (
          <rect key={k} x={bx} y={230} width={56} height={56} rx={6} fill={k === 1 ? "#5a5a52" : "#2f2f2b"} />
        ))}
      </g>
    </svg>
  );
};

/* ───────────────────────── BigStat (split-flap) ───────────────────────── */
export const BigStat: React.FC<{ value: string; at?: number; label?: string; size?: number; dark?: boolean; accent?: boolean }> = ({ value, at = 0.2, label, size = 210, dark = true, accent }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { color, headlineFont, bodyFont } = useTheme();
  // Arabic convention: percent sign sits on the LEFT of the digits (tiles are laid LTR)
  let chars = Array.from(AR(value));
  if (chars[chars.length - 1] === "٪") chars = ["٪", ...chars.slice(0, -1)];
  const DIG = "٠١٢٣٤٥٦٧٨٩";
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", flexDirection: "column" }}>
      <div style={{ display: "flex", direction: "ltr", gap: 14 }}>
        {chars.map((ch, i) => {
          const tEnd = at + 0.5 + i * 0.22;
          const t = frame / fps;
          const flipping = t < tEnd;
          const k = Math.floor((t - at) * 18 + i * 3);
          const shown = flipping && DIG.includes(ch) ? DIG[((k % 10) + 10) % 10] : ch;
          const phase = flipping ? (t * 18) % 1 : 1;
          return (
            <div key={i} style={{ position: "relative", width: size * 0.62, height: size * 1.05, background: dark ? "#22201d" : color("parchment"),
              borderRadius: 12, boxShadow: "0 10px 28px rgba(0,0,0,.45), inset 0 0 0 2px rgba(0,0,0,.35)", overflow: "hidden",
              opacity: prog(frame, fps, at - 0.2 + i * 0.05, at + i * 0.05) }}>
              <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center",
                fontFamily: headlineFont, fontSize: size * 0.82, color: accent && !flipping ? color("seal_red") : dark ? color("parchment") : color("ink_deep"),
                transform: `scaleY(${flipping ? 0.85 + 0.15 * phase : 1})` }}>{shown}</div>
              <div style={{ position: "absolute", left: 0, right: 0, top: "50%", height: 3, background: "rgba(0,0,0,.55)" }} />
            </div>
          );
        })}
      </div>
      {label && (
        <div style={{ marginTop: 40, direction: "rtl", fontFamily: bodyFont, fontSize: 40, color: dark ? color("parchment") : color("ink_deep"),
          opacity: prog(frame, fps, at + 0.6 + chars.length * 0.22, at + 1.1 + chars.length * 0.22) }}>{label}</div>
      )}
    </AbsoluteFill>
  );
};

/* ───────────────────────── PhotoAnnotate ───────────────────────── */
export type AnnotPoint = { x: number; y: number; lx: number; ly: number; text: string; num?: number };
export const PhotoAnnotate: React.FC<{ image: string; points: AnnotPoint[]; at?: number; every?: number; push?: number; dur?: number; origin?: string }> = ({ image, points, at = 0.6, every = 0.9, push = 0.05, dur = 5, origin = "50% 50%" }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { color, handFont, bodyFont } = useTheme();
  const z = 1 + push * prog(frame, fps, 0, dur, (t) => t);
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ overflow: "hidden" }}>
        <Img src={src(image)} style={{ width: "100%", height: "100%", objectFit: "cover", transform: `scale(${z})`, transformOrigin: origin, filter: "contrast(1.05) saturate(.8) brightness(.9)" }} />
      </AbsoluteFill>
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
        {points.map((pt, i) => {
          const p = prog(frame, fps, at + i * every, at + i * every + 0.5, DRAW_EASE);
          const len = Math.hypot(pt.lx - pt.x, pt.ly - pt.y);
          return (
            <g key={i} opacity={p > 0 ? 1 : 0}>
              <circle cx={pt.x} cy={pt.y} r={16 * p} fill="none" stroke={color("parchment")} strokeWidth={4} />
              <circle cx={pt.x} cy={pt.y} r={5} fill={color("parchment")} />
              <line x1={pt.x} y1={pt.y} x2={pt.x + (pt.lx - pt.x) * p} y2={pt.y + (pt.ly - pt.y) * p} stroke={color("parchment")} strokeWidth={3}
                strokeDasharray={len} />
            </g>
          );
        })}
      </svg>
      {points.map((pt, i) => {
        const p = prog(frame, fps, at + i * every + 0.35, at + i * every + 0.8);
        return (
          <div key={i} style={{ position: "absolute", left: pt.lx - 200, top: pt.ly - 34, width: 400, textAlign: "center", direction: "rtl", opacity: p,
            transform: `translateY(${(1 - p) * 10}px)` }}>
            <span style={{ background: "rgba(28,27,25,.78)", color: color("parchment"), padding: "6px 16px", borderRadius: 6, fontFamily: bodyFont, fontSize: 30 }}>
              {pt.num !== undefined && <span style={{ fontFamily: handFont, color: color("gold_light"), marginLeft: 10 }}>{AR(pt.num)}</span>}
              {pt.text}
            </span>
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

/* helper to keep `interpolate` import used for consumers that tree-shake */
export const _mgLerp = (a: number, b: number, t: number) => interpolate(t, [0, 1], [a, b]);
