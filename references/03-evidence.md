# 3 · Evidence capture

## Research first
WebSearch the claims (standard mode, several in parallel): the acquisition (newsroom), the provider's docs index (`/llms.txt` on Mintlify/readme docs is a fast map: grep it for kyc|card|countries), the press release, the local news, the payment aggregator's country coverage. `curl …/page.md | grep` finds exact sentences and `![](…)` diagram images before you screenshot anything.

## Screenshots with target rects
`shoot_jobs.json` (example in `assets/examples/visa-cards/shoot_jobs.json`):
```json
{"id":"stripe","url":"https://stripe.com/newsroom/news/…","targets":["completed its acquisition of Bridge"],"frac":0.35}
```
- Default viewport 600×1000 CSS px at DPR 2, iPhone UA → 1200×2000 PNG that fills a 1080×1920 frame. `"mobile": false, "w": 800` for pages that refuse mobile (apps.apple.com aborts on the iPhone UA).
- `targets`: exact text; the first is scrolled to `frac` of the viewport; rects are saved in image px (`shots/shots.json`) for highlights. Text split across elements falls back to the smallest element containing it (a whole paragraph: use `"block": true` on the highlight).
- Cookie banners: buttons matching reject all / agree & proceed / accept all / consent are clicked in every frame (twice); `"js"` runs extra code (e.g. hide fixed bottom widgets: "Ask a question…" bars); `"css"` injects styles.
- Collapsed content: `"click": "Malawi"` (accordion title) or `"openDetails": true`.
- `node $SK/scripts/shoot.mjs shoot_jobs.json shots [id]` (re-shoot one id). Then contact-sheet the PNGs with the rects drawn and LOOK: banners, ads, wrong scroll, missing target.
- Sites that block curl/WebFetch (undp.org returns 403 / Akamai) usually load fine in shoot.mjs (real Chrome): use it to read the exact sentences too.
- Ads and house ads ("ADVERTISE HERE") that survive the `css` hiding: paint them out of the PNG with PIL (fill with the page background); never alter the article text.
- Thin wide wordmarks (e.g. a 1800×104 logo) are illegible as stamps: skip the stamp or use the symbol.
- Copy: `cp shots/*.png remotion/public/shots/ && cp shots/shots.json remotion/src/shots.json`.

## Diagrams from docs
Docs images are often the best "architecture" evidence (Bridge's swimlane: Bridge / Developer / End user lanes). Download the original PNG (`files.readme.io/…`, `mintcdn.com/…`) and `python3 $SK/scripts/register_image.py diagram1 shots/diagram1.png`. In video.json show it with `fitWidth` (≈ 700 image px across the frame), pan between two plain-English boxes with `cam`, draw `callouts` (image px boxes) and a `note` takeaway.

## Logos
- Wikimedia Commons first (licences recorded): `python3 $SK/scripts/logo_tools.py search "Visa logo"` → `logo_tools.py wiki visa "File:Visa Inc. logo (2021–present).svg"`. Wordmarks are usually public domain; the USDC logo is CC BY-SA 4.0 (credit it). Commons 429s on bursts: the tool sleeps.
- Not on Commons: grab from the company site: `node $SK/scripts/logo.mjs https://site 'a[class*=logo] svg'` (lists candidates) then with `out.png idx`. A header over a gradient bakes the gradient in → `logo_tools.py knockout NAME` (dark logo → transparent).
- App icons: crop from the App Store screenshot (`logo_tools.py crop shots/timon.png timon 572 72 826 326`). Symbol-only marks for diagram nodes: `logo_tools.py mark bridge bridgemark`.
- `logo_tools.py sheet` and look; then `logo_tools.py sync` (→ public/logos + src/logos.json sizes).
- Logos are used editorially to identify the companies named; say so in the post copy, list credits.
