# 6 · Preview, render, verify

## Stills first
```bash
cd remotion && node stills.mjs 45,165,300,...    # frame numbers at 30 fps; writes ../preview/fNNNN.png at half size, one bundle
cd .. && python3 $SK/scripts/sheet.py stills --zones
```
Pick frames at: **frame 0 (the resting frame: must be a finished cover, not black, not mid-animation)**, the hook, each scene's zoomed-in moment, every gloss, every ching, a 2-line subtitle page, the CTA. Look for:
- zoom crops the highlighted words or a key column (pawaPay's MWK column at 1.3 → use 1.0);
- packets/badges over node titles; gloss/stamp over the subtitles;
- text inside the red TikTok zones;
- cookie banners/ads in screenshots; wrong scroll.
Stills render the bundle once (~10 s) then ~1 s/frame.

## Render
```bash
cd remotion && npx remotion render src/index.ts Explainer ../out/<slug>.mp4 --codec=h264 --crf=18 --audio-codec=aac --audio-bitrate=192k --log=error
```
~40 s for 60 s on Apple silicon; ~20 MB.

## Verify (`zsh $SK/scripts/verify.sh out/<slug>.mp4`)
- video ≈ audio duration (AAC adds ~16 ms), 1080×1920;
- −14 LUFS integrated, peak ≤ −1 dBFS;
- the re-transcription has every word (joins not clipped);
- `out/frame0.png` (the first frame of the MP4, what the feed shows before play): no WARNING, and look at it; embed it in the summary;
- `out/contact-sheet.jpg`: look at it, embed it in the summary.

## Deliver
`out/<slug>.mp4`, `out/contact-sheet.jpg`, `out/post-copy.md` (caption ≤ 150 chars, hashtags, pinned comment question, every source URL shown on screen, logo/music credits), `script.md` (beats + lay check).
Re-render cost: edit video.json → stills → render (~1 min). Voice changes: cut.py → voice.sh → words.py → update times in video.json → sfx_mix.py.
