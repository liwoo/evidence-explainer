# 4 · The timeline: `remotion/src/video.json`

The engine (`src/Explainer.tsx`) has no per-video code. Everything lives here; times are seconds on the voice timeline (read them from `voice.sh`'s printout). Full example: `assets/examples/visa-cards/video.json`.

Rich text (hook line, gloss defs, notes, step rows): `**cyan**`, `==amber==`, `++green++`, `^^yellow highlight^^`, `\n`.

## Top level
| key | |
|---|---|
| `total` | video length (voice + ~1 s CTA hold) |
| `brand` | `{handle, site}` (chip top-right, CTA) |
| `keywords` | regex prefixes painted yellow in subtitles (names, money words) |
| `subtitles` | `{bottom: 400, fontSize: 64, maxChars: 20}`: bottom-anchored; don't go below ~380 (TikTok caption block) |
| `cover` | **the resting frame** (preferred over `hook`): fully drawn at t = 0, opaque, fades out at `until` (≈ 2.4). `{until, kicker, lines: [..., "^^BLOCKCHAIN^^"], img, imgW, imgTop, tag?, nodes?: ["node: ???", ...], nodesTop?, sticker, stickerY, logos?: ["nrb","undp"], logosLabel?: "// built by"}`. `img` is a name in `logos/` (crop the visual into `logos/`, then `logo_tools.py sync`) shown on a tilted phone frame on the right. Example: `assets/examples/cover-nzika.jpg` (config in `assets/examples/cover-nzika.json`). Layout that worked: lines from y 205 (92 px, line-height 1.3), phone `imgW` 470 at `imgTop` 560, nodes from 640 on the left, sticker at 1250, logos row at 1580 |
| `hook` | `{until: 2.6, big: "NO FOREX", line: "so how … **Visa card**?"}` over the first scene (give that shot `dim: 2.45` so it's blurred under the hook). Also drawn complete at frame 0; ignored when `cover` is set |
| `scenes` | non-overlapping, contiguous `{kind, from, to, …}` |
| `stamps` | logo cards: `{logo, at, to, x, y, w, tilt?, note?}`; y ≈ 1050-1100 (above subtitles) |
| `gloss` | dictionary cards `{at, to, word, def, logo?, full?}`; `full` = whole-screen card with the logo (use for the first, biggest jargon word); else a card at y 880 over whatever is playing |
| `chings` | `{at, text: "✓ Kwacha received", x, y}`; at = the word that completes the action |
| `extraClicks` | click times for logos that appear inside the diagram/card (badge pops, panels, card logo) |

## Scene kinds
**shot** (full-screen evidence):
```json
{"kind":"shot","from":11.6,"to":13.6,"img":"stripe","domain":"stripe.com/newsroom","label":"stripe owns bridge",
 "cam":[[11.6,600,600,1.0],[12.2,600,600,1.0],[12.7,600,725,1.25]], "hl":[{"i":0,"at":12.3}]}
```
- `cam`: keyframes `[t, fx, fy, zoom]` in image px; the focus point lands at y 760 (above subtitles); eased. Hold wide ~0.5 s, then push in as he says the words.
- `hl`: `{i: target index, at, wide?: [x0,x1] image px (full-row band), block?: true (cyan box for a paragraph)}`.
- `dim`: blur+darken until that time (hook background). `white` + `fitWidth` for diagrams. `callouts` `[{at,x,y,w,h}]`, `note {at, text}` (takeaway line at y 1010).

**arch** (one diagram, every arch scene continues it; config in `arch`):
- `nodes` (4): `{icon: "phone" | "logo:timon" | "white:visa", title, subs: [[from, text]...], unknownUntil?, unknownSub?}`: a node shows "???" (dashed, pulsing) until the reveal.
- `steps`: `[[until, kicker, title]]` → "// how it works · step 1" / "SIGN UP".
- `hot`: `[[until, nodeIndex]]` glowing node = who's acting now.
- `firstAppear`: per-node appear times in the first arch scene (later scenes stagger in automatically).
- `packets`: `{a, b, s, e, label, color: cyan|yellow|amber|green, logo?}` chips travelling node a → b (right side, x 870).
- `badges`: `{node, from, to, text, logo?, after?}` ("K → [USDC] USDC" on the app node).
- `panels`: white logo strip at y 1010 `{from, to, left:{logo,at}, right:{logo,at}, title, sub}` ("mobile money = the payments gateway").

**idcard** (`idcard`): a phone/app screenshot from `logos/` with timed blur boxes + chips, e.g. a zero-knowledge proof (blur the date of birth, pop "I'm over 18 ✓"): `{kicker, title, img, w, top, blur: [{at,x,y,w,h}] (image px), chips: [{at,text,x,y,color}], note?, noteAt?, credit?}`.

Node icons also take `"glyph:?"` / `"glyph:#"` (a character on a white tile) when an actor has no logo (an unknown verifier, "the chain").

A shot with `from: 0` renders at full opacity on frame 0 (no fade-in).

**card** (`card`): the spend moment: `{kicker, title, top, fund, fundLogo, network, last4, chips:[{at,text}], pop:{at, logo}}` (a merchant logo popping in, pair it with a ching).

**steps** (`steps`): numbered plain sentences `{kicker, title, rows:[{at,text}], note, noteAt}` ("how they make money"; keep his hedge in `note`).

**cta** (`cta`): `{chain: ["you","logo:timon","white:bridge","white:visa"], big: "FOLLOW", line, button}`.

## Layout map (1080×1920)
- 0–130 TikTok top tabs: only the progress bar.
- 150–250 evidence pill + tag (shots) / heading (diagram, card, steps).
- 300–1190 content (diagram nodes at 310/540/770/1000, height 190).
- 880–1180 gloss cards, stamps, panels, chings.
- 1340–1520 subtitles (bottom edge fixed at 1520).
- 1540–1920 TikTok username/caption; x > 960 from y 880 = action rail. Keep text out of both.

After editing: `cd remotion && npx tsc -p .` (catches typos in shape only; a missing logo/shot name shows as a broken image in stills).
