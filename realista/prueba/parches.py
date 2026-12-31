#!/usr/bin/env python3
"""Conecta las piezas realistas en la COPIA del juego (nunca en juego/). Cada cambio exige encontrar el texto exacto: si el juego cambió, se detiene."""
import sys, re, pathlib
O = pathlib.Path(sys.argv[1]).resolve(); assert O.name != 'juego' and (O / 'real').is_dir(), 'carpeta de salida rara: ' + str(O)
F = {}
def leer(f): return F.setdefault(f, (O / f).read_text(encoding='utf-8'))
def cambia(f, a, b, n=1):
    s = leer(f); assert s.count(a) == n, f'{f}: {s.count(a)} veces (esperaba {n}): {a[:90]!r}'; F[f] = s.replace(a, b)
def tras(f, a, b): cambia(f, a, a + b)
def antes(f, a, b): cambia(f, a, b + a)

# ---------- página: permitir el descompresor de texturas (wasm) y sus hilos
cambia('index.html', "script-src 'self' 'sha256-", "script-src 'self' 'wasm-unsafe-eval' 'sha256-")
cambia('js/main.js', "if ('serviceWorker' in navigator && ", "if (false && 'serviceWorker' in navigator && ")  # la prueba no toca la app instalada

# ---------- arranque
tras('js/main.js', "import { SPECIES } from './fauna.js';\n", "import * as GE from './gente.js';\nimport { ponJugador } from './jugador.js';\n")
antes('js/main.js', "$('loadTxt').textContent = 'Construyendo la ciudad…';", "$('loadTxt').textContent = 'Preparando los modelos realistas…'; try { await GE.prepara(renderer); GE.SUELO.h = (x, z) => T.walkHeight(x, z); } catch (e) { console.warn('realista', e); }\n")
cambia('js/main.js', "  let dt = Math.min(clock.getDelta(), .05); perfTick();\n", "  let dt = Math.min(clock.getDelta(), .05); perfTick(); GE.camara(camera);\n")

# ---------- zombis
Z = 'js/zombies.js'
tras(Z, "import * as A from './audio.js';\n", "import * as GE from './gente.js';\n")
tras(Z, "const kind = opt.mil ? 'soldier' : force || (k < .55 ? 'rpm' : k < .8 ? 'soldier' : 'mich');\n", """  const re = GE.zombi(kind, !!opt.mil);
  if (re) { // cuerpo realista: mismos datos que los de siempre
    const g = new THREE.Group(), mil = !!opt.mil, runner = kind === 'mich' || (mil && rnd() < .2), mz = GE.mezclaZ(re.cu); g.add(re.cu.root); g.position.set(x, walkHeight(x, z), z); g.rotation.y = R(0, 6.28); scene.add(g);
    const z0 = { obj: g, model: re.cu.root, cu: re.cu, kind, mixer: mz.mixer, walk: mz.walk, run: mz.run, runner, bones: re.huesos, off: { la: 0, ra: 0, lf: 0, hz: 0, hx: 0, sx: 0 },
      hp: mil ? 180 : kind === 'soldier' ? 140 : runner ? 70 : 100, alive: true, dead: 0, mil, state: 'wander', wanderT: 0, heading: g.rotation.y, speed: 0, atkT: 0, atkPhase: -1, groanT: R(2, 9), stuck: 0,
      walkSpeed: mil ? R(1.25, 1.5) : R(.9, 1.35), alertR: mil ? R(22, 28) : R(16, 22), lastSeen: 0, raid: opt.raid || null, horde: !!opt.raid, nav: null };
    zombies.push(z0); return z0;
  }
""")
cambia(Z, "      z.obj.rotation.set(0, z.fallDir + Math.PI, 0); z.model.rotation.x = -e * Math.PI / 2 * .96;\n      if (z.dead < .6) z.mixer.update(dt);\n", "      if (z.cu) GE.muereZ(z, dt); else { z.obj.rotation.set(0, z.fallDir + Math.PI, 0); z.model.rotation.x = -e * Math.PI / 2 * .96; if (z.dead < .6) z.mixer.update(dt); }\n")
cambia(Z, "    if (d < 75 || z.animAcc >= (d < 105 ? .07 : .14)) {\n", "    if (z.cu) { GE.animaZ(z, z.animAcc, want); z.animAcc = 0; }\n    else if (d < 75 || z.animAcc >= (d < 105 ? .07 : .14)) {\n")
cambia(Z, "  c.obj.rotation.set(0, c.fallDir + Math.PI, 0); c.model.rotation.x = -Math.PI / 2 * .96; c.mixer.update(0);\n", "  if (c.cu) GE.muereZ(c, 0); else { c.obj.rotation.set(0, c.fallDir + Math.PI, 0); c.model.rotation.x = -Math.PI / 2 * .96; c.mixer.update(0); }\n")

AQUI = pathlib.Path(__file__).parent
for otro in ('parches2.py', 'parches3.py', 'parches4.py', 'parches5.py', 'parches6.py'): exec((pathlib.Path(__file__).parent / otro).read_text(encoding='utf-8'))
for f, s in F.items(): (O / f).write_text(s, encoding='utf-8')
print('parches listos en', len(F), 'archivos')
