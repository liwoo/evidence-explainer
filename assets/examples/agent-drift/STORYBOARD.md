# Agent drift shorts, v4: visual direction + storyboard

Rebuild of a 4-part vertical series (first cut 3 Dec 2026) following [Stanlee.dev's motion-graphics notes](https://x.com/stanlee0nX/status/2129119593289363791).
Order of work, per the thread's rule 8: (1) lock visual direction, (2) storyboard scene by scene, (3) render silent and
inspect, (4) feedback and re-render, (5) sound last.

## 1. Visual direction (locked before any motion)

- **Skin:** field notes. Paper `#F6F3EC`, ink `#173E34`, one accent `#B9D58E`, warn `#9D4B37`. Inter for explanation,
  IBM Plex Mono only for record IDs, code, log lines and source metadata. Sentence-case headings with a mono kicker.
- **Motion reference:** ByteByteGo-style architecture loops (connectors that draw, marching dashes, a travelling record, a
  short stamp or sweep). Recreate the motion style only: our own layout, labels and colours.
- **Motion vocabulary (one moving focus at a time):**
  - *Connector draws* in the direction of flow (`@remotion/paths` `evolvePath`), arrowhead lands last.
  - *Record travels* along the connector as a dot + mono label; the active connector shows marching dashes.
  - *Ledger appends*: the trail is a real list of rows typed in, one per event.
  - *Lock stamps* once (padlock, slight settle, no bounce on text).
  - *Edit bounces*: a rejected record stops at the lock, shakes once, returns red.
  - *Scanner sweeps*: a thin band passes over the ledger rows it reads.
  - *Code types in* character by character with a caret.
  - *Hand-drawn annotation* (`@remotion/rough-notation`) circles / underlines the one word that matters.
- **Timing (30 fps; production guide numbers converted from 24 fps):** entrances 10-17 frames, exits 5-10, stagger 3-5
  frames only when order matters, larger spatial moves 22-30 frames. Ease-out cubic; no spring on text. Every reveal is
  keyed to the spoken word (words.json), never to a % of the scene.
- **Cuts:** straight cuts between evidence screenshots. Between sections, a short push (`@remotion/transitions` `slide`,
  9 frames). Chapter cards wipe away (`wipe`, 12 frames). No fades from black, no flashes, no glow.
- **Frame 0** of every part is a finished poster (Part 1: cover; Parts 2-4: their chapter card).

## 2. Storyboard (voice time in seconds)

### Part 1 of 4: An AI escaped its sandbox. Yours will drift. (0 - 58.7)
| Time | Scene | What moves |
|---|---|---|
| 0-2.5 | Cover | Static poster (fence photo, "An AI just escaped its sandbox.", question band) |
| 0-7.1 | Evidence: Futurism x2 | Zoom to the line, highlighter wipe; Anthropic logo stamp ("asked it to try") |
| 7.1-19.0 | Diagram | Customer + Agent draw in, connector draws down; "refund request" travels, "refund done ✓" returns; Day 1 evals ✓. Agent's behaviour line (sparkline inside the node) flat, then wanders at "six months"; complaint travels in warn |
| 19.0-36.0 | Evidence: arXiv, OWASP, Thinking Machines | as before + glosses (Agent drift full card, Non-deterministic) |
| 36.0-43.4 | **Code vs agent** (new) | `if refund > 500: deny` types in; three runs stamp `deny deny deny`. Agent lane: same input, three answers differ (deny / approve / asks for a receipt) |
| 43.4-55.1 | **Drift chart** (new) | "You can't stop drift": behaviour line drawing across time; context bar fills and the wander grows; at "catch it quick" a flag pins the first point that leaves the band |
| 55.1-58.7 | Plan | 3 moves, numbered; gem row is dashed until Part 4 |
| end | Tease | Part 2 card |

### Part 2 of 4: Write this down before your AI agent acts (58.7 - 112.7)
| 58.8-68.0 | **Log screen** (new) | Log lines type in with timestamps; past-tense verbs get a rough underline |
| 68.0-73.2 | Evidence: OpenTelemetry x2 | span / parent ID highlights, OTel logo stamp |
| 73.2-112.7 | Diagram | Trail node draws in with its connector; "refund $2,000" travels; `intent a17` writes the first ledger row; each step travels and appends a row (eligibility, policy, amount); span ID gloss |
| end | Tease | Part 3 card |

### Part 3 of 4: Your AI agent can hide its own edits. Lock them. (112.7 - 154.55)
| 112.7-117.1 | Diagram | Padlock stamps on the trail; "write once" |
| 117.1-127.6 | Evidence: S3 Object Lock, Futurism (hid edits) | highlights |
| 127.6-134.4 | Diagram | "edit a17?" travels to the trail, hits the lock, shakes, returns red ✗; "Audit intact" ✓ |
| 134.4-139.7 | Evidence: OpenAI monitor | |
| 139.7-154.55 | Diagram | Scanner node draws in; spans a17-a19 stream into it; sweep band reads the ledger |
| end | Tease | Part 4 card |

### Part 4 of 4: The trick that catches a rogue AI agent (154.55 - 214)
| 154.9-167.0 | **Refund ledger** (new) | Rows a17/a18/a19 each show 4 check dots; k40 arrives with 2 filled + 2 dashed warn dots; rough circle on k40 |
| 167.0-179.9 | Diagram | 200 → 2,000 spans stream (dot rain) into the scanner; pattern-change gloss |
| 179.9-192.1 | **Scanner alert** (new, the gem) | Alert card stamps in: "Refund pattern changed vs 2 months ago" with before/after check counts; gem sting |
| 192.1-208.8 | Interrogate | 3 questions, each circled as spoken |
| 208.8-214 | CTA | Comment DRIFT |

## 3. Sound (last, after the silent pass is approved)
Quiet bed ~12 dB under the voice. Highlighter on evidence highlights; soft click when a connector lands; key ticks under
code typing; ching + ✓ on positive beats, buzzer + ✗ on negative ones; whoosh only on chapter cards; one distinct sting on
the gem alert.
