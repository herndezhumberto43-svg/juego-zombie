// Modelos del catálogo en el campo y en Nueva Aurora: gasolineras, ranchos, campamentos, retenes, base, aeropuerto, naturaleza.
// Igual que en la ciudad: el azar del juego no se toca; todo se elige por posición.
import * as THREE from 'three';
import * as RE from './real.js';
import { az, M4, mide, listo, edif, cajas } from './mundo.js';
import { addBoxDyn } from './util.js';
const PI = Math.PI, IN = 32, de = (L, h) => L[Math.min(L.length - 1, Math.floor(h * L.length))];
const gira = (x, z, ry, lx, lz) => { const c = Math.cos(ry), s = Math.sin(ry); return [x + lx * c + lz * s, z - lx * s + lz * c]; };
const _a = new THREE.Matrix4();
const pc = (ch, id, p, m, o = {}) => RE.pon(id, p, m, { padre: ch.grp, ...o });
export const HUECO = new THREE.Object3D(); // lo que regresa add() cuando la pieza ya tiene su modelo

// llena una caja (ancho, alto, fondo) con cajas de madera apiladas
function pila(ch, x, y, z, ry, w, h, d, dmax = 90) { const n = Math.max(1, Math.round(h / .33)); for (let i = 0; i < n; i++) pc(ch, 'o17', 1, M4(x, y + i * h / n, z, ry + (i % 2 ? .05 : 0) + (i % 3 === 2 ? PI : 0), [w / .84, h / n / .26, d / 1]), { dmax }); }
export function caja(ch, x, y, z, w, h, d) { if (!listo()) return false; pila(ch, x, y, z, az(x, z + y) < .5 ? 0 : PI, w, h, d); return true; }
// costales en fila de (x0,z0) a (x1,z1), siguiendo el suelo
export function costales(ch, x0, z0, x1, z1, alto, suelo) { if (!listo()) return false; const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / 1.9)), ry = Math.atan2(x1 - x0, z1 - z0), c = Math.max(1, Math.round(alto / .44)); for (let i = 0; i < n; i++) for (let k = 0; k < c; k++) { const t = (i + .5 + (k % 2 ? .12 : 0)) / n, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t; pc(ch, 'o04', 0, M4(x, suelo(x, z) + k * .42 - .03, z, ry + (az(x, z, k) < .5 ? PI : 0), [1.05, 1, L / n / 1.96]), { dmax: 120 }); } return true; }

// lo llama add() del terreno con cada pieza; true = ya quedó el modelo
export function pieza(ch, g, mat, M, x, y, z, ry) {
  if (!listo()) return false; const q = g.parameters || {}, t = g.type;
  if (g.name === 'caja-h') { pc(ch, 'o24', 0, M4(x, y, z, ry, 1.25), { dmax: 45 }); return true; }
  if (g.name === 'contenedor') { pc(ch, 'o30', 0, M4(x, y, z, ry)); return true; }
  if (t === 'CylinderGeometry') {
    if (q.radiusTop === .3 && q.height === .9 && q.radialSegments === 12) { pc(ch, 'o08', 0, M4(x, y, z, az(x, z) * 6.28, [1.02, 1.05, 1.02]), { dmax: 90 }); return true; }
    if (q.radiusTop === .08 && q.height === .25 && mat === M.yellow) { pc(ch, 'o26', 0, M4(x, y - .125, z, ry, .5), { dmax: 40 }); return true; }
    if (mat === M.fence && (q.radiusTop === .24 || q.radiusTop === .22) && q.radialSegments === 8) { const e = q.height / 3.9; pc(ch, 'n04', 0, M4(x, y - q.radiusTop - .04, z, ry, [e, e * 1.15, e * 1.15]), { dmax: 80 }); return true; }
  }
  if (t === 'TorusGeometry' && q.radius === .33 && q.tube === .13) { pc(ch, 'o35', 0, M4(x, y, z, ry + az(x, y, 4) * 3, 1.25, PI / 2).multiply(M4(0, -.32, 0)), { dmax: 60 }); return true; }
  if (t !== 'BoxGeometry') return false; const { width: w, height: h, depth: d } = q;
  if (mat === M.crate && h >= .5 && h <= 1.2) { if (!g.boundingBox) g.computeBoundingBox(); pila(ch, x, y + g.boundingBox.min.y, z, ry, w, h, d); return true; }
  if (mat === M.conc && w === 1.3 && h === .85) { pc(ch, 'o33', 0, M4(x, y - .425, z, ry + (az(x, z) < .5 ? PI : 0), [.86, .85, 1.1])); return true; }
  if (mat === M.bunk && w === 1.1) { pc(ch, 'o10', 0, M4(x, y - .45, z, 0, [1.18, .95, 1.03]), { dmax: IN }); return true; }
  if (mat === M.metal && w === 1 && h === .5 && d === 2.1) { pc(ch, 'o10', 0, M4(x, y - .27, z, ry, [1.08, .95, 1.03]), { dmax: IN }); return true; }
  if (mat === M.sand && w === 4 && h === 1.1) return costales(ch, x - 2, z, x + 2, z, 1.1, () => y - .55);
  return false;
}

