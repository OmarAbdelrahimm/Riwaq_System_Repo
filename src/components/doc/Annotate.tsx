import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { useTheme } from "../../engine/theme";
import { prog, handLoopPath, DRAW_EASE } from "./util";

/**
 * HandCircle — a red marker loop that draws itself around a detail (forensic).
 * Coordinates are in output px. Draw time 0.45 s default (brief: hand-drawn circles).
 */
export const HandCircle: React.FC<{
  cx: number;
  cy: number;
  rx: number;
  ry?: number;
  at?: number;
  drawDur?: number;
  stroke?: number;
  colorKey?: string;
  seed?: string;
}> = ({ cx, cy, rx, ry, at = 0, drawDur = 0.45, stroke = 9, colorKey = "seal_red", seed = "hc" }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const { color } = useTheme();
  const p = prog(frame, fps, at, at + drawDur, DRAW_EASE);
  const d = handLoopPath(cx, cy, rx, ry ?? rx * 0.62, seed);
  const L = 2 * Math.PI * Math.max(rx, ry ?? rx) * 1.25;
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <svg width={width} height={height}>
        <path
          d={d}
          fill="none"
          stroke={color(colorKey)}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray={L}
          strokeDashoffset={L * (1 - p)}
          opacity={p > 0 ? 0.92 : 0}
          style={{ filter: "drop-shadow(0 1px 0 rgba(0,0,0,.35))" }}
        />
      </svg>
    </AbsoluteFill>
  );
};

/**
 * LeaderLabel — map/document callout: a thin line draws from the anchor point to
 * the label position (~0.5–1 s), then the label fades/rises in. Optional dashed
 * encircling ring around the anchor (Vox-style).
 */
export const LeaderLabel: React.FC<{
  from: [number, number];
  to: [number, number];
  label: string;
  sub?: string;
  at?: number;
  lineDur?: number;
  ring?: number; // radius px of dashed ring around `from`
  colorKey?: string;
  labelBg?: string; // colour key for label box
}> = ({ from, to, label, sub, at = 0, lineDur = 0.7, ring, colorKey = "parchment", labelBg = "ink_deep" }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const { color, headlineFont, bodyFont, handFont, monoFont } = useTheme();
  const pick = (f: string) => (f === "headline" ? headlineFont : f === "hand" ? handFont : f === "mono" ? monoFont : bodyFont);
  const pl = prog(frame, fps, at, at + lineDur, DRAW_EASE);
  const pt = prog(frame, fps, at + lineDur * 0.8, at + lineDur * 0.8 + 0.38);
  const pr = prog(frame, fps, at, at + 0.6, DRAW_EASE);
  const len = Math.hypot(to[0] - from[0], to[1] - from[1]);
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <svg width={width} height={height}>
        {ring && (
          <circle
            cx={from[0]}
            cy={from[1]}
            r={ring}
            fill="none"
            stroke={color(colorKey)}
            strokeWidth={3}
            strokeDasharray="10 9"
            opacity={pr * 0.9}
            transform={`rotate(${-90 + pr * 25} ${from[0]} ${from[1]})`}
          />
        )}
        <circle cx={from[0]} cy={from[1]} r={6 * Math.min(1, pl * 3)} fill={color(colorKey)} />
        <line
          x1={from[0]}
          y1={from[1]}
          x2={from[0] + (to[0] - from[0]) * pl}
          y2={from[1] + (to[1] - from[1]) * pl}
          stroke={color(colorKey)}
          strokeWidth={2.5}
          strokeDasharray={len}
        />
      </svg>
      <div
        style={{
          position: "absolute",
          left: to[0],
          top: to[1],
          transform: `translate(${to[0] < from[0] ? "-100%" : "0"}, -50%) translateY(${(1 - pt) * 12}px)`,
          opacity: pt,
          direction: "rtl",
          background: color(labelBg),
          padding: "10px 22px 12px",
          borderInlineStart: `4px solid ${color("gold")}`,
        }}
      >
        <div style={{ fontFamily: headlineFont, fontWeight: 700, fontSize: 46, color: color("parchment"), lineHeight: 1.1 }}>
          {label}
        </div>
        {sub && <div style={{ fontFamily: bodyFont, fontSize: 24, color: color("gold_light"), marginTop: 4 }}>{sub}</div>}
      </div>
    </AbsoluteFill>
  );
};

/**
 * HighlightText — Arabic text with a marker bar sweeping behind it right→left
 * on the stressed word (timed to the VO word). Keep ≤ 7 words on screen.
 */
