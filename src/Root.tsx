import React from "react";
import { Composition, Still } from "remotion";
import { Episode } from "./compositions/Episode";
import { Thumbnail } from "./compositions/Thumbnail";
import { DocToolkitDemo } from "./compositions/DocToolkitDemo";
import { FocusFXBench, FOCUS_BENCH_DURATION_S } from "./compositions/FocusFXBench";
import { E1StyleBible } from "./compositions/E1StyleBible";
import { CoffeeStyleBible } from "./compositions/CoffeeStyleBible";
import { ObedienceStyleBible } from "./compositions/ObedienceStyleBible";
import { E3MGBench } from "./compositions/E3MGBench";
import { E3Final, E3_DURATION_S } from "./compositions/E3Final";
import { E3FinalV4, E3V4_DURATION_S } from "./compositions/E3FinalV4";
import { E4Review, E4_DURATION_S } from "./compositions/E4Review";
import { StyleTestEvidence, STYLE_TEST_DURATION_S } from "./compositions/StyleTestEvidence";
import { E1RoughCut, E1_RC_DURATION_S } from "./compositions/E1RoughCut";
import { E1Final, E1_FINAL_DURATION_S } from "./compositions/E1Final";
import { E2Final, E2_DURATION_S } from "./compositions/E2Final";
import { E1Thumb } from "./compositions/E1Thumbs";
import { E2Thumb } from "./compositions/E2Thumbs";
import { BrandV2Bench } from "./compositions/BrandV2Bench";
import { TransitionsBench } from "./compositions/TransitionsBench";
import type { Brand, EpisodeMeta } from "./engine/types";
import brandJson from "../data/brand.json";
import goldenJson from "../data/projects/GOLDEN_001/episode_meta.json";

const brand = brandJson as unknown as Brand;
const golden = goldenJson as unknown as EpisodeMeta;

const lastSceneEnd = (meta: EpisodeMeta) =>
  Math.max(
    meta.edit?.duration_s ?? 0,
    ...(meta.story?.scenes ?? []).map((s) => s.t_out),
    1
  );

export const RemotionRoot: React.FC = () => {
  return (
    <>
    <Composition
      id="DocToolkitDemo"
      component={DocToolkitDemo as React.ComponentType<any>}
      durationInFrames={30 * 24}
      fps={30}
      width={1920}
      height={1080}
      defaultProps={{ brand }}
    />
    <Composition
      id="FocusFXBench"
      component={FocusFXBench as React.ComponentType<any>}
      durationInFrames={30 * FOCUS_BENCH_DURATION_S}
      fps={30}
      width={1920}
      height={1080}
      defaultProps={{ brand }}
    />
    <Composition
      id="BrandV2Bench"
      component={BrandV2Bench as React.ComponentType<any>}
      durationInFrames={30 * 11}
      fps={30}
      width={1920}
      height={1080}
      defaultProps={{ brand }}
    />
    {[1, 2, 3].map((v) => (
      <Still key={`e2t${v}`} id={`E2Thumb${v}`} component={E2Thumb as React.ComponentType<any>} width={1280} height={720} defaultProps={{ brand, v }} />
    ))}
    {[1, 2, 3].map((v) => (
      <Still key={v} id={`E1Thumb${v}`} component={E1Thumb as React.ComponentType<any>} width={1280} height={720} defaultProps={{ brand, v }} />
    ))}
    <Composition
      id="E1Final"
      component={E1Final as React.ComponentType<any>}
      durationInFrames={Math.ceil(30 * E1_FINAL_DURATION_S)}
      fps={30}
      width={1920}
      height={1080}
      defaultProps={{ brand }}
    />
    <Composition
      id="E1RoughCut"
      component={E1RoughCut as React.ComponentType<any>}
      durationInFrames={Math.ceil(30 * E1_RC_DURATION_S)}
      fps={30}
      width={1920}
      height={1080}
      defaultProps={{ brand }}
    />
    <Composition
      id="E2Final"
      component={E2Final as React.ComponentType<any>}
      durationInFrames={Math.ceil(30 * E2_DURATION_S)}
      fps={30}
      width={1920}
      height={1080}
      defaultProps={{ brand }}
    />
    <Composition
      id="E2FinalV2"
      component={E2Final as React.ComponentType<any>}
      durationInFrames={Math.ceil(30 * E2_DURATION_S)}
      fps={30}
      width={1920}
      height={1080}
      defaultProps={{ v2: true, brand }}
    />
    <Composition
      id="E3Final"
      component={E3Final as React.ComponentType<any>}
      durationInFrames={Math.round(30 * E3_DURATION_S)}
      fps={30}
      width={1920}
      height={1080}
      defaultProps={{ brand }}
    />
    <Composition
      id="StyleTestEvidence"
      component={StyleTestEvidence as React.ComponentType<any>}
      durationInFrames={Math.round(30 * STYLE_TEST_DURATION_S)}
      fps={30}
      width={1920}
      height={1080}
      defaultProps={{ brand }}
    />
    <Composition
      id="E4Review"
      component={E4Review as React.ComponentType<any>}
      durationInFrames={Math.round(30 * E4_DURATION_S)}
      fps={30}
      width={1920}
      height={1080}
      defaultProps={{ brand, audio: "" }}
    />
    <Composition
      id="E3FinalV4"
      component={E3FinalV4 as React.ComponentType<any>}
      durationInFrames={Math.round(30 * E3V4_DURATION_S)}
      fps={30}
      width={1920}
      height={1080}
      defaultProps={{ brand }}
    />
    <Composition
      id="E3MGBench"
      component={E3MGBench as React.ComponentType<any>}
      durationInFrames={150 * 7}
      fps={30}
      width={1920}
      height={1080}
      defaultProps={{ brand }}
    />
    <Composition
      id="ObedienceStyleBible"
      component={ObedienceStyleBible as React.ComponentType<any>}
      durationInFrames={30 * 18}
      fps={30}
      width={1920}
      height={1080}
      defaultProps={{ brand }}
    />
    <Composition
      id="CoffeeStyleBible"
      component={CoffeeStyleBible as React.ComponentType<any>}
      durationInFrames={30 * 18}
      fps={30}
      width={1920}
      height={1080}
      defaultProps={{ brand }}
    />
    <Composition
      id="E1StyleBible"
      component={E1StyleBible as React.ComponentType<any>}
      durationInFrames={30 * 20}
      fps={30}
      width={1920}
      height={1080}
      defaultProps={{ brand }}
    />
    <Composition
      id="TransitionsBench"
      component={TransitionsBench as React.ComponentType<any>}
      durationInFrames={30 * 12}
      fps={30}
      width={1920}
      height={1080}
      defaultProps={{ brand }}
    />
    <Composition
      id="Thumbnail"
      component={Thumbnail as React.ComponentType<any>}
      durationInFrames={1}
      fps={30}
      width={1280}
      height={720}
      defaultProps={{ brand, variant: "puzzle", title: "بغداد لم تسقط؟", img_a: "projects/GOLDEN_001/none.jpg" }}
    />
    <Composition
      id="Episode"
      component={Episode as React.ComponentType<any>}
      durationInFrames={30 * 42}
      fps={30}
      width={1080}
      height={1920}
      defaultProps={{ meta: golden, brand }}
      calculateMetadata={({ props }: any) => {
        const meta: EpisodeMeta = props.meta;
        const fps = meta.edit?.fps ?? 30;
        const [w, h] = meta.render?.resolution ?? [1080, 1920];
        return {
          fps,
          width: w,
          height: h,
          durationInFrames: Math.round(lastSceneEnd(meta) * fps),
        };
      }}
    />
    </>
  );
};