// muebles de casas y locales del campo y de Nueva Aurora: [tipo, x, z, [ancho, alto, fondo]] -> modelo del mismo tamaño
export function mueble(ch, k, m, M, x, y, z, rs, lx, lz, w, h, d, rr2, add) {
  if (!listo() || m === M.hay) return false; let largoX = w >= d !== !!rr2; const L = Math.max(w, d), F = Math.min(w, d);
  if (!k && m === M.seat && d > w && rr2) largoX = false; const cara = (largoX ? (lz > 0 ? PI : 0) : (lx > 0 ? -PI / 2 : PI / 2)), P = (id, p, a, s, dx = 0, dz = 0, dy = 0) => { const [qx, qz] = gira(x, z, rs + cara, dx, dz); pc(ch, id, p, M4(qx, y + dy, qz, rs + cara + a, s), { dmax: IN }); };
  if (k === 'fridge') { P('o15', 0, PI / 2, [F / 1.02, h / 1.57, L / 1.02]); return true; }
  if (k === 'kitchen') { P('o14', 0, 0, [1.2, h * 1.03 / .86, (F + .08) / .65], L * .24, .04); return false; }
  if (k === 'wardrobe' || k === 'shelf' && h > 1.2) { const n = Math.max(1, Math.round(L / 1.35)); for (let i = 0; i < n; i++) P('o13', 0, 0, [L / n / 1.15, h / 1.88, F / .49], (i + .5) * L / n - L / 2); return true; }
  if (k === 'toolbox') { if (h >= .8) P('o02', 0, 0, [L / 2.1, .92, F / .7]); else P('o24', 0, 0, 1.4); return true; }
  if (k === 'boxes' || k === 'crate') { pila(ch, x, y, z, rs + rr2, w, h, d, IN); return true; }
  if (k === 'barrel') { P('o08', 0, 0, [1.02, 1.05, 1.02]); return true; }
  if (k === 'desk' || !k && h >= .74 && h <= .8 && L <= 1.8) { P('o12', 0, 0, [L / 2, h / .79, F / .95]); return true; }
  if (k === 'radio') { P('o12', 0, 0, [L / 2, .95, F / .95]); P('o09', 0, 0, 1, 0, -.02, .75); return true; }
  if (k === 'computer' && h < .5) { add(ch, new THREE.BoxGeometry(w, h, d), m, x, y + .79 + h / 2, z, rs + rr2, false); return true; }
  if (!k && m === M.seat && h <= .5) { P('o11', 0, 0, [L / 1.81, 1.12, Math.max(1, F / .82)]); return true; }
  if (!k && h <= .62 && F >= 1 && L >= 1.9) { // cama: cabecera contra la pared
    const a = w >= d !== !!rr2 ? (lx > 0 ? -PI / 2 : PI / 2) : (lz > 0 ? PI : 0), n = F > 1.3 ? 2 : 1; for (let i = 0; i < n; i++) { const [qx, qz] = gira(x, z, rs + a, n > 1 ? (i - .5) * F / 2 : 0, 0); pc(ch, 'o10', 0, M4(qx, y, qz, rs + a, [F / n / .92, .92, L / 2]), { dmax: IN }); }
    add(ch, new THREE.BoxGeometry(F - .1, .17, L - .16), M.sheet, x, y + .545, z, rs + a, false); const [px, pz] = gira(x, z, rs + a, 0, -L / 2 + .36), [qx, qz] = gira(x, z, rs + a, 0, .3); add(ch, new THREE.BoxGeometry(F - .4, .1, .36), M.white, px, y + .67, pz, rs + a, false); add(ch, new THREE.BoxGeometry(F - .04, .06, L * .62), az(x, z) < .5 ? M.olive : M.canvas, qx, y + .635, qz, rs + a, false); return true;
  }
  return false;
}

