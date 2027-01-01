import React from "react";
import {Composition} from "remotion";
import {Pilot} from "./Pilot";

// One composition: the full EP1 episode, 330 s (9900 frames), 1920x1080, 30 fps.
// Audio is not rendered here. The narration and music are mixed outside and muxed into the final MP4.
export const RemotionRoot: React.FC = () => (
  <Composition
    id="RiwaqEP1"
    component={Pilot}
    durationInFrames={9900}
    fps={30}
    width={1920}
    height={1080}
    defaultProps={{hasAudio: false}}
  />
);
