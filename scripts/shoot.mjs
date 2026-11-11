// node shoot.mjs jobs.json outdir  -> outdir/<id>.png + outdir/shots.json (target rects in image px)
import {createRequire} from 'module';
const require = createRequire(process.cwd() + '/remotion/package.json');
const {chromium} = require('playwright-core');
import fs from 'fs';
const [,, jobsPath, out] = process.argv;
const jobs = JSON.parse(fs.readFileSync(jobsPath, 'utf8'));
const only = process.argv[4];
fs.mkdirSync(out, {recursive: true});
const metaPath = `${out}/shots.json`;
const meta = fs.existsSync(metaPath) ? JSON.parse(fs.readFileSync(metaPath, 'utf8')) : {};
const browser = await chromium.launch({channel: 'chrome', headless: true});
for (const j of jobs) {
  if (only && j.id !== only) continue;
  const W = j.w || 600, H = j.h || 1000, DPR = 2;
  const ctx = await browser.newContext({viewport: {width: W, height: H}, deviceScaleFactor: DPR,
    userAgent: j.mobile === false ? undefined : 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1',
    isMobile: j.mobile !== false, hasTouch: j.mobile !== false});
  const page = await ctx.newPage();
  try {
    await page.goto(j.url, {waitUntil: 'domcontentloaded', timeout: 45000});
    await page.waitForTimeout(j.wait || 3500);
    // dismiss common cookie banners
    for (let pass = 0; pass < 2; pass++) {
      for (const fr of page.frames()) {
        const b = fr.getByRole('button', {name: /^(reject all|agree & proceed|accept all|accept all cookies|consent|i agree|got it)$/i});
        const n = await b.count().catch(() => 0);
        for (let i = 0; i < n; i++) { if (await b.nth(i).isVisible().catch(() => false)) { await b.nth(i).click({timeout: 1500}).catch(() => {}); break; } }
      }
      await page.waitForTimeout(900);
    }
    if (j.openDetails) await page.evaluate(() => { document.querySelectorAll('details').forEach(d => d.open = true); document.querySelectorAll('[aria-expanded="false"]').forEach(e => { if (e.innerText && e.innerText.length < 60) e.click(); }); });
    if (j.click) { await page.getByText(j.click, {exact: false}).first().click({timeout: 3000}).catch(e => console.log('  click fail', e.message.split('\n')[0])); await page.waitForTimeout(800); }
    if (j.css) await page.addStyleTag({content: j.css});
    if (j.js) await page.evaluate(j.js);
    await page.waitForTimeout(600);
    const rects = [];
    let first = true;
    for (const t of (j.targets || [])) {
      // find smallest element containing text
      const rect = await page.evaluate(({t, scroll, frac}) => {
        const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        let n; const norm = s => s.replace(/\s+/g, ' ');
        while ((n = walker.nextNode())) {
          const s = norm(n.textContent); const i = s.indexOf(t);
          if (i < 0) continue;
          // map normalized index back: approximate by searching raw text
          const raw = n.textContent; const ri = raw.replace(/\s+/g, ' ') === raw ? i : raw.indexOf(t.split(' ')[0]);
          const r = document.createRange();
          try { r.setStart(n, Math.max(0, ri)); r.setEnd(n, Math.min(raw.length, ri + t.length)); } catch (e) { continue; }
          if (scroll) { const b = r.getBoundingClientRect(); window.scrollBy(0, b.top - innerHeight * frac); }
          const rs = [...r.getClientRects()].filter(x => x.width > 2).map(x => ({x: x.left, y: x.top, w: x.width, h: x.height}));
          if (rs.length) return rs;
        }
        // fallback: element text (spans across nodes)
        const els = [...document.querySelectorAll('body *')].filter(e => norm(e.innerText || '').includes(t));
        els.sort((a, b) => (a.innerText.length - b.innerText.length));
        const e = els[0]; if (!e) return null;
        if (scroll) { const b = e.getBoundingClientRect(); window.scrollBy(0, b.top - innerHeight * frac); }
        const b = e.getBoundingClientRect(); return [{x: b.left, y: b.top, w: b.width, h: b.height}];
      }, {t, scroll: first && !j.noScroll, frac: j.frac ?? 0.35});
      if (first) { await page.waitForTimeout(800); }
      // re-measure after scroll
      const rect2 = first ? await page.evaluate(({t}) => {
        const norm = s => s.replace(/\s+/g, ' ');
        const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n;
        while ((n = walker.nextNode())) { const raw = n.textContent; const i = raw.indexOf(t); if (i < 0) continue;
          const r = document.createRange(); r.setStart(n, i); r.setEnd(n, i + t.length);
          const rs = [...r.getClientRects()].filter(x => x.width > 2).map(x => ({x: x.left, y: x.top, w: x.width, h: x.height})); if (rs.length) return rs; }
        const els = [...document.querySelectorAll('body *')].filter(e => norm(e.innerText || '').includes(t));
        els.sort((a, b) => (a.innerText.length - b.innerText.length)); const e = els[0]; if (!e) return null;
        const b = e.getBoundingClientRect(); return [{x: b.left, y: b.top, w: b.width, h: b.height}];
      }, {t}) : rect;
      first = false;
      rects.push({text: t, rects: (rect2 || []).map(r => ({x: r.x * DPR, y: r.y * DPR, w: r.w * DPR, h: r.h * DPR}))});
      if (!rect2) console.log(`  ! target not found: ${j.id}: ${t}`);
    }
    if (j.scrollY) await page.evaluate(y => window.scrollTo(0, y), j.scrollY);
    if (j.js) await page.evaluate(j.js);
    await page.screenshot({path: `${out}/${j.id}.png`});
    meta[j.id] = {url: j.url, w: W * DPR, h: H * DPR, targets: rects, title: await page.title()};
    console.log('ok', j.id, await page.title());
  } catch (e) { console.log('FAIL', j.id, e.message.split('\n')[0]); }
  await ctx.close();
}
fs.writeFileSync(metaPath, JSON.stringify(meta, null, 1));
await browser.close();
