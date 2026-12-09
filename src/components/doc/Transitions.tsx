import React from "react";
import { AbsoluteFill, Freeze, useCurrentFrame, useVideoConfig } from "remotion";
import { useTheme } from "../../engine/theme";
import { prog, DOC_EASE } from "./util";

/**
 * Motivated transitions (brand 2.0). Every transition must be motivated by the
 * VO or the material. If nothing motivates it, use a hard cut:
 *  - WhipPan   → time/place jump inside the same "camera" ("meanwhile, in Cairo…").
 *                Pair it with ONE whoosh that starts 10–20 ms before `at`.
 *  - PageFlip  → moving to the next document/chronicle/chapter of a source.
 *                Pair it with the page_flip SFX.
 *  - CloudPass / TornWipe (Look.tsx) → map flights / archive inserts.
 * Both components take the outgoing scene `a` and the incoming scene `b`, and
 * the cut time `at` (seconds, relative to the Sequence). The transition is
 * centred on `at`.
 */

export const WhipPan: React.FC<{
  a: React.ReactNode;
  b: React.ReactNode;
  at: number;
  dur?: number; // 0.30–0.45 s
  dir?: 1 | -1; // 1 = camera pans toward the left (content moves right), RTL-friendly
  seed?: string;
}> = ({ a, b, at, dur = 0.36, dir = 1, seed = "wp" }) => {
  const frame = useCurrentFrame();
  const { fps, width } = useVideoConfig();
  const t = frame / fps;
  const h = dur / 2;
  const showB = t >= at;
  // outgoing accelerates out, incoming decelerates in
  const pOut = prog(frame, fps, at - h, at, (x) => x * x * x);
  const pIn = prog(frame, fps, at, at + h, (x) => 1 - Math.pow(1 - x, 3));
  const shift = showB ? -dir * width * 0.55 * (1 - pIn) : dir * width * 0.55 * pOut;
  const blur = showB ? 60 * (1 - pIn) : 60 * pOut;
  const fid = `whip-${seed}`;
  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      <svg width={0} height={0} style={{ position: "absolute" }}>
        <filter id={fid} x="-20%" y="0" width="140%" height="100%">
          <feGaussianBlur stdDeviation={`${blur.toFixed(1)} 0`} />
        </filter>
      </svg>
      <AbsoluteFill
        style={{
          transform: `translateX(${shift}px) scale(${1 + 0.04 * (showB ? 1 - pIn : pOut)})`,
          filter: blur > 0.5 ? `url(#${fid})` : undefined,
        }}
      >
        {showB ? b : a}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

export const PageFlip: React.FC<{
  a: React.ReactNode;
  b: React.ReactNode;
  at: number;
  dur?: number; // 0.6–0.9 s
  rtl?: boolean; // Arabic book: hinge on the right edge, page lifts from the left
}> = ({ a, b, at, dur = 0.75, rtl = true }) => {
  // 2D construction (scaleX = cos θ + skew) — robust in headless Chromium,
  // where 3D backface-visibility layers can be dropped.
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = prog(frame, fps, at - dur / 2, at + dur / 2, DOC_EASE);
  if (p <= 0) return <AbsoluteFill>{a}</AbsoluteFill>;
  if (p >= 1) return <AbsoluteFill>{b}</AbsoluteFill>;
  const theta = Math.PI * p; // 0..π
  const sx = Math.cos(theta); // 1 → -1
  const front = sx > 0;
  const lift = Math.sin(theta); // 0..1..0
  const origin = rtl ? "right center" : "left center";
  const skew = (rtl ? -1 : 1) * 6 * lift * (front ? 1 : -1);
  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      <AbsoluteFill>
        {b}
        {/* cast shadow of the lifting page onto the next page */}
        <AbsoluteFill
          style={{
            background: `linear-gradient(${rtl ? 90 : 270}deg, transparent ${Math.max(0, (1 - Math.abs(sx)) * 100 - 25)}%, rgba(0,0,0,${0.55 * lift}) 100%)`,
          }}
        />
      </AbsoluteFill>
      <AbsoluteFill style={{ transformOrigin: origin, transform: `scaleX(${Math.abs(sx)}) skewY(${skew}deg)` }}>
        {front ? (
          <AbsoluteFill>
            {a}
            <AbsoluteFill
              style={{
                background: `linear-gradient(${rtl ? 270 : 90}deg, rgba(0,0,0,${0.55 * lift}) 0%, rgba(255,240,210,${0.12 * lift}) 55%, transparent 100%)`,
              }}
            />
          </AbsoluteFill>
        ) : null /* second half: the page has turned past the hinge (off-frame); only its shadow remains */}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/**
 * PosterizeTime — re-times its children to `fps` (default 12) so graphics move
 * "on twos" like the Vox/Johnny-Harris map look, while the parent timeline
 * stays at 30 fps. Use it on MAP and ANNOTATION layers only, never on footage.
 */
export const PosterizeTime: React.FC<{ fps?: number; children: React.ReactNode }> = ({ fps: target = 12, children }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const step = fps / target;
  const held = Math.floor(frame / step) * step;
  return <Freeze frame={Math.round(held)}>{children}</Freeze>;
};
