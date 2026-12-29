#!/usr/bin/env python3
# Sonidos de infectados y del perro, hechos 100 % por código (sin grabaciones de nadie).
# Uso: python3 herramientas/sonidos/sintetizar.py  → escribe juego/assets/sfx/*.mp3 (necesita numpy, scipy y ffmpeg)
# Cada sonido es una "voz": una fuente (pulsos como cuerdas vocales + ruido de aire) que pasa por
# resonancias de boca (formantes), con envolvente, aspereza y algo de saturación.
import os, subprocess, tempfile, wave
import numpy as np
from scipy.signal import lfilter, butter

SR = 44100
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'juego', 'assets', 'sfx')


def env(n, pts):
    """Envolvente por puntos (tiempo 0..1, nivel) con curvas suaves."""
    t = np.linspace(0, 1, n)
    xs, ys = zip(*pts)
    e = np.interp(t, xs, ys)
    return lfilter([0.02], [1, -0.98], e) / 1.0


def smooth_noise(n, rate, rng):
    """Ruido lento (para temblor de tono y volumen)."""
    k = max(2, int(n / SR * rate) + 2)
    pts = rng.uniform(-1, 1, k)
    return np.interp(np.linspace(0, k - 1, n), np.arange(k), pts)


def glottal(f0, rng, jitter=0.03, shimmer=0.2):
    """Pulsos tipo cuerdas vocales con tono variable (f0 es un arreglo por muestra)."""
    n = len(f0)
    f = f0 * (1 + jitter * smooth_noise(n, 30, rng))
    ph = np.cumsum(f / SR)
    frac = ph % 1.0
    # pulso de Rosenberg simplificado: sube y cae rápido, con un tramo cerrado
    open_q = 0.6
    p = np.where(frac < open_q, np.sin(np.pi * frac / open_q) ** 2, 0.0)
    p = np.diff(p, prepend=0) * 40
    return p * (1 + shimmer * smooth_noise(n, 25, rng))


def formants(x, fs_bw, gains=None):
    """Resonancias de boca en paralelo: lista de (frecuencia, ancho)."""
    y = np.zeros_like(x)
    for i, (f, bw) in enumerate(fs_bw):
        r = np.exp(-np.pi * bw / SR)
        th = 2 * np.pi * f / SR
        a = [1, -2 * r * np.cos(th), r * r]
        b = [1 - r]
        g = gains[i] if gains else 1.0 / (i + 1) ** 0.6
        y += lfilter(b, a, x) * g
    return y


def bp(x, lo, hi, order=2):
    b, a = butter(order, [lo / (SR / 2), hi / (SR / 2)], 'band')
    return lfilter(b, a, x)


def lp(x, hi, order=2):
    b, a = butter(order, hi / (SR / 2), 'low')
    return lfilter(b, a, x)


def finish(x, drive=2.0, fade=0.01):
    x = x / (np.max(np.abs(x)) + 1e-9)
    x = np.tanh(x * drive) / np.tanh(drive)
    n = int(fade * SR)
    x[:n] *= np.linspace(0, 1, n)
    x[-n * 4:] *= np.linspace(1, 0, n * 4)
    x = x - np.mean(x)
    return x / (np.max(np.abs(x)) + 1e-9) * 0.89


def voice(dur, f0a, f0b, forms, rng, noise=0.4, rough=0.5, rough_hz=30, pts=None, jitter=0.04, drive=2.2, sub=0.3):
    n = int(dur * SR)
    t = np.linspace(0, 1, n)
    f0 = f0a + (f0b - f0a) * t + (f0a * 0.08) * smooth_noise(n, 4, rng)
    src = glottal(f0, rng, jitter)
    # sub-armónico: la voz "rota" de los infectados
    src += sub * glottal(f0 / 2, rng, jitter * 1.5)
    air = rng.standard_normal(n)
    src = src / (np.std(src) + 1e-9) + noise * air
    # aspereza: el volumen tiembla rápido
    am = 1 - rough * (0.5 + 0.5 * np.sin(2 * np.pi * np.cumsum(rough_hz * (1 + 0.3 * smooth_noise(n, 6, rng))) / SR))
    src *= am
    y = formants(src, forms)
    y *= env(n, pts or [(0, 0), (0.08, 1), (0.6, 0.8), (1, 0)])
    return finish(y, drive)


def growl(rng):
    d = rng.uniform(1.5, 2.1)
    a = rng.uniform(65, 95)
    vow = rng.choice([[(650, 120), (1050, 150), (2500, 250)], [(550, 110), (900, 140), (2400, 250)], [(700, 130), (1200, 170), (2600, 260)]])
    return voice(d, a, a * rng.uniform(0.75, 0.95), vow, rng, noise=0.6, rough=0.65, rough_hz=rng.uniform(22, 34),
                 pts=[(0, 0), (0.12, 0.9), (0.35, 0.6), (0.55, 1), (0.85, 0.5), (1, 0)], sub=0.5, drive=2.6)


