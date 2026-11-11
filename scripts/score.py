#!/usr/bin/env python3
"""Dramatic score under speech (shorts, and the episode's cold open). The score is *present* but
under the voice: a base level, swelling a little at the start, at the end and in every gap in the speech, while still
ducking under the words so they stay clear.

render_score(music, dur, spans, out)  -> out (48 kHz stereo wav, score only, envelope applied, not yet ducked)
mix_with_speech(speech, score, out, clicks=[])  -> sidechain-duck the score under the speech, add shutter clicks, limit,
                                                  then trim to -14 LUFS integrated
spans: [(start_s, end_s), ...] where someone is talking: use spans_from_audio(speech_wav)."""
import re, subprocess
import numpy as np

SR = 48000
GAP_MIN = 0.28        # a pause this long (s) gets a swell
# A loud dramatic mix (-16 LUFS base, +9/+6/+5 dB lifts) tested as "way too high and annoying" on shorts -> a quiet mood
# bed ~12 dB under the voice (speech lands at -14 LUFS) with small lifts. Raise BASE_LUFS 2 dB at a time if asked.
BASE_LUFS = -26.0     # score loudness before ducking
START_DB, END_DB, GAP_DB = 3.0, 3.0, 2.0
START_MIN, END_MIN = 1.8, 2.0   # the opening/closing swells last at least this long (s), even over speech


def lufs(path, t=None, ss=0):
    cmd = ['ffmpeg', '-nostats'] + (['-ss', str(ss)] if ss else []) + (['-t', str(t)] if t else []) + ['-i', path, '-af', 'ebur128', '-f', 'null', '-']
    return float(re.findall(r'I:\s+(-?[\d.]+) LUFS', subprocess.run(cmd, capture_output=True, text=True).stderr)[-1])


def spans_from_words(words, gap=GAP_MIN, offset_ms=0):
    """words: [{startMs, endMs}] -> merged speech spans in seconds"""
    out = []
    for w in words:
        a, b = (w['startMs'] + offset_ms) / 1000, (w['endMs'] + offset_ms) / 1000
        if out and a - out[-1][1] < gap:
            out[-1][1] = max(out[-1][1], b)
        else:
            out.append([a, b])
    return out


def spans_from_audio(path, gap=GAP_MIN):
    """speech spans from the voice track's energy (Whisper word times butt up against each other, so they hide pauses)"""
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-ac', '1', '-ar', '16000', '-f', 's16le', '-'], capture_output=True, check=True).stdout
    x = np.frombuffer(raw, dtype=np.int16).astype(np.float32) / 32768
    f = x[: len(x) // 160 * 160].reshape(-1, 160)
    db = 20 * np.log10(np.sqrt((f ** 2).mean(1)) + 1e-9)
    db = np.convolve(db, np.ones(3) / 3, mode='same')
    floor, sp = np.percentile(db, 10), np.percentile(db, 70)
    on = db > floor + 0.45 * (sp - floor)
    out, cur = [], None
    for i, v in enumerate(on):
        if v and cur is None: cur = i
        if not v and cur is not None: out.append([cur / 100, i / 100]); cur = None
    if cur is not None: out.append([cur / 100, len(on) / 100])
    merged = []
    for a, b in out:
        if merged and a - merged[-1][1] < gap: merged[-1][1] = b
        else: merged.append([a, b])
    return [m for m in merged if m[1] - m[0] > 0.08]


def envelope(dur, spans, start_db=START_DB, end_db=END_DB, gap_db=GAP_DB, ramp=0.12):
    """per-sample gain in dB: swells at the start, the end and in speech gaps (ramped, never spilling into words)"""
    n = int(dur * 100) + 1  # 10 ms grid, upsampled later
    t = np.arange(n) / 100
    env = np.zeros(n)
    first = spans[0][0] if spans else dur
    last = spans[-1][1] if spans else 0
    s_end = max(first, START_MIN)
    env = np.maximum(env, start_db * np.clip((s_end + 0.6 - t) / 0.6, 0, 1))          # opening swell, eases off over 0.6 s
    e_start = min(last, dur - END_MIN)
    env = np.maximum(env, end_db * np.clip((t - e_start) / 0.5, 0, 1))              # closing swell
    for (a0, a1), (b0, b1) in zip(spans, spans[1:]):
        g0, g1 = a1, b0
        if g1 - g0 >= GAP_MIN:
            up = np.clip((t - g0) / ramp, 0, 1) * np.clip((g1 - t) / ramp, 0, 1)
            env = np.maximum(env, gap_db * up)
    k = np.ones(5) / 5  # 50 ms smoothing
    return np.convolve(env, k, mode='same')


def render_score(music, dur, spans, out, from_sec=0.0, base_lufs=BASE_LUFS, fade_out=0.6, **kw):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-ss', str(from_sec), '-stream_loop', '-1', '-i', music, '-t', f'{dur:.3f}',
                          '-ac', '2', '-ar', str(SR), '-f', 's16le', '-'], capture_output=True, check=True).stdout
    x = np.frombuffer(raw, dtype=np.int16).astype(np.float32).reshape(-1, 2) / 32768
    gain = base_lufs - lufs(music, 90, from_sec)  # measured from where playback starts (quiet intros skew it)
    env_db = envelope(dur, spans, **kw)
    g = np.interp(np.arange(len(x)) / SR, np.arange(len(env_db)) / 100, env_db)
    x = x * (10 ** ((gain + g) / 20))[:, None]
    fi, fo = int(0.15 * SR), int(fade_out * SR)
    x[:fi] *= np.linspace(0, 1, fi)[:, None]
    x[-fo:] *= np.linspace(1, 0, fo)[:, None]
    _write(out, x)
    return out


