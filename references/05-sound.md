# 5 · Sound

`python3 $SK/scripts/sfx_mix.py MUSIC.mp3 [--from SEC]` does all of it from video.json:
- **Camera click** (synthesised shutter from score.py, no licence) at every shot landing, logo stamp, logo gloss and `extraClicks`; the engine flashes white at the same times (both read the same list).
- **Ka-ching** (synthesised: register "ka" noise + two bell strikes 1568/2093 Hz with inharmonic partials + coin shimmer) at every `chings[].at`, struck 50 ms early so the bell lands on the beat. `CHING_GAIN` 1.5 put it +5..+13 dB over the voice in the treble; the script prints that per ching — raise the gain if one is under +5 (sibilance under the first one hid it at 1.0).
- **Score**: quiet bed (score.py BASE −26 LUFS, small swells in pauses), ducked under the voice. Bring your own track: Mixkit's free music licence covers TikTok/YouTube (mixkit.co/free-stock-music; tense tech: "Epic Games", smart-move: "Epical Drums"). Keep a local library and pass the path; `none` mixes voice + sfx only. Say in the summary if you chose by tag without listening.
- **Mix**: voice + score + sfx → limiter → −14 LUFS integrated (`remotion/public/audio/mix.wav`, padded to `total`).

## Field-notes engine: `mix_parts.py` (sound last)
Run only after the silent stills are approved. `python3 $SK/scripts/mix_parts.py MUSIC.mp3|none [--from SEC]` writes
`remotion/public/audio/partN.wav` for every part in `video.json` (one part = the whole video), in part time: opening card
(parts 2+) + voice slice + tease card. SFX come from `video.json`, only where an action motivates them: highlighter on
evidence highlights, a soft click when a diagram node lands / a record arrives / a run result or table row lands, key
ticks under typed code / log lines / ledger rows, a thunk on the lock, ching and buzzer on the ✓ / ✗ chips, a whoosh on
card wipes, and one distinct sting on the gem alert (`sfxlib.py`, all synthesised). No shutter on logos in this skin.
The bed is the same quiet score (~12 dB under the voice), rendered per part so it swells under the cards.

