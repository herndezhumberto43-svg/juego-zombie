# Sintetizador orquestal sencillo (todo original): cuerdas, metales, coro, tambores, golpes y efectos
import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve
SR = 44100
rng = np.random.default_rng(7)
def note_hz(n):  # 'D4' -> Hz
    names = {'C':0,'C#':1,'Db':1,'D':2,'D#':3,'Eb':3,'E':4,'F':5,'F#':6,'Gb':6,'G':7,'G#':8,'Ab':8,'A':9,'A#':10,'Bb':10,'B':11}
    p, o = (n[:2], n[2:]) if n[1] in '#b' else (n[:1], n[1:])
    return 440 * 2 ** ((names[p] + 12 * (int(o) + 1) - 69) / 12)
def lp(x, f, o=2): return sosfilt(butter(o, min(f, SR/2.2), 'low', fs=SR, output='sos'), x)
def hp(x, f, o=2): return sosfilt(butter(o, f, 'high', fs=SR, output='sos'), x)
def bp(x, a, b, o=2): return sosfilt(butter(o, [a, min(b, SR/2.2)], 'band', fs=SR, output='sos'), x)
def saw(f, t, ph=0): return 2 * ((f * t + ph) % 1) - 1
def env(n, a, d, s, r, hold):
    a, d, r = max(1, int(a*SR)), max(1, int(d*SR)), max(1, int(r*SR)); h = max(0, int(hold*SR) - a - d)
    e = np.concatenate([np.linspace(0, 1, a), np.linspace(1, s, d), np.full(h, s), np.linspace(s, 0, r)])
    return e[:n] if len(e) >= n else np.pad(e, (0, n - len(e)))
class Track:
    def __init__(s, dur): s.L = np.zeros((2, int(dur * SR) + SR * 4))
    def put(s, t, sig, pan=0.0, g=1.0):
        i = int(t * SR); n = min(len(sig), s.L.shape[1] - i)
        if n <= 0: return
        l, r = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)
        s.L[0, i:i+n] += sig[:n] * g * l * 1.414; s.L[1, i:i+n] += sig[:n] * g * r * 1.414
# ---- instrumentos
def strings(f, dur, a=.25, r=.6, bright=2600, vib=5.2):
    n = int((dur + r) * SR); t = np.arange(n) / SR; v = 1 + .004 * np.sin(2*np.pi*vib*t + rng.random()*6)
    x = sum(saw(f * v * (1 + d), t, rng.random()) for d in (-.006, -.002, .003, .007)) / 4
    return lp(x, bright, 2) * env(n, a, .2, .85, r, dur)
def spic(f, dur=.16, bright=1800):  # cuerdas cortas (ostinato)
    n = int((dur + .12) * SR); t = np.arange(n) / SR
    x = sum(saw(f * (1 + d), t, rng.random()) for d in (-.005, .0, .005)) / 3
    x = lp(x, bright, 2) * env(n, .006, .08, .45, .1, dur)
    return x
def brass(f, dur, a=.08, r=.4, bright=1, power=1):
    n = int((dur + r) * SR); t = np.arange(n) / SR
    x = sum(saw(f * (1 + d), t, rng.random()) for d in (-.004, .0, .004)) / 3
    x = np.tanh(x * 1.6 * power)
    fe = 400 + 2600 * bright * (1 - np.exp(-t / .12)) * np.exp(-t / 2.5) + 500 * bright
    # filtro que se abre: por bloques
    out = np.zeros(n); B = 2048
    for i in range(0, n, B): out[i:i+B] = lp(x[max(0,i-512):i+B], float(fe[min(i, n-1)]))[-len(x[i:i+B]):]
    return out * env(n, a, .3, .8, r, dur)
def braam(f, dur=3.5):  # golpe grave de metales
    n = int((dur) * SR); t = np.arange(n) / SR
    x = sum(np.tanh(2.2 * saw(f * m * (1 + d), t, rng.random())) for m in (1, 2, 1.5) for d in (-.006, .006)) / 6
    x = lp(x, 900, 2) + .5 * lp(x, 250, 2)
    return x * env(n, .03, .6, .55, 1.6, dur - 1.6) * 1.2
