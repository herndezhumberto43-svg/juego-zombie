import * as THREE from 'three';

let seed = 1337;
export const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
export const setSeed = s => { seed = s; };
export const R = (a, b) => a + rnd() * (b - a);
export const pick = a => a[Math.floor(rnd() * a.length)];
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));

export function canvasTex(w, h, draw, rep) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
  if (rep) t.repeat.set(...rep);
  return t;
}
export function noise(g, w, h, n, cols, a, s = 3) {
  for (let i = 0; i < n; i++) { g.globalAlpha = a * rnd(); g.fillStyle = pick(cols); g.fillRect(rnd() * w, rnd() * h, R(1, s), R(1, s)); }
  g.globalAlpha = 1;
}
const matCache = new Map();
export const std = (c, r = .8, m = 0, extra = {}) => {
  const k = c + '|' + r + '|' + m + '|' + JSON.stringify(Object.keys(extra));
  if (!Object.keys(extra).length && matCache.has(k)) return matCache.get(k);
  const mat = new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m, ...extra });
  if (!Object.keys(extra).length) matCache.set(k, mat);
  return mat;
};

// Colisiones: cajas alineadas a los ejes {x0,x1,z0,z1,h}
export const colliders = [];
export function addBox(x0, x1, z0, z1, h = 4) {
  if (x0 > x1) [x0, x1] = [x1, x0];
  if (z0 > z1) [z0, z1] = [z1, z0];
  colliders.push({ x0, x1, z0, z1, h }); return colliders.length - 1;
}
// rejilla espacial para buscar cajas cercanas rápido
const CELL = 16; const grid = new Map();
export function buildGrid() {
  grid.clear();
  colliders.forEach((c, i) => {
    if (!c) return;
    for (let gx = Math.floor(c.x0 / CELL); gx <= Math.floor(c.x1 / CELL); gx++)
      for (let gz = Math.floor(c.z0 / CELL); gz <= Math.floor(c.z1 / CELL); gz++) {
        const k = gx * 10007 + gz; if (!grid.has(k)) grid.set(k, []); grid.get(k).push(i);
      }
  });
}
export function nearBoxes(x, z, r = 2) {
  const out = new Set();
  for (let gx = Math.floor((x - r) / CELL); gx <= Math.floor((x + r) / CELL); gx++)
    for (let gz = Math.floor((z - r) / CELL); gz <= Math.floor((z + r) / CELL); gz++) {
      const l = grid.get(gx * 10007 + gz); if (l) l.forEach(i => out.add(i));
    }
  const r2 = []; for (const i of out) { const c = colliders[i]; if (c) r2.push(c); } return r2;
}
// cajas que se agregan y quitan en vivo (mundo que se carga por partes); b = altura de la base
const freeIds = [];
export function addBoxDyn(x0, x1, z0, z1, h, b) {
  if (x0 > x1) [x0, x1] = [x1, x0];
  if (z0 > z1) [z0, z1] = [z1, z0];
  const c = { x0, x1, z0, z1, h, b }; const i = freeIds.length ? freeIds.pop() : colliders.length; colliders[i] = c;
  for (let gx = Math.floor(x0 / CELL); gx <= Math.floor(x1 / CELL); gx++)
    for (let gz = Math.floor(z0 / CELL); gz <= Math.floor(z1 / CELL); gz++) { const k = gx * 10007 + gz; if (!grid.has(k)) grid.set(k, []); grid.get(k).push(i); }
  return i;
}
export function removeBox(i) {
  const c = colliders[i]; if (!c) return;
  for (let gx = Math.floor(c.x0 / CELL); gx <= Math.floor(c.x1 / CELL); gx++)
    for (let gz = Math.floor(c.z0 / CELL); gz <= Math.floor(c.z1 / CELL); gz++) { const l = grid.get(gx * 10007 + gz); if (l) { const j = l.indexOf(i); if (j >= 0) l.splice(j, 1); } }
  colliders[i] = null; freeIds.push(i);
}
// empuja un círculo fuera de las cajas
export function collide(p, rad, step = .05) {
  const py = p.y || 0;
  for (const c of nearBoxes(p.x, p.z, rad + 1)) {
    if (c.h < py + step) continue; // estás encima, o es un escalón que se sube caminando
    if (c.b !== undefined && c.b > py + 1.7) continue; // pasa por encima (puente)
    const cx = clamp(p.x, c.x0, c.x1), cz = clamp(p.z, c.z0, c.z1);
    let dx = p.x - cx, dz = p.z - cz; const d2 = dx * dx + dz * dz;
    if (d2 < rad * rad) {
      if (d2 > 1e-8) { const d = Math.sqrt(d2), push = rad - d; p.x += dx / d * push; p.z += dz / d * push; }
      else { // dentro de la caja: salir por el lado más cercano
        const l = p.x - c.x0, r2 = c.x1 - p.x, t = p.z - c.z0, b = c.z1 - p.z; const m = Math.min(l, r2, t, b);
        if (m === l) p.x = c.x0 - rad; else if (m === r2) p.x = c.x1 + rad; else if (m === t) p.z = c.z0 - rad; else p.z = c.z1 + rad;
      }
    }
  }
}
// altura del piso bajo los pies: cosas bajas a las que te subiste
export function groundAt(x, z, y) {
  let g = -1e9;
  for (const c of nearBoxes(x, z, 1)) if (c.h - (c.b ?? 0) < 2.6 && c.h <= y + .06 && x > c.x0 - .15 && x < c.x1 + .15 && z > c.z0 - .15 && z < c.z1 + .15) g = Math.max(g, c.h);
  return g;
}
export function pointBlocked(x, y, z) {
  for (const c of nearBoxes(x, z, .5)) if (x > c.x0 && x < c.x1 && z > c.z0 && z < c.z1 && y < c.h && y > (c.b ?? -1)) return true;
  return false;
}
// rayo contra cajas (devuelve distancia o maxD); la normal de la cara tocada queda en rayHit.n
export const rayHit = { n: { x: 0, y: 0, z: 0 } };
export function rayBoxes(o, d, maxD) {
  let best = maxD;
  const steps = Math.ceil(maxD / 8);
  const seen = new Set();
  for (let s = 0; s <= steps; s++) {
    const px = o.x + d.x * s * 8, pz = o.z + d.z * s * 8;
    for (const c of nearBoxes(px, pz, 9)) {
      if (seen.has(c)) continue; seen.add(c);
      const t = rayAABB(o, d, c); if (t < best) { best = t; rayHit.n.x = _n[0]; rayHit.n.y = _n[1]; rayHit.n.z = _n[2]; }
    }
    if (s * 8 > best) break;
  }
  return best;
}
const _n = [0, 0, 0];
function rayAABB(o, d, c) {
  let tmin = 0, tmax = Infinity, ax = -1, sg = 0;
  const A = [[o.x, d.x, c.x0, c.x1], [o.y, d.y, c.b ?? -1, c.h], [o.z, d.z, c.z0, c.z1]];
  for (let i = 0; i < 3; i++) {
    const [oa, da, a0, a1] = A[i];
    if (Math.abs(da) < 1e-9) { if (oa < a0 || oa > a1) return Infinity; }
    else { let t1 = (a0 - oa) / da, t2 = (a1 - oa) / da, s = -1; if (t1 > t2) { [t1, t2] = [t2, t1]; s = 1; } if (t1 > tmin) { tmin = t1; ax = i; sg = s; } tmax = Math.min(tmax, t2); if (tmin > tmax) return Infinity; }
  }
  if (tmin > 0) { _n[0] = ax === 0 ? sg : 0; _n[1] = ax === 1 ? sg : 0; _n[2] = ax === 2 ? sg : 0; }
  return tmin;
}

