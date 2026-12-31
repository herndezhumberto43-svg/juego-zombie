# Pantalla de descarga única, barra de carga continua y elección de protagonista (lo ejecuta parches.py).
H = 'index.html'
tras(M, "import { ponJugador } from './jugador.js';\n", "import * as DES from './descarga.js';\n")
cambia(M, "manager.onProgress = (u, l, t) => { $('loadBar').style.width = (l / t * 100) + '%'; };", "const BAJADA = DES.pide().catch(e => { console.warn('descarga', e); return false; });")
cambia(M, "$('loadBar').style.width = (++loadedN / 8 * 100) + '%'; return g;", "DES.barra(++loadedN / 8 * .12); return g;")
cambia(M, "'Preparando los modelos realistas…'; try { await GE.prepara(renderer);", "'Preparando los modelos realistas…'; await BAJADA; try { await GE.prepara(renderer, undefined, undefined, k => DES.barra(.12 + .2 * k));")
cambia(M, "await RE.prepara(renderer, scene, MU.IDS); }", "await RE.prepara(renderer, scene, MU.IDS, (n, t) => DES.barra(.36 + .52 * n / t)); }")
cambia(M, "await AN.prepara(renderer);", "await AN.prepara(renderer); DES.barra(.36);")
cambia(M, "$('loadTxt').textContent = 'Construyendo la ciudad…';", "$('loadTxt').textContent = 'Construyendo la ciudad…'; DES.barra(.92);")
cambia(M, "$('loadTxt').textContent = 'Construyendo el campo, el bosque y la sierra…';", "$('loadTxt').textContent = 'Construyendo el campo, el bosque y la sierra…'; DES.barra(.97);")
cambia(M, "$('sLoad').classList.add('hide');", "DES.barra(1); DES.ajuste(PJ); $('sLoad').classList.add('hide');")
antes(H, "        <p class=\"qnote hide2\" id=\"qNote\">", "        <div class=\"rowi\"><span>Protagonista</span><div class=\"seg\" id=\"segSx\"><button data-sx=\"m\">HOMBRE</button><button data-sx=\"f\">MUJER</button></div></div>\n")
cambia(H, ".bar-load i{display:block;height:100%;width:0;background:#ffb066;transition:width .2s ease-out}", ".bar-load i{display:block;height:100%;width:100%;transform:scaleX(0);transform-origin:0 50%;background:#ffb066;transition:transform .25s linear}\n" + (AQUI / 'src/descarga.css').read_text(encoding='utf-8'))
cambia('js/en.js', "export const EN = {\n", """export const EN = {
"Elige tu protagonista": "Choose your survivor",
"Hombre": "Man",
"Mujer": "Woman",
"Protagonista": "Survivor",
"La primera vez se descargan los modelos realistas:": "The realistic models download the first time you play:",
". Conéctate a wifi. Se guardan en este aparato y no se vuelven a bajar.": ". Use Wi-Fi. They stay on this device and won't download again.",
"DESCARGAR": "DOWNLOAD",
"Puedes cambiar de protagonista después, en Ajustes.": "You can switch survivor later, in Settings.",
"Se cortó la conexión. Lo que ya bajó quedó guardado.": "The connection dropped. What you already downloaded is saved.",
"faltan {} min": "{} min left",
"faltan {} s": "{} s left",
"Preparando los modelos realistas…": "Preparing the realistic models…",
""")
# ---------- calidad y memoria
cambia(M, "  maxZ = [12, 18, 26][q]; resize(); T.setTerrainQuality?.(q);", "  maxZ = [12, 18, 26][q]; resize(); T.setTerrainQuality?.(q); DES.calidad(q, { GE: GE.GE, RE: RE.RE, AN: AN.AN });")
tras(M, "addEventListener('pagehide', () => writeSave('exit'));\n", "DES.vigila(renderer, () => writeSave('exit'));\n")
# ---------- créditos de los modelos: se arman con la lista guardada, solo los que sí se usan
import json, html
_man = json.loads((AQUI.parent / 'catalogo/manifiesto.json').read_text(encoding='utf-8')); _fuera = {'n01', 'n02', 'n03', 'n12'}; _vis, _cr = set(), []
for _x in sorted(_man, key=lambda x: (x['autor'].lower(), x['titulo'].lower())):
    if _x['id'] in _fuera or _x['fuente'] in _vis: continue
    assert _x['id'][0] in 'af' or (O / 'real' / (_x['id'] + '.glb')).is_file(), _x['id']
    _vis.add(_x['fuente']); _cr.append(f'<li><a href="{html.escape(_x["fuente"])}" target="_blank" rel="noopener">{html.escape(_x["titulo"])}</a>, de {html.escape(_x["autor"])}. {html.escape(_x["licencia"])}</li>')
tras(H, "<li><b>Zorro.</b> PixelMannequin, adaptado por @tomkranis (glTF Sample Models), licencia CC BY 4.0.</li>\n", """          <li><b>Protagonistas, zombis, gente y animales de granja.</b> Microsoft Rocketbox Avatar Library, © Microsoft Corporation, licencia MIT. Movimientos: Rocketbox y propios.</li>
          <li><b>Carros, edificios, armas, objetos y animales salvajes.</b> """ + str(len(_cr)) + """ modelos de otros autores, modificados para el juego (tamaño, texturas y daño). <details><summary>Ver la lista completa</summary><ul>""" + ''.join(_cr) + """</ul></details></li>
          <li><b>Compresión.</b> Basis Universal (Apache 2.0) y meshoptimizer (MIT).</li>
""")
cambia(H, "\n/* ---------- primer arranque", "\n.creditos details{margin-top:6px}.creditos summary{cursor:pointer;color:#ffb066;padding:8px 0;touch-action:manipulation}.creditos details ul{list-style:none;display:grid;gap:6px;padding:4px 0 8px;overflow-wrap:anywhere}.creditos a{color:#ece6da}\n/* ---------- primer arranque")
