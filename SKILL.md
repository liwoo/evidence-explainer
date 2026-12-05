---
name: evidence-explainer
description: Turn a voice note or audio clip (no camera footage needed) into a ~1-minute vertical explainer for TikTok / Reels / Shorts that PROVES what the speaker says - full-screen screenshots of real websites zoomed onto the exact line (with highlighter), company logos stamped in with a camera click, a step-by-step architecture diagram a lay person can follow (connectors that draw, records that travel, code that types in, a ledger that fills), split into a multi-part series with chapter cards when the note runs long, plain-English cards for every jargon word, a "ka-ching" on every successful money/transaction step, a click-worthy resting frame (frame 0 is a finished cover, never black), a hook first and a follow CTA last, word-by-word subtitles anchored to the bottom. Use whenever someone shares an audio recording / voice memo / podcast snippet / mp3 / m4a and asks for a TikTok, short, reel, explainer, "1 minute video", "video with evidence / receipts / sources / screenshots", "show the websites", "add logos", "make it easy for a lay person", or wants to explain how a product, fintech, payment flow, app or company works behind the scenes. Also for re-cutting or restyling an explainer made this way (zooms, sounds, logos, subtitles). Not for editing filmed talks or piece-to-camera footage (this builds the picture from evidence, not from a camera).
---

# Evidence explainer (voice note → 1-minute vertical video with receipts)

Default look: **field notes** (paper, ink, one accent; `src/FieldNotes.tsx`) with motion graphics built in a fixed order: visual direction → storyboard → silent stills → sound last (`references/07-field-notes-motion.md`; worked example `assets/examples/agent-drift/`, a 3:38 voice note → 4 vertical parts, 5 Dec 2026). The original terminal look is kept as `"skin": "devmode"`.

Built on "How Malawians get Visa cards with no forex" (11 Nov 2026): a 4:15 Android voice note → a 60.4 s TikTok with 10 web pages as evidence, Bridge's own architecture diagram, 9 logos, 4 chings. Worked example in `assets/examples/visa-cards/` (script + lay check, cut list, shoot jobs, full `video.json`, post copy, contact sheet).

```
voice note ─► transcribe + islands ─► SCRIPT + LAY CHECK (checkpoint) ─► cut voice (verified edges) ─► tempo + words
                                        │
                                        └► evidence: screenshots w/ target rects · logos · diagrams from docs
                                                                    │
                       video.json timeline (scenes, zooms, stamps, glosses, chings, diagram steps)
                                                                    │
       visual direction + STORYBOARD ─► SILENT stills w/ safe zones (inspect, fix) ─► sound last ─► render parts ─► verify
```