// ---------------------------------------------------------------- lugares
export function bomba(ch, x, y, z, ry, i) { if (!listo()) return false; const v = az(x, z) < .3; if (v) pc(ch, 'o29', 0, M4(x, y, z, ry, 1), { dmax: 130 }); else pc(ch, 'o28', 0, M4(x, y, z, ry + (i ? PI / 2 : -PI / 2), [1.15, 1.22, 1.15]), { dmax: 130 }); return true; }
export function fogata(ch, x, y, z) { if (!listo()) return false; pc(ch, 'o07', 0, M4(x, y - .03, z, az(x, z) * 6, 1.25), { dmax: 110 }); return true; }
export function tienda(ch, x, y, z, ry, s) { if (!listo()) return false; pc(ch, 'o05', 0, M4(x, y - .04, z, ry - PI / 2, s), { dmax: 170 }); return true; }
export function carpaG(ch, x, y, z, ry, w, d) { if (!listo()) return false; pc(ch, 'o06', 0, M4(x, y - .04, z, ry, [w / 5.79, w / 5.79, d / 9]), {}); return true; }
export function torre(ch, x, y, z, ry, s = 1) { if (!listo()) return false; pc(ch, 'o03', 0, M4(x, y - .05, z, ry, s)); return true; }
export function camion(ch, x, y, z, ry) { if (!listo()) return false; pc(ch, 'v13', 0, M4(x, y, z, ry - PI / 2)); return true; }
export function tinaco(ch, x, y, z, s = .36) { if (!listo()) return false; pc(ch, 'e21', 0, M4(x, y - .05, z, az(x, z) * 6, s)); return true; }
export function helicoptero(ch, x, y, z, ry, caido) { if (!listo()) return false; pc(ch, 'v20', 0, caido ? M4(x, y - .25, z, ry - PI / 2, 1, .34, -.1) : M4(x, y, z, ry - PI / 2), { quemado: !!caido }); pc(ch, 'v20', 1, caido ? M4(x, y - .25, z, ry - PI / 2, 1, .34, -.1) : M4(x, y, z, ry - PI / 2), { quemado: !!caido }); return true; }
export function remolque(ch, x, y, z, ry) { if (!listo()) return false; const m = mide('v21'); pc(ch, 'v21', 0, M4(x, y + m[2] / 2 - .06, z, ry - PI / 2, 1, PI / 2).multiply(M4(0, -m[1] / 2, 0))); return true; }
export function hangar(ch, x, y, z, ry) { if (!listo()) return; edif('e18', x, z, ry, 1, { y, padre: ch.grp, dyn: ch.boxes }); }
export function letrero(ch, x, y, z, ry) { pc(ch, 'e22', 0, M4(x, y - .1, z, ry)); cajas('e22', 0, x, z, 0, 1, y, ch.boxes); }

