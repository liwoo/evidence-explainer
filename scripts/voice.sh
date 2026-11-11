#!/bin/zsh
# voice.sh TEMPO "Prompt, with, the, names"   (run from W after cut.py)
# -> voice.wav (sped up by TEMPO, compressed, -15 LUFS), voice16k.wav, voicewords.json (word-level whisper on the CUT audio)
# TEMPO: 1.15-1.2 for a slow, pause-heavy voice note; keep the result <= ~60 s. The prompt biases whisper toward the names.
set -e
W=${WHISPER_DIR:-$HOME/.cache/whisper.cpp}
ffmpeg -loglevel error -y -i cut48.wav -af "highpass=f=80,atempo=${1:-1.18},acompressor=threshold=-24dB:ratio=3:attack=8:release=120:makeup=4,loudnorm=I=-15:TP=-1.5:LRA=9" -ar 48000 voice.wav
ffmpeg -loglevel error -y -i voice.wav -ac 1 -ar 16000 voice16k.wav
echo "voice: $(ffprobe -v error -show_entries format=duration -of csv=p=0 voice.wav) s"
$W/build/bin/whisper-cli -m $W/ggml-medium.en.bin -f voice16k.wav -ml 1 -sow -oj -of voicewords -np --prompt "${2:-}" >/dev/null 2>&1
python3 - <<'PY'
import json
d = json.load(open('voicewords.json'))
print(' '.join(f"{s['offsets']['from']/1000:.1f}:{s['text'].strip()}" for s in d['transcription'] if s['text'].strip()))
PY