def mix_with_speech(speech, score, out, clicks=(), shutter='audio/shutter.wav', target=-14.0):
    """duck the score under the voice (fast release so it blooms back in every pause), add clicks, limit, trim to target"""
    ck = ''.join(f'[2:a]adelay={int(c * 1000)}|{int(c * 1000)},volume=-3dB[c{i}];' for i, c in enumerate(clicks))
    ckmix = (''.join(f'[c{i}]' for i in range(len(clicks))) + f'amix=inputs={len(clicks)}:normalize=0[ck];') if clicks else ''
    fg = ('[0:a]aresample=48000,asplit=2[sp][key];[1:a]aresample=48000[sc];'
          '[sc][key]sidechaincompress=threshold=0.025:ratio=3:attack=12:release=160:makeup=1[duck];' + ck + ckmix +
          f"[sp][duck]{'[ck]' if clicks else ''}amix=inputs={3 if clicks else 2}:normalize=0:duration=first,alimiter=limit=0.79:level=false[o]")
    tmp = out + '.tmp.wav'
    ins = ['-i', speech, '-i', score] + (['-i', shutter] if clicks else [])
    subprocess.run(['ffmpeg', '-v', 'error', '-y', *ins, '-filter_complex', fg, '-map', '[o]', '-c:a', 'pcm_s16le', tmp], check=True)
    d = target - lufs(tmp)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', tmp, '-af', f'volume={d:.2f}dB,alimiter=limit=0.84:level=false', out], check=True)
    subprocess.run(['rm', '-f', tmp])
    return out


def shutter_wav(path='audio/shutter.wav'):
    """synthesised camera shutter (sharp click + softer mirror clack + low thump); no licence needed"""
    rng = np.random.default_rng(7)
    t = np.arange(int(0.12 * SR)) / SR
    def burst(at, dec, amp, hp):
        n = rng.standard_normal(len(t)); n = np.diff(n, prepend=0) if hp else n
        return amp * n * np.exp(-np.clip(t - at, 0, None) / dec) * (t >= at)
    x = burst(0, 0.004, 0.55, True) + burst(0.055, 0.010, 0.32, False) + 0.25 * np.sin(2 * np.pi * 120 * t) * np.exp(-t / 0.02)
    _write(path, (x / np.abs(x).max() * 0.5)[:, None].repeat(2, 1))
    return path


def _write(path, x):
    import wave
    with wave.open(path, 'wb') as w:
        w.setnchannels(x.shape[1]); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((np.clip(x, -1, 1) * 32767).astype(np.int16).tobytes())
