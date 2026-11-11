#!/bin/zsh
# tx.sh A B [wav]  -> whisper transcript of [A,B] seconds (default audio16k.wav). Use it to bisect cut points:
# a cut is good when the transcript of [A, cut] ends on the last wanted word and [cut, B] starts on the next one.
W=${WHISPER_DIR:-$HOME/.cache/whisper.cpp}
ffmpeg -loglevel error -y -ss $1 -to $2 -i ${3:-audio16k.wav} /tmp/tx.wav && $W/build/bin/whisper-cli -m $W/ggml-medium.en.bin -f /tmp/tx.wav -nt -np 2>/dev/null | tr -s ' \n' ' '; echo " [$1-$2]"
