#!/usr/bin/env python3
"""Sound for the field-notes engine, LAST (after the silent stills are approved). One mix per part, in PART time:
[opening card (parts 2+)] + voice slice + [tease card (all but the last part)].
Run from W:  python3 $SK/scripts/mix_parts.py MUSIC.mp3|none [--from SEC]
Writes remotion/public/audio/partN.wav (-14 LUFS). The engine plays audio/partN.wav in composition PartN.
SFX only when an action motivates it (read from remotion/src/video.json):
  highlighter on evidence highlights · soft click when a diagram node lands / a record arrives / a run result or table
  row lands · key ticks under typed code, log lines and ledger rows · thunk on the lock · ching / buzzer on the chips ·
  whoosh on card wipes · one sting on the gem alert. Music: a quiet bed (score.py BASE_LUFS, ~12 dB under the voice)."""
import json, os, sys, wave
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import score
from sfxlib import SR, highlighter, ching, rejected, whoosh, click, tick, thunk, sting, place

V = json.load(open('remotion/src/video.json'))
FPS = 30
music = sys.argv[1]
from_sec = float(sys.argv[sys.argv.index('--from') + 1]) if '--from' in sys.argv else 0.0
PARTS = V.get('parts') or [{'n': 1, 'a': 0.0, 'b': V['total']}]
CARD, TEASE = V.get('cardSec', 1.5), V.get('teaseSec', 1.2)
A = V.get('arch') or {}
S = dict(hl=highlighter(0.5), ch=ching(), rj=rejected(), clk=click(), tk=tick(), th=thunk(), st=sting())


def events():
    ev = []
    for s in V['scenes']:
        if s['kind'] == 'shot':
            for h in s.get('hl', []): ev.append((h['at'], 'hl', 0.8))
    arch = [(s['from'], s['to']) for s in V['scenes'] if s['kind'] == 'arch']
    on_arch = lambda t: any(f <= t < e for f, e in arch)
    for at in A.get('firstAppear', []): ev.append((at + 0.1, 'clk', 0.55))
    for pk in A.get('packets', []):
        if on_arch(pk['e']): ev.append((pk['e'], 'clk', 0.45))
    for r in A.get('ledger', []):
        if on_arch(r['at']):
            for k in range(0, len(r['text']), 3): ev.append((r['at'] + k * 0.6 / len(r['text']), 'tk', 0.5))
    if 'lockAt' in A: ev.append((A['lockAt'], 'th', 0.9))
    if 'bounce' in A: ev.append((A['bounce']['hit'], 'clk', 0.8))
    for c in (V.get('code') or {}).values():
        for l in c.get('ghost', []) + c.get('lines', []):
            if 'verb' in l: n, cps = len(l['text']) + 1 + len(l['verb']), 40
            else: n, cps = len(l['text'].rstrip()), 34
            for k in range(0, n, 2): ev.append((l['at'] + k / cps, 'tk', 0.55))
        for ln in c.get('lanes', []):
            for run in ln['runs']: ev.append((run[0], 'clk', 0.5))
    for r in (V.get('ledger') or {}).get('rows', []): ev.append((r['at'], 'clk', 0.45))
    al = V.get('alert')
    if al:
        ev.append((al['at'], 'st', 1.0))
        for c in al.get('cmp', []): ev.append((c['at'], 'clk', 0.45))
    for c in V.get('chings', []): ev.append((c['at'] - 0.05, 'ch', 1.2))
    for c in V.get('buzzes', []): ev.append((c['at'], 'rj', 0.9))
    return ev


w = wave.open('voice.wav'); voice = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32) / 32768
voice = voice.reshape(-1, w.getnchannels()).mean(1); assert w.getframerate() == SR, 'voice.wav must be 48 kHz'
EV = events()
os.makedirs('audio', exist_ok=True); os.makedirs('remotion/public/audio', exist_ok=True)
for i, p in enumerate(PARTS):
    n, a, b = p['n'], p['a'], p['b']
    O = round(CARD * FPS) / FPS if i > 0 else 0.0
    T = round(TEASE * FPS) / FPS if i < len(PARTS) - 1 else 0.0
    L = round((b - a) * FPS) / FPS
    N = int(round((O + L + T) * SR))
    vo = np.zeros(N, np.float32); seg = voice[int(a * SR):int(b * SR)]
    vo[int(O * SR):int(O * SR) + len(seg)] = seg[:N - int(O * SR)]
    score._write(f'audio/p{n}_voice.wav', np.repeat(vo[:, None], 2, 1))
    if music == 'none':
        score._write(f'audio/p{n}_score.wav', np.zeros((N, 2), np.float32))
    else:  # the bed swells at the part's start/end and in every pause; continue the track where the last part left off
        score.render_score(music, N / SR, score.spans_from_audio(f'audio/p{n}_voice.wav'), f'audio/p{n}_score.wav', from_sec=from_sec + max(0.0, a - O))
    fx = np.zeros(N, np.float32); cnt = 0
    for at, k, g in EV:
        if a <= at < b: place(fx, S[k], O + at - a, g); cnt += 1
    if O: place(fx, whoosh(0.5), O - 0.3, 0.8)
    if T: place(fx, whoosh(0.45), O + L - 0.2, 0.7)
    score._write(f'audio/p{n}_sfx.wav', np.repeat(fx[:, None], 2, 1))
    out = f'remotion/public/audio/part{n}.wav'
    score.mix_with_speech(f'audio/p{n}_voice.wav', f'audio/p{n}_score.wav', out, clicks=[0.0], shutter=f'audio/p{n}_sfx.wav')
    print(f'part {n}: {(O + L + T):.2f}s, {cnt} sfx, mix {score.lufs(out):.1f} LUFS')
