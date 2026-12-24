import sys; sys.path.insert(0, '/tmp/claude-0/s/099706875286/scratchpad/mus')
from synth import *
B = 60 / 100; BAR = 4 * B; S16 = B / 4
CH = {'Dm': ['D', 'F', 'A'], 'Bb': ['Bb', 'D', 'F'], 'Gm': ['G', 'Bb', 'D'], 'A': ['A', 'C#', 'E'], 'F': ['F', 'A', 'C'], 'C': ['C', 'E', 'G'], 'D': ['D', 'F#', 'A'], 'Em': ['E', 'G', 'B'], 'E': ['E', 'G#', 'B'], 'Am': ['A', 'C', 'E'], 'Cm': ['C', 'Eb', 'G'], 'Eb': ['Eb', 'G', 'Bb']}
def hz(n, o): return note_hz(n + str(o))
OST = [0, 0, 12, 0, 0, 7, 0, 12, 0, 0, 12, 0, 3, 0, 7, 0]  # cuerdas cortas, semitonos sobre la nota grave
def ostinato(T, t0, bars, root, oct=2, g=.5, bright=1600, dbl=False):
    f0 = hz(root, oct)
    for b in range(bars):
        for i, s in enumerate(OST):
            t = t0 + b * BAR + i * S16; acc = 1.0 if i % 4 == 0 else .7
            T.put(t, spic(f0 * 2 ** (s / 12), .13, bright), -.3, g * acc)
            if dbl: T.put(t, spic(f0 * 2 * 2 ** (s / 12), .12, bright * 1.4), .35, g * acc * .5)
def pad(T, t, dur, ch, oct=3, g=.35, bright=2200):
    for k, n in enumerate(CH[ch]): T.put(t, strings(hz(n, oct + (1 if k and CH[ch][k] < CH[ch][0] and False else 0)), dur, .5, 1.2, bright), (k - 1) * .5, g)
    T.put(t, strings(hz(CH[ch][0], oct - 1), dur, .5, 1.2, bright * .7), 0, g * .9)
def drums(T, t0, bars, pat='full', g=1.0):
    for b in range(bars):
        t = t0 + b * BAR
        if pat == 'heart': T.put(t, taiko(.8), 0, .7 * g); T.put(t + B * .55, taiko(.5), 0, .4 * g)
        elif pat == 'half': T.put(t, taiko(1.1), -.2, g); T.put(t + 2 * B, taiko(1), .2, .8 * g); T.put(t + 3.5 * B, taiko(.6), 0, .5 * g)
        else:
            for k, (pos, amp) in enumerate([(0, 1.1), (.75, .55), (1.5, .7), (2, 1), (2.75, .5), (3, .8), (3.5, .6), (3.75, .5)]): T.put(t + pos * B, taiko(amp), (-.4, .4)[k % 2], g * amp)
            for k in range(4): T.put(t + (k + .5) * B, snare_low(), .15, .35 * g)
def ticks(T, t0, bars, g=.5):
    for b in range(bars):
        for i in range(8): T.put(t0 + b * BAR + i * B / 2, tick(), .5, g * (1 if i % 2 == 0 else .6))
def melody(T, t0, notes, inst='brass', oct=4, g=.55, pan=0):
    t = t0
    for n, beats in notes:
        if n: 
            f = hz(n[:-1], int(n[-1])) if n[-1].isdigit() else hz(n, oct)
            sig = brass(f, beats * B * .95, .06, .35, 1.0) if inst == 'brass' else strings(f, beats * B, .12, .5, 3400) if inst == 'str' else choir(f, beats * B, 'a', .2, .6) if inst == 'choir' else bell(f, beats * B + 1.5)
            T.put(t, sig, pan, g)
        t += beats * B
    return t
THEME = [('D4', 2), ('F4', 1), ('E4', 1), ('D4', 2), ('A3', 2), ('Bb3', 2), ('C4', 1), ('D4', 1), ('A3', 4), ('D4', 2), ('F4', 1), ('G4', 1), ('A4', 3), ('G4', 1), ('F4', 2), ('E4', 1), ('C#4', 1), ('D4', 4)]
PROG = ['Dm', 'Bb', 'Gm', 'A']

