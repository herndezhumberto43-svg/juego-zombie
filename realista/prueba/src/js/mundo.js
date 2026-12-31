// Pone los modelos del catálogo en los lugares de siempre: mismos sitios, mismos choques, mismo botín.
// Todo se elige según la posición (az), nunca con el azar del juego: el mapa y las partidas guardadas no cambian.
import * as THREE from 'three';
import * as RE from './real.js';
import * as V from './vehicles.js';
import { CAJAS } from './cajas.js';
import { addBox, addBoxDyn, colliders } from './util.js';
const serie = (p, a, b) => Array.from({ length: b - a + 1 }, (_, i) => p + String(a + i).padStart(2, '0'));
export const IDS = [...serie('e', 1, 24), ...serie('v', 1, 21), ...serie('c', 1, 18), ...serie('o', 1, 36), ...serie('n', 4, 11)];
export const E = { mudo: false, ciudad: null }; // mudo: se está armando algo que ya tiene su modelo (los números al azar se gastan igual, pero no se dibuja)
export const listo = () => RE.RE.listo;
export function empieza(scene) { E.ciudad = new THREE.Group(); E.ciudad.name = 'ciudad-real'; scene.add(E.ciudad); }
// azar fijo por lugar
export function az(x, z, s = 0) { let h = Math.imul(Math.round(x * 10) | 0, 73856093) ^ Math.imul(Math.round(z * 10) | 0, 19349663) ^ Math.imul(s + 1, 83492791); h = Math.imul(h ^ (h >>> 15), 2246822519); h = Math.imul(h ^ (h >>> 13), 3266489917); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
const de = (L, h) => L[Math.min(L.length - 1, Math.floor(h * L.length))], PI = Math.PI;
const _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _e = new THREE.Euler();
export function M4(x, y, z, ry = 0, s = 1, rx = 0, rz = 0) { _q.setFromEuler(_e.set(rx, ry, rz, 'YXZ')); if (typeof s === 'number') _s.setScalar(s); else _s.set(s[0], s[1], s[2]); return new THREE.Matrix4().compose(_p.set(x, y, z), _q, _s); }
const gira = (x, z, ry, lx, lz) => { const c = Math.cos(ry), s = Math.sin(ry); return [x + lx * c + lz * s, z - lx * s + lz * c]; };
// coloca un modelo; padre: grupo al que pertenece (por defecto la ciudad)
export function pon(id, p, x, y, z, ry = 0, s = 1, o = {}) { return RE.pon(id, p, M4(x, y, z, ry, s, o.rx || 0, o.rz || 0), { padre: E.ciudad, ...o }); }
export const mide = (id, p = 0) => { const b = RE.medida(id, p); return b ? [b.max.x - b.min.x, b.max.y - b.min.y, b.max.z - b.min.z] : null; };

// ---------------------------------------------------------------- vehículos
const SANO = { sedan: ['v01', 'v02', 'v03'], hatch: ['v02', 'v03', 'v01'], taxi: ['v02'], suv: ['v08', 'v09'], pickup: ['v06', 'v07'], van: ['v10', 'v10', 'v14'], police: ['v04', 'v05'], amb: ['v11'], truck: ['v12', 'v14', 'v15'], bus: ['v16', 'v17'], army: ['v13', 'v13', 'v19'] };
const CHOCADO = { sedan: ['c01'], hatch: ['c01'], pickup: ['c03'], van: ['c05'], police: ['c02'], amb: ['c04'], bus: ['c06'] };
const VIEJOS = ['c08', 'c11', 'c14', 'c16', 'c17', 'c09/0', 'c09/1', 'c09/2', 'c10/0', 'c10/1', 'c10/2'];
const QUEMADO = { sedan: VIEJOS, hatch: VIEJOS, taxi: VIEJOS, suv: ['c12'], pickup: ['c15'], van: ['c12', 'c13'], bus: ['c06'], police: ['c07/0'] };
const GIRO = { 'c07/0': PI / 2 };
// o: {burnt, flip, broken, door, col}; h: azar 0..1 fijo del carro
export function elige(t, h, o = {}) {
  const h2 = (h * 97.13) % 1, h3 = (h * 911.7) % 1; let k = null;
  if (!o.flip) { if (o.burnt) k = QUEMADO[t] && de(QUEMADO[t], h2); else if (o.broken && h3 < .6) k = CHOCADO[t] && de(CHOCADO[t], h2); else if (!o.din && (t === 'sedan' || t === 'hatch') && !o.door) k = h3 < .035 ? 'c18' : h3 < .13 ? de(['c11', 'c16', 'c17', 'c08'], h2) : null; else if (!o.din && t === 'van' && h3 < .15) k = 'c13'; }
  const viejo = !!k; k ||= de(SANO[t] || SANO.sedan, h2); const [id, p0] = k.split('/'), p = +(p0 || 0), m = mide(id, p); if (!m) return null;
  const v = V.vsize(t), giro = GIRO[k] || 0, L = giro ? m[2] : m[0], W = giro ? m[0] : m[2], esc = Math.min(t === 'truck' || t === 'bus' ? 1.2 : 1.06, Math.max(.86, (v.L + .12) / L));
  return { id, p, esc, giro, L: L * esc, W: W * esc, H: m[1] * esc, viejo, q: !!o.burnt && (!viejo || k[0] === 'c' && h3 < .7), col: viejo ? null : t === 'taxi' ? 0xe0aa18 : o.col };
}
const alza = (c, flip) => flip === 1 ? c.H + .02 : flip === 2 ? c.W / 2 : 0;
// carro fijo de la ciudad; regresa false si no hay modelo
export function carro(c) {
  if (!listo()) return false; const k = elige(c.t, az(c.x, c.z), c); if (!k) return false; const y = c.y || 0;
  const m = M4(c.x, y + alza(k, c.flip), c.z, c.ry, 1, (c.roll || 0) + (c.flip === 1 ? PI : c.flip === 2 ? PI / 2 : 0), c.pitch || 0); if (k.giro || k.esc !== 1) m.multiply(M4(0, 0, 0, k.giro, k.esc));
  RE.pon(k.id, k.p, m, { padre: E.ciudad, col: k.col, quemado: k.q }); const b = cajaCarro(k, c.x, c.z, c.ry, c.flip), i = addBox(b.x0, b.x1, b.z0, b.z1, y + b.h); if (y > .01) colliders[i].b = y - .2; return true;
}
export function cajaCarro(k, x, z, ry, flip) { const ca = Math.abs(Math.cos(ry)), sa = Math.abs(Math.sin(ry)), hl = k.L / 2 - .05, hw = (flip === 2 ? k.H : k.W) / 2 - .03; return { x0: x - hl * ca - hw * sa, x1: x + hl * ca + hw * sa, z0: z - hl * sa - hw * ca, z1: z + hl * sa + hw * ca, h: flip === 2 ? k.W : k.H * .96 }; }
// carro suelto como grupo (campo y carros que se manejan): el juego ya calculó la altura con las medidas de antes, aquí se compensa
let nSem = 0;
export function grupoCarro(t, color, o = {}) {
  if (!listo()) return null; const s = o.sem ?? nSem++, h = typeof s === 'string' ? az([...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 99991, 7), s.length) : s, k = elige(t, h, { ...o, col: color }); if (!k) return null;
  const v = V.vsize(t), g = new THREE.Group(), dy = o.flip === 1 ? v.H - k.H : o.burnt && !o.flip ? .18 : 0, dz = o.flip === 2 ? v.W / 2 - k.W / 2 : 0;
  g.userData.re = RE.pon(k.id, k.p, M4(0, dy, dz, k.giro, k.esc), { padre: g, col: k.col, din: !!o.din, quemado: k.q }); g.userData.k = k; return g;
}
export const pintaCarro = (g, col) => { const h = g.userData.re; if (h) RE.pinta(h, col); return !!h; };
// carros de los túneles y calles de Nueva Aurora: van dentro del grupo de su cuadro
export function carroEn(padre, c, y, col) { if (!listo()) return false; const k = elige(c.t, az(c.x, c.z), { burnt: c.burnt, flip: c.flip, broken: az(c.x, c.z, 3) < .2, col }); if (!k) return false; const ry = c.ry - PI / 2, m = M4(c.x, y + alza(k, c.flip), c.z, ry, 1, c.flip === 1 ? PI : c.flip === 2 ? PI / 2 : 0); m.multiply(M4(0, 0, 0, k.giro, k.esc)); RE.pon(k.id, k.p, m, { padre, col: k.col, quemado: k.q }); return true; }

// ---------------------------------------------------------------- muebles y cosas: geometría de antes -> modelo
const TAB = new Map(), POR = new Map(); // por geometría o por nombre de pieza
const D_IN = 30, _m = new THREE.Matrix4(), QUITA = () => true;
const sit = (id, p, L, o = {}) => (m, padre) => { const h = RE.pon(id, p, _m.multiplyMatrices(m, L), { padre, ...o }); return h || true; };
export function registra(G) { // muebles compartidos (G de world.js)
  TAB.set(G.sofa, sit('o11', 0, M4(0, 0, 0, PI / 2, [1.16, 1.18, 1.1]), { dmax: D_IN }));
  TAB.set(G.bedframe, (m, padre) => [-.44, .44].map(x => RE.pon('o10', 0, _m.multiplyMatrices(m, M4(x, 0, .02, 0, [.96, .92, 1.04])), { padre, dmax: D_IN })));
  const sube = m => { m.elements[13] += .16; return false; }; TAB.set(G.mattress, sube); TAB.set(G.blanket, sube);
  TAB.set(G.shelf, sit('o13', 0, M4(0, 0, 0, -PI / 2), { dmax: D_IN }));
  TAB.set(G.stove, sit('o14', 0, M4(0, 0, .07, 0, [1.22, 1.1, 1.06]), { dmax: D_IN }));
  TAB.set(G.fridge, sit('o15', 0, M4(0, 0, 0, PI / 2, [.74, 1.12, .78]), { dmax: D_IN }));
  TAB.set(G.toolbox, sit('o24', 0, M4(0, 0, 0, 0, 1.15), { dmax: D_IN }));
  TAB.set(G.dumpster, sit('o30', 0, M4(0, 0, 0)));
}
// piezas sueltas por nombre (calle, oficinas, campamento)
const lugar = m => [m.elements[12], m.elements[14]];
Object.entries({
  books: QUITA, rubble: QUITA,
  odesk: sit('o12', 0, M4(0, 0, 0, PI, [.8, .96, .86]), { dmax: 34 }), cooler: sit('o16', 0, M4(0, 0, 0, 0), { dmax: 40 }),
  barrel: sit('o08', 0, M4(0, 0, 0, 0, [1.02, 1.05, 1.02]), { dmax: 90 }), tire: sit('o35', 0, M4(0, .09, .32, 0, 1, PI / 2).premultiply(M4(0, 0, -.32)), { dmax: 60 }), cart: sit('o31', 0, M4(0, 0, 0, PI / 2), { dmax: 80 }),
  sawTop: m => { const [x, z] = lugar(m); return az(x, z) < .6; },
  saw: (m, padre) => { const [x, z] = lugar(m); return az(x, z) < .6 && (RE.pon('o33', 0, _m.multiplyMatrices(m, M4(0, 0, 0, 0, [1.05, .9, 1])), { padre }) || true); },
  box: (m, padre) => { const [x, z] = lugar(m), h = az(x, z); return h < .3 && (RE.pon('o17', h < .15 ? 0 : 1, _m.multiplyMatrices(m, M4(0, 0, 0, 0, h < .15 ? .85 : .7)), { padre, dmax: 60 }) || true); },
  bike: (m, padre) => { const [x, z] = lugar(m), h = az(x, z); if (h > .4) return false; const e = m.elements, ry = Math.atan2(-e[2], e[0]); RE.pon('v18', 0, M4(x, 0, z, ry), { padre }); addBox(x - .5, x + .5, z - .5, z + .5, 1); return true; },
}).forEach(([k, f]) => POR.set(k, f));
// lo llama Parts.add y lazyAdd; true = ya quedó el modelo (no poner la pieza de antes)
export function cambia(key, geo, m, padre, lista) {
  if (E.mudo) return true; if (!listo()) return false; const f = TAB.get(geo) || POR.get(key); if (!f) return false;
  const r = f(m, padre === undefined ? E.ciudad : padre); if (!r) return false; if (lista) for (const h of [r].flat()) if (h !== true) lista.push(h); return true;
}
// pasa lo colocado a un grupo que se prende y apaga (cerca, provisiones…)
export function ata(lista, g) { for (const h of lista || []) if (h) RE.ata(h, g); }
export function escombro(x, z, ry) { if (listo()) pon('e24', 0, x, 0, z, ry, [.58, .62, .6], { dmax: 160 }); }

// ---------------------------------------------------------------- edificios
// choques de un modelo girado en múltiplos de 90°; dyn: lista de ids del cuadro (campo) o null (ciudad)
export function cajas(id, p, x, z, ry, s, y = 0, dyn = null, off = [0, 0, 0]) {
  const [sx, sy, sz] = typeof s === 'number' ? [s, s, s] : s; for (const [a, b, c, d, h] of CAJAS[id]?.[p] || []) { const [x0, z0] = gira(x, z, ry, (a + off[0]) * sx, (c + off[2]) * sz), [x1, z1] = gira(x, z, ry, (b + off[0]) * sx, (d + off[2]) * sz); if (dyn) dyn.push(addBoxDyn(x0, x1, z0, z1, y + h * sy, y - 1.5)); else addBox(x0, x1, z0, z1, y + h * sy); }
}
export function edif(id, x, z, ry, s = 1, o = {}) { const n = RE.piezas(id), sp = RE.sep(id) || []; for (let p = 0; p < n; p++) { const f = sp[p] || [0, 0, 0]; RE.pon(id, p, M4(x, o.y || 0, z, ry, s).multiply(M4(f[0], f[1], f[2])), { padre: E.ciudad, ...o }); cajas(id, p, x, z, ry, s, o.y || 0, o.dyn || null, f); } }
// manzana de edificios: fila de adelante y fila de atrás; [modelo, giro]
const G5 = ['e05', PI / 2], FILAS = [[G5], [['e19', 0], ['e19', 0], ['e19', 0]], [['e19', 0], ['e04', 0]], [['e04', 0], ['e03', 0]], [['e03', 0], ['e19', 0]], [['e19', 0], ['e04', 0], ['e19', 0]], [['e04', 0], ['e19', 0]], [['e03', 0], ['e04', 0]], [['e01', 0], ['e04', 0]]], SOLOS = ['e02', 'e06', 'e07', 'e08', 'e17', 'e20', 'e02', 'e06'];
const ancho = ([id, r]) => { const m = mide(id); return r ? [m[2], m[0]] : [m[0], m[2]]; };
function fila(F, x, z, ry, W, D, h) { const t = F.reduce((a, f) => a + ancho(f)[0], 0), s = Math.min(1.12, Math.max(.9, W / t)), gap = (W - t * s) / F.length; let u = -W / 2, dm = 0; for (const f of F) { const [w, d] = ancho(f), [px, pz] = gira(x, z, ry, u + gap / 2 + w * s / 2, D / 2 - d * s / 2); edif(f[0], px, pz, ry + f[1], [f[1] ? s : s, s * (.97 + h * .09), s]); u += w * s + gap; dm = Math.max(dm, d * s); } return dm; }
// decide si este lote lleva un edificio del catálogo y lo coloca; regresa su huella o null
export function edificio(x, z, w, d, h, enterable, ry) {
  if (!listo() || enterable || h > 56) return null; const a = az(x, z, 11); if (a > .56) return null; const sw = Math.abs(Math.round(Math.sin(ry))) === 1, W = sw ? d : w, D = sw ? w : d, b = az(x, z, 12), c = az(x, z, 13);
  if (a < .27 || h > 36) { const id = h > 36 ? (b < .6 ? 'e02' : 'e06') : de(SOLOS, b), m = mide(id), s = Math.min(1.08, (W + 1) / m[0], (D + 1) / m[2]); if (s > .72) { edif(id, ...gira(x, z, ry, 0, D / 2 - m[2] * s / 2), ry, s); return { w: sw ? m[2] * s : m[0] * s, d: sw ? m[0] * s : m[2] * s }; } }
  const cab = FILAS.filter(F => F.reduce((q, f) => q + ancho(f)[0], 0) * .9 <= W + .8), F1 = de(cab, b), F2 = de(cab.filter(F => F !== F1), c); fila(F1, x, z, ry, W, D, b); fila(F2, x, z, ry + PI, W, D, c); return { w, d };
}
// botín de un lote con edificio del catálogo: mismas tiradas que el hueco, pero queda en la banqueta de enfrente
export function botin(B, r, SL, WT, SW, F1) {
  const { W, D, x, z, ry } = B, sx0 = -W / 2 + WT + 1, bz0 = -D / 2 + WT, L = []; let n = 0; const at = k => { const [wx, wz] = gira(x, z, ry, -W / 2 + 2 + (n * 3.7 + az(x, z, 5) * 5) % (W - 4), D / 2 + 1.5); n++; L.push({ x: wx, y: .03, z: wz, kind: k }); };
  if (r() < .55) { r.R(-1.2, 1.2); r.R(-D / 2 + 5, D / 2 - 3); at(r.pick(['can', 'water', 'med', 'ammo'])); }
  const nl = r() < .5 ? 1 : 2; for (let i = 0; i < nl; i++) { r.R(0, 1); r.R(.5, 1.1); at(r.pick(['can', 'can', 'water', 'water', 'med', 'ammo'])); }
  if (r() < .35) { const lx = r.R(-W / 2 + 2, -W / 2 + 6), lz = r.R(-1, D / 2 - 2), [wx, wz] = gira(x, z, ry, lx, lz), t = B.top; if (wx < t.x0 - .6 || wx > t.x1 + .6 || wz < t.z0 - .6 || wz > t.z1 + .6) at(r.pick(['ammo', 'water', 'can', 'med'])); }
  B.loot = L; void sx0; void bz0; void SL; void SW; void F1;
}
// casas cerradas de la colonia
const CASAS = ['e11', 'e12', 'e13', 'e14', 'e10', 'e09', 'e11', 'e13'];
export function casa(h) { if (!listo() || !h.locked) return false; const id = de(CASAS, az(h.x, h.z, 21)), m = mide(id), s = 1; edif(id, ...gira(h.x, h.z, h.ry, 0, 7 - m[2] * s / 2), h.ry, s); return true; }
export function cocheras(houses, blocks) { if (!listo()) return; for (const h of houses) { if (!houses.some(o => o.z === h.z && Math.abs(o.x - h.x - 30) < 1) || az(h.x, h.z, 31) > .55) continue; const id = az(h.x, h.z, 32) < .5 ? 'e15' : 'e16', m = mide(id), [x, z] = [h.x + 15, h.z + Math.cos(h.ry) * (6 - m[2] / 2)]; edif(id, x, z, h.ry); blocks.push({ x, z, w: m[0], d: m[2], h: m[1], t: 'h' }); } }

// ---------------------------------------------------------------- campamento (zona segura)
export function carpa(i) { if (!listo()) return null; const g = new THREE.Group(), grande = i % 3 === 1; if (grande) RE.pon('o06', 0, M4(0, 0, -.6, 0, [.62, .74, .44]), { padre: g }); else RE.pon('o05', 0, M4(0, 0, 0, -PI / 2, 1.3), { padre: g }); return g; }
Object.entries({
  sand: (m, padre) => [-.55, .55].flatMap(x => [0, 1].map(k => RE.pon('o04', 0, _m.multiplyMatrices(m, M4(x, k * .42, 0, 0, [1.25, 1, .52])), { padre }))),
  barrier: (m, padre) => [-.75, .75].map((x, i) => RE.pon('o33', 0, _m.multiplyMatrices(m, M4(x, 0, 0, i ? PI : 0, [.97, .95, 1.1])), { padre })),
  gen: sit('o01', 0, M4(0, 0, 0, 0, 1.7)),
  crate: (m, padre) => [0, 1, 2].map(k => RE.pon('o17', 0, _m.multiplyMatrices(m, M4(0, k * .33, (k % 2) * .06, k * .12, [1.2, 1.12, 1.7])), { padre })),
  log: (m, padre) => { const e = m.elements; if (Math.abs(Math.atan2(-e[2], e[0])) > .1) return true; return RE.pon('o07', 0, M4(e[12], 0, e[14], .4, 1), { padre }); },
}).forEach(([k, f]) => POR.set(k, f));

// escombros que se retiran con la misión (se encogen al quitarlos)
export function monton(g, i) { if (!listo()) return false; const o = { padre: g, din: true }; RE.pon('e24', 0, M4(0, 0, 0, i * 1.3, [.62, .7, .66]), o); RE.pon('o35', 0, M4(.9, .14, -.7, i, 1, PI / 2 - .2), o); if (i % 2) RE.pon('o08', 0, M4(-.7, .55, .6, i, 1, 0, 1.35), o); else RE.pon('o15', 0, M4(-.5, .55, .5, i, .8, 1.2), o); return true; }
// objetos para recoger
export function articulo(s, ry) {
  if (!listo()) return null; const g = new THREE.Group(); g.position.set(s.x, s.y, s.z); g.rotation.y = ry; const o = { padre: g, dmax: 45 }, h = az(s.x, s.z);
  if (s.kind === 'can') { const f = RE.sep('o21') || []; for (let p = 0; p < 3; p++) RE.pon('o21', p, M4((f[p]?.[0] || 0) * 2.6, 0, (f[p]?.[2] || 0) * 2.6, 0, 2.6), o); }
  else if (s.kind === 'water') RE.pon('o22', 0, M4(0, 0, 0, 0, 1.15), o); else if (s.kind === 'med') RE.pon(h < .5 ? 'o20' : 'o19', 0, M4(0, 0, 0, 0, .95), o); else if (s.kind === 'ammo') RE.pon('o18', 0, M4(0, 0, 0, 0, 1.25), o); else return null; return g;
}

// ---------------------------------------------------------------- detalles de la ciudad que antes no había (semáforos, máquinas, faroles, cajas de luz)
export function decorado(o) {
  if (!listo()) return; const { shops, offices, lamps, checkpoints, SAFE, PARK, GRID, HALF, ROAD, scene, blocks } = o, S = ROAD / 2 + 1.1, lejos = (x, z, r) => Math.abs(x - SAFE.x) > r || Math.abs(z - SAFE.z) > r, seg = lejosDe(SAFE);
  // semáforos: poste con brazo sobre la calle en dos esquinas de cada cruce
  const po = []; for (let i = -HALF + GRID; i < HALF; i += GRID) for (let j = -HALF + GRID; j < HALF; j += GRID) { if (!lejos(i, j, 60)) continue; for (const [sx, sz, ry] of [[1, 1, 0], [-1, -1, PI]]) { const x = i + sx * S, z = j + sz * S; po.push([x, z, ry]); addBox(x - .14, x + .14, z - .14, z + .14, 5.6); const c = Math.cos(ry); pon('o32', 0, x - 4.4 * c, 4.55, z, ry, 1.15, { dmax: 150 }); pon('o32', 0, x, 2.6, z + .22 * c, ry, .95, { dmax: 110 }); } }
  const pg = new THREE.CylinderGeometry(.09, .13, 5.7, 8).translate(0, 2.85, 0), bg = new THREE.CylinderGeometry(.05, .07, 4.6, 6).rotateZ(PI / 2).translate(-2.3, 5.45, 0), pm = new THREE.MeshStandardMaterial({ color: 0x2b2d2f, roughness: .5, metalness: .7 }), m = new THREE.Matrix4();
  for (const g of [pg, bg]) { const im = new THREE.InstancedMesh(g, pm, po.length); po.forEach(([x, z, ry], i) => im.setMatrixAt(i, m.makeRotationY(ry).setPosition(x, 0, z))); im.castShadow = true; scene.add(im); }
  // máquinas de café afuera de las tiendas y cajas de luz junto a algunos postes
  for (const s of shops) if (az(s.x, s.z) < .7) { const [x, z] = gira(s.x, s.z, s.ry, az(s.x, s.z, 2) < .5 ? 1.65 : -1.65, 7.4); pon('o16', 0, x, 0, z, s.ry); addBox(x - .32, x + .32, z - .32, z + .32, 1.8); }
  for (const L of lamps) { if (L[3] || az(L[0], L[1]) > .16 || !lejos(L[0], L[1], 60)) continue; const h = L[2] === 0, x = L[0] + (h ? -.1 : 1.2), z = L[1] + (h ? 1.2 : .1), ry = h ? -PI / 2 : 0; pon('o36', 0, x, .16, z, ry, 1.15, { dmax: 90 }); addBox(x - .3, x + .3, z - .3, z + .3, 1.4); }
  // faroles del parque
  for (const [ax, az2] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (const d of [16, 27, 38]) { const x = PARK.x + ax * d + (az2 ? 2.7 : 0), z = PARK.z + az2 * d + (ax ? 2.7 : 0); pon('o34', 0, x, 0, z, ax ? 0 : PI / 2, 1.05, { dmax: 160 }); addBox(x - .15, x + .15, z - .15, z + .15, 3.9); }
  // retenes: costales, cajas de munición y un generador
  checkpoints.forEach((c, i) => { for (const [lx, lz, r] of [[-6.2, 6.3, .2], [6.4, 6.1, -.3]]) { const x = c.x + lx, z = c.z + lz; for (const k of [0, 1]) pon('o04', 0, x, k * .42, z, r + PI / 2, [1.2, 1, .95 - k * .15], { dmax: 90 }); addBox(x - 1, x + 1, z - .5, z + .5, .85); } pon('o17', 0, c.x + 6.2, 0, c.z + 4.8, .5, 1, { dmax: 60 }); pon('o17', 1, c.x + 5.1, 0, c.z + 4.9, -.2, 1, { dmax: 60 }); if (i % 2) { pon('o01', 0, c.x - 6.4, 0, c.z + 5, .4, 1.1, { dmax: 60 }); } });
  void offices; void blocks; void seg;
}
const lejosDe = S => (x, z, r) => Math.hypot(x - S.x, z - S.z) > r;
