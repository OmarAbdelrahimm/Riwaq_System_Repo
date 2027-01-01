import React from "react";
import {Composition} from "remotion";
import {Pilot} from "./Pilot";

// One composition: the first 30 s of the EP1 pilot, 1920x1080, 30 fps.
// Audio is off by default. Pass --props='{"hasAudio":true}' once public/audio/vo_0_30_v2.wav exists.
export const RemotionRoot: React.FC = () => (
  <Composition
    id="RiwaqPilot30"
    component={Pilot}
    durationInFrames={900}
    fps={30}
    width={1920}
    height={1080}
    defaultProps={{hasAudio: false}}
  />
);