// busca un claro parejo cerca de (x, z): sin árboles, agua, caminos ni otros lugares
export function claro(ch, T, x, z, r0, r1, R, tol = 1) { for (let i = 0; i < 22; i++) { const a = az(x, z, 40 + i) * 6.283, r = r0 + (r1 - r0) * az(x, z, 80 + i), px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r; if (Math.abs(px - (ch.cx + .5) * T.CH) > T.CH / 2 || Math.abs(pz - (ch.cz + .5) * T.CH) > T.CH / 2) continue; if (ch.trees.some(t => Math.hypot(t.x - px, t.z - pz) < R + 1.2) || T.inCity(px, pz, 25)) continue; let lo = 1e9, hi = -1e9, mal = false; for (const [u, v] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [.7, .7], [-.7, .7], [.7, -.7], [-.7, -.7]]) { const qx = px + u * R, qz = pz + v * R, h = T.heightAt(qx, qz); lo = Math.min(lo, h); hi = Math.max(hi, h); if (h < .6) mal = true; } if (mal || hi - lo > tol) continue; const rn = T.roadNear(px, pz); if (rn.s && rn.d < rn.s.r.w / 2 + R + 2) continue; if (T.fieldsNear(px, pz).length) continue; return { x: px, z: pz, y: (lo + hi) / 2, lo, a: Math.atan2(x - px, z - pz) }; } return null; }
export function casaRodante(ch, T, x, z, obox) { if (!listo()) return; const q = claro(ch, T, x, z, 15, 24, 5, .9); if (!q) return; pc(ch, 'v15', 0, M4(q.x, q.lo + .08, q.z, q.a + .3)); obox(ch, q.x, q.z, q.a + .3 + PI / 2, 9, 3, q.lo + 3, q.lo - 1); }
export function anuncio(ch, T, x, z) { if (!listo() || az(x, z, 7) > .8) return; const q = claro(ch, T, x, z, 32, 48, 5, 1.4); if (q) { pc(ch, 'e22', 0, M4(q.x, q.lo - .15, q.z, q.a)); for (const e of [-1, 1]) { const [px, pz] = gira(q.x, q.z, q.a, e * 2.4, 0); ch.boxes.push(addBoxDyn(px - .5, px + .5, pz - .5, pz + .5, q.lo + 12, q.lo - 1)); } } }

// ---------------------------------------------------------------- naturaleza
const _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _s = new THREE.Vector3();
export function matas(grp, L) { if (!listo()) return false; const V = grp.userData.matas = []; for (const m of L) { m.decompose(_p, _q, _s); const { x, y, z } = _p, h = az(x, z, 51), s = _s.x, ry = az(x, z, 52) * 6.28, o = { padre: grp, dmax: 58 + 34 * s }, pon = (id, p, m) => { const k = RE.pon(id, p, m, o), b = RE.medida(id, p); if (k) V.push({ h: k, m, b }); }; if (h < .5) pon('n07', 0, M4(x, y + .04, z, ry, [s * 1.05, s * 1.5, s * 1.35])); else if (h < .82) { const n = RE.piezas('n08'); pon('n08', Math.floor(az(x, z, 53) * n), M4(x, y + .07, z, ry, s * 1.7)); if (h < .66) pon('n08', Math.floor(az(x, z, 54) * n), M4(x + s * .7, y + .05, z + s * .4, ry + 2, s * 1.3)); } else for (let k = 0; k < 3; k++) pon('n06', k % RE.piezas('n06'), M4(x + Math.cos(k * 2.1 + ry) * s * .5, y + .07, z + Math.sin(k * 2.1 + ry) * s * .5, ry + k, s * (2.6 + k * .5))); } return true; }
export function rocas(grp, L) { if (!listo()) return false; for (const m of L) { m.decompose(_p, _q, _s); const { x, y, z } = _p, s = _s.x, h = az(x, z, 55), ry = az(x, z, 56) * 6.28, id = h < .72 ? 'n09' : 'n10', p = id === 'n09' ? Math.floor(az(x, z, 57) * RE.piezas('n09')) : 0, b = mide(id, p), e = 1.75 * s / Math.max(b[0], b[2]); RE.pon(id, p, M4(x, y + s * .16, z, ry, [e, Math.min(e * 1.5, 1.15 * _s.y / b[1]), e]), { padre: grp, dmax: 70 + 130 * s }); } return true; }
// troncos caídos, tocones y ramas al pie de algunos árboles, y a veces una casa en ruinas
export function bosque(ch, T, obox) {
  if (!listo()) return; for (const t of ch.trees) { const h = az(t.x, t.z, 61); if (h > .085) continue; const a = az(t.x, t.z, 62) * 6.28, r = 2.4 + az(t.x, t.z, 63) * 1.6, x = t.x + Math.cos(a) * r, z = t.z + Math.sin(a) * r; if (ch.trees.some(o => Math.hypot(o.x - x, o.z - z) < 1.3)) continue; const y = T.heightAt(x, z), ry = a + PI / 2;
    if (h < .022) { const e = .55 + az(x, z) * .35, hl = 1.8 * e, c = Math.cos(ry), s = Math.sin(ry), dy = T.heightAt(x + c * hl, z - s * hl) - T.heightAt(x - c * hl, z + s * hl); if (Math.abs(dy) > hl) continue; pc(ch, 'n04', 0, M4(x, y - .06, z, ry, e, 0, Math.atan2(dy, 2 * hl)), { dmax: 100 }); obox(ch, x, z, ry + PI / 2, 3.6 * e, .7 * e, y + .8 * e, y - 1); }
    else if (h < .045) { pc(ch, 'n05', 0, M4(x, y - .06, z, ry, .7 + az(x, z) * .4), { dmax: 90 }); ch.boxes.push(addBoxDyn(x - .35, x + .35, z - .35, z + .35, y + .4, y - 1)); }
    else pc(ch, 'n11', Math.floor(az(x, z, 64) * RE.piezas('n11')), M4(x, y - .02, z, ry, 1 + az(x, z) * .6), { dmax: 60 }); }
}
export function ruina(ch, T) { if (!listo()) return; const cx = (ch.cx + .5) * T.CH, cz = (ch.cz + .5) * T.CH; if (az(cx, cz, 71) > .07 || T.POIS.some(p => Math.hypot(p.x - cx, p.z - cz) < T.CH)) return; const q = claro(ch, T, cx, cz, 0, 55, 9, 1.6); if (!q || T.onPad(q.x, q.z)) return; const ry = Math.round(q.a / (PI / 2)) * PI / 2; edif('e23', q.x, q.z, ry, 1, { y: q.lo - .1, padre: ch.grp, dyn: ch.boxes }); pc(ch, 'e24', 0, M4(...[gira(q.x, q.z, ry, 1, 2)].flatMap(([a, b]) => [a, q.lo - .1, b]), ry, .6)); }

