import React from "react";
import { AbsoluteFill, Img, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { prog, src, DOC_EASE } from "./util";
import brand from "../../../data/brand.json";

/** brand 2.0: continuous push amplitude cap per shot (owner: "Ken Burns up to 1.10"). */
export const KB_FORENSIC_MAX: number = (brand as any).theme?.motion?.ken_burns?.forensic_max ?? 1.1;

/**
 * ParallaxStill — 2.5D photo animation (Magnates-style multiplane).
 * Layers are full-frame images (BG plate with the subject painted out + PNG
 * cut-outs). depth 0 = far background, 1 = nearest foreground.
 * Default move over the whole duration: BG 100→102 %, FG 100→106 % (brief),
 * with an optional lateral drift that is larger for near layers.
 * Optional depth-of-field: far layers blurred slightly (dof px at depth 0).
 */
export interface ParallaxLayer {
  src: string;
  depth: number; // 0..1
  x?: number; // px offset at rest
  y?: number;
  width?: number | string; // default "100%"
  blur?: number; // extra blur px
  opacity?: number;
}

export const ParallaxStill: React.FC<{
  layers: ParallaxLayer[];
  dur: number; // seconds
  bgScale?: [number, number];
  fgScale?: [number, number];
  driftPx?: number; // lateral travel of the nearest layer (+ → moves left; RTL-friendly default)
  riseFgPx?: number;
  dof?: number;
}> = ({ layers, dur, bgScale = [1.0, 1.02], fgScale = [1.0, 1.06], driftPx = 40, riseFgPx = 0, dof = 0 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = prog(frame, fps, 0, dur, DOC_EASE);
  return (
    <AbsoluteFill style={{ overflow: "hidden", backgroundColor: "#000" }}>
      {[...layers]
        .sort((a, b) => a.depth - b.depth)
        .map((l, i) => {
          const s0 = interpolate(l.depth, [0, 1], [bgScale[0], fgScale[0]]);
          const s1 = interpolate(l.depth, [0, 1], [bgScale[1], fgScale[1]]);
          const s = s0 + (s1 - s0) * p;
          const dx = -driftPx * l.depth * (p - 0.5) * 2;
          const dy = -riseFgPx * l.depth * p;
          const blur = (l.blur ?? 0) + dof * (1 - l.depth);
          return (
            <AbsoluteFill key={i} style={{ justifyContent: "center", alignItems: "center" }}>
              <Img
                src={src(l.src)}
                style={{
                  ...(l.width
                    ? { width: l.width, height: "auto" }
                    : { position: "absolute", inset: 0, width: "100%", height: "100%" }),
                  objectFit: "cover",
                  transform: `translate(${(l.x ?? 0) + dx}px, ${(l.y ?? 0) + dy}px) scale(${s})`,
                  filter: blur > 0 ? `blur(${blur}px)` : undefined,
                  opacity: l.opacity ?? 1,
                  willChange: "transform",
                }}
              />
            </AbsoluteFill>
          );
        })}
    </AbsoluteFill>
  );
};

/**
 * ForensicKenBurns — the camera travels from a wide framing to the exact detail
 * the narrator names, and SETTLES on it (ease-out), so the eye lands with the word.
 *   focus: {x,y} in 0..1 image coordinates of the detail
 *   zoom: continuous push amplitude, clamped to brand forensic_max (1.10).
 *   crop: static reframe (≥1) applied for the whole shot — a "cut-in" to a tighter
 *         framing of a high-res scan, NOT camera motion. To reach a small detail, cut
 *         wide → crop 1.8 (new shot) and let the ≤1.10 push land on the named detail.
 *         Source must be ≥ 1920·crop·zoom px wide (asset_qc checks resolution).
 *   tStart/tEnd in seconds (default: whole clip)
 * Use when the VO says "look at…/here…/this name…". Pair with <HandCircle/>
 * timed to tEnd for a forensic "evidence" moment.
 */
export const ForensicKenBurns: React.FC<{
  image: string;
  dur: number;
  focus: { x: number; y: number };
  zoom?: number;
  startZoom?: number;
  start?: { x: number; y: number };
  tStart?: number;
  tEnd?: number;
  filter?: string; // e.g. "grayscale(1) contrast(1.1)" for archive
  crop?: number;
}> = ({ image, dur, focus, zoom = KB_FORENSIC_MAX, startZoom = 1.0, start, tStart = 0, tEnd, filter, crop = 1 }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const p = prog(frame, fps, tStart, tEnd ?? dur, DOC_EASE);
  const amp = Math.min(zoom, KB_FORENSIC_MAX * startZoom);
  const z = crop * (startZoom + (amp - startZoom) * p);
  // with a crop the shot already starts framed around the detail region
  start = start ?? (crop > 1 ? { x: focus.x, y: focus.y } : { x: 0.5, y: 0.5 });
  const fx = start.x + (focus.x - start.x) * p;
  const fy = start.y + (focus.y - start.y) * p;
  // translate so (fx,fy) moves toward screen centre, clamped to keep image covering the frame
  const maxX = (width * (z - 1)) / 2;
  const maxY = (height * (z - 1)) / 2;
  const tx = Math.max(-maxX, Math.min(maxX, (0.5 - fx) * width * z));
  const ty = Math.max(-maxY, Math.min(maxY, (0.5 - fy) * height * z));
  return (
    <AbsoluteFill style={{ overflow: "hidden", backgroundColor: "#000" }}>
      <Img
        src={src(image)}
        style={{
          width: "100%",
          height: "100%",
          objectFit: "cover",
          transform: `translate(${tx}px, ${ty}px) scale(${z})`,
          filter,
        }}
      />
    </AbsoluteFill>
  );
};

/**
 * CameraBoard — "one big scene" camera (Magnates): lay several panels on a large
 * board and move the camera between them on the VO beats instead of cutting.
 * stops: [{t, x, y, zoom}] — board coordinates in px of a boardW×boardH canvas.
 */
export const CameraBoard: React.FC<{
  boardW: number;
  boardH: number;
  stops: { t: number; x: number; y: number; zoom: number }[];
  moveDur?: number; // seconds per move
  children: React.ReactNode;
}> = ({ boardW, boardH, stops, moveDur = 0.9, children }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const t = frame / fps;
  let cur = stops[0];
  for (let i = 1; i < stops.length; i++) {
    const a = stops[i - 1];
    const b = stops[i];
    if (t >= b.t + moveDur) cur = b;
    else if (t >= b.t) {
      const k = prog(frame, fps, b.t, b.t + moveDur, DOC_EASE);
      cur = { t, x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, zoom: a.zoom * Math.pow(b.zoom / a.zoom, k) };
      break;
    } else break;
  }
  const tx = width / 2 - cur.x * cur.zoom;
  const ty = height / 2 - cur.y * cur.zoom;
  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      <div
        style={{
          position: "absolute",
          width: boardW,
          height: boardH,
          transformOrigin: "0 0",
          transform: `translate(${tx}px, ${ty}px) scale(${cur.zoom})`,
        }}
      >
        {children}
      </div>
    </AbsoluteFill>
  );
};
