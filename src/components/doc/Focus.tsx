import React from "react";
import { AbsoluteFill, Img, interpolate, random, useCurrentFrame, useVideoConfig } from "remotion";
import { useTheme } from "../../engine/theme";
import { DOC_EASE, DRAW_EASE, jit, prog, src } from "./util";
import { KB_FORENSIC_MAX } from "./Camera";

/**
 * Riwaq Focus FX v2 (owner request 2026-12-08: «طوّر نظام الفوكس أنيميشن للوثائقي باسلوب احترافي»).
 * Attention-directing moves: the eye is LED to the detail the VO names instead of just zooming at it.
 * All coordinates are normalised 0..1 of the full frame (the image is laid full-frame, objectFit cover);
 * all times are seconds relative to the parent <Sequence>.
 *
 *   FocusPull   rack focus / soft iris: the frame defocuses, dims and desaturates except one feathered
 *               region, which can travel between several stops (rack A → B → C). Camera leans toward it.
 *   Loupe       a brass reading glass glides over a document/painting and magnifies what lies under it.
 *   DetailLift  the named detail is cut out of the picture, lifts off as a mounted print and lands
 *               larger beside it; pencil frame + thread tie it to its origin; the plate behind defocuses.
 *   PencilFrame hand-drawn graphite/gold rectangle (marks without any HUD or label).
 *   LightSweep  raking light passes over the surface (texture reveal / a "look here" beat).
 *   DustMotes   slow, depth-blurred dust in a light beam (an atmosphere layer for still plates).
 *
 * Rules (SKILL §4b): one focus move per shot; land it on the VO word; ≤ 1.10 continuous push;
 * pair with at most ONE soft SFX (paper lift / glass slide) or none.
 */

export type FocusStop = { at: number; x: number; y: number; rx?: number; ry?: number };

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** current focus state along a list of stops (each transition takes `move` s, eased). */
function focusAt(stops: FocusStop[], t: number, move: number) {
  const s = [...stops].sort((a, b) => a.at - b.at);
  let cur = { x: s[0].x, y: s[0].y, rx: s[0].rx ?? 0.18, ry: s[0].ry ?? 0.22 };
  for (let i = 1; i < s.length; i++) {
    const k = DOC_EASE(Math.max(0, Math.min(1, (t - s[i].at) / move)));
    if (k <= 0) break;
    cur = {
      x: lerp(cur.x, s[i].x, k),
      y: lerp(cur.y, s[i].y, k),
      rx: lerp(cur.rx, s[i].rx ?? cur.rx, k),
      ry: lerp(cur.ry, s[i].ry ?? cur.ry, k),
    };
  }
  return cur;
}

