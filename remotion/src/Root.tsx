import React from "react";
import { Composition } from "remotion";
import { PhilaeShort, PHILAE_FRAMES } from "./videos/philae/Bridge";

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="PhilaeShort" component={PhilaeShort} durationInFrames={PHILAE_FRAMES} fps={30} width={1080} height={1920} />
  </>
);
