"""Synthesised, licence-free SFX for liwu codes explainers (48 kHz mono float)."""
import numpy as np
SR = 48000
rng = np.random.default_rng(7)

def _band(x, lo, hi):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR)
    X[(f < lo) | (f > hi)] = 0
    return np.fft.irfft(X, len(x))

def _norm(x, peak):
    return x / (np.abs(x).max() + 1e-9) * peak

def highlighter(dur=0.5):
    """felt-tip marker dragged across paper: band noise with stroke texture + a faint squeak"""
    n = int((dur + 0.12) * SR); t = np.arange(n) / SR
    env = np.clip(t / 0.025, 0, 1) * np.clip((dur + 0.08 - t) / 0.09, 0, 1)
    tex = 1 + 0.35 * np.sin(2 * np.pi * 23 * t + 3 * np.sin(2 * np.pi * 3 * t))
    nz = _band(rng.standard_normal(n), 1800, 7500) * env * tex
    sq = 0.08 * np.sin(2 * np.pi * (3100 + 500 * t / dur) * t) * env
    return _norm(nz, 0.32) + sq

def ching():
    """cash register: drawer 'ka' + two bright inharmonic bell strikes + coin shimmer"""
    t = np.arange(int(1.1 * SR)) / SR
    ka = np.diff(rng.standard_normal(len(t)) * np.exp(-t / 0.012) * 0.5, prepend=0)
    def bell(t0, f0, amp):
        tt = np.clip(t - t0, 0, None); on = t >= t0
        return amp * on * sum(a * np.sin(2 * np.pi * f0 * r * tt) * np.exp(-tt / d) for r, a, d in [(1, 1, .55), (2.76, .6, .38), (5.4, .35, .22), (8.93, .2, .12)])
    sh = np.diff(np.diff(rng.standard_normal(len(t)), prepend=0), prepend=0) * np.exp(-np.clip(t - .05, 0, None) / .18) * (t >= .05) * .06
    return _norm(ka + bell(0.05, 1567.98, .55) + bell(0.12, 2093.0, .5) + sh, 0.6)

def rejected():
    """game-show 'eh-eh' buzzer: two short low detuned square-ish blasts"""
    out = np.zeros(int(0.55 * SR))
    for start in (0.0, 0.24):
        n = int(0.19 * SR); t = np.arange(n) / SR
        tone = sum(np.sign(np.sin(2 * np.pi * f * t)) for f in (147, 152)) / 2
        tone = _band(tone, 60, 2400) * np.clip(t / 0.01, 0, 1) * np.clip((0.19 - t) / 0.03, 0, 1)
        i = int(start * SR); out[i:i + n] += tone
    return _norm(out, 0.42)

def whoosh(dur=0.6):
    """section transition: noise sweeping up then fading"""
    n = int(dur * SR); t = np.arange(n) / SR; x = rng.standard_normal(n); out = np.zeros(n); hop = 1024
    for i in range(0, n - hop, hop // 2):
        c = 400 + 4200 * (i / n) ** 1.4
        seg = _band(x[i:i + hop] * np.hanning(hop), c * 0.6, c * 1.6); out[i:i + hop] += seg
    env = np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 1.5
    return _norm(out * env, 0.35)

def click():
    """small mechanical tick: a component connects"""
    t = np.arange(int(0.07 * SR)) / SR
    x = np.sin(2 * np.pi * 2400 * t) * np.exp(-t / 0.006) + 0.5 * _band(rng.standard_normal(len(t)), 2000, 9000) * np.exp(-t / 0.004)
    return _norm(x, 0.35)

def tick():
    """soft key tap for typing code"""
    t = np.arange(int(0.03 * SR)) / SR
    return _norm(_band(rng.standard_normal(len(t)), 1500, 6000) * np.exp(-t / 0.005), 0.12)

def place(out, sig, at, gain=1.0):
    i = int(at * SR)
    if i < 0 or i >= len(out): return
    n = min(len(sig), len(out) - i); out[i:i + n] += sig[:n] * gain

def thunk():
    """lock / stamp: low body + latch click"""
    t = np.arange(int(0.35 * SR)) / SR
    body = np.sin(2 * np.pi * 95 * t) * np.exp(-t / 0.06)
    latch = _band(rng.standard_normal(len(t)), 1500, 7000) * np.exp(-np.clip(t - 0.03, 0, None) / 0.008) * (t >= 0.03)
    return _norm(body + 0.6 * latch, 0.6)

def sting():
    """the gem reveal: a soft rising two-note chime over a low swell (distinct from the ching)"""
    t = np.arange(int(1.6 * SR)) / SR
    def note(t0, f, a):
        tt = np.clip(t - t0, 0, None); on = t >= t0
        return a * on * (np.sin(2 * np.pi * f * tt) + 0.35 * np.sin(2 * np.pi * 2 * f * tt)) * np.exp(-tt / 0.6) * np.clip(tt / 0.01, 0, 1)
    swell = 0.25 * np.sin(2 * np.pi * 110 * t) * np.sin(np.pi * np.clip(t / 1.4, 0, 1))
    return _norm(note(0, 659.25, 0.6) + note(0.14, 987.77, 0.6) + swell, 0.5)