export const FocusPull: React.FC<{
  image: string;
  dur: number;
  stops: FocusStop[];
  /** seconds per rack move between stops */
  move?: number;
  /** outside-region treatment at full strength */
  blur?: number;
  dim?: number;
  desat?: number;
  /** 0..1 — fraction of the ellipse radius that is fully sharp */
  core?: number;
  /** continuous push over the shot (clamped to brand forensic max) */
  push?: number;
  /** how much the camera leans toward the focus (0..1) */
  lean?: number;
  filter?: string;
  /** seconds the iris takes to close at the first stop */
  closeDur?: number;
}> = ({ image, dur, stops, move = 0.9, blur = 9, dim = 0.5, desat = 0.75, core = 0.55, push = 1.07, lean = 0.6, filter = "", closeDur = 0.8 }) => {
  const frame = useCurrentFrame();
  const { fps, width: W, height: H } = useVideoConfig();
  const t = frame / fps;
  const first = Math.min(...stops.map((s) => s.at));
  const k = prog(frame, fps, first, first + closeDur, DOC_EASE);
  const f = focusAt(stops, t, move);
  const z = 1 + (Math.min(push, KB_FORENSIC_MAX) - 1) * prog(frame, fps, 0, dur, (x) => x);
  const maxX = (W * (z - 1)) / 2, maxY = (H * (z - 1)) / 2;
  const tx = Math.max(-maxX, Math.min(maxX, (0.5 - f.x) * W * (z - 1) * 2 * lean * Math.max(k, 0.25)));
  const ty = Math.max(-maxY, Math.min(maxY, (0.5 - f.y) * H * (z - 1) * 2 * lean * Math.max(k, 0.25)));
  // iris opens wide before it closes on the region (feels like a lens finding focus)
  const rx = lerp(1.2, f.rx, k) * W, ry = lerp(1.2, f.ry, k) * H;
  const mask = `radial-gradient(ellipse ${rx.toFixed(0)}px ${ry.toFixed(0)}px at ${(f.x * 100).toFixed(2)}% ${(f.y * 100).toFixed(2)}%, #000 ${(core * 100).toFixed(0)}%, rgba(0,0,0,.55) ${(core * 100 + (100 - core * 100) * 0.55).toFixed(0)}%, transparent 100%)`;
  const imgStyle: React.CSSProperties = { position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" };
  return (
    <AbsoluteFill style={{ overflow: "hidden", backgroundColor: "#14110d" }}>
      <AbsoluteFill style={{ transform: `translate(${tx}px, ${ty}px) scale(${z})` }}>
        <Img src={src(image)} style={{ ...imgStyle, filter: `${filter} blur(${(blur * k).toFixed(2)}px) brightness(${1 - dim * k}) saturate(${1 - desat * k})` }} />
        <Img src={src(image)} style={{ ...imgStyle, filter: filter || undefined, WebkitMaskImage: mask, maskImage: mask }} />
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/* ───────────────────────────── Loupe ───────────────────────────── */

export const Loupe: React.FC<{
  image: string;
  dur: number;
  /** loupe centre path (image/frame coords 0..1) */
  path: { at: number; x: number; y: number }[];
  mag?: number;
  /** lens radius px */
  r?: number;
  enterAt?: number;
  exitAt?: number;
  /** background dim while the loupe is on */
  bgDim?: number;
  filter?: string;
  move?: number;
}> = ({ image, dur, path, mag = 2.2, r = 190, enterAt, exitAt, bgDim = 0.35, filter = "", move = 1.1 }) => {
  const frame = useCurrentFrame();
  const { fps, width: W, height: H } = useVideoConfig();
  const { color } = useTheme();
  const t = frame / fps;
  const start = enterAt ?? Math.min(...path.map((p) => p.at));
  const a = prog(frame, fps, start, start + 0.55, DOC_EASE) * (exitAt != null ? 1 - prog(frame, fps, exitAt, exitAt + 0.4, DOC_EASE) : 1);
  const f = focusAt(path.map((p) => ({ ...p })), t, move);
  // tiny hand tremor so the glass feels held
  const hx = Math.sin(t * 1.7) * 3 + jit("lx" + Math.floor(t * 2)) * 0.6;
  const hy = Math.cos(t * 1.3) * 3;
  const z = 1 + 0.035 * prog(frame, fps, 0, dur, (x) => x);
  const sx = W / 2 + (f.x - 0.5) * W * z + hx;
  const sy = H / 2 + (f.y - 0.5) * H * z + hy;
  const R = r * lerp(0.82, 1, a);
  const M = mag * z;
  const imgStyle: React.CSSProperties = { position: "absolute", width: W, height: H, objectFit: "cover" };
  return (
    <AbsoluteFill style={{ overflow: "hidden", backgroundColor: "#14110d" }}>
      <Img src={src(image)} style={{ ...imgStyle, left: 0, top: 0, transform: `scale(${z})`, filter: `${filter} brightness(${1 - bgDim * a}) saturate(${1 - 0.3 * a})` }} />
      {a > 0 && (
        <>
          {/* handle (dark roast wood + gold ferrule), behind the lens */}
          <div style={{ position: "absolute", left: sx + R * 0.62, top: sy + R * 0.62, width: R * 1.25, height: R * 0.24, borderRadius: R * 0.12, background: "linear-gradient(180deg,#6b4628,#3a2416 70%,#24160d)", transformOrigin: "0 50%", transform: `rotate(42deg) scale(${a})`, boxShadow: "0 16px 30px rgba(0,0,0,.55)", opacity: a }}>
            <div style={{ position: "absolute", left: 0, top: -3, width: R * 0.2, height: R * 0.24 + 6, borderRadius: 6, background: `linear-gradient(180deg, ${color("gold_light")}, ${color("gold")} 60%, #6d5528)` }} />
          </div>
          {/* lens */}
          <div style={{ position: "absolute", left: sx - R, top: sy - R, width: R * 2, height: R * 2, borderRadius: "50%", overflow: "hidden", opacity: a, boxShadow: `0 22px 50px rgba(0,0,0,.6), 0 0 0 ${R * 0.06}px ${color("gold")}, 0 0 0 ${R * 0.085}px #4b3a1d` }}>
            <Img src={src(image)} style={{ ...imgStyle, width: W * M, height: H * M, left: R - f.x * W * M, top: R - f.y * H * M, filter: `${filter} contrast(1.06)` }} />
            {/* glass: edge darkening + highlight */}
            <div style={{ position: "absolute", inset: 0, borderRadius: "50%", background: "radial-gradient(circle at 50% 50%, rgba(0,0,0,0) 62%, rgba(20,14,8,.45) 100%)" }} />
            <div style={{ position: "absolute", inset: 0, borderRadius: "50%", background: "radial-gradient(ellipse 45% 30% at 32% 24%, rgba(255,250,235,.32), rgba(255,250,235,0) 70%)" }} />
          </div>
        </>
      )}
    </AbsoluteFill>
  );
};

/* ─────────────────────────── PencilFrame ─────────────────────────── */

/** rough rectangle (px), corners overshoot like a quick pencil mark; draws on in `drawDur`. */
export const PencilFrame: React.FC<{
  x: number; y: number; w: number; h: number;
  at?: number; drawDur?: number; colorKey?: string; stroke?: number; seed?: string; opacity?: number;
}> = ({ x, y, w, h, at = 0, drawDur = 0.5, colorKey = "gold_light", stroke = 4, seed = "pf", opacity = 0.95 }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const { color } = useTheme();
  const p = prog(frame, fps, at, at + drawDur, DRAW_EASE);
  const o = 14; // overshoot px
  const j = (k: string) => jit(seed + k) * 5;
  const pts = [
    [x + w + o * 0.6 + j("a"), y + j("b")],
    [x - o + j("c"), y + j("d") + 2],
    [x + j("e"), y - o * 0.5 + j("f")],
    [x + j("g") + 2, y + h + o + j("h")],
    [x - o * 0.6 + j("i"), y + h + j("j")],
    [x + w + o + j("k"), y + h + j("l") - 2],
    [x + w + j("m"), y + h + o * 0.4 + j("n")],
    [x + w + j("o") - 2, y - o + j("p")],
  ];
  const d = `M ${pts[0][0]} ${pts[0][1]} L ${pts[1][0]} ${pts[1][1]} M ${pts[2][0]} ${pts[2][1]} L ${pts[3][0]} ${pts[3][1]} M ${pts[4][0]} ${pts[4][1]} L ${pts[5][0]} ${pts[5][1]} M ${pts[6][0]} ${pts[6][1]} L ${pts[7][0]} ${pts[7][1]}`;
  const L = (w + h) * 2 + o * 8;
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <svg width={width} height={height}>
        <path d={d} fill="none" stroke={color(colorKey)} strokeWidth={stroke} strokeLinecap="round" strokeDasharray={L} strokeDashoffset={L * (1 - p)} opacity={p > 0 ? opacity : 0} style={{ filter: "drop-shadow(0 1px 1px rgba(0,0,0,.5))" }} />
      </svg>
    </AbsoluteFill>
  );
};

/* ─────────────────────────── DetailLift ─────────────────────────── */

export const DetailLift: React.FC<{
  image: string;
  dur: number;
  /** detail region (frame coords 0..1, top-left + size) */
  region: { x: number; y: number; w: number; h: number };
  at?: number;
  /** where the lifted card lands (centre, 0..1) */
  to?: { x: number; y: number };
  /** card scale relative to the region's on-screen size */
  scale?: number;
  rot?: number;
  filter?: string;
  /** handwritten note under the card (≤ 4 words) */
  note?: string;
  seed?: string;
}> = ({ image, dur, region, at = 0.6, to = { x: 0.3, y: 0.46 }, scale = 2.1, rot = -3, filter = "", note, seed = "dl" }) => {
  const frame = useCurrentFrame();
  const { fps, width: W, height: H } = useVideoConfig();
  const { color, handFont } = useTheme();
  const z = 1 + 0.03 * prog(frame, fps, 0, dur, (x) => x);
  // region in screen px (bg is scaled about the centre)
  const rX = W / 2 + (region.x - 0.5) * W * z, rY = H / 2 + (region.y - 0.5) * H * z;
  const rW = region.w * W * z, rH = region.h * H * z;
  const lift = prog(frame, fps, at + 0.4, at + 1.25, DOC_EASE);
  const back = prog(frame, fps, at + 0.4, at + 1.2, DOC_EASE);
  const cx = lerp(rX + rW / 2, to.x * W, lift), cy = lerp(rY + rH / 2, to.y * H, lift);
  const s = lerp(1, scale, lift);
  const cw = rW * s, ch = rH * s;
  const pad = lerp(0, 16, lift);
  const thread = prog(frame, fps, at + 1.1, at + 1.6, DRAW_EASE);
  const imgStyle: React.CSSProperties = { position: "absolute", objectFit: "cover" };
  return (
    <AbsoluteFill style={{ overflow: "hidden", backgroundColor: "#14110d" }}>
      <Img src={src(image)} style={{ ...imgStyle, left: 0, top: 0, width: W, height: H, transform: `scale(${z})`, filter: `${filter} blur(${(4 * back).toFixed(2)}px) brightness(${1 - 0.38 * back}) saturate(${1 - 0.4 * back})` }} />
      {/* the hole the detail left: a faint pale outline stays on the plate */}
      <PencilFrame x={rX} y={rY} w={rW} h={rH} at={at} seed={seed} colorKey="gold_light" />
      {thread > 0 && (
        <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
          <path d={`M ${rX + rW / 2} ${rY + rH / 2} Q ${(rX + cx) / 2} ${Math.max(rY, cy) + 80} ${cx} ${cy}`} fill="none" stroke={color("seal_red")} strokeWidth={2.5} strokeDasharray={1400} strokeDashoffset={1400 * (1 - thread)} opacity={0.85} />
          <circle cx={rX + rW / 2} cy={rY + rH / 2} r={7} fill={color("seal_red")} opacity={thread} />
        </svg>
      )}
      {frame / fps >= at + 0.4 && (
        <div style={{ position: "absolute", left: cx - cw / 2 - pad, top: cy - ch / 2 - pad, padding: pad, background: "linear-gradient(170deg,#f7f0e1,#e7dabd)", transform: `rotate(${rot * lift}deg)`, boxShadow: `0 ${8 + 26 * lift}px ${18 + 40 * lift}px rgba(0,0,0,${0.35 + 0.25 * lift})` }}>
          <div style={{ position: "relative", width: cw, height: ch, overflow: "hidden" }}>
            <Img src={src(image)} style={{ ...imgStyle, width: W * z * s, height: H * z * s, left: -(rX - (W / 2 - (W * z) / 2)) * s, top: -(rY - (H / 2 - (H * z) / 2)) * s, filter: `${filter} contrast(1.05)` }} />
          </div>
          {/* tape strip */}
          <div style={{ position: "absolute", left: "50%", top: -18, width: 130, height: 36, transform: `translateX(-50%) rotate(${jit(seed + "t") * 6}deg)`, background: "rgba(236,226,200,.72)", boxShadow: "0 2px 4px rgba(0,0,0,.18)", opacity: lift }} />
          {note && (
            <div style={{ position: "absolute", right: 10, bottom: -ch * 0.02 - 70, fontFamily: handFont, fontSize: 52, color: color("parchment"), direction: "rtl", whiteSpace: "nowrap", opacity: prog(frame, fps, at + 1.3, at + 1.8, DOC_EASE), textShadow: "0 2px 8px rgba(0,0,0,.7)" }}>{note}</div>
          )}
        </div>
      )}
    </AbsoluteFill>
  );
};

/* ─────────────────────────── LightSweep ─────────────────────────── */

export const LightSweep: React.FC<{ at?: number; dur?: number; angle?: number; opacity?: number; width?: number; colorKey?: string }> = ({
  at = 0, dur = 1.6, angle = 18, opacity = 0.45, width: bw = 0.22, colorKey = "gold_pale",
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { color } = useTheme();
  const p = prog(frame, fps, at, at + dur, DOC_EASE);
  if (p <= 0 || p >= 1) return null;
  const pos = interpolate(p, [0, 1], [-30, 130]);
  const c = color(colorKey);
  return (
    <AbsoluteFill style={{ pointerEvents: "none", mixBlendMode: "screen", opacity: opacity * Math.sin(Math.PI * p) }}>
      <AbsoluteFill style={{ background: `linear-gradient(${90 + angle}deg, transparent ${pos - bw * 100}%, ${c} ${pos}%, transparent ${pos + bw * 100}%)` }} />
    </AbsoluteFill>
  );
};

/* ─────────────────────────── DustMotes ─────────────────────────── */

export const DustMotes: React.FC<{ count?: number; seed?: string; opacity?: number; beam?: boolean }> = ({ count = 36, seed = "dm", opacity = 0.55, beam = false }) => {
  const frame = useCurrentFrame();
  const { fps, width: W, height: H } = useVideoConfig();
  const t = frame / fps;
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {beam && <AbsoluteFill style={{ background: "linear-gradient(115deg, rgba(255,240,210,0) 25%, rgba(255,240,210,.10) 42%, rgba(255,240,210,0) 60%)", mixBlendMode: "screen" }} />}
      {Array.from({ length: count }).map((_, i) => {
        const d = random(seed + "d" + i); // depth 0 far .. 1 near
        const x0 = random(seed + "x" + i) * W, y0 = random(seed + "y" + i) * H;
        const sp = 6 + d * 18;
        const x = (x0 + t * sp * (random(seed + "v" + i) > 0.5 ? 1 : -0.6) + Math.sin(t * 0.6 + i) * 12 + W) % W;
        const y = (y0 - t * sp * 0.45 + Math.cos(t * 0.5 + i * 1.3) * 10 + H) % H;
        const s = 1.5 + d * 4.5;
        const tw = 0.55 + 0.45 * Math.sin(t * (1 + d) + i);
        return <div key={i} style={{ position: "absolute", left: x, top: y, width: s, height: s, borderRadius: s, background: "rgba(255,244,220,.9)", opacity: opacity * tw * (0.35 + 0.65 * d), filter: `blur(${(1 - d) * 1.6 + (d > 0.85 ? 1.2 : 0)}px)` }} />;
      })}
    </AbsoluteFill>
  );
};