// ---------------------------------------------------------------- Nueva Aurora
const NA = [[['e19', 0]], [['e03', 0]], [['e04', 0]], [['e01', 0]], [['e02', 0]], [['e06', 0]], [['e05', PI / 2]], [['e19', 0], ['e19', 0]], [['e19', 0], ['e03', 0]], [['e04', 0], ['e19', 0]], [['e03', 0], ['e03', 0]], [['e03', 0], ['e04', 0]], [['e04', 0], ['e03', 0], ['e19', 0]], [['e19', 0], ['e04', 0], ['e19', 0]], [['e17', 0]], [['e20', 0]], [['e07', 0]], [['e08', 0]]];
const anc = ([id, r]) => { const m = mide(id); return r ? [m[2], m[0]] : [m[0], m[2]]; };
export const usadosNA = {}; // cuántas veces salió cada edificio (lo leen las pruebas)
export function edificioNA(X, b, y0) {
  if (!listo() || b.enter || b.hollowGround || b.name || b.h > 52) return false; const x = (b.x0 + b.x1) / 2, z = (b.z0 + b.z1) / 2; if (az(x, z, 91) > .62) return false;
  const ry = { s: 0, n: PI, e: PI / 2, w: -PI / 2 }[b.face], lado = b.face === 'e' || b.face === 'w', W = lado ? b.z1 - b.z0 : b.x1 - b.x0, D = lado ? b.x1 - b.x0 : b.z1 - b.z0;
  const L = NA.filter(F => { const t = F.reduce((q, f) => q + anc(f)[0], 0), s = W / t, one = F[0][0]; return s > .86 && s < (one === 'e19' && F.length === 1 ? 1.4 : 1.2) && Math.max(...F.map(f => anc(f)[1])) * s <= D + 1 && !(b.h > 34 && !['e02', 'e06', 'e01'].includes(one)) && !(b.h < 24 && one === 'e02'); }); if (!L.length) return false;
  const F = de(L, az(x, z, 92)), t = F.reduce((q, f) => q + anc(f)[0], 0), s = W / t; let u = -W / 2; for (const f of F) { usadosNA[f[0]] = (usadosNA[f[0]] | 0) + 1; const [w, d] = anc(f), [px, pz] = gira(x, z, ry, u + w * s / 2, D / 2 - d * s / 2); edif(f[0], px, pz, ry + f[1], [s, s * (.96 + az(px, pz, 93) * .12), s], { y: y0, padre: X.ch.grp, dyn: X.boxes }); u += w * s; } return true;
}
export function semaforos(X, x, y, z, ry) { if (!listo()) return false; const dx = Math.sin(ry), dz = Math.cos(ry); for (const k of [2.6, 5.4]) pc(X.ch, 'o32', 0, M4(x + dx * k, y + 4.85, z + dz * k, ry + PI / 2, 1.25), { dmax: 150 }); return true; }
export function bastionReal(X, top, gate, x0, x1, z0, z1, cx, cz) { // torre, costales, tiendas y barril del Bastión
  if (!listo()) return false; const ch = X.ch; torre(ch, gate - 10, top, z0 + 6, 0, 1); costales(ch, gate - 5.4, z0 + 2.2, gate - 1.6, z0 + 2.2, .9, () => top);
  [[x0 + 12, z1 - 10], [x0 + 26, z1 - 10], [x1 - 14, z1 - 10], [x1 - 28, z1 - 11], [x0 + 14, z0 + 20]].forEach(([tx, tz], i) => { if (i % 2) carpaG(ch, tx, top, tz, PI, 4.2, 6); else tienda(ch, tx, top, tz, PI, 1.45); X.boxes.push(addBoxDyn(tx - 2, tx + 2, tz - 1.7, tz + 1.7, top + 2.4, top - 1)); });
  pc(ch, 'o08', 0, M4(cx, top, cz, 0, [1.4, 1.05, 1.4])); pc(ch, 'o01', 0, M4(cx - 8, top, cz + 3, .4, 1.4)); return true;
}

