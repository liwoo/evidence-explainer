# 07 · Field-notes skin + motion graphics (default engine)

`remotion/src/FieldNotes.tsx` is the default engine (`"skin": "fieldnotes"` or no `skin` in `video.json`). The older
terminal look (`src/Explainer.tsx`, `"skin": "devmode"`) stays for re-cutting old videos; it reads as template /
AI-made, so don't start new videos in it. Worked example: `assets/examples/agent-drift/` (4 vertical parts, 5 Dec 2026).

## Order of work (don't one-shot it)

From the Stanlee.dev Claude Code motion-graphics thread (5 Dec 2026), on top of stages 1-3:

1. **Install the official Remotion skills once:** `npx skills add remotion-dev/skills` (load `remotion-best-practices`
   before writing markup). Use packages instead of hand-rolling effects: `@remotion/transitions` (cuts between sections),
   `@remotion/paths` (`evolvePath`: lines that draw), `@remotion/shapes`, `@remotion/rough-notation` (hand-drawn
   underline / circle / box on the one word that matters). Add more with `npx remotion add <pkg>` (keeps versions aligned).
2. **Lock the visual direction** before any motion: colours, type, transitions, motion vocabulary (below), and a motion
   reference (e.g. ByteByteGo diagrams, an earlier video of ours). Recreate the motion *style*, never the artwork.
3. **Storyboard scene by scene** in `STORYBOARD.md`: time range · scene kind · what moves and on which spoken word.
   Replace every text list you can with something that moves (a diagram state, code typing, a chart, a table filling).
4. **Render silent stills and inspect** (`node stills.mjs 0,… PartN`, then `sheet.py`): collisions, cut-off rows,
   headings that don't match the beat, things that happen while another scene is on screen (they're never seen).
5. **Fix, re-check, then sound last** (`scripts/mix_parts.py`), then render and verify.

## Visual direction (locked)

- Paper `#F6F3EC`, ink `#173E34`, one accent `#B9D58E`, warn `#9D4B37`. Inter for explanation; IBM Plex Mono **only**
  for record IDs, code, log lines and source metadata. Sentence-case headings with a small mono kicker ("Move 1 of 3").
