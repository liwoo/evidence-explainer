#!/usr/bin/env python3
"""islands_label.py WAV A B [gap]: speech islands (energy) between A and B s, each transcribed alone -> exact word-group edges"""
import sys, subprocess, wave, numpy as np
wav, A, B = sys.argv[1], float(sys.argv[2]), float(sys.argv[3]); gap = float(sys.argv[4]) if len(sys.argv) > 4 else 0.15
w = wave.open(wav); x = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float32) / 32768
n = 160; f = x[:len(x)//n*n].reshape(-1, n); db = 20*np.log10(np.sqrt((f**2).mean(1))+1e-9)
floor, sp = np.percentile(db, 10), np.percentile(db, 70); thr = floor + 0.45*(sp-floor)
on = db > thr; i0, i1 = int(A*100), min(int(B*100), len(db)); isl = []; cur = None; quiet = 0
for i in range(i0, i1):
    if on[i]:
        if cur is None: cur = [i, i]
        cur[1] = i; quiet = 0
    elif cur is not None:
        quiet += 1
        if quiet >= gap*100: isl.append(cur); cur = None
if cur: isl.append(cur)
import os
W = os.environ.get('WHISPER_DIR', os.path.expanduser('~/.cache/whisper.cpp'))
for a, b in isl:
    s, e = a/100-0.05, b/100+0.08
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', f'{s:.2f}', '-t', f'{e-s:.2f}', '-i', wav, '-af', 'apad=pad_dur=0.6', '/tmp/isl.wav'])
    r = subprocess.run([f'{W}/build/bin/whisper-cli', '-m', f'{W}/ggml-medium.en.bin', '-f', '/tmp/isl.wav', '-nt', '-np'], capture_output=True, text=True).stdout
    print(f'{a/100:8.2f}-{b/100:8.2f}  {" ".join(r.split())}')