// ---------------------------------------------------------------- cosas que se construyen en la plaza y helicóptero del rescate
const _t = new THREE.MeshStandardMaterial({ color: 0xc9c1ae, roughness: .95 }), _c = [0x6a3a2a, 0x3a4a5a, 0x5a5a3a].map(c => new THREE.MeshStandardMaterial({ color: c, roughness: .95 }));
export function base(que, g, a = 0, b = 0) {
  if (!listo()) return false; const o = { padre: g }, P = (id, p, m) => RE.pon(id, p, m, o);
  if (que === 'mesa') { P('o02', 0, M4(0, 0, 0, 0, [1.06, 1, 1.25])); P('o24', 0, M4(.78, .86, .12, .3, .9)); } else if (que === 'radio') P('o09', 0, M4(-.05, -.08, .02, 0, .95)); else if (que === 'torre') P('o03', 0, M4(0, 0, 0, 0, 1.12)); else if (que === 'planta') P('o01', 0, M4(0, 0, 0, 0, 1.7));
  else if (que === 'sofa') P('o11', 0, M4(a, 0, 0, b, 1.05)); else if (que === 'catre') { P('o10', 0, M4(a, 0, 0, 0, [1, .95, 1.04])); const c = (w, h, d, m, y, z) => { const me = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); me.position.set(a, y, z); me.castShadow = me.receiveShadow = true; g.add(me); }; c(.84, .15, 1.9, _t, .56, 0); c(.5, .1, .32, _t, .68, -.72); c(.88, .05, 1.2, _c[Math.round((a + 2.2) / 2.2) % 3], .65, .3); }
  return true;
}
// helicóptero de rescate: el cuerpo y, aparte, las aspas que giran
export function vuelo() {
  if (!listo()) return null; const g = new THREE.Group(), rotor = new THREE.Group(), tail = new THREE.Group(), o = { din: true, dmax: 700 }; rotor.position.set(1.151, 0, 0); g.add(rotor, tail);
  RE.pon('v20', 0, M4(0, 0, 0), { padre: g, ...o }); RE.pon('v20', 1, M4(-1.151, 0, 0), { padre: rotor, ...o }); const l = new THREE.PointLight(0xff3020, 0, 14, 2); l.position.set(-6.9, 3.9, 0); g.add(l); g.userData.beacon = l; return { g, rotor, tail };
}
