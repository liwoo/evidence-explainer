// Grab a logo element off a live site as a transparent PNG (run from the working dir).
//   node logo.mjs URL 'css selector'            -> lists matching elements (index, tag, box, alt/class/src)
//   node logo.mjs URL 'css selector' out.png [i] -> screenshots element i (default 0) at 4x, transparent background
// If the header sits on a gradient, the background bakes in: strip it with `logo_tools.py knockout`.
import {createRequire} from 'module';
const require = createRequire(process.cwd() + '/remotion/package.json');
const {chromium} = require('playwright-core');
const [, , url, sel, out, idx = '0'] = process.argv;
const b = await chromium.launch({channel: 'chrome'});
const p = await (await b.newContext({viewport: {width: 1400, height: 900}, deviceScaleFactor: 4})).newPage();
await p.goto(url, {waitUntil: 'domcontentloaded', timeout: 45000});
await p.waitForTimeout(3500);
const list = await p.evaluate((sel) => [...document.querySelectorAll(sel)].slice(0, 12).map((e, i) => {
  const r = e.getBoundingClientRect();
  return `${i}: ${e.tagName} ${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)} ${(e.getAttribute('alt') || e.getAttribute('class') || e.getAttribute('src') || '').slice(0, 80)}`;
}), sel);
console.log(list.join('\n'));
if (out) {
  await p.locator(sel).nth(Number(idx)).screenshot({path: out, omitBackground: true});
  console.log('saved', out);
}
await b.close();