def snarl(rng):
    d = rng.uniform(0.75, 1.0)
    a = rng.uniform(150, 210)
    return voice(d, a * 1.1, a * 0.8, [(800, 140), (1500, 180), (2700, 260), (3600, 300)], rng, noise=0.9, rough=0.55, rough_hz=rng.uniform(35, 48),
                 pts=[(0, 0), (0.04, 1), (0.4, 0.85), (1, 0)], sub=0.4, drive=3.0)


def shriek(rng):
    d = rng.uniform(1.3, 1.6)
    n = int(d * SR)
    a = rng.uniform(420, 560)
    y = voice(d, a, a * rng.uniform(0.6, 0.8), [(1000, 200), (1900, 260), (3000, 320), (4200, 400)], rng, noise=0.7, rough=0.4, rough_hz=rng.uniform(45, 60),
              pts=[(0, 0), (0.06, 0.7), (0.2, 1), (0.7, 0.8), (1, 0)], sub=0.25, drive=3.4, jitter=0.06)
    # el alarido sube al principio
    return y


def chatter(rng):
    d = rng.uniform(0.8, 0.95)
    n = int(d * SR)
    y = np.zeros(n)
    t = 0.02
    while t < d - 0.05:
        i = int(t * SR); m = int(0.006 * SR)
        click = rng.standard_normal(m) * np.exp(-np.linspace(0, 6, m))
        y[i:i + m] += bp(click, 1800, 6000) * rng.uniform(0.6, 1)
        t += 1 / rng.uniform(11, 19)
    breath = bp(rng.standard_normal(n), 300, 1800) * 0.15 * env(n, [(0, 0), (0.2, 1), (0.8, 1), (1, 0)])
    return finish(y + breath, 1.5, fade=0.003)


def rasp(rng):
    d = rng.uniform(1.15, 1.35)
    n = int(d * SR)
    air = rng.standard_normal(n)
    wheeze = glottal(np.full(n, rng.uniform(55, 75)), rng, 0.08) * 0.15
    x = formants(air + wheeze, [(500, 200), (1300, 300), (2300, 350)])
    x *= env(n, [(0, 0), (0.25, 1), (0.45, 0.4), (0.55, 0.2), (0.75, 0.9), (1, 0)])
    return finish(x, 1.8)


def bark(rng):
    d = rng.uniform(0.3, 0.44)
    a = rng.uniform(420, 560)
    y = voice(d, a * 1.25, a * 0.7, [(750, 150), (1600, 220), (2800, 300)], rng, noise=0.5, rough=0.2, rough_hz=60,
              pts=[(0, 0), (0.05, 1), (0.25, 0.7), (1, 0)], sub=0.15, drive=2.4, jitter=0.03)
    return y


def dog_growl(rng):
    d = rng.uniform(1.2, 1.6)
    a = rng.uniform(85, 115)
    return voice(d, a, a * 0.95, [(450, 120), (900, 150), (2200, 260)], rng, noise=0.45, rough=0.75, rough_hz=rng.uniform(26, 34),
                 pts=[(0, 0), (0.15, 0.8), (0.5, 1), (0.85, 0.8), (1, 0)], sub=0.2, drive=2.0)


def snap(rng):
    d = 0.5
    n = int(d * SR)
    y = np.zeros(n)
    for t0 in (0.03, rng.uniform(0.17, 0.24)):
        i = int(t0 * SR); m = int(0.012 * SR)
        y[i:i + m] += bp(rng.standard_normal(m) * np.exp(-np.linspace(0, 5, m)), 900, 5000) * 2
    sn = voice(0.3, 260, 200, [(800, 150), (1600, 200), (2800, 300)], rng, noise=1.0, rough=0.5, rough_hz=40, sub=0.2)
    y[int(0.05 * SR):int(0.05 * SR) + len(sn)] += sn * 0.5
    return finish(y, 1.6, fade=0.002)


def save(name, x, db):
    # mismo volumen promedio que los sonidos que reemplazan (para no cambiar la mezcla del juego)
    x = x * (10 ** (db / 20) / (np.sqrt(np.mean(x ** 2)) + 1e-9))
    x = np.clip(x, -0.95, 0.95)
    with tempfile.NamedTemporaryFile(suffix='.wav', delete=False) as f:
        tmp = f.name
    with wave.open(tmp, 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((x * 32767).astype(np.int16).tobytes())
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', tmp, '-codec:a', 'libmp3lame', '-b:a', '64k', os.path.join(OUT, name + '.mp3')], check=True)
    os.remove(tmp)


if __name__ == '__main__':
    rng = np.random.default_rng(2026)
    plan = [('z-growl', growl, 5, -19), ('z-snarl', snarl, 4, -11), ('z-shriek', shriek, 4, -9), ('z-chatter', chatter, 2, -17), ('z-rasp', rasp, 2, -19.5),
            ('dog-bark', bark, 4, -14.5), ('dog-growl', dog_growl, 2, -16), ('dog-snap', snap, 2, -24)]
    for base, fn, k, db in plan:
        for i in range(k):
            save(f'{base}{i}', fn(rng), db)
            print(f'{base}{i}.mp3')
