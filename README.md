# evidence-explainer

**Turn a voice note into a 1-minute vertical explainer that shows its receipts.**

A [Claude Code](https://claude.com/claude-code) skill (plus the scripts and Remotion engine it drives) that takes an audio recording, no camera footage needed, and builds a TikTok / Reels / Shorts explainer where every claim is backed on screen:

- **Motion graphics, not slides**: an architecture diagram that draws itself, records travelling between components, code and log lines typing in, a ledger filling, a lock stamping, a scanner sweeping, a behaviour chart drifting out of its band. Built in a fixed order (visual direction → storyboard → silent stills → sound last).
- **A calm "field notes" look** by default (paper, deep green ink, one accent; Inter, with monospace only for records and code), so it doesn't read as template- or AI-made. The original terminal look is still there as `"skin": "devmode"`.
- **Long notes become a series**: ~60 s parts, each opening on a finished chapter card and ending on the next part's card as a tease.
- **Full-screen evidence**: live screenshots of the real pages (newsroom posts, API docs, press releases, local news), with the camera zooming onto the exact line while a highlighter sweeps it, and an `https://domain` + `// evidence:` tag.
- **Logos** of every company named, stamped in with a camera click.
- **An architecture diagram for lay people**, built up step by step (You → App → Infrastructure → Card) with logos in the nodes and labelled packets moving between them. A provider's own developer diagram only appears zoomed into its plain-English boxes.
- **Plain-English cards** for every jargon word ("stablecoin = a digital dollar, 1 USDC ≈ $1").
- **A "ka-ching"** on every successful money step (account created, money received, wallet topped up, payment approved).
- **A resting frame that sells the click**: frame 0 is a finished cover (headline, a real visual, a question sticker), never a black or half-animated frame; `verify.sh` checks it.
- **A hook first, a follow CTA last**, word-by-word subtitles anchored to the bottom above the platform's UI, and a quiet music bed mixed to −14 LUFS.

![Contact sheet of the agent drift series](assets/examples/agent-drift/contact-sheet.jpg)

*Field-notes example: a 3:38 voice note on AI agent drift → 4 vertical parts. Code vs agent, a drift chart, a log typing in, the trail ledger, a lock that blocks an edit, a scanner, the refund log and the scanner's flag (the gem). Storyboard and full `video.json` in [`assets/examples/agent-drift/`](assets/examples/agent-drift/).*

![Contact sheet of the example video](assets/examples/visa-cards/contact-sheet.jpg)

*Dev-mode example: a 4-minute voice note on how Malawian apps issue Visa cards during a forex shortage (stablecoins via Stripe's Bridge), cut to 60 s with 10 web pages as evidence, Bridge's own architecture diagram, 9 logos and 4 chings.*

## How it works

```
voice note ─► transcribe + speech islands ─► SCRIPT + LAY-PERSON CHECK ─► cut voice on verified edges ─► tempo + subtitles
                                                │
                                                └► evidence: screenshots with target rects · logos · diagrams from docs
                                                                         │
                           video.json timeline (scenes, zooms, stamps, glosses, chings, diagram steps)
                                                                         │
        visual direction + STORYBOARD ─► SILENT stills with safe zones ─► sound last ─► render each part ─► verify
```

The skill's core habit: after writing the script, ask **"will this clarify or confuse a lay person who uses the product?"** and fix every "confuse" (jargon cards, simpler labels, no code styling) before building.

Everything about one video lives in a single `video.json`; the engines have no per-video code. Field notes (default): `assets/remotion/src/FieldNotes.tsx`, one Remotion composition per part, documented in [`references/07-field-notes-motion.md`](references/07-field-notes-motion.md) (motion vocabulary, timings, every scene type). Dev mode: `assets/remotion/src/Explainer.tsx`, [`references/04-video-json.md`](references/04-video-json.md), example in [`assets/examples/visa-cards/`](assets/examples/visa-cards/).

The motion process follows [Stanlee.dev's notes on motion graphics with Claude Code](https://x.com/stanlee0nX/status/2129119593289363791): install the official Remotion skills, use Remotion's packages (`@remotion/transitions`, `@remotion/paths`, `@remotion/shapes`, `@remotion/rough-notation`) rather than hand-rolled effects, lock the visual direction, storyboard scene by scene, render silent, give feedback, and add sound last.

## Install

```bash
git clone https://github.com/liwoo/evidence-explainer ~/.claude/skills/evidence-explainer
~/.claude/skills/evidence-explainer/scripts/setup_whisper.sh     # builds whisper.cpp + downloads medium.en (~1.5 GB)
npx skills add remotion-dev/skills                                # the official Remotion agent skills (once per machine)
```

Requirements: macOS or Linux, `ffmpeg`, Python 3 with `numpy` and `Pillow`, Node 20+, Google Chrome (Playwright drives the installed Chrome for screenshots), `git` + `cmake` for whisper.cpp. Remotion and Playwright are installed per video by `npm i`.

## Use

In Claude Code, attach or point at an audio file and ask for it, e.g.

> make a 1-minute TikTok from this voice note, with evidence from the websites, logos and an architecture diagram. start with a hook and end with a CTA

Claude loads the skill, transcribes, proposes the beat-by-beat script with the lay-person check, then captures evidence and renders.

Or run the pipeline by hand (all scripts run from the working dir):

```bash
SK=~/.claude/skills/evidence-explainer
zsh $SK/scripts/new_explainer.sh voice-note.m4a work/my-video && cd work/my-video
#  read sent.txt + islands_labels.txt, write cut.json (see references/02-voice-cut.md)
python3 $SK/scripts/cut.py cut.json && zsh $SK/scripts/voice.sh 1.18 "Brand names, Jargon"
python3 $SK/scripts/words.py word_fixes.json
node $SK/scripts/shoot.mjs shoot_jobs.json shots && cp shots/*.png remotion/public/shots/ && cp shots/shots.json remotion/src/shots.json
python3 $SK/scripts/logo_tools.py wiki visa "File:Visa Inc. logo (2021–present).svg" && python3 $SK/scripts/logo_tools.py sync
#  write remotion/src/video.json (see references/04-video-json.md)
#  write STORYBOARD.md + remotion/src/video.json (see references/07-field-notes-motion.md)
(cd remotion && node stills.mjs 0,300,600 Part1) && python3 $SK/scripts/sheet.py stills --zones --comp Part1   # silent pass: look, fix
python3 $SK/scripts/mix_parts.py path/to/music.mp3      # sound last (or: none); dev mode uses sfx_mix.py
(cd remotion && npx remotion render src/index.ts Part1 ../out/video-part1.mp4 --codec=h264 --crf=18)          # one per part
zsh $SK/scripts/verify.sh out/video-part1.mp4
```

A 60 s render takes ~40 s on Apple silicon.

## Repository layout

| Path | What |
|---|---|
| `SKILL.md` | The skill: workflow, house style, checkpoints, principles |
| `references/` | One file per stage: script + lay check, voice cut, evidence capture, `video.json`, sound, render + verify, and `07-field-notes-motion.md` (look, motion vocabulary, timings, scene schema) |
| `scripts/` | Scaffold, island/dip finding, whisper bisecting, cutter, voice/tempo, subtitles, screenshots with target rects, logo tools, SFX + mix, contact sheets with platform safe zones, verification, whisper setup |
| `assets/remotion/` | The engines (Remotion, 1080×1920 @ 30 fps): `FieldNotes.tsx` (default) and `Explainer.tsx` (dev mode), plus a starter `video.json` |
| `assets/examples/agent-drift/` | Field-notes example: `STORYBOARD.md`, full `video.json` for 4 parts, part titles + pinned comments, contact sheet |
| `assets/examples/visa-cards/` | A complete real example: script + lay check, cut list, screenshot jobs, `video.json`, post copy, logo credits, contact sheet |

## Licensing and responsible use

- Code in this repository: [MIT](LICENSE).
- **Remotion is not MIT.** It is free for individuals and companies with up to 3 employees; larger companies need a [Remotion company licence](https://www.remotion.dev/license).
- whisper.cpp (MIT), Playwright (Apache-2.0), Inter, IBM Plex Mono and Space Mono (SIL OFL) are fetched at setup time, not bundled. Every sound effect (camera click, ka-ching, highlighter, typing ticks, lock thunk, buzzer, whoosh, gem sting) is synthesised in code (no samples).
- **You are responsible for what you capture and publish.** Screenshots and logos of third-party sites and brands are trademarks/copyright of their owners; this tool is meant for commentary, news and education. Credit sources (the example's `post-copy.md` lists every URL shown), honour logo licences (e.g. CC BY-SA needs a credit line), keep the speaker's hedges visible, and don't present an unverified link between companies as fact.
- No music is included; bring a track you're licensed to use.
