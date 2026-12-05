# evidence-explainer

**Turn a voice note into a 1-minute vertical explainer that shows its receipts.**

A [Claude Code](https://claude.com/claude-code) skill (plus the scripts and Remotion engine it drives) that takes an audio recording, no camera footage needed, and builds a TikTok / Reels / Shorts explainer where every claim is backed on screen:

- **Full-screen evidence**: live screenshots of the real pages (newsroom posts, API docs, press releases, local news), with the camera zooming onto the exact line while a highlighter sweeps it, and an `https://domain` + `// evidence:` tag.
- **Logos** of every company named, stamped in with a camera click.
- **An architecture diagram for lay people**, built up step by step (You → App → Infrastructure → Card) with logos in the nodes and labelled packets moving between them. A provider's own developer diagram only appears zoomed into its plain-English boxes.
- **Plain-English cards** for every jargon word ("stablecoin = a digital dollar, 1 USDC ≈ $1").
- **A "ka-ching"** on every successful money step (account created, money received, wallet topped up, payment approved).
- **A resting frame that sells the click**: frame 0 is a finished cover (headline, a real visual, a question sticker), never a black or half-animated frame; `verify.sh` checks it.
- **A hook first, a follow CTA last**, word-by-word subtitles anchored to the bottom above the platform's UI, and a quiet music bed mixed to −14 LUFS.

![Contact sheet of the example video](assets/examples/visa-cards/contact-sheet.jpg)

*The worked example: a 4-minute voice note on how Malawian apps issue Visa cards during a forex shortage (stablecoins via Stripe's Bridge), cut to 60 s with 10 web pages as evidence, Bridge's own architecture diagram, 9 logos and 4 chings.*

## How it works

```
voice note ─► transcribe + speech islands ─► SCRIPT + LAY-PERSON CHECK ─► cut voice on verified edges ─► tempo + subtitles
                                                │
                                                └► evidence: screenshots with target rects · logos · diagrams from docs
                                                                         │
                           video.json timeline (scenes, zooms, stamps, glosses, chings, diagram steps)
                                                                         │
                                    clicks + chings + quiet score ─► stills with safe zones ─► render ─► verify
```

The skill's core habit: after writing the script, ask **"will this clarify or confuse a lay person who uses the product?"** and fix every "confuse" (jargon cards, simpler labels, no code styling) before building.

Everything about one video lives in a single `video.json`; the engine (`assets/remotion/src/Explainer.tsx`) has no per-video code. See [`references/04-video-json.md`](references/04-video-json.md) and the full example in [`assets/examples/visa-cards/`](assets/examples/visa-cards/).

## Install

```bash
git clone https://github.com/liwoo/evidence-explainer ~/.claude/skills/evidence-explainer
~/.claude/skills/evidence-explainer/scripts/setup_whisper.sh     # builds whisper.cpp + downloads medium.en (~1.5 GB)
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
python3 $SK/scripts/sfx_mix.py path/to/music.mp3        # or: none
(cd remotion && node stills.mjs 45,300,600 && npx remotion render src/index.ts Explainer ../out/video.mp4 --codec=h264 --crf=18)
zsh $SK/scripts/verify.sh out/video.mp4
```

A 60 s render takes ~40 s on Apple silicon.

## Repository layout

| Path | What |
|---|---|
| `SKILL.md` | The skill: workflow, house style, checkpoints, principles |
| `references/` | One file per stage: script + lay check, voice cut, evidence capture, `video.json`, sound, render + verify |
| `scripts/` | Scaffold, island/dip finding, whisper bisecting, cutter, voice/tempo, subtitles, screenshots with target rects, logo tools, SFX + mix, contact sheets with platform safe zones, verification, whisper setup |
| `assets/remotion/` | The engine (Remotion, 1080×1920 @ 30 fps) and a starter `video.json` |
| `assets/examples/visa-cards/` | A complete real example: script + lay check, cut list, screenshot jobs, `video.json`, post copy, logo credits, contact sheet |

## Licensing and responsible use

- Code in this repository: [MIT](LICENSE).
- **Remotion is not MIT.** It is free for individuals and companies with up to 3 employees; larger companies need a [Remotion company licence](https://www.remotion.dev/license).
- whisper.cpp (MIT), Playwright (Apache-2.0), Space Mono (SIL OFL) are fetched at setup time, not bundled. The camera click and ka-ching are synthesised in code (no samples).
- **You are responsible for what you capture and publish.** Screenshots and logos of third-party sites and brands are trademarks/copyright of their owners; this tool is meant for commentary, news and education. Credit sources (the example's `post-copy.md` lists every URL shown), honour logo licences (e.g. CC BY-SA needs a credit line), keep the speaker's hedges visible, and don't present an unverified link between companies as fact.
- No music is included; bring a track you're licensed to use.
