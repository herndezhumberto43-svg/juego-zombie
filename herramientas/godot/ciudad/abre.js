// abre el juego original en un navegador sin pantalla y deja la página lista para sacarle el mapa. No cambia nada del juego: los archivos se sirven desde el repositorio.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const B = '/home/user/juego-zombie/juego', T = { html: 'text/html', js: 'text/javascript', json: 'application/json', jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp', wasm: 'application/wasm', glb: 'model/gltf-binary', webmanifest: 'application/manifest+json', mp3: 'audio/mpeg' };
// cambios solo en memoria, para poder leer lo que el juego arma: lista de modelos puestos, opciones de cada superficie y qué archivo agregó cada cosa
const CAMBIA = {
  'real.js': s => s + '\nexport const _todos = TODOS;\n',
  'piel.js': s => s.replace('mat.userData.piel = 1;', 'mat.userData.piel = 1; mat.userData.op = o;'),
  'terrain.js': s => s.replace('if (ch.needBatch) batch', 'if (!window._SUELTO && ch.needBatch) batch').replace('const j = MT.job(ch, x0, z0)', 'const j = window._SUELTO && !window._NA ? null : MT.job(ch, x0, z0)').replace('function batch(ch, from) {', 'function batch(ch, from) { if (window._NA) return;').replace('function beast(ch, kind, x, z, opt) { if (inWater(x, z)) return null;', 'export const _BICHOS = []; function beast(ch, kind, x, z, opt) { if (inWater(x, z)) return null; _BICHOS.push([kind, x, z, opt]);').replace('function item(kind, x, z, y = null) {', 'export const _COSAS = []; function item(kind, x, z, y = null) { _COSAS.push([kind, x, y ?? heightAt(x, z), z]);')
    + '\nexport const _pon = f => { hooks = f(hooks); };\nexport const _T = { build: (a, b) => { const c = buildChunk(a, b); if (c.job) { while (!c.job.next().done); c.job = null; } return c; }, suelta: disposeChunk, chunks, SEGS, GAS, PADS, CULV, FLATS, forestDensity, groundColor, desK, farmK, fieldsNear, roadLevel, roadNear, bridgeB, onPad, inTown, sstep, TG, TREES, M, mats: { terrainMat, roadMat, dirtMat, leafMat, barkMat, rockMat, weedMat, cropMats, waterMat }, POIS, RANCHES, ROADS, zoneName, dangerAt };\n',
  'metro.js': s => s.replace('constructor(cell = false) { this.p = [];', 'constructor(cell = false) { this.z = []; this.p = [];').replace('  quad(a, b, c, d, uv, col, cell) {', '  quad(a, b, c, d, uv, col, cell) { if (!this.en) this.z.push(this.i.length / 3);').replace('down = false) { // polígono', 'down = false) { this.z.push(this.i.length / 3); // polígono').replace('  geo(g, m4, col) {', '  geo(g, m4, col) { this.z.push(this.i.length / 3);')
    .replace('ts = 0, sides = 63) {', 'ts = 0, sides = 63) { this.z.push(this.i.length / 3); this.en = 1;').replace("U(w, d), col);\n  }\n  mesh(", "U(w, d), col); this.en = 0;\n  }\n  mesh(").replace('g.computeBoundingSphere();\n    const m = new THREE.Mesh(g, mat);', 'g.computeBoundingSphere(); g.userData.z = this.z;\n    const m = new THREE.Mesh(g, mat);')
    + '\nexport const _N = { suburbs, plan, AVE, STR, NS, base, SUBST, STUBS, PARK, cellUV, LUM, CIRC, GV };\n',
  'search.js': s => s + '\nexport const _spots = () => (typeof spots !== "undefined" ? spots : null);\n',
  'main.js': s => s.replace('const scene = new THREE.Scene();', `const scene = new THREE.Scene(); { const a0 = scene.add; scene.add = function (...L) { const q = (new Error().stack.split('\\n').slice(2).find(l => !/three\\./.test(l)) || '').match(/js\\/(\\w+)\\.js[^:]*:(\\d+)/); for (const o of L) if (o) o.userData.de = q ? q[1] + ':' + q[2] : '?'; return a0.apply(this, L); }; }`),
};
const SAL = process.env.SAL || path.join(__dirname, 'datos'); fs.mkdirSync(SAL, { recursive: true });
exports.abre = async (puerto, tope) => {
  const t0 = Date.now(), log = (...a) => console.log(((Date.now() - t0) / 1000).toFixed(1) + 's', ...a);
  const srv = http.createServer((q, r) => { if (q.method === 'PUT') { const n = path.basename(q.url), w = fs.createWriteStream(path.join(SAL, n)); q.pipe(w); w.on('finish', () => { r.writeHead(200); r.end('ok'); }); return; } const p = decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/juego\//, '/'), f = path.normalize(B + (p === '/' ? '/index.html' : p)); if (!f.startsWith(B) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } const h = { 'content-type': T[f.split('.').pop()] || 'application/octet-stream', 'cache-control': 'no-store' }, a = CAMBIA[path.basename(f)]; r.writeHead(200, h); if (a) { const t = fs.readFileSync(f, 'utf8'), n = a(t); if (n === t) console.log('SIN CAMBIO', f); r.end(n); } else fs.createReadStream(f).pipe(r); });
  await new Promise(r => srv.listen(puerto, '127.0.0.1', r));
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--js-flags=--max-old-space-size=6000'] }); const c = await b.newContext({ viewport: { width: 320, height: 180 }, serviceWorkers: 'block' });
  const p = await c.newPage(); p.on('pageerror', e => log('ERROR', e.message.slice(0, 300)));
  setTimeout(async () => { log('TIEMPO'); await b.close(); process.exit(1); }, tope * 1000);
  await p.goto(`http://localhost:${puerto}/juego/`, { waitUntil: 'load', timeout: 60000 }); const g = await p.waitForSelector('#prGo', { timeout: 8000 }).catch(() => null); if (g) await g.click();
  await p.waitForFunction(() => !!window.GAME && GAME.RE.RE.listo, null, { timeout: 90000 }); log('juego listo');
  await p.evaluate(() => { window.requestAnimationFrame = () => 0; }); // ya no dibuja: todo el tiempo es para sacar datos
  return { p, log, fin: async () => { await b.close(); process.exit(0); } };
};
