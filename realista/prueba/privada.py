#!/usr/bin/env python3
"""Ajustes de la copia privada: sin cuentas ni Firebase (la partida se guarda en el aparato), sin el candado del sitio oficial y sin la política de seguridad propia (la pone claude.ai)."""
import sys, re, pathlib, base64, json
D = pathlib.Path(sys.argv[1]).resolve(); assert D.name == 'priv' and (D / 'real/lista.json').is_file(), D
def cambia(f, a, b):
    s = (D / f).read_text(encoding='utf-8'); assert s.count(a) == 1, f'{f}: {s.count(a)}: {a[:80]}'; (D / f).write_text(s.replace(a, b), encoding='utf-8')
(D / 'js/guard.js').write_text('// Copia privada de prueba: el candado de origen solo va en el juego publicado.\n', encoding='utf-8')
s = (D / 'js/firebase-config.js').read_text(encoding='utf-8'); assert 'export const FIREBASE' in s
(D / 'js/firebase-config.js').write_text('// Copia privada de prueba: sin cuentas; la partida se guarda en este aparato.\nexport const FIREBASE = null;\n', encoding='utf-8')
cambia('js/ui.js', "if (window.PORTAL) { prefs.guest = true;", "if (true) { prefs.guest = true;")
m = re.search(r"const LOCAL = .*?;\n", (D / 'js/main.js').read_text(encoding='utf-8')); cambia('js/main.js', m.group(0), "const LOCAL = false;\n")
# claude.ai no sirve .glb ni .bin: viajan como texto y el juego los convierte al bajarlos
cambia('js/modelos.js', "const SUF = '';", "const SUF = '.b64.txt';")
def texto(f): q = f.with_name(f.name + '.b64.txt'); q.write_bytes(base64.b64encode(f.read_bytes())); f.unlink(); return q.stat().st_size
for f in sorted((D / 'assets').glob('*.glb')): texto(f)
L = json.loads((D / 'real/lista.json').read_text()); L = [[n, texto(D / 'real' / n), v] for n, _, v in L]; (D / 'real/lista.json').write_text('[\n' + ',\n'.join(json.dumps(x) for x in L) + '\n]')
h = (D / 'index.html').read_text(encoding='utf-8'); h, n = re.subn(r'<meta http-equiv="Content-Security-Policy"[^>]*>\n', '', h); assert n == 1
h, n = re.subn(r'\n<meta name="claude:search"[^>]*>', '', h); assert n == 1
h, n = re.subn(r'<title>[^<]*</title>', '<title>Último Refugio, prueba realista</title>\n<meta name="claude:search" content="Versión de prueba del juego Último Refugio con modelos 3D realistas. Juego de supervivencia zombie en 3D y en tercera persona para tablet o computadora: eliges protagonista, recorres una ciudad abierta, buscas comida y armas y levantas un refugio. La primera vez descarga unos 140 MB de modelos.">', h); assert n == 1
h, n = re.subn(r'<button class="line hide2" id="bLogin">', '<button class="line hide2" id="bLogin" hidden style="display:none">', h); assert n == 1
(D / 'index.html').write_text(h, encoding='utf-8')
