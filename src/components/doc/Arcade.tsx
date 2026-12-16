import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { useTheme } from "../../engine/theme";
import { prog, DRAW_EASE, DOC_EASE } from "./util";

/**
 * ArcadeProgress — brand 2.0 signature chapter card (رِواق = arcade/portico).
 * A row of N pointed arches. Completed chapters are filled softly, the current
 * arch draws its outline in gold and lights up, and the chapter title appears
 * beneath it. It doubles as a progress map for long videos (open loop: the
 * viewer can see how many "halls" remain). Max 2.0 s on screen (brief).
 * RTL: chapter 1 is the right-most arch.
 */
export const ArcadeProgress: React.FC<{
  total: number;
  current: number; // 1-based
  title: string;
  kicker?: string; // e.g. "الفصل الثالث"
  dur?: number; // seconds (≤ 2)
  bg?: string; // colour key
}> = ({ total, current, title, kicker, dur = 2, bg = "ink_deep" }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const { color, headlineFont, bodyFont } = useTheme();
  const push = 1 + 0.035 * prog(frame, fps, 0, dur);
  const archW = Math.min(150, (width * 0.7) / total);
  const gap = archW * 0.28;
  const rowW = total * archW + (total - 1) * gap;
  const x0 = (width - rowW) / 2;
  const baseY = height * 0.56;
  const archH = archW * 1.55;
  const draw = prog(frame, fps, 0.1, 0.75, DRAW_EASE);
  const glow = prog(frame, fps, 0.55, 1.0, DOC_EASE);
  const txt = prog(frame, fps, 0.5, 0.95, DOC_EASE);
  const out = prog(frame, fps, dur - 0.28, dur, DOC_EASE);
  const archPath = (x: number) => {
    const w = archW, h = archH, r = w / 2;
    // pointed (two-centred) arch on two short jambs
    const spring = baseY - h + r * 1.05;
    return `M ${x} ${baseY} L ${x} ${spring} Q ${x} ${baseY - h + r * 0.15} ${x + r} ${baseY - h} Q ${x + w} ${baseY - h + r * 0.15} ${x + w} ${spring} L ${x + w} ${baseY}`;
  };
  const L = archH * 2 + archW * 1.4;
  return (
    <AbsoluteFill style={{ backgroundColor: color(bg), opacity: 1 - out }}>
      <AbsoluteFill style={{ transform: `scale(${push})` }}>
        <svg width={width} height={height}>
          {/* floor rule */}
          <line x1={x0 - gap} y1={baseY + 2} x2={x0 + rowW + gap} y2={baseY + 2} stroke={color("gold")} strokeWidth={2} opacity={0.6} />
          {Array.from({ length: total }).map((_, i) => {
            const n = total - i; // RTL numbering: right-most = 1
            const x = x0 + i * (archW + gap);
            const done = n < current;
            const cur = n === current;
            return (
              <g key={i}>
                {(done || cur) && (
                  <path d={archPath(x) + " Z"} fill={color(cur ? "gold" : "stone")} opacity={cur ? 0.22 * glow : 0.18} />
                )}
                <path
                  d={archPath(x)}
                  fill="none"
                  stroke={color(cur ? "gold_light" : done ? "gold" : "stone")}
                  strokeWidth={cur ? 5 : 2.5}
                  strokeLinecap="round"
                  opacity={cur ? 1 : done ? 0.8 : 0.45}
                  strokeDasharray={cur ? L : undefined}
                  strokeDashoffset={cur ? L * (1 - draw) : undefined}
                  style={cur ? { filter: `drop-shadow(0 0 ${14 * glow}px ${color("gold_light")})` } : undefined}
                />
                {cur && (
                  <circle cx={x + archW / 2} cy={baseY - archH - 16} r={6} fill={color("gold_light")} opacity={glow} />
                )}
              </g>
            );
          })}
        </svg>
        <div
          style={{
            position: "absolute",
            top: baseY + 40,
            width: "100%",
            textAlign: "center",
            direction: "rtl",
            opacity: txt,
            transform: `translateY(${(1 - txt) * 12}px)`,
          }}
        >
          {kicker && <div style={{ fontFamily: bodyFont, fontSize: 30, color: color("gold"), letterSpacing: 1 }}>{kicker}</div>}
          <div style={{ fontFamily: headlineFont, fontWeight: 700, fontSize: 78, color: color("parchment"), lineHeight: 1.15 }}>{title}</div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
