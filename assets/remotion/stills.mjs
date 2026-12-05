import {bundle} from '@remotion/bundler';
import {renderStill, selectComposition} from '@remotion/renderer';
import path from 'path';
// node stills.mjs 0,45,300 [CompositionId]   -> ../preview/<id>-f0000.png ... (half size). Frame 0 first, always.
const frames = process.argv[2].split(',').map(Number);
const id = process.argv[3] ?? 'Explainer';
const serveUrl = await bundle({entryPoint: path.resolve('src/index.ts')});
const composition = await selectComposition({serveUrl, id, inputProps: {withAudio: false}});
for (const f of frames) {
  await renderStill({composition, serveUrl, output: `../preview/${id === 'Explainer' ? '' : id + '-'}f${String(f).padStart(4, '0')}.png`, frame: f, scale: 0.5, inputProps: {...composition.props, withAudio: false}});
  process.stdout.write(f + ' ');
}