- No glow, pulse, flash, dot grid or dot-matrix type. No fade from black. Frame 0 is a finished poster (cover, or the
  part's chapter card).
- Straight cuts into evidence screenshots. A 9-frame push (`slide`) between different graphic sections. The opening
  chapter card wipes away (`wipe`, 12 frames). Parts 1..N-1 end on the next part's card as a tease.

## Motion vocabulary (one moving focus at a time)

| Move | Where | How |
|---|---|---|
| Connector draws | diagram | `evolvePath` over 0.5 s in the direction of flow, arrowhead lands last; marching dashes while a record travels on it |
| Record travels | diagram `packets` | a mono pill moving between node centres (`a` → `b`, `s` → `e`) |
| Ledger appends | diagram `ledger` | rows typed into the ledger node, one per event |
| Lock stamps | diagram `lockAt` | padlock lands from 1.3× (no bounce), rows get a hatch |
| Edit bounces | diagram `bounce` | record stops at the locked node, shakes once, returns red ("✗ blocked") |
| Scanner sweeps | diagram `sweeps` | an accent band passes over the ledger rows |
| Stream | diagram `rain` | many small records flow from the ledger node to the next node |
| Behaviour line | diagram `spark`, `chart` scene | a line inside an "intended" band that wanders out; the first exit turns warn; a pin marks "caught here" |
| Code types in | `code` scene | 34 chars/s with a caret; optional `lanes` stamp run results (same input, ok vs warn answers) |
| Log types in | `code` scene with `verb` lines | timestamp · service · text + verb; verb gets a rough underline |
| Table fills | `ledger` scene | rows with check dots; missing checks are dashed warn circles, rough circle on the odd row |
| Alert stamps | `alert` scene (the gem) | flag card scales in 1.08 → 1, quote, before/after rows with dots, a closing line |

Timing at 30 fps (production guide, converted from 24 fps): entrances 10-17 frames, exits 5-10, a 3-5 frame stagger
only when order matters (heading words), larger spatial moves 22-30 frames. Ease-out `Easing.bezier(0.16, 1, 0.3, 1)`;
no spring on text. Every time in `video.json` is a **voice second** taken from `words.json`, never a % of a scene.

## video.json (field-notes additions)

Shared with stage 4: `total`, `brand`, `keywords`, `subtitles`, `scenes`, `stamps`, `gloss`, `chings`, `buzzes`, `cta`,
`cover` (`until, kicker, lines[], img (logos/<img>.png), caption, question`).

```jsonc
"skin": "fieldnotes",
"parts": [{"n": 1, "a": 0, "b": 58.74, "title": "…"}, …],   // omit for one video (composition "Explainer" = Part1)
"cardSec": 1.5, "teaseSec": 1.2,
"chapters": [{"part": 2, "kicker": "Part 2 of 4", "title": "Move 1: …"}], "segments": ["What drift is", …],
"scenes": [{"kind": "shot|arch|code|chart|ledger|alert|steps|cta", "from": s, "to": s, "cfg": "<key>"}],
"arch": {
  "nodes": [{"icon": "phone|glyph:AI|logo:<name>", "title": "…", "subs": [[t, "sub line"]], "unknownUntil": t, "unknownSub": "the gem, at the end", "h": 130}],
  "firstAppear": [t per node], "steps": [[until, "kicker", "Heading"]], "hot": [[until, nodeIndex]],
  "packets": [{"a": 0, "b": 1, "s": t, "e": t, "label": "refund request", "color": "cyan|yellow|amber|green"}],
  "badges": [{"node": 2, "from": t, "to": t, "text": "write once", "tone": "warn"}],
  "ledgerNode": 2, "ledger": [{"at": t, "id": "a17", "text": "intent · refund $2,000"}],
  "lockAt": t, "bounce": {"s": t, "hit": t, "e": t, "label": "edit a17?", "a": 1, "b": 2},
  "sweeps": [[t0, t1]], "rain": [t0, t1],
  "spark": {"flatFrom": t, "flatTo": t, "driftFrom": t, "driftTo": t, "until": t, "label": "How your agent behaves", "xLabels": ["Day 1", "6 months later"], "band": "what you built it to do"}
},
"code": {
  "rule": {"kicker": "…", "title": "…", "file": "refund.py", "lines": [{"at": t, "text": "def refund(amount):"}],
           "lanes": [{"label": "Your code", "mono": "refund(2000)", "runs": [[t, "deny", "ok|warn"]], "mark": t, "markText": "same answer, every time"}]},
  "logs": {"kicker": "…", "title": "…", "file": "app.log", "note": "…", "noteAt": t, "tenseAt": t,
           "lines": [{"at": t, "ts": "14:02:11", "svc": "payments", "text": "credit card", "verb": "charged"}]}
},
"chart": {"kicker": "…", "title": "…", "drawFrom": t, "drawTo": t, "contextAt": t, "contextTo": t, "catchAt": t, "catchLabel": "caught here, early", "xLabels": ["Day 1", "6 months"], "band": "what you intended"},
"ledger": {"kicker": "…", "title": "…", "headers": ["span", "refund", "checks it ran"], "of": 4, "cols": ["eligibility", …],
           "rows": [{"at": t, "id": "a17", "amt": "$1,000", "checks": 4}], "gapBefore": 3, "gapAt": t, "gapText": "two months later", "circleAt": t, "note": "…", "noteAt": t},
"alert": {"kicker": "Move 3 of 3 · the gem", "title": "…", "at": t, "head": "scanner · flag", "body": "…", "quoteAt": t, "quote": "…==marked==…",
          "cmp": [{"at": t, "label": "2 months ago", "val": "4 checks per refund", "n": 4}], "defAt": t, "def": "That's your ^^governance defense^^."},
"stepsSets": {"plan": {"kicker": "…", "title": "3 moves", "gemLast": true, "rows": [{"at": t, "text": "Open an **intent**"}]},
              "interrogate": {…, "marks": true}}
```

Rich text everywhere: `**ink bold**`, `==warn==`, `++accent ink++`, `^^marker highlight^^`.

## Layout rules learned on the first build

- Diagram nodes stack from y 300 with 56 px gaps; records travel at x 812. The ledger node is 318 px tall (4 rows).
- Gloss cards sit at y 1196 (below a 4-node diagram, above the subtitles). Chips sit at y 1262: don't schedule a chip
  and a gloss at the same time.
- Anything timed inside an evidence shot's range is never seen. Put diagram beats (e.g. the edit bounce) inside an `arch`
  scene's range, and keep the step heading on the move being explained until the beat finishes.
- Scenes clipped to under 0.5 s at a part boundary are dropped (a transition can't be longer than its scene).

## Render

```bash
(cd remotion && npx tsc -p . && node stills.mjs 0,300,900 Part1)            # silent stills, frame 0 first
python3 $SK/scripts/sheet.py stills --zones --comp Part1                    # -> preview/sheet-Part1.jpg; look at it
python3 $SK/scripts/mix_parts.py path/to/music.mp3                          # sound last
for n in 1 2 3 4; do (cd remotion && npx remotion render src/index.ts Part$n ../out/<slug>-part$n.mp4 --crf=18); done
zsh $SK/scripts/verify.sh out/<slug>-part1.mp4
```