// ---- árboles que se pueden talar (ciudad y bosque), en una rejilla de 8 m
// cada árbol: { x, z, y, s, hide(), fall: { geos, mats, matrix } }
export const TREES = { cells: new Map(), chopped: new Set() };
const TC = 8;
export const treeKey = (x, z) => Math.round(x * 4) + ',' + Math.round(z * 4);
export function regTree(t) { t.key = treeKey(t.x, t.z); t.cell = Math.floor(t.x / TC) * 10007 + Math.floor(t.z / TC); let l = TREES.cells.get(t.cell); if (!l) TREES.cells.set(t.cell, l = []); l.push(t); return t; }
export function unregTree(t) { const l = TREES.cells.get(t.cell); if (l) { const i = l.indexOf(t); if (i >= 0) l.splice(i, 1); } }
export function nearestTree(x, z, r, ok) {
  let best = null, bd = r;
  for (let gx = Math.floor((x - r) / TC); gx <= Math.floor((x + r) / TC); gx++)
    for (let gz = Math.floor((z - r) / TC); gz <= Math.floor((z + r) / TC); gz++) {
      const l = TREES.cells.get(gx * 10007 + gz); if (!l) continue;
      for (const t of l) { const d = Math.hypot(t.x - x, t.z - z); if (d < bd && (!ok || ok(t))) { bd = d; best = t; } }
    }
  return best;
}
