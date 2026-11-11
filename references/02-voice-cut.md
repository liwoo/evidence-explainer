# 2 · Voice cut, tempo, subtitles

## Probe
Android/WhatsApp "mp3"s are often MP4 containers with extra data streams (`Unsupported codec with id 0`): always `-map 0:a:0`. new_explainer.sh does this and writes `audio16k.wav` (whisper) + `raw48.wav` (cut source).

## Find the edges
- `islands.json` = speech energy islands (threshold floor+14 dB, 80 ms gap merge). `islands_labels.txt` = each island transcribed alone: the reliable map of what's where.
- Inside a long island, a phrase boundary is an energy dip: `python3 $SK/scripts/dips.py A B` lists dips with dB.
- Bisect with whisper: `zsh $SK/scripts/tx.sh A CUT` and `tx.sh CUT B`. A cut is right when the first ends on the last wanted word and the second starts on the next ("Stripe." vs "Stripe. Stripe is a…"). Try 2-4 candidates in one call loop. Whisper word times in `words_raw.json` were off by up to 1.5 s here: don't use them as cut points.
- Drop leading "And"/"So" when it starts mid-island only if the bisect is clean.

## Cut
`cut.json` (example: `assets/examples/visa-cards/cut.json`): segments of raw spans; `maxGap` 0.12 shrinks every internal pause; `join` 0.2 between segments. `python3 $SK/scripts/cut.py cut.json` prints segment lengths on the cut timeline. Target ≈ 70 s before tempo for a 60 s video.

## Tempo + level + words
`zsh $SK/scripts/voice.sh 1.18 "Names, Brands, Jargon"`: atempo, highpass 80, 3:1 compression, loudnorm −15 → `voice.wav`; then word-level whisper on the CUT (prompt biases names) → `voicewords.json`, printed with times. These times are what the timeline (video.json) uses.

Check: every word present. Whisper on the full cut may drop a short phrase ("You can" before "Follow"): `tx.sh` that window alone on `voice16k.wav` to confirm the audio has it, then add it in `word_fixes.json` (`insertBefore`). Spell names right in `replace` even if he said them oddly ("Gwaja" → Kwacha, "PowerPay" → pawaPay): flag that in the summary.

`python3 $SK/scripts/words.py word_fixes.json` → `remotion/src/words.json`.

Subtitle pages: ≤ 20 chars, break on , . ? ! or a 400 ms gap; active word cyan, keywords (video.json `keywords`, regex prefixes) yellow.
