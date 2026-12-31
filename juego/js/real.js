// Modelos fijos (carros, edificios, muebles, cosas): se dibujan juntos por modelo, con tres niveles de detalle según la distancia.
// La versión lejana de todos queda cargada; la textura fina solo se carga de lo que está cerca y se suelta al alejarse.
import * as THREE from 'three';
import { baja, preparaCargador, CAL } from './modelos.js';
export const RE = { listo: false, det: 1, sombra: 62, tope: 110e6, uso: 0, tri: 0, dib: 0 };
const MOD = new Map(), TODOS = new Set(), COLA = [], VIVOS = new Set(); let ESC = null, REN = null, GL = null, GR = null, activos = [], sucio = true, px = 1e9, pz = 1e9, turno = 0, reloj = 0;
const td = new TextDecoder(), te = new TextEncoder(), _m = new THREE.Matrix4(), _v = new THREE.Vector3(), _f = new THREE.Frustum(), _s = new THREE.Sphere(), _c = new THREE.Color(), BL = new THREE.Color(1, 1, 1);

// arma un GLB que solo pide las piezas cercanas (S0/C0/G0) o las lejanas: así no se cargan texturas que no se usan
function parte(buf, cerca) {
  const dv = new DataView(buf), nj = dv.getUint32(12, true), j = JSON.parse(td.decode(new Uint8Array(buf, 20, nj))), bin = new Uint8Array(buf, 20 + nj), sc = j.scenes[0];
  sc.nodes = j.nodes.map((n, i) => i).filter(i => j.nodes[i].mesh !== undefined && (cerca === null || /^[SCG]0_/.test(j.nodes[i].name) === cerca)); let t = te.encode(JSON.stringify(j)); const p = (4 - t.length % 4) % 4, o = new Uint8Array(20 + t.length + p + bin.length), d2 = new DataView(o.buffer);
  d2.setUint32(0, 0x46546C67, true); d2.setUint32(4, 2, true); d2.setUint32(8, o.length, true); d2.setUint32(12, t.length + p, true); d2.setUint32(16, 0x4E4F534A, true); o.set(t, 20); o.fill(32, 20 + t.length, 20 + t.length + p); o.set(bin, 20 + t.length + p); return { buf: o.buffer, j };
}
const matsDe = m => Array.isArray(m) ? m : [m], TX = ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap', 'alphaMap'];
const pesoT = t => (t.mipmaps || []).reduce((a, m) => a + (m.data?.byteLength || 0), 0);
const MAXT = [512, 1024, 2048][CAL]; function recorta(t) { const M = t.mipmaps; if (!t.isCompressedTexture || !M) return; while (M.length > 1 && Math.max(M[0].width, M[0].height) > MAXT) M.shift(); t.image = { width: M[0].width, height: M[0].height }; }
// al subirla a la tarjeta gráfica ya no hace falta la copia en memoria
export function sueltaCopia(t) { t.onUpdate = () => { for (const m of t.mipmaps || []) if (m.data) m.data = null; t.onUpdate = null; }; }
export function sueltaGeo(g) { if (!g.boundingSphere) g.computeBoundingSphere(); if (!g.boundingBox) g.computeBoundingBox(); const f = function () { this.array = null; }; for (const a of [...Object.values(g.attributes), g.index]) if (a) (a.isInterleavedBufferAttribute ? a.data : a).onUpload?.(f); }
// pintura: solo se colorea la lámina (por vértice de cerca, por textura de lejos)
function pintable(m, cerca) {
  m.onBeforeCompile = s => {
    if (cerca) { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float _paint; varying float vPt;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPt = _paint;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vPt;'); }
    s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', `#ifdef USE_INSTANCING_COLOR\n#endif\n#if defined( USE_COLOR )\ndiffuseColor.rgb *= mix(vec3(1.), vColor, ${cerca ? 'vPt' : 'diffuseColor.a'});\n#endif`);
  }; m.customProgramCacheKey = () => 'pint' + (cerca ? 1 : 0);
}
async function carga(M, cerca) {
  const b = await baja(M.id + '.glb', null, null, true), P = parte(b, M.junto ? null : cerca), g = await GL.parseAsync(P.buf, ''); const L = [], tx = new Set(); let bytes = 0; const tint = P.j.meshes.some(m => m.primitives.some(p => '_PAINT' in p.attributes)); M.tint = tint; M.off ||= P.j.scenes[0].extras?.off || [[0, 0, 0]];
  g.scene.updateMatrixWorld(true); g.scene.traverse(o => { if (!o.isMesh) return; let nm = o.name, q = o; while (q && !/^[SCG]\d_\d/.test(nm)) { q = q.parent; nm = q?.name || ''; } const k = /^([SCG])(\d)_(\d+)/.exec(nm); if (!k) return; const m = o.material; M.N ||= o.matrixWorld.clone();
    if (!m.userData.ya) { m.userData.ya = 1; if (k[1] === 'G') { m.transparent = true; m.depthWrite = false; } if (tint && (o.geometry.attributes._paint || m.name === 'f')) pintable(m, !!o.geometry.attributes._paint); M.ajusta?.(m); for (const t of TX) if (m[t]) { tx.add(m[t]); m[t].anisotropy = 2; } }
    if (!o.geometry.attributes.normal) o.geometry.computeVertexNormals(); sueltaGeo(o.geometry); bytes += 4e5; L.push({ t: k[1], l: +k[2], p: +k[3], geo: o.geometry, mat: m }); });
  for (const t of tx) { recorta(t); bytes += pesoT(t); sueltaCopia(t); COLA.push(t); } return { L, tx: [...tx], bytes };
}
function mete(M, D) { // reparte las mallas por pieza y nivel
  for (const x of D.L) { const z = (M.pz[x.p] ||= { lod: [[], [], []], c: null, r: 0 }); z.lod[x.l].push(x); }
  if (!M.medido) { M.medido = 1; M.pz.forEach(z => { const bb = new THREE.Box3(); for (const x of z.lod.flat()) bb.union(x.geo.boundingBox.clone().applyMatrix4(M.N)); const s = bb.getBoundingSphere(new THREE.Sphere()); z.bb = bb; z.c = s.center; z.r = s.radius; }); }
}
export async function prepara(renderer, escena, ids, av) {
  REN = renderer; ESC = escena; GL = preparaCargador(renderer); GR = new THREE.Group(); GR.name = 'reales'; escena.add(GR); let i = 0, n = 0;
  await Promise.all([0, 1, 2, 3].map(async () => { while (i < ids.length) { const id = ids[i++]; try { const M = { id, pz: [], near: null, st: 0, uso: 0, ajusta: AJ[id], junto: JUNTO.has(id), baldes: new Map() }; mete(M, await carga(M, false)); MOD.set(id, M); } catch (e) { console.warn('modelo', id, e?.message || e); } av?.(++n, ids.length); } }));
  while (COLA.length) { REN.initTexture(COLA.shift()); if (COLA.length % 12 === 0) await new Promise(r => setTimeout(r)); } RE.listo = true;
}
// modelos cuya versión cercana y lejana usan la misma textura
const JUNTO = new Set(['n06', 'n07', 'n08', 'o16', 'o20']), AJ = { n07: m => m.color.setRGB(1.9, 1.95, 1.7) }, FIJO = { o16: [0, 0, 0], n07: [0, 1, 1] };
// malla lejana (ligera) de una pieza, para quien la quiera repetir por su cuenta (pasto de la ciudad)
export const cruda = (id, p, l = 2) => { const M = MOD.get(id), x = M?.pz[p]?.lod[l][0]; return x ? { geo: x.geo, mat: x.mat, N: M.N } : null; };
export const hay = id => MOD.has(id), medida = (id, p = 0) => MOD.get(id)?.pz[p]?.bb, piezas = id => MOD.get(id)?.pz.length || 0, sep = id => MOD.get(id)?.off;

// ---- colocar y quitar
export function pon(id, p, m4, o = {}) {
  const M = MOD.get(id), z = M?.pz[p]; if (!z) return null; const h = { M, z, p, loc: m4.clone(), m: m4.clone(), c: new THREE.Vector3(), r: 1, col: o.col == null ? null : new THREE.Color(o.col), q: o.quemado ? 1 : 0, padre: o.padre || null, din: !!o.din, dmax: 0, en: !o.padre, nac: reloj, d: 0, l: -1, sombra: o.sombra !== false };
  h.esc = Math.max(_v.setFromMatrixColumn(h.loc, 0).length(), _v.setFromMatrixColumn(h.loc, 1).length(), _v.setFromMatrixColumn(h.loc, 2).length()); h.r = z.r * h.esc; h.dmax = o.dmax || Math.max(28, 14 + 80 * h.r); if (!h.padre) lugar(h); TODOS.add(h); if (h.din) VIVOS.add(h); sucio = true; return h;
}
function lugar(h) { h.c.copy(h.z.c).applyMatrix4(h.m); }
export function mueve(h, m4) { h.loc.copy(m4); if (!h.padre) { h.m.copy(m4); lugar(h); } else h.en = false; sucio = true; }
export function ata(h, g) { h.padre = g; h.en = false; h.visto = 0; h.nac = reloj; sucio = true; }
export function pinta(h, col) { h.col = new THREE.Color(col); sucio = true; }
export function quita(h) { if (!h) return; TODOS.delete(h); VIVOS.delete(h); sucio = true; }
function atado(o) { let v = true; for (; o; o = o.parent) { if (o === ESC) return v ? 2 : 1; if (!o.visible) v = false; } return 0; }
function sigue(h) { const a = atado(h.padre); if (!a) { if (h.visto || reloj - h.nac > 25) quita(h); return false; } h.visto = 1; if (a < 2) return false; if (!h.en || h.din) { h.padre.updateWorldMatrix(true, false); h.m.multiplyMatrices(h.padre.matrixWorld, h.loc); lugar(h); h.en = true; } return true; }

// ---- un balde por modelo+pieza+nivel: comparte la lista de posiciones entre sus mallas
function balde(M, p, l, q, s) {
  const k = p * 100 + l * 10 + q * 2 + (s ? 1 : 0); let B = M.baldes.get(k); const src = M.pz[p].lod[l]; if (B && B.ver === src.length && src.length) return B;
  if (!B) M.baldes.set(k, B = { n: 0, cap: 0, ims: [], M, l, q, s, ver: 0 }); for (const im of B.ims) GR.remove(im); B.ims = []; B.ver = src.length; if (!B.cap) crece(B, 4);
  for (const x of src) { if (s && x.t === 'G') continue; const im = new THREE.InstancedMesh(x.geo, q ? quemado(x.mat) : x.mat, 1); im.instanceMatrix = B.im; if (B.ic) im.instanceColor = B.ic; im.frustumCulled = false; im.matrixAutoUpdate = false; im.count = 0; im.receiveShadow = !s; im.castShadow = !!s; if (x.t === 'G') im.renderOrder = 2;
    if (s) { im.onBeforeShadow = () => { im.count = B.n; }; im.onAfterShadow = () => {}; im.onBeforeRender = () => { im.count = 0; }; } GR.add(im); B.ims.push(im); }
  return B;
}
function crece(B, n) { const a = new Float32Array(n * 16); if (B.im) a.set(B.im.array); B.im = new THREE.InstancedBufferAttribute(a, 16); B.im.setUsage(THREE.DynamicDrawUsage); if (B.M.tint && !B.q && !B.s) { const c = new Float32Array(n * 3).fill(1); if (B.ic) c.set(B.ic.array); B.ic = new THREE.InstancedBufferAttribute(c, 3); B.ic.setUsage(THREE.DynamicDrawUsage); } B.cap = n; for (const im of B.ims) { im.instanceMatrix = B.im; if (B.ic) im.instanceColor = B.ic; } }
const QM = new Map(); function quemado(m) { let q = QM.get(m); if (!q) { q = m.clone(); q.onBeforeCompile = m.onBeforeCompile; q.color.setRGB(.11, .095, .085); q.roughness = 1; q.metalness = 0; q.envMapIntensity = .3; QM.set(m, q); } return q; }
function escribe(B, h) { if (B.n >= B.cap) crece(B, B.cap * 2); const a = B.im.array, o = B.n * 16, e = h.m.elements, N = B.M.N.elements; _m.multiplyMatrices(h.m, B.M.N); a.set(_m.elements, o); if (B.ic) { const c = h.col || BL, k = B.n * 3; B.ic.array[k] = c.r; B.ic.array[k + 1] = c.g; B.ic.array[k + 2] = c.b; } B.n++; }
let usados = new Set(), antes = new Set();
const _cp = new THREE.Vector3(), _pm = new THREE.Matrix4(), _uP = new THREE.Vector3(1e9, 0, 0), _uQ = new THREE.Quaternion(); let uFov = 0;
export function cuadro(cam, dt) {
  if (!RE.listo) return; reloj += dt; turno++; for (let i = 0; i < 1 && COLA.length; i++) REN.initTexture(COLA.shift());
  const cp = cam.getWorldPosition(_cp), D = RE.det; if (sucio || Math.abs(cp.x - px) > 5 || Math.abs(cp.z - pz) > 5 || turno % 45 === 0) { px = cp.x; pz = cp.z; activos.length = 0; for (const h of TODOS) { if (h.padre && !sigue(h)) continue; const dx = h.c.x - px, dz = h.c.z - pz, t = h.dmax * (h.r > 4 ? 1 : D) + h.r + 7; if (dx * dx + dz * dz < t * t) activos.push(h); } sucio = false; uFov = 0; }
  let vivo = false; for (const h of VIVOS) if (sigue(h)) vivo = true; cam.updateMatrixWorld(); if (!vivo && !RE.cambio && uFov === cam.fov * cam.aspect && _uP.distanceToSquared(cp) < 4e-4 && Math.abs(_uQ.dot(cam.quaternion)) > .999999) return; uFov = cam.fov * cam.aspect; _uP.copy(cp); _uQ.copy(cam.quaternion); RE.cambio = false;
  _f.setFromProjectionMatrix(_pm.multiplyMatrices(cam.projectionMatrix, _pm.copy(cam.matrixWorld).invert())); [usados, antes] = [antes, usados]; for (const B of usados) B.n = 0; usados.clear(); for (const B of antes) B.n = 0; RE.dib = 0;
  for (const h of activos) {
    const d = Math.max(0, cp.distanceTo(h.c) - h.r * .5), r = h.r, fj = FIJO[h.M.id]; if (d > h.dmax * (r > 4 ? 1 : D)) { h.l = -1; continue; } const d0 = Math.min(66, 5 + 6.5 * r) * D, d1 = Math.min(190, 14 + 18 * r) * D, k = h.l < 0 ? 1 : h.l === 0 ? 1.12 : 1; let l = d < d0 * k ? 0 : d < d1 * (h.l === 1 ? 1.1 : 1) ? 1 : 2; h.l = l;
    if (h.sombra && d < RE.sombra) { const B = balde(h.M, h.p, h.z.lod[1].length ? 1 : 2, 0, true); if (!usados.has(B)) { B.n = 0; usados.add(B); } escribe(B, h); }
    _s.center.copy(h.c); _s.radius = r * 1.05; if (!_f.intersectsSphere(_s)) continue; if (l === 0) { h.M.uso = reloj; if (!cercano(h.M)) l = 1; } if (fj) l = fj[l]; if (!h.z.lod[l].length) l = h.z.lod[1].length ? 1 : 2; const B = balde(h.M, h.p, l, h.q, false); if (!usados.has(B)) { B.n = 0; usados.add(B); } escribe(B, h); RE.dib++;
  }
  for (const B of antes) if (!usados.has(B)) for (const im of B.ims) { im.count = 0; im.visible = false; }
  for (const B of usados) { B.im.clearUpdateRanges(); B.im.addUpdateRange(0, B.n * 16); B.im.needsUpdate = true; if (B.ic) { B.ic.clearUpdateRanges(); B.ic.addUpdateRange(0, B.n * 3); B.ic.needsUpdate = true; } for (const im of B.ims) { im.visible = B.n > 0; if (!B.s) im.count = B.n; } }
  if (turno % 60 === 0) limpia();
}
// ---- textura y malla finas: se piden al acercarse
let cargando = 0;
function cercano(M) {
  if (M.junto || M.st === 3) return true; if (M.st === 2) { if (M.near.tx.some(t => COLA.includes(t))) return false; mete(M, M.near); M.st = 3; RE.cambio = true; return true; }
  if (M.st === 0 && cargando < 2) { M.st = 1; cargando++; carga(M, true).then(D => { M.near = D; M.st = 2; RE.uso += D.bytes; RE.cambio = true; }, e => { console.warn('cerca', M.id, e?.message || e); M.st = -1; }).finally(() => cargando--); } return false;
}
function limpia() {
  if (RE.uso < RE.tope) return; const L = [...MOD.values()].filter(M => M.st === 3 && reloj - M.uso > 3).sort((a, b) => a.uso - b.uso);
  for (const M of L) { if (RE.uso < RE.tope * .85) break; const D = M.near; for (const [k, B] of M.baldes) if (B.l === 0) { for (const im of B.ims) GR.remove(im); usados.delete(B); antes.delete(B); M.baldes.delete(k); } M.pz.forEach(z => { z.lod[0] = []; }); for (const x of D.L) { x.geo.dispose(); QM.get(x.mat)?.dispose(); QM.delete(x.mat); x.mat.dispose(); } D.tx.forEach(t => t.dispose()); RE.uso -= D.bytes; M.near = null; M.st = 0; }
}
export const _dbg = () => ({ n: TODOS.size, act: activos.length, mod: MOD.size, cerca: [...MOD.values()].filter(M => M.st === 3).map(M => M.id), uso: Math.round(RE.uso / 1e6), cola: COLA.length });
