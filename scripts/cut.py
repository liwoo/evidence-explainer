#!/usr/bin/env python3
"""Cut the voice note to the planned segments (run from W).
  cut.py cut.json   -> cut48.wav (48 kHz mono) + cutmap.json, prints each segment's length on the cut timeline

cut.json: {"segments": [[[a,b], [c,d]], ...], "maxGap": 0.12, "join": 0.20, "lead": 0.25, "tail": 0.30}
  - each segment is a list of raw-second spans played back to back (a jump cut inside a segment = 2 spans)
  - every span edge must be a VERIFIED cut point (islands.json gap or a dip bisected with tx.sh), never a Whisper word time
  - silences inside a span longer than maxGap shrink to maxGap (energy islands from islands.json); segments are joined by `join` s
Then: voice.sh TEMPO (speeds up, compresses, loudnorms, transcribes for subtitles)."""
import numpy as np, wave, json, sys
SR = 48000
cfg = json.load(open(sys.argv[1]))
MAXGAP, JOIN, LEAD, TAIL, FADE = cfg.get('maxGap', 0.12), cfg.get('join', 0.2), cfg.get('lead', 0.25), cfg.get('tail', 0.3), 0.012
w = wave.open('raw48.wav'); x = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float32) / 32768
isl = json.load(open('islands.json'))

def pieces(a, b):
    ins = [(max(p, a), min(q, b)) for p, q in isl if q > a and p < b]
    out, cur = [], a
    for i in range(len(ins) - 1):
        g0, g1 = ins[i][1], ins[i + 1][0]
        if g1 - g0 > MAXGAP:
            out.append([cur, g0 + MAXGAP / 2]); cur = g1 - MAXGAP / 2
    out.append([cur, b]); return out

def clip(a, b):
    s = x[int(a * SR):int(b * SR)].copy(); f = int(FADE * SR)
    s[:f] *= np.linspace(0, 1, f); s[-f:] *= np.linspace(1, 0, f); return s

out = [np.zeros(int(LEAD * SR), np.float32)]; tl = []; t = LEAD
for si, seg in enumerate(cfg['segments']):
    if si: out.append(np.zeros(int(JOIN * SR), np.float32)); t += JOIN
    st = t
    for a, b in seg:
        for p, q in pieces(a, b):
            c = clip(p, q); out.append(c); tl.append([round(t, 3), round(t + len(c) / SR, 3), p, q]); t += len(c) / SR
    print(f'seg{si + 1}: {st:.2f}-{t:.2f} ({t - st:.2f}s)')
out.append(np.zeros(int(TAIL * SR), np.float32)); t += TAIL
y = np.concatenate(out)
o = wave.open('cut48.wav', 'w'); o.setnchannels(1); o.setsampwidth(2); o.setframerate(SR); o.writeframes((np.clip(y, -1, 1) * 32767).astype(np.int16).tobytes())
json.dump(tl, open('cutmap.json', 'w'))
print(f'total {t:.2f}s before tempo')