## Setup
```bash
SK=~/.claude/skills/evidence-explainer
zsh $SK/scripts/new_explainer.sh "<audio file>" .context/<slug>     # ~1-3 min; prints disk free
cd .context/<slug>                                                  # every script runs from here (W)
```
Needs ffmpeg, Python 3 + numpy + Pillow, Node 20+, Chrome (Playwright drives the installed Chrome), whisper.cpp + `ggml-medium.en.bin` in `~/.cache/whisper.cpp` (`scripts/setup_whisper.sh` builds it; override with `WHISPER_DIR`). The scaffold runs `npm i` in `remotion/`, or clones an existing `node_modules` when `EXPLAINER_NODE_MODULES` points at one (APFS copy-on-write, ~0 bytes). Look = **field notes** by default (`src/FieldNotes.tsx`: paper #F6F3EC, ink #173E34, accent #B9D58E, warn #9D4B37, Inter + IBM Plex Mono for records only). `"skin": "devmode"` in `video.json` switches to the legacy terminal look (`src/Explainer.tsx` + `src/brand.ts`); it reads as template/AI-made, so use it only to re-cut old videos. Handle/site come from `video.json`. Once per machine, install the official Remotion skills: `npx skills add remotion-dev/skills`.

## The stages (read the reference when you get there)

| # | Stage | Read | Tools |
|---|---|---|---|
| 1 | Script the beats from `sent.txt`, then run the **lay-person check** | `references/01-script-and-lay-check.md` | — |
| 2 | Cut the voice to ≤ 60 s on verified edges, tempo, subtitles | `references/02-voice-cut.md` | `islands_labels.txt`, `dips.py`, `tx.sh`, `cut.py`, `voice.sh`, `words.py` |
| 3 | Evidence: screenshots + target rects, logos, docs diagrams | `references/03-evidence.md` | `shoot.mjs`, `logo_tools.py`, `logo.mjs`, `register_image.py` |
| 4a | **Visual direction + storyboard** (scene by scene, what moves on which word), parts + chapter cards if > ~60 s | `references/07-field-notes-motion.md` | `STORYBOARD.md` in W |
| 4 | Timeline in `remotion/src/video.json` | `references/07-field-notes-motion.md` (field notes), `references/04-video-json.md` (shared fields, devmode) | engine `src/FieldNotes.tsx` (`src/Explainer.tsx` for devmode) |
| 6a | **Silent stills**, inspect, fix (before any sound) | `references/07-field-notes-motion.md` | `remotion/stills.mjs <frames> PartN`, `sheet.py stills --comp PartN` |
| 5 | Sound **last**: highlighter, clicks, typing ticks, lock thunk, chings/buzzers, gem sting, quiet score, mix per part | `references/05-sound.md` | `mix_parts.py` (field notes), `sfx_mix.py` (devmode), `sfxlib.py`, `score.py` |
| 6 | Preview with TikTok safe zones, render, verify | `references/06-render-verify.md` | `remotion/stills.mjs`, `sheet.py`, `verify.sh` |

Quick path once the script is agreed:
```bash
python3 $SK/scripts/cut.py cut.json && zsh $SK/scripts/voice.sh 1.18 "Names, Brands, Jargon"
python3 $SK/scripts/words.py word_fixes.json
node $SK/scripts/shoot.mjs shoot_jobs.json shots && cp shots/*.png remotion/public/shots/ && cp shots/shots.json remotion/src/shots.json
python3 $SK/scripts/logo_tools.py sync                      # after fetching logos
# write remotion/src/video.json, then:
(cd remotion && npx tsc -p . && node stills.mjs 0,45,300,... Part1) && python3 $SK/scripts/sheet.py stills --zones --comp Part1   # SILENT pass first; frame 0 = the resting frame, always
python3 $SK/scripts/mix_parts.py path/to/music.mp3        # sound last (or `none`); devmode: sfx_mix.py
(cd remotion && npx remotion render src/index.ts Part1 ../out/<slug>-part1.mp4 --codec=h264 --crf=18 --audio-codec=aac --audio-bitrate=192k)   # one per part; a single-part video also answers to "Explainer"
zsh $SK/scripts/verify.sh out/<slug>.mp4
```
A full render of 60 s takes ~40 s; stills ~1 s each after the bundle.

## House style (from the creator's reviews — keep it unless told otherwise)
- **Motion graphics are the crux.** Architecture that draws itself, records travelling between components, code typing in, a ledger filling, a lock stamping, a scanner sweeping. Replace text lists with something that moves; one moving focus at a time; every reveal keyed to the spoken word. Vocabulary, timings and `video.json` fields: `references/07-field-notes-motion.md`.
- **Don't one-shot it**: lock the visual direction, write `STORYBOARD.md`, render silent stills and inspect them, fix, then add sound.
- **Long notes become a series**: ~60 s parts, each its own composition; parts 2+ open on their chapter card (finished at frame 0), parts 1..N-1 end on the next card as a tease.
- The bullets below that name terminal details (`// evidence:` tag, tilted logo with white flash, dot-matrix hook word) apply to `skin: devmode` only. In field notes: a white source card (domain + one-line label) top-left, logos on a plain white card with no flash or shutter, straight cuts between evidence.
- **Full-screen B-roll.** Screenshots fill the 1080×1920 frame (no browser card); the camera starts wide, then **zooms onto the line that proves the point** while a highlighter sweeps it. A slim `https://domain` pill + yellow `// evidence: …` tag sits top-left.
- **Logos land with a camera click** (white card, slight tilt, scale-down pop, white flash). Show more of them: every company named gets its logo once.
- **"Ka-ching" on every successful transaction** (account created, money received, wallet topped up, payment approved) with a green ✓ chip and ring.
- **Architecture for lay people.** One diagram (You → App → Infrastructure → Card), with logos in the nodes, built up step by step ("STEP 1 · SIGN UP"…), with labelled packets travelling between nodes. A provider's own developer diagram is shown only **zoomed into its plain-English boxes**, never whole.
- **Ask yourself after writing the script: will this clarify or confuse a lay person who uses the product?** Fix every "confuse" before building (gloss cards, simpler labels, no code styling). Put the check in the script file and in the summary.
- **Subtitles anchored to the bottom**: the box's bottom edge is fixed 400 px above the frame bottom (just over TikTok's username/caption block), 2-line pages grow upward, padded off the right action rail.
- **The resting frame is a poster, never a black screen.** Frame 0 is what the feed, the profile grid and a paused player show, so it must be a finished, click-worthy cover at t = 0: nothing fades, scales or dot-reveals in on frame 0. Use `cover` in video.json (headline with one `^^highlighted^^` word, a real visual from the story such as the app screen or the product, a yellow question sticker that opens a loop, a "built by" logo row), held ~2.4 s, then dissolve into the first evidence. Design it in the script stage, check it in stills (frame 0) and in the render (`verify.sh` writes `out/frame0.png` and warns if it looks blank). Asked for explicitly after a video opened on black.
- **Hook first** (the cover, or at least a big dot-matrix word + the viewer's question over the first evidence, blurred; both are fully drawn at frame 0), **follow CTA last** (logo chain recap, FOLLOW, handle, button, site).
- Music is a quiet bed (score.py BASE −26 LUFS): a loud dramatic score tested as "way too high and annoying".

## Checkpoints (stop and ask, with a recommendation)
1. **Script + lay check** before cutting anything: the beat table (what he says → what's on screen) and the confuse/clarify table.
2. **Claims you can't verify** (e.g. "app X uses provider Y"): keep them in his words, word the on-screen labels as "e.g." / "one example", and flag them.
3. **Before building**: the visual direction + `STORYBOARD.md` (what moves on which word, where the parts split).
4. **Before sound**: silent stills of every new element with `--zones`, **frame 0 first** (the resting frame / cover).
5. **Before publishing**: logo licences (CC BY/BY-SA need a credit line), hedged claims ("most likely" stays visible), names Whisper misheard (captions use the right spelling even if he said it oddly). Upload only when asked.

## Working principles
- **Evidence over assertion**: every factual beat gets a page that says it, captured live, zoomed to the line. Prefer primary sources (company newsroom, official docs, the regulator/central bank, the app's store page) over blogs. Note what a page does NOT say (Bridge's country table = who can be onboarded, not card availability) and label accordingly.
- **Cut on verified edges only**: energy islands + bisected dips (`tx.sh`), never Whisper word times (they drift up to seconds on phone audio). Re-transcribe the final cut and the render.
- **Glosses are short and concrete**: "stablecoin = a digital dollar, 1 USDC ≈ $1", "KYC = the ID + selfie check you did when signing up", "API = a plug that lets apps use X".
- **Zoom limits**: a 1200 px mobile screenshot fills the frame at zoom 1.0 (it is already cropped ~36 px a side); paragraphs tolerate ≤ 1.3, short targets (a code line, a table row) 1.8–2.0. Check that the highlighted words and any key column (e.g. currency) stay inside the frame.
- **Verify, then report**: durations (video vs audio), −14 LUFS / peak ≤ −1, full transcript of the render, chings ≥ +5 dB over the voice, a contact sheet you looked at. Say what you chose by tag without listening (music).

## Final summary format
Deliverable path + length; **the resting frame (`out/frame0.png`) embedded**; a contact sheet image; what's on screen, beat by beat (short); the lay-person check verdict; "check before posting" (unverified claims, licences, hedges, misheard names); housekeeping (working dir, disk, re-render cost, which file to edit).
