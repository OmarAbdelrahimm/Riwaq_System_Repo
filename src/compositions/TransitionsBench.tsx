import React from "react";
import { AbsoluteFill, Sequence, useVideoConfig } from "remotion";
import { ThemeProvider } from "../engine/theme";
import type { Brand } from "../engine/types";
import { ForensicKenBurns } from "../components/doc";
import { Transition, TRANSITION_LEN_S, type TransitionType } from "../components/Transition";

/** Bench (NOT an episode): every Episode-level cover transition, one cut each, 1.5 s apart. */
const IMG = "projects/WHAT_IF_BAGHDAD_NEVER_FELL/img/";
const SHOTS = ["img02_baghdad_dusk.jpg", "pd01_bagdad1258_siege.jpg", "img07_sealed_letter.jpg", "img09_flood_camp.jpg", "img03_library_candle.jpg", "img05_alamut.jpg", "img06_throne_empty.jpg", "img10_river_night.jpg"];
const TYPES: TransitionType[] = ["whip_pan", "page_flip", "torn_wipe", "map_wipe", "cloud_pass", "stamp_cut", "fade_black_200ms"];
export const TRANSITIONS_BENCH_S = 1.5 * SHOTS.length;

export const TransitionsBench: React.FC<{ brand: Brand }> = ({ brand }) => {
  const { fps, width, height } = useVideoConfig();
  const seg = Math.round(1.5 * fps);
  return (
    <ThemeProvider brand={brand} width={width} height={height} aspect="16x9">
      <AbsoluteFill style={{ backgroundColor: "#1C1B19" }}>
        {SHOTS.map((f, i) => (
          <Sequence key={f} from={i * seg} durationInFrames={seg}>
            <ForensicKenBurns image={IMG + f} dur={1.5} focus={{ x: 0.5, y: 0.45 }} />
          </Sequence>
        ))}
        {TYPES.map((t, i) => {
          const len = Math.round(TRANSITION_LEN_S[t] * fps);
          return (
            <Sequence key={t} from={(i + 1) * seg - Math.round(len / 2)} durationInFrames={len} name={t}>
              <Transition type={t} durFrames={len} />
            </Sequence>
          );
        })}
      </AbsoluteFill>
    </ThemeProvider>
  );
};
