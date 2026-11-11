#!/usr/bin/env python3
"""Build the final mix (run from W):  sfx_mix.py MUSIC.mp3|none [--from SEC]
  1. audio/sfx.wav: a camera click on every image/logo landing + a "ka-ching" on every successful money step,
     with times read from remotion/src/video.json (same click list as the engine's flash)
  2. audio/score.wav: the music bed, quiet (score.py BASE_LUFS -26, small swells in pauses)
  3. remotion/public/audio/mix.wav: voice + ducked score + sfx, -14 LUFS integrated
Prints how far each ching rises above the voice in the treble (>= +5 dB reads clearly; boost CHING_GAIN if not)."""
import json, os, sys, wave, subprocess
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import score

SR = 48000
CHING_GAIN = 1.5
V = json.load(open('remotion/src/video.json'))
DUR = V['total']
music = sys.argv[1]
from_sec = float(sys.argv[sys.argv.index('--from') + 1]) if '--from' in sys.argv else 0.0
os.makedirs('audio', exist_ok=True)
rng = np.random.default_rng(3)

def ching():
    t = np.arange(int(1.1 * SR)) / SR
    ka = np.diff(rng.standard_normal(len(t)) * np.exp(-t / 0.012) * 0.5, prepend=0)  # register drawer "ka"
    def bell(t0, f0, amp):  # bright inharmonic bell, the "ching"
        tt = np.clip(t - t0, 0, None); on = t >= t0
        return amp * on * sum(a * np.sin(2 * np.pi * f0 * r * tt) * np.exp(-tt / d) for r, a, d in [(1, 1, .55), (2.76, .6, .38), (5.4, .35, .22), (8.93, .2, .12)])
    sh = np.diff(np.diff(rng.standard_normal(len(t)), prepend=0), prepend=0) * np.exp(-np.clip(t - .05, 0, None) / .18) * (t >= .05) * .06
    x = ka + bell(0.05, 1567.98, .55) + bell(0.12, 2093.0, .5) + sh
    return x / np.abs(x).max() * 0.6

score.shutter_wav('/tmp/shutter.wav')
w = wave.open('/tmp/shutter.wav'); shutter = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).reshape(-1, 2)[:, 0].astype(np.float32) / 32768 * 0.75
clicks = sorted([s['from'] for s in V['scenes'] if s['kind'] == 'shot' and s['from'] > 0.5] + [s['at'] for s in V['stamps']] +
                [g['at'] for g in V['gloss'] if g.get('logo')] + V.get('extraClicks', []))
chings = [c['at'] for c in V['chings']]
out = np.zeros(int(DUR * SR), np.float32)
def put(sig, at):
    i = int(at * SR); n = min(len(sig), len(out) - i); out[i:i + n] += sig[:n]
for c in clicks: put(shutter, c)
ch = ching() * CHING_GAIN
for c in chings: put(ch, c - 0.05)  # the bell strike lands on the beat
score._write('audio/sfx.wav', np.repeat(out[:, None], 2, 1))
print(f'{len(clicks)} clicks, {len(chings)} chings')

subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', 'voice.wav', '-af', f'apad=whole_dur={DUR}', '-ar', '48000', '-ac', '2', 'voice_pad.wav'], check=True)
if music == 'none':
    score._write('audio/score.wav', np.zeros((int(DUR * SR), 2), np.float32))  # voice + sfx only
else:
    score.render_score(music, DUR, score.spans_from_audio('voice.wav'), 'audio/score.wav', from_sec=from_sec)
os.makedirs('remotion/public/audio', exist_ok=True)
score.mix_with_speech('voice_pad.wav', 'audio/score.wav', 'remotion/public/audio/mix.wav', clicks=[0.0], shutter='audio/sfx.wav')
print('mix LUFS', score.lufs('remotion/public/audio/mix.wav'))

raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', 'remotion/public/audio/mix.wav', '-ac', '1', '-af', 'highpass=f=1400,highpass=f=1400', '-f', 's16le', '-'], capture_output=True, check=True).stdout
x = np.frombuffer(raw, dtype=np.int16).astype(float) / 32768
db = lambda a, b: 20 * np.log10(np.sqrt((x[int(a * SR):int(b * SR)] ** 2).mean()) + 1e-9)
for c in chings: print(f'  ching {c}: +{db(c, c + 0.35) - db(c - 0.6, c - 0.05):.1f} dB over the voice (treble)')