def choir(f, dur, vowel='a', a=.8, r=1.2):
    n = int((dur + r) * SR); t = np.arange(n) / SR; v = 1 + .006 * np.sin(2*np.pi*5.5*t + rng.random()*6)
    src = sum(saw(f * v * (1 + d), t, rng.random()) for d in (-.008, -.003, .002, .007)) / 4
    F = {'a': [(700, 1.0), (1150, .6), (2800, .25)], 'o': [(450, 1.0), (800, .5), (2830, .15)], 'u': [(325, 1), (700, .3), (2530, .1)]}[vowel]
    x = sum(g * bp(src, fq * .88, fq * 1.12, 2) for fq, g in F)
    return x * env(n, a, .4, .9, r, dur) * 2.2
def taiko(big=1.0):
    n = int(1.6 * SR); t = np.arange(n) / SR; f = 48 + 40 * np.exp(-t / .05)
    body = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / (.35 * big))
    skin = lp(rng.standard_normal(n), 900) * np.exp(-t / .03) * .7
    return np.tanh((body * 1.2 + skin) * 1.5) * big
def snare_low():
    n = int(.6 * SR); t = np.arange(n) / SR
    return (bp(rng.standard_normal(n), 300, 3000) * np.exp(-t / .09) + np.sin(2*np.pi*180*t) * np.exp(-t/.05)) * .6
def tick():
    n = int(.08 * SR); t = np.arange(n) / SR
    return hp(rng.standard_normal(n), 6000) * np.exp(-t / .012) * .35
def cymbal(dur=4):
    n = int(dur * SR); t = np.arange(n) / SR
    return hp(rng.standard_normal(n), 4000) * np.exp(-t / 1.4) * env(n, .002, .1, 1, .5, dur - .5) * .45
def riser(dur):
    n = int(dur * SR); t = np.arange(n) / SR; k = t / dur
    x = rng.standard_normal(n); out = np.zeros(n); B = 4096
    for i in range(0, n, B): c = 300 + 6000 * k[i] ** 2; out[i:i+B] = bp(x[max(0,i-1024):i+B], c * .7, c * 1.3)[-len(x[i:i+B]):]
    tone = np.sin(2 * np.pi * np.cumsum(110 * 2 ** (3 * k)) / SR) * .25
    return (out * .8 + tone) * k ** 1.5
def boom():
    n = int(4 * SR); t = np.arange(n) / SR; f = 30 + 60 * np.exp(-t / .12)
    return np.tanh(np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 1.1) * 2.5) + lp(rng.standard_normal(n), 400) * np.exp(-t / .3) * .8
def bell(f, dur=3):
    n = int(dur * SR); t = np.arange(n) / SR
    x = sum(np.sin(2 * np.pi * f * m * t) * g * np.exp(-t / (dur * dk)) for m, g, dk in ((1, 1, .5), (2.0, .4, .3), (3.01, .25, .2), (4.2, .12, .12)))
    return x * env(n, .004, .1, 1, .2, dur) * .6
def reverb(L, secs=2.8, mix=.28):
    n = int(secs * SR); t = np.arange(n) / SR
    ir = rng.standard_normal((2, n)) * np.exp(-t / (secs / 6.5)); ir[:, :int(.02 * SR)] *= np.linspace(0, 1, int(.02 * SR))
    ir = np.array([lp(ir[0], 6000), lp(ir[1], 6000)]); ir /= np.sqrt((ir ** 2).sum(axis=1, keepdims=True))
    wet = np.array([fftconvolve(L[0], ir[0])[:L.shape[1]], fftconvolve(L[1], ir[1])[:L.shape[1]]])
    return L * (1 - mix) + wet * mix * 1.6
def master(L, gain_db=-1.0):
    L = hp(L, 28) if L.ndim == 1 else np.array([hp(L[0], 28), hp(L[1], 28)])
    L = np.tanh(L / np.max(np.abs(L)) * 1.4) ; L = L / np.max(np.abs(L)) * 10 ** (gain_db / 20)
    return L
def save(path, L):
    from scipy.io import wavfile
    wavfile.write(path, SR, (L.T * 32767).astype(np.int16))
