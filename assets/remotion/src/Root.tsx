import React from 'react';
import {Composition} from 'remotion';
import VIDEO from './video.json';
import {Explainer, FPS, TOTAL_SEC} from './Explainer';
import {Part, PART_DURATIONS, FPS as FN_FPS} from './FieldNotes';

// Skin: "fieldnotes" (default; src/FieldNotes.tsx, one composition per part) or "devmode" (src/Explainer.tsx, legacy look).
const SKIN = (VIDEO as {skin?: string}).skin ?? 'fieldnotes';
export const Root: React.FC = () =>
  SKIN === 'devmode' ? (
    <Composition id="Explainer" component={Explainer} width={1080} height={1920} fps={FPS} durationInFrames={Math.round(TOTAL_SEC * FPS)} />
  ) : (
    <>
      {PART_DURATIONS.map((d, i) => (
        <Composition key={i} id={`Part${i + 1}`} component={Part} width={1080} height={1920} fps={FN_FPS} durationInFrames={d} defaultProps={{n: i + 1, withAudio: true}} />
      ))}
      {/* single-part videos also answer to "Explainer" so the usual commands keep working */}
      {PART_DURATIONS.length === 1 && <Composition id="Explainer" component={Part} width={1080} height={1920} fps={FN_FPS} durationInFrames={PART_DURATIONS[0]} defaultProps={{n: 1, withAudio: true}} />}
    </>
  );
