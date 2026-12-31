// Pisos que se ven pero que la altura del terreno no conoce (losas de plazas, banquetas, explanadas,
// patios de hospital, plataformas): sin esto, los pies de las personas, zombies y animales quedaban
// unos centímetros hundidos en el piso. off(x, z, y) dice cuánto hay que subirlos para que pisen encima.
import * as THREE from 'three';
import { walkHeight } from './terrain.js';

let scene = null, slabs = [], stamp = -1e9;
const cache = new Map();
const box = new THREE.Box3();
const MAX = .45;      // lo más que sube (banquetas); más alto ya es un mueble, una jardinera o un escalón
const CELL = .25;     // se recuerda por cuadros de 25 cm
const DOWN = .3;      // en cerros y dunas el terreno que se ve puede quedar abajo: se baja hasta 30 cm
const REFRESH = 1500; // el mundo se va cargando: se vuelve a buscar los pisos cada 1.5 s

export function initFloor(s) { scene = s; }

function isChar(o) {
  for (let q = o; q; q = q.parent) {
    if (q.userData.noFloor) return true;
    for (const c of q.children) if (c.isSkinnedMesh) return true;
  }
  return false;
}

function collect() {
  slabs = []; cache.clear();
  if (!scene) return;
  scene.updateMatrixWorld();
  scene.traverseVisible(o => {
    if (!o.isMesh || o.isSkinnedMesh || o.isInstancedMesh || !o.geometry) return;
    const m = o.material; if (!m || Array.isArray(m) || m.transparent || m.opacity < 1 || m.side === THREE.BackSide) return;
    if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
    box.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld);
    const sx = box.max.x - box.min.x, sz = box.max.z - box.min.z, sy = box.max.y - box.min.y;
    // el terreno que se ve: cuadros de malla con relieve
    const g = o.geometry, terr = g.type === 'PlaneGeometry' && (g.parameters?.widthSegments || 0) >= 8;
    // y cosas planas y grandes: losas, banquetas, explanadas (no muebles, carros ni el terreno lejano)
    // (las tiras largas que suben y bajan con el terreno, como caminos de tierra, también cuentan)
    if ((!terr && sy > 1.3 && sy > .12 * Math.max(sx, sz)) || Math.min(sx, sz) < 2.5 || Math.max(sx, sz) > 1200) return;
    if (isChar(o)) return;
    slabs.push({ o, terr, x0: box.min.x, x1: box.max.x, z0: box.min.z, z1: box.max.z, y0: box.min.y, y1: box.max.y });
  });
}

// cada piso se guarda una vez como triángulos (en coordenadas del mundo) repartidos en cuadros de 2 m:
// buscar la altura es ver qué triángulo queda debajo del punto (rápido, sin rayos)
const GRID = 2, idx = new WeakMap(), _v = new THREE.Vector3();
function index(o) {
  let I = idx.get(o); if (I) return I;
  const g = o.geometry, P = g.attributes.position, ix = g.index, n = ix ? ix.count : P.count, m = o.matrixWorld;
  const W = new Float32Array(P.count * 3);
  for (let i = 0; i < P.count; i++) { _v.fromBufferAttribute(P, i).applyMatrix4(m); W[i * 3] = _v.x; W[i * 3 + 1] = _v.y; W[i * 3 + 2] = _v.z; }
  const cells = new Map(), tris = [], big = [];
  for (let t = 0; t < n; t += 3) {
    const a = ix ? ix.getX(t) : t, b = ix ? ix.getX(t + 1) : t + 1, c = ix ? ix.getX(t + 2) : t + 2;
    const ax = W[a * 3], ay = W[a * 3 + 1], az = W[a * 3 + 2], bx = W[b * 3], by = W[b * 3 + 1], bz = W[b * 3 + 2], cx = W[c * 3], cy = W[c * 3 + 1], cz = W[c * 3 + 2];
    // solo caras que miran hacia arriba (pisos, no paredes ni techos por dentro)
    const ux = bx - ax, uy = by - ay, uz = bz - az, vx = cx - ax, vy = cy - ay, vz = cz - az;
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, len = Math.hypot(nx, ny, nz);
    if (!len || Math.abs(ny) / len < .6) continue;
    const k = tris.length; tris.push(ax, ay, az, bx, by, bz, cx, cy, cz);
    const x0 = Math.floor(Math.min(ax, bx, cx) / GRID), x1 = Math.floor(Math.max(ax, bx, cx) / GRID), z0 = Math.floor(Math.min(az, bz, cz) / GRID), z1 = Math.floor(Math.max(az, bz, cz) / GRID);
    if ((x1 - x0 + 1) * (z1 - z0 + 1) > 400) { big.push(k); continue; } // losas enormes (una plaza entera son dos triángulos): se revisan siempre
    for (let gx = x0; gx <= x1; gx++) for (let gz = z0; gz <= z1; gz++) { const key = gx * 100003 + gz; let l = cells.get(key); if (!l) cells.set(key, l = []); l.push(k); }
  }
  I = { cells, big, tris: new Float32Array(tris) }; idx.set(o, I); return I;
}
// altura del piso de esta malla en (x, z), o null si no hay
function heightIn(o, x, z, lo, hi) {
  const I = index(o), T = I.tris; let best = null;
  for (const l of [I.cells.get(Math.floor(x / GRID) * 100003 + Math.floor(z / GRID)), I.big]) if (l) for (const k of l) {
    const ax = T[k], ay = T[k + 1], az = T[k + 2], bx = T[k + 3], by = T[k + 4], bz = T[k + 5], cx = T[k + 6], cy = T[k + 7], cz = T[k + 8];
    const d = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz); if (Math.abs(d) < 1e-9) continue;
    const w1 = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / d, w2 = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / d, w3 = 1 - w1 - w2;
    if (w1 < -1e-4 || w2 < -1e-4 || w3 < -1e-4) continue;
    const y = w1 * ay + w2 * by + w3 * cy;
    if (y >= lo && y <= hi && (best === null || y > best)) best = y;
  }
  return best;
}
function probe(x, z, y) {
  let best = -1e9, terrOnly = true;
  for (const s of slabs) {
    if (x < s.x0 || x > s.x1 || z < s.z0 || z > s.z1 || s.y1 < y - DOWN || s.y0 > y + MAX + .02) continue;
    const h = heightIn(s.o, x, z, y - DOWN, y + MAX);
    if (h !== null && h - y > best) { best = h - y; terrOnly = s.terr; }
  }
  if (best < -1e8) return 0;
  if (best >= 0) return best;
  // más abajo solo si es el terreno y se está parado en él (no en el piso de una casa o un puente)
  return terrOnly && Math.abs(y - walkHeight(x, z)) < .05 ? best : 0;
}

// cuánto subir (o bajar, en cerros) algo que está parado en (x, y, z) para que quede sobre el piso visible
export function floorOff(x, z, y) {
  const now = performance.now();
  if (now - stamp > REFRESH) { stamp = now; collect(); }
  if (!slabs.length) return 0;
  const k = Math.round(x / CELL) * 73856093 ^ Math.round(z / CELL) * 19349663 ^ Math.round(y * 20);
  let v = cache.get(k);
  if (v === undefined) { v = probe(Math.round(x / CELL) * CELL, Math.round(z / CELL) * CELL, y); cache.set(k, v); if (cache.size > 20000) cache.clear(); }
  return v;
}