export const HighlightText: React.FC<{
  text: string;
  at?: number;
  sweepDur?: number;
  size?: number;
  colorKey?: string; // text colour
  barKey?: string; // highlight colour
  barOpacity?: number;
  font?: "headline" | "body" | "hand" | "mono";
}> = ({ text, at = 0, sweepDur = 0.4, size = 64, colorKey = "parchment", barKey = "seal_red", barOpacity = 0.85, font = "headline" }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { color, headlineFont, bodyFont, handFont, monoFont } = useTheme();
  const pick = (f: string) => (f === "headline" ? headlineFont : f === "hand" ? handFont : f === "mono" ? monoFont : bodyFont);
  const p = prog(frame, fps, at, at + sweepDur, DRAW_EASE);
  return (
    <span style={{ position: "relative", display: "inline-block", direction: "rtl", padding: "0 .18em" }}>
      <span
        style={{
          position: "absolute",
          right: 0,
          top: "18%",
          height: "70%",
          width: `${p * 100}%`,
          background: color(barKey),
          opacity: barOpacity,
          transform: "skewX(-6deg)",
        }}
      />
      <span
        style={{
          position: "relative",
          fontFamily: pick(font),
          fontWeight: 700,
          fontSize: size,
          color: color(colorKey),
        }}
      >
        {text}
      </span>
    </span>
  );
};

/**
 * TypewriterText — per-character reveal (dates, document lines, captions on
 * paper). cps = characters per second; cursor blinks until done.
 * Pair with ONE typewriter SFX bed (not one hit per char).
 */
export const TypewriterText: React.FC<{
  text: string;
  at?: number;
  cps?: number;
  size?: number;
  colorKey?: string;
  font?: "headline" | "body" | "hand" | "mono";
  dir?: "rtl" | "ltr";
  cursor?: boolean;
  letterSpacing?: number;
}> = ({ text, at = 0, cps = 18, size = 40, colorKey = "ink_deep", font = "body", dir = "rtl", cursor = true, letterSpacing = 0 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { color, headlineFont, bodyFont, handFont, monoFont } = useTheme();
  const pick = (f: string) => (f === "headline" ? headlineFont : f === "hand" ? handFont : f === "mono" ? monoFont : bodyFont);
  const chars = Array.from(text);
  const n = Math.max(0, Math.min(chars.length, Math.floor((frame / fps - at) * cps)));
  const done = n >= chars.length;
  const blink = Math.floor(frame / (fps * 0.45)) % 2 === 0;
  return (
    <span
      style={{
        direction: dir,
        fontFamily: pick(font),
        fontSize: size,
        color: color(colorKey),
        letterSpacing,
        whiteSpace: "pre-wrap",
        fontVariantNumeric: "tabular-nums",
      }}
    >
      {chars.slice(0, n).join("")}
      {cursor && (!done || blink) && frame / fps >= at && (
        <span style={{ opacity: 0.8, marginInlineStart: 2 }}>▍</span>
      )}
    </span>
  );
};

/**
 * StampHit — a rubber-stamp mark that lands on a document at `at`.
 * Subtle 1.12→1.0 settle in 0.12 s (no bounce: brand forbids bounce/zoom_punch).
 * The impact SFX must start on the same frame.
 */
export const StampHit: React.FC<{
  text: string;
  x: number;
  y: number;
  at?: number;
  rotate?: number;
  size?: number;
  colorKey?: string;
}> = ({ text, x, y, at = 0, rotate = -8, size = 54, colorKey = "seal_red" }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { color, headlineFont } = useTheme();
  const p = prog(frame, fps, at, at + 0.12);
  if (frame / fps < at) return null;
  const s = 1.12 - 0.12 * p;
  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        transform: `translate(-50%,-50%) rotate(${rotate}deg) scale(${s})`,
        opacity: 0.35 + 0.55 * p,
        border: `5px solid ${color(colorKey)}`,
        padding: "6px 26px 10px",
        borderRadius: 6,
        color: color(colorKey),
        fontFamily: headlineFont,
        fontWeight: 700,
        fontSize: size,
        direction: "rtl",
        mixBlendMode: "multiply",
        WebkitMaskImage:
          "repeating-radial-gradient(circle at 30% 40%, #000 0 3px, rgba(0,0,0,.75) 3px 5px)",
      }}
    >
      {text}
    </div>
  );
};

