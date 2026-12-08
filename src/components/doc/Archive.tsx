import React from "react";
import { AbsoluteFill, Img, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { useTheme } from "../../engine/theme";
import { prog, src, tornClip, jit, DOC_EASE, DRAW_EASE } from "./util";

/**
 * TornPaperInsert — an archive photo/document on torn paper that slides in with
 * a slight rotation and drop shadow, optional tape strip and caption line
 * (source + licence — mandatory on archival material, «إعادة تصوّر» on AI).
 */
export const TornPaperInsert: React.FC<{
  image: string;
  x: number; // centre px
  y: number;
  w: number; // width px
  aspect?: number; // w/h of the photo
  at?: number;
  rotate?: number;
  from?: "left" | "right" | "bottom";
  tape?: boolean;
  caption?: string;
  bw?: boolean; // black & white archive treatment
  seed?: string;
}> = ({ image, x, y, w, aspect = 4 / 3, at = 0, rotate = -3, from = "right", tape = true, caption, bw = true, seed = "tp" }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const { color, bodyFont } = useTheme();
  const p = prog(frame, fps, at, at + 0.55, DOC_EASE);
  const drift = prog(frame, fps, at, at + 8) * 10; // keeps it alive after landing
  const h = w / aspect;
  const off = from === "left" ? [-width, 0] : from === "right" ? [width, 0] : [0, height];
  const tx = off[0] * (1 - p);
  const ty = off[1] * (1 - p) - drift;
  const r = rotate + (1 - p) * 6 * (from === "left" ? -1 : 1);
  const pad = Math.round(w * 0.045);
  return (
    <div
      style={{
        position: "absolute",
        left: x - w / 2 - pad,
        top: y - h / 2 - pad,
        width: w + pad * 2,
        transform: `translate(${tx}px, ${ty}px) rotate(${r}deg)`,
        filter: "drop-shadow(0 18px 26px rgba(0,0,0,.55))",
      }}
    >
      <div style={{ background: color("parchment"), clipPath: tornClip(seed), padding: pad }}>
        <Img
          src={src(image)}
          style={{ width: w, height: h, objectFit: "cover", display: "block", filter: bw ? "grayscale(1) contrast(1.12) sepia(.18)" : undefined }}
        />
        {caption && (
          <div style={{ fontFamily: bodyFont, fontSize: Math.max(16, w * 0.028), color: color("stone"), marginTop: pad * 0.5, direction: "rtl" }}>
            {caption}
          </div>
        )}
      </div>
      {tape && (
        <div
          style={{
            position: "absolute",
            top: -pad * 0.6,
            left: "50%",
            width: w * 0.28,
            height: pad * 1.6,
            transform: `translateX(-50%) rotate(${jit(seed) * 4}deg)`,
            background: "rgba(232,222,196,.72)",
            boxShadow: "0 1px 3px rgba(0,0,0,.25)",
          }}
        />
      )}
    </div>
  );
};

/**
 * RedTimeline — horizontal timeline (mandatory when the episode spans >10 years).
 * events: [{year, label, t}] — each marker lights on its VO time `t`;
 * the red cursor glides between markers; the axis can scroll when many events.
 * RTL: earlier years on the RIGHT by default (Arabic reading order).
 */
export const RedTimeline: React.FC<{
  events: { year: number; label: string; t: number }[];
  y?: number;
  rtl?: boolean;
  lineKey?: string;
  bg?: "none" | "ink" | "paper";
  moveDur?: number;
  window?: number; // how many years visible; default = full span
  textKey?: string; // label colour override (e.g. "ink_deep" over a paper board with bg="none")
}> = ({ events, y, rtl = true, lineKey = "seal_red", bg = "none", moveDur = 0.8, window, textKey }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const { color, headlineFont, bodyFont } = useTheme();
  const t = frame / fps;
  const yy = y ?? height * 0.55;
  const y0 = Math.min(...events.map((e) => e.year));
  const y1 = Math.max(...events.map((e) => e.year));
  const span = Math.max(1, window ?? y1 - y0);
  const margin = width * 0.1;
  // active index + cursor year
  let idx = 0;
  for (let i = 0; i < events.length; i++) if (t >= events[i].t) idx = i;
  const prev = events[Math.max(0, idx - 1)];
  const cur = events[idx];
  const k = idx === 0 ? 1 : prog(frame, fps, cur.t, cur.t + moveDur, DOC_EASE);
  const curYear = prev.year + (cur.year - prev.year) * k;
  const centre = window ? curYear : y0 + span / 2;
  const X = (yr: number) => {
    const n = (yr - centre) / span; // -0.5..0.5
    const px = width / 2 + n * (width - margin * 2);
    return rtl ? width - px : px;
  };
  const lineIn = prog(frame, fps, events[0].t - 0.6, events[0].t, DRAW_EASE);
  const lineCol = color(lineKey);
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {bg !== "none" && <AbsoluteFill style={{ backgroundColor: color(bg === "ink" ? "ink_deep" : "parchment") }} />}
      <svg width={width} height={height} style={{ position: "absolute" }}>
        <line
          x1={rtl ? width - margin * 0.5 : margin * 0.5}
          x2={rtl ? width - margin * 0.5 - (width - margin) * lineIn : margin * 0.5 + (width - margin) * lineIn}
          y1={yy}
          y2={yy}
          stroke={lineCol}
          strokeWidth={4}
        />
        {events.map((e, i) => {
          const on = t >= e.t;
          const a = prog(frame, fps, e.t, e.t + 0.35);
          return (
            <g key={i} opacity={0.35 + 0.65 * a}>
              <circle cx={X(e.year)} cy={yy} r={on ? 11 : 7} fill={on ? lineCol : "none"} stroke={lineCol} strokeWidth={3} />
            </g>
          );
        })}
        <circle cx={X(curYear)} cy={yy} r={18} fill="none" stroke={color("gold_light")} strokeWidth={3} opacity={lineIn} />
      </svg>
      {events.map((e, i) => {
        const a = prog(frame, fps, e.t, e.t + 0.38);
        const up = i % 2 === 0;
        const textCol = textKey ? color(textKey) : bg === "paper" ? color("ink_deep") : color("parchment");
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: X(e.year),
              top: up ? yy - 150 : yy + 34,
              transform: `translateX(-50%) translateY(${(1 - a) * (up ? 10 : -10)}px)`,
              opacity: a,
              textAlign: "center",
              direction: "rtl",
              width: 360,
            }}
          >
            <div style={{ fontFamily: headlineFont, fontWeight: 700, fontSize: 64, color: i === idx ? color(textKey ? "seal_red" : "gold_light") : textCol, lineHeight: 1 }}>
              {e.year}
            </div>
            <div style={{ fontFamily: bodyFont, fontSize: 26, color: textCol, opacity: 0.85, marginTop: 6 }}>{e.label}</div>
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

/**
 * MapRegion — Vox-style map beat on top of a base map image (antique/plain,
 * licensed): the base desaturates, border paths draw on, region blobs bloom in
 * the accent colour (blurred edge), optional slow push-in toward `focus`.
 * Paths are SVG `d` strings in the SAME pixel space as the output frame
 * (prepare them once with a GeoJSON→SVG projection fitted to the base image).
 */
export const MapRegion: React.FC<{
  base?: string; // omit → plain parchment atlas plate (schematic maps)
  dur: number;
  borders?: { d: string; at: number; dur?: number }[];
  regions?: { d: string; at: number; colorKey?: string; opacity?: number }[];
  routes?: { d: string; at: number; dur?: number; dashed?: boolean; colorKey?: string }[];
  focus?: { x: number; y: number; zoom: number }; // px + final zoom
  desaturate?: number; // 0..1
  children?: React.ReactNode; // labels (LeaderLabel) drawn in map space
}> = ({ base, dur, borders = [], regions = [], routes = [], focus, desaturate = 0.85, children }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const { color } = useTheme();
  const pc = prog(frame, fps, 0, dur, DOC_EASE);
  const z = focus ? 1 + (focus.zoom - 1) * pc : 1 + 0.04 * pc;
  const ox = focus ? focus.x : width / 2;
  const oy = focus ? focus.y : height / 2;
  return (
    <AbsoluteFill style={{ overflow: "hidden", backgroundColor: color("ink_deep") }}>
      <AbsoluteFill style={{ transformOrigin: `${ox}px ${oy}px`, transform: `scale(${z})` }}>
        {base ? (
          <Img src={src(base)} style={{ width: "100%", height: "100%", objectFit: "cover", filter: `grayscale(${desaturate}) contrast(1.05) brightness(.82)` }} />
        ) : (
          <AbsoluteFill style={{ background: `radial-gradient(ellipse at 50% 45%, ${color("parchment")} 0%, ${color("parchment2")} 70%, ${color("stone")} 130%)` }} />
        )}
        <svg width={width} height={height} style={{ position: "absolute", inset: 0 }}>
          <defs>
            <filter id="mr-blob" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="9" />
            </filter>
          </defs>
          {regions.map((r, i) => {
            const a = prog(frame, fps, r.at, r.at + 0.7, DRAW_EASE);
            return (
              <path
                key={"r" + i}
                d={r.d}
                fill={color(r.colorKey ?? "seal_red")}
                opacity={(r.opacity ?? 0.6) * a}
                filter="url(#mr-blob)"
              />
            );
          })}
          {borders.map((b, i) => {
            const a = prog(frame, fps, b.at, b.at + (b.dur ?? 1.2), DRAW_EASE);
            return (
              <path
                key={"b" + i}
                d={b.d}
                fill="none"
                stroke={color(base ? "parchment" : "ink_deep")}
                strokeWidth={base ? 2.5 : 3}
                pathLength={1}
                strokeDasharray="1"
                strokeDashoffset={1 - a}
                opacity={0.9}
              />
            );
          })}
          {routes.map((r, i) => {
            const a = prog(frame, fps, r.at, r.at + (r.dur ?? 1.5), DOC_EASE);
            const col = color(r.colorKey ?? "seal_red");
            if (!r.dashed)
              return (
                <path key={"rt" + i} d={r.d} fill="none" stroke={col} strokeWidth={5} strokeLinecap="round"
                  pathLength={1} strokeDasharray="1" strokeDashoffset={1 - a} />
              );
            // dashed route revealed progressively: solid path animates inside a mask
            return (
              <g key={"rt" + i}>
                <mask id={`mr-route-${i}`} maskUnits="userSpaceOnUse">
                  <path d={r.d} fill="none" stroke="#fff" strokeWidth={14} pathLength={1} strokeDasharray="1" strokeDashoffset={1 - a} />
                </mask>
                <path d={r.d} fill="none" stroke={col} strokeWidth={5} strokeLinecap="round" strokeDasharray="14 12" mask={`url(#mr-route-${i})`} />
              </g>
            );
          })}
        </svg>
        {children}
      </AbsoluteFill>
      {/* subtle grid like an atlas plate */}
      <AbsoluteFill
        style={{
          opacity: interpolate(pc, [0, 1], [0.08, 0.12]),
          backgroundImage:
            "linear-gradient(rgba(243,235,219,.5) 1px, transparent 1px), linear-gradient(90deg, rgba(243,235,219,.5) 1px, transparent 1px)",
          backgroundSize: "120px 120px",
        }}
      />
    </AbsoluteFill>
  );
};
