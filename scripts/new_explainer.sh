#!/bin/zsh
# new_explainer.sh AUDIO_FILE WORKDIR
# Scaffolds an evidence-explainer working dir in ~1-3 min:
#   WORKDIR/{audio16k.wav, raw48.wav, words_raw.json, sent.txt, islands.json, islands_labels.txt, shots/, logos/, out/, preview/}
#   WORKDIR/remotion (engine + brand; node_modules cloned from an existing Remotion project when one exists, else npm i)
set -e
AUDIO=${1:A}; WD=${2:A}; SK=${0:A:h:h}; WH=${WHISPER_DIR:-$HOME/.cache/whisper.cpp}
[[ -z $AUDIO || -z $WD ]] && { echo "usage: new_explainer.sh AUDIO WORKDIR"; exit 1; }
df -h . 2>/dev/null | tail -1 | awk '{print "disk free: "$4}'
mkdir -p $WD/{shots,logos,out,preview,audio} && cp -R $SK/assets/remotion/. $WD/remotion/ && mkdir -p $WD/remotion/public/{shots,logos,audio}
cd $WD
if [[ ! -d remotion/node_modules ]]; then
  # EXPLAINER_NODE_MODULES=/path/to/an/existing/remotion/node_modules -> copy-on-write clone (APFS: ~0 bytes, seconds)
  NM=${EXPLAINER_NODE_MODULES:-}
  if [[ -n $NM && -d $NM/playwright-core && -d $NM/@remotion/renderer ]]; then echo "cloning node_modules from $NM"; cp -cR $NM remotion/ 2>/dev/null || cp -R $NM remotion/
  else (cd remotion && npm i --silent); fi
fi
# the field-notes engine needs the motion packages; a cloned node_modules from an older project may lack them
[[ -d remotion/node_modules/@remotion/transitions && -d remotion/node_modules/@remotion/rough-notation ]] || (cd remotion && npm i --silent)
[[ -f remotion/src/shots.json ]] || echo '{}' > remotion/src/shots.json
[[ -f remotion/src/logos.json ]] || echo '{}' > remotion/src/logos.json
[[ -f remotion/src/words.json ]] || echo '[]' > remotion/src/words.json
# phone recordings often carry extra data streams: map the audio stream only
ffmpeg -loglevel error -y -i "$AUDIO" -map 0:a:0 -vn -ac 1 -ar 16000 audio16k.wav
ffmpeg -loglevel error -y -i "$AUDIO" -map 0:a:0 -vn -ac 1 -ar 48000 raw48.wav
echo "audio: $(ffprobe -v error -show_entries format=duration -of csv=p=0 raw48.wav) s"
[[ -f $WH/ggml-medium.en.bin ]] || { echo "no whisper model at $WH: run scripts/setup_whisper.sh or set WHISPER_DIR"; exit 1; }
$WH/build/bin/whisper-cli -m $WH/ggml-medium.en.bin -f audio16k.wav -ml 1 -sow -oj -of words_raw -np >/dev/null 2>&1
$WH/build/bin/whisper-cli -m $WH/ggml-medium.en.bin -f audio16k.wav -otxt -of sent -np >/dev/null 2>&1
python3 $SK/scripts/islands.py 14
D=$(ffprobe -v error -show_entries format=duration -of csv=p=0 audio16k.wav)
python3 $SK/scripts/islands_label.py audio16k.wav 0 $D 0.25 > islands_labels.txt 2>/dev/null
echo "done: read sent.txt (what was said) and islands_labels.txt (speech islands = safe cut points)"