/**
 * CountUpYear — big year that counts from `from` to `to` (paper-cutout style
 * "1670"). Use Latin or Arabic-Indic digits via `digits`.
 * Colour: gold_light on ink_deep; seal_red ONLY on parchment (red on ink = 2.9:1, banned).
 */
export const CountUpYear: React.FC<{
  from: number;
  to: number;
  at?: number;
  dur?: number;
  size?: number;
  colorKey?: string;
  digits?: "latin" | "arabic";
  suffix?: string;
}> = ({ from, to, at = 0, dur = 1.2, size = 220, colorKey = "gold_light", digits = "latin", suffix = "" }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { color, headlineFont } = useTheme();
  const p = prog(frame, fps, at, at + dur);
  const v = Math.round(from + (to - from) * p);
  const s = digits === "arabic" ? v.toLocaleString("ar-EG", { useGrouping: false }) : String(v);
  return (
    <span style={{ fontFamily: headlineFont, fontWeight: 700, fontSize: size, color: color(colorKey), lineHeight: 1, fontVariantNumeric: "tabular-nums" }}>
      {s}
      {suffix}
    </span>
  );
};

/**
 * HandNote — brand 2.0 handwritten margin note (Aref Ruqaa = the classic Arabic
 * hand) that "writes" itself right→left, with an optional hand-drawn arrow that
 * draws toward the detail being discussed. Keep it ≤ 4 words.
 */
export const HandNote: React.FC<{
  text: string;
  x: number; // right edge of the note (RTL anchor), px
  y: number; // baseline-ish, px
  at?: number;
  writeDur?: number;
  size?: number;
  rotate?: number;
  colorKey?: string;
  arrowTo?: { x: number; y: number };
  seed?: string;
}> = ({ text, x, y, at = 0, writeDur = 0.7, size = 58, rotate = -4, colorKey = "seal_red", arrowTo, seed = "hn" }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const { color, handFont } = useTheme();
  const p = prog(frame, fps, at, at + writeDur, DRAW_EASE);
  const pa = prog(frame, fps, at + writeDur * 0.7, at + writeDur * 0.7 + 0.45, DRAW_EASE);
  let arrow: React.ReactNode = null;
  if (arrowTo) {
    // start just left of the note (RTL text ends on the left)
    const sx = x - size * 0.4 * text.length * 0.55;
    const sy = y - size * 0.25;
    const mx = (sx + arrowTo.x) / 2 + jitN(seed, 1) * 40;
    const my = Math.min(sy, arrowTo.y) - 60 + jitN(seed, 2) * 20;
    const d = `M ${sx} ${sy} Q ${mx} ${my} ${arrowTo.x} ${arrowTo.y}`;
    const L = Math.hypot(arrowTo.x - sx, arrowTo.y - sy) * 1.3 + 80;
    const ang = Math.atan2(arrowTo.y - my, arrowTo.x - mx);
    const h = 22;
    const head = `M ${arrowTo.x - h * Math.cos(ang - 0.5)} ${arrowTo.y - h * Math.sin(ang - 0.5)} L ${arrowTo.x} ${arrowTo.y} L ${arrowTo.x - h * Math.cos(ang + 0.5)} ${arrowTo.y - h * Math.sin(ang + 0.5)}`;
    arrow = (
      <svg width={width} height={height} style={{ position: "absolute", inset: 0 }}>
        <g fill="none" stroke={color(colorKey)} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" opacity={pa > 0 ? 0.92 : 0}>
          <path d={d} strokeDasharray={L} strokeDashoffset={L * (1 - pa)} />
          <path d={head} opacity={pa > 0.92 ? 1 : 0} />
        </g>
      </svg>
    );
  }
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {arrow}
      <div
        style={{
          position: "absolute",
          right: width - x,
          top: y - size,
          fontFamily: handFont,
          fontSize: size,
          color: color(colorKey),
          direction: "rtl",
          whiteSpace: "nowrap",
          transform: `rotate(${rotate}deg)`,
          transformOrigin: "right center",
          // write-on: reveal right→left
          clipPath: `inset(-20% 0 -20% ${(1 - p) * 100}%)`,
          textShadow: "0 1px 0 rgba(0,0,0,.25)",
        }}
      >
        {text}
      </div>
    </AbsoluteFill>
  );
};

const jitN = (seed: string, k: number) => {
  let h = 0;
  for (const c of seed + k) h = (h * 31 + c.charCodeAt(0)) | 0;
  return ((h >>> 0) % 1000) / 500 - 1;
};