def cue_horda():
    dur = 41 * BAR + 6; T = Track(dur)
    # 1-4: reloj y latido
    ticks(T, 0, 4, .35); drums(T, 0, 4, 'heart'); ostinato(T, 2 * BAR, 2, 'D', 2, .28, 900)
    # 5-12: tambores, colchón y metales
    for i in range(8): pad(T, (4 + i) * BAR, BAR, PROG[i % 4], 3, .22)
    ostinato(T, 4 * BAR, 8, 'D', 2, .38, 1300); drums(T, 4 * BAR, 8, 'half', .85); ticks(T, 4 * BAR, 8, .3)
    for i in (4, 6, 8, 10): T.put(i * BAR, braam(hz('D', 1)), 0, .55)
    # 13-20: todo junto, con coro
    for i in range(8):
        c = PROG[i % 4]; pad(T, (12 + i) * BAR, BAR, c, 3, .25); ostinato(T, (12 + i) * BAR, 1, CH[c][0], 2, .45, 1700, True)
        for k, n in enumerate(CH[c]): T.put((12 + i) * BAR, choir(hz(n, 4), BAR, 'o', .4, .8), (k - 1) * .6, .16)
    drums(T, 12 * BAR, 8, 'full', .9); T.put(12 * BAR, cymbal(), 0, .6); T.put(12 * BAR, boom(), 0, .7)
    melody(T, 16 * BAR, THEME[:8], 'str', g=.35)
    # 21-26: se oye el helicóptero: solo el ostinato y el ascenso
    ostinato(T, 20 * BAR, 6, 'D', 2, .4, 1200); ticks(T, 20 * BAR, 6, .45); T.put(20 * BAR, boom(), 0, .6)
    for i in range(6): T.put((20 + i) * BAR, strings(hz('D', 2), BAR, .8, .8, 1200), 0, .25)
    T.put(23 * BAR, riser(3 * BAR), 0, .5); drums(T, 24 * BAR, 2, 'half', .7)
    # 27-40: clímax con el tema en metales (sube un tono en el 35)
    T.put(26 * BAR, boom(), 0, 1.0); T.put(26 * BAR, cymbal(5), 0, .8)
    for i in range(14):
        up = 2 if i >= 8 else 0; c = PROG[i % 4]; tt = (26 + i) * BAR
        root = CH[c][0]
        def tr(n, sh=up): 
            names = ['C','C#','D','Eb','E','F','F#','G','G#','A','Bb','B']; alias = {'Db':'C#','D#':'Eb','Gb':'F#','Ab':'G#','A#':'Bb'}; n = alias.get(n, n); return names[(names.index(n) + sh) % 12]
        for k, n in enumerate(CH[c]): T.put(tt, strings(hz(tr(n), 3), BAR, .2, .8, 2800), (k - 1) * .5, .28); T.put(tt, choir(hz(tr(n), 4), BAR, 'a', .3, .8), (k - 1) * .7, .2)
        ostinato(T, tt, 1, tr(root), 2, .45, 2000, True)
        if i % 2 == 0: T.put(tt, braam(hz(tr(root), 1), 3), 0, .45)
    drums(T, 26 * BAR, 14, 'full', 1.0); T.put(34 * BAR, cymbal(5), 0, .7); T.put(34 * BAR, boom(), 0, .8)
    melody(T, 26 * BAR, THEME, 'brass', g=.5); melody(T, 26 * BAR, [(n[:-1] + str(int(n[-1]) - 1), b) for n, b in THEME], 'brass', g=.3, pan=-.3)
    th2 = []
    names = ['C','C#','D','Eb','E','F','F#','G','G#','A','Bb','B']; alias = {'Db':'C#','A#':'Bb'}
    for n, b in THEME[:12]: p, o = n[:-1], int(n[-1]); p = alias.get(p, p); i2 = names.index(p) + 2; th2.append((names[i2 % 12] + str(o + i2 // 12), b))
    melody(T, 34 * BAR, th2, 'brass', g=.55); melody(T, 34 * BAR, th2, 'choir', g=.25)
    # 41: golpe final
    T.put(40 * BAR, boom(), 0, 1.1); T.put(40 * BAR, braam(hz('E', 1), 5), 0, .8); T.put(40 * BAR, cymbal(6), 0, .8)
    for n in ('E', 'G#', 'B'): T.put(40 * BAR, strings(hz(n, 3), 4, .05, 2, 2500), 0, .3)
    return master(reverb(T.L, 2.6, .25))

def cue_despegue():
    # 0 abordaje · 8 despegue · 20-50 habla el piloto (música abajo) · 50-82 sobre la ciudad hasta el mar · 82-100 la cámara se aleja
    dur = 104; T = Track(dur)
    T.put(0, boom(), 0, 1.0); T.put(0, braam(hz('D', 1), 4), 0, .7); T.put(0, cymbal(5), 0, .6)
    ostinato(T, .5, 3, 'D', 2, .4, 1500)  # como hélice
    T.put(2.5, riser(5.5), 0, .45)
    for i in range(4): pad(T, 8 + i * BAR, BAR, ['Dm', 'Bb', 'F', 'C'][i], 3, .25)
    for i in range(4):
        for k, n in enumerate(CH[['Dm', 'Bb', 'F', 'C'][i]]): T.put(8 + i * BAR, choir(hz(n, 4), BAR, 'a', .6, 1), (k - 1) * .6, .2)
    ostinato(T, 8, 4, 'D', 2, .42, 1800, True); drums(T, 8, 4, 'half', .8)
    # el piloto habla: colchón suave y pulso (de 17.6 a 49)
    t = 8 + 4 * BAR
    for i in range(13): c = ['Dm', 'Bb', 'Gm', 'A'][i % 4]; pad(T, t + i * BAR, BAR, c, 3, .17, 1500); ostinato(T, t + i * BAR, 1, CH[c][0], 2, .16, 900)
    for i in range(0, 13, 2): T.put(t + i * BAR, taiko(.5), 0, .3)
    # sobre la ciudad: tema en mayor, esperanzador
    t2 = t + 13 * BAR; T.put(t2 - 4, riser(4), 0, .5); T.put(t2, boom(), 0, 1.0); T.put(t2, cymbal(6), 0, .8)
    P2 = ['Bb', 'F', 'C', 'Dm', 'Bb', 'F', 'C', 'D', 'Bb', 'F', 'C', 'D']
    for i, c in enumerate(P2):
        tt = t2 + i * BAR
        for k, n in enumerate(CH[c]): T.put(tt, strings(hz(n, 3), BAR, .2, .9, 3000), (k - 1) * .5, .3); T.put(tt, choir(hz(n, 4), BAR, 'a', .3, .9), (k - 1) * .7, .22)
        T.put(tt, strings(hz(CH[c][0], 2), BAR, .2, .9, 1500), 0, .3); ostinato(T, tt, 1, CH[c][0], 2, .38, 2000, True)
    drums(T, t2, 12, 'full', .9)
    HOPE = [('F4', 2), ('A4', 1), ('G4', 1), ('F4', 2), ('C4', 2), ('D4', 2), ('E4', 1), ('F4', 1), ('C4', 4), ('F4', 2), ('A4', 1), ('Bb4', 1), ('C5', 3), ('Bb4', 1), ('A4', 2), ('G4', 1), ('E4', 1), ('F#4', 4),
            ('D5', 2), ('C5', 1), ('Bb4', 1), ('A4', 2), ('F4', 2), ('G4', 2), ('A4', 2), ('F#4', 4)]
    melody(T, t2, HOPE, 'brass', g=.5); melody(T, t2, HOPE, 'str', oct=5, g=.22)
    # la cámara se aleja: se van los tambores, queda el coro y una campana
    t3 = t2 + 12 * BAR; T.put(t3, cymbal(6), 0, .5)
    for k, n in enumerate(['D', 'F#', 'A', 'D']): T.put(t3, strings(hz(n, 3 + (k == 3)), 14, 1.5, 4, 2400), (k - 1.5) * .4, .3); T.put(t3, choir(hz(n, 4 if k < 3 else 5), 12, 'o', 2, 4), (k - 1.5) * .5, .2)
    T.put(t3, strings(hz('D', 2), 14, 1, 4, 1200), 0, .35)
    melody(T, t3 + 1, [('A4', 2), ('F#4', 2), ('E4', 2), ('D4', 6)], 'bell', g=.35)
    return master(reverb(T.L, 3.2, .3))

if __name__ == '__main__':
    out = '/tmp/claude-0/s/099706875286/scratchpad/mus/'
    which = sys.argv[1] if len(sys.argv) > 1 else 'both'
    if which in ('horda', 'both'): save(out + 'horda.wav', cue_horda()); print('horda')
    if which in ('despegue', 'both'): save(out + 'despegue.wav', cue_despegue()); print('despegue')

# ---- versión con los tiempos del diálogo del piloto
TL = {'p1': 1.0, 'p2': 13.0, 'p3': 26.0, 'p4': 41.0, 'p5': 48.0, 'p6': 54.5, 'p7': 74.0}
def cue_despegue2():
    dur = 128; T = Track(dur)
    # 0-12 abordaje y despegue
    T.put(0, boom(), 0, 1.0); T.put(0, braam(hz('D', 1), 4), 0, .7); T.put(0, cymbal(5), 0, .5)
    ostinato(T, .3, 4, 'D', 2, .35, 1400); T.put(5.0, riser(7.0), 0, .4)
    T.put(12, boom(), 0, .7)
    # 12-40 colchón para las primeras dos frases
    for i in range(12):
        c = ['Dm', 'Bb', 'F', 'C'][i % 4]; tt = 12 + i * BAR; pad(T, tt, BAR, c, 3, .2, 1700); ostinato(T, tt, 1, CH[c][0], 2, .2, 1000)
        if i % 2 == 0: T.put(tt, taiko(.6), 0, .35)
    # 40-55 acción: el zombie en el patín
    T.put(40.5, braam(hz('D', 1), 3), 0, .8); T.put(40.5, cymbal(3), 0, .5)
    for i in range(6):
        c = ['Dm', 'Gm', 'Dm', 'A', 'Dm', 'A'][i]; tt = 40.8 + i * BAR; ostinato(T, tt, 1, CH[c][0], 2, .42, 2000, True); pad(T, tt, BAR, c, 3, .22, 2400)
    drums(T, 40.8, 6, 'full', .85)
    # 55-71 la noticia: casi silencio y luego crece
    T.put(53.6, boom(), 0, .6)
    for k, n in enumerate(['D', 'A']): T.put(53.8, strings(hz(n, 2 + k), 12, 2, 2, 900), 0, .25)
    T.put(65.1, riser(6.5), 0, .35)
    for k, n in enumerate(['Bb', 'D', 'F']): T.put(65.6, choir(hz(n, 4), 6, 'a', 3, 1), (k - 1) * .6, .22)
    # justo después de "Funciona": el tema de esperanza hasta el mar
    t2 = 71.6; T.put(t2, boom(), 0, 1.0); T.put(t2, cymbal(6), 0, .8)
    P2 = ['Bb', 'F', 'C', 'Dm', 'Bb', 'F', 'C', 'D', 'Bb', 'F', 'C', 'D']
    for i, c in enumerate(P2):
        tt = t2 + i * BAR
        for k, n in enumerate(CH[c]): T.put(tt, strings(hz(n, 3), BAR, .2, .9, 3000), (k - 1) * .5, .3); T.put(tt, choir(hz(n, 4), BAR, 'a', .3, .9), (k - 1) * .7, .22)
        T.put(tt, strings(hz(CH[c][0], 2), BAR, .2, .9, 1500), 0, .3); ostinato(T, tt, 1, CH[c][0], 2, .38, 2000, True)
    drums(T, t2, 12, 'full', .9)
    HOPE = [('F4', 2), ('A4', 1), ('G4', 1), ('F4', 2), ('C4', 2), ('D4', 2), ('E4', 1), ('F4', 1), ('C4', 4), ('F4', 2), ('A4', 1), ('Bb4', 1), ('C5', 3), ('Bb4', 1), ('A4', 2), ('G4', 1), ('E4', 1), ('F#4', 4),
            ('D5', 2), ('C5', 1), ('Bb4', 1), ('A4', 2), ('F4', 2), ('G4', 2), ('A4', 2), ('F#4', 4)]
    melody(T, t2 + 4 * BAR - 4 * BAR, HOPE, 'brass', g=.5); melody(T, t2, HOPE, 'str', oct=5, g=.2)
    t3 = t2 + 12 * BAR; T.put(t3, cymbal(6), 0, .5)
    for k, n in enumerate(['D', 'F#', 'A', 'D']): T.put(t3, strings(hz(n, 3 + (k == 3)), 14, 1.5, 4, 2400), (k - 1.5) * .4, .3); T.put(t3, choir(hz(n, 4 if k < 3 else 5), 12, 'o', 2, 4), (k - 1.5) * .5, .2)
    T.put(t3, strings(hz('D', 2), 14, 1, 4, 1200), 0, .35)
    melody(T, t3 + 1, [('A4', 2), ('F#4', 2), ('E4', 2), ('D4', 6)], 'bell', g=.35)
    return master(reverb(T.L, 3.2, .3))
def rotor(dur, fade_in=1.5, out_at=None, out_len=12):
    n = int(dur * SR); t = np.arange(n) / SR; ph = (t * 4.6) % 1
    thump = lp(rng.standard_normal(n), 260) * np.exp(-ph / .07) * 1.4 + np.sin(2 * np.pi * 95 * t) * np.exp(-ph / .05) * .5
    whine = bp(rng.standard_normal(n), 1500, 2600) * .05 + np.sin(2 * np.pi * 410 * t) * .015
    g = np.clip(t / fade_in, 0, 1)
    if out_at: g = g * np.clip(1 - (t - out_at) / out_len, 0, 1) ** 1.5
    return (thump + whine) * g
def radio(x):
    x = bp(x, 330, 3300, 3); x = np.tanh(x / (np.max(np.abs(x)) + 1e-9) * 2.2); x += bp(rng.standard_normal(len(x)), 500, 5000) * .02
    return x / np.max(np.abs(x))
def preview():
    from scipy.io import wavfile
    from scipy.signal import resample_poly
    mus = cue_despegue2(); n = mus.shape[1]
    voice = np.zeros(n); 
    for k, t0 in TL.items():
        sr, v = wavfile.read('/tmp/claude-0/s/099706875286/scratchpad/tts/lines/%s.wav' % k); v = v.astype(float) / 32767
        v = resample_poly(v, SR, sr); v = radio(v); i = int(t0 * SR); voice[i:i + len(v)] += v[:n - i]
    # baja la música mientras habla el piloto
    envv = lp(np.abs(voice), 3, 1); duck = 1 - .62 * np.clip(envv * 6, 0, 1)
    rot = rotor(n / SR, 1.0, 86, 18)
    mix = mus * duck * .8 + np.vstack([rot, rot]) * .38 + np.vstack([voice, voice]) * .62
    mix = mix / np.max(np.abs(mix)) * .95
    return mix
if __name__ == '__main__' and len(sys.argv) > 1 and sys.argv[1] == 'final':
    out = '/tmp/claude-0/s/099706875286/scratchpad/mus/'
    save(out + 'despegue2.wav', cue_despegue2()); save(out + 'final_preview.wav', preview()); print('final')
