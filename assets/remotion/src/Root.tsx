import React from 'react';
import {Composition} from 'remotion';
import {Explainer, FPS, TOTAL_SEC} from './Explainer';
export const Root: React.FC = () => (
  <Composition id="Explainer" component={Explainer} width={1080} height={1920} fps={FPS} durationInFrames={Math.round(TOTAL_SEC * FPS)} />
);
