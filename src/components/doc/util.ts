import { Easing, interpolate, random, staticFile } from "remotion";

/**
 * Riwaq documentary toolkit — shared helpers.
 * All timings are in SECONDS relative to the parent <Sequence> start.
 */

/** Smooth "documentary" ease (slow-in / slow-out, no overshoot — brand forbids bounce). */
export const DOC_EASE = Easing.bezier(0.45, 0, 0.2, 1);
/** Fast ease-out for draw-ons (hand strokes, leader lines). */
export const DRAW_EASE = Easing.bezier(0.25, 0.9, 0.3, 1);

/** 0→1 progress between t0 and t1 seconds. */
export const prog = (frame: number, fps: number, t0: number, t1: number, ease = DOC_EASE) =>
  t1 <= t0
    ? frame / fps >= t0
      ? 1
      : 0
    : interpolate(frame / fps, [t0, t1], [0, 1], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
        easing: ease,
      });

/** Accept "projects/X/img/a.jpg" (public/) or absolute http(s)/data URLs. */
export const src = (s: string) => (/^(https?:|data:|blob:)/.test(s) ? s : staticFile(s));

/** Deterministic jitter in [-1,1]. */
export const jit = (seed: string | number) => random(seed) * 2 - 1;

/**
 * Hand-drawn closed loop (ellipse that over-shoots its start a little, like a
 * marker circle on a document). Returns an SVG path in a 0..w × 0..h box.
 */
export function handLoopPath(cx: number, cy: number, rx: number, ry: number, seed: string, turns = 1.12) {
  const steps = 64;
  const pts: string[] = [];
  const rot = jit(seed + "r") * 0.25;
  for (let i = 0; i <= steps * turns; i++) {
    const a = (i / steps) * Math.PI * 2 + rot - Math.PI / 2;
    const wob = 1 + 0.035 * Math.sin(i * 0.9 + random(seed) * 6) + 0.02 * jit(seed + i);
    const grow = 1 + (i / (steps * turns)) * 0.06; // second pass slightly wider
    const x = cx + Math.cos(a) * rx * wob * grow;
    const y = cy + Math.sin(a) * ry * wob * grow;
    pts.push(`${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`);
  }
  return pts.join(" ");
}

/** Torn-paper polygon (percent coordinates) for CSS clip-path. */
export function tornClip(seed: string, roughness = 1.6, teeth = 28) {
  const p: string[] = [];
  const edge = (i: number, n: number) => (i / n) * 100;
  const r = (k: string) => Math.abs(jit(seed + k)) * roughness;
  for (let i = 0; i <= teeth; i++) p.push(`${edge(i, teeth).toFixed(2)}% ${r("t" + i).toFixed(2)}%`);
  for (let i = 0; i <= teeth / 2; i++) p.push(`${(100 - r("r" + i)).toFixed(2)}% ${edge(i, teeth / 2).toFixed(2)}%`);
  for (let i = teeth; i >= 0; i--) p.push(`${edge(i, teeth).toFixed(2)}% ${(100 - r("b" + i)).toFixed(2)}%`);
  for (let i = teeth / 2; i >= 0; i--) p.push(`${r("l" + i).toFixed(2)}% ${edge(i, teeth / 2).toFixed(2)}%`);
  return `polygon(${p.join(",")})`;
}
