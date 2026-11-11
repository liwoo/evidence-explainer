#!/bin/zsh
# setup_whisper.sh  -> builds whisper.cpp and downloads ggml-medium.en.bin (~1.5 GB) into ${WHISPER_DIR:-~/.cache/whisper.cpp}
# Needs git, cmake and a C++ toolchain (Xcode CLT on macOS). Apple silicon: Metal is used automatically.
set -e
W=${WHISPER_DIR:-$HOME/.cache/whisper.cpp}
if [[ ! -x $W/build/bin/whisper-cli ]]; then
  [[ -d $W/.git ]] || git clone --depth 1 https://github.com/ggml-org/whisper.cpp $W
  cmake -S $W -B $W/build -DCMAKE_BUILD_TYPE=Release && cmake --build $W/build -j --config Release --target whisper-cli
fi
[[ -f $W/ggml-medium.en.bin ]] || (cd $W && sh ./models/download-ggml-model.sh medium.en && mv models/ggml-medium.en.bin .)
echo "ready: $W/build/bin/whisper-cli + $W/ggml-medium.en.bin"
