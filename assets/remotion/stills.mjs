import {bundle} from '@remotion/bundler';
import {renderStill, selectComposition} from '@remotion/renderer';
import path from 'path';
const frames = process.argv[2].split(',').map(Number);
const serveUrl = await bundle({entryPoint: path.resolve('src/index.ts')});
const composition = await selectComposition({serveUrl, id: 'Explainer'});
for (const f of frames) {
  await renderStill({composition, serveUrl, output: `../preview/f${String(f).padStart(4, '0')}.png`, frame: f, scale: 0.5});
  process.stdout.write(f + ' ');
}
