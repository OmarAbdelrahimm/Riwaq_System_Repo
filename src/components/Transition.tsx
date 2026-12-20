import React from "react";
import { AbsoluteFill, interpolate, Easing, useCurrentFrame, useVideoConfig } from "remotion";
import { useTheme } from "../engine/theme";

/**
 * Transition — brand 2.0 (2026-12-04): motivated transitions only (see brand.json motion.transition_rules).
 * Episode-level transitions are *cover* overlays centred on the cut point: they hide the hard cut underneath
 * and carry meaning (whip = jump in place/time, page_flip/torn_wipe = archive document, map_wipe/cloud_pass =
 * geography, stamp_cut = verdict/date). True A→B transitions that need both shots live in
 * components/doc/Transitions.tsx (WhipPan, PageFlip) and should be used in hand-built scenes.
 * hard_cut and match_cut draw nothing (match_cut is an edit decision, not an effect).
 */
export type TransitionType =
  | "hard_cut"
  | "match_cut"
  | "fade_black_200ms"
  | "whip_pan"
  | "page_flip"
  | "torn_wipe"
  | "map_wipe"
  | "cloud_pass"
  | "stamp_cut";

/** Default length (s) for each type; Episode centres the overlay on the cut. */
export const TRANSITION_LEN_S: Record<TransitionType, number> = {
  hard_cut: 0,
  match_cut: 0,
  fade_black_200ms: 0.2,
  whip_pan: 0.45,
  page_flip: 0.7,
  torn_wipe: 0.6,
  map_wipe: 0.8,
  cloud_pass: 0.9,
  stamp_cut: 0.4,
};

const ease = Easing.bezier(0.65, 0, 0.35, 1);

export const Transition: React.FC<{ type: TransitionType; durFrames: number }> = ({ type, durFrames }) => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const { color } = useTheme();
  const t = interpolate(frame, [0, Math.max(1, durFrames - 1)], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const tri = 1 - Math.abs(t * 2 - 1); // 0 → 1 (at the cut) → 0
  switch (type) {
    case "hard_cut":
    case "match_cut":
      return null;
    case "fade_black_200ms":
      return <AbsoluteFill style={{ background: color("ink_deep"), opacity: tri }} />;
    case "whip_pan": {
      // RTL whip: a motion-blurred dark band sweeps right→left, fully covering at the cut.
      const x = interpolate(ease(t), [0, 1], [width * 1.1, -width * 1.6]);
      return (
        <AbsoluteFill style={{ overflow: "hidden" }}>
          <div
            style={{
              position: "absolute", top: -40, height: height + 80, width: width * 1.5, left: x,
              background: `linear-gradient(90deg, transparent, ${color("ink_deep")}e6 22%, ${color("ink_deep")} 50%, ${color("ink_deep")}e6 78%, transparent)`,
              filter: `blur(${18 + 40 * tri}px)`,
            }}
          />
          {/* NB: backdrop-filter blur mirrors the frame edges in headless Chromium — don't use it here.
              For a true smeared whip between two shots use doc/Transitions WhipPan. */}
        </AbsoluteFill>
      );
    }
    case "page_flip":
    case "torn_wipe": {
      // A parchment sheet slides across (RTL); torn_wipe gets a ragged leading edge.
      const x = interpolate(ease(t), [0, 1], [width, -width * 1.15]);
      const ragged = Array.from({ length: 18 }, (_, i) => {
        const y = (i / 17) * 100;
        const dx = type === "torn_wipe" ? 2 + ((i * 37) % 7) * 0.9 : 0;
        return `${dx}% ${y}%`;
      }).join(", ");
      return (
        <AbsoluteFill style={{ overflow: "hidden" }}>
          <div
            style={{
              position: "absolute", top: 0, height, width: width * 1.15, left: x,
              background: `linear-gradient(90deg, ${color("parchment")} 0%, ${color("parchment")} 70%, ${color("sepia_archive")}66 100%)`,
              clipPath: `polygon(${ragged}, 100% 100%, 100% 0%)`,
              boxShadow: `-30px 0 60px rgba(0,0,0,.45)`,
            }}
          />
        </AbsoluteFill>
      );
    }
    case "map_wipe":
    case "cloud_pass": {
      // Soft cloud bank drifts through (fly-over feel); opaque at the cut.
      const x = interpolate(t, [0, 1], [width * 0.35, -width * 0.35]);
      const tone = type === "cloud_pass" ? color("parchment") : color("stone");
      return (
        <AbsoluteFill style={{ opacity: Math.min(1, tri * 1.6), transform: `translateX(${x}px) scale(${1.3 - 0.2 * t})` }}>
          <AbsoluteFill
            style={{
              background: `radial-gradient(ellipse 60% 45% at 30% 40%, ${tone} 0%, transparent 70%),
                radial-gradient(ellipse 55% 50% at 70% 60%, ${tone} 0%, transparent 70%),
                radial-gradient(ellipse 80% 70% at 50% 50%, ${tone}dd 0%, ${tone}00 85%)`,
              filter: "blur(30px)",
            }}
          />
        </AbsoluteFill>
      );
    }
    case "stamp_cut": {
      // Red seal ring slams in at the cut (pair with one stamp SFX, ≤ 3 % red budget).
      const s = interpolate(t, [0, 0.45, 0.55, 1], [1.6, 1, 0.98, 1], { extrapolateRight: "clamp" });
      const o = interpolate(t, [0, 0.4, 0.75, 1], [0, 1, 1, 0]);
      const r = Math.min(width, height) * 0.12;
      return (
        <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", opacity: o }}>
          <div
            style={{
              width: r * 2, height: r * 2, borderRadius: "50%", transform: `scale(${s}) rotate(-8deg)`,
              border: `${r * 0.14}px double ${color("seal_red")}`, opacity: 0.92,
              boxShadow: `inset 0 0 0 ${r * 0.34}px ${color("seal_red")}22`,
            }}
          />
        </AbsoluteFill>
      );
    }
    default:
      return null;
  }
};
