#!/bin/zsh
# verify.sh out/FILE.mp4  -> streams + durations, loudness (target -14 LUFS, peak <= -1), full re-transcription
# (every word present, no clipped joins), and a 14-frame contact sheet. Look at the sheet before reporting.
F=$1; W=${WHISPER_DIR:-$HOME/.cache/whisper.cpp}
ffprobe -v error -show_entries stream=codec_type,width,height,duration -of compact $F
ffmpeg -nostats -i $F -af ebur128=peak=true -f null - 2>&1 | grep -E "I:|Peak:" | tail -2
ffmpeg -loglevel error -y -i $F -vn -ac 1 -ar 16000 /tmp/verify16k.wav && $W/build/bin/whisper-cli -m $W/ggml-medium.en.bin -f /tmp/verify16k.wav -nt -np 2>/dev/null | tr -s ' \n' ' '; echo
D=$(ffprobe -v error -show_entries format=duration -of csv=p=0 $F)
python3 $(dirname $0)/sheet.py video $F $(python3 -c "d=$D; print(' '.join(f'{d*(i+0.5)/14:.2f}' for i in range(14)))")
