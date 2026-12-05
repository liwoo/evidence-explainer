#!/bin/zsh
# verify.sh out/FILE.mp4  -> streams + durations, loudness (target -14 LUFS, peak <= -1), full re-transcription
# (every word present, no clipped joins), the RESTING FRAME (frame 0 -> out/frame0.png, warns if it looks blank),
# and a 14-frame contact sheet. Look at both before reporting.
F=$1; W=${WHISPER_DIR:-$HOME/.cache/whisper.cpp}
ffprobe -v error -show_entries stream=codec_type,width,height,duration -of compact $F
ffmpeg -nostats -i $F -af ebur128=peak=true -f null - 2>&1 | grep -E "I:|Peak:" | tail -2
ffmpeg -loglevel error -y -i $F -vn -ac 1 -ar 16000 /tmp/verify16k.wav && $W/build/bin/whisper-cli -m $W/ggml-medium.en.bin -f /tmp/verify16k.wav -nt -np 2>/dev/null | tr -s ' \n' ' '; echo
D=$(ffprobe -v error -show_entries format=duration -of csv=p=0 $F)
python3 $(dirname $0)/sheet.py video $F $(python3 -c "d=$D; print(' '.join(f'{d*(i+0.5)/14:.2f}' for i in range(14)))")
# resting frame: what the feed / a paused player shows before play. Must be a finished, click-worthy cover, never black.
O=$(dirname $F)/frame0.png
ffmpeg -loglevel error -y -i $F -frames:v 1 $O && python3 - $O <<'PY'
import sys; from PIL import Image, ImageStat
im = Image.open(sys.argv[1]).convert('L'); st = ImageStat.Stat(im)
mean, sd = st.mean[0], st.stddev[0]
print(f"frame 0 -> {sys.argv[1]}: mean {mean:.0f}, contrast {sd:.0f}" + ("   WARNING: looks blank/dark - add a `cover` (see references/04)" if mean < 30 or sd < 25 else "   ok (now LOOK at it)"))
PY
