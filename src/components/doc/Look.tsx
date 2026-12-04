import React from "react";
import { AbsoluteFill, random, useCurrentFrame, useVideoConfig } from "remotion";
import { useTheme } from "../../engine/theme";
import { prog, jit } from "./util";

/**
 * FilmLook — the finishing layer placed ON TOP of every scene.
 *  - animated grain (new seed every 2 frames → film-like, not digital noise)
 *  - vignette
 *  - optional dust specks + vertical scratches (archive sections only)
 *  - optional sepia/parchment wash
 * Defaults come from brand.json theme.look (grain 0.12, vignette 0.18).
 * The documentary brief asks for ~0.30 grain: pass grain={0.3} ONLY if the
 * Style Bible of the episode was approved with that value (brand override).
 */
export const FilmLook: React.FC<{
  grain?: number;
  vignette?: number;
  dust?: boolean;
  scratches?: boolean;
  sepia?: number; // 0..1 parchment wash (multiply)
  seed?: string;
}> = ({ grain, vignette, dust = false, scratches = false, sepia = 0, seed = "look" }) => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const { brand, color } = useTheme();
  const g = grain ?? brand.theme.look.grain ?? 0.12;
  const v = vignette ?? brand.theme.look.vignette ?? 0.18;
  const step = Math.floor(frame / 2);
  const fid = `grain-${seed}-${step}`;
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {sepia > 0 && (
        <AbsoluteFill style={{ backgroundColor: color("parchment"), mixBlendMode: "multiply", opacity: sepia }} />
      )}
      <AbsoluteFill style={{ opacity: g, mixBlendMode: "overlay" }}>
        <svg width={width} height={height}>
          <filter id={fid}>
            <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves={2} seed={step % 97} />
            <feColorMatrix type="saturate" values="0" />
          </filter>
          <rect width="100%" height="100%" filter={`url(#${fid})`} />
        </svg>
      </AbsoluteFill>
      {dust &&
        new Array(14).fill(0).map((_, i) => {
          const alive = random(`${seed}d${i}${Math.floor(frame / 3)}`) > 0.82;
          if (!alive) return null;
          const x = random(`${seed}x${i}${Math.floor(frame / 3)}`) * width;
          const y = random(`${seed}y${i}${Math.floor(frame / 3)}`) * height;
          const s = 1.5 + random(`${seed}s${i}`) * 3.5;
          return (
            <div
              key={i}
              style={{ position: "absolute", left: x, top: y, width: s, height: s, borderRadius: s, background: "rgba(240,230,210,.55)" }}
            />
          );
        })}
      {scratches &&
        [0, 1].map((i) => {
          const on = random(`${seed}sc${i}${Math.floor(frame / 4)}`) > 0.6;
          if (!on) return null;
          const x = random(`${seed}scx${i}${Math.floor(frame / 4)}`) * width;
          return (
            <div key={i} style={{ position: "absolute", left: x, top: 0, width: 1, height, background: "rgba(255,245,220,.18)" }} />
          );
        })}
      <AbsoluteFill
        style={{
          background: `radial-gradient(ellipse at 50% 50%, transparent 52%, rgba(0,0,0,${Math.min(0.95, v * 3.2)}) 100%)`,
        }}
      />
    </AbsoluteFill>
  );
};

/**
 * CloudPass — a soft cloud/smoke layer that sweeps across the camera, used to
 * move between two MAP scenes (motivated: we are "flying" to a new place).
 * Place it as an overlay centred on the cut point; cut the underlying scenes at
 * t = dur/2 where coverage is ~100%. Not a whip (whip is forbidden by brand).
 */
export const CloudPass: React.FC<{ dur?: number; dir?: 1 | -1; tint?: string; seed?: string }> = ({
  dur = 1.0,
  dir = 1,
  tint = "#d9cfbd",
  seed = "cloud",
}) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const p = prog(frame, fps, 0, dur);
  const cover = Math.sin(p * Math.PI); // 0 → 1 → 0
  const blobs = new Array(9).fill(0).map((_, i) => {
    const bx = (random(seed + "x" + i) * 1.4 - 0.2) * width;
    const by = random(seed + "y" + i) * height;
    const r = (0.35 + random(seed + "r" + i) * 0.45) * width;
    const travel = dir * (1 - 2 * p) * width * (0.5 + random(seed + "v" + i) * 0.6);
    return `radial-gradient(${r}px ${r * 0.62}px at ${bx + travel}px ${by + jit(seed + i) * 40}px, ${tint} 0%, rgba(217,207,189,0) 70%)`;
  });
  return (
    <AbsoluteFill style={{ pointerEvents: "none", opacity: Math.min(1, cover * 1.6), filter: `blur(${18 + cover * 22}px)` }}>
      <AbsoluteFill style={{ background: blobs.join(",") }} />
      <AbsoluteFill style={{ backgroundColor: tint, opacity: Math.max(0, cover - 0.55) * 2 }} />
    </AbsoluteFill>
  );
};

/**
 * TornWipe — a torn parchment sheet slides across and reveals the next scene.
 * Motivated by "turning to the next document/chapter". Cut underneath at dur/2.
 */
export const TornWipe: React.FC<{ dur?: number; dir?: 1 | -1; seed?: string }> = ({ dur = 0.6, dir = -1, seed = "tw" }) => {
  const frame = useCurrentFrame();
  const { fps, width } = useVideoConfig();
  const { color } = useTheme();
  const p = prog(frame, fps, 0, dur);
  const x = dir * (1 - p * 2.3) * width * 1.15; // enters, covers, exits
  const teeth = new Array(40).fill(0).map((_, i) => `${(Math.abs(jit(seed + i)) * 3.2).toFixed(2)}% ${(i / 39) * 100}%`);
  const clip = `polygon(${teeth.join(",")}, 100% 100%, 100% 0%)`;
  const clip2 = `polygon(0% 0%, 0% 100%, ${teeth
    .slice()
    .reverse()
    .map((t) => {
      const [a, b] = t.split(" ");
      return `${100 - parseFloat(a)}% ${b}`;
    })
    .join(",")})`;
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <AbsoluteFill
        style={{
          transform: `translateX(${x}px)`,
          width: width * 1.25,
          backgroundColor: color("parchment"),
          clipPath: dir < 0 ? clip2 : clip, // torn edge = leading edge
          boxShadow: "0 0 60px rgba(0,0,0,.6)",
          backgroundImage: "repeating-linear-gradient(0deg, rgba(0,0,0,.03) 0 2px, transparent 2px 6px)",
        }}
      />
    </AbsoluteFill>
  );
};
