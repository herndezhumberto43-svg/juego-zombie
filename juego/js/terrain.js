// Mundo grande alrededor de la ciudad (6 × 6 km): cerros, sierra, río, lago, arroyo,
// bosques, granjas, base militar, aeropuerto y animales. Se carga por partes (cuadros de
// 160 m) alrededor del jugador; lo lejano se ve con un terreno simplificado.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import * as SU from 'three/addons/utils/SkeletonUtils.js';
import { canvasTex, addBoxDyn, removeBox, TREES, treeKey, regTree, unregTree } from './util.js';
import * as V from './vehicles.js';
import * as SR from './search.js';
import * as F from './fauna.js';
import * as MT from './metro.js';
import * as MU from './mundo.js';
import * as RE from './real.js';
import * as PI from './piel.js';
import * as CA from './campo.js';
import * as AN from './animales.js';

export const WORLD = 3000, CITY = 400, CH = 160;

// ---------------------------------------------------------------- ruido
function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const P = new Uint8Array(512); { const r = mulberry(777); const p = [...Array(256).keys()]; for (let i = 255; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; } for (let i = 0; i < 512; i++) P[i] = p[i & 255]; }
const GR = [[1, 1], [-1, 1], [1, -1], [-1, -1], [1, 0], [-1, 0], [0, 1], [0, -1]];
const F2 = .5 * (Math.sqrt(3) - 1), G2 = (3 - Math.sqrt(3)) / 6;
function snoise(x, y) {
  const s = (x + y) * F2, i = Math.floor(x + s), j = Math.floor(y + s), t = (i + j) * G2;
  const x0 = x - (i - t), y0 = y - (j - t); const i1 = x0 > y0 ? 1 : 0, j1 = 1 - i1;
  const x1 = x0 - i1 + G2, y1 = y0 - j1 + G2, x2 = x0 - 1 + 2 * G2, y2 = y0 - 1 + 2 * G2; const ii = i & 255, jj = j & 255;
  let n = 0, tt;
  tt = .5 - x0 * x0 - y0 * y0; if (tt > 0) { const g = GR[P[ii + P[jj]] & 7]; tt *= tt; n += tt * tt * (g[0] * x0 + g[1] * y0); }
  tt = .5 - x1 * x1 - y1 * y1; if (tt > 0) { const g = GR[P[ii + i1 + P[jj + j1]] & 7]; tt *= tt; n += tt * tt * (g[0] * x1 + g[1] * y1); }
  tt = .5 - x2 * x2 - y2 * y2; if (tt > 0) { const g = GR[P[ii + 1 + P[jj + 1]] & 7]; tt *= tt; n += tt * tt * (g[0] * x2 + g[1] * y2); }
  return 70 * n;
}
export function fbm(x, z, o = 4) { let a = 0, f = 1, amp = 1, n = 0; for (let i = 0; i < o; i++) { a += snoise(x * f, z * f) * amp; n += amp; f *= 2.03; amp *= .5; } return a / n; }
const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// ---------------------------------------------------------------- geografía
export const LAKE = { x: -1650, z: -1450, r: 300 };
export const riverX = z => 1180 + 110 * Math.sin(z / 380) + 35 * Math.sin(z / 120);
export const creekZ = x => 260 + 70 * Math.sin(x / 230) + 20 * Math.sin(x / 85);
export const BASE = { x: 2240, z: -470, w: 280, d: 220 };
export const AIR = { x: 650, z: -720, len: 820, w: 46 };
const DECK = 3.3;
// carreteras: w = ancho; dirt = terracería
export const ROADS = [
  { w: 12, pts: [[369, 0], [700, 0], [1000, -40], [1400, -60], [1800, -300], [2090, -440]] },
  { w: 12, pts: [[0, 369], [0, 800], [120, 1400], [60, 2000], [-150, 2850]] },
  { w: 12, pts: [[-369, 0], [-800, 10], [-1300, 60], [-1900, 40], [-2850, 0]] },
  { w: 10, pts: [[0, -369], [0, -700], [-400, -1000], [-900, -1250], [-1290, -1290]] },
  { w: 9, pts: [[700, 0], [700, -560]] },
  { w: 6, dirt: true, pts: [[120, 1400], [600, 1480], [1000, 1900]] },
  { w: 6, dirt: true, pts: [[60, 2000], [-600, 2120], [-1050, 2550]] },
  { w: 6, dirt: true, pts: [[-400, -1000], [-150, -1500], [250, -1900]] },
];
// ranchos por todo el campo, cada uno con su camino de terracería hasta la carretera
export const RANCHES = [];
{
  const r = mulberry(9090), main = ROADS.filter(q => !q.dirt);
  const nearMain = (x, z) => { let best = null; for (const q of main) for (let i = 0; i < q.pts.length - 1; i++) { const [ax, az] = q.pts[i], [bx, bz] = q.pts[i + 1]; const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz; const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L2)); const px = ax + dx * t, pz = az + dz * t, d = Math.hypot(x - px, z - pz); if (!best || d < best.d) best = { d, x: px, z: pz }; } return best; };
  for (let k = 0; k < 600 && RANCHES.length < 9; k++) {
    const x = (r() - .5) * 5200, z = -1000 + r() * 3700;
    if (Math.max(Math.abs(x), Math.abs(z)) < 800) continue; if (Math.abs(x - riverX(z)) < 200) continue; if (Math.hypot(x - LAKE.x, z - LAKE.z) < LAKE.r + 200) continue;
    if (Math.abs(x - BASE.x) < BASE.w && Math.abs(z - BASE.z) < BASE.d + 100) continue; if (Math.abs(x - AIR.x) < AIR.len / 2 + 150 && z > AIR.z - 150 && z < AIR.z + 300) continue;
    if (z > 760 && x > -1400 && x < 1050) continue; // ahí ya están las granjas
    const n = nearMain(x, z); if (!n || n.d < 90 || n.d > 650) continue;
    if (RANCHES.some(q => Math.hypot(q.x - x, q.z - z) < 650)) continue;
    const ry = Math.atan2(n.x - x, n.z - z); RANCHES.push({ x, z, ry, name: 'Rancho' });
    // el camino sale de la entrada del rancho
    ROADS.push({ w: 5, dirt: true, pts: [[x + Math.sin(ry) * 40, z + Math.cos(ry) * 40], [n.x + (x - n.x) / n.d * 8, n.z + (z - n.z) / n.d * 8]] });
  }
}
// ---- paquete 1 (2.7): carretera del sureste con caseta de cobro, pueblo de San Isidro, hospital y desierto
// (se agrega después de los ranchos para no mover nada de lo que ya existía)
export const TOWN = { x: 2335, z: 1865, x0: 2262, x1: 2404, z0: 1655, z1: 2075, name: 'San Isidro' };
export const HOSP = { x: 2105, z: 1395, w: 44, d: 26 };
export const TOLL = { x: 1879, z: 487 }, TRAILER = { x: 2000, z: 883 };
ROADS.push({ w: 10, pts: [[1650, -210], [1800, 250], [1950, 700], [2060, 1100], [2200, 1430], [2300, 1650], [2300, 2080], [2220, 2600]] });
// desierto: al sureste, del otro lado del río
function desK(x, z) { return sstep(1380, 1620, x) * sstep(450, 800, z); }
const inTown = (x, z, m = 0) => x > TOWN.x0 - m && x < TOWN.x1 + m && z > TOWN.z0 - m && z < TOWN.z1 + m;
const inHosp = (x, z, m = 0) => Math.abs(x - HOSP.x - 22) < HOSP.w / 2 + 26 + m && Math.abs(z - HOSP.z) < HOSP.d / 2 + 14 + m;
// ---- paquete 2 (2.8): plaza comercial con cine, costa con pueblo pesquero y faro, vías del tren, retén militar y helicóptero caído
export const MALL = { x: -105, z: 690, w: 36, d: 72 }, CINE = { x: -112, z: 622, w: 26, d: 22 };
export const RETEN = { x: 1731, z: 40 }, HELI = { x: 1700, z: 1550 }, STATION = { x: 2618, z: 1940 }, TRAIN = { x: 2600, z: 560 };
export const coastX = z => 2790 + 55 * Math.sin(z / 310) + 22 * Math.sin(z / 97 + 1); // la orilla del mar, al este
export const BAY = { z: 1960, name: 'Bahía Serena' };
ROADS.push({ w: 4.6, rail: true, dirt: true, pts: [[2600, -1000], [2620, -300], [2600, 400], [2600, 2950]] });
ROADS.push({ w: 5, dirt: true, pts: [[2306, 1976], [2420, 1976], [2600, 1985], [coastX(1960) - 78, 1962]] });
const inMall = (x, z, m = 0) => x > -140 - m && x < -8 + m && z > 600 - m && z < 745 + m;
const near = (p, x, z, r) => Math.hypot(x - p.x, z - p.z) < r;
const NOGRASS = []; // rectángulos donde no sale pasto (pisos de edificios nuevos)
// ---- paquete 3 (2.9): el Periférico alrededor del valle, sus desvíos y la ciudad de Nueva Aurora al suroeste
export const RING = [[-2850, -900], [-2812, -1040], [-2700, -1080], [-1900, -1086], [-1000, -1074], [-200, -1084], [700, -1080], [1000, -1080], [1300, -1080], [2000, -1082], [2500, -1076], [2628, -1042], [2665, -920],
  [2665, 0], [2665, 900], [2665, 1700], [2665, 2400], [2665, 2800], [2630, 2925], [2520, 2950], [1600, 2950], [1400, 2950], [1150, 2950], [0, 2950], [-1000, 2950], [-2000, 2950], [-2700, 2950], [-2818, 2915], [-2850, 2800],
  [-2850, 1500], [-2850, 0], [-2850, -900]];
ROADS.push({ w: 14, ring: true, pts: RING });
// desvíos: conectan el Periférico con las carreteras que ya había y con la ciudad nueva
ROADS.push({ w: 12, pts: [[-150, 2850], [-158, 2950]] }); // carretera del sur
ROADS.push({ w: 10, pts: [[2220, 2600], [2198, 2950]] }); // carretera del sureste (San Isidro)
ROADS.push({ w: 10, pts: [[-1290, -1290], [-1272, -1080]] }); // carretera del lago
ROADS.push({ w: 10, pts: [[2090, -440], [2060, -650], [2400, -762], [2665, -780]] }); // base militar
ROADS.push({ w: 12, pts: [[-2070, 33], [-2070, 780]] }); // Avenida 6 de Nueva Aurora hasta la carretera del oeste
for (const z of [1103, 1750, 2397]) ROADS.push({ w: 12, pts: [[-2680, z], [-2850, z]] }); // calles hacia el Periférico (oeste)
for (const x of [-2436, -1826]) ROADS.push({ w: 12, pts: [[x, 2720], [x, 2950]] }); // avenidas hacia el Periférico (sur)
ROADS.push({ w: 10, pts: [[-1050, 2550], [-1200, 2530], [-1580, 2526]] }); // camino de las granjas a la ciudad
// donde una carretera nueva cruza el arroyo va sobre un terraplén con alcantarilla (no se hunde en el agua)
const CULV = [{ x: -2850, z: creekZ(-2850) }, { x: -2070, z: creekZ(-2070) }];
export const MOTEL = { x: 1620, z: 2919 };
export const BOTTLER = { x: 975, z: -150 }; // la embotelladora, junto al río
const SEGS = []; // segmentos con caja para buscarlos rápido
for (const r of ROADS) for (let i = 0; i < r.pts.length - 1; i++) {
  const [ax, az] = r.pts[i], [bx, bz] = r.pts[i + 1]; const m = r.w / 2 + 14;
  SEGS.push({ r, ax, az, bx, bz, x0: Math.min(ax, bx) - m, x1: Math.max(ax, bx) + m, z0: Math.min(az, bz) - m, z1: Math.max(az, bz) + m, len: Math.hypot(bx - ax, bz - az) });
}
// carretera más cercana: distancia y punto del centro
const RN = { d: 1e9, x: 0, z: 0, s: null };
function roadNear(x, z) {
  RN.d = 1e9; RN.s = null;
  for (const s of SEGS) {
    if (x < s.x0 || x > s.x1 || z < s.z0 || z > s.z1) continue;
    const dx = s.bx - s.ax, dz = s.bz - s.az; let t = ((x - s.ax) * dx + (z - s.az) * dz) / (s.len * s.len); t = t < 0 ? 0 : t > 1 ? 1 : t;
    const px = s.ax + dx * t, pz = s.az + dz * t; const d = Math.hypot(x - px, z - pz);
    if (d < RN.d) { RN.d = d; RN.x = px; RN.z = pz; RN.s = s; }
  }
  return RN;
}
// gasolineras: pegadas a la carretera, de frente a ella, sobre una plancha de concreto plana
export const GAS = [];
// busca junto a la carretera el tramo más recto y parejo cerca de (tx, tz): el frente de la plancha queda pegado
// a la orilla sin meterse al asfalto, y atrás no hay otra carretera
function gasSite(tx, tz) {
  let best = null;
  for (const s of SEGS) {
    if (s.r.dirt) continue; const dx = s.bx - s.ax, dz = s.bz - s.az, t0 = ((tx - s.ax) * dx + (tz - s.az) * dz) / (s.len * s.len);
    const hw = s.r.w / 2, off = hw + 17.5, alongX = Math.abs(dx) > Math.abs(dz);
    for (let k = -8; k <= 8; k++) {
      const t = t0 + k * 12 / s.len; if (t < .04 || t > .96) continue;
      const px = s.ax + dx * t, pz = s.az + dz * t, dist = Math.hypot(tx - px, tz - pz); if (dist > 170) continue;
      for (const side of [-1, 1]) {
        let x, z, ry; if (alongX) { z = pz + side * off; x = px; ry = side < 0 ? 0 : Math.PI; } else { x = px + side * off; z = pz; ry = side < 0 ? Math.PI / 2 : -Math.PI / 2; }
        if (inCity(x, z, 60) || Math.abs(x - riverX(z)) < 90 || Math.hypot(x - LAKE.x, z - LAKE.z) < LAKE.r + 60) continue;
        const c = Math.cos(ry), sn = Math.sin(ry), P = (lx, lz) => [x + lx * c + lz * sn, z - lx * sn + lz * c];
        let bad = dist * .02, lv = [];
        for (const lx of [-21, -10, 0, 10, 21]) { const [qx, qz] = P(lx, 17.3); const rn = roadNear(qx, qz); const gap = rn.s ? rn.d - rn.s.r.w / 2 : 30; bad += gap < 0 ? 8 - gap * 6 : gap * .6; if (rn.s) lv.push(roadLevel(rn.x, rn.z)); }
        for (const lx of [-21, 21]) for (const lz of [-18, 0]) { const [qx, qz] = P(lx, lz); const rn = roadNear(qx, qz); if (rn.s && rn.s !== s && rn.d < rn.s.r.w / 2 + 3) bad += 40; }
        if (lv.length > 1) bad += (Math.max(...lv) - Math.min(...lv)) * 5;
        if (!best || bad < best.bad) best = { bad, x, z, ry, px, pz, alongX };
      }
    }
  }
  if (!best) return null;
  const g = { type: 'gas', x: best.x, z: best.z, ry: best.ry, name: 'Gasolinera', rx: best.px, rz: best.pz, hx: best.alongX ? 21 : 20, hz: best.alongX ? 20 : 21, h: null };
  GAS.push(g); return g;
}
function gasPad(x, z, h) {
  for (const g of GAS) {
    const d = Math.max(Math.abs(x - g.x) - g.hx, Math.abs(z - g.z) - g.hz, 0); if (d > 16) continue;
    if (g.h === null) g.h = roadLevel(g.rx, g.rz) - .02;
    h = h + (g.h - h) * (1 - sstep(0, 16, d));
  }
  return h;
}
// zonas aplanadas (aeropuerto, base, granjas)
const FLATS = [
  { x0: AIR.x - AIR.len / 2 - 40, x1: AIR.x + AIR.len / 2 + 40, z0: AIR.z - 60, z1: AIR.z + 150 },
  { x0: BASE.x - BASE.w / 2 - 10, x1: BASE.x + BASE.w / 2 + 10, z0: BASE.z - BASE.d / 2 - 10, z1: BASE.z + BASE.d / 2 + 10 },
  { x0: TOWN.x0 - 12, x1: TOWN.x1 + 6, z0: TOWN.z0 - 10, z1: TOWN.z1 + 15 }, // pueblo
  { x0: -140, x1: -10, z0: 600, z1: 745 }, // plaza comercial y cine
  { x0: HOSP.x - HOSP.w / 2 - 8, x1: HOSP.x + HOSP.w / 2 + 45, z0: HOSP.z - HOSP.d / 2 - 14, z1: HOSP.z + HOSP.d / 2 + 16 }, // hospital y estacionamiento
];
FLATS.push({ x0: MT.AREA.x0, x1: MT.AREA.x1, z0: MT.AREA.z0, z1: MT.AREA.z1, h: 3 }); // Nueva Aurora: todo plano
function coreH(x, z) { // forma grande del terreno (sin detalle)
  let base = Math.abs(fbm(x / 800, z / 800, 3)) * 26 + 3;
  if (z > 700) base *= .25 + .75 * (1 - sstep(700, 1000, z)); // granjas: suave
  const mount = sstep(-1100, -2100, z) * (fbm(x / 520, z / 520, 4) * .55 + .7) * 250;
  const dk = desK(x, z); const dune = dk > 0 ? dk * Math.abs(fbm(x / 150 + 4, z / 150, 2)) * 7 : 0; // lomas de arena en el desierto
  return base + mount + dune;
}
function rawH(x, z) {
  // lomas medianas y bordos pequeños en todo el campo (más suaves en las granjas)
  let h = coreH(x, z) + (fbm(x / 160, z / 160, 3) * 4.2 + fbm(x / 55 + 3, z / 55, 2) * 1.2) * (z > 800 ? .35 : 1);
  const city = sstep(CITY + 15, CITY + 130, Math.max(Math.abs(x), Math.abs(z)));
  h = h * city - .02 * (1 - city);
  for (const f of FLATS) if (!f.h) f.h = coreH((f.x0 + f.x1) / 2, (f.z0 + f.z1) / 2) * .6 + 1;
  for (const f of FLATS) { const dx = Math.max(f.x0 - x, 0, x - f.x1), dz = Math.max(f.z0 - z, 0, z - f.z1); const k = 1 - sstep(0, 60, Math.hypot(dx, dz)); if (k > 0) h = h + (f.h - h) * k; }
  return h;
}
function carve(x, z, h) {
  const dr = Math.abs(x - riverX(z)); if (dr < 110) h = h * sstep(40, 100, dr) + (-3.2) * (1 - sstep(38, 54, dr));
  if (x < -900) { const dc = Math.abs(z - creekZ(x)); if (dc < 34) h = h * sstep(8, 30, dc) + (-1.8) * (1 - sstep(6, 11, dc)); }
  const dl = Math.hypot(x - LAKE.x, z - LAKE.z); if (dl < LAKE.r + 130) h = h * sstep(LAKE.r, LAKE.r + 120, dl) + (-4.5) * (1 - sstep(LAKE.r - 40, LAKE.r, dl));
  const dc = coastX(z) - x; if (dc < 170) { const beach = .55 + Math.max(0, dc) * .01; h = h + (beach - h) * (1 - sstep(25, 170, dc)); if (dc < 0) h = Math.max(-7, Math.min(h, .55 + dc * .14)); } // playa y mar
  return h;
}
const bridgeB = (x, z) => DECK * (1 - sstep(62, 112, Math.abs(x - riverX(z))));
// nivel de la carretera en su punto central
function roadLevel(px, pz) { const c = sstep(CITY + 15, CITY + 130, Math.max(Math.abs(px), Math.abs(pz))); let h = carve(px, pz, flatAt(px, pz, coreH(px, pz) * c - .02 * (1 - c))); for (const q of CULV) { const d = Math.hypot(px - q.x, pz - q.z); if (d < 60) h = Math.max(h, h + (1.1 - h) * (1 - sstep(25, 60, d))); } return Math.max(h, bridgeB(px, pz)); }
function flatAt(x, z, h) { for (const f of FLATS) { const dx = Math.max(f.x0 - x, 0, x - f.x1), dz = Math.max(f.z0 - z, 0, z - f.z1); const k = 1 - sstep(0, 60, Math.hypot(dx, dz)); if (k > 0) h = h + (f.h - h) * k; } return h; }
export function heightAt(x, z) {
  let h = carve(x, z, rawH(x, z));
  // primero las zonas aplanadas (gasolineras, casas); la carretera va encima y siempre gana
  if (GAS.length) h = gasPad(x, z, h);
  if (PADS.length && !padOff) h = housePad(x, z, h);
  const r = roadNear(x, z);
  if (r.s) {
    const onDeck = Math.abs(r.x - riverX(r.z)) < 62; const hw = r.s.r.w / 2;
    if (!onDeck) { // acotamiento al ras del asfalto (sin escalón) y, en los cortes del cerro, un tramo plano antes de que suba el talud
      const rl = roadLevel(r.x, r.z), want = rl - .14 + .12 * sstep(hw - 1, hw + .6, r.d), cut = h > want;
      const k = 1 - sstep(cut ? hw + 4 : hw + .5, cut ? hw + 15 : hw + 12, r.d); if (k > 0) h = h + (want - h) * k; }
  }
  // la plancha de la gasolinera manda dentro de su área (sin tapar el asfalto)
  if (GAS.length && (!r.s || r.d > r.s.r.w / 2 + .3)) for (const g of GAS) {
    if (g.h === null) continue; const d = Math.max(Math.abs(x - g.x) - g.hx, Math.abs(z - g.z) - g.hz, 0); if (d < 3) h = h + (g.h - h) * (1 - sstep(0, 3, d));
  }
  return h;
}
// terreno aplanado bajo las casas del campo (se calcula la altura del centro la primera vez)
const PADS = []; let padOff = false;
// dentro de una casa, granero o gasolinera (ahí no crece pasto ni hay piedras)
function onPad(x, z) { if (inTown(x, z, 2) || inHosp(x, z) || inMall(x, z) || MT.noGrass(x, z)) return true; for (const q of NOGRASS) if (x > q[0] && x < q[1] && z > q[2] && z < q[3]) return true; for (const p of PADS) if (Math.abs(x - p.x) < p.hx + 1 && Math.abs(z - p.z) < p.hx + 1) return true; for (const g of GAS) if (Math.abs(x - g.x) < g.hx + 1 && Math.abs(z - g.z) < g.hz + 1) return true; return false; }
function housePad(x, z, h) {
  for (const p of PADS) {
    const d = Math.max(Math.abs(x - p.x) - p.hx, Math.abs(z - p.z) - p.hx, 0); if (d > 14) continue;
    if (p.h === null) { padOff = true; let s2 = 0; for (const [a, b] of [[0, 0], [-p.hx, -p.hx], [p.hx, -p.hx], [-p.hx, p.hx], [p.hx, p.hx]]) s2 += heightAt(p.x + a, p.z + b); padOff = false; p.h = s2 / 5; }
    h = h + (p.h - h) * (1 - sstep(0, 14, d));
  }
  return h;
}
// altura donde se camina: el puente y el fondo del agua (el agua llega a la cintura)
let curbFn = null; export function setCurb(f) { curbFn = f; }
export function walkHeight(x, z) {
  const r = roadNear(x, z);
  if (r.s && r.d < r.s.r.w / 2 + .3 && Math.abs(r.x - riverX(r.z)) < 64) return DECK + .3;
  let h = Math.max(heightAt(x, z), -1.3);
  if (r.s && !r.s.r.dirt && r.d < r.s.r.w / 2 + .2 && !(Math.abs(x) < CITY + 20 && Math.abs(z) < CITY + 20)) h = Math.max(h, roadLevel(r.x, r.z) + .02); // se pisa el asfalto, no la tierra de abajo
  if (x < -1400 && x > -2900 && z > 600) return h + MT.curb(x, z);
  return curbFn && Math.abs(x) < CITY + 20 && Math.abs(z) < CITY + 20 ? Math.max(h, curbFn(x, z)) : h;
}
export const WATER_Y = -.42;
export function inWater(x, z) { return walkHeight(x, z) < WATER_Y - .1; }
export function inCity(x, z, m = 0) { return Math.abs(x) < CITY + m && Math.abs(z) < CITY + m; }
const isFarm = (x, z) => z > 760 && x > -1400 && x < 1050 && !inCity(x, z, 120);
function forestDensity(x, z) {
  if (inCity(x, z, 30)) return 0;
  if (isFarm(x, z)) return .04;
  if (Math.abs(x - riverX(z)) < 64) return 0;
  if (Math.hypot(x - LAKE.x, z - LAKE.z) < LAKE.r + 25) return 0;
  if (x < -900 && Math.abs(z - creekZ(x)) < 12) return 0;
  for (const f of FLATS) if (x > f.x0 - 30 && x < f.x1 + 30 && z > f.z0 - 30 && z < f.z1 + 30) return 0;
  const r = roadNear(x, z); if (r.s && r.d < r.s.r.w / 2 + 5) return 0;
  for (const p of CLEAR) if (Math.abs(x - p.x) < p.r && Math.abs(z - p.z) < p.r) return 0;
  let d = fbm(x / 520, z / 520, 3) * .8 + .28; d += .5 * sstep(-650, -1100, x) + .3 * sstep(-900, -1300, z) + .15 * sstep(1250, 1500, x) * sstep(100, 350, z);
  // junto a la ciudad el bosque empieza ralo: árboles sueltos que se van juntando
  return d * (.35 + .65 * sstep(CITY + 40, CITY + 260, Math.max(Math.abs(x), Math.abs(z)))) * (1 - .97 * desK(x, z)) * sstep(30, 140, coastX(z) - x);
}
export function zoneName(x, z) {
  if (inCity(x, z, 30)) return null;
  if (MT.inArea(x, z, 10)) return MT.zone(x, z) || MT.MET.name;
  if (Math.abs(x - BASE.x) < BASE.w / 2 + 40 && Math.abs(z - BASE.z) < BASE.d / 2 + 40) return 'Base militar';
  if (Math.abs(x - AIR.x) < AIR.len / 2 + 60 && z > AIR.z - 80 && z < AIR.z + 170) return 'Aeropuerto';
  if (inTown(x, z, 40)) return 'Pueblo San Isidro';
  if (inMall(x, z, 30)) return 'Plaza Las Fuentes';
  if (Math.abs(z - BAY.z) < 190 && coastX(z) - x < 200) return BAY.name;
  if (near(RETEN, x, z, 70)) return 'Retén militar';
  if (near(HELI, x, z, 60)) return 'Helicóptero caído';
  if (near(STATION, x, z, 60)) return 'Estación del tren';
  if (inHosp(x, z, 30)) return 'Hospital General';
  if (Math.hypot(x - LAKE.x, z - LAKE.z) < LAKE.r + 220) return 'Lago Azul';
  if (Math.abs(x - riverX(z)) < 120) return 'Río Claro';
  if (z < -1250) return 'Sierra Norte';
  if (isFarm(x, z)) return 'Granjas del Sur';
  if (x < -900) return 'Bosque Viejo';
  if (coastX(z) - x < 150) return 'Costa';
  if (desK(x, z) > .5) return 'Desierto';
  return 'Afueras';
}
// lugares peligrosos: más zombies y de otro tipo
export function dangerAt(x, z) {
  if (Math.abs(x - BASE.x) < BASE.w / 2 + 60 && Math.abs(z - BASE.z) < BASE.d / 2 + 60) return { kind: 'soldier', mult: 1.6, mil: true };
  if (Math.abs(x - AIR.x) < AIR.len / 2 + 60 && z > AIR.z - 80 && z < AIR.z + 170) return { kind: null, mult: 1.1 };
  if (inCity(x, z, 40)) return { kind: null, mult: 1 };
  if (MT.inArea(x, z, 20)) return MT.danger(x, z);
  if (inHosp(x, z, 40)) return { kind: null, mult: 1.6 };
  if (near(RETEN, x, z, 70)) return { kind: 'soldier', mult: 1.3, mil: true };
  if (near(HELI, x, z, 50)) return { kind: 'soldier', mult: .9, mil: true };
  if (inMall(x, z, 30)) return { kind: null, mult: 1.25 };
  if (coastX(z) - x < 220) return { kind: null, mult: Math.abs(z - BAY.z) < 190 ? .7 : .4 };
  if (inTown(x, z, 50)) return { kind: null, mult: 1.05 };
  return { kind: null, mult: desK(x, z) > .5 ? .38 : .45 };
}

// ---------------------------------------------------------------- texturas y materiales

let rr = mulberry(1); const R = (a, b) => a + rr() * (b - a); const pick = a => a[Math.floor(rr() * a.length)];
function ns(g, w, h, n, cols, a, s = 3) { for (let i = 0; i < n; i++) { g.globalAlpha = a * rr(); g.fillStyle = pick(cols); g.fillRect(rr() * w, rr() * h, R(1, s), R(1, s)); } g.globalAlpha = 1; }
// textura de detalle en gris (el color lo pone cada vértice): pasto, tierra y piedritas
const detailTex = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#d4d4d4'; g.fillRect(0, 0, w, h); ns(g, w, h, 16000, ['#ffffff', '#b0b0b0', '#9a9a9a', '#e8e8e8'], .55, 3);
  for (let i = 0; i < 1400; i++) { const x = rr() * w, y = rr() * h, l = R(3, 9); g.strokeStyle = pick(['rgba(255,255,255,.35)', 'rgba(120,120,120,.35)', 'rgba(170,170,170,.4)']); g.lineWidth = 1; g.beginPath(); g.moveTo(x, y); g.lineTo(x + R(-2, 2), y - l); g.stroke(); } }, [1, 1]);
const terrainMat = PI.terreno(new THREE.MeshLambertMaterial({ vertexColors: true, map: detailTex }));
const farMat = new THREE.MeshLambertMaterial({ vertexColors: true });
const farmK = (x, z) => sstep(700, 900, z) * sstep(-1500, -1300, x) * (1 - sstep(1000, 1150, x)) * (inCity(x, z, 110) ? 0 : 1);
const clipU = { uC: { value: new THREE.Vector2(1e6, 1e6) }, uR: { value: 0 } };
function clipShader(mat) {
  mat.onBeforeCompile = sh => {
    sh.uniforms.uC = clipU.uC; sh.uniforms.uR = clipU.uR;
    sh.vertexShader = 'varying vec3 vWp;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvec4 _wp = vec4(transformed,1.0);\n#ifdef USE_INSTANCING\n_wp = instanceMatrix * _wp;\n#endif\nvWp = (modelMatrix * _wp).xyz;');
    sh.fragmentShader = 'varying vec3 vWp;\nuniform vec2 uC;\nuniform float uR;\n' + sh.fragmentShader.replace('void main() {', 'void main() {\nif (max(abs(vWp.x-uC.x),abs(vWp.z-uC.y)) < uR) discard;');
  };
}
clipShader(farMat);
const barkTex = canvasTex(64, 128, (g, w, h) => { g.fillStyle = '#4a3a2c'; g.fillRect(0, 0, w, h); for (let i = 0; i < 30; i++) { g.strokeStyle = `rgba(${R(20, 40) | 0},${R(15, 30) | 0},10,${R(.4, .8)})`; g.lineWidth = R(1, 3); const x = R(0, w); g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + R(-6, 6), h * .3, x + R(-6, 6), h * .6, x + R(-4, 4), h); g.stroke(); } });
const leafTex = canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#4a6a34'; g.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { g.fillStyle = pick(['#3c5a2a', '#5a7e3a', '#6d8f42', '#34502a', '#7a9a48']); g.beginPath(); g.ellipse(rr() * w, rr() * h, R(1.5, 4), R(1, 2.5), R(0, 3), 0, 7); g.fill(); } });
const barkMat = new THREE.MeshLambertMaterial({ map: barkTex });
const leafMat = PI.hoja(new THREE.MeshLambertMaterial({ map: leafTex }));
const farTreeMat = new THREE.MeshLambertMaterial({ color: 0x4a5e36 }); clipShader(farTreeMat);
const rockMat = new THREE.MeshLambertMaterial({ map: canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#7d7a72'; g.fillRect(0, 0, w, h); ns(g, w, h, 2500, ['#5e5b55', '#9a968c', '#6e6a62', '#58604a'], .6, 4); }) });
const asphaltT = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#3c3d3e'; g.fillRect(0, 0, w, h); ns(g, w, h, 9000, ['#2c2d2e', '#505152', '#45403a'], .7, 3); g.fillStyle = '#d8c34a'; g.fillRect(w / 2 - 3, 0, 2, h * .55); g.fillRect(w / 2 + 1, 0, 2, h * .55); g.fillStyle = '#dcdcd4'; g.fillRect(8, 0, 3, h); g.fillRect(w - 11, 0, 3, h); for (let i = 0; i < 6; i++) { g.strokeStyle = 'rgba(15,15,15,.5)'; g.lineWidth = 1; g.beginPath(); let x = R(0, w), y = R(0, h); g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += R(-14, 14); y += R(-14, 14); g.lineTo(x, y); } g.stroke(); } });
const dirtT = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#8a7458'; g.fillRect(0, 0, w, h); ns(g, w, h, 12000, ['#6a5a44', '#a08a6a', '#7a6a50'], .8, 4); g.fillStyle = 'rgba(90,120,50,.55)'; g.fillRect(w * .44, 0, w * .12, h); });
const roadMat = PI.calleCampo(new THREE.MeshStandardMaterial({ map: asphaltT, roughness: 1, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
const dirtMat = PI.tierra(new THREE.MeshLambertMaterial({ map: dirtT, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
// agua: turbia (verde-café, casi no deja ver el fondo) con oleaje fino que se mueve con la corriente
const waterNorm = (() => { const N = 256, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'), im = g.createImageData(N, N), d = im.data;
  const W = []; let sd = 7; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 14; i++) W.push([Math.round(rnd() * 8 - 4) || 1, Math.round(rnd() * 8 - 4), rnd() * 6.28, .5 / (1 + i * .35)]); // ondas con frecuencias enteras: se repite sin costuras
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let hx = 0, hy = 0; for (const [fx, fy, ph, a] of W) { const k = 2 * Math.PI * (fx * x + fy * y) / N + ph, cc = Math.cos(k) * a; hx += cc * fx; hy += cc * fy; }
    const nx = -hx * .09, ny = -hy * .09, l = Math.hypot(nx, ny, 1), o = (y * N + x) * 4; d[o] = (nx / l * .5 + .5) * 255; d[o + 1] = (ny / l * .5 + .5) * 255; d[o + 2] = (1 / l * .5 + .5) * 255; d[o + 3] = 255; }
  g.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, 1); return t; })();
const waterMat = new THREE.MeshStandardMaterial({ color: 0x1c2a22, roughness: .3, metalness: 0, transparent: true, opacity: .95, envMapIntensity: .3, normalMap: waterNorm, normalScale: new THREE.Vector2(.55, .55), side: THREE.DoubleSide });
// la corriente: mueve el oleaje poco a poco
// de noche el agua casi no refleja (antes se veía blanca por reflejar el cielo de día)
export function waterTick(dt, env, dayK) { waterNorm.offset.x += dt * .012; waterNorm.offset.y += dt * .021; if (env && waterMat.envMap !== env) { waterMat.envMap = env; waterMat.needsUpdate = true; } waterMat.envMapIntensity = .03 + .32 * dayK * dayK; }
const plank = col => canvasTex(128, 128, (g, w, h) => { g.fillStyle = col; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 12) { g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(0, y, w, 2); } ns(g, w, h, 1500, ['#000', '#fff', '#3a2a1a'], .12, 3); });
const M = {
  red: new THREE.MeshLambertMaterial({ map: plank('#8a2a1e') }), white: new THREE.MeshLambertMaterial({ map: plank('#ded7c4') }), wood: new THREE.MeshLambertMaterial({ map: plank('#7a6044') }),
  roof: new THREE.MeshLambertMaterial({ color: 0x4e4c48 }), metal: new THREE.MeshStandardMaterial({ color: 0xb9bcbf, roughness: .45, metalness: .75 }), olive: new THREE.MeshLambertMaterial({ color: 0x5d6448 }),
  redbox: new THREE.MeshLambertMaterial({ color: 0xa82a1e }), olive2: new THREE.MeshLambertMaterial({ color: 0x4a503a }), sand: new THREE.MeshLambertMaterial({ color: 0xa8976e }), conc: new THREE.MeshLambertMaterial({ color: 0x9a9890 }), dark: new THREE.MeshLambertMaterial({ color: 0x1c1d1e }),
  glass: new THREE.MeshStandardMaterial({ color: 0x5a7380, roughness: .1, metalness: .6 }), hay: new THREE.MeshLambertMaterial({ color: 0xc4a050 }), green: new THREE.MeshLambertMaterial({ color: 0x2c6a2a }),
  yellow: new THREE.MeshLambertMaterial({ color: 0xd8b21c }), plane: new THREE.MeshStandardMaterial({ color: 0xeeeeee, roughness: .4, metalness: .3 }), blue: new THREE.MeshLambertMaterial({ color: 0x1d4f8a }),
  burnt: new THREE.MeshLambertMaterial({ color: 0x241f1c }), canvas: new THREE.MeshLambertMaterial({ color: 0x6a6e4e, side: THREE.DoubleSide }), fence: new THREE.MeshLambertMaterial({ color: 0x8a7254 }),
  rust: new THREE.MeshLambertMaterial({ color: 0x6a4030 }), sign: new THREE.MeshLambertMaterial({ color: 0xc8c0a8 }),
  glassT: new THREE.MeshStandardMaterial({ color: 0x9ab4c0, roughness: .05, metalness: .2, transparent: true, opacity: .32, depthWrite: false, side: THREE.DoubleSide }),
  floor: new THREE.MeshStandardMaterial({ color: 0xb8b4aa, roughness: .35 }), lamp: new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff4e0, emissiveIntensity: .9 }),
  inner: new THREE.MeshLambertMaterial({ color: 0xd8d4c8 }), seat: new THREE.MeshLambertMaterial({ color: 0x2a4a6a }), bag: new THREE.MeshLambertMaterial({ color: 0x3a3430 }),
  blood: new THREE.MeshBasicMaterial({ color: 0x4a0604, transparent: true, opacity: .85, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }),
  crate: new THREE.MeshLambertMaterial({ color: 0x54583e }), bunk: new THREE.MeshLambertMaterial({ color: 0x5a5e54 }), sheet: new THREE.MeshLambertMaterial({ color: 0x6e7460 }),
};
for (const k of ['red', 'white', 'wood', 'fence']) PI.madera(M[k]); PI.concreto(M.conc); PI.cuarto(M.inner); M.floor.color.set(0x948e84); M.floor.roughness = .6; PI.pisoAdentro(M.floor); PI.teja(M.roof);
// mancha de sangre en el piso (círculos irregulares)
const bloodTex = canvasTex(128, 128, (g, w, h) => { g.clearRect(0, 0, w, h); for (let i = 0; i < 16; i++) { g.fillStyle = `rgba(${70 + Math.random() * 40 | 0},4,2,${.55 + Math.random() * .4})`; g.beginPath(); g.ellipse(64 + (Math.random() - .5) * 60, 64 + (Math.random() - .5) * 60, 4 + Math.random() * 22, 3 + Math.random() * 14, Math.random() * 3, 0, 7); g.fill(); } });
M.blood.map = bloodTex; M.blood.color.set(0xffffff);
const crop = (cols, tall) => canvasTex(128, 128, (g, w, h) => { g.clearRect(0, 0, w, h); for (let i = 0; i < (tall ? 18 : 60); i++) { const x = R(6, w - 6), hh = R(h * .5, h * .98), b = R(-14, 14); g.strokeStyle = pick(cols); g.lineWidth = tall ? R(3, 5) : R(1.5, 3); g.beginPath(); g.moveTo(x, h); g.quadraticCurveTo(x + b * .3, h - hh * .5, x + b, h - hh); g.stroke(); if (tall) { g.fillStyle = pick(cols); g.beginPath(); g.ellipse(x + b * .6, h - hh * .62, 6, 2.5, b / 20, 0, 7); g.fill(); } } });
// pasto alto silvestre (manojos de hierba y espigas secas, se tiñe por instancia)
const weedMat = new THREE.MeshLambertMaterial({ map: crop(['#d8e0b0', '#c8d098', '#e8e4c0', '#b8c088'], true), alphaTest: .45, side: THREE.DoubleSide }); PI.pastoAlto(weedMat, [2.3, 1.75, 2.2]);
const cropMats = [new THREE.MeshLambertMaterial({ map: crop(['#7a8a3a', '#8a9a40', '#6a7a32', '#a09848'], true), alphaTest: .45, side: THREE.DoubleSide }), new THREE.MeshLambertMaterial({ map: crop(['#c8a850', '#b89840', '#d8bc68', '#a88a38'], false), alphaTest: .45, side: THREE.DoubleSide })]; PI.pastoAlto(cropMats[1], [1.5, 1.35, 1.0]);

// ---------------------------------------------------------------- geometrías
function noisy(geo, amt, seed) { const r = mulberry(seed); const p = geo.attributes.position; const cache = new Map(); for (let i = 0; i < p.count; i++) { const k = p.getX(i).toFixed(3) + p.getY(i).toFixed(3) + p.getZ(i).toFixed(3); let n = cache.get(k); if (n === undefined) { n = (r() - .5) * amt; cache.set(k, n); } const x = p.getX(i), y = p.getY(i), z = p.getZ(i), l = Math.hypot(x, y, z) || 1; p.setXYZ(i, x + x / l * n, y + y / l * n * .6, z + z / l * n); } geo.computeVertexNormals(); return geo; }
const TG = {};
{
  const ls = []; for (let i = 0; i < 4; i++) ls.push(noisy(new THREE.ConeGeometry(2.7 - i * .52, 3, 8, 1).translate(0, 2.8 + i * 1.6, 0), .35, 10 + i));
  TG.pineT = new THREE.CylinderGeometry(.14, .3, 8, 5).translate(0, 4, 0); TG.pineL = mergeGeometries(ls.map(g => g.toNonIndexed ? g.toNonIndexed() : g));
  const ob = []; for (let i = 0; i < 4; i++) { const a = i / 4 * 6.28, r = i ? 1.5 : 0; ob.push(noisy(new THREE.IcosahedronGeometry(i ? 1.9 : 2.4, 1), .5, 30 + i).translate(Math.cos(a) * r, i ? 5.6 : 6.6, Math.sin(a) * r)); }
  TG.oakT = mergeGeometries([new THREE.CylinderGeometry(.2, .38, 5.2, 6).translate(0, 2.6, 0), new THREE.CylinderGeometry(.07, .14, 2.6, 5).rotateZ(.7).translate(.7, 4.6, 0), new THREE.CylinderGeometry(.07, .14, 2.6, 5).rotateZ(-.7).rotateY(2).translate(-.4, 4.6, .5)]);
  TG.oakL = mergeGeometries(ob);
  TG.bush = noisy(new THREE.IcosahedronGeometry(1, 1), .4, 50).scale(1, .7, 1).translate(0, .4, 0);
  TG.rock = noisy(new THREE.IcosahedronGeometry(1, 0), .45, 60);
  TG.far = mergeGeometries([new THREE.ConeGeometry(4.5, 13, 5, 1).translate(0, 8.5, 0), new THREE.CylinderGeometry(.3, .4, 3, 4).translate(0, 1.5, 0)].map(g => g.index ? g.toNonIndexed() : g));
  TG.toolbox = mergeGeometries([new THREE.BoxGeometry(.52, .22, .24).translate(0, .11, 0), new THREE.BoxGeometry(.36, .03, .03).translate(0, .29, 0), new THREE.BoxGeometry(.03, .07, .03).translate(-.17, .25, 0), new THREE.BoxGeometry(.03, .07, .03).translate(.17, .25, 0)]);
  TG.dumpster = mergeGeometries([new THREE.BoxGeometry(1.9, 1.25, 1.1).translate(0, .72, 0), new THREE.BoxGeometry(2, .08, 1.2).translate(0, 1.38, 0)]);
  TG.toolbox.name = 'caja-h'; TG.dumpster.name = 'contenedor';
  TG.weed = mergeGeometries([0, 1.05, 2.1].map(a => new THREE.PlaneGeometry(1.3, 1).translate(0, .5, 0).rotateY(a)));
  TG.crop = mergeGeometries([new THREE.PlaneGeometry(1, 1).translate(0, .5, 0), new THREE.PlaneGeometry(1, 1).translate(0, .5, 0).rotateY(Math.PI / 2)]);
  TG.post = new THREE.BoxGeometry(.14, 1.3, .14).translate(0, .65, 0); TG.rail = new THREE.BoxGeometry(1, .1, .06);
}

// ---------------------------------------------------------------- estado
let scene, hooks = {}, quality = 1, models = {};
const chunks = new Map(); const queue = [];
const animals = []; const birds = [];
const poiDone = new Set();
export const POIS = [];
const CLEAR = []; // claros alrededor de los lugares
let farMesh, farTrees, waterGroup, citySil;

// lugares fijos del mundo
function makePOIs() {
  const r = mulberry(4242);
  POIS.push({ type: 'base', x: BASE.x, z: BASE.z, name: 'Base militar' });
  POIS.push({ type: 'air', x: AIR.x, z: AIR.z + 60, name: 'Aeropuerto' });
  for (const [tx, tz] of [[40, 600], [-1100, 40], [850, 30], [-1650, 70], [-40, -560], [110, 1700]]) { const g = gasSite(tx, tz); if (g) POIS.push(g); }
  for (const q of RANCHES) POIS.push({ type: 'ranch', x: q.x, z: q.z, ry: q.ry, name: 'Rancho' });
  POIS.push({ type: 'cabin', x: -1335, z: -1330, ry: .8, name: 'Cabaña del lago' });
  POIS.push({ type: 'cabin', x: -2250, z: 360, ry: 2.2, name: 'Cabaña de cazadores' });
  POIS.push({ type: 'camp', x: -1640, z: -40, name: 'Campamento abandonado' });
  POIS.push({ type: 'tower', x: 250, z: -1930, name: 'Torre de guardabosques' });
  POIS.push({ type: 'tower', x: 2100, z: 900, name: 'Torre de vigilancia' });
  POIS.push({ type: 'plant', x: BOTTLER.x, z: BOTTLER.z, name: 'Embotelladora Chispa Verde' }); // donde empezó todo
  let n = 0;
  for (let k = 0; k < 400 && n < 10; k++) {
    const x = -1250 + r() * 2200, z = 980 + r() * 1850;
    if (Math.abs(x - riverX(z)) < 160) continue; const rd = roadNear(x, z); if (rd.s && rd.d < 45) continue;
    if (POIS.some(p => Math.hypot(p.x - x, p.z - z) < 330)) continue;
    POIS.push({ type: 'farm', x, z, ry: Math.floor(r() * 4) * Math.PI / 2, name: 'Granja', seed: k }); n++;
  }
  for (const p of POIS) {
    const R2 = Math.round((p.ry || 0) / (Math.PI / 2)) * Math.PI / 2, pad = (lx, lz, hx) => { const [a, b] = rot(p.x, p.z, R2, lx, lz); PADS.push({ x: a, z: b, hx, h: null }); };
    if (p.type === 'cabin') pad(0, 1.2, 7); else if (p.type === 'farm') { pad(16, 5.3, 8); pad(-18, 0, 12.5); } else if (p.type === 'ranch') pad(0, 9.3, 9.5); else if (p.type === 'camp') pad(0, 0, 11); else if (p.type === 'plant') { pad(0, 0, 34); pad(0, 30, 22); } else if (p.type === 'tower') { pad(0, 0, 4); TOWERS.push({ x: p.x, z: p.z, y: null, gy: null }); }
  }
  for (const p of POIS) CLEAR.push({ x: p.x, z: p.z, r: p.type === 'farm' || p.type === 'ranch' ? 70 : p.type === 'cabin' ? 38 : p.type === 'gas' ? 38 : p.type === 'base' || p.type === 'air' ? 10 : 30 });
  CLEAR.push({ x: (-1335 + LAKE.x) / 2, z: (-1330 + LAKE.z) / 2, r: 70 });
  // milpas junto a cada rancho (atrás de la casa)
  for (const q of RANCHES) { const bx = q.x - Math.sin(q.ry) * 85, bz = q.z - Math.cos(q.ry) * 85; POIS.push({ type: 'field', x: bx, z: bz, w: 70, d: 50, kind: 0 }); CLEAR.push({ x: bx, z: bz, r: 40 }); }
  // campos de cultivo
  for (let k = 0; k < 900; k++) {
    const x = -1350 + r() * 2350, z = 850 + r() * 2050, w = 60 + r() * 70, d = 40 + r() * 50;
    if (Math.abs(x - riverX(z)) < 120) continue; let ok = true;
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const rd = roadNear(x + i * w / 2, z + j * d / 2); if (rd.s && rd.d < rd.s.r.w / 2 + 6) ok = false; }
    if (!ok || POIS.some(p => p.type !== 'field' && Math.hypot(p.x - x, p.z - z) < 70) || POIS.some(p => p.type === 'field' && Math.abs(p.x - x) < (p.w + w) / 2 + 6 && Math.abs(p.z - z) < (p.d + d) / 2 + 6)) continue;
    POIS.push({ type: 'field', x, z, w, d, kind: r() < .5 ? 0 : r() < .6 ? 1 : 2 });
    if (POIS.filter(p => p.type === 'field').length > 70) break;
  }
  // paquete 1: pueblo de San Isidro (cada edificio es un lugar: se carga con su cuadro), hospital, caseta y tráiler
  { const r2 = mulberry(2700); const T = (k, x, z, o = {}) => POIS.push({ type: 'town', k, x, z, name: TOWN.name, ...o }); let c = 0;
    const casa = (x, z, face) => T('casa', x, z, { face, col: c++ * 3 + Math.floor(r2() * 3), burnt: r2() < .15, door: Math.round((r2() - .5) * 30) / 10 });
    for (const zz of [1672, 1700, 1735, 1770, 1920, 1960, 2000, 2040]) casa(2283, zz, 'e');
    for (const zz of [1672, 1705, 1740, 1825, 1965, 2005, 2045]) casa(2317, zz, 'w');
    T('farmacia', 2282.5, 1830); T('tienda', 2282.5, 1872); T('ferre', 2322, 1930); T('policia', 2322, 1800); T('iglesia', 2388, 1865); T('plaza', 2340, 1865); T('entrada', 2300, 1630);
    POIS.push({ type: 'hosp', x: HOSP.x, z: HOSP.z, name: 'Hospital General' });
    POIS.push({ type: 'caseta', x: TOLL.x, z: TOLL.z, name: 'Caseta de cobro' }); POIS.push({ type: 'trailer', x: TRAILER.x, z: TRAILER.z, name: 'Tráiler volcado' });
    for (const p of [TOLL, TRAILER]) CLEAR.push({ x: p.x, z: p.z, r: 40 }); }
  // paquete 2: plaza comercial, cine, retén, helicóptero, tren, estación y pueblo pesquero
  { const r3 = mulberry(2800);
    POIS.push({ type: 'mall', x: MALL.x, z: MALL.z, name: 'Plaza Las Fuentes' }); POIS.push({ type: 'cine', x: CINE.x, z: CINE.z, name: 'Cine' });
    POIS.push({ type: 'reten', x: RETEN.x, z: RETEN.z, name: 'Retén militar' }); POIS.push({ type: 'heli', x: HELI.x, z: HELI.z, name: 'Helicóptero caído' });
    POIS.push({ type: 'tren', x: TRAIN.x, z: TRAIN.z, name: 'Tren detenido' }); POIS.push({ type: 'estacion', x: STATION.x, z: STATION.z, name: 'Estación' });
    let c = 0; for (const zz of [1905, 1930, 1990, 2015, 2040]) { const hx = coastX(zz) - 70; POIS.push({ type: 'town', k: 'casa', x: hx, z: zz, face: 'e', col: 20 + c++ * 2 + Math.floor(r3() * 2), burnt: r3() < .12, door: Math.round((r3() - .5) * 20) / 10, name: BAY.name }); NOGRASS.push([hx - 6, hx + 6, zz - 6, zz + 6]); }
    POIS.push({ type: 'bahia', k: 'muelle', x: coastX(1945), z: 1945, name: 'Muelle' });
    POIS.push({ type: 'bahia', k: 'palapas', x: coastX(1985) - 32, z: 1985, name: 'Palapa' });
    POIS.push({ type: 'bahia', k: 'faro', x: coastX(1790) - 14, z: 1790, name: 'Faro' });
    NOGRASS.push([coastX(1985) - 40, coastX(1985) - 24, 1977, 1993], [STATION.x - 20, STATION.x + 12, STATION.z - 28, STATION.z + 28], [coastX(1790) - 36, coastX(1790) - 2, 1778, 1802]);
    for (const p of [RETEN, HELI, STATION]) CLEAR.push({ x: p.x, z: p.z, r: 45 }); CLEAR.push({ x: TRAIN.x, z: TRAIN.z + 55, r: 70 }); }
  // paquete 3 (2.9): el Periférico, con su gasolinera, el motel, letreros verdes, espectaculares y alcantarillas
  { const g = gasSite(1880, 2950); if (g) { g.name = 'Gasolinera del Periférico'; POIS.push(g); }
    POIS.push({ type: 'motel', x: MOTEL.x, z: MOTEL.z - 22, name: 'Motel El Descanso' }); GAS.push({ type: 'pad', x: MOTEL.x, z: MOTEL.z - 20, hx: 35, hz: 22, rx: MOTEL.x, rz: MOTEL.z + 18, h: null }); // el motel y su estacionamiento quedan a nivel NOGRASS.push([MOTEL.x - 34, MOTEL.x + 34, MOTEL.z - 46, MOTEL.z - 6]); CLEAR.push({ x: MOTEL.x, z: MOTEL.z - 25, r: 45 });
    const HS = [[-2837, 1040, Math.PI, 'NUEVA AURORA  →  SALIDA 1'], [-2837, 1690, Math.PI, 'NUEVA AURORA CENTRO  →'], [-2837, 2340, Math.PI, 'COLONIA LOS ÁLAMOS  →'],
      [-2380, 2937, Math.PI / 2, 'NUEVA AURORA  ↑'], [-1770, 2937, Math.PI / 2, 'PLAZA DE LA AURORA  ↑'], [-95, 2937, Math.PI / 2, 'GRANJAS · CIUDAD  ↑'], [2255, 2937, Math.PI / 2, 'SAN ISIDRO · BAHÍA SERENA  ↑'],
      [2652, -720, 0, 'BASE MILITAR  ←'], [-1215, -1067, Math.PI / 2, 'LAGO AZUL  ↓'], [1700, 2937, Math.PI / 2, 'MOTEL EL DESCANSO  ←'], [-1520, 2937, -Math.PI / 2, 'NUEVA AURORA  ↑']];
    for (const [x, z, ry, text] of HS) POIS.push({ type: 'hsign', x, z, ry, text, name: 'Periférico' });
    const BB = [[-2876, 600, Math.PI / 2, 'BURBUJA · el refresco de la ciudad', '#d8262a', '#ffffff'], [-1500, -1108, 0, 'AEROLÍNEAS CÓNDOR · vuela más lejos', '#1d4a8a', '#ffd040'], [600, -1108, 0, 'LLANTAS EL CAMINO', '#202020', '#f0c020'],
      [2692, 300, -Math.PI / 2, 'PIZZA DON CHUY · llega caliente', '#f0c020', '#8a1a10'], [2692, 1300, -Math.PI / 2, 'SEGUROS LA ROCA · siempre contigo', '#0e4a6a', '#ffffff'], [900, 2977, Math.PI, 'NUEVA AURORA TE ESPERA', '#2a1830', '#f0d0ff'], [-2876, 2100, Math.PI / 2, 'CANAL 9 NOTICIAS · la verdad a tiempo', '#c01818', '#ffffff']];
    for (const [x, z, ry, text, bg, fg] of BB) POIS.push({ type: 'billboard', x, z, ry, text, bg, fg, name: 'Periférico' });
    for (const q of CULV) POIS.push({ type: 'culvert', x: q.x, z: q.z, name: 'Periférico' }); }
}

// ---------------------------------------------------------------- color del terreno
const _c = new THREE.Color(), _c2 = new THREE.Color();
function groundColor(x, z, h, out) {
  const n = fbm(x / 45, z / 45, 2) * .05, dry = sstep(.05, .45, fbm(x / 160 + 9, z / 160, 2));
  out.setRGB(.36 + n, .45 + n, .22 + n * .5); out.lerp(_c2.setRGB(.56, .52, .32), dry * .55);
  // parches de pasto más verde y manchas de tierra para que el suelo no se vea parejo
  const pa = fbm(x / 24 + 5, z / 24, 2); out.lerp(_c2.setRGB(.17, .3, .09), sstep(-.15, .25, pa) * .75);
  const dirt = fbm(x / 11 - 7, z / 11, 2); out.lerp(_c2.setRGB(.42, .32, .19), sstep(.15, .4, dirt) * .7);
  const fd = forestDensity(x, z); if (fd > .5) out.lerp(_c2.setRGB(.25, .28, .16), Math.min(.85, (fd - .5) * 1.8));
  const fk = farmK(x, z); if (fk > 0) out.lerp(_c2.setRGB(.5, .5, .28), .35 * fk);
  for (const p of fieldsNear(x, z)) { const stripe = Math.sin((p.w > p.d ? z : x) * 2.6) * .5 + .5; const col = p.kind === 2 ? _c2.setRGB(.36 + stripe * .07, .27 + stripe * .05, .17) : p.kind === 1 ? _c2.setRGB(.62 + stripe * .06, .53, .27) : _c2.setRGB(.3, .4 + stripe * .05, .17); out.copy(col); break; }
  { const dk = desK(x, z); if (dk > 0) { const sn = fbm(x / 30, z / 30, 2) * .06, rp = sstep(.2, .5, fbm(x / 70 - 3, z / 70, 2)) * .25; out.lerp(_c2.setRGB(.76 + sn - rp * .2, .64 + sn - rp * .25, .44 + sn * .6 - rp * .2), dk * .9); if (inTown(x, z, 6)) out.lerp(_c2.setRGB(.6, .52, .4), .5); } }
  { const dc = coastX(z) - x; if (dc < 80) out.lerp(_c2.setRGB(.84 + n, .78 + n, .6 + n), 1 - sstep(30, 80, dc)); }
  const rock = sstep(70, 170, h); out.lerp(_c2.setRGB(.46, .44, .41), rock);
  if (h > 200) out.lerp(_c2.setRGB(.92, .93, .95), sstep(200, 228, h));
  const wet = 1 - sstep(-2.6, .6, h); out.lerp(_c2.setRGB(.4, .36, .28), wet);
  if (inCity(x, z, 6)) out.setRGB(.47 + n, .43 + n, .3);
  return out;
}
let fieldList = [];
function fieldsNear(x, z) { const o = []; for (const p of fieldList) if (Math.abs(x - p.x) < p.w / 2 && Math.abs(z - p.z) < p.d / 2) { o.push(p); break; } return o; }

// ---------------------------------------------------------------- vista lejana
function buildFar() {
  const S = 2 * WORLD + 400, seg = 128;
  const g = new THREE.PlaneGeometry(S, S, seg, seg); g.rotateX(-Math.PI / 2); const p = g.attributes.position; const col = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); const h = heightAt(x, z); p.setY(i, h - .9); groundColor(x, z, h, _c); col[i * 3] = _c.r * .92; col[i * 3 + 1] = _c.g * .92; col[i * 3 + 2] = _c.b * .92; }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
  farMesh = new THREE.Mesh(g, farMat); farMesh.receiveShadow = false; farMesh.matrixAutoUpdate = false; scene.add(farMesh);
  // bosque lejano: conos sencillos
  const list = []; const r = mulberry(99);
  for (let i = 0; i < 70000 && list.length < (quality ? 9000 : 5000); i++) { const x = (r() - .5) * 2 * WORLD, z = (r() - .5) * 2 * WORLD; const d = forestDensity(x, z); if (d < .6 || r() > d - .2) continue; list.push([x, z, .8 + r() * .6, r() * 6]); }
  // en mosaicos de 750 m: solo se dibujan los que están a menos de ~1 km
  const TS = 750, tiles = new Map(); for (const t of list) { const k = Math.floor(t[0] / TS) + ',' + Math.floor(t[1] / TS); if (!tiles.has(k)) tiles.set(k, []); tiles.get(k).push(t); }
  farTrees = []; const q = new THREE.Quaternion(), s = new THREE.Vector3(), v = new THREE.Vector3(), e = new THREE.Euler();
  for (const [k, l] of tiles) { const im = new THREE.InstancedMesh(TG.far, farTreeMat, l.length); l.forEach(([x, z, sc, ry], i) => { q.setFromEuler(e.set(0, ry, 0)); s.setScalar(sc); im.setMatrixAt(i, new THREE.Matrix4().compose(v.set(x, heightAt(x, z) - 1, z), q, s)); }); im.computeBoundingSphere(); const [a, b] = k.split(',').map(Number); im.userData.c = [(a + .5) * TS, (b + .5) * TS]; scene.add(im); farTrees.push(im); }
  // agua: río, arroyo y lago
  waterGroup = new THREE.Group(); scene.add(waterGroup);
  const ribbon = (f, from, to, step, w, axis) => {
    const pos = [], idx = []; let k = 0;
    for (let t = from; t <= to; t += step) { const c = f(t); if (axis === 'z') pos.push(c - w, WATER_Y, t, c + w, WATER_Y, t); else pos.push(t, WATER_Y, c - w, t, WATER_Y, c + w); if (k) idx.push(2 * k - 2, 2 * k - 1, 2 * k, 2 * k - 1, 2 * k + 1, 2 * k); k++; }
    const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); gg.setAttribute('uv', new THREE.Float32BufferAttribute(pos.filter((_, i) => i % 3 !== 1).map(v => v / 9), 2)); gg.setIndex(idx); gg.computeVertexNormals();
    const nn = gg.attributes.normal; for (let i = 0; i < nn.count; i++) nn.setXYZ(i, 0, 1, 0);
    const mm = new THREE.Mesh(gg, waterMat); mm.renderOrder = 2; waterGroup.add(mm);
  };
  ribbon(riverX, -WORLD - 200, WORLD + 200, 12, 58, 'z');
  ribbon(creekZ, -WORLD - 200, -880, 8, 13, 'x');
  const lg = new THREE.CircleGeometry(LAKE.r + 30, 64).rotateX(-Math.PI / 2); { const P = lg.attributes.position, U = lg.attributes.uv; for (let i = 0; i < P.count; i++) U.setXY(i, P.getX(i) / 9, P.getZ(i) / 9); }
  { const sg = new THREE.PlaneGeometry(900, 2 * WORLD + 800).rotateX(-Math.PI / 2), P = sg.attributes.position, U = sg.attributes.uv; for (let i = 0; i < P.count; i++) U.setXY(i, (P.getX(i) + 3130) / 9, P.getZ(i) / 9); const sm = new THREE.Mesh(sg, waterMat); sm.position.set(3130, WATER_Y, 0); sm.renderOrder = 2; waterGroup.add(sm); } // el mar
  const lk = new THREE.Mesh(lg, waterMat); lk.position.set(LAKE.x, WATER_Y, LAKE.z); lk.renderOrder = 2; waterGroup.add(lk);
}
// silueta de la ciudad cuando estás lejos
export function buildCitySilhouette(blocks) {
  const g = new THREE.BoxGeometry(1, 1, 1).translate(0, .5, 0);
  citySil = new THREE.InstancedMesh(g, new THREE.MeshLambertMaterial({ color: 0x8a8c8e }), blocks.length);
  const m = new THREE.Matrix4(), c = new THREE.Color();
  blocks.forEach((b, i) => { m.makeScale(b.w, b.h || 8, b.d).setPosition(b.x, 0, b.z); citySil.setMatrixAt(i, m); c.setHSL(.58, .04, b.t === 'b' || b.t === 'o' ? .42 + (i % 5) * .03 : .55); citySil.setColorAt(i, c); });
  citySil.visible = false; scene.add(citySil);
}

// ---------------------------------------------------------------- cuadros (chunks)
const ckey = (cx, cz) => cx + ',' + cz;
function inst(geo, mat, list, cast, grp, color) {
  if (!list.length) return null; const im = new THREE.InstancedMesh(geo, mat, list.length);
  list.forEach((m, i) => im.setMatrixAt(i, m)); if (color) color.forEach((c, i) => im.setColorAt(i, c));
  im.castShadow = cast; im.receiveShadow = true; im.computeBoundingSphere(); grp.add(im); return im;
}
const _zero = new THREE.Matrix4().makeScale(0, 0, 0);
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _s = new THREE.Vector3(), _v = new THREE.Vector3();
const mtx = (x, y, z, ry, sx, sy = sx, sz = sx, rx = 0, rz = 0) => new THREE.Matrix4().compose(_v.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _s.set(sx, sy, sz));

// leña apilada: 18 troncos en tres hileras; se toma una sola vez
const LENAS = new Set();
function lena(ch, P, rs) {
  const [x, z] = P(-5, -1.1), key = 'L:' + Math.round(x) + ',' + Math.round(z); if (TREES.chopped.has(key)) return; const y = heightAt(x, z), L = [];
  for (let f = 0; f < 3; f++) for (let c = 0; c < 7 - f; c++) { const [lx, lz] = P(-5 + (MU.az(x + c, z, f) - .5) * .1, -1.97 + c * .29 + f * .145), r = .125 + MU.az(x, z + c, f) * .025; L.push(add(ch, new THREE.CylinderGeometry(r, r, 1 + MU.az(x + f, z + c) * .12, 9).rotateY(c * 1.7).rotateZ(Math.PI / 2), M.fence, lx, y + .13 + f * .245, lz, rs, true)); }
  const g = Math.abs(Math.cos(rs)) > .5, w = g ? .56 : 1.05, d = g ? 1.05 : .56, b = addBoxDyn(x - w, x + w, z - d, z + d, y + .78, y - 1); ch.boxes.push(b);
  const o = { x, z, w, d, n: 6, ch, toma(n) { if (!LENAS.has(o)) return false; o.n -= n; if (o.n > 0) { L.forEach((m, i) => { m.visible = i < Math.ceil(L.length * o.n / 6); }); return true; } LENAS.delete(o); for (const m of L) m.visible = false; const i = ch.boxes.indexOf(b); if (i >= 0) ch.boxes.splice(i, 1); removeBox(b); TREES.chopped.add(key); return true; } }; LENAS.add(o);
}
export function lenaCerca(p) { for (const o of LENAS) if (Math.hypot(Math.max(0, Math.abs(p.x - o.x) - o.w), Math.max(0, Math.abs(p.z - o.z) - o.d)) < 1.2) return o; return null; }
// quita la hierba que quedó dentro de una construcción (se arman después que la hierba)
function despeja(ch) {
  const x0 = ch.cx * CH, z0 = ch.cz * CH, L = MU.huellasEn(x0 - 4, x0 + CH + 4, z0 - 4, z0 + CH + 4); if (!L.length) return;
  for (const h of ch.hierba || []) { if (!h.im) { h.L = h.L.filter(m => { if (!MU.pisaMata(L, m.m, m.b)) return true; RE.quita(m.h); return false; }); continue; } let n = 0; h.L.forEach((q, i) => { if (q && MU.lejos(L, q[0], q[1]) < .55) { h.im.setMatrixAt(i, _zero); h.L[i] = null; n++; } }); if (n) h.im.instanceMatrix.needsUpdate = true; }
}
const LUG = { CH, heightAt, roadNear, fieldsNear, inCity, onPad, POIS };
const instR = (f, geo, mat, list, cast, grp, ...o) => f(grp, list) ? null : inst(geo, mat, list, cast, grp, ...o);
function buildChunk(cx, cz) {
  const x0 = cx * CH, z0 = cz * CH; const ch = { cx, cz, grp: new THREE.Group(), boxes: [], geos: [], animals: [], trees: [], rooms: [], spots: [] };
  rr = mulberry((cx * 73856093) ^ (cz * 19349663) ^ 12345);
  const box = (ax0, ax1, az0, az1, top, base) => { const id = addBoxDyn(ax0, ax1, az0, az1, top, base); ch.boxes.push(id); return id; };
  // terreno
  const seg = 32; const g = new THREE.PlaneGeometry(CH, CH, seg, seg); g.rotateX(-Math.PI / 2); const p = g.attributes.position; const col = new Float32Array(p.count * 3); const uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i) + x0 + CH / 2, z = p.getZ(i) + z0 + CH / 2; const h = heightAt(x, z); p.setY(i, h); groundColor(x, z, h, _c); col[i * 3] = _c.r; col[i * 3 + 1] = _c.g; col[i * 3 + 2] = _c.b; uv.setXY(i, x / 9, z / 9); }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
  const tm = new THREE.Mesh(g, terrainMat); tm.position.set(x0 + CH / 2, 0, z0 + CH / 2); tm.receiveShadow = true; ch.grp.add(tm); ch.geos.push(g);
  if (inCity(x0 + CH / 2, z0 + CH / 2, -CH / 2)) { // dentro de la ciudad solo el suelo (y a veces perros callejeros)
    if (rr() < .22) { for (let k = 0; k < 12; k++) { const x = x0 + rr() * CH, z = z0 + rr() * CH; if (hooks.onStreet?.(x, z)) { herd(ch, 'dog', 2 + Math.floor(rr() * 3), x, z, 40, { pack: true, hungry: rr() < .4, city: true }); break; } } }
    scene.add(ch.grp); return ch; }
  // árboles, arbustos y rocas
  const dens = [.45, .75, 1][quality]; const pine = [], oak = [], pc = [], oc = [], bush = [], rock = [];
  const nT = Math.round(230 * dens);
  for (let i = 0; i < nT * 2.2; i++) {
    const x = x0 + rr() * CH, z = z0 + rr() * CH; const d = forestDensity(x, z);
    if (rr() > d * .95 || d < .3) { if (rr() < .02 && d > .02 && !inWater(x, z)) bush.push([x, z]); continue; }
    if (pine.length + oak.length >= nT) break; const h = heightAt(x, z); if (h < -.3) continue;
    const isPine = h > 35 || x < -1500 || fbm(x / 300, z / 300, 2) > .1; const sc = R(.85, 1.4);
    const m4 = mtx(x, h - .2, z, R(0, 6), sc, sc * R(.9, 1.2), sc, R(-.04, .04), R(-.04, .04));
    const col4 = new THREE.Color().setHSL(isPine ? R(.27, .32) : R(.18, .26), isPine ? R(.22, .32) : R(.3, .4), isPine ? R(.3, .4) : R(.36, .46));
    if (TREES.chopped.has(treeKey(x, z))) continue; // ya talado
    const arr = isPine ? pine : oak; ch.trees.push({ x, z, y: h, s: sc, pine: isPine, i: arr.length, m: m4, col: col4 });
    arr.push(m4); (isPine ? pc : oc).push(col4);
    ch.trees[ch.trees.length - 1].box = box(x - .35 * sc, x + .35 * sc, z - .35 * sc, z + .35 * sc, h + 7, h - 1);
  }
  for (let i = 0; i < 18 * dens; i++) { const x = x0 + rr() * CH, z = z0 + rr() * CH, h = heightAt(x, z); if (h < -.2 || inCity(x, z, 30) || onPad(x, z)) continue; const d = forestDensity(x, z); if (d < .2 && rr() < .6) continue; const s = R(.5, 1.4); bush.push([x, z, s]); }
  const nR = (z0 < -1100 ? 28 : 8) * dens; for (let i = 0; i < nR; i++) { const x = x0 + rr() * CH, z = z0 + rr() * CH, h = heightAt(x, z); if (inCity(x, z, 40) || onPad(x, z)) continue; const r2 = roadNear(x, z); if (r2.s && r2.d < r2.s.r.w) continue; const s = R(.4, z0 < -1100 ? 3 : 1.4); const rm = mtx(x, h - s * .25, z, R(0, 6), s, s * R(.5, .8), s * R(.8, 1.2)); if (ch.trees.some(t => Math.abs(t.x - x) < s * .9 + .5 && Math.abs(t.z - z) < s * .9 + .5)) continue; /* no encima de un árbol (mismo azar: el mundo no cambia) */ rock.push(rm); if (s > 1) box(x - s * .7, x + s * .7, z - s * .7, z + s * .7, h + s * .45, h - 1); }
  const PT = inst(TG.pineT, barkMat, pine, true, ch.grp), PL = inst(TG.pineL, leafMat, pine, true, ch.grp, pc);
  const OT = inst(TG.oakT, barkMat, oak, true, ch.grp), OL = inst(TG.oakL, leafMat, oak, true, ch.grp, oc);
  // árboles talables: al talar se oculta la instancia y se quita su colisión
  for (const t of ch.trees) {
    const ims = t.pine ? [PT, PL] : [OT, OL];
    t.fall = { geos: t.pine ? [TG.pineT, TG.pineL] : [TG.oakT, TG.oakL], mats: [barkMat, leafMat], matrix: t.m, color: t.col };
    t.hide = () => { for (const im of ims) if (im) { im.setMatrixAt(t.i, _zero); im.instanceMatrix.needsUpdate = true; } const j = ch.boxes.indexOf(t.box); if (j >= 0) ch.boxes.splice(j, 1); removeBox(t.box); unregTree(t); TREES.chopped.add(t.key); };
    regTree(t);
  }
  // pasto alto: manojos sueltos y parches más densos (en todo el campo, no en caminos, agua ni roca)
  const weed = [], wc = [], nW = [70, 170, 300][quality];
  for (let i = 0, tries = 0; weed.length < nW && tries < nW * 3; tries++) {
    let x = x0 + rr() * CH, z = z0 + rr() * CH; if (i % 4 && weed.length) { const b = weed[weed.length - 1]; x = b[0] + R(-3, 3); z = b[1] + R(-3, 3); } i++;
    if (inCity(x, z, 14)) continue; const h = heightAt(x, z); if (h < -.15 || h > 80) continue;
    const r2 = roadNear(x, z); if (r2.s && r2.d < r2.s.r.w / 2 + 1.5) continue; if (fieldsNear(x, z).length || onPad(x, z)) continue;
    const dk = desK(x, z); if (dk > .3 && rr() < dk * .75) continue;
    const s = R(.7, 1.5), dry = Math.max(sstep(.0, .5, fbm(x / 160 + 9, z / 160, 2)) * .6 + rr() * .4, dk * 1.1);
    weed.push([x, z]); const m4 = mtx(x, h - .05, z, R(0, 6), s * R(.8, 1.2), s * R(.55, 1.05), s * R(.8, 1.2)); weed[weed.length - 1].m = m4;
    wc.push(new THREE.Color().setRGB(.48 + dry * .36, .6 + dry * .18, .26 + dry * .1));
  }
  ch.hierba = []; { const im = inst(TG.weed, weedMat, weed.map(w => w.m), false, ch.grp, wc); if (im) ch.hierba.push({ im, L: weed.slice() }); }
  instR(CA.matas, TG.bush, leafMat, bush.map(([x, z, s = R(.6, 1.3)]) => mtx(x, heightAt(x, z) - .1, z, R(0, 6), s, s * R(.7, 1), s)), false, ch.grp, bush.map(() => new THREE.Color().setHSL(R(.2, .28), .4, R(.32, .42))));
  if (ch.grp.userData.matas) ch.hierba.push({ L: ch.grp.userData.matas });
  instR(CA.rocas, TG.rock, rockMat, rock, true, ch.grp); CA.bosque(ch, LUG, obox); CA.ruina(ch, LUG);
  cacti(ch, x0, z0);
  // carreteras
  for (const s of SEGS) {
    if (s.x1 < x0 - 10 || s.x0 > x0 + CH + 10 || s.z1 < z0 - 10 || s.z0 > z0 + CH + 10) continue;
    if (s.r.rail) { railSeg(ch, s, x0, z0); continue; }
    const pos = [], uvs = [], idx = []; const step = 5, n = Math.ceil(s.len / step); const dx = (s.bx - s.ax) / s.len, dz = (s.bz - s.az) / s.len; const hw = s.r.w / 2; let k = 0;
    for (let i = 0; i <= n; i++) {
      const t = Math.min(s.len, i * step); const px = s.ax + dx * t, pz = s.az + dz * t;
      if (px < x0 - step || px > x0 + CH + step || pz < z0 - step || pz > z0 + CH + step) { k = 0; continue; }
      if (inCity(px, pz, -31)) { k = 0; continue; }
      const deck = Math.abs(px - riverX(pz)) < 62; if (deck && !s.r.dirt) { k = 0; continue; }
      const y = roadLevel(px, pz) + .02;
      pos.push(px + dz * hw, y, pz - dx * hw, px - dz * hw, y, pz + dx * hw); uvs.push(0, t / 14, 1, t / 14);
      if (k) { const a = pos.length / 3 - 4; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } k++;
    }
    if (idx.length) { const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); rg.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); rg.setIndex(idx); rg.computeVertexNormals(); const rm = new THREE.Mesh(rg, s.r.dirt ? dirtMat : roadMat); rm.receiveShadow = true; ch.grp.add(rm); ch.geos.push(rg); }
    if (!s.r.dirt) {
      const inside = (px, pz) => px >= x0 && px < x0 + CH && pz >= z0 && pz < z0 + CH && !inCity(px, pz, 12) && Math.abs(px - riverX(pz)) > 70;
      const ry = Math.atan2(dx, dz), nx = dz, nz = -dx;
      // la fila de autos que nunca salió: los primeros ~260 m desde cada salida de la ciudad
      if (Math.hypot(s.ax, s.az) < CITY + 20) for (const lane of [-1, 1]) for (let t = 10; t < Math.min(260, s.len - 4); t += 5.2 + (rr() < .1 ? R(4, 14) : R(0, .8))) {
        const px = s.ax + dx * t + nx * lane * 2.8, pz = s.az + dz * t + nz * lane * 2.8; if (!inside(px, pz)) continue;
        { const rn = roadNear(px, pz); if (!rn.s || rn.d > rn.s.r.w / 2 - .6) continue; } // solo sobre el asfalto (en las curvas no se sale)
        const odd = rr() < .1; car(ch, px, pz, ry + (odd ? R(-.7, .7) : R(-.06, .06)), rr() < .06, { y: Math.max(roadLevel(px, pz), heightAt(px, pz)) });
        if (rr() < .18) bloodFloor(ch, px + nx * R(1.8, 3), pz + nz * R(1.8, 3), roadLevel(px, pz), R(.8, 1.4));
      }
      // autos volteados en las laderas junto a la carretera
      for (let i = 0; i < 3; i++) {
        if (rr() > .45) continue; const t = rr() * s.len, side = rr() < .5 ? -1 : 1, off = s.r.w / 2 + R(5, 22);
        const px = s.ax + dx * t + nx * side * off, pz = s.az + dz * t + nz * side * off; if (!inside(px, pz) || inCity(px, pz, 40)) continue;
        const sl = Math.abs(heightAt(px + nx * 3, pz + nz * 3) - heightAt(px - nx * 3, pz - nz * 3)) / 6;
        if (sl > .06 || rr() < .3) wreck(ch, px, pz, ry + R(-1.2, 1.2));
      }
      // sangre en el asfalto
      for (let i = 0; i < 3; i++) { if (rr() > .5) continue; const t = rr() * s.len; const px = s.ax + dx * t + nx * R(-4, 4), pz = s.az + dz * t + nz * R(-4, 4); if (inside(px, pz)) bloodFloor(ch, px, pz, roadLevel(px, pz), R(.7, 1.6)); }
    }
    // autos abandonados en la carretera
    if (!s.r.dirt) for (let i = 0; i < 2; i++) { if (rr() > .35) continue; const t = rr() * s.len; const px = s.ax + dx * t + dz * R(-3, 3), pz = s.az + dz * t - dx * R(-3, 3); if (px < x0 || px > x0 + CH || pz < z0 || pz > z0 + CH || inCity(px, pz, 30) || Math.abs(px - riverX(pz)) < 70) continue; car(ch, px, pz, Math.atan2(dx, dz) + R(-.5, .5), rr() < .3); }
  }
  // puente
  const bz = -50, bx = riverX(bz); if (bx >= x0 && bx < x0 + CH && bz >= z0 && bz < z0 + CH) bridge(ch);
  for (const bz2 of [-1080, 2950]) { const bx2 = riverX(bz2); if (bx2 >= x0 && bx2 < x0 + CH && bz2 >= z0 && bz2 < z0 + CH) bridge(ch, bz2); } // puentes del Periférico
  // lugares
  const poiFrom = ch.grp.children.length;
  for (const pi of POIS) if (pi.x >= x0 && pi.x < x0 + CH && pi.z >= z0 && pi.z < z0 + CH) buildPOI(ch, pi);
  if (ch.needBatch) batch(ch, ch.batchFrom ?? poiFrom); // pueblo, hospital, caseta: todo el cuadro en pocas mallas
  { const j = MT.job(ch, x0, z0); ch.job = j && (function* () { yield* j; despejaCerca(ch); })(); } // Nueva Aurora: se arma poco a poco en updateTerrain
  // animales
  spawnAnimalsFor(ch, x0, z0); AN.extra(ch, { ...LUG, hooks, forestDensity }, beast);
  despejaCerca(ch); scene.add(ch.grp); return ch;
}
function despejaCerca(ch) { despeja(ch); for (const c of chunks.values()) if (c !== ch && Math.abs(c.cx - ch.cx) < 2 && Math.abs(c.cz - ch.cz) < 2) despeja(c); }
function disposeChunk(ch) {
  for (const o of LENAS) if (o.ch === ch) LENAS.delete(o);
  ch.job = null;
  for (const r of ch.rooms) hooks.unroom?.(r);
  for (const o of ch.spots) SR.removeSpot(o);
  for (const w of ch.wells || []) { const i = wells.indexOf(w); if (i >= 0) wells.splice(i, 1); }
  for (const t of ch.trees) unregTree(t);
  scene.remove(ch.grp); ch.boxes.forEach(removeBox); ch.geos.forEach(g => g.dispose());
  ch.grp.traverse(o => { if (o.isInstancedMesh) o.dispose(); });
  for (const a of ch.animals) { const i = animals.indexOf(a); if (i >= 0) animals.splice(i, 1); if (a.proc) F.removeAnimal(a); else scene.remove(a.obj); }
}

// ---------------------------------------------------------------- construcción de lugares
function add(ch, geo, mat, x, y, z, ry = 0, cast = true) { if (CA.pieza(ch, geo, mat, M, x, y, z, ry)) { geo.dispose(); return CA.HUECO; } const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.y = ry; m.castShadow = cast; m.receiveShadow = true; ch.grp.add(m); ch.geos.push(geo); return m; }
const rot = (x, z, ry, lx, lz) => { const c = Math.cos(ry), s = Math.sin(ry); return [x + lx * c + lz * s, z - lx * s + lz * c]; };
// caja con colisión (rotación en múltiplos de 90°)
function solid(ch, w, h, d, mat, x, z, ry = 0, y = null, collide = true) {
  const y0 = y ?? heightAt(x, z); const m = add(ch, new THREE.BoxGeometry(w, h, d), mat, x, y0 + h / 2, z, ry);
  if (collide) { const sw = Math.abs(Math.cos(ry)) > .5 ? w : d, sd = Math.abs(Math.cos(ry)) > .5 ? d : w; ch.boxes.push(addBoxDyn(x - sw / 2, x + sw / 2, z - sd / 2, z + sd / 2, y0 + h, y0 - 2)); }
  return m;
}
// edificio por el que se entra: paredes con colisión y huecos de puerta, piso, techo y luz de interior.
// doors: [{ s: 'n'|'s'|'e'|'w', c: posición a lo largo del muro, w: ancho }]; glass: lados con ventanal
function hollow(ch, cx, cz, w, d, h, y, mat, doors, opt = {}) {
  MU.huella(cx, cz, 0, w / 2 + .3, d / 2 + .3);
  const T = .35, dh = Math.min(3, h - .6);
  const sides = { n: [cx, cz - d / 2, w, true], s: [cx, cz + d / 2, w, true], w: [cx - w / 2, cz, d, false], e: [cx + w / 2, cz, d, false] };
  for (const k of ['n', 's', 'w', 'e']) {
    const [mx, mz, L, alongX] = sides[k]; const ds = doors.filter(q => q.s === k).sort((a, b) => a.c - b.c);
    const glass = opt.glass?.includes(k); const segs = []; let a = -L / 2;
    for (const q of ds) { segs.push([a, q.c - q.w / 2]); a = q.c + q.w / 2; } segs.push([a, L / 2]);
    const wall = (a0, a1, y0, y1, m) => { const len = a1 - a0; if (len < .05 || y1 - y0 < .05) return; const c = (a0 + a1) / 2; const px = alongX ? mx + c : mx, pz = alongX ? mz : mz + c;
      add(ch, new THREE.BoxGeometry(alongX ? len : T, y1 - y0, alongX ? T : len), m, px, y + (y0 + y1) / 2, pz, 0, m !== M.glassT); };
    for (const [a0, a1] of segs) {
      if (glass) { wall(a0, a1, 0, .5, mat); wall(a0, a1, .5, h - .8, M.glassT); wall(a0, a1, h - .8, h, mat); for (let t = a0 + 3; t < a1 - .5; t += 3) wall(t - .06, t + .06, .5, h - .8, M.dark); }
      else wall(a0, a1, 0, h, mat);
      const len = a1 - a0; if (len > .05) { const c = (a0 + a1) / 2; const px = alongX ? mx + c : mx, pz = alongX ? mz : mz + c; ch.boxes.push(addBoxDyn(px - (alongX ? len / 2 : T / 2), px + (alongX ? len / 2 : T / 2), pz - (alongX ? T / 2 : len / 2), pz + (alongX ? T / 2 : len / 2), y + h, y - 2)); }
    }
    for (const q of ds) wall(q.c - q.w / 2, q.c + q.w / 2, dh, h, mat); // dintel sobre la puerta
  }
  add(ch, new THREE.BoxGeometry(w + .4, .35, d + .4), opt.roof || mat, cx, y + h + .17, cz);
  add(ch, new THREE.BoxGeometry(w - .2, .06, d - .2), opt.floor || M.floor, cx, y + .03, cz, 0, false);
  add(ch, new THREE.BoxGeometry(w - .4, .04, d - .4), M.inner, cx, y + h - .02, cz, 0, false);
  for (let lx = -w / 2 + 3; lx < w / 2 - 1; lx += opt.lampStep || 6) for (let lz = -d / 2 + 3; lz < d / 2 - 1; lz += opt.lampStep || 6) add(ch, new THREE.BoxGeometry(1.5, .05, .25), M.lamp, cx + lx, y + h - .07, cz + lz, 0, false);
  const q = doors[opt.mainDoor || 0]; const n = { n: [0, -1], s: [0, 1], w: [-1, 0], e: [1, 0] }[q.s];
  const dx = q.s === 'n' || q.s === 's' ? cx + q.c : cx + n[0] * w / 2, dz = q.s === 'n' || q.s === 's' ? cz + n[1] * d / 2 : cz + q.c;
  const r = { noZ: !!opt.noZ, kind: opt.kind || 'big', x0: cx - w / 2, x1: cx + w / 2, z0: cz - d / 2, z1: cz + d / 2, cx, cz, h: y + h, y, light: opt.light || 26, dist: opt.dist || Math.max(18, Math.max(w, d) * .6),
    door: { out: { x: dx + n[0] * 1.6, z: dz + n[1] * 1.6 }, in: { x: dx - n[0] * 2.2, z: dz - n[1] * 2.2 } } };
  ch.rooms.push(r); hooks.room?.(r); return r;
}
function bloodFloor(ch, x, z, y, s = 1) { const m = add(ch, new THREE.PlaneGeometry(1.8 * s, 1.8 * s).rotateX(-Math.PI / 2), M.blood, x, y + .07, z, rr() * 6, false); m.receiveShadow = false; m.castShadow = false; m.renderOrder = 1; }
function crates(ch, x, z, y, n, mat = M.crate) { for (let i = 0; i < n; i++) { const ox = (i % 3) * 1.25, oz = Math.floor(i / 3) % 2 * 1.25, oy = Math.floor(i / 6) * 1.05; if (!CA.caja(ch, x + ox, y + oy, z + oz, 1.2, 1, 1.2)) add(ch, new THREE.BoxGeometry(1.2, 1, 1.2), mat, x + ox, y + oy + .5, z + oz, 0); } const nx = Math.min(n, 3), nz = Math.min(2, Math.ceil(n / 3)); ch.boxes.push(addBoxDyn(x - .6, x + (nx - 1) * 1.25 + .6, z - .6, z + (nz - 1) * 1.25 + .6, y + (n > 6 ? 2.1 : 1.05), y - 1)); }
function gable(w, d, h) { const s = new THREE.Shape(); s.moveTo(-w / 2 - .4, 0); s.lineTo(0, h); s.lineTo(w / 2 + .4, 0); s.lineTo(-w / 2 - .4, 0); const g = new THREE.ExtrudeGeometry(s, { depth: d + .8, bevelEnabled: false }); g.translate(0, 0, -d / 2 - .4); return g; }
function item(kind, x, z, y = null) { hooks.item?.(kind, x, (y ?? heightAt(x, z)) + .02, z); }
function loot(pi, list) { if (poiDone.has(pi)) return; poiDone.add(pi); for (const [k, x, z, y] of list) item(k, x, z, y); }
// carro abandonado en el campo: mismos modelos que en la ciudad (ry: hacia dónde apunta, como los modelos viejos a lo largo de z)
const RURAL_T = [['pickup', 30], ['sedan', 18], ['hatch', 12], ['suv', 15], ['van', 8], ['truck', 8], ['taxi', 3], ['police', 2], ['bus', 2], ['amb', 2]];
function rtype() { let t = 0; for (const [, w] of RURAL_T) t += w; let k = rr() * t; for (const [v, w] of RURAL_T) if ((k -= w) <= 0) return v; return 'sedan'; }
const _cm = new THREE.Matrix4(), _cp = new THREE.Vector3(), _cq = new THREE.Quaternion(), _cs = new THREE.Vector3();
// lugar que se puede revisar (cajones, cajas, cajuelas…), se quita al descargar el cuadro
function spot(ch, k, x, z, y = null, r = 1.5) { const o = SR.addSpot(k, x, y ?? heightAt(x, z), z, r); if (o) ch.spots.push(o); }
// piso real en un punto: el asfalto si cae sobre la carretera, si no el terreno
function groundY(x, z) { const r = roadNear(x, z); return r.s && r.d < r.s.r.w / 2 + .5 && Math.abs(r.x - riverX(r.z)) > 62 ? Math.max(heightAt(x, z), roadLevel(r.x, r.z)) : heightAt(x, z); }
function car(ch, x, z, ry, burnt, o = {}) {
  const t = o.t || rtype(), a = ry - Math.PI / 2, h = o.y ?? heightAt(x, z), sz = V.vsize(t);
  // sigue la pendiente: nariz y costados
  const fx = Math.cos(a), fz = -Math.sin(a), sx = Math.sin(a), sz2 = Math.cos(a), hl = sz.L / 2 - .3, hw = sz.W / 2;
  const pitch = o.pitch ?? Math.atan((heightAt(x + fx * hl, z + fz * hl) - heightAt(x - fx * hl, z - fz * hl)) / (2 * hl));
  const roll = o.roll ?? -Math.atan((heightAt(x + sx * hw, z + sz2 * hw) - heightAt(x - sx * hw, z - sz2 * hw)) / (2 * hw));
  const door = !burnt && !o.flip && rr() < .3 ? (rr() < .5 ? 1 : -1) : 0;
  const g = V.vehicleGroup(t, V.vcolor(t, rr), { burnt, broken: rr() < .35 || !!o.flip, door, doorAng: R(.6, 1.2), flip: o.flip || 0, sem: MU.az(x, z) });
  V.vehicleMatrix(_cm, t, x, z, a, { y: h - .03, pitch, roll, flip: o.flip || 0, sink: burnt ? .18 : 0 }); _cm.decompose(_cp, _cq, _cs);
  g.position.copy(_cp); g.quaternion.copy(_cq); ch.grp.add(g);
  const b = V.vehicleBox(t, x, z, a, o.flip || 0); ch.boxes.push(addBoxDyn(b.x0, b.x1, b.z0, b.z1, h + b.h, h - 1));
  if (burnt && !o.flip && rr() < .5) hooks.fire?.(x, z, h + .9, .8);
  const back = sz.L / 2 + .45; spot(ch, burnt ? 'wreck' : t === 'police' ? 'police' : t === 'amb' ? 'amb' : t === 'army' ? 'army' : 'trunk', x - back * Math.cos(a), z + back * Math.sin(a), null, 1.4);
}
// auto que se salió de la carretera y quedó volteado en la ladera
function wreck(ch, x, z, ry) {
  const h = heightAt(x, z), fx = Math.sin(ry), fz = Math.cos(ry), rx = Math.cos(ry), rz = -Math.sin(ry);
  const df = (heightAt(x + fx * 2, z + fz * 2) - heightAt(x - fx * 2, z - fz * 2)) / 4, dr = (heightAt(x + rx, z + rz) - heightAt(x - rx, z - rz)) / 2;
  const flip = rr() < .65 ? 1 : 2; car(ch, x, z, ry, rr() < .2, { y: h, flip, pitch: Math.atan(df), roll: flip === 1 ? -Math.atan(dr) : Math.atan(dr) });
  if (rr() < .7) bloodFloor(ch, x + R(-3, 3), z + R(-3, 3), heightAt(x, z) - .04, R(.9, 1.6));
  for (let i = 0; i < 3; i++) if (rr() < .6) { const px = x + R(-6, 6), pz = z + R(-6, 6); add(ch, new THREE.BoxGeometry(R(.2, .6), .05, R(.2, .8)), M.dark, px, heightAt(px, pz) + .04, pz, R(0, 6), false); }
}
function bridge(ch, z = -50) {
  const x = riverX(z); const s = SEGS.find(q => !q.r.dirt && q.x0 < x && q.x1 > x && q.z0 < z && q.z1 > z); if (!s) return;
  const dx = (s.bx - s.ax) / s.len, dz = (s.bz - s.az) / s.len; const ry = Math.atan2(dx, dz); const t = ((x - s.ax) * dx + (z - s.az) * dz); const cx = s.ax + dx * t, cz = s.az + dz * t;
  add(ch, new THREE.BoxGeometry(s.r.w + 1, .7, 128), M.conc, cx, DECK - .05, cz, ry);
  add(ch, new THREE.BoxGeometry(s.r.w - .4, .02, 128), roadMat, cx, DECK + .31, cz, ry, false);
  for (const o of [-1, 1]) { const [rx, rz] = [cx + dz * o * (s.r.w / 2 + .3), cz - dx * o * (s.r.w / 2 + .3)]; add(ch, new THREE.BoxGeometry(.3, 1, 128), M.conc, rx, DECK + .8, rz, ry); // la baranda sigue la dirección de la carretera: tramos cortos para que el choque quede junto a la baranda y no atraviese el camino
    for (let k = -63.25; k <= 63.3; k += 1.5) { const bx = rx + dx * k, bz = rz + dz * k, hx = Math.abs(dx) * .75 + .3, hz = Math.abs(dz) * .75 + .3; ch.boxes.push(addBoxDyn(bx - hx, bx + hx, bz - hz, bz + hz, DECK + 1.3, DECK)); } }
  for (const k of [-40, 0, 40]) add(ch, new THREE.BoxGeometry(3, DECK + 4, 3), M.conc, cx + dx * k, (DECK - 4) / 2 - .5, cz + dz * k, ry);
}
// ---------------------------------------------------------------- gasolinera completa
// todo en coordenadas locales: +z mira a la carretera, x a lo largo de ella
const GM = {};
function gasMats() {
  if (GM.pad) return GM;
  GM.pad = new THREE.MeshLambertMaterial({ map: canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#a8a59c'; g.fillRect(0, 0, w, h); ns(g, w, h, 9000, ['#8e8b84', '#bcb9b0', '#9a968c', '#7c7a74'], .5, 3); g.strokeStyle = 'rgba(60,58,54,.55)'; g.lineWidth = 2; g.strokeRect(1, 1, w - 2, h - 2);
    for (let i = 0; i < 5; i++) { g.fillStyle = `rgba(30,28,24,${R(.12, .3)})`; g.beginPath(); g.ellipse(R(0, w), R(0, h), R(8, 30), R(5, 18), R(0, 3), 0, 7); g.fill(); }
    g.strokeStyle = 'rgba(40,38,34,.5)'; g.lineWidth = 1; for (let i = 0; i < 3; i++) { g.beginPath(); let x = R(0, w), y = R(0, h); g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += R(-25, 25); y += R(-25, 25); g.lineTo(x, y); } g.stroke(); } }) });
  GM.pad.map.repeat.set(1, 1);
  GM.red = new THREE.MeshLambertMaterial({ color: 0xb8261e }); GM.white = new THREE.MeshLambertMaterial({ color: 0xeeebe4 }); GM.grey = new THREE.MeshLambertMaterial({ color: 0x6a6c6e });
  GM.yellow = new THREE.MeshLambertMaterial({ color: 0xe0b81c }); GM.black = new THREE.MeshLambertMaterial({ color: 0x1a1b1c }); GM.wall = new THREE.MeshLambertMaterial({ color: 0xd8d0bc });
  GM.screen = new THREE.MeshStandardMaterial({ color: 0x0c1418, roughness: .2, emissive: 0x0a2a1a, emissiveIntensity: .25 }); GM.hose = new THREE.MeshLambertMaterial({ color: 0x141414 });
  GM.line = new THREE.MeshLambertMaterial({ color: 0xe8e4d8, polygonOffset: true, polygonOffsetFactor: -3 }); GM.oil = new THREE.MeshBasicMaterial({ color: 0x0c0c0a, transparent: true, opacity: .45, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 });
  GM.sign = new THREE.MeshLambertMaterial({ map: canvasTex(128, 256, (g, w, h) => { g.fillStyle = '#b8261e'; g.fillRect(0, 0, w, h); g.fillStyle = '#f4f0e6'; g.fillRect(6, 6, w - 12, 62); g.fillStyle = '#b8261e'; g.font = 'bold 30px sans-serif'; g.textAlign = 'center'; g.fillText('GAS', w / 2, 50);
    const rows = [['REGULAR', '23.49'], ['PREMIUM', '25.89'], ['DIÉSEL', '24.99']]; rows.forEach(([n, v], i) => { const y = 82 + i * 56; g.fillStyle = '#111'; g.fillRect(8, y, w - 16, 48); g.fillStyle = '#f4f0e6'; g.font = 'bold 12px sans-serif'; g.fillText(n, w / 2, y + 14); g.fillStyle = '#ff9a2a'; g.font = 'bold 26px monospace'; g.fillText(v, w / 2, y + 42); }); }) });
  GM.fascia = new THREE.MeshLambertMaterial({ map: canvasTex(512, 32, (g, w, h) => { g.fillStyle = '#b8261e'; g.fillRect(0, 0, w, h); g.fillStyle = '#f4f0e6'; g.fillRect(0, h * .62, w, h * .14); g.font = 'bold 18px sans-serif'; g.textAlign = 'center'; g.fillText('GASOLINERA  •  24 HORAS', w / 2, 17); }) });
  GM.store = new THREE.MeshLambertMaterial({ map: canvasTex(512, 32, (g, w, h) => { g.fillStyle = '#1e5a8a'; g.fillRect(0, 0, w, h); g.fillStyle = '#f4f0e6'; g.font = 'bold 20px sans-serif'; g.textAlign = 'center'; g.fillText('TIENDA  •  ABARROTES  •  BEBIDAS', w / 2, 23); }) });
  GM.goods = new THREE.MeshLambertMaterial({ map: canvasTex(256, 128, (g, w, h) => { g.fillStyle = '#6a6c6e'; g.fillRect(0, 0, w, h); for (let r = 0; r < 4; r++) { g.fillStyle = '#4a4c4e'; g.fillRect(0, r * 32 + 28, w, 4); for (let x = 2; x < w; x += R(7, 14)) { if (rr() < .25) continue; g.fillStyle = pick(['#c8302a', '#e0b030', '#2a6ab0', '#3a8a3a', '#e8e4d8', '#8a3a8a', '#e07020', '#40a0b0']); const hh = R(12, 26); g.fillRect(x, r * 32 + 28 - hh, R(5, 11), hh); } } }) });
  GM.drinks = new THREE.MeshStandardMaterial({ roughness: .15, map: canvasTex(128, 256, (g, w, h) => { g.fillStyle = '#0e1418'; g.fillRect(0, 0, w, h); for (let r = 0; r < 6; r++) for (let x = 6; x < w - 6; x += 10) { if (rr() < .3) continue; g.fillStyle = pick(['#c8302a', '#2a6ab0', '#3a8a3a', '#e8a020', '#e8e4d8']); g.fillRect(x, r * 42 + 12, 7, 26); } g.fillStyle = 'rgba(200,230,255,.15)'; g.fillRect(0, 0, w, h); }) });
  GM.ice = new THREE.MeshLambertMaterial({ map: canvasTex(128, 64, (g, w, h) => { g.fillStyle = '#eef2f4'; g.fillRect(0, 0, w, h); g.fillStyle = '#2a7ab8'; g.font = 'bold 26px sans-serif'; g.textAlign = 'center'; g.fillText('HIELO', w / 2, 40); }) });
  return GM;
}
function buildGas(ch, pi) {
  const G2 = gasMats(), ry = pi.ry, c = Math.cos(ry), s = Math.sin(ry);
  if (pi.h === null) pi.h = roadLevel(pi.rx, pi.rz) - .02; const y = pi.h + .06; // piso de la plancha
  const P = (lx, lz) => [pi.x + lx * c + lz * s, pi.z - lx * s + lz * c];
  const swap = Math.abs(s) > .5;
  const A = (geo, mat, lx, ly, lz, rot = 0, cast = true) => { const [wx, wz] = P(lx, lz); return add(ch, geo, mat, wx, y + ly, wz, ry + rot, cast); };
  const B = (lx, lz, w, d, h, b = -1) => { const [wx, wz] = P(lx, lz); const W = swap ? d : w, D = swap ? w : d; ch.boxes.push(addBoxDyn(wx - W / 2, wx + W / 2, wz - D / 2, wz + D / 2, y + h, y + b)); };
  const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  // plancha de concreto con rayas y manchas de aceite
  A(box(42, 1.2, 35.2), G2.pad, 0, -.6, -.4, 0, false).receiveShadow = true;
  for (const lx of [-15.5, -12.5, -9.5]) A(box(.12, .02, 5), G2.line, lx, .01, -2, 0, false);
  for (let i = 0; i < 7; i++) A(new THREE.CircleGeometry(R(.4, 1.1), 10).rotateX(-Math.PI / 2), G2.oil, R(-12, 12), .012, R(1, 14), 0, false);
  // tienda (se puede entrar): puerta y ventanal al frente
  const sx = -3, sz = -11, sw = 18, sd = 10, sh = 4.2;
  { const [wx, wz] = P(sx, sz), W = swap ? sd : sw, D = swap ? sw : sd;
    const dl = P(sx - 3, sz + sd / 2), nrm = [Math.round(s), Math.round(c)]; // normal del frente en el mundo
    const side = nrm[1] > 0 ? 's' : nrm[1] < 0 ? 'n' : nrm[0] > 0 ? 'e' : 'w', cc = side === 's' || side === 'n' ? dl[0] - wx : dl[1] - wz;
    hollow(ch, wx, wz, W, D, sh, y, G2.wall, [{ s: side, c: cc, w: 2 }], { kind: 'shop', glass: [side], roof: G2.grey, lampStep: 4, light: 16 }); }
  A(box(sw + .6, .9, .3), G2.store, sx, sh - .3, sz + sd / 2 + .3, 0, false); // letrero de la tienda
  A(box(sw + 2.4, .2, 2.4), G2.grey, sx, sh - .9, sz + sd / 2 + 1.2); // tejabán sobre la entrada
  A(box(1, 2.1, .08), G2.grey, sx + sw / 2 - .1, 1.05, sz + 2, Math.PI / 2, false); // puerta del baño (cerrada, al costado)
  // adentro: góndolas, refrigeradores, mostrador con caja
  for (const gz of [-12.6, -10]) { A(box(9, 1.6, .9), G2.goods, sx - .5, .8, sz + gz + 11); B(sx - .5, sz + gz + 11, 9, .9, 1.6); }
  { const [px, pz] = P(sx - 3, sz - 1.6); spot(ch, 'shopShelf', px, pz, y, 1.6); const [qx, qz] = P(sx + 2, sz + 1); spot(ch, 'shopShelf', qx, qz, y, 1.6); }
  A(box(8, 2.2, .8), G2.drinks, sx + 1, 1.1, sz - sd / 2 + .6); B(sx + 1, sz - sd / 2 + .6, 8, .8, 2.2);
  { const [px, pz] = P(sx + 1, sz - sd / 2 + 1.6); spot(ch, 'shopFridge', px, pz, y, 1.8); }
  A(box(3.2, 1.05, .8), G2.wall, sx + 5.8, .52, sz + 2.2); A(box(3.3, .06, .9), G2.black, sx + 5.8, 1.08, sz + 2.2); A(box(.45, .3, .4), G2.black, sx + 6.6, 1.26, sz + 2.2); B(sx + 5.8, sz + 2.2, 3.2, .8, 1.1);
  A(box(3, 1.8, .4), G2.goods, sx + 5.8, 1.6, sz - .1); // cigarros y botanas detrás del mostrador
  { const [px, pz] = P(sx + 5.8, sz + 1.3); spot(ch, 'register', px, pz, y, 1.4); const [qx, qz] = P(sx + 4.2, sz + 1.3); spot(ch, 'counter', qx, qz, y, 1.4); }
  { const [lx, lz] = P(sx - 2, sz + 2.6), [l2x, l2z] = P(sx + 3, sz - 3.2), [l3x, l3z] = P(sx + 6, sz + 2.2); loot(pi, [['water', lx, lz, y], ['can', l2x, l2z, y], [rr() < .5 ? 'med' : 'can', l3x, l3z, y + 1.12]]); }
  bloodFloor(ch, ...P(sx + R(-5, 5), sz + R(-2, 2)), y, R(.8, 1.3));
  // techumbre de las bombas
  const cz = 6, cw = 22, cd = 12, chh = 5.6;
  A(box(cw, .7, cd), G2.white, 0, chh + .35, cz); A(box(cw + .1, .5, cd + .1), G2.fascia, 0, chh + .35, cz, 0, false);
  for (let lx = -8; lx <= 8; lx += 4) for (const lz of [cz - 3, cz + 3]) A(box(1.6, .05, .6), M.lamp, lx, chh - .03, lz, 0, false);
  for (const [lx, lz] of [[-7.5, cz - 3.5], [7.5, cz - 3.5], [-7.5, cz + 3.5], [7.5, cz + 3.5]]) { A(box(.5, chh, .5), G2.white, lx, chh / 2, lz); A(box(.7, .5, .7), G2.red, lx, .25, lz); B(lx, lz, .6, .6, chh); }
  // islas con dos bombas cada una
  for (const ix of [-3.6, 3.6]) {
    A(box(1.5, .25, 7.2), G2.grey, ix, .125, cz); for (const e of [-1, 1]) A(box(1.52, .26, .5), G2.yellow, ix, .13, cz + e * 3.45);
    for (const e of [-1, 1]) { A(new THREE.CylinderGeometry(.09, .09, 1, 8), G2.yellow, ix, .6, cz + e * 4.1); B(ix, cz + e * 4.1, .25, .25, 1); }
    for (const pz of [cz - 1.6, cz + 1.6]) {
      if (!CA.bomba(ch, ...P(ix, pz).flatMap((v, i) => i ? [y + .25, v] : [v]), ry, pz > cz)) { A(box(.75, 1.9, .55), G2.white, ix, 1.2, pz); A(box(.77, .45, .57), G2.red, ix, 2.0, pz); A(box(.5, .3, .02), G2.screen, ix, 1.55, pz + .29, 0, false); A(box(.5, .3, .02), G2.screen, ix, 1.55, pz - .29, 0, false);
      for (const sd2 of [-1, 1]) { A(box(.08, .18, .12), G2.black, ix + sd2 * .4, 1.2, pz); A(new THREE.TorusGeometry(.32, .025, 5, 10, Math.PI * 1.2), G2.hose, ix + sd2 * .42, .95, pz, Math.PI / 2, false); } }
      const [px, pz2] = P(ix + 1.1, pz); spot(ch, 'pump', px, pz2, y, 1.3);
    }
    B(ix, cz, 1.5, 7.2, 2.2);
  }
  // letrero alto con precios (en la esquina, junto a la carretera)
  const px0 = 18, pz0 = 15.5;
  A(box(.5, 7, .5), G2.grey, px0, 3.5, pz0); A(box(2.6, 4.6, .45), G2.sign, px0, 8.6, pz0); A(box(2.7, .3, .55), G2.red, px0, 11, pz0); B(px0, pz0, .6, .6, 7);
  // postes de luz
  for (const [lx, lz] of [[-19, 15], [-19, -16], [19, -16]]) { A(box(.22, 7.5, .22), G2.grey, lx, 3.75, lz); A(box(1.4, .15, .4), G2.grey, lx + (lx < 0 ? .6 : -.6), 7.5, lz); A(box(.6, .08, .3), M.lamp, lx + (lx < 0 ? 1 : -1), 7.42, lz, 0, false); B(lx, lz, .3, .3, 7.5); }
  // aire y agua, hielera, jaula de gas, botes, llantas, contenedor
  A(box(.6, 1.4, .5), G2.red, sx + sw / 2 + 1.3, .7, sz + 3); A(new THREE.TorusGeometry(.22, .03, 5, 10), G2.hose, sx + sw / 2 + 1.3, 1, sz + 3.3, 0, false); B(sx + sw / 2 + 1.3, sz + 3, .6, .5, 1.4);
  A(box(2, 1.2, .9), G2.ice, sx - 7, .6, sz + sd / 2 + .8); B(sx - 7, sz + sd / 2 + .8, 2, .9, 1.2);
  A(box(1.6, 1.6, .9), G2.grey, sx - 9.8, .8, sz + sd / 2 + .8); for (let k = 0; k < 4; k++) A(new THREE.CylinderGeometry(.16, .16, .9, 8), GM.white, sx - 10.4 + k * .4, .5, sz + sd / 2 + .8, 0, false); B(sx - 9.8, sz + sd / 2 + .8, 1.6, .9, 1.6);
  for (const lx of [-1.8, 1.8]) { A(new THREE.CylinderGeometry(.28, .25, .9, 10), G2.grey, lx * 3.4, .45, cz); const [bx, bz] = P(lx * 3.4, cz); spot(ch, 'bin', bx, bz, y, 1.2); }
  for (let k = 0; k < 4; k++) A(new THREE.TorusGeometry(.33, .13, 6, 12).rotateX(Math.PI / 2), G2.black, sx + sw / 2 + 1.5, .13 + k * .26, sz - 2.5, 0, k === 3);
  B(sx + sw / 2 + 1.5, sz - 2.5, .9, .9, 1.1);
  { const [dx, dz] = P(sx + 4, sz - sd / 2 - 1.6); add(ch, TG.dumpster.clone(), M.olive, dx, y, dz, ry); B(sx + 4, sz - sd / 2 - 1.6, 2, 1.2, 1.4); spot(ch, 'dumpster', ...P(sx + 4, sz - sd / 2 - 2.6), y, 2); }
  { const [bx, bz] = P(sx - sw / 2 - 1.2, sz - 3); add(ch, new THREE.CylinderGeometry(.3, .3, .9, 12).translate(0, .45, 0), M.rust, bx, y, bz); spot(ch, 'barrel', bx, bz, y, 1.3); B(sx - sw / 2 - 1.2, sz - 3, .6, .6, .9); }
  CA.anuncio(ch, LUG, pi.x, pi.z);
  // basura regada
  for (let i = 0; i < 10; i++) A(box(R(.15, .45), .04, R(.1, .35)), pick([G2.white, G2.red, M.dark, G2.yellow]), R(-16, 16), .03, R(-4, 16), R(0, 3), false);
  // un carro en la bomba y otro abandonado; a veces alguien no alcanzó a huir
  { const [vx, vz] = P(0, cz + R(-1, 1)); hooks.vehicle?.(`gas:${pi.x | 0},${pi.z | 0}`, rr() < .5 ? 'sedan' : 'suv', vx, vz, ry - Math.PI / 2 + (rr() < .5 ? 0 : Math.PI), { fuel: .15 + rr() * .3 }); }
  { const [vx, vz] = P(-11, -1.8); car(ch, vx, vz, ry + R(-.15, .15), rr() < .3, { y }); }
  if (rr() < .6) hooks.corpse?.(...P(R(-6, 6), R(10, 14)));
}
function buildPOI(ch, pi) {
  const { x, z } = pi; const h0 = heightAt(x, z);
  if (pi.type === 'field') {
    if (pi.kind === 2) return; // recién arado
    const list = []; const sp = pi.kind === 0 ? 1.5 : .9, rowS = pi.kind === 0 ? 1.6 : 1.1; const along = pi.w > pi.d;
    const max = quality === 0 ? 1400 : 3200; const step = Math.max(1, Math.sqrt(pi.w * pi.d / (sp * rowS) / max));
    for (let a = -pi.w / 2 + 1; a < pi.w / 2 - 1; a += (along ? sp : rowS) * step) for (let b = -pi.d / 2 + 1; b < pi.d / 2 - 1; b += (along ? rowS : sp) * step) {
      const px = x + a + R(-.2, .2), pz = z + b + R(-.2, .2); const hh = pi.kind === 0 ? R(1.7, 2.3) : R(.7, .95); list.push(mtx(px, heightAt(px, pz) - .05, pz, R(0, 6), hh * (pi.kind === 0 ? .8 : 1.1) * step ** .5, hh, hh * (pi.kind === 0 ? .8 : 1.1) * step ** .5));
    }
    inst(TG.crop, cropMats[pi.kind], list, false, ch.grp); return;
  }
  if (pi.type === 'farm') {
    const ry = pi.ry; const P = (lx, lz) => rot(x, z, ry, lx, lz);
    let bx, bz; const C = cottageMats();
    // granero: se entra por el portón; pacas, herramientas y tractor viejo adentro
    { const [gx, gz] = P(-18, 0); const g = cottage(ch, { x: gx, z: gz, ry, w: 14, d: 20, h: 6, rh: 4.2, wall: M.red, roof: C.tin, dw: 3.6, frameMat: M.white, doorMat: M.red, kind: 'big', light: 18, rug: false, floor: M.sand, win: [['l', -5], ['l', 5], ['r', -5], ['r', 5]],
        furn: [['toolbox', 5.8, -8.5, [1.6, .9, .6], M.redbox], ['boxes', -5.8, -8.2, [1.3, .8, 1], M.wood], ['barrel', 5.9, 6, [.6, .9, .6], M.olive], [null, -6, 0, [1.6, 1.3, 5], M.hay], [null, -6, -4, [1.6, 2.6, 3], M.hay], ['crate', 4, -8.6, [1.2, 1, 1.2], M.crate]] });
      const { A } = g; A(new THREE.BoxGeometry(14 - .5, .2, 6), M.wood, 0, 3.4, -6.6); g.Bx(0, -6.6, 13.5, 6, g.y + 3.5, g.y + 3.3); // tapanco
      for (const e of [-1, 1]) A(new THREE.BoxGeometry(.25, 3.4, .25), M.wood, e * 3, 1.7, -3.7); A(new THREE.BoxGeometry(.5, 3.6, .08), M.wood, 6, 1.7, -3.5, -.35, false); // escalera recargada
      for (const e of [-1, 1]) { const m = A(new THREE.BoxGeometry(.14, 3.6, .06), M.white, e * 4.2, 2.6, 10.2, 0, false); m.rotation.z = e * .7; } A(new THREE.BoxGeometry(6, .14, .06), M.white, 0, 4.4, 10.2, 0, false); // adornos blancos del frente
      for (let i = 0; i < 3; i++) { const m = A(new THREE.CylinderGeometry(.75, .75, 1.3, 14), M.hay, -5.4 + i * 1.6, 4.25, -7.5, 0); m.rotation.set(Math.PI / 2, 0, 0, 'YXZ'); }
      for (const e of [-1, 1]) { const [px, pz] = P(-18 + e * 4.5, 13.2); spot(ch, 'pile', px, pz, null, 1.4); } }
    // silo con escalerilla y aros
    [bx, bz] = P(-4, -9); { const sy = heightAt(bx, bz); add(ch, new THREE.CylinderGeometry(3, 3, 14, 18), C.tin, bx, sy + 7, bz); add(ch, new THREE.SphereGeometry(3, 18, 8, 0, 6.29, 0, 1.57), M.metal, bx, sy + 14, bz); ch.boxes.push(addBoxDyn(bx - 2.6, bx + 2.6, bz - 2.6, bz + 2.6, sy + 14, sy - 2));
      for (const hy of [3, 7, 11]) add(ch, new THREE.TorusGeometry(3.03, .07, 4, 24).rotateX(Math.PI / 2), M.rust, bx, sy + hy, bz, 0, false);
      const [lx, lz] = rot(bx, bz, ry, 0, 3.1); for (const e of [-.25, .25]) { const [qx, qz] = rot(lx, lz, ry, e, 0); add(ch, new THREE.BoxGeometry(.05, 13, .05), M.metal, qx, sy + 6.5, qz, 0, false); } for (let k2 = 1; k2 < 26; k2++) add(ch, new THREE.BoxGeometry(.5, .04, .04), M.metal, lx, sy + k2 * .5, lz, ry, false); }
    // casa de la granja: porche, chimenea y cuartos con muebles
    { const [hx, hz] = P(16, 4); const hs = cottage(ch, { x: hx, z: hz, ry, w: 10, d: 8, h: 3.1, rh: 2.4, wall: M.white, roof: M.roof, door: 1.5, porch: true, chimney: true, win: [['f', -2.6], ['l', -1.5], ['l', 1.8], ['r', 1.8], ['b', -2.5], ['b', 2.5]],
        furn: [['kitchen', 3.2, -3.4, [2.6, .9, .6], M.wood], ['fridge', 4.5, -1.6, [.75, 1.8, .7], M.metal, Math.PI / 2], ['wardrobe', -4.6, -2.4, [.6, 2, 1.4], M.wood], ['night', -2.2, -3.5, [.45, .5, .4], M.wood], [null, -3.4, -2.7, [1.6, .5, 2.1], M.sheet],
          ['tv', -4.5, 1.8, [.5, .55, 1.1], M.dark], ['shelf', .3, -3.6, [1.2, 1.8, .4], M.wood], [null, 1.8, 1.2, [1.6, .76, .9], M.wood], [null, -1.6, 2.1, [2, .45, .8], M.seat]] });
      const { P: HP, y: hy, rs: hrs } = hs; { const [mx, mz] = HP(-.8, -3.85); spot(ch, 'medcab', mx, mz, hy, 1.2); add(ch, new THREE.BoxGeometry(.45, .55, .12), M.white, mx, hy + 1.5, mz, hrs); }
      const [l1x, l1z] = HP(-2, 5), [l2x, l2z] = HP(2.5, 5.6), [l3x, l3z] = HP(1.8, 1.2);
      loot(pi, [['can', l1x, l1z, hy], ['water', l2x, l2z, hy], [rr() < .5 ? 'med' : 'can', l3x, l3z, hy + .8]]);
      { const [qx, qz] = HP(-3.5, 5.4); add(ch, new THREE.BoxGeometry(1.2, .7, .6).translate(0, .35, 0), M.wood, qx, hy, qz, hrs); spot(ch, 'boxes', qx, qz, hy, 1.4); const [mx, mz] = HP(4, 5.4); add(ch, TG.toolbox.clone(), M.redbox, mx, hy, mz, hrs); spot(ch, 'toolbox', mx, mz, hy, 1.3); }
      { const [rx, rz] = HP(-1, 5.3); add(ch, new THREE.BoxGeometry(.6, .5, .6), M.wood, rx, hy + .25, rz, hrs + .4, false); } // mecedora (sencilla)
      { const [tx, tz] = HP(-7.5, 2), ty = heightAt(tx, tz); for (const [a, b] of [[-.7, -.7], [.7, -.7], [-.7, .7], [.7, .7]]) add(ch, new THREE.BoxGeometry(.12, 3.4, .12), M.metal, tx + a, ty + 1.7, tz + b); add(ch, new THREE.CylinderGeometry(.95, .95, 1.3, 14), M.dark, tx, ty + 4, tz); } // tinaco
      // tendedero
      { const [ax, az] = HP(-3, -7), [bx2, bz2] = HP(3, -7), ay = heightAt(ax, az); for (const [qx, qz] of [[ax, az], [bx2, bz2]]) add(ch, new THREE.BoxGeometry(.1, 2, .1), M.wood, qx, heightAt(qx, qz) + 1, qz, 0, false);
        const ln = add(ch, new THREE.BoxGeometry(6, .02, .02), M.dark, (ax + bx2) / 2, ay + 1.9, (az + bz2) / 2, hrs, false); void ln; for (let i = 0; i < 4; i++) { const [cx3, cz3] = HP(-2.2 + i * 1.4, -7); add(ch, new THREE.BoxGeometry(.7, .8, .02), [M.white, C.cloth, M.sheet, M.redbox][i], cx3, ay + 1.5, cz3, hrs, false); } } }
    [bx, bz] = P(4, 14); tractor(ch, bx, bz, ry + R(-.5, .5));
    { const [ex, ez] = P(8, 10); herd(ch, 'chicken', 5 + Math.floor(rr() * 5), ex, ez, 8); const [px, pz] = P(30, -6); fence(ch, px, pz, 10, 8, ry); herd(ch, 'pig', 2 + Math.floor(rr() * 2), px, pz, 3.2, { corral: true }); }
    { const [tx, tz] = P(-10.2, 6); const ty = heightAt(tx, tz); add(ch, TG.toolbox.clone(), M.redbox, tx, ty, tz, ry + R(-.4, .4)); spot(ch, 'toolbox', tx, tz, ty, 1.3);
      const [fx2, fz2] = P(-10.4, 2); spot(ch, 'barrel', fx2, fz2, null, 1.3); add(ch, new THREE.CylinderGeometry(.3, .3, .9, 12).translate(0, .45, 0), M.olive, fx2, heightAt(fx2, fz2), fz2); }
    for (let i = 0; i < 6; i++) { const [hx, hz] = P(-30 + R(-6, 6), -16 + R(-8, 8)); const hh = heightAt(hx, hz); const m = add(ch, new THREE.CylinderGeometry(.75, .75, 1.3, 14), M.hay, hx, hh + .75, hz); m.rotation.set(Math.PI / 2, R(0, 6), 0, 'YXZ'); ch.boxes.push(addBoxDyn(hx - .7, hx + .7, hz - .7, hz + .7, hh + 1.45, hh - 1)); }
    // pozo: agua para beber
    [bx, bz] = P(6, -2); { const wy = heightAt(bx, bz); add(ch, new THREE.CylinderGeometry(.9, .9, .9, 14, 1, true), M.conc, bx, wy + .45, bz); add(ch, new THREE.BoxGeometry(2.1, .12, .3), M.wood, bx, wy + 2.1, bz, ry); for (const k of [-.95, .95]) { const [qx, qz] = rot(bx, bz, ry, k, 0); add(ch, new THREE.BoxGeometry(.12, 1.8, .12), M.wood, qx, wy + 1.2, qz, ry); }
      ch.boxes.push(addBoxDyn(bx - .9, bx + .9, bz - .9, bz + .9, wy + .9, wy - 1)); wells.push({ x: bx, z: bz, y: wy }); ch.wells = (ch.wells || []).concat(wells.at(-1)); }
    // corral con caballos
    const [cx2, cz2] = P(0, -46); fence(ch, cx2, cz2, 50, 34, ry);
    if (models.Horse) { const n = 2 + Math.floor(rr() * 3); for (let i = 0; i < n; i++) { const [ax, az] = rot(cx2, cz2, ry, R(-18, 18), R(-12, 12)); spawnAnimal(ch, 'Horse', ax, az, { home: [cx2, cz2, 20], corral: true }); } }
    return;
  }
  if (pi.type === 'ranch') { buildRanch(ch, pi); return; }
  if (pi.type === 'town') { buildTown(ch, pi); return; }
  if (pi.type === 'hosp') { buildHospital(ch, pi); return; }
  if (pi.type === 'caseta') { buildToll(ch, pi); return; }
  if (pi.type === 'trailer') { buildTrailer(ch, pi); return; }
  if (pi.type === 'mall') { buildMall(ch, pi); return; }
  if (pi.type === 'cine') { buildCine(ch, pi); return; }
  if (pi.type === 'reten') { buildReten(ch, pi); return; }
  if (pi.type === 'motel') { buildMotel(ch, pi); return; }
  if (pi.type === 'hsign') { buildHSign(ch, pi); return; }
  if (pi.type === 'billboard') { buildBillboard(ch, pi); return; }
  if (pi.type === 'culvert') { buildCulvert(ch, pi); return; }
  if (pi.type === 'heli') { buildHeli(ch, pi); return; }
  if (pi.type === 'tren') { buildTrain(ch, pi); return; }
  if (pi.type === 'estacion') { buildStation(ch, pi); return; }
  if (pi.type === 'bahia') { buildBay(ch, pi); return; }
  if (pi.type === 'gas') { buildGas(ch, pi); return; }
  if (pi.type === 'cabin') {
    const C = cottageMats();
    const k = cottage(ch, { x, z, ry: pi.ry || 0, w: 8, d: 6.5, h: 3, rh: 2.2, wall: M.wood, roof: C.tin, door: -1.2, porch: true, chimney: true, win: [['f', 1.9], ['l', 0], ['b', -1.5], ['b', 1.8]],
      furn: [['night', -3.3, -2.7, [.5, .55, .45], M.wood], [null, -2.6, -1.5, [1.5, .45, 2.1], M.sheet], ['wardrobe', -.6, -2.9, [1.3, 2, .55], M.wood], ['kitchen', 2.6, 2.7, [2.2, .9, .6], M.wood],
        ['shelf', -3.6, 1.5, [.4, 1.7, 1.4], M.wood], ['crate', 1.2, -2.8, [1, .55, .6], M.crate], [null, 1.2, .6, [1.3, .76, .8], M.wood]] });
    const { P, y, A } = k;
    for (const e of [-1, 1]) A(new THREE.BoxGeometry(.42, .45, .42), M.wood, 1.2 + e * .95, .22, .6, 0, false); // sillas
    A(new THREE.BoxGeometry(.7, .12, .15), M.dark, -3.7, 2.1, 2.4, Math.PI / 2, false); A(new THREE.BoxGeometry(.05, .9, .05), M.wood, -3.75, 1.7, 2.4, 0, false); // rifle colgado (adorno)
    { const [lx, lz] = P(-2.4, 4.4), [l2x, l2z] = P(2.6, 4.6), [l3x, l3z] = P(1.2, .6); loot(pi, [['can', lx, lz, y], [rr() < .5 ? 'ammo' : 'water', l2x, l2z, y], [rr() < .5 ? 'med' : 'can', l3x, l3z, y + .8]]); }
    { const [bx2, bz2] = P(3, 4.3); add(ch, TG.toolbox.clone(), M.redbox, bx2, y, bz2, k.rs + .3); spot(ch, 'toolbox', bx2, bz2, y, 1.3); }
    // leña apilada al costado y hacha en el tronco
    lena(ch, P, k.rs);
    { const [sx, sz] = P(-6.2, 4), sy = heightAt(sx, sz); add(ch, new THREE.CylinderGeometry(.35, .38, .5, 10), M.fence, sx, sy + .25, sz); add(ch, new THREE.BoxGeometry(.06, .8, .06), M.wood, sx + .1, sy + .75, sz, .4, false); }
    if (pi.name.includes('lago')) { const a = Math.atan2(LAKE.x - x, LAKE.z - z); for (let i = 0; i < 9; i++) add(ch, new THREE.BoxGeometry(2.4, .15, 2), M.wood, x + Math.sin(a) * (30 + i * 2), WATER_Y + .35, z + Math.cos(a) * (30 + i * 2), a); }
    { const [fx, fz] = P(-2, 9.5), fy = heightAt(fx, fz); hooks.fire?.(fx, fz, fy + .1, .5); for (let i = 0; i < 7; i++) { const a = i / 7 * 6.28; add(ch, new THREE.DodecahedronGeometry(.22, 0), M.conc, fx + Math.cos(a) * .7, fy + .08, fz + Math.sin(a) * .7, a, false); }
      for (const a of [.6, 2.4, 4.2]) { const lx = fx + Math.cos(a) * 1.9, lz = fz + Math.sin(a) * 1.9; add(ch, new THREE.CylinderGeometry(.22, .22, 1.4, 8).rotateZ(Math.PI / 2), M.fence, lx, heightAt(lx, lz) + .22, lz, -a, false); obox(ch, lx, lz, -a + Math.PI / 2, 1.4, .44, heightAt(lx, lz) + .5, heightAt(lx, lz) - 1); } }
    return;
  }
  if (pi.type === 'camp') { buildCamp(ch, pi, h0); return; }
  if (pi.type === 'plant') { buildPlant(ch, pi, h0); return; }
  if (pi.type === 'tower') { buildTower(ch, pi, h0); return; }
  if (pi.type === 'base') {
    const y = h0, W = BASE.w, D = BASE.d;
    // cerca perimetral con entrada al oeste
    const fm = new THREE.MeshLambertMaterial({ color: 0x8a8e88, transparent: true, opacity: .55, side: THREE.DoubleSide });
    for (const [ax, az, bx2, bz2] of [[-W / 2, -D / 2, W / 2, -D / 2], [-W / 2, D / 2, W / 2, D / 2], [W / 2, -D / 2, W / 2, D / 2], [-W / 2, -D / 2, -W / 2, -14], [-W / 2, 14, -W / 2, D / 2]]) {
      const len = Math.hypot(bx2 - ax, bz2 - az), mx = x + (ax + bx2) / 2, mz = z + (az + bz2) / 2, vert = ax === bx2;
      add(ch, new THREE.PlaneGeometry(len, 3), fm, mx, y + 1.5, mz, vert ? Math.PI / 2 : 0, false);
      ch.boxes.push(addBoxDyn(vert ? mx - .2 : mx - len / 2, vert ? mx + .2 : mx + len / 2, vert ? mz - len / 2 : mz - .2, vert ? mz + len / 2 : mz + .2, y + 3, y - 2));
      for (let t = 0; t <= len; t += 6) add(ch, new THREE.BoxGeometry(.12, 3.4, .12), M.metal, vert ? mx : mx - len / 2 + t, y + 1.7, vert ? mz - len / 2 + t : mz, 0, false);
    }
    // cuarteles: literas, casilleros, municiones (se entra por el sur)
    for (let i = 0; i < 4; i++) {
      const bx = x - 60 + (i % 2) * 60, bz = z - 70 + Math.floor(i / 2) * 40;
      hollow(ch, bx, bz, 34, 12, 4.2, y, M.olive, [{ s: 's', c: 0, w: 2 }, { s: 'n', c: 12, w: 1.6 }], { kind: 'barracks', roof: M.olive2, lampStep: 5.5, light: 18 });
      for (let k = -14; k <= 14; k += 4) { if (Math.abs(k) < 2) continue; for (const side of [-1, 1]) { const lz = bz + side * 4.4; add(ch, new THREE.BoxGeometry(1.1, .12, 2.1), M.bunk, bx + k, y + .45, lz); add(ch, new THREE.BoxGeometry(1.1, .12, 2.1), M.bunk, bx + k, y + 1.65, lz); add(ch, new THREE.BoxGeometry(1, .14, 1.9), M.sheet, bx + k, y + .58, lz); add(ch, new THREE.BoxGeometry(1, .14, 1.9), M.sheet, bx + k, y + 1.78, lz); for (const [ex, ez] of [[-.5, -1], [.5, -1], [-.5, 1], [.5, 1]]) add(ch, new THREE.BoxGeometry(.06, 2, .06), M.metal, bx + k + ex, y + 1, lz + ez, 0, false); ch.boxes.push(addBoxDyn(bx + k - .55, bx + k + .55, lz - 1.05, lz + 1.05, y + 1.9, y - 1)); } }
      for (let k = -15.5; k <= -12.5; k += .65) add(ch, new THREE.BoxGeometry(.6, 1.9, .5), M.metal, bx + k, y + .95, bz - 5.6);
      spot(ch, 'locker', bx - 14, bz - 4.6, y, 1.8); spot(ch, 'body', bx + R(-8, 8), bz, y, 1.4);
      ch.boxes.push(addBoxDyn(bx - 15.9, bx - 12.1, bz - 5.85, bz - 5.35, y + 1.9, y - 1));
      bloodFloor(ch, bx + R(-10, 10), bz + R(-1.5, 1.5), y, R(.8, 1.4));
    }
    // bodega grande: camión, cajas de municiones, armero (portón al norte)
    hollow(ch, x + 90, z + 50, 40, 30, 10, y, M.olive2, [{ s: 'n', c: 0, w: 12 }, { s: 's', c: -14, w: 1.6 }], { kind: 'big', roof: M.olive, lampStep: 8, light: 34 });
    crates(ch, x + 74, z + 40, y, 9); crates(ch, x + 74, z + 58, y, 6); crates(ch, x + 102, z + 60, y, 12);
    spot(ch, 'crate', x + 75.2, z + 43, y, 2); spot(ch, 'crate', x + 75.2, z + 61, y, 2); spot(ch, 'crate', x + 103.2, z + 58.4, y, 2); spot(ch, 'toolbox', x + 96, z + 62, y, 1.6); add(ch, TG.toolbox.clone(), M.redbox, x + 96, y, z + 62.6);
    for (let k = 0; k < 6; k++) add(ch, new THREE.BoxGeometry(.12, 1.6, .08), M.dark, x + 106.5 - k * .5, y + 1.1, z + 64.6, 0, false);
    add(ch, new THREE.BoxGeometry(3.4, 2.2, .4), M.wood, x + 105.3, y + 1.3, z + 64.9); ch.boxes.push(addBoxDyn(x + 103.5, x + 107.2, z + 64.4, z + 65.2, y + 2.4, y - 1));
    bloodFloor(ch, x + 88, z + 44, y, 1.6); bloodFloor(ch, x + 95, z + 52, y, 1);
    // puesto de mando: mesas con radios y mapas
    hollow(ch, x + 45, z + 76, 16, 10, 3.6, y, M.olive, [{ s: 'w', c: 0, w: 1.6 }], { kind: 'office', roof: M.olive2, lampStep: 4, light: 16 });
    for (const [tx, tz] of [[x + 41, z + 74], [x + 49, z + 74], [x + 45, z + 79]]) spot(ch, 'radio', tx, tz + (tz > z + 76 ? -1.2 : 1.2), y, 1.6);
    for (const [tx, tz] of [[x + 41, z + 74], [x + 49, z + 74], [x + 45, z + 79]]) { add(ch, new THREE.BoxGeometry(3, .1, 1.4), M.wood, tx, y + .85, tz); add(ch, new THREE.BoxGeometry(.6, .4, .4), M.dark, tx + .6, y + 1.1, tz); ch.boxes.push(addBoxDyn(tx - 1.5, tx + 1.5, tz - .7, tz + .7, y + .9, y - 1)); }
    bloodFloor(ch, x + 47, z + 77, y, 1.2);
    for (const [a, b] of [[-W / 2 + 6, -D / 2 + 6], [W / 2 - 6, D / 2 - 6], [-W / 2 + 6, D / 2 - 6]]) { if (CA.torre(ch, x + a, y, z + b, 0, 1.35)) { ch.boxes.push(addBoxDyn(x + a - 1.8, x + a + 1.8, z + b - 1.8, z + b + 1.8, y + 11, y - 1)); continue; } for (const [p2, q2] of [[-1.5, -1.5], [1.5, -1.5], [-1.5, 1.5], [1.5, 1.5]]) add(ch, new THREE.BoxGeometry(.3, 9, .3), M.metal, x + a + p2, y + 4.5, z + b + q2); add(ch, new THREE.BoxGeometry(4, 2.4, 4), M.olive2, x + a, y + 10, z + b); ch.boxes.push(addBoxDyn(x + a - 1.8, x + a + 1.8, z + b - 1.8, z + b + 1.8, y + 11, y - 1)); }
    for (let i = 0; i < 10; i++) { const sx = x - 40 + (i % 5) * 4.2, sz = z + 30 + Math.floor(i / 5) * 18; solid(ch, 4, 1.1, 1.2, M.sand, sx, sz, 0, y); }
    for (let i = 0; i < 4; i++) { const tx = x - 10 + i * 9, tz = z + 70; if (CA.carpaG(ch, tx, y, tz, Math.PI / 2, 4.9, 7)) { ch.boxes.push(addBoxDyn(tx - 3.5, tx + 3.5, tz - 2.6, tz + 2.6, y + 2.5, y - 1)); continue; } const t = add(ch, new THREE.ConeGeometry(4, 3.4, 4).rotateY(Math.PI / 4), M.canvas, tx, y + 1.7, tz); t.scale.x = 1.4; ch.boxes.push(addBoxDyn(tx - 3.5, tx + 3.5, tz - 2.6, tz + 2.6, y + 2.5, y - 1)); }
    for (let i = 0; i < 4; i++) { const tx = x + 20 + i * 12, tz = z - 20; if (CA.camion(ch, tx, y, tz, i === 3 ? .35 : 0)) { ch.boxes.push(addBoxDyn(tx - 1.6, tx + 1.6, tz - 3.8, tz + 3.8, y + 2.9, y - 1)); continue; } const g = new THREE.Group(); const b = new THREE.Mesh(new THREE.BoxGeometry(2.5, 1.4, 7), M.olive2); b.position.y = 1.4; const cab = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.3, 2), M.olive); cab.position.set(0, 2.6, 2.4); const back = new THREE.Mesh(new THREE.BoxGeometry(2.5, 1.8, 4.6), M.canvas); back.position.set(0, 3, -1.1); g.add(b, cab, back); for (const [wx, wz] of [[-1.2, 2.4], [1.2, 2.4], [-1.2, -2.2], [1.2, -2.2]]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(.55, .55, .4, 10).rotateZ(Math.PI / 2), M.dark); w.position.set(wx, .55, wz); g.add(w); } g.position.set(tx, y, tz); g.rotation.y = i === 3 ? .6 : 0; g.traverse(o => { if (o.isMesh) { o.castShadow = true; ch.geos.push(o.geometry); } }); ch.grp.add(g); ch.boxes.push(addBoxDyn(tx - 2.5, tx + 2.5, tz - 4, tz + 4, y + 3.8, y - 1)); }
    const hp = add(ch, new THREE.CylinderGeometry(12, 12, .1, 32), M.conc, x - 80, y + .05, z + 60, 0, false); void hp;
    add(ch, new THREE.BoxGeometry(2, .02, 9), M.yellow, x - 83, y + .11, z + 60, 0, false); add(ch, new THREE.BoxGeometry(2, .02, 9), M.yellow, x - 77, y + .11, z + 60, 0, false); add(ch, new THREE.BoxGeometry(4, .02, 2), M.yellow, x - 80, y + .11, z + 60, 0, false);
    loot(pi, [['rifle', x + 104, z + 63.6, y + .05], ['shotgun', x + 106, z + 63.6, y + .05], ['ammo', x - 60, z - 70, y + .1], ['ammo', x - 2, z - 74.4, y + .55], ['ammo', x + 75, z + 40, y + 2.12], ['med', x - 62, z - 25.6, y + 1.75], ['ammo', x - 38, z + 31.5], ['med', x + 26, z - 15], ['water', x + 2, z - 30, y + .1], ['ammo', x + 94, z + 46], ['ammo', x + 41.6, z + 74, y + .92], ['med', x + 49, z + 74, y + .92], ['ammo', x + 4, z - 30, y + .1]]);
    hooks.fire?.(x + 60, z - 80, y + .4, 1.2); for (let i = 0; i < 4; i++) hooks.corpse?.(x - 70 + i * 30, z + R(-20, 20));
    // infectados que eran soldados, adentro de los edificios
    for (const [sx, sz] of [[x - 60, z - 70], [x, z - 70], [x - 60, z - 30], [x, z - 30], [x + 90, z + 48], [x + 84, z + 56], [x + 45, z + 76]]) hooks.spawn?.(sx + R(-3, 3), sz + R(-1, 1), true);
    hooks.vehicle?.('base', 'pickup', BASE.x - BASE.w / 2 + 22, BASE.z + 4, 0, { fuel: .55, col: 0x4a5236 });
    return;
  }
  if (pi.type === 'air') {
    const y = heightAt(AIR.x, AIR.z); const rwT = canvasTex(512, 64, (g, w, h) => { g.fillStyle = '#3a3b3c'; g.fillRect(0, 0, w, h); ns(g, w, h, 6000, ['#2a2b2c', '#4a4b4c'], .6, 3); g.fillStyle = '#e8e8e0'; for (let i = 0; i < w; i += 40) g.fillRect(i, h / 2 - 1, 22, 2); g.fillRect(0, 4, w, 2); g.fillRect(0, h - 6, w, 2); });
    add(ch, new THREE.BoxGeometry(AIR.len, .1, AIR.w), new THREE.MeshLambertMaterial({ map: rwT }), AIR.x, y + .05, AIR.z, 0, false);
    add(ch, new THREE.BoxGeometry(AIR.len * .6, .08, 24), roadMat, AIR.x, y + .04, AIR.z + 70, 0, false);
    // terminal: ventanal al frente, mostradores, salas de espera, banda de equipaje y maletas tiradas
    { const tx = AIR.x + 40, tz = AIR.z + 128;
      hollow(ch, tx, tz, 120, 28, 8, y, M.conc, [{ s: 'n', c: 0, w: 3.2 }, { s: 'n', c: -36, w: 3.2 }, { s: 'n', c: 36, w: 3.2 }, { s: 's', c: 20, w: 1.6 }], { kind: 'big', glass: ['n'], lampStep: 7, light: 40, dist: 60 });
      add(ch, new THREE.BoxGeometry(120.4, 4, 28.4), M.conc, tx, y + 10.2, tz); // fachada alta
      for (let k = -40; k <= 40; k += 10) { add(ch, new THREE.BoxGeometry(6, 1.1, 1), M.sign, tx + k, y + .55, tz + 8); add(ch, new THREE.BoxGeometry(6.1, .06, 1.1), M.dark, tx + k, y + 1.13, tz + 8, 0, false); ch.boxes.push(addBoxDyn(tx + k - 3, tx + k + 3, tz + 7.5, tz + 8.5, y + 1.1, y - 1)); }
      add(ch, new THREE.BoxGeometry(30, .5, 1.6), M.dark, tx + 30, y + .6, tz + 11.5); ch.boxes.push(addBoxDyn(tx + 15, tx + 45, tz + 10.7, tz + 12.3, y + .85, y - 1));
      for (let k = -48; k <= 48; k += 8) for (const r2 of [-4, -1]) { if (Math.abs(k) < 6) continue; add(ch, new THREE.BoxGeometry(5, .45, .55), M.seat, tx + k, y + .45, tz + r2); add(ch, new THREE.BoxGeometry(5, .6, .1), M.seat, tx + k, y + .9, tz + r2 + .27); ch.boxes.push(addBoxDyn(tx + k - 2.5, tx + k + 2.5, tz + r2 - .3, tz + r2 + .35, y + .7, y - 1)); }
      const board = canvasTex(256, 96, (g, w, h) => { g.fillStyle = '#101214'; g.fillRect(0, 0, w, h); g.font = 'bold 13px monospace'; const rows = [['SALIDAS', ''], ['MÉXICO', 'CANCELADO'], ['BOGOTÁ', 'CANCELADO'], ['MADRID', 'CANCELADO'], ['LIMA', 'CERRADO']]; rows.forEach(([a, b], i) => { g.fillStyle = i ? '#ffd040' : '#ffffff'; g.fillText(a, 10, 18 + i * 17); g.fillStyle = '#ff5040'; g.fillText(b, 150, 18 + i * 17); }); });
      add(ch, new THREE.PlaneGeometry(6, 2.25), new THREE.MeshBasicMaterial({ map: board }), tx, y + 5, tz + 13.7, Math.PI, false);
      for (let i = 0; i < 14; i++) { const bx = tx + R(-55, 55), bz = tz + R(-11, 11); add(ch, new THREE.BoxGeometry(.5, .25, .72), pick([M.bag, M.blue, M.red, M.seat]), bx, y + .13, bz, R(0, 6), false); if (i < 7) spot(ch, 'suitcase', bx, bz, y, 1.2); }
      for (let k = -40; k <= 40; k += 20) spot(ch, 'counter', tx + k, tz + 9.3, y, 1.6);
      for (let i = 0; i < 5; i++) bloodFloor(ch, tx + R(-50, 50), tz + R(-10, 10), y, R(.8, 1.6));
      for (const [sx, sz] of [[tx - 30, tz], [tx + 10, tz + 3], [tx + 40, tz - 2], [tx - 5, tz - 6]]) hooks.spawn?.(sx, sz, false);
    }
    add(ch, new THREE.CylinderGeometry(2.2, 2.6, 26, 12), M.conc, AIR.x - 50, y + 13, AIR.z + 128); add(ch, new THREE.CylinderGeometry(5, 4, 4, 10), M.glass, AIR.x - 50, y + 28, AIR.z + 128); ch.boxes.push(addBoxDyn(AIR.x - 52.6, AIR.x - 47.4, AIR.z + 125.4, AIR.z + 130.6, y + 30, y - 1));
    { const hg = new THREE.CylinderGeometry(14, 14, 40, 20, 1, true, 0, Math.PI).rotateZ(Math.PI / 2).rotateY(Math.PI / 2); const hm = add(ch, hg, M.metal, AIR.x - 220, y, AIR.z + 110); hm.material = M.metal.clone(); hm.material.side = THREE.DoubleSide; ch.boxes.push(addBoxDyn(AIR.x - 240, AIR.x - 200, AIR.z + 96, AIR.z + 99, y + 14, y - 1)); ch.boxes.push(addBoxDyn(AIR.x - 240, AIR.x - 200, AIR.z + 121, AIR.z + 124, y + 14, y - 1));
      // hangar: abierto por los dos lados; avioneta, cajas y herramientas
      const r = { kind: 'big', x0: AIR.x - 240, x1: AIR.x - 200, z0: AIR.z + 97, z1: AIR.z + 123, cx: AIR.x - 220, cz: AIR.z + 110, h: y + 12, y, light: 30, dist: 40, door: { out: { x: AIR.x - 244, z: AIR.z + 110 }, in: { x: AIR.x - 236, z: AIR.z + 110 } } }; ch.rooms.push(r); hooks.room?.(r);
      const pl = new THREE.Group(); const fu = new THREE.Mesh(new THREE.CapsuleGeometry(.7, 6, 4, 10).rotateZ(Math.PI / 2), M.plane); fu.position.y = 1.4; const wi = new THREE.Mesh(new THREE.BoxGeometry(1.4, .12, 10), M.plane); wi.position.set(.6, 2, 0); const ta = new THREE.Mesh(new THREE.BoxGeometry(.8, 1.4, .1), M.red); ta.position.set(-3.4, 2.2, 0); const st = new THREE.Mesh(new THREE.BoxGeometry(.7, .08, 3), M.plane); st.position.set(-3.4, 1.5, 0); pl.add(fu, wi, ta, st); pl.position.set(AIR.x - 218, y, AIR.z + 110); pl.traverse(o => { if (o.isMesh) { o.castShadow = true; ch.geos.push(o.geometry); } }); ch.grp.add(pl); ch.boxes.push(addBoxDyn(AIR.x - 222.5, AIR.x - 213.5, AIR.z + 109.3, AIR.z + 110.7, y + 2.2, y - 1));
      crates(ch, AIR.x - 236, AIR.z + 100, y, 6, M.wood); crates(ch, AIR.x - 207, AIR.z + 118, y, 4, M.wood);
      spot(ch, 'toolbox', AIR.x - 233, AIR.z + 103.5, y, 1.8); spot(ch, 'boxes', AIR.x - 206, AIR.z + 121, y, 1.8); spot(ch, 'barrel', AIR.x - 212, AIR.z + 100, y, 1.6); add(ch, new THREE.CylinderGeometry(.3, .3, .9, 12).translate(0, .45, 0), M.olive, AIR.x - 212, y, AIR.z + 99.4); bloodFloor(ch, AIR.x - 226, AIR.z + 106, y, 1.3);
    }
    CA.hangar(ch, AIR.x - 268, y, AIR.z + 112, Math.PI); if (CA.helicoptero(ch, AIR.x - 268, y + .08, AIR.z + 84, .8)) obox(ch, AIR.x - 268, AIR.z + 84, .8, 9, 2.6, y + 3, y - 1);
    jet(ch, AIR.x + 210, AIR.z + 70, Math.PI / 2, false, y); jet(ch, AIR.x - 150, AIR.z - 6, 2.6, true, y);
    for (let i = 0; i < 3; i++) car(ch, AIR.x + R(-60, 120), AIR.z + R(90, 105), R(0, 6), rr() < .3);
    loot(pi, [['water', AIR.x + 10, AIR.z + 136, y + 1.18], ['can', AIR.x + 40, AIR.z + 136, y + 1.18], ['med', AIR.x - 236, AIR.z + 100, y + 1.05], ['can', AIR.x + 70, AIR.z + 136, y + 1.18], ['ammo', AIR.x + 60, AIR.z + 136, y + 1.18], ['water', AIR.x - 207, AIR.z + 118, y + 1.05]]);
    for (let i = 0; i < 3; i++) hooks.corpse?.(AIR.x + R(-40, 100), AIR.z + R(80, 108));
    hooks.vehicle?.('air', 'van', AIR.x + 10, AIR.z + 104, 0, { fuel: .4, col: 0xd8d8d0 });
    return;
  }
}
// rancho: casa (se puede entrar y revisar), corral con vacas, gallinero, chiquero, pozo, tinaco y camioneta
// ---------------------------------------------------------------- casas rurales por las que se entra
// o: { x, z, ry, w, d, h, rh (alto del techo), wall, roof, door (desplazamiento local en x), dw, porch, chimney, win: [[lado 'f'|'b'|'l'|'r', posición]], furn, kind }
// el frente (puerta) mira hacia +z local; se acomoda a 90° porque las paredes con colisión van alineadas a los ejes
const CM = {};
function cottageMats() {
  if (CM.frame) return CM;
  CM.frame = new THREE.MeshLambertMaterial({ color: 0x3e3226 }); CM.pane = new THREE.MeshStandardMaterial({ color: 0x24323a, roughness: .08, metalness: .6 });
  CM.shut = new THREE.MeshLambertMaterial({ map: plank('#4a5e46') }); CM.brick = new THREE.MeshLambertMaterial({ map: canvasTex(64, 128, (g, w, h) => { g.fillStyle = '#7a4a38'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(30,20,15,.6)'; for (let y = 0; y < h; y += 8) { g.fillRect(0, y, w, 1.5); for (let x = (y / 8) % 2 ? 0 : 8; x < w; x += 16) g.fillRect(x, y, 1.5, 8); } ns(g, w, h, 500, ['#000', '#a86a50'], .15, 2); }) });
  CM.rug = new THREE.MeshLambertMaterial({ map: canvasTex(64, 64, (g, w, h) => { g.fillStyle = '#7a2e22'; g.fillRect(0, 0, w, h); g.strokeStyle = '#c8a050'; g.lineWidth = 3; g.strokeRect(5, 5, w - 10, h - 10); g.strokeRect(14, 14, w - 28, h - 28); ns(g, w, h, 300, ['#000', '#3a1a10'], .2, 2); }) });
  CM.cloth = new THREE.MeshLambertMaterial({ color: 0x5a6a7a }); CM.stove = new THREE.MeshStandardMaterial({ color: 0x2a2a2a, roughness: .6, metalness: .5 });
  CM.tin = new THREE.MeshStandardMaterial({ map: canvasTex(64, 64, (g, w, h) => { g.fillStyle = '#7d8286'; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 6) { g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(x, 0, 2, h); } ns(g, w, h, 400, ['#6a4030', '#9aa0a4'], .35, 3); }), roughness: .55, metalness: .5 });
  return CM;
}
// escalones desde (lx, lz) hacia afuera (+z local) bajando de yTop al suelo
function stairs(ch, P, rs, lx, lz, yTop, w, mat, H) {
  const [ex, ez] = P(lx, lz + 1.2), yg = H(lx, lz + 1.2), drop = yTop - yg; if (drop < .12) return;
  const n = Math.ceil(drop / .28), rise = drop / n, swap = Math.abs(Math.sin(rs)) > .5; void ex; void ez;
  for (let i = 1; i <= n; i++) { const top = yTop - i * rise, lz2 = lz + (i - .5) * .38; const [sx, sz] = P(lx, lz2); const hh = top - yg + .6;
    add(ch, new THREE.BoxGeometry(w, hh, .38), mat, sx, top - hh / 2, sz, rs); const W = swap ? .38 : w, D = swap ? w : .38; ch.boxes.push(addBoxDyn(sx - W / 2, sx + W / 2, sz - D / 2, sz + D / 2, top, Math.max(top - 2.4, yg - .6))); }
}
function cottage(ch, o) {
  const C = cottageMats(), q4 = ((Math.round(o.ry / (Math.PI / 2)) % 4) + 4) % 4, rs = q4 * Math.PI / 2;
  const P = (lx, lz) => rot(o.x, o.z, rs, lx, lz), H = (lx, lz) => { const [a, b] = P(lx, lz); return heightAt(a, b); };
  const { w, d, h } = o, W = q4 % 2 ? d : w, D = q4 % 2 ? w : d, pd = o.porch ? 2.6 : 0, swap = q4 % 2 === 1;
  let y = -1e9, y0 = 1e9; for (const [a, b] of [[-w / 2, -d / 2], [w / 2, -d / 2], [-w / 2, d / 2 + pd], [w / 2, d / 2 + pd], [0, 0]]) { const hh = H(a, b); y = Math.max(y, hh); y0 = Math.min(y0, hh); } y += .35;
  const ph = y - y0 + .6, [cx, cz] = P(0, 0);
  const A = (geo, mat, lx, ly, lz, rot2 = 0, cast = true) => { const [wx, wz] = P(lx, lz); return add(ch, geo, mat, wx, y + ly, wz, rs + rot2, cast); };
  const Bx = (lx, lz, bw, bd, top, bot) => { const [wx, wz] = P(lx, lz); const BW = swap ? bd : bw, BD = swap ? bw : bd; ch.boxes.push(addBoxDyn(wx - BW / 2, wx + BW / 2, wz - BD / 2, wz + BD / 2, top, bot)); };
  MU.huella(cx, cz, 0, W / 2 + .3, D / 2 + .3); if (pd) { const [ux, uz] = P(0, d / 2 + pd / 2); MU.huella(ux, uz, 0, (swap ? pd : w) / 2 + .2, (swap ? w : pd) / 2 + .2); }
  // base de piedra/concreto (pisable)
  add(ch, new THREE.BoxGeometry(W + .5, ph, D + .5), M.conc, cx, y - ph / 2, cz); Bx(0, 0, w + .5, d + .5, y, y - Math.min(ph, 2.4));
  const side = ['s', 'e', 'n', 'w'][q4], dl = o.door || 0, dw = o.dw || 1.3; const [dx, dz] = P(dl, d / 2); const c = side === 's' || side === 'n' ? dx - cx : dz - cz;
  const r = hollow(ch, cx, cz, W, D, h, y, o.wall, [{ s: side, c, w: dw }], { kind: o.kind || 'house', roof: o.wall, lampStep: 4, light: o.light || 13, floor: o.floor });
  // techo de dos aguas con alero, y los triángulos de los frentes del color de la pared
  const rh = o.rh || 2;
  A(gable(w + .3, d + .5, rh), o.roof || M.roof, 0, h + .3, 0); A(gable(w - 1.1, d - .3, rh * (w - .3) / (w + 1.1)), o.wall, 0, h + .3, 0);
  // puerta: marco y hoja abierta hacia adentro
  const dh = Math.min(3, h - .6), fm = o.frameMat || C.frame;
  for (const e of [-1, 1]) A(new THREE.BoxGeometry(.14, dh, .44), fm, dl + e * (dw / 2 + .07), dh / 2, d / 2, 0, false);
  A(new THREE.BoxGeometry(dw + .42, .16, .44), fm, dl, dh + .06, d / 2, 0, false);
  { const hx = dl - dw / 2, a = 1.25; const leaf = A(new THREE.BoxGeometry(dw - .08, dh - .1, .06).translate((dw - .08) / 2, 0, 0), o.doorMat || C.frame, hx, (dh - .1) / 2, d / 2 - .2, 0, false); leaf.rotation.y = rs + a; }
  // ventanas (de adorno por fuera y por dentro) con postigos
  for (const [sd, pos] of o.win || []) {
    const nrm = { f: [0, 1], b: [0, -1], l: [-1, 0], r: [1, 0] }[sd], half = sd === 'f' || sd === 'b' ? d / 2 : w / 2, rot2 = sd === 'f' || sd === 'b' ? 0 : Math.PI / 2;
    for (const k of [1, -1]) { const off = half + k * .19; const lx = nrm[0] ? nrm[0] * off : pos, lz = nrm[1] ? nrm[1] * off : pos;
      A(new THREE.BoxGeometry(1.3, 1.25, .05), C.frame, lx, 1.6, lz, rot2, false); const [ox, oz] = [nrm[0] * k * .03, nrm[1] * k * .03]; A(new THREE.BoxGeometry(1.08, 1.03, .04), C.pane, lx + ox, 1.6, lz + oz, rot2, false);
      if (k === 1) { for (const e of [-1, 1]) { const t = e * .95; A(new THREE.BoxGeometry(.55, 1.3, .05), C.shut, lx + (nrm[1] ? t : 0), 1.6, lz + (nrm[0] ? t : 0), rot2 + (nrm[0] ? 0 : 0), false); } A(new THREE.BoxGeometry(1.4, .08, .22), C.frame, lx + nrm[0] * .08, 1.0, lz + nrm[1] * .08, rot2, false); } }
  }
  // porche con barandal y techito
  if (o.porch) {
    A(new THREE.BoxGeometry(w + .4, .18, pd), M.wood, 0, -.09, d / 2 + pd / 2, 0, true); Bx(0, d / 2 + pd / 2, w + .4, pd, y, y - Math.min(ph, 2.4));
    A(new THREE.BoxGeometry(w + .4, ph, pd), M.conc, 0, -.18 - ph / 2, d / 2 + pd / 2); // la base también bajo el porche
    for (const e of [-1, 1]) { A(new THREE.BoxGeometry(.18, 2.5, .18), M.wood, e * (w / 2 - .1), 1.25, d / 2 + pd - .15); Bx(e * (w / 2 - .1), d / 2 + pd - .15, .2, .2, y + 2.5, y - .2); }
    A(new THREE.BoxGeometry(w + 1, .12, pd + .4), o.roof || M.roof, 0, 2.6, d / 2 + pd / 2 - .1);
    for (const e of [-1, 1]) A(new THREE.BoxGeometry((w - dw) / 2 - 1.2, .08, .08), M.wood, e * (w / 4 + dw / 4 + .3), .9, d / 2 + pd - .15, 0, false);
    stairs(ch, P, rs, dl, d / 2 + pd, y, dw + .5, M.wood, H);
  } else stairs(ch, P, rs, dl, d / 2 + .25, y, dw + .4, M.conc, H);
  // chimenea de ladrillo (afuera, en el costado derecho) y estufa de leña adentro
  if (o.chimney) {
    const lz = -d / 4, top = h + rh + .8, gy = H(w / 2 + .5, lz) - y; A(new THREE.BoxGeometry(.9, top - gy, .9), C.brick, w / 2 + .52, gy + (top - gy) / 2, lz); Bx(w / 2 + .52, lz, .9, .9, y + top, y + gy - 1);
    A(new THREE.BoxGeometry(.9, .5, .9), C.stove, w / 2 - .7, .25, lz); A(new THREE.CylinderGeometry(.08, .08, h - .5, 8), C.stove, w / 2 - .5, .5 + (h - .5) / 2, lz, 0, false);
  }
  // muebles: [tipo de búsqueda | null, x, z, [ancho, alto, fondo], material, giro]
  for (const [k, lx, lz, [fw, fh, fd], m, rr2 = 0] of o.furn || []) {
    { const [qx, qz] = P(lx, lz); if (!CA.mueble(ch, k, m, M, qx, y, qz, rs, lx, lz, fw, fh, fd, rr2, add)) A(new THREE.BoxGeometry(fw, fh, fd), m, lx, fh / 2, lz, rr2); } if (fh > .6) Bx(lx, lz, rr2 ? fd : fw, rr2 ? fw : fd, y + fh, y - .1);
    if (k) { const sx = lx * .72, sz = lz * .72; const [px, pz] = P(sx, sz); spot(ch, k, px, pz, y, 1.25); }
  }
  if (o.rug !== false) A(new THREE.BoxGeometry(Math.min(2.6, w * .4), .02, Math.min(1.8, d * .3)), C.rug, 0, .065, .2, 0, false);
  return { P, H, y, rs, q4, r, A, Bx };
}
// campamento: casas de campaña alrededor de la fogata, sillas, mesa, hielera, tendedero
function buildCamp(ch, pi, h0) {
  const { x, z } = pi, C = cottageMats();
  if (!C.tentO) { C.tentO = new THREE.MeshLambertMaterial({ color: 0xb8642a, side: THREE.DoubleSide }); C.tentB = new THREE.MeshLambertMaterial({ color: 0x2c4c7a, side: THREE.DoubleSide }); }
  hooks.fire?.(x, z, h0 + .05, .6);
  const fg = CA.fogata(ch, x, h0, z); CA.casaRodante(ch, LUG, x, z, obox);
  if (!fg) for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28; add(ch, new THREE.DodecahedronGeometry(.22, 0), M.conc, x + Math.cos(a) * .8, h0 + .08, z + Math.sin(a) * .8, a, false); }
  for (let i = 0; i < 4; i++) { const a = i * 1.57 + .7, lx = x + Math.cos(a) * 2.3, lz = z + Math.sin(a) * 2.3, ly = heightAt(lx, lz); add(ch, new THREE.CylinderGeometry(.24, .24, 1.5, 8).rotateZ(Math.PI / 2), M.fence, lx, ly + .24, lz, -a + Math.PI / 2, false); obox(ch, lx, lz, -a + Math.PI, 1.5, .48, ly + .5, ly - 1); }
  if (!fg) { const [ax, az] = [x - .9, z], [bx, bz] = [x + .9, z]; for (const qx of [ax, bx]) add(ch, new THREE.BoxGeometry(.05, 1.1, .05), M.dark, qx, h0 + .55, az, 0, false); add(ch, new THREE.BoxGeometry(1.8, .04, .04), M.dark, x, h0 + 1.1, bz, 0, false); add(ch, new THREE.CylinderGeometry(.2, .16, .3, 10), CM.stove, x, h0 + .85, z, 0, false); } // olla colgada
  const mats = [M.canvas, C.tentO, C.tentB, M.canvas, C.tentO];
  for (let i = 0; i < 5; i++) {
    const a = i / 5 * 6.28 + R(-.25, .25), rad = R(7.5, 10), tx = x + Math.cos(a) * rad, tz = z + Math.sin(a) * rad, ty = heightAt(tx, tz), ry = Math.atan2(x - tx, z - tz);
    const big = i % 2 === 0, tw = big ? 1.8 : 1.3, td = big ? 2.4 : 1.9, th = big ? 1.7 : 1.3;
    const tr = CA.tienda(ch, tx, ty, tz, ry, big ? 1.12 : .88); if (!tr) add(ch, gable(tw, td, th), mats[i], tx, ty, tz, ry); const fx = tx + Math.sin(ry) * (td / 2 + .41), fz = tz + Math.cos(ry) * (td / 2 + .41);
    if (!tr) add(ch, new THREE.BoxGeometry(tw * .45, th * .7, .02), M.dark, fx, ty + th * .35, fz, ry, false);
    for (const e of [-1, 1]) { const px = tx + Math.sin(ry) * e * (td / 2 + .7), pz = tz + Math.cos(ry) * e * (td / 2 + .7); add(ch, new THREE.BoxGeometry(.04, .3, .04), M.wood, px, heightAt(px, pz) + .12, pz, 0, false); }
    ch.boxes.push(addBoxDyn(tx - 1.2, tx + 1.2, tz - 1.2, tz + 1.2, ty + th * .8, ty - 1));
    const sx = tx + Math.sin(ry) * (td / 2 + 1.1), sz = tz + Math.cos(ry) * (td / 2 + 1.1); spot(ch, 'suitcase', sx, sz, null, 1.4);
    if (rr() < .6) { const bx = sx + Math.cos(ry) * .8, bz = sz - Math.sin(ry) * .8; add(ch, new THREE.BoxGeometry(.4, .55, .25).translate(0, .27, 0), M.bag, bx, heightAt(bx, bz), bz, ry + R(-.5, .5)); }
  }
  // mesa plegable con linterna y latas, dos sillas, hielera
  { const tx = x + 4, tz = z - 3.5, ty = heightAt(tx, tz); add(ch, new THREE.BoxGeometry(1.4, .05, .7), M.metal, tx, ty + .72, tz, .3); for (const [a, b] of [[-.6, -.3], [.6, -.3], [-.6, .3], [.6, .3]]) add(ch, new THREE.BoxGeometry(.04, .72, .04), M.metal, tx + a, ty + .36, tz + b, 0, false);
    add(ch, new THREE.CylinderGeometry(.08, .1, .25, 8), M.yellow, tx - .3, ty + .87, tz, 0, false); add(ch, new THREE.CylinderGeometry(.05, .05, .1, 8), M.metal, tx + .2, ty + .8, tz + .1, 0, false); ch.boxes.push(addBoxDyn(tx - .7, tx + .7, tz - .45, tz + .45, ty + .75, ty - 1)); spot(ch, 'counter', tx, tz + .9, ty, 1.2); }
  for (const [cx, cz, a] of [[x - 3, z + 2.6, .6], [x + 2.6, z + 3, -.5]]) { const cy = heightAt(cx, cz); add(ch, new THREE.BoxGeometry(.5, .05, .45), C.tentB, cx, cy + .42, cz, a, false); add(ch, new THREE.BoxGeometry(.5, .5, .05), C.tentB, cx - Math.sin(a) * .22, cy + .65, cz - Math.cos(a) * .22, a, false); for (const e of [-1, 1]) add(ch, new THREE.BoxGeometry(.03, .42, .5), M.metal, cx + Math.cos(a) * e * .24, cy + .21, cz - Math.sin(a) * e * .24, a, false); }
  { const kx = x - 4.2, kz = z - 2.8, ky = heightAt(kx, kz); add(ch, new THREE.BoxGeometry(.8, .45, .45).translate(0, .22, 0), M.redbox, kx, ky, kz, .4); add(ch, new THREE.BoxGeometry(.84, .08, .49), M.white, kx, ky + .48, kz, .4, false); spot(ch, 'fridge', kx, kz, ky, 1.2); }
  // tendedero entre dos postes
  { const ax = x - 9, az = z - 8, bx = x - 4, bz = z - 10; for (const [qx, qz] of [[ax, az], [bx, bz]]) add(ch, new THREE.BoxGeometry(.08, 1.9, .08), M.wood, qx, heightAt(qx, qz) + .95, qz, 0, false);
    const ly = (heightAt(ax, az) + heightAt(bx, bz)) / 2 + 1.8, a = Math.atan2(bx - ax, bz - az), L = Math.hypot(bx - ax, bz - az); add(ch, new THREE.BoxGeometry(.02, .02, L), M.dark, (ax + bx) / 2, ly, (az + bz) / 2, a, false);
    for (let i = 0; i < 3; i++) { const t = .25 + i * .25; add(ch, new THREE.BoxGeometry(.6, .7, .02), [C.cloth, M.white, C.tentO][i], ax + (bx - ax) * t, ly - .36, az + (bz - az) * t, a + Math.PI / 2, false); } }
  car(ch, x + 12, z + 10, 1.2, false); loot(pi, [['can', x + 1.5, z + 1.5], ['water', x - 2, z + 3.2], ['med', x + 3.2, z - 2]]);
  hooks.corpse?.(x - 5, z + 6);
}
// la embotelladora Chispa Verde: nave grande, silos, chimenea, letrero, camiones de reparto
let plantSign = null;
function buildPlant(ch, pi, h0) {
  const { x, z } = pi, y = h0, W = 46, D = 26, H = 11;
  if (!plantSign) {
    const c = document.createElement('canvas'); c.width = 512; c.height = 128; const g = c.getContext('2d');
    g.fillStyle = '#e9efe4'; g.fillRect(0, 0, 512, 128); g.fillStyle = '#1f8a3a'; g.fillRect(0, 96, 512, 32);
    g.font = 'bold 64px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#1b6e2f'; g.fillText('CHISPA VERDE', 256, 50);
    g.font = 'bold 20px sans-serif'; g.fillStyle = '#fff'; g.fillText('EMBOTELLADORA · ENERGÍA SIN DESCANSO', 256, 112);
    const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4;
    plantSign = { sign: new THREE.MeshLambertMaterial({ map: tx }), green: new THREE.MeshLambertMaterial({ color: 0x2f7d3e }), wall: new THREE.MeshLambertMaterial({ color: 0xc9c6bc }), roof: new THREE.MeshLambertMaterial({ color: 0x8c9196 }), silo: new THREE.MeshStandardMaterial({ color: 0xbfc4c6, roughness: .45, metalness: .6 }) };
  }
  const P = plantSign;
  add(ch, new THREE.BoxGeometry(W, H, D), P.wall, x, y + H / 2, z); // nave
  add(ch, new THREE.BoxGeometry(W + .6, .5, D + .6), P.roof, x, y + H + .25, z, 0, false);
  add(ch, new THREE.BoxGeometry(W + .1, 1.2, D + .1), P.green, x, y + H - 1.6, z, 0, false); // franja verde
  for (const s of [-1, 1]) for (let i = -2; i <= 2; i++) add(ch, new THREE.BoxGeometry(5, 2.2, .1), M.dark, x + i * 8.5, y + 6.5, z + s * (D / 2 + .03), 0, false); // ventanas altas
  add(ch, new THREE.BoxGeometry(18, 4.5, .2), P.sign, x - 6, y + H + 2.8, z + D / 2 - 1, 0, false); // letrero en el techo
  for (const e of [-15, 3]) add(ch, new THREE.BoxGeometry(.25, 3, .25), M.metal, x + e, y + H + 1.2, z + D / 2 - 1.2, 0, false);
  add(ch, new THREE.BoxGeometry(14, 3.5, .2), P.sign, x - W / 2 + 1.5, y + H + 2.3, z, -Math.PI / 2, false); // otro letrero, hacia la ciudad
  for (const lx of [-12, 0, 12]) add(ch, new THREE.BoxGeometry(6, 5, .15), M.metal, x + lx, y + 2.5, z + D / 2 + .05, 0, false); // cortinas de los andenes
  add(ch, new THREE.BoxGeometry(W - 6, 1.1, 3), M.conc, x, y + .55, z + D / 2 + 1.5, 0, false); // andén
  ch.boxes.push(addBoxDyn(x - W / 2, x + W / 2, z - D / 2, z + D / 2, y + H + .5, y - 2));
  for (let i = 0; i < 3; i++) { const sx = x + W / 2 + 5, sz = z - 8 + i * 8; add(ch, new THREE.CylinderGeometry(3, 3, 14, 16), P.silo, sx, y + 7, sz); add(ch, new THREE.ConeGeometry(3.1, 2, 16), P.silo, sx, y + 15, sz, 0, false); ch.boxes.push(addBoxDyn(sx - 2.8, sx + 2.8, sz - 2.8, sz + 2.8, y + 14, y - 2)); }
  add(ch, new THREE.BoxGeometry(1.2, .6, 20), M.metal, x + W / 2 + 2, y + 12, z, 0, false); // tubería hacia los silos
  add(ch, new THREE.CylinderGeometry(1, 1.4, 24, 12), M.conc, x - W / 2 + 4, y + 12, z - D / 2 + 4); add(ch, new THREE.CylinderGeometry(1.05, 1.05, 1.5, 12), P.green, x - W / 2 + 4, y + 21, z - D / 2 + 4, 0, false); // chimenea
  // camiones de reparto y montones de cajas con latas verdes
  car(ch, x - 14, z + D / 2 + 12, Math.PI / 2, false); car(ch, x + 6, z + D / 2 + 14, Math.PI / 2 + .3, true); car(ch, x + 20, z + D / 2 + 9, 1.2, false);
  for (let i = 0; i < 7; i++) { const bx = x - 20 + i * 2.2 + R(-.3, .3), bz = z + D / 2 + 4 + R(0, 3), by = heightAt(bx, bz); add(ch, new THREE.BoxGeometry(1.1, .9, 1.1).translate(0, .45, 0), i % 2 ? P.green : M.crate, bx, by, bz, R(0, 1)); if (i % 3 === 0) add(ch, new THREE.BoxGeometry(1, .8, 1).translate(0, .4, 0), P.green, bx, by + .9, bz, R(0, 1), false); }
  spot(ch, 'crate', x - 18, z + D / 2 + 5); spot(ch, 'toolbox', x + 14, z + D / 2 + 4);
  loot(pi, [['can', x - 10, z + D / 2 + 6], ['water', x + 2, z + D / 2 + 7], ['med', x + 16, z + D / 2 + 6]]);
  hooks.corpse?.(x - 4, z + D / 2 + 9); hooks.corpse?.(x + 11, z + D / 2 + 11);
}
// torre de vigilancia: patas con contravientos, escalera, plataforma con barandal y techo; se sube con "usar"
export const TOWERS = [];
function buildTower(ch, pi, h0) {
  const { x, z } = pi, top = h0 + 12, C = cottageMats();
  const T0 = TOWERS.find(t => t.x === x && t.z === z); if (T0) { T0.y = top; T0.gy = heightAt(x, z + 3.4); }
  for (const [a, b] of [[-2, -2], [2, -2], [-2, 2], [2, 2]]) { const gy = heightAt(x + a * 1.2, z + b * 1.2); const L = top - gy; const leg = add(ch, new THREE.BoxGeometry(.32, L + .4, .32), M.wood, x + a * 1.1, gy + L / 2, z + b * 1.1); leg.rotation.set(-Math.sign(b) * .035, 0, Math.sign(a) * .035); ch.boxes.push(addBoxDyn(x + a * 1.1 - .2, x + a * 1.1 + .2, z + b * 1.1 - .2, z + b * 1.1 + .2, top - .5, gy - 1)); }
  for (const lv of [3, 6.5, 10]) for (const [ax, az, rr2] of [[0, -2.15, 0], [0, 2.15, 0], [-2.15, 0, Math.PI / 2], [2.15, 0, Math.PI / 2]]) { add(ch, new THREE.BoxGeometry(4.4, .16, .12), M.wood, x + ax, h0 + lv, z + az, rr2, false); for (const e of [-1, 1]) { const m = add(ch, new THREE.BoxGeometry(5.3, .12, .1), M.wood, x + ax, h0 + lv + 1.6, z + az, rr2, false); m.rotateZ(e * .62); } }
  // escalera de mano por el frente (+z)
  for (const e of [-.3, .3]) add(ch, new THREE.BoxGeometry(.07, 12.4, .07), M.wood, x + e, h0 + 6, z + 2.75, 0, false);
  for (let k = 1; k < 30; k++) add(ch, new THREE.BoxGeometry(.6, .05, .05), M.wood, x, h0 + k * .4, z + 2.75, 0, false);
  // plataforma con barandal, techo de lámina
  add(ch, new THREE.BoxGeometry(5, .3, 5), M.wood, x, top - .15, z); ch.boxes.push(addBoxDyn(x - 2.5, x + 2.5, z - 2.5, z + 2.5, top, top - .4));
  for (const [ax, az, rr2] of [[0, -2.45, 0], [0, 2.45, 0], [-2.45, 0, Math.PI / 2], [2.45, 0, Math.PI / 2]]) { add(ch, new THREE.BoxGeometry(5, 1.05, .08), M.wood, x + ax, top + .55, z + az, rr2); const W = rr2 ? .2 : 5, D = rr2 ? 5 : .2; ch.boxes.push(addBoxDyn(x + ax - W / 2, x + ax + W / 2, z + az - D / 2, z + az + D / 2, top + 1.1, top + .05)); }
  for (const [a, b] of [[-2.4, -2.4], [2.4, -2.4], [-2.4, 2.4], [2.4, 2.4]]) add(ch, new THREE.BoxGeometry(.16, 2.6, .16), M.wood, x + a, top + 1.3, z + b);
  add(ch, new THREE.ConeGeometry(4.1, 1.6, 4, 1).rotateY(Math.PI / 4), C.tin, x, top + 3.4, z);
  add(ch, new THREE.BoxGeometry(1.4, .06, .7), M.wood, x - 1.4, top + .8, z - 1.6); add(ch, new THREE.BoxGeometry(1.2, .8, .5), M.wood, x - 1.4, top + .4, z - 1.6, 0, false);
  add(ch, new THREE.BoxGeometry(.5, .3, .3), M.olive, x - 1.6, top + .98, z - 1.6, .3, false); spot(ch, 'radio', x - 1.4, z - 1, top, 1.3);
  add(ch, new THREE.BoxGeometry(1.1, .6, .7).translate(0, .3, 0), M.olive, x + 1.5, top, z - 1.6); spot(ch, 'crate', x + 1.5, z - .9, top, 1.3);
  loot(pi, [['ammo', x + 1.4, z + 1, top], ['water', x - 1.2, z + .8, top]]);
}
// subir o bajar de la torre (botón usar)
export function towerUsable(p, tp) {
  for (const t of TOWERS) { if (t.y === null) continue;
    if (Math.abs(p.y - t.gy) < 1 && Math.hypot(p.x - t.x, p.z - (t.z + 3.3)) < 1.4) return { label: 'Subir a la torre', work: { kind: 'climb', dur: 3, done: () => tp(t.x, t.y, t.z + .6, 'Estás arriba de la torre: desde aquí ves todo el valle.') } };
    if (Math.abs(p.y - t.y) < .6 && Math.hypot(p.x - t.x, p.z - t.z) < 3) return { label: 'Bajar de la torre', work: { kind: 'climb', dur: 2.4, done: () => tp(t.x, heightAt(t.x, t.z + 3.6), t.z + 3.6, 'Bajaste de la torre') } };
  }
  return null;
}
function buildRanch(ch, pi) {
  const rs = Math.round(pi.ry / (Math.PI / 2)) * Math.PI / 2, { x, z } = pi;
  const P = (lx, lz) => rot(x, z, rs, lx, lz), H = (lx, lz) => { const [a, b] = P(lx, lz); return heightAt(a, b); };
  // casa: el frente mira al camino; porche, ventanas y cuartos con muebles
  const [hx, hz] = P(0, 8);
  { const hs = cottage(ch, { x: hx, z: hz, ry: rs, w: 13, d: 9, h: 3.2, rh: 2.4, wall: M.white, roof: M.roof, porch: true, chimney: true, win: [['f', -4], ['f', 4], ['l', 0], ['r', 2], ['b', -3], ['b', 3]],
      furn: [['kitchen', 4.5, -3.8, [2.6, .9, .6], M.wood], ['fridge', 1.8, -4, [.75, 1.8, .7], M.metal], ['wardrobe', -6, -2.5, [.6, 2, 1.4], M.wood], ['night', -3.4, -4, [.45, .5, .4], M.wood], [null, -4.6, -3, [1.6, .5, 2.1], M.sheet],
        ['shelf', 2.5, 1.2, [1.6, .76, .9], M.wood], ['tv', -6, 2, [.5, .55, 1.1], M.dark], [null, -3.5, 2.6, [2.2, .45, .8], M.seat]] });
    const { P: HP, y: hy, rs: hrs } = hs; const [mx, mz] = HP(.2, -4.35); spot(ch, 'medcab', mx, mz, hy, 1.2); add(ch, new THREE.BoxGeometry(.45, .55, .12), M.white, mx, hy + 1.5, mz, hrs); }
  hooks.spawn?.(hx, hz, false);
  // corral con vacas
  const [cx, cz] = P(-30, -12); fence(ch, cx, cz, 36, 28, rs);
  herd(ch, 'cow', 3 + Math.floor(rr() * 4), cx, cz, 11, { corral: true });
  { const [ax, az] = P(-30, -2); add(ch, new THREE.BoxGeometry(3, .5, .8), M.wood, ax, H(-30, -2) + .25, az, rs); } // bebedero
  for (let i = 0; i < 4; i++) { const [bx, bz] = P(-44 + i * 2.2, -30); const m = add(ch, new THREE.CylinderGeometry(.7, .7, 1.2, 12), M.hay, bx, H(-44 + i * 2.2, -30) + .7, bz); m.rotation.z = Math.PI / 2; }
  // gallinero y gallinas sueltas
  { const [gx, gz] = P(22, -6); solid(ch, 4, 2.2, 3, M.wood, gx, gz, rs); add(ch, gable(4, 3, 1), M.roof, gx, H(22, -6) + 2.2, gz, rs); const [ex, ez] = P(22, -10); herd(ch, 'chicken', 6 + Math.floor(rr() * 5), ex, ez, 9); }
  // chiquero
  { const [px, pz] = P(22, -24); fence(ch, px, pz, 10, 8, rs); herd(ch, 'pig', 2 + Math.floor(rr() * 2), px, pz, 3.2, { corral: true }); }
  // pozo y tinaco
  { const [wx, wz] = P(9, -2), wy = H(9, -2); add(ch, new THREE.CylinderGeometry(.9, .9, .9, 14, 1, true), M.conc, wx, wy + .45, wz); ch.boxes.push(addBoxDyn(wx - .9, wx + .9, wz - .9, wz + .9, wy + .9, wy - 1)); wells.push({ x: wx, z: wz, y: wy }); ch.wells = (ch.wells || []).concat(wells.at(-1)); }
  { const [tx, tz] = P(-9, 2), ty = H(-9, 2); if (!CA.tinaco(ch, tx, ty, tz)) { for (const [a, b] of [[-.8, -.8], [.8, -.8], [-.8, .8], [.8, .8]]) add(ch, new THREE.BoxGeometry(.15, 4, .15), M.metal, tx + a, ty + 2, tz + b); add(ch, new THREE.CylinderGeometry(1.1, 1.1, 1.6, 14), M.dark, tx, ty + 4.8, tz); } }
  // camioneta, caja de herramientas, tambo
  { const [vx, vz] = P(12, 21); hooks.vehicle?.(`ranch:${pi.x | 0},${pi.z | 0}`, 'pickup', vx, vz, rs + Math.PI / 2 + R(-.3, .3), { fuel: .2 + rr() * .45 }); }
  { const [tx, tz] = P(14, 6), ty = H(14, 6); add(ch, TG.toolbox.clone(), M.redbox, tx, ty, tz, rs + .4); spot(ch, 'toolbox', tx, tz, ty, 1.3); }
  { const [bx, bz] = P(15.5, 4), by = H(15.5, 4); add(ch, new THREE.CylinderGeometry(.3, .3, .9, 12).translate(0, .45, 0), M.olive, bx, by, bz); spot(ch, 'barrel', bx, bz, by, 1.3); }
  // entrada: portón de madera
  for (const s2 of [-1, 1]) { const [gx, gz] = P(s2 * 4, 40); add(ch, new THREE.BoxGeometry(.3, 3.4, .3), M.wood, gx, H(s2 * 4, 40) + 1.7, gz); }
  { const [gx, gz] = P(0, 40); add(ch, new THREE.BoxGeometry(8.4, .35, .3), M.wood, gx, H(0, 40) + 3.3, gz, rs); }
}
function jet(ch, x, z, ry, crashed, y) {
  const mat = crashed ? M.burnt : M.plane; const g = new THREE.Group();
  const f = new THREE.Mesh(new THREE.CapsuleGeometry(2, 30, 6, 12).rotateX(Math.PI / 2), mat); f.position.y = 3; g.add(f);
  const w = new THREE.Mesh(new THREE.BoxGeometry(crashed ? 18 : 34, .4, 6), mat); w.position.set(crashed ? -6 : 0, 2.2, 1); g.add(w);
  const t = new THREE.Mesh(new THREE.BoxGeometry(.4, 6, 4), crashed ? M.burnt : M.blue); t.position.set(0, 6.5, -14); g.add(t);
  const st = new THREE.Mesh(new THREE.BoxGeometry(12, .3, 3), mat); st.position.set(0, 4, -14); g.add(st);
  for (const k of [-8, 8]) { if (crashed && k > 0) continue; const e = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 4, 12).rotateX(Math.PI / 2), M.dark); e.position.set(k, 1.2, 2); g.add(e); }
  g.position.set(x, y, z); g.rotation.set(0, ry, crashed ? .15 : 0); g.traverse(o => { if (o.isMesh) { o.castShadow = true; ch.geos.push(o.geometry); } }); ch.grp.add(g);
  const c = Math.abs(Math.sin(ry)) > .7; ch.boxes.push(addBoxDyn(x - (c ? 16 : 2.2), x + (c ? 16 : 2.2), z - (c ? 2.2 : 16), z + (c ? 2.2 : 16), y + 5, y - 1));
  if (crashed) { hooks.fire?.(x + 3, z + 2, y + 1.5, 1.6); hooks.fire?.(x - 6, z - 4, y + .5, 1); }
}
function tractor(ch, x, z, ry) {
  const y = heightAt(x, z); const g = new THREE.Group(); const b = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.1, 2.8), M.green); b.position.y = 1.3; const cab = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.4, 1.3), M.glass); cab.position.set(0, 2.5, -.6); g.add(b, cab);
  for (const [wx, wz, r] of [[-.9, -.8, .85], [.9, -.8, .85], [-.8, 1.1, .5], [.8, 1.1, .5]]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(r, r, .45, 14).rotateZ(Math.PI / 2), M.dark); w.position.set(wx, r, wz); g.add(w); }
  g.position.set(x, y, z); g.rotation.y = ry; g.traverse(o => { if (o.isMesh) { o.castShadow = true; ch.geos.push(o.geometry); } }); ch.grp.add(g); ch.boxes.push(addBoxDyn(x - 1.6, x + 1.6, z - 1.6, z + 1.6, y + 3, y - 1));
  spot(ch, 'tractor', x, z, y, 2.4);
}
function fence(ch, x, z, w, d, ry) {
  const posts = [], rails = [];
  for (const [ax, az, bx, bz] of [[-w / 2, -d / 2, w / 2, -d / 2], [w / 2, -d / 2, w / 2, d / 2], [w / 2, d / 2, -w / 2, d / 2], [-w / 2, d / 2, -w / 2, -d / 2]]) {
    const L = Math.hypot(bx - ax, bz - az), n = Math.ceil(L / 2.6);
    for (let i = 0; i <= n; i++) { const t = i / n; const [px, pz] = rot(x, z, ry, ax + (bx - ax) * t, az + (bz - az) * t); posts.push(mtx(px, heightAt(px, pz), pz, 0, 1)); }
    for (let i = 0; i < n; i++) { const t = (i + .5) / n; const [px, pz] = rot(x, z, ry, ax + (bx - ax) * t, az + (bz - az) * t); const a = Math.atan2(bx - ax, bz - az) + ry + Math.PI / 2; for (const hy of [.6, 1.05]) rails.push(mtx(px, heightAt(px, pz) + hy, pz, a, L / n, 1, 1)); }
  }
  inst(TG.post, M.fence, posts, true, ch.grp); inst(TG.rail, M.fence, rails, true, ch.grp);
}
export const wells = [];

// ---------------------------------------------------------------- animales
function prepModel(name, gl, height) {
  const o = gl.scene; const box = new THREE.Box3().setFromObject(o); const sz = box.getSize(new THREE.Vector3());
  return { gl, scale: height / sz.y };
}
function spawnAnimal(ch, name, x, z, opt = {}) {
  if (AN.AN.listo) { R(0, 6); R(0, 4); if (name === 'Horse') R(0, 1); R(0, 2); return beast(ch, name === 'Horse' ? 'horse' : 'fox', x, z, { home: opt.home || [x, z, 60], corral: opt.corral }); }
  const md = models[name]; if (!md) return null;
  const o = SU.clone(md.gl.scene); o.scale.setScalar(md.scale);
  o.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; } });
  const g = new THREE.Group(); g.add(o); g.position.set(x, heightAt(x, z), z); g.rotation.y = R(0, 6); scene.add(g);
  const mixer = new THREE.AnimationMixer(o); const acts = {}; for (const c of md.gl.animations) acts[c.name] = mixer.clipAction(c);
  const a = { name, obj: g, model: o, mixer, acts, heading: g.rotation.y, speed: 0, state: 'idle', t: R(0, 4), hp: name === 'Horse' ? 90 : 35, alive: true, home: opt.home || [x, z, 60], corral: opt.corral, dead: 0, r: name === 'Horse' ? .9 : .4, hgt: name === 'Horse' ? 1.2 : .35 };
  if (name === 'Fox') { acts.Survey?.play(); acts.Walk?.play(); acts.Run?.play(); setW(a, 1, 0, 0); } else { const c = Object.values(acts)[0]; c?.play(); c && (c.time = R(0, c.getClip().duration)); }
  mixer.update(R(0, 2)); animals.push(a); ch?.animals.push(a); return a;
}
// animal hecho con código (fauna.js) en un cuadro
function beast(ch, kind, x, z, opt) { if (inWater(x, z)) return null; const a = F.makeAnimal(kind, x, z, opt); if (opt?.city) a.city = true; animals.push(a); ch?.animals.push(a); return a; }
function herd(ch, kind, n, x, z, rad, opt = {}) { const pack = opt.pack ? { hungry: opt.hungry } : null; const j = opt.city ? 2 : rad * .5; for (let i = 0; i < n; i++) { const px = x + R(-j, j), pz = z + R(-j, j); beast(ch, kind, px, pz, { home: [x, z, rad], corral: opt.corral, pack, city: opt.city }); } }
function setW(a, s, w, r) { a.acts.Survey?.setEffectiveWeight(s); a.acts.Walk?.setEffectiveWeight(w); a.acts.Run?.setEffectiveWeight(r); }
function spawnAnimalsFor(ch, x0, z0) {
  const cx = x0 + CH / 2, cz = z0 + CH / 2; if (inCity(cx, cz, 200)) return;
  const fd = forestDensity(cx, cz);
  // venados en el bosque y los claros, conejos en los pastizales, jaurías de perros y cuervos en los sembradíos
  if (fd > .25 && rr() < .32 && !inCity(cx, cz, 260)) herd(ch, 'deer', 2 + Math.floor(rr() * 3), x0 + rr() * CH, z0 + rr() * CH, 70);
  if (fd < .75 && rr() < .45) herd(ch, 'rabbit', 1 + Math.floor(rr() * 3), x0 + rr() * CH, z0 + rr() * CH, 40);
  if (rr() < .075) herd(ch, 'dog', 3 + Math.floor(rr() * 3), x0 + rr() * CH, z0 + rr() * CH, 90, { pack: true, hungry: rr() < .55 });
  if ((isFarm(cx, cz) && rr() < .5) || rr() < .08) { const x = x0 + rr() * CH, z = z0 + rr() * CH; for (let i = 0; i < 4 + Math.floor(rr() * 4); i++) beast(ch, 'crow', x + R(-6, 6), z + R(-6, 6), { home: [x, z, 25] }); }
  if (models.Fox && fd > .5 && rr() < .55) for (let i = 0; i < 1 + Math.floor(rr() * 2); i++) { const x = x0 + rr() * CH, z = z0 + rr() * CH; if (!inWater(x, z)) spawnAnimal(ch, 'Fox', x, z, { home: [x, z, 60] }); }
  if (models.Horse && fd < .3 && !isFarm(cx, cz) && rr() < .12 && !inCity(cx, cz, 400)) for (let i = 0; i < 3; i++) { const x = cx + R(-20, 20), z = cz + R(-20, 20); if (!inWater(x, z)) spawnAnimal(ch, 'Horse', x, z, { home: [cx, cz, 70] }); }
}
// aves: parvadas que vuelan en círculos
function buildBirds() {
  const flocks = [['Stork', 300, 1700, 9, 280, 55], ['Parrot', -1900, 200, 10, 200, 38], ['Flamingo', LAKE.x, LAKE.z, 12, 220, 22], ['Stork', 1400, -900, 7, 300, 70], ['Parrot', -2400, -700, 8, 180, 45]];
  for (const [n, x, z, num, rad, alt] of flocks) { const md = models[n]; if (!md) continue; for (let i = 0; i < num; i++) {
    const o = SU.clone(md.gl.scene); o.scale.setScalar(md.scale * R(.9, 1.1)); o.traverse(m => { if (m.isMesh) { m.frustumCulled = false; } }); scene.add(o);
    const mixer = new THREE.AnimationMixer(o); const c = md.gl.animations[0]; const act = mixer.clipAction(c); act.play(); act.time = R(0, c.duration); act.timeScale = R(.8, 1.2);
    birds.push({ o, mixer, x, z, rad: rad * R(.7, 1.2), alt: alt + R(-8, 8), a: R(0, 6.28), w: R(.08, .14) * (rr() < .5 ? 1 : -1), ph: R(0, 6) }); } }
}

// ---------------------------------------------------------------- disparos a animales
export function rayAnimals(o, d, maxD) {
  let best = null, bt = maxD;
  for (const a of animals) { if (!a.alive) continue; const p = a.obj.position; const cx = p.x - o.x, cy = p.y + a.hgt - o.y, cz = p.z - o.z; const t = cx * d.x + cy * d.y + cz * d.z; if (t < 0 || t > bt) continue; const px = cx - d.x * t, py = cy - d.y * t, pz = cz - d.z * t; if (px * px + py * py + pz * pz < a.r * a.r * 1.4) { bt = t; best = a; } }
  return best ? { a: best, t: bt, p: new THREE.Vector3(o.x + d.x * bt, o.y + d.y * bt, o.z + d.z * bt) } : null;
}
export function hurtAnimal(a, dmg) {
  a.hp -= dmg; a.state = 'flee'; a.t = 6;
  if (a.proc && a.S.dog && a.hp > a.S.hp * .4) { a.state = 'chase'; if (a.pack) a.pack.hungry = true; } // un perro herido se te echa encima
  if (a.proc && a.S.fly) { a.state = 'fly'; a.air = Math.max(a.air, .5); }
  if (a.hp <= 0 && a.alive) { a.alive = false; a.dead = 0; a.air = 0; a.obj.position.y = heightAt(a.obj.position.x, a.obj.position.z); return true; }
  return false;
}
export function scare(p, r) { for (const a of animals) if (a.alive && a.obj.position.distanceTo(p) < r) { if (a.proc && a.S.dog && a.state === 'chase') continue; if (a.proc && a.S.fly) { a.state = 'fly'; a.flyA = R(0, 6); a.t = 0; continue; } a.state = 'flee'; a.t = R(5, 9); } }
export { animals, roadNear, roadLevel };
// menú de pruebas: aparece un grupo de animales ahí
export function devHerd(kind, x, z) { herd(null, kind, kind === 'crow' ? 6 : kind === 'dog' ? 4 : 3, x, z, 20, kind === 'dog' ? { pack: true, hungry: true } : {}); }

// ---------------------------------------------------------------- inicio y actualización
export function initTerrain(sc, opt) {
  scene = sc; hooks = opt.hooks || {}; quality = opt.quality ?? 1;
  MT.prewarm(sc);
  rr = mulberry(31337);
  for (const [n, h] of [['Horse', 1.75], ['Fox', .6], ['Stork', .5], ['Parrot', .32], ['Flamingo', .5]]) if (opt.models?.[n]) models[n] = prepModel(n, opt.models[n], h);
  F.initFauna({ scene, heightAt, inWater, player: () => hooks.player?.() || { pos: new THREE.Vector3(0, 0, 1e6), crouch: false, alive: false },
    blocked: (x, z, a) => a.city ? !hooks.onStreet?.(x, z) : inCity(x, z, 0), bite: (d, a) => hooks.bite?.(d, a), sound: (k, p) => hooks.sound?.(k, p) });
  makePOIs(); fieldList = POIS.filter(p => p.type === 'field');
  buildFar(); buildBirds();
}
export function setTerrainQuality(q) { quality = q; }
let lastC = null, frameN = 0;
const radius = () => quality === 0 ? 1 : 2;
export function updateTerrain(pos, dt, t, now = false) {
  const pcx = Math.floor(pos.x / CH), pcz = Math.floor(pos.z / CH); const r = radius();
  const key = pcx + ',' + pcz;
  if (key !== lastC || now) {
    lastC = key; queue.length = 0;
    for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) { const cx = pcx + i, cz = pcz + j; if (Math.abs(cx * CH + CH / 2) > WORLD + 100 || Math.abs(cz * CH + CH / 2) > WORLD + 100) continue; const k = ckey(cx, cz); if (!chunks.has(k)) queue.push([Math.max(Math.abs(i), Math.abs(j)), cx, cz, k]); }
    queue.sort((a, b) => a[0] - b[0]);
    for (const [k, ch] of chunks) if (Math.max(Math.abs(ch.cx - pcx), Math.abs(ch.cz - pcz)) > r + 1) { disposeChunk(ch); chunks.delete(k); }
  }
  // un cuadro por cuadro de animación (o todos los cercanos de golpe al inicio)
  // primero se termina de armar lo que quedó pendiente (unos milisegundos por cuadro de animación)
  let pend = null; for (const c of chunks.values()) if (c.job) { pend = c; break; }
  if (pend) { const t0 = performance.now(); while (pend.job && performance.now() - t0 < 4) if (pend.job.next().done) pend.job = null; }
  let budget = now ? 999 : pend && pend.job ? 0 : 1;
  while (queue.length && budget-- > 0) { const [ring, cx, cz, k] = queue.shift(); if (now && ring > 1) { queue.unshift([ring, cx, cz, k]); break; } chunks.set(k, buildChunk(cx, cz)); }
  if (now) for (const c of chunks.values()) while (c.job) if (c.job.next().done) c.job = null;
  // el terreno lejano no se dibuja donde ya hay cuadros cargados
  let full = 0; for (let ring = 0; ring <= r; ring++) { let ok = true; for (let i = -ring; i <= ring && ok; i++) for (let j = -ring; j <= ring; j++) { if (Math.max(Math.abs(i), Math.abs(j)) !== ring) continue; const cx = pcx + i, cz = pcz + j; if (Math.abs(cx * CH + CH / 2) > WORLD + 100 || Math.abs(cz * CH + CH / 2) > WORLD + 100) continue; if (!chunks.has(ckey(cx, cz))) { ok = false; break; } } if (!ok) break; full = ring + 1; }
  clipU.uC.value.set(pcx * CH + CH / 2, pcz * CH + CH / 2); clipU.uR.value = full ? (full - .5) * CH : 0;
  // silueta de la ciudad
  if (citySil) citySil.visible = !inCity(pos.x, pos.z, 520);
  if (frameN % 20 === 0) for (const im of farTrees) im.visible = !inCity(pos.x, pos.z, 40) && Math.hypot(im.userData.c[0] - pos.x, im.userData.c[1] - pos.z) < 1150;
  frameN++;
  // animales
  for (const a of animals) updateAnimal(a, pos, dt);
  for (const b of birds) { b.a += b.w * dt; const x = b.x + Math.cos(b.a) * b.rad, z = b.z + Math.sin(b.a) * b.rad; const d = Math.hypot(x - pos.x, z - pos.z); b.o.visible = d < 700; if (!b.o.visible) continue; const y = Math.max(heightAt(x, z), 0) + b.alt + Math.sin(t * .6 + b.ph) * 4; b.o.position.set(x, y, z); b.o.rotation.y = Math.atan2(-Math.sin(b.a) * Math.sign(b.w), Math.cos(b.a) * Math.sign(b.w)) ; if (d < 260) b.mixer.update(dt); }
  return chunks.size;
}
export function cityHidden(pos) { return !inCity(pos.x, pos.z, 520); }
const PLAYER = { crouch: false };
export function setPlayerStealth(c) { PLAYER.crouch = c; }
function updateAnimal(a, pp, dt) {
  if (a.proc) { F.updateFauna(a, dt); return; }
  const p = a.obj.position; const dx = p.x - pp.x, dz = p.z - pp.z, d = Math.hypot(dx, dz);
  if (!a.alive) { a.dead += dt; const k = Math.min(1, a.dead / .6); a.model.rotation.z = k * Math.PI / 2 * .95; a.model.position.y = k * a.hgt * .4; return; }
  if (d > 260) return;
  if (a.state !== 'flee' && d < (PLAYER.crouch ? 9 : a.name === 'Fox' ? 18 : 14)) { a.state = 'flee'; a.t = R(4, 7); }
  a.t -= dt; let want = 0, target = a.heading;
  if (a.state === 'flee') { target = Math.atan2(dx, dz) + Math.sin(a.t * 2) * .3; want = a.name === 'Horse' ? 9 : 6.5; if (a.t < 0 && d > 30) { a.state = 'idle'; a.t = R(2, 6); } }
  else { if (a.t < 0) { a.state = a.state === 'idle' ? 'walk' : 'idle'; a.t = R(3, 8); a.heading += R(-1.6, 1.6); } const hx = a.home[0] - p.x, hz = a.home[1] - p.z; if (Math.hypot(hx, hz) > a.home[2]) a.heading = Math.atan2(hx, hz); target = a.heading; want = a.state === 'walk' ? (a.name === 'Horse' ? 1.6 : 1.1) : 0; }
  if (a.corral) { const hx = a.home[0] - p.x, hz = a.home[1] - p.z; if (Math.hypot(hx, hz) > a.home[2]) { target = Math.atan2(hx, hz); want = Math.min(want, 2.2); } }
  let dh = ((target - a.obj.rotation.y + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI; a.obj.rotation.y += dh * Math.min(1, dt * 3);
  a.speed += (want - a.speed) * Math.min(1, dt * 2.5);
  const nx = p.x + Math.sin(a.obj.rotation.y) * a.speed * dt, nz = p.z + Math.cos(a.obj.rotation.y) * a.speed * dt;
  if (!inWater(nx, nz) && !inCity(nx, nz, 0)) { p.x = nx; p.z = nz; } else { a.heading += Math.PI; a.obj.rotation.y += dh > 0 ? .1 : -.1; }
  p.y = heightAt(p.x, p.z);
  if (a.name === 'Fox') { const run = a.speed > 2.5 ? 1 : 0, walk = a.speed > .25 && !run ? 1 : 0; setW(a, 1 - run - walk, walk, run); if (a.acts.Walk) a.acts.Walk.timeScale = Math.max(.5, a.speed / 1.1); if (a.acts.Run) a.acts.Run.timeScale = Math.max(.6, a.speed / 6); }
  else { const c = Object.values(a.acts)[0]; if (c) c.timeScale = a.speed < .2 ? 0.0001 : Math.max(.35, a.speed / 8); }
  if (d < 140) a.mixer.update(dt);
}

// ---------------------------------------------------------------- mapa del mundo (para el mapa completo y el minimapa)
// colores del mapa para un rectángulo del mundo (x0,z0 esquina, span de lado), filas j0..j1
function mapRows(img, N, x0, z0, span, j0, j1) {
  for (let j = j0; j < j1; j++) for (let i = 0; i < N; i++) {
    const x = x0 + (i + .5) / N * span, z = z0 + (j + .5) / N * span; const h = heightAt(x, z); groundColor(x, z, h, _c);
    const sh = (heightAt(x + 12, z - 12) - h) * .015; let r = _c.r * .9 - sh, gg = _c.g * .9 - sh, b = _c.b * .9 - sh;
    if (forestDensity(x, z) > .6) { r *= .7; gg *= .78; b *= .7; }
    if (h < WATER_Y - .05) { r = .2; gg = .36; b = .45; }
    if (inCity(x, z, 9)) { r = .3; gg = .31; b = .3; }
    const k = (j * N + i) * 4; img.data[k] = Math.max(0, Math.min(255, r * 255)); img.data[k + 1] = Math.max(0, Math.min(255, gg * 255)); img.data[k + 2] = Math.max(0, Math.min(255, b * 255)); img.data[k + 3] = 255;
  }
}
// mapa en partes: se pinta unas filas por cuadro para no trabar el juego. Las carreteras se dibujan aparte, en vector, para que se vean nítidas.
export function mapPainter(N, x0, z0, span) {
  const cv = document.createElement('canvas'); cv.width = cv.height = N; const g = cv.getContext('2d'); const img = g.createImageData(N, N); let j = 0;
  return { canvas: cv, x0, z0, span, get done() { return j >= N; },
    step(rows) { if (j >= N) return true; const j1 = Math.min(N, j + rows); mapRows(img, N, x0, z0, span, j, j1); j = j1; if (j >= N) g.putImageData(img, 0, 0); return j >= N; } };
}
export function worldMapCanvas(N = 384) { const p = mapPainter(N, -WORLD, -WORLD, 2 * WORLD); p.step(N); return p.canvas; }
// carreteras, aeropuerto, base y granjas en vector (g ya trae la transformación del mundo; u = unidades del mundo por pixel)
// ================================================================ paquete 1: pueblo, hospital, caseta, tráiler, desierto
// junta las mallas fijas de un lugar en una por material (muchas menos llamadas de dibujo en el cel)
function batch(ch, from) {
  const own = new Set(ch.geos), groups = new Map(), drop = [];
  for (const m of ch.grp.children.slice(from)) {
    if (!m.isMesh || m.isInstancedMesh || m.renderOrder || m.children.length || Array.isArray(m.material) || !own.has(m.geometry)) continue;
    m.updateMatrix(); const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
    for (const a of Object.keys(g.attributes)) if (a !== 'position' && a !== 'normal' && a !== 'uv' && !(a === 'color' && m.material.vertexColors)) g.deleteAttribute(a);
    if (!g.attributes.uv || !g.attributes.normal) { g.dispose(); continue; }
    g.clearGroups(); g.applyMatrix4(m.matrix);
    const k = m.material.uuid + (m.castShadow ? 1 : 0); if (!groups.has(k)) groups.set(k, { mat: m.material, cast: m.castShadow, list: [] });
    groups.get(k).list.push(g); drop.push(m);
  }
  const gone = new Set(); for (const m of drop) { ch.grp.remove(m); gone.add(m.geometry); m.geometry.dispose(); }
  ch.geos = ch.geos.filter(g => !gone.has(g));
  for (const { mat, cast, list } of groups.values()) {
    const g = list.length === 1 ? list[0] : mergeGeometries(list); if (list.length > 1) list.forEach(q => q.dispose()); if (!g) continue;
    const mm = new THREE.Mesh(g, mat); mm.castShadow = cast; mm.receiveShadow = true; mm.matrixAutoUpdate = false; mm.updateMatrix(); ch.grp.add(mm); ch.geos.push(g);
  }
}
// caja de choque para un rectángulo girado (en tramos cortos, como la baranda del puente)
function obox(ch, x, z, ry, L, W, top, bot) {
  const dx = Math.sin(ry), dz = Math.cos(ry), n = Math.max(1, Math.round(L / 1.5)), st = L / n;
  for (let i = 0; i < n; i++) { const t = -L / 2 + (i + .5) * st, px = x + dx * t, pz = z + dz * t; const hx = Math.abs(dx) * st / 2 + Math.abs(dz) * W / 2, hz = Math.abs(dz) * st / 2 + Math.abs(dx) * W / 2; ch.boxes.push(addBoxDyn(px - hx, px + hx, pz - hz, pz + hz, top, bot)); }
}
const TM = {};
function townMats() {
  if (TM.done) return TM; TM.done = true;
  const stucco = col => new THREE.MeshLambertMaterial({ map: canvasTex(128, 128, (g, w, h) => { g.fillStyle = col; g.fillRect(0, 0, w, h); ns(g, w, h, 2600, ['#000', '#fff', '#6a5a48'], .1, 3); const gr = g.createLinearGradient(0, h * .72, 0, h); gr.addColorStop(0, 'rgba(70,52,36,0)'); gr.addColorStop(1, 'rgba(70,52,36,.55)'); g.fillStyle = gr; g.fillRect(0, h * .72, w, h * .28); for (let i = 0; i < 6; i++) { g.fillStyle = 'rgba(40,30,20,.18)'; g.fillRect(R(0, w), R(0, h * .5), R(1, 3), R(10, 40)); } }) });
  TM.walls = ['#c97a7c', '#6f93b5', '#d9b45a', '#86a873', '#d08a4e', '#ddd5c4', '#b5654a', '#9a7fb0', '#e0c9a0'].map(stucco);
  TM.white = stucco('#e4ddd0'); TM.cream = stucco('#e8d9b0'); TM.hosp = stucco('#d8dcd8'); TM.stone = stucco('#a89c88');
  TM.tile = new THREE.MeshLambertMaterial({ map: canvasTex(64, 64, (g, w, h) => { g.fillStyle = '#9c5a3c'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(40,20,10,.35)'; for (let y = 0; y < h; y += 8) g.fillRect(0, y, w, 2); ns(g, w, h, 300, ['#000', '#c07850'], .2, 2); }) });
  TM.pave = new THREE.MeshLambertMaterial({ map: canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#a49c8c'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(60,54,46,.45)'; g.lineWidth = 1.5; for (let i = 0; i <= w; i += 16) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, h); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(w, i); g.stroke(); } ns(g, w, h, 1600, ['#000', '#c8c0b0', '#6a6050'], .18, 3); }) });
  TM.pave.map.wrapS = TM.pave.map.wrapT = THREE.RepeatWrapping;
  TM.stripe = new THREE.MeshLambertMaterial({ map: canvasTex(64, 8, (g, w, h) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#f0f0ea' : '#c0201a'; g.fillRect(i * 8, 0, 8, h); } }) });
  TM.green = new THREE.MeshLambertMaterial({ color: 0x1f7a3a }); TM.redx = new THREE.MeshLambertMaterial({ color: 0xc0201a, emissive: 0x300000 });
  TM.mattress = new THREE.MeshLambertMaterial({ color: 0xe8ecef }); TM.tent = new THREE.MeshLambertMaterial({ color: 0xdedbd0, side: THREE.DoubleSide });
  TM.cactus = new THREE.MeshLambertMaterial({ color: 0xffffff }); TM.agave = new THREE.MeshLambertMaterial({ color: 0x7c9a88 });
  TM.trailer = new THREE.MeshLambertMaterial({ map: canvasTex(256, 64, (g, w, h) => { g.fillStyle = '#d8d8d2'; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 10) { g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(x, 0, 2, h); } g.fillStyle = '#2a5a9a'; g.fillRect(0, h * .62, w, 6); ns(g, w, h, 1800, ['#6a4030', '#000', '#8a8070'], .25, 3); }) });
  return TM;
}
// letrero con texto (la textura es propia de cada letrero)
const SIGNS = new Map(); // se guardan: al volver a cargar el cuadro no se crean texturas nuevas
const signMat = (text, bg = '#e8e2d0', fg = '#2a2420', w = 256, h = 64, font = 'bold 30px sans-serif') => SIGNS.get(text) || SIGNS.set(text, new THREE.MeshLambertMaterial({ map: canvasTex(w, h, (g, W2, H2) => { g.fillStyle = bg; g.fillRect(0, 0, W2, H2); g.fillStyle = fg; g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, W2 / 2, H2 / 2 + 1); ns(g, W2, H2, 500, ['#000', '#6a4030'], .2, 2); }) })).get(text);
// cactus, nopales y magueyes (geometrías compartidas para el desierto)
{
  const arm = (x, y0, len, up, r) => [new THREE.CylinderGeometry(r, r, Math.abs(x), 7).rotateZ(Math.PI / 2).translate(x / 2, y0, 0), new THREE.CylinderGeometry(r, r, up, 7).translate(x, y0 + up / 2, 0), new THREE.SphereGeometry(r, 7, 3, 0, 6.29, 0, 1.6).translate(x, y0 + up, 0)];
  TG.saguaro = mergeGeometries([new THREE.CylinderGeometry(.36, .42, 5.2, 8).translate(0, 2.6, 0), new THREE.SphereGeometry(.36, 8, 3, 0, 6.29, 0, 1.6).translate(0, 5.2, 0), ...arm(.9, 2.2, .9, 1.6, .24), ...arm(-.8, 2.9, .8, 1.3, .22)].map(g => g.index ? g.toNonIndexed() : g));
  const pads = []; for (const [x, y, z, s, a] of [[0, .5, 0, 1, 0], [.4, 1.2, .1, .8, .5], [-.4, 1.1, 0, .75, -.6], [.1, 1.8, 0, .6, .2], [.7, 1.8, .1, .55, .9], [-.6, 1.7, .1, .5, -.9]]) pads.push(new THREE.SphereGeometry(.42, 7, 4).scale(s, s * 1.25, s * .28).rotateZ(a).translate(x, y, z));
  TG.nopal = mergeGeometries(pads.map(g => g.toNonIndexed()));
  const lv = []; for (let i = 0; i < 14; i++) { const a = i / 14 * 6.28 + (i % 2) * .2, t = i % 2 ? .75 : .45; lv.push(new THREE.ConeGeometry(.12, 1.5, 4).translate(0, .75, 0).rotateZ(t).rotateY(a)); }
  TG.agave = mergeGeometries(lv.map(g => g.toNonIndexed()));
}
function cacti(ch, x0, z0) {
  const k0 = Math.max(desK(x0, z0), desK(x0 + CH, z0 + CH), desK(x0 + CH, z0), desK(x0, z0 + CH)); if (k0 <= 0) return;
  const T2 = townMats(), sg = [], np = [], ag = [], sc = [], nc = [], n = [16, 26, 38][quality];
  for (let i = 0; i < n; i++) {
    const x = x0 + rr() * CH, z = z0 + rr() * CH, dk = desK(x, z); if (rr() > dk) continue;
    const r2 = roadNear(x, z); if (r2.s && r2.d < r2.s.r.w / 2 + 4) continue; if (onPad(x, z) || inTown(x, z, 8) || inHosp(x, z, 8)) continue;
    const h = heightAt(x, z); if (h < -.2) continue; const t = rr();
    if (t < .3) { const s = R(.7, 1.3); sg.push(mtx(x, h - .1, z, R(0, 6), s, s * R(.85, 1.25), s)); sc.push(new THREE.Color().setHSL(R(.24, .3), R(.28, .42), R(.3, .4))); ch.boxes.push(addBoxDyn(x - .4 * s, x + .4 * s, z - .4 * s, z + .4 * s, h + 5 * s, h - 1)); }
    else if (t < .62) { const s = R(.7, 1.4); np.push(mtx(x, h - .1, z, R(0, 6), s)); nc.push(new THREE.Color().setHSL(R(.22, .28), R(.3, .45), R(.3, .4))); }
    else { const s = R(.6, 1.3); ag.push(mtx(x, h - .05, z, R(0, 6), s, s * R(.8, 1.1), s)); }
  }
  inst(TG.saguaro, T2.cactus, sg, true, ch.grp, sc); inst(TG.nopal, T2.cactus, np, false, ch.grp, nc); inst(TG.agave, T2.agave, ag, false, ch.grp);
}
// muebles en coordenadas locales: [tipo de búsqueda | null, x, z, [ancho, alto, fondo], material, giro]
const SHELFK = new Set(['shelf', 'shopShelf', 'pharmacy', 'shopFridge']);
function furnish(ch, P, rs, y, list) {
  const swap = Math.abs(Math.sin(rs)) > .5; let pb = null, prng = null;
  for (const [k, lx, lz, [fw, fh, fd], m, rr2 = 0] of list) {
    const [wx, wz] = P(lx, lz);
    if (SHELFK.has(k) && fh > 1.2) { // anaquel abierto con mercancía (no un bloque macizo)
      pb ||= {}; prng ||= mulberry(Math.floor(wx * 7 + wz * 13)); const ry = rs + rr2 + (fd > fw ? Math.PI / 2 : 0), len = Math.max(fw, fd), dep = Math.min(fw, fd), Pm = prodMats();
      add(ch, new THREE.BoxGeometry(len, .12, dep), M.dark, wx, y + .06, wz, ry, false); add(ch, new THREE.BoxGeometry(len, fh, .05), m, wx, y + fh / 2, wz, ry, false);
      for (const e of [-1, 1]) { const [ex, ez] = rot(wx, wz, ry, e * len / 2, 0); add(ch, new THREE.BoxGeometry(.05, fh, dep), m, ex, y + fh / 2, ez, ry, false); }
      const nb = Math.max(2, Math.round(fh / .45)); for (let i = 0; i < nb; i++) { const hy = .12 + i * (fh - .3) / nb; if (i) add(ch, new THREE.BoxGeometry(len, .03, dep), m, wx, y + hy, wz, ry, false); if (dep >= .8) { for (const sd of [-1, 1]) fillShelf(pb, Pm, wx, wz, ry, len, y + hy + .02, dep, sd, prng); } else fillShelf(pb, Pm, wx, wz, ry, len, y + hy + .02, dep * 2, 0, prng); }
    } else if (!CA.mueble(ch, k, m, M, wx, y, wz, rs, lx, lz, fw, fh, fd, rr2, add)) add(ch, new THREE.BoxGeometry(fw, fh, fd), m, wx, y + fh / 2, wz, rs + rr2);
    if (fh > .6) { const sw = swap !== !!rr2, W = sw ? fd : fw, D = sw ? fw : fd; ch.boxes.push(addBoxDyn(wx - W / 2, wx + W / 2, wz - D / 2, wz + D / 2, y + fh, y - .1)); }
    if (k) { const [sx, sz] = P(lx * .8, lz * .8); spot(ch, k, sx, sz, y, 1.3); }
  }
  if (pb) flushProducts(ch, pb, prodMats());
}
// edificio del pueblo: muros de aplanado, techo plano con pretil, ventanas con herrería, puerta y escalón
// face: lado de la puerta ('e' u 'w'); o: { w (a lo largo de x), d (a lo largo de z), h, wall, kind, glass, door, sign }
function townBld(ch, x, z, face, o) {
  const T2 = townMats(), C = cottageMats(), w = o.w, d = o.d, h = o.h || 3.2, rs = face === 'e' ? Math.PI / 2 : -Math.PI / 2;
  // locales: +z = frente (hacia la calle), x a lo largo de la fachada
  const P = (lx, lz) => rot(x, z, rs, lx, lz), LW = d, LD = w; // ancho de la fachada = d (z), fondo = w (x)
  let y = -1e9, y0 = 1e9; for (const [a, b] of [[-w / 2, -d / 2], [w / 2, -d / 2], [-w / 2, d / 2], [w / 2, d / 2], [0, 0]]) { const hh = heightAt(x + a, z + b); y = Math.max(y, hh); y0 = Math.min(y0, hh); } y += .25;
  const ph = y - y0 + .6; add(ch, new THREE.BoxGeometry(w + .4, ph, d + .4), M.conc, x, y - ph / 2, z); ch.boxes.push(addBoxDyn(x - w / 2 - .2, x + w / 2 + .2, z - d / 2 - .2, z + d / 2 + .2, y, y - Math.min(ph, 2.4)));
  const dc = o.door ?? 0, dw = o.dw || 1.4;
  const r = hollow(ch, x, z, w, d, h, y, o.wall, [{ s: face, c: dc, w: dw }], { kind: o.kind || 'house', roof: M.conc, lampStep: o.lamp || 4, light: o.light || 13, glass: o.glass ? [face] : null, floor: o.floor });
  // pretil y tinaco en la azotea
  for (const [a, b, L, al] of [[0, -d / 2, w + .4, 1], [0, d / 2, w + .4, 1], [-w / 2, 0, d + .4, 0], [w / 2, 0, d + .4, 0]]) add(ch, new THREE.BoxGeometry(al ? L : .22, .55, al ? .22 : L), o.wall, x + a, y + h + .6, z + b, 0, false);
  if (!o.noTank) { const [tx, tz] = P(R(-LW / 4, LW / 4), -LD / 4); add(ch, new THREE.CylinderGeometry(.6, .6, 1.2, 12), M.dark, tx, y + h + .95, tz); for (let i = 0; i < 4; i++) { const [vx, vz] = P(R(-LW / 2 + .5, LW / 2 - .5), R(-LD / 2 + .5, LD / 2 - .5)); add(ch, new THREE.BoxGeometry(.03, R(.5, 1.1), .03), M.rust, vx, y + h + .7, vz, 0, false); } } // varillas
  // ventanas con herrería en la fachada (por fuera y por dentro)
  if (!o.glass) for (const lx of o.win || [-LW / 2 + 1.6, LW / 2 - 1.6]) { if (Math.abs(lx - (-dc * (face === 'e' ? 1 : -1))) < dw / 2 + .9) continue;
    for (const k of [1, -1]) { const [wx, wz] = P(lx, LD / 2 + k * .19); add(ch, new THREE.BoxGeometry(1.3, 1.2, .05), C.pane, wx, y + 1.65, wz, rs, false);
      if (k === 1) { for (let b = -2; b <= 2; b++) { const [bx, bz] = P(lx + b * .26, LD / 2 + .24); add(ch, new THREE.BoxGeometry(.04, 1.3, .04), M.dark, bx, y + 1.65, bz, rs, false); } const [sx, sz] = P(lx, LD / 2 + .3); add(ch, new THREE.BoxGeometry(1.5, .08, .25), M.conc, sx, y + 1.02, sz, rs, false); } } }
  // puerta abierta y escalón
  { const lx = face === 'e' ? -dc : dc; const [hx, hz] = P(lx - dw / 2, LD / 2 - .2); const leaf = add(ch, new THREE.BoxGeometry(dw - .08, 2.3, .06).translate((dw - .08) / 2, 0, 0), o.doorMat || C.frame, hx, y + 1.2, hz, rs + 1.3, false); void leaf;
    stairs(ch, P, rs, lx, LD / 2 + .2, y, dw + .5, M.conc, (a, b) => { const [qx, qz] = P(a, b); return heightAt(qx, qz); }); }
  if (o.sign) { const [sx, sz] = P(0, LD / 2 + .26); add(ch, new THREE.BoxGeometry(Math.min(LW - .6, 6), .9, .06), o.sign, sx, y + h - .35, sz, rs, false); }
  return { P, y, rs, r, LW, LD };
}
function townMain(pi) { return pi.k; }
function buildTown(ch, pi) {
  const T2 = townMats(), C = cottageMats(), from = ch.grp.children.length, { x, z } = pi; const k = townMain(pi);
  if (k === 'casa') {
    const wall = pi.burnt ? M.burnt : T2.walls[pi.col % T2.walls.length];
    const b = townBld(ch, x, z, pi.face, { w: 9, d: 8, h: 3.1, wall, door: pi.door });
    const { P, y, rs, LW, LD } = b, hw = LW / 2 - .5, hd = LD / 2 - .5;
    const sets = [
      [['kitchen', hw - 1.3, -hd + .35, [2.4, .9, .6], M.wood], ['fridge', -hw + .45, -hd + .5, [.75, 1.8, .7], M.metal], [null, 0, -.5, [1.4, .76, .9], M.wood], ['tv', -hw + .3, 1.6, [.5, .55, 1.1], M.dark, Math.PI / 2], [null, hw - .5, 1.5, [.9, .45, 2], M.seat, Math.PI / 2]],
      [['wardrobe', -hw + .35, -hd + 1, [.6, 2, 1.4], M.wood, Math.PI / 2], ['night', -1.6, -hd + .3, [.45, .5, .4], M.wood], [null, -.3, -hd + 1.2, [1.6, .5, 2.1], M.sheet], ['shelf', hw - .3, -1, [1.2, 1.8, .4], M.wood, Math.PI / 2], ['kitchen', hw - 1.2, 2.4, [2.2, .9, .6], M.wood]],
      [['kitchen', -hw + 1.3, -hd + .35, [2.4, .9, .6], M.wood], ['fridge', hw - .45, -hd + .5, [.75, 1.8, .7], M.metal], ['wardrobe', hw - .35, 1.4, [.6, 2, 1.4], M.wood, Math.PI / 2], [null, -1, .8, [1.6, .5, 2], M.sheet], ['night', -2.4, 1.6, [.45, .5, .4], M.wood]],
    ];
    if (!pi.burnt) furnish(ch, P, rs, y, sets[pi.col % 3]);
    else { for (let i = 0; i < 5; i++) { const [px, pz] = P(R(-hw, hw), R(-hd, hd)); add(ch, new THREE.BoxGeometry(R(.4, 1.4), R(.1, .5), R(.3, 1)), M.burnt, px, y + .15, pz, R(0, 6)); } spot(ch, 'pile', ...P(0, 0), y, 1.6); }
    { const [l1x, l1z] = P(R(-hw, hw), R(-hd, hd)), [l2x, l2z] = P(R(-hw, hw), R(-hd, hd)); loot(pi, [[rr() < .5 ? 'can' : 'water', l1x, l1z, y], [rr() < .3 ? 'med' : rr() < .5 ? 'ammo' : 'can', l2x, l2z, y]]); }
    if (rr() < .5) bloodFloor(ch, ...P(R(-hw, hw), R(-hd, hd)), y, R(.8, 1.4));
    if (rr() < .35) hooks.spawn?.(...P(R(-1, 1), R(-1, 1)), false);
    // macetas y tambo junto a la entrada
    { const [mx, mz] = P(-LW / 2 + .6, LD / 2 + 1); const gy = heightAt(mx, mz); add(ch, new THREE.CylinderGeometry(.28, .2, .45, 8), T2.tile, mx, gy + .22, mz); add(ch, TG.bush.clone().scale(.45, .5, .45), leafMat, mx, gy + .42, mz, R(0, 6)); }
    if (rr() < .5) { const [bx, bz] = P(LW / 2 - .5, LD / 2 + 1.2); add(ch, new THREE.CylinderGeometry(.3, .3, .9, 12).translate(0, .45, 0), pick([M.olive, M.blue, M.rust]), bx, heightAt(bx, bz), bz); spot(ch, 'barrel', bx, bz, null, 1.2); }
  } else if (k === 'farmacia') {
    const b = townBld(ch, x, z, 'e', { w: 13, d: 11, h: 3.8, wall: T2.white, kind: 'shop', glass: true, dw: 2.2, light: 20, sign: signMat('FARMACIA', '#1f7a3a', '#ffffff'), noTank: true });
    const { P, y, rs, LW, LD } = b;
    furnish(ch, P, rs, y, [['pharmacy', -LW / 2 + .4, 0, [.5, 2, 6], M.white, Math.PI / 2], ['pharmacy', LW / 2 - .4, 0, [.5, 2, 6], M.white, Math.PI / 2], ['pharmacy', 0, -LD / 2 + .4, [6, 2, .5], M.white], ['counter', 0, LD / 2 - 3.6, [4, 1, .7], M.wood], ['register', 1.4, LD / 2 - 3.6, [.5, .35, .4], M.dark], ['medcab', -2.5, -LD / 2 + .3, [.6, .7, .2], M.white]]);
    { const [cx2, cz2] = P(LW / 2 - 1.2, LD / 2 + .3); add(ch, new THREE.BoxGeometry(.9, .28, .08), TM.green, cx2, y + 2.9, cz2, rs, false); add(ch, new THREE.BoxGeometry(.28, .9, .08), TM.green, cx2, y + 2.9, cz2, rs, false); }
    { const L = [['med', 0, 0], ['med', -2, 1], [rr() < .5 ? 'water' : 'med', 2, -1]].map(([kk, a, c]) => { const [qx, qz] = P(a, c); return [kk, qx, qz, y]; }); loot(pi, L); }
    for (let i = 0; i < 6; i++) { const [px, pz] = P(R(-4, 4), R(-3, 3)); add(ch, new THREE.BoxGeometry(.18, .12, .12), pick([M.white, M.redbox, M.blue]), px, y + .07, pz, R(0, 6), false); }
    bloodFloor(ch, ...P(R(-2, 2), R(0, 2)), y, 1.2); hooks.spawn?.(...P(0, -1), false);
  } else if (k === 'tienda') {
    const b = townBld(ch, x, z, 'e', { w: 13, d: 13, h: 3.8, wall: T2.walls[2], kind: 'shop', glass: true, dw: 2.2, light: 20, sign: signMat('ABARROTES', '#c0201a', '#fff4d0'), noTank: true });
    const { P, y, rs, LW, LD } = b;
    furnish(ch, P, rs, y, [['shopShelf', -2.5, -1.5, [.8, 1.7, 6], M.metal], ['shopShelf', 1, -1.5, [.8, 1.7, 6], M.metal], ['shopShelf', -LW / 2 + .4, -1, [.6, 2, 7], M.wood, Math.PI / 2], ['shopFridge', LW / 2 - .5, -2, [.8, 2, 3.4], M.glass, Math.PI / 2], ['register', 3.4, LD / 2 - 2.4, [2, 1, .7], M.wood]]);
    { const [ax, az] = P(-3.5, LD / 2 + 1.2); spot(ch, 'bin', ax, az, null, 1.2); add(ch, new THREE.CylinderGeometry(.3, .26, .8, 10).translate(0, .4, 0), M.dark, ax, heightAt(ax, az), az); }
    { const L = [['can', -1, 2], ['water', 2, 1], ['can', -4, 3]].map(([kk, a, c]) => { const [qx, qz] = P(a, c); return [kk, qx, qz, y]; }); loot(pi, L); }
    for (let i = 0; i < 10; i++) { const [px, pz] = P(R(-5, 5), R(-5, 4)); add(ch, new THREE.BoxGeometry(.22, .3, .16), pick([M.redbox, M.yellow, M.blue, M.white]), px, y + .15, pz, R(0, 6), false); }
    hooks.spawn?.(...P(-1, 0), false); hooks.spawn?.(...P(3, -3), false);
  } else if (k === 'ferre') {
    const b = townBld(ch, x, z, 'w', { w: 14, d: 12, h: 4, wall: T2.walls[4], kind: 'shop', dw: 2.6, light: 18, sign: signMat('FERRETERÍA', '#2a3a5a', '#ffd040'), noTank: true });
    const { P, y, rs, LW, LD } = b;
    furnish(ch, P, rs, y, [['hardware', -LW / 2 + .5, -1, [.7, 2.2, 8], M.metal, Math.PI / 2], ['hardware', LW / 2 - .5, -1, [.7, 2.2, 8], M.metal, Math.PI / 2], ['hardware', 0, -1.5, [.8, 1.6, 5], M.wood], ['register', 2.5, LD / 2 - 2.2, [2.4, 1, .7], M.wood], ['toolbox', -2.6, -LD / 2 + .5, [.6, .3, .3], M.redbox]]);
    crates(ch, ...P(-3, 3.2), y, 3, M.wood); hooks.spawn?.(...P(1, 1), false);
  } else if (k === 'policia') {
    const b = townBld(ch, x, z, 'w', { w: 14, d: 12, h: 3.6, wall: T2.white, kind: 'shop', dw: 1.8, light: 16, sign: signMat('COMANDANCIA', '#1d3f7a', '#ffffff') });
    const { P, y, rs, LW, LD } = b;
    furnish(ch, P, rs, y, [['desk', -2, 1.5, [1.6, .76, .8], M.wood], ['computer', -2.4, 1.5, [.5, .4, .4], M.dark], ['desk', 2.4, 1.5, [1.6, .76, .8], M.wood], ['filing', LW / 2 - .4, -1, [.5, 1.3, .6], M.metal], ['locker', -LW / 2 + .35, -2, [.5, 1.9, 2.4], M.olive, Math.PI / 2], ['radio', 0, -LD / 2 + .4, [1.4, 1, .5], M.dark]]);
    // celda con barrotes al fondo
    for (let i = 0; i < 9; i++) { const [bx, bz] = P(-1 + i * .36, -LD / 2 + 2.6); add(ch, new THREE.BoxGeometry(.05, 2.6, .05), M.metal, bx, y + 1.3, bz, rs, false); }
    { const [l1x, l1z] = P(0, 0); loot(pi, [['ammo', l1x, l1z, y], [rr() < .5 ? 'ammo' : 'med', ...P(2, -2), y]]); }
    hooks.spawn?.(...P(0, -1), false); bloodFloor(ch, ...P(1, 0), y, 1.3);
    { const r2 = roadNear(x - 18, z); if (r2.s) car(ch, r2.x + 2.8, z - 4, Math.PI, false, { t: 'police', y: roadLevel(r2.x, z) }); }
  } else if (k === 'iglesia') { buildChurch(ch, pi); }
  else if (k === 'plaza') { buildPlaza(ch, pi); }
  else if (k === 'entrada') {
    // letrero de bienvenida, postes de luz y autos abandonados en la calle principal
    const sx = x + 12; for (const e of [-1, 1]) { add(ch, new THREE.BoxGeometry(.18, 3.2, .18), M.metal, sx + e * 2.4, heightAt(sx + e * 2.4, z) + 1.6, z); ch.boxes.push(addBoxDyn(sx + e * 2.4 - .12, sx + e * 2.4 + .12, z - .12, z + .12, heightAt(sx, z) + 3.2, heightAt(sx, z) - 1)); }
    add(ch, new THREE.BoxGeometry(5.6, 1.4, .1), signMat('BIENVENIDOS A SAN ISIDRO', '#2a5a3a', '#f0ead0', 512, 96, 'bold 40px sans-serif'), sx, heightAt(sx, z) + 2.8, z, 0, false);
    for (let zz = TOWN.z0 + 10; zz < TOWN.z1; zz += 32) for (const e of [-1, 1]) { const lx = 2300 + e * 7.4, gy = heightAt(lx, zz); add(ch, new THREE.CylinderGeometry(.08, .1, 6, 6), M.metal, lx, gy + 3, zz); add(ch, new THREE.BoxGeometry(1.4, .08, .08), M.metal, lx - e * .7, gy + 5.95, zz, 0, false); add(ch, new THREE.BoxGeometry(.5, .16, .28), M.lamp, lx - e * 1.3, gy + 5.88, zz, 0, false); ch.boxes.push(addBoxDyn(lx - .12, lx + .12, zz - .12, zz + .12, gy + 6, gy - 1)); }
    // banquetas
    for (const e of [-1, 1]) { const bx = 2300 + e * 6.6, L = TOWN.z1 - TOWN.z0 - 10; add(ch, new THREE.BoxGeometry(2.6, .3, L), M.conc, bx, roadLevel(2300, (TOWN.z0 + TOWN.z1) / 2) - .05, (TOWN.z0 + TOWN.z1) / 2 + 5, 0, false); }
    for (let i = 0; i < 5; i++) { const zz = TOWN.z0 + 30 + rr() * (TOWN.z1 - TOWN.z0 - 60), lane = rr() < .5 ? -2.6 : 2.6; car(ch, 2300 + lane, zz, (lane > 0 ? 0 : Math.PI) + R(-.35, .35), rr() < .3, { y: roadLevel(2300, zz) }); if (rr() < .5) bloodFloor(ch, 2300 + lane + R(-2, 2), zz + R(-3, 3), roadLevel(2300, zz), R(.8, 1.5)); }
    for (let i = 0; i < 3; i++) hooks.corpse?.(2300 + R(-4, 4), TOWN.z0 + 40 + rr() * 300);
  }
  ch.needBatch = true; void from;
}
function buildChurch(ch, pi) {
  const T2 = townMats(), { x, z } = pi, w = 24, d = 14, h = 8;
  let y = -1e9; for (const [a, b] of [[-w / 2 - 4, -d / 2 - 3], [w / 2, -d / 2 - 3], [-w / 2 - 4, d / 2 + 3], [w / 2, d / 2 + 3]]) y = Math.max(y, heightAt(x + a, z + b)); y += .45;
  const ph = y - heightAt(x, z) + 1; add(ch, new THREE.BoxGeometry(w + 6, ph, d + 7), T2.stone, x - 2, y - ph / 2, z); ch.boxes.push(addBoxDyn(x - w / 2 - 5, x + w / 2 + 1, z - d / 2 - 3.5, z + d / 2 + 3.5, y, y - Math.min(ph, 2.4)));
  stairs(ch, (lx, lz) => rot(x, z, -Math.PI / 2, lx, lz), -Math.PI / 2, 0, w / 2 + 5, y, 6, T2.stone, (a, b) => { const [qx, qz] = rot(x, z, -Math.PI / 2, a, b); return heightAt(qx, qz); });
  hollow(ch, x, z, w, d, h, y, T2.cream, [{ s: 'w', c: 0, w: 2.8 }], { kind: 'big', roof: T2.cream, lampStep: 6, light: 22, dist: 26, noZ: true }); // la iglesia es refugio: los zombies no entran
  add(ch, gable(d, w, 3.6), T2.tile, x, y + h + .3, z, Math.PI / 2);
  // fachada alta con remate, dos campanarios y la cruz
  add(ch, new THREE.BoxGeometry(.6, 4, d), T2.cream, x - w / 2 - .1, y + h + 2, z); add(ch, new THREE.CylinderGeometry(1.1, 1.1, .5, 16, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateY(Math.PI / 2), T2.cream, x - w / 2 - .1, y + h + 4, z);
  add(ch, new THREE.BoxGeometry(.2, 2.2, .3), M.dark, x - w / 2 - .5, y + h + 5.6, z, 0, false); add(ch, new THREE.BoxGeometry(.2, .3, 1.3), M.dark, x - w / 2 - .5, y + h + 6, z, 0, false);
  add(ch, new THREE.CircleGeometry(1, 16).rotateY(-Math.PI / 2), M.glass, x - w / 2 - .42, y + h + 1.4, z, 0, false);
  for (const e of [-1, 1]) { const tz = z + e * 9, tx = x - w / 2 + 1.5; add(ch, new THREE.BoxGeometry(4, 15, 4), T2.cream, tx, y + 7.5, tz); ch.boxes.push(addBoxDyn(tx - 2, tx + 2, tz - 2, tz + 2, y + 15, y - 1));
    for (const [a, b, r2] of [[-2.02, 0, 0], [0, 2.02 * e, Math.PI / 2]]) add(ch, new THREE.BoxGeometry(.06, 2, 1.4), M.dark, tx + a, y + 12.5, tz + b, r2, false);
    add(ch, new THREE.CylinderGeometry(.6, .7, .9, 10), M.yellow, tx, y + 12.3, tz, 0, false); add(ch, new THREE.ConeGeometry(2.6, 3, 4), T2.tile, tx, y + 16.5, tz, Math.PI / 4); add(ch, new THREE.BoxGeometry(4.3, .3, 4.3), T2.stone, tx, y + 15.1, tz); }
  // bancas, altar, velas y destrozos adentro
  for (let i = 0; i < 6; i++) for (const e of [-1, 1]) { const bx = x - w / 2 + 4 + i * 2.6, bz = z + e * 3.3; add(ch, new THREE.BoxGeometry(.5, .45, 4.4), M.wood, bx, y + .45, bz, rr() < .2 ? R(-.4, .4) : 0); add(ch, new THREE.BoxGeometry(.1, .6, 4.4), M.wood, bx + .28, y + .9, bz); ch.boxes.push(addBoxDyn(bx - .3, bx + .35, bz - 2.2, bz + 2.2, y + .7, y - 1)); }
  add(ch, new THREE.BoxGeometry(2, 1, 4), T2.white, x + w / 2 - 3, y + .5, z); ch.boxes.push(addBoxDyn(x + w / 2 - 4, x + w / 2 - 2, z - 2, z + 2, y + 1, y - 1)); add(ch, new THREE.BoxGeometry(1.4, .3, 1.4), M.redbox, x + w / 2 - 3, y + 1.1, z, 0, false);
  add(ch, new THREE.BoxGeometry(.2, 3.4, .25), M.wood, x + w / 2 - .5, y + 3.6, z, 0, false); add(ch, new THREE.BoxGeometry(.2, .25, 1.8), M.wood, x + w / 2 - .5, y + 4.4, z, 0, false);
  for (let i = 0; i < 8; i++) add(ch, new THREE.CylinderGeometry(.04, .04, R(.2, .5), 6), T2.white, x + w / 2 - 3 + R(-.8, .8), y + 1.4, z + R(-1.8, 1.8), 0, false);
  spot(ch, 'boxes', x + w / 2 - 4.5, z + 4, y, 1.4); spot(ch, 'shelf', x + w / 2 - 1.5, z - 5, y, 1.4); add(ch, new THREE.BoxGeometry(1.2, 1.8, .4), M.wood, x + w / 2 - 1, y + .9, z - 5.5, Math.PI / 2);
  for (let i = 0; i < 3; i++) { bloodFloor(ch, x + R(-8, 8), z + R(-5, 5), y, R(.9, 1.6)); hooks.spawn?.(x + R(-6, 6), z + R(-4, 4), false); }
  loot(pi, [['med', x + w / 2 - 4, z - 4, y], ['water', x - 2, z + 5.5, y], ['can', x + 3, z - 5.5, y]]);
}
function buildPlaza(ch, pi) {
  const T2 = townMats(), { x, z } = pi, S = 44, y = heightAt(x, z) + .08;
  add(ch, new THREE.BoxGeometry(S, .3, S), T2.pave, x, y - .12, z, 0, false); T2.pave.map.repeat.set(1, 1);
  // kiosco: plataforma, columnas, barandal y techo
  add(ch, new THREE.CylinderGeometry(4.6, 4.8, .9, 8), T2.stone, x, y + .45, z); ch.boxes.push(addBoxDyn(x - 4.2, x + 4.2, z - 4.2, z + 4.2, y + .9, y - 1));
  stairs(ch, (lx, lz) => rot(x, z, -Math.PI / 2, lx, lz), -Math.PI / 2, 0, 4.3, y + .9, 2, T2.stone, () => y);
  for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283 + Math.PI / 8, px = x + Math.cos(a) * 4.1, pz = z + Math.sin(a) * 4.1; add(ch, new THREE.CylinderGeometry(.12, .14, 3.4, 8), T2.white, px, y + 2.6, pz); ch.boxes.push(addBoxDyn(px - .15, px + .15, pz - .15, pz + .15, y + 4.3, y));
    const b = (i + .5) / 8 * 6.283 + Math.PI / 8; if (Math.abs(Math.cos(b) + 1) > .2) add(ch, new THREE.BoxGeometry(.08, .8, 3.1), M.dark, x + Math.cos(b) * 4, y + 1.3, z + Math.sin(b) * 4, -b, false); }
  add(ch, new THREE.ConeGeometry(5.4, 2.2, 8), T2.tile, x, y + 5.4, z, Math.PI / 8); add(ch, new THREE.CylinderGeometry(5.3, 5.3, .25, 8), T2.white, x, y + 4.3, z, Math.PI / 8);
  // bancas, jardineras con árbol y faroles
  for (const [a, b, r2] of [[-15, -8, 0], [-15, 8, 0], [15, -8, 0], [15, 8, 0], [-8, -15, Math.PI / 2], [8, -15, Math.PI / 2], [-8, 15, Math.PI / 2], [8, 15, Math.PI / 2]]) { add(ch, new THREE.BoxGeometry(.6, .45, 2.2), M.wood, x + a, y + .45, z + b, r2); add(ch, new THREE.BoxGeometry(.1, .5, 2.2), M.wood, x + a + (r2 ? 0 : Math.sign(a) * .28), y + .85, z + b + (r2 ? Math.sign(b) * .28 : 0), r2); }
  for (const [a, b] of [[-17, -17], [17, -17], [-17, 17], [17, 17], [-17, 0], [17, 0]]) { add(ch, new THREE.CylinderGeometry(1.4, 1.4, .5, 10), T2.stone, x + a, y + .25, z + b); add(ch, TG.oakT.clone(), barkMat, x + a, y + .3, z + b); add(ch, TG.oakL.clone(), leafMat, x + a, y + .3, z + b, R(0, 6)); ch.boxes.push(addBoxDyn(x + a - 1.4, x + a + 1.4, z + b - 1.4, z + b + 1.4, y + .5, y - 1)); ch.boxes.push(addBoxDyn(x + a - .35, x + a + .35, z + b - .35, z + b + .35, y + 7, y)); }
  // puestos del tianguis con lonas de colores, cajas y fruta tirada
  const lonas = [M.redbox, M.blue, M.yellow, M.canvas];
  for (let i = 0; i < 4; i++) { const px = x - 12 + i * 8, pz = z - S / 2 + 4.5; add(ch, new THREE.BoxGeometry(3, .1, 1.6), M.wood, px, y + .85, pz); for (const [a, b] of [[-1.4, -.7], [1.4, -.7], [-1.4, .7], [1.4, .7]]) add(ch, new THREE.BoxGeometry(.08, 2.3, .08), M.metal, px + a, y + 1.15, pz + b, 0, false);
    const lm = add(ch, new THREE.BoxGeometry(3.4, .05, 2.4), lonas[i], px, y + 2.35, pz + .2, 0, false); lm.rotation.x = rr() < .3 ? R(-.4, .4) : -.12; ch.boxes.push(addBoxDyn(px - 1.5, px + 1.5, pz - .8, pz + .8, y + .9, y - 1));
    add(ch, new THREE.BoxGeometry(.6, .4, .45), M.wood, px + R(-1, 1), y + 1.1, pz, R(-.3, .3)); spot(ch, i % 2 ? 'boxes' : 'shopShelf', px, pz + 1.2, y, 1.5);
    for (let j = 0; j < 5; j++) add(ch, new THREE.SphereGeometry(.1, 6, 4), pick([M.redbox, M.yellow, M.green]), px + R(-2, 2), y + .1, pz + R(.8, 2.4), 0, false); }
  for (let i = 0; i < 4; i++) bloodFloor(ch, x + R(-18, 18), z + R(-18, 18), y + .05, R(.9, 1.7));
  for (const [a, b] of [[-10, 6], [6, 10], [12, -4], [-4, -10]]) hooks.spawn?.(x + a, z + b, false);
  hooks.corpse?.(x + R(-10, 10), z + R(-10, 10)); loot(pi, [['water', x + 7, z - 18, y], ['can', x - 9, z - 18, y]]);
}
// hospital general: urgencias, cuartos con camas, quirófano, farmacia, almacén y oficina; carpas y ambulancias afuera
function buildHospital(ch, pi) {
  const T2 = townMats(), from = ch.grp.children.length, { x, z } = pi, w = HOSP.w, d = HOSP.d, h = 4.4;
  let y = -1e9; for (const [a, b] of [[-w / 2, -d / 2], [w / 2, -d / 2], [-w / 2, d / 2], [w / 2, d / 2]]) y = Math.max(y, heightAt(x + a, z + b)); y += .3;
  const ph = y - heightAt(x, z) + 1; add(ch, new THREE.BoxGeometry(w + .6, ph, d + .6), M.conc, x, y - ph / 2, z); ch.boxes.push(addBoxDyn(x - w / 2 - .3, x + w / 2 + .3, z - d / 2 - .3, z + d / 2 + .3, y, y - Math.min(ph, 2.4)));
  hollow(ch, x, z, w, d, h, y, T2.hosp, [{ s: 'e', c: 0, w: 3.2 }, { s: 's', c: 12, w: 3 }], { kind: 'big', glass: ['e'], roof: T2.hosp, lampStep: 5, light: 26, dist: 30 });
  for (const e of [[1, 0], [0, 1]]) stairs(ch, e[0] ? (lx, lz) => rot(x, z, Math.PI / 2, lx, lz) : (lx, lz) => rot(x, z, 0, lx, lz), e[0] ? Math.PI / 2 : 0, e[0] ? 0 : 12, (e[0] ? w : d) / 2 + .3, y, 3.6, M.conc, (a, b) => { const [qx, qz] = e[0] ? rot(x, z, Math.PI / 2, a, b) : rot(x, z, 0, a, b); return heightAt(qx, qz); });
  // segundo piso (fachada con ventanas, no se entra) y letrero
  const winT = TM.win || (TM.win = new THREE.MeshLambertMaterial({ map: canvasTex(256, 64, (g, W2, H2) => { g.fillStyle = '#d4d8d4'; g.fillRect(0, 0, W2, H2); for (let i = 8; i < W2; i += 32) { g.fillStyle = rr() < .2 ? '#141618' : '#3a4a54'; g.fillRect(i, 18, 22, 28); g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(i, 18, 22, 3); } ns(g, W2, H2, 900, ['#000', '#6a5a48'], .15, 3); }) }));
  winT.map.wrapS = THREE.RepeatWrapping; winT.map.repeat.set(2, 1);
  add(ch, new THREE.BoxGeometry(w, 3.6, d), winT, x, y + h + 2.15, z); add(ch, new THREE.BoxGeometry(w + .5, .3, d + .5), M.conc, x, y + h + 4.05, z);
  add(ch, new THREE.BoxGeometry(.1, 1.1, 12), signMat('HOSPITAL GENERAL', '#e8ece8', '#1d3f7a', 512, 64, 'bold 40px sans-serif'), x + w / 2 + .06, y + h + 2.3, z, 0, false);
  add(ch, new THREE.BoxGeometry(.1, 2.2, .7), T2.redx, x + w / 2 + .08, y + h + 2.3, z - 8.5, 0, false); add(ch, new THREE.BoxGeometry(.1, .7, 2.2), T2.redx, x + w / 2 + .08, y + h + 2.3, z - 8.5, 0, false);
  // urgencias: techito para ambulancias del lado sur
  { const ux = x + 12, uz = z + d / 2 + 4; add(ch, new THREE.BoxGeometry(9, .3, 7), M.conc, ux, y + 3.6, uz); for (const [a, b] of [[-4.2, 3.2], [4.2, 3.2]]) { add(ch, new THREE.BoxGeometry(.3, 3.6, .3), M.conc, ux + a, y + 1.8, uz + b); ch.boxes.push(addBoxDyn(ux + a - .15, ux + a + .15, uz + b - .15, uz + b + .15, y + 3.6, y - 1)); }
    add(ch, new THREE.BoxGeometry(5, .8, .1), signMat('URGENCIAS', '#c0201a', '#ffffff'), ux, y + 4.2, uz + 3.55, 0, false);
    car(ch, ux, uz + 1, Math.PI / 2 + R(-.1, .1), false, { t: 'amb', y: heightAt(ux, uz + 1) }); }
  // muros interiores con puertas: pasillo a lo largo (z = cz ± 2), cuartos de 8 m, recepción al este
  const wallX = (zz, xa, xb, gaps) => { let a = xa; for (const g of [...gaps, xb + 1]) { const b2 = Math.min(g - .75, xb); if (b2 - a > .05) { add(ch, new THREE.BoxGeometry(b2 - a, h, .2), T2.white, (a + b2) / 2, y + h / 2, zz); ch.boxes.push(addBoxDyn(a, b2, zz - .1, zz + .1, y + h, y - 1)); } a = g + .75; } };
  const wallZ = (xx, za, zb) => { add(ch, new THREE.BoxGeometry(.2, h, zb - za), T2.white, xx, y + h / 2, (za + zb) / 2); ch.boxes.push(addBoxDyn(xx - .1, xx + .1, za, zb, y + h, y - 1)); };
  const x0 = x - w / 2, zn = z - 2, zs = z + 2, xl = x + 10; // xl: donde empieza la recepción
  const rooms = []; for (let i = 0; i < 4; i++) rooms.push(x0 + 4 + i * 8);
  wallX(zn, x0, xl, rooms); wallX(zs, x0, xl, rooms);
  for (let i = 1; i <= 4; i++) { const xx = x0 + i * 8; wallZ(xx, z - d / 2, zn); wallZ(xx, zs, z + d / 2); }
  const kinds = ['cuarto', 'quirofano', 'cuarto', 'farmacia', 'cuarto', 'almacen', 'oficina', 'cuarto'];
  rooms.forEach((rx, i) => [-1, 1].forEach((s, j) => { const kk = kinds[i * 2 + j], rz = s < 0 ? (z - d / 2 + zn) / 2 : (zs + z + d / 2) / 2, back = s < 0 ? z - d / 2 + .6 : z + d / 2 - .6;
    if (kk === 'cuarto') { for (const e of [-2, 2]) { const bx = rx + e; add(ch, new THREE.BoxGeometry(1, .5, 2.1), M.metal, bx, y + .3, back - s * 1.2); add(ch, new THREE.BoxGeometry(.95, .16, 2), T2.mattress, bx, y + .62, back - s * 1.2); ch.boxes.push(addBoxDyn(bx - .5, bx + .5, back - s * 1.2 - 1.05, back - s * 1.2 + 1.05, y + .7, y - 1)); add(ch, new THREE.CylinderGeometry(.02, .02, 1.8, 5), M.metal, bx + .7, y + .9, back - s * .4, 0, false); add(ch, new THREE.BoxGeometry(.2, .3, .08), T2.tent, bx + .7, y + 1.7, back - s * .4, 0, false); }
      spot(ch, 'night', rx, back - s * .4, y, 1.2); add(ch, new THREE.BoxGeometry(.45, .55, .4), M.white, rx, y + .28, back - s * .3); if (rr() < .6) bloodFloor(ch, rx + R(-2, 2), rz + R(-1, 1), y, R(.8, 1.4)); if (rr() < .5) hooks.corpse?.(rx + R(-2, 2), rz); }
    else if (kk === 'quirofano') { add(ch, new THREE.BoxGeometry(.8, .9, 2), M.metal, rx, y + .45, rz); ch.boxes.push(addBoxDyn(rx - .4, rx + .4, rz - 1, rz + 1, y + .9, y - 1)); add(ch, new THREE.CylinderGeometry(.6, .4, .2, 12), M.lamp, rx, y + h - .9, rz, 0, false); add(ch, new THREE.CylinderGeometry(.02, .02, .7, 5), M.metal, rx, y + h - .4, rz, 0, false);
      add(ch, new THREE.BoxGeometry(.8, .9, .5), M.metal, rx + 2.4, y + .45, back - s * .3); spot(ch, 'medcab', rx + 2.4, back - s * .8, y, 1.2); spot(ch, 'computer', rx - 2.4, back - s * .8, y, 1.2); add(ch, new THREE.BoxGeometry(.7, 1.2, .5), M.dark, rx - 2.4, y + .6, back - s * .3); bloodFloor(ch, rx, rz, y, 1.6); }
    else if (kk === 'farmacia') { for (const e of [-2.5, 0, 2.5]) { add(ch, new THREE.BoxGeometry(1.8, 2, .5), M.white, rx + e, y + 1, back - s * .1); ch.boxes.push(addBoxDyn(rx + e - .9, rx + e + .9, back - s * .1 - .25, back - s * .1 + .25, y + 2, y - 1)); } spot(ch, 'pharmacy', rx - 1.5, back - s * .7, y, 1.4); spot(ch, 'pharmacy', rx + 1.5, back - s * .7, y, 1.4); }
    else if (kk === 'almacen') { crates(ch, rx - 3, back - s * .8 - .6, y, 6, M.wood); spot(ch, 'boxes', rx - 1.5, rz, y, 1.6); spot(ch, 'medcab', rx + 2.5, back - s * .6, y, 1.3); add(ch, new THREE.BoxGeometry(.6, .7, .2), M.white, rx + 2.5, y + 1.4, back - s * .05); }
    else if (kk === 'oficina') { add(ch, new THREE.BoxGeometry(1.6, .76, .8), M.wood, rx, y + .38, rz); ch.boxes.push(addBoxDyn(rx - .8, rx + .8, rz - .4, rz + .4, y + .76, y - 1)); spot(ch, 'desk', rx, rz + s * .9, y, 1.3); spot(ch, 'filing', rx + 3, back - s * .5, y, 1.2); add(ch, new THREE.BoxGeometry(.5, 1.3, .6), M.metal, rx + 3, y + .65, back - s * .1); spot(ch, 'computer', rx - 2.5, back - s * .6, y, 1.2); add(ch, new THREE.BoxGeometry(.5, .4, .4), M.dark, rx - 2.5, y + .95, back - s * .2); add(ch, new THREE.BoxGeometry(1, .76, .6), M.wood, rx - 2.5, y + .38, back - s * .2); }
  }));
  // recepción y sala de espera
  add(ch, new THREE.BoxGeometry(5, 1.1, 1), M.wood, xl + 5, y + .55, z - 6); ch.boxes.push(addBoxDyn(xl + 2.5, xl + 7.5, z - 6.5, z - 5.5, y + 1.1, y - 1)); spot(ch, 'counter', xl + 3.5, z - 5, y, 1.4); spot(ch, 'computer', xl + 6.5, z - 5, y, 1.3); add(ch, new THREE.BoxGeometry(.5, .4, .4), M.dark, xl + 6.5, y + 1.3, z - 6, 0, false);
  for (let i = 0; i < 3; i++) for (const e of [-1, 1]) { const sx = xl + 6 + i * 2.2, sz = z + e * 9; add(ch, new THREE.BoxGeometry(1.8, .45, .55), M.seat, sx, y + .45, sz); add(ch, new THREE.BoxGeometry(1.8, .6, .1), M.seat, sx, y + .9, sz + e * .27); ch.boxes.push(addBoxDyn(sx - .9, sx + .9, sz - .3, sz + .35, y + .7, y - 1)); }
  add(ch, new THREE.BoxGeometry(.8, 1.8, .7), M.glass, xl + 10.5, y + .9, z - 11.5); spot(ch, 'shopFridge', xl + 10.5, z - 10.6, y, 1.2);
  // camillas y silla de ruedas en el pasillo
  for (const cx2 of [x0 + 10, x0 + 25]) { add(ch, new THREE.BoxGeometry(2, .12, .7), T2.mattress, cx2, y + .85, z, R(-.2, .2), false); add(ch, new THREE.BoxGeometry(1.9, .7, .05), M.metal, cx2, y + .45, z, 0, false); spot(ch, 'body', cx2 + 1.4, z, y, 1.3); }
  for (let i = 0; i < 6; i++) bloodFloor(ch, x + R(-20, 20), z + R(-1.8, 1.8), y, R(.8, 1.6));
  // estacionamiento: ambulancias, carpas de triage, bolsas para cuerpos y costales
  { const px = x + w / 2 + 22, pz = z; add(ch, new THREE.BoxGeometry(34, .1, 40), roadMat, px, heightAt(px, pz) + .03, pz, 0, false);
    for (let i = 0; i < 4; i++) { const cz2 = pz - 14 + i * 9; car(ch, px + 8 + R(-1, 1), cz2, Math.PI / 2 + (rr() < .5 ? 0 : Math.PI) + R(-.08, .08), rr() < .15, { t: i === 0 ? 'amb' : i === 3 ? 'police' : undefined, y: heightAt(px + 8, cz2) }); }
    for (let i = 0; i < 2; i++) { const tx = px - 8, tz = pz - 9 + i * 18, ty = heightAt(tx, tz); if (!CA.carpaG(ch, tx, ty, tz, Math.PI / 2, 5.2, 7.4)) add(ch, gable(5, 7, 2.6), T2.tent, tx, ty, tz, Math.PI / 2); for (let j = 0; j < 3; j++) { add(ch, new THREE.BoxGeometry(2, .4, .7), M.olive, tx - 2 + j * 2, ty + .2, tz + R(-1.5, 1.5), Math.PI / 2 + R(-.1, .1), false); } spot(ch, i ? 'crate' : 'amb', tx + 3, tz, ty, 1.6); add(ch, new THREE.BoxGeometry(1, .8, .7), M.olive, tx + 3.2, ty + .4, tz + .5); hooks.spawn?.(tx, tz + 3, false); }
    for (let i = 0; i < 6; i++) { const bx = px - 3 + (i % 3) * 1.1, bz = pz + 14 + Math.floor(i / 3) * 2.4; add(ch, new THREE.CapsuleGeometry(.28, 1.4, 3, 8).rotateZ(Math.PI / 2).rotateY(Math.PI / 2), M.bag, bx, heightAt(bx, bz) + .25, bz, R(-.1, .1), false); if (i % 2) spot(ch, 'body', bx, bz, null, 1.1); }
    if (!CA.costales(ch, px - 15, pz - 8.5, px - 15, pz + 1.4, .9, heightAt)) for (let i = 0; i < 9; i++) { const sx = px - 15, sz = pz - 8 + i * 1.1; add(ch, new THREE.BoxGeometry(.6, .45, 1), M.sand, sx, heightAt(sx, sz) + .22 + (i % 2) * .4, sz, 0); } ch.boxes.push(addBoxDyn(px - 15.4, px - 14.6, pz - 8.6, pz + 1.6, heightAt(px - 15, pz) + .9, heightAt(px - 15, pz) - 1));
    for (let i = 0; i < 3; i++) hooks.corpse?.(px + R(-12, 12), pz + R(-15, 15)); }
  for (const [a, b] of [[-15, -6], [-7, 6], [1, -6], [9, 6], [-19, 0], [-3, 0], [14, 3], [16, -5]]) hooks.spawn?.(x + a, z + b, false);
  loot(pi, [['med', x - 13, z - 6, y], ['med', x + 3, z + 6, y], ['med', xl + 6, z + 3, y], ['water', xl + 8, z - 4, y], [rr() < .5 ? 'ammo' : 'med', x - 18, z + 7, y]]);
  ch.needBatch = true; void from;
}
// caseta de cobro: plancha ancha, islas con casetas, plumas y techo; autos haciendo fila
function buildToll(ch, pi) {
  const from = ch.grp.children.length, T2 = townMats(), rn = roadNear(pi.x, pi.z), s = rn.s; const dx = (s.bx - s.ax) / s.len, dz = (s.bz - s.az) / s.len, ry = Math.atan2(dx, dz), nx = dz, nz = -dx;
  const cx = rn.x, cz = rn.z, y = roadLevel(cx, cz) + .03; const L = (a, c) => [cx + dx * a + nx * c, cz + dz * a + nz * c];
  for (let a = -22; a <= 22; a += 4) { const [qx, qz] = L(a, 0), rl = roadLevel(qx, qz); add(ch, new THREE.BoxGeometry(24, 1.2, 4.05), roadMat, qx, rl + .03 - .6, qz, ry, false); } // la plancha sigue la pendiente
  for (const c of [-6, 0, 6]) { const [ix, iz] = L(0, c); add(ch, new THREE.BoxGeometry(1.4, .3, 10), M.conc, ix, y + .15, iz, ry); add(ch, new THREE.BoxGeometry(1.5, .32, .4), TM.stripe, ...L(-5.1, c), y + .16, ry, false);
    add(ch, new THREE.BoxGeometry(1.1, 2.4, 2.2), M.white, ix, y + 1.5, iz, ry); add(ch, new THREE.BoxGeometry(1.15, .9, 2.25), M.glass, ix, y + 1.9, iz, ry, false); add(ch, new THREE.BoxGeometry(1.25, .12, 2.4), M.roof, ix, y + 2.76, iz, ry, false); obox(ch, ix, iz, ry, 10, 1.4, y + 2.8, y - 1);
    spot(ch, 'register', ...L(1.6, c + (c > 0 ? -1.2 : 1.2)), y, 1.3);
    // pluma: unas quedaron abajo, otras rotas o levantadas
    const [px, pz] = L(-3.5, c + .7), up = rr(); const arm = add(ch, new THREE.BoxGeometry(.12, .12, 3.6).translate(0, 0, 1.8), TM.stripe, px, y + 1.05, pz, ry + Math.PI / 2 * (c > 0 ? -1 : 1), false); if (up < .4) arm.rotation.x = -1.2; else if (up < .6) arm.rotation.z = .5; }
  for (const [a, c] of [[-3.8, -11], [3.8, -11], [-3.8, 11], [3.8, 11]]) { const [qx, qz] = L(a, c); add(ch, new THREE.BoxGeometry(.6, 5.6, .6), M.conc, qx, y + 2.8, qz, ry); ch.boxes.push(addBoxDyn(qx - .35, qx + .35, qz - .35, qz + .35, y + 5.6, y - 1)); }
  add(ch, new THREE.BoxGeometry(24, .7, 10), M.white, cx, y + 5.9, cz, ry); add(ch, new THREE.BoxGeometry(24.2, .25, 10.2), TM.stripe, cx, y + 5.5, cz, ry, false);
  for (const e of [-1, 1]) add(ch, new THREE.BoxGeometry(9, 1, .1), signMat('CASETA DE COBRO', '#1d3f7a', '#ffffff', 512, 64, 'bold 40px sans-serif'), ...L(e * 5.06, 0), y + 6.6, ry + (e < 0 ? Math.PI : 0), false);
  // fila de autos que ya no pasó
  for (let i = 0; i < 5; i++) { const c = [-9, -3, 3, 9][i % 4], a = -9 - Math.floor(i / 2) * 6.5 - R(0, 2); const [qx, qz] = L(a, c); const rl = roadLevel(...L(a, 0)) + .03; car(ch, qx, qz, ry + R(-.08, .08), rr() < .2, { y: rl, pitch: Math.atan((roadLevel(...L(a + 2, 0)) - roadLevel(...L(a - 2, 0))) / 4), roll: 0 }); } // sobre la plancha
  for (let i = 0; i < 3; i++) bloodFloor(ch, ...L(R(-12, 12), R(-10, 10)), y, R(.8, 1.4));
  hooks.corpse?.(...L(2, 4)); hooks.spawn?.(...L(-4, -9), false); hooks.spawn?.(...L(6, 2), false);
  ch.needBatch = true; void from;
}
// tráiler volcado: la caja de lado atravesada en el carril, la cabina volteada y la carga regada
function buildTrailer(ch, pi) {
  const from = ch.grp.children.length, T2 = townMats(), rn = roadNear(pi.x, pi.z), s = rn.s; const dx = (s.bx - s.ax) / s.len, dz = (s.bz - s.az) / s.len, ry = Math.atan2(dx, dz), nx = dz, nz = -dx;
  const L = (a, c) => [rn.x + dx * a + nx * c, rn.z + dz * a + nz * c];
  const tr = ry + .35, [tx, tz] = L(-4, 1.5), tdx = Math.sin(tr), tdz = Math.cos(tr);
  // la caja descansa en lo más alto del piso bajo ella (asfalto o tierra), sin hundirse en la loma de la carretera
  const gAt = (qx, qz) => { const r2 = roadNear(qx, qz); return r2.s && r2.d < r2.s.r.w / 2 + .5 ? roadLevel(r2.x, r2.z) : -1e9; }; // solo el asfalto: sin flotar sobre el talud
  let y = roadLevel(rn.x, rn.z); for (let k = -6.5; k <= 6.5; k += 3.25) for (const w of [-1.4, 1.4]) y = Math.max(y, gAt(tx + tdx * k + Math.cos(tr) * w, tz + tdz * k - Math.sin(tr) * w));
  const tv = CA.remolque(ch, tx, y, tz, tr); if (!tv) add(ch, new THREE.BoxGeometry(2.9, 2.6, 13), T2.trailer, tx, y + 1.3, tz, tr); obox(ch, tx, tz, tr, 13, 2.9, y + 2.6, y - 1); // de lado: lo alto queda atravesado
  if (!tv) add(ch, new THREE.BoxGeometry(.25, 1.8, 12), M.dark, tx + Math.cos(tr) * 1.55, y + 1.3, tz - Math.sin(tr) * 1.55, tr, false); // el chasís queda viendo al costado
  if (!tv) for (const e of [-4.6, -3.4]) for (const v of [-.8, .8]) add(ch, new THREE.CylinderGeometry(.5, .5, .35, 14).rotateZ(Math.PI / 2), M.dark, tx + tdx * e + Math.cos(tr) * 1.85, y + 1.3 + v, tz + tdz * e - Math.sin(tr) * 1.85, tr, false);
  // puertas traseras abiertas y la carga regada
  const bx = tx - tdx * 6.6, bz = tz - tdz * 6.6; add(ch, new THREE.BoxGeometry(.06, 2.4, 1.3), T2.trailer, bx - Math.cos(tr) * .6, y + 1.3, bz + Math.sin(tr) * .6 - .5, tr + 1.1, false);
  for (let i = 0; i < 12; i++) { const [cx2, cz2] = [bx - tdx * R(1, 9) + R(-4, 4), bz - tdz * R(1, 9) + R(-4, 4)]; const gy = heightAt(cx2, cz2); const rn2 = roadNear(cx2, cz2); const yy = rn2.s && rn2.d < rn2.s.r.w / 2 + .5 ? Math.max(gy, roadLevel(rn2.x, rn2.z)) : gy; add(ch, new THREE.BoxGeometry(R(.6, 1.1), R(.5, .9), R(.6, 1.1)), pick([M.wood, M.sign, M.wood]), cx2, yy + .3, cz2, R(0, 6)); if (i < 4) spot(ch, 'boxes', cx2, cz2, yy, 1.3); }
  { const [cx2, cz2] = L(7.5, 4.5); car(ch, cx2, cz2, ry + .6, false, { t: 'truck', flip: 2, y: groundY(cx2, cz2) }); }
  for (let i = 0; i < 3; i++) bloodFloor(ch, ...L(R(-8, 10), R(-3, 4)), y, R(.8, 1.5)); for (let i = 0; i < 6; i++) { const [qx, qz] = L(R(-15, 12), R(-4, 4)); add(ch, new THREE.BoxGeometry(R(.2, .6), .05, R(.2, .8)), M.dark, qx, y + .05, qz, R(0, 6), false); }
  { const [ax, az] = L(-14, -3); car(ch, ax, az, ry + R(-.4, .4), true, { y: groundY(ax, az) }); }
  hooks.corpse?.(...L(9, 6)); hooks.spawn?.(...L(-10, 5), false); loot(pi, [['can', ...L(-12, 1), y], ['water', ...L(-13, -2), y]]);
  ch.needBatch = true; void from;
}
// ================================================================ paquete 2
// arma piezas en un grupo (para girarlas juntas) y las deja como mallas sueltas del cuadro, ya colocadas
function part(g, geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); g.add(m); return m; }
function bake(ch, g, x, y, z, rx = 0, ry = 0, rz = 0) {
  g.position.set(x, y, z); g.rotation.set(rx, ry, rz, 'YXZ'); g.updateMatrixWorld(true);
  g.traverse(o => { if (o.isMesh) add(ch, o.geometry.clone().applyMatrix4(o.matrixWorld), o.material, 0, 0, 0, 0, true); });
  g.traverse(o => { if (o.isMesh) o.geometry.dispose(); });
}
function wallBox(ch, x0, z0, x1, z1, y, h, mat) { const w = Math.max(.2, x1 - x0), d = Math.max(.2, z1 - z0); add(ch, new THREE.BoxGeometry(w, h, d), mat, (x0 + x1) / 2, y + h / 2, (z0 + z1) / 2); ch.boxes.push(addBoxDyn((x0 + x1) / 2 - w / 2, (x0 + x1) / 2 + w / 2, (z0 + z1) / 2 - d / 2, (z0 + z1) / 2 + d / 2, y + h, y - 1)); }
// muro a lo largo de z en x fijo, con huecos [centro, ancho]
function wallZg(ch, x, za, zb, y, h, mat, gaps) { let a = za; for (const [c, w] of [...gaps.sort((p, q) => p[0] - q[0]), [zb + 1e3, 0]]) { const b = Math.min(c - w / 2, zb); if (b - a > .05) wallBox(ch, x - .1, a, x + .1, b, y, h, mat); a = c + w / 2; if (a >= zb) break; } }
const P2 = {};
function p2Mats() {
  if (P2.done) return P2; P2.done = true; townMats();
  P2.gravel = new THREE.MeshLambertMaterial({ map: canvasTex(64, 64, (g, w, h) => { g.fillStyle = '#6e665c'; g.fillRect(0, 0, w, h); ns(g, w, h, 1400, ['#4a443e', '#8a8276', '#5a3e2e', '#9a9488'], .6, 2); }) });
  P2.mall = new THREE.MeshLambertMaterial({ map: canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#d2c9b6'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(0,0,0,.08)'; for (let y = 0; y < h; y += 32) g.fillRect(0, y, w, 2); ns(g, w, h, 1800, ['#000', '#fff', '#6a5a48'], .1, 3); }) });
  P2.light = new THREE.MeshLambertMaterial({ map: canvasTex(16, 128, (g, w, h) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#f2efe8' : '#b82a20'; g.fillRect(0, i * 16, w, 16); } ns(g, w, h, 200, ['#000', '#6a4030'], .15, 2); }) });
  P2.boatA = new THREE.MeshLambertMaterial({ color: 0xe8e8e2 }); P2.boatB = new THREE.MeshLambertMaterial({ color: 0x2a6a9a }); P2.boatC = new THREE.MeshLambertMaterial({ color: 0x3a8a5a });
  P2.loco = new THREE.MeshLambertMaterial({ color: 0xd8a01c }); P2.locoB = new THREE.MeshLambertMaterial({ color: 0x1f3550 }); P2.boxcar = new THREE.MeshLambertMaterial({ map: canvasTex(128, 32, (g, w, h) => { g.fillStyle = '#7a3a26'; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 6) { g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(x, 0, 1, h); } ns(g, w, h, 900, ['#3a2018', '#9a6040', '#000'], .3, 3); }) });
  P2.tank = new THREE.MeshLambertMaterial({ color: 0x2a2c2e }); P2.screen = new THREE.MeshLambertMaterial({ color: 0xeceae4, emissive: 0x222220 });
  const sh = new THREE.Shape(); sh.moveTo(-.8, -2.4); sh.lineTo(.8, -2.4); sh.lineTo(.85, 1); sh.quadraticCurveTo(.5, 2.2, 0, 2.7); sh.quadraticCurveTo(-.5, 2.2, -.85, 1); sh.lineTo(-.8, -2.4);
  P2.boat = new THREE.ExtrudeGeometry(sh, { depth: .7, bevelEnabled: false }).rotateX(-Math.PI / 2);
  return P2;
}
// vías: balasto, durmientes y rieles por tramos (se juntan con el resto del cuadro)
function railSeg(ch, s, x0, z0) {
  const M2 = p2Mats(), dx = (s.bx - s.ax) / s.len, dz = (s.bz - s.az) / s.len, ry = Math.atan2(dx, dz), nx = dz, nz = -dx, step = 3, sl = [];
  if (ch.batchFrom == null) ch.batchFrom = ch.grp.children.length; ch.needBatch = true;
  for (let t = 0; t < s.len; t += step) {
    const tm = Math.min(s.len, t + step / 2), px = s.ax + dx * tm, pz = s.az + dz * tm; if (px < x0 || px >= x0 + CH || pz < z0 || pz >= z0 + CH) continue;
    const L = Math.min(step, s.len - t) + .05, y = roadLevel(px, pz), ya = roadLevel(s.ax + dx * t, s.az + dz * t), yb = roadLevel(s.ax + dx * (t + L), s.az + dz * (t + L)), pit = -Math.atan((yb - ya) / L);
    const tilt = m => { m.rotation.set(pit, ry, 0, 'YXZ'); return m; }; const ym = (ya + yb) / 2;
    tilt(add(ch, new THREE.BoxGeometry(4, .5, L), M2.gravel, px, ym - .02, pz, ry, false));
    for (const o of [-.72, .72]) tilt(add(ch, new THREE.BoxGeometry(.09, .16, L), M.metal, px + nx * o, ym + .36, pz + nz * o, ry, false));
    for (let k = 0; k < L - .1; k += .7) { const q = t + k + .3, qx = s.ax + dx * q, qz = s.az + dz * q; sl.push(mtx(qx, ya + (yb - ya) * (k + .3) / L + .27, qz, ry, 1)); }
  }
  inst(TG.sleeper || (TG.sleeper = new THREE.BoxGeometry(2.4, .14, .24)), M.wood, sl, false, ch.grp);
}
// plaza comercial: súper, ropa, electrónica, farmacia y comida; pasillo con fuente; estacionamiento y cine aparte
// productos de tienda: cajas, latas y botellas con etiqueta (unas cuantas mallas por anaquel)
let PRM = null;
function prodMats() {
  if (PRM) return PRM; const lab = canvasTex(128, 64, (g, w, h) => { g.fillStyle = '#f4f0e6'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(0, 0, w, 10); g.fillRect(0, h - 8, w, 8);
    g.fillStyle = 'rgba(255,255,255,.9)'; g.fillRect(18, 20, w - 36, 22); g.fillStyle = 'rgba(0,0,0,.6)'; for (let i = 0; i < 5; i++) g.fillRect(24 + i * 17, 26, 10, 9); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(0, 46, w, 3); });
  PRM = new THREE.MeshLambertMaterial({ map: lab, vertexColors: true }); PRM.cols = [0xd8261e, 0xf0b81c, 0x2a64c8, 0x2aa04a, 0xe86a1a, 0x8a2ac0, 0xf4f0e6, 0x1aa8b8].map(c => new THREE.Color(c)); return PRM;
}
const PG = {}; const prodGeo = () => PG.box || (PG.box = new THREE.BoxGeometry(1, 1, 1).translate(0, .5, 0).toNonIndexed(), PG.can = new THREE.CylinderGeometry(.5, .5, 1, 6, 1, false).translate(0, .5, 0).toNonIndexed(), PG.box);
// llena una repisa de largo len (a lo largo de x local) con productos; a veces falta (ya saquearon)
function fillShelf(buckets, Pm, cx, cz, ry, len, yb, dep, side, rng, gap = .18) {
  prodGeo(); const m = new THREE.Matrix4(), q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry), s = new THREE.Vector3(), p = new THREE.Vector3(), c = Math.cos(ry), sn = Math.sin(ry);
  let a = -len / 2 + .05; while (a < len / 2 - .2) {
    const kind = rng(), w = kind < .7 ? .22 + rng() * .3 : .12 + rng() * .08, hh = kind < .7 ? .18 + rng() * .17 : .16 + rng() * .18, col = Pm.cols[Math.floor(rng() * Pm.cols.length)], n = 1 + Math.floor(rng() * 3);
    if (rng() < gap) { a += w * n + .1; continue; }
    for (let k = 0; k < n && a < len / 2 - .1; k++) { const lx = a + w / 2, lz = side * (dep / 2 - .2);
      p.set(cx + lx * c + lz * sn, yb, cz - lx * sn + lz * c); s.set(w * .95, hh, kind < .7 ? Math.min(.36, dep * .8) : w * .95); m.compose(p, q, s);
      const g = (kind < .7 ? PG.box : PG.can).clone().applyMatrix4(m), nv = g.attributes.position.count, ca = new Float32Array(nv * 3), sh = .85 + rng() * .3;
      for (let v = 0; v < nv; v++) { ca[v * 3] = col.r * sh; ca[v * 3 + 1] = col.g * sh; ca[v * 3 + 2] = col.b * sh; } g.setAttribute('color', new THREE.BufferAttribute(ca, 3)); (buckets.list ||= []).push(g); a += w; }
    a += .02;
  }
}
function flushProducts(ch, buckets, Pm) { const L = buckets.list; if (!L || !L.length) return; const g = mergeGeometries(L); L.forEach(x => x.dispose()); buckets.list = null; add(ch, g, Pm, 0, 0, 0, 0, false); }
// anaquel de súper de dos caras: base, respaldo, cuatro repisas y mercancía en las dos caras
function gondola(ch, cx, cz, y, len, ry, rng, buckets, Pm) {
  const dep = 1.1; add(ch, new THREE.BoxGeometry(len, .14, dep), M.dark, cx, y + .07, cz, ry, false); add(ch, new THREE.BoxGeometry(len, 1.9, .06), M.metal, cx, y + .95, cz, ry, false);
  for (const e of [-1, 1]) { const [ex, ez] = rot(cx, cz, ry, e * len / 2, 0); add(ch, new THREE.BoxGeometry(.06, 1.95, dep), M.metal, ex, y + .975, ez, ry, false); }
  for (const hy of [.14, .56, .98, 1.4]) { if (hy > .2) add(ch, new THREE.BoxGeometry(len, .035, dep), M.metal, cx, y + hy, cz, ry, false); for (const sd of [-1, 1]) fillShelf(buckets, Pm, cx, cz, ry, len, y + hy + .02, dep, sd, rng); }
  add(ch, new THREE.BoxGeometry(len, .2, .04), M.white, cx, y + 1.95, cz, ry, false);
}
function buildMall(ch, pi) {
  const M2 = p2Mats(), T2 = townMats(), C = cottageMats(), { x, z } = pi, w = MALL.w, d = MALL.d, h = 6.5;
  let y = -1e9; for (const [a, b] of [[-w / 2, -d / 2], [w / 2, -d / 2], [-w / 2, d / 2], [w / 2, d / 2]]) y = Math.max(y, heightAt(x + a, z + b)); y += .3;
  const ph = y - heightAt(x, z) + 1; add(ch, new THREE.BoxGeometry(w + .6, ph, d + .6), M.conc, x, y - ph / 2, z); ch.boxes.push(addBoxDyn(x - w / 2 - .3, x + w / 2 + .3, z - d / 2 - .3, z + d / 2 + .3, y, y - Math.min(ph, 2.4)));
  hollow(ch, x, z, w, d, h, y, M2.mall, [{ s: 'e', c: 0, w: 4 }, { s: 'e', c: -28, w: 2 }, { s: 'e', c: 28, w: 2 }], { kind: 'big', glass: ['e'], roof: M2.mall, lampStep: 6, light: 30, dist: 46 });
  stairs(ch, (lx, lz) => rot(x, z, Math.PI / 2, lx, lz), Math.PI / 2, 0, w / 2 + .3, y, 8, M.conc, (a, b) => { const [qx, qz] = rot(x, z, Math.PI / 2, a, b); return heightAt(qx, qz); });
  add(ch, new THREE.BoxGeometry(.4, 2.2, d + .4), M2.mall, x + w / 2 + .05, y + h + 1.1, z); add(ch, new THREE.BoxGeometry(.12, 1.4, 18), signMat('PLAZA LAS FUENTES', '#1d3f7a', '#ffffff', 512, 64, 'bold 40px sans-serif'), x + w / 2 + .3, y + h + 1.1, z, 0, false);
  add(ch, new THREE.BoxGeometry(3, .3, 12), M.conc, x + w / 2 + 1.5, y + 3.6, z); // marquesina de la entrada
  const xf = x + w / 2 - 6, xb = x - w / 2, z0 = z - d / 2; // xf: frente de las tiendas (pasillo entre xf y la fachada)
  const cuts = [30, 44, 58]; for (const c of cuts) wallBox(ch, xb, z0 + c - .1, xf, z0 + c + .1, y, h, T2.white);
  wallZg(ch, xf, z0, z0 + d, y, h, T2.white, [[z0 + 15, 12], [z0 + 37, 7], [z0 + 51, 7], [z0 + 65, 7]]);
  for (const [c, txt, bg] of [[15, 'SÚPER', '#c0201a'], [37, 'MODA', '#7a2a6a'], [51, 'ELECTRÓNICA', '#1d3f7a'], [65, 'FARMACIA', '#1f7a3a']]) add(ch, new THREE.BoxGeometry(.08, .9, 5), signMat(txt, bg, '#ffffff'), xf + .14, y + h - 1, z0 + c, 0, false);
  // súper: anaqueles, refrigeradores, cajas y carritos
  const Pm = prodMats(), pb = {}, prng = mulberry(4471);
  for (let i = 0; i < 4; i++) { const sz = z0 + 6 + i * 6; gondola(ch, xb + 13, sz, y, 17, 0, prng, pb, Pm); ch.boxes.push(addBoxDyn(xb + 4.5, xb + 21.5, sz - .55, sz + .55, y + 1.95, y - 1)); spot(ch, 'shopShelf', xb + 8, sz + 1, y, 1.5); spot(ch, 'shopShelf', xb + 18, sz - 1, y, 1.5); }
  for (let i = 0; i < 3; i++) { const fz = z0 + 5 + i * 9; for (const hy of [.3, .8, 1.3]) fillShelf(pb, Pm, xb + .9, fz, Math.PI / 2, 6.6, y + hy, .9, -1, prng, .3); } // refrigeradores con bebidas
  for (let i = 0; i < 2; i++) { const pz = z0 + 61 + i * 7; for (const hy of [.25, .7, 1.15, 1.6]) for (const sd of [-1, 1]) fillShelf(pb, Pm, xb + 9, pz, 0, 11.6, y + hy, 1.2, sd, prng, .25); } // farmacia
  for (let i = 0; i < 2; i++) { const tz = z0 + 48 + i * 6; fillShelf(pb, Pm, xb + 12, tz, 0, 9.5, y + .9, 1.4, 1, prng, .4); } // cajas de aparatos
  flushProducts(ch, pb, Pm);
  for (let i = 0; i < 3; i++) { const fz = z0 + 5 + i * 9; add(ch, new THREE.BoxGeometry(.9, .2, 7), M.white, xb + .9, y + .1, fz); add(ch, new THREE.BoxGeometry(.9, .25, 7), M.white, xb + .9, y + 1.98, fz); add(ch, new THREE.BoxGeometry(.06, 2.1, 7), M.metal, xb + .45, y + 1.05, fz, 0, false); add(ch, new THREE.BoxGeometry(.03, 1.6, 7), M.glassT || M.glass, xb + 1.34, y + 1.05, fz, 0, false); for (const hy of [.3, .8, 1.3]) add(ch, new THREE.BoxGeometry(.85, .03, 6.9), M.metal, xb + .9, y + hy, fz, 0, false); ch.boxes.push(addBoxDyn(xb + .4, xb + 1.4, fz - 3.5, fz + 3.5, y + 2.1, y - 1)); spot(ch, 'shopFridge', xb + 2, fz, y, 1.5); }
  for (let i = 0; i < 3; i++) { const rz = z0 + 6 + i * 7; add(ch, new THREE.BoxGeometry(2.2, 1, .8), M.dark, xf - 3, y + .5, rz); ch.boxes.push(addBoxDyn(xf - 4.1, xf - 1.9, rz - .4, rz + .4, y + 1, y - 1)); spot(ch, 'register', xf - 3, rz + .9, y, 1.2); }
  for (let i = 0; i < 6; i++) { const cx2 = xf - R(2, 12), cz2 = z0 + R(2, 28); add(ch, new THREE.BoxGeometry(.6, .5, .9), M.metal, cx2, y + .7, cz2, R(0, 6), false); }
  // ropa, electrónica y farmacia
  for (let i = 0; i < 3; i++) { const rz = z0 + 33 + i * 4; add(ch, new THREE.BoxGeometry(9, .05, .05), M.metal, xb + 12, y + 1.6, rz, 0, false); for (let j = 0; j < 12; j++) add(ch, new THREE.BoxGeometry(.5, .9, .08), pick([C.cloth, M.redbox, M.blue, M.sheet, M.white]), xb + 8 + j * .7, y + 1.1, rz, R(-.2, .2), false); spot(ch, 'wardrobe', xb + 12, rz + 1, y, 1.6); }
  for (let i = 0; i < 2; i++) { const tz = z0 + 48 + i * 6; add(ch, new THREE.BoxGeometry(10, .9, 1.4), M.wood, xb + 12, y + .45, tz); ch.boxes.push(addBoxDyn(xb + 7, xb + 17, tz - .7, tz + .7, y + .9, y - 1)); add(ch, new THREE.BoxGeometry(1.4, .9, .1), M.dark, xb + 9, y + 1.4, tz, 0, false); spot(ch, i ? 'computer' : 'tv', xb + 9, tz + 1, y, 1.4); spot(ch, 'radio', xb + 15, tz + 1, y, 1.4); }
  for (let i = 0; i < 2; i++) { const pz = z0 + 61 + i * 7; add(ch, new THREE.BoxGeometry(12, 2, .08), M.white, xb + 9, y + 1, pz); for (const hy of [.25, .7, 1.15, 1.6]) add(ch, new THREE.BoxGeometry(12, .035, 1.2), M.white, xb + 9, y + hy, pz, 0, false); add(ch, new THREE.BoxGeometry(12, .1, 1.2), M.dark, xb + 9, y + .05, pz, 0, false); ch.boxes.push(addBoxDyn(xb + 3, xb + 15, pz - .6, pz + .6, y + 2, y - 1)); spot(ch, 'pharmacy', xb + 9, pz + (i ? -1 : 1), y, 1.6); }
  spot(ch, 'counter', xf - 3, z0 + 64, y, 1.4); add(ch, new THREE.BoxGeometry(1, 1, 4), M.wood, xf - 3, y + .5, z0 + 64);
  // pasillo: fuente, bancas, macetas y basura
  { const fx = x + w / 2 - 3, fz = z + 12; add(ch, new THREE.CylinderGeometry(2, 2.1, .6, 16), M.conc, fx, y + .3, fz); add(ch, new THREE.CylinderGeometry(1.8, 1.8, .05, 16), M.glass, fx, y + .58, fz, 0, false); add(ch, new THREE.CylinderGeometry(.2, .3, 1.6, 8), M.conc, fx, y + .9, fz); ch.boxes.push(addBoxDyn(fx - 2, fx + 2, fz - 2, fz + 2, y + .6, y - 1)); }
  for (const bz of [-20, -8, 22, 30]) { add(ch, new THREE.BoxGeometry(.6, .45, 2), M.wood, x + w / 2 - 3, y + .45, z + bz); add(ch, new THREE.CylinderGeometry(.5, .4, .7, 10), T2.tile, x + w / 2 - 1.2, y + .35, z + bz + 2); add(ch, TG.bush.clone(), leafMat, x + w / 2 - 1.2, y + .7, z + bz + 2); }
  for (let i = 0; i < 6; i++) bloodFloor(ch, x + R(-14, 16), z + R(-32, 32), y, R(.8, 1.6));
  for (const [a, b] of [[-8, -26], [-3, -15], [-10, 6], [-6, 18], [-12, 30], [14, 4], [15, -18]]) hooks.spawn?.(x + a, z + b, false);
  loot(pi, [['can', xb + 10, z0 + 9, y], ['water', xb + 15, z0 + 21, y], ['med', xb + 8, z0 + 63, y], ['water', x + 15, z - 4, y], [rr() < .5 ? 'ammo' : 'can', xb + 12, z0 + 50, y]]);
  // estacionamiento: plancha, rayas, autos, carritos, postes y anuncio en la carretera
  { const px = -48, pz = 672, py = heightAt(px, pz); add(ch, new THREE.BoxGeometry(72, .4, 145), roadMat, px, py - .17, pz, 0, false);
    for (let r2 = 0; r2 < 3; r2++) for (let k = 0; k < 18; k++) add(ch, new THREE.BoxGeometry(5, .02, .12), M.white, px - 26 + r2 * 22, py + .04, pz - 60 + k * 6.8, 0, false);
    for (let i = 0; i < 6; i++) { const r2 = Math.floor(rr() * 3), k = Math.floor(rr() * 17); car(ch, px - 26 + r2 * 22 + R(-.4, .4), pz - 56.6 + k * 6.8, Math.PI / 2 + (rr() < .5 ? 0 : Math.PI) + R(-.1, .1), rr() < .2, { y: py }); }
    for (let i = 0; i < 5; i++) add(ch, new THREE.BoxGeometry(.6, .5, .9), M.metal, px + R(-30, 30), py + .7, pz + R(-60, 60), R(0, 6), false);
    for (const [a, b] of [[-15, -40], [-15, 20], [15, -40], [15, 20], [0, 60]]) { add(ch, new THREE.CylinderGeometry(.1, .14, 8, 6), M.metal, px + a, py + 4, pz + b); add(ch, new THREE.BoxGeometry(2, .2, .5), M.lamp, px + a, py + 8, pz + b, 0, false); ch.boxes.push(addBoxDyn(px + a - .15, px + a + .15, pz + b - .15, pz + b + .15, py + 8, py - 1)); }
    add(ch, new THREE.BoxGeometry(.8, 12, .8), M.metal, -14, heightAt(-14, 745) + 6, 745); add(ch, new THREE.BoxGeometry(.3, 3, 7), signMat('PLAZA LAS FUENTES', '#1d3f7a', '#ffffff', 512, 96, 'bold 44px sans-serif'), -14, heightAt(-14, 745) + 12.5, 745, 0, false); ch.boxes.push(addBoxDyn(-14.4, -13.6, 744.6, 745.4, heightAt(-14, 745) + 12, heightAt(-14, 745) - 1));
    for (let i = 0; i < 3; i++) hooks.corpse?.(px + R(-25, 25), pz + R(-50, 50)); hooks.spawn?.(px + 10, pz + 30, false); hooks.spawn?.(px - 12, pz - 20, false); }
  ch.needBatch = true;
}
function buildCine(ch, pi) {
  const M2 = p2Mats(), { x, z } = pi, w = CINE.w, d = CINE.d, h = 7;
  let y = -1e9; for (const [a, b] of [[-w / 2, -d / 2], [w / 2, -d / 2], [-w / 2, d / 2], [w / 2, d / 2]]) y = Math.max(y, heightAt(x + a, z + b)); y += .3;
  const ph = y - heightAt(x, z) + 1; add(ch, new THREE.BoxGeometry(w + .6, ph, d + .6), M.conc, x, y - ph / 2, z); ch.boxes.push(addBoxDyn(x - w / 2 - .3, x + w / 2 + .3, z - d / 2 - .3, z + d / 2 + .3, y, y - Math.min(ph, 2.4)));
  hollow(ch, x, z, w, d, h, y, M.dark, [{ s: 'e', c: -7, w: 2.4 }], { kind: 'big', roof: M2.mall, lampStep: 12, light: 7, dist: 22 });
  stairs(ch, (lx, lz) => rot(x, z, Math.PI / 2, lx, lz), Math.PI / 2, 7, w / 2 + .3, y, 3, M.conc, (a, b) => { const [qx, qz] = rot(x, z, Math.PI / 2, a, b); return heightAt(qx, qz); });
  add(ch, new THREE.BoxGeometry(.1, 1.6, 10), signMat('CINE', '#101010', '#ffd040', 256, 64, 'bold 44px sans-serif'), x + w / 2 + .3, y + h - 1, z + 3, 0, false);
  add(ch, new THREE.BoxGeometry(.1, 6, 17), M2.screen, x - w / 2 + .4, y + 3.8, z, 0, false);
  for (let i = 0; i < 6; i++) { const sx = x - w / 2 + 6 + i * 2.2; add(ch, new THREE.BoxGeometry(.6, .45, 13), M.redbox, sx, y + .25 + i * .0, z); add(ch, new THREE.BoxGeometry(.12, .7, 13), M.redbox, sx + .3, y + .8, z); ch.boxes.push(addBoxDyn(sx - .3, sx + .36, z - 6.5, z + 6.5, y + .5, y - 1)); }
  add(ch, new THREE.BoxGeometry(1, 1, 4), M.wood, x + w / 2 - 2, y + .5, z + 6); spot(ch, 'counter', x + w / 2 - 3, z + 6, y, 1.4); { const Pm = prodMats(), pb = {}, prng = mulberry(5512), dx = x + w / 2 - 2; add(ch, new THREE.BoxGeometry(1.02, .04, 4), M.glassT || M.glass, dx, y + 1.02, z + 6, 0, false);
    fillShelf(pb, Pm, dx, z + 6, Math.PI / 2, 3.8, y + 1.04, 1, 0, prng, .1); fillShelf(pb, Pm, dx, z + 6, Math.PI / 2, 3.8, y + .5, 1, -1, prng, .15);
    add(ch, new THREE.BoxGeometry(.5, 1.9, 4), M.wood, x + w / 2 - .4, y + .95, z + 6); for (const hy of [.6, 1.1, 1.6]) { add(ch, new THREE.BoxGeometry(.5, .03, 4), M.metal, x + w / 2 - .6, y + hy, z + 6, 0, false); fillShelf(pb, Pm, x + w / 2 - .6, z + 6, Math.PI / 2, 3.8, y + hy + .02, .5, 1, prng, .2); }
    for (const hy of [.3, .9, 1.5]) fillShelf(pb, Pm, x + w / 2 - 1.2, z + 10.4, 0, 1.5, y + hy, .7, -1, prng, .2); flushProducts(ch, pb, Pm);
    const px = x + w / 2 - 2, pz = z + 3.4; add(ch, new THREE.BoxGeometry(.8, .5, .8), M.redbox, px, y + 1.25, pz); add(ch, new THREE.BoxGeometry(.8, .9, .8), M.glassT || M.glass, px, y + 1.95, pz, 0, false); add(ch, new THREE.BoxGeometry(.7, .4, .7), M.yellow, px, y + 1.7, pz, 0, false); add(ch, new THREE.BoxGeometry(.85, .12, .85), M.redbox, px, y + 2.45, pz, 0, false); } // palomitas spot(ch, 'shopFridge', x + w / 2 - 1.2, z + 9.5, y, 1.3); add(ch, new THREE.BoxGeometry(1.6, 1.9, .8), M.glass, x + w / 2 - 1.2, y + .95, z + 10.4);
  for (let i = 0; i < 4; i++) bloodFloor(ch, x + R(-8, 8), z + R(-6, 6), y, R(.8, 1.4));
  for (const [a, b] of [[-6, -3], [-2, 4], [2, -6]]) hooks.spawn?.(x + a, z + b, false);
  loot(pi, [['can', x + w / 2 - 3, z + 8, y], ['water', x + w / 2 - 2.5, z + 4, y]]);
  ch.needBatch = true;
}
// retén militar en la carretera del sureste: barreras, costales, carpa, camión y caseta de vigilancia
// ---------------------------------------------------------------- paquete 3: el Periférico
// Motel El Descanso: cuartos en hilera con pasillo techado, la oficina, el estacionamiento y su letrero de poste
function buildMotel(ch, pi) {
  const { x, z } = pi, y = heightAt(x, z) + .12;
  add(ch, new THREE.BoxGeometry(66, .3, 40), M.conc, x, y - .15, z + 2, 0, false); // plancha y estacionamiento
  for (let k = 0; k < 5; k++) { const rx = x - 26 + k * 11; hollow(ch, rx, z - 8, 10.6, 9, 3.1, y, M.white, [{ s: 's', c: -2.6, w: 1.2 }], { kind: 'small', light: 10, roof: M.red });
    furnish(ch, (lx, lz) => [rx + lx, z - 8 + lz], 0, y, [['night', -4.3, -3.6, [.5, .55, .45], M.wood], [null, -2.4, -2.4, [2, .5, 2.2], M.sheet], ['wardrobe', 3.6, -3.7, [1.4, 2, .55], M.wood], ['suitcase', 2.6, 1.5, [1, .6, .7], M.bag], ['tv', 4.4, 0, [.5, .9, 1.2], M.dark]]);
    add(ch, new THREE.BoxGeometry(1.6, 1.1, .05), M.glass, rx + 2.2, y + 1.7, z - 3.47, 0, false); add(ch, new THREE.BoxGeometry(.5, .25, .05), signMat(String(k + 1), '#e8e2d0', '#2a2420', 64, 32, 'bold 24px sans-serif'), rx - 2.6, y + 2.75, z - 3.45, 0, false); }
  add(ch, new THREE.BoxGeometry(56, .2, 3.4), M.red, x - 4, y + 3.1, z - 1.8); for (let k = 0; k < 6; k++) add(ch, new THREE.BoxGeometry(.18, 3.1, .18), M.white, x - 31.5 + k * 11, y + 1.55, z - .3, 0, false);
  hollow(ch, x + 29, z - 6, 8, 8, 3.3, y, M.white, [{ s: 's', c: 1.5, w: 1.5 }], { kind: 'shop', light: 12, glass: ['s'], roof: M.red });
  furnish(ch, (lx, lz) => [x + 29 + lx, z - 6 + lz], 0, y, [['register', 0, -1, [3, 1.05, .7], M.wood], ['filing', -3.2, -3.2, [.6, 1.5, 1.2], M.dark], ['shelf', 3.3, -2.5, [.5, 1.8, 2], M.wood]]);
  add(ch, new THREE.BoxGeometry(7.5, 1, .2), signMat('OFICINA', '#2a3a5a', '#ffffff'), x + 29, y + 3.9, z - 1.9, 0, false);
  // letrero de poste junto a la carretera
  const sx = x + 22, sz = z + 18; add(ch, new THREE.CylinderGeometry(.25, .25, 9, 8), M.metal, sx, y + 4.5, sz); add(ch, new THREE.BoxGeometry(7, 2.4, .4), signMat('MOTEL EL DESCANSO', '#c0201a', '#fff4d0', 512, 128, 'bold 56px serif'), sx, y + 8, sz);
  add(ch, new THREE.BoxGeometry(5, 1, .3), signMat('HAY CUARTOS', '#1a1a1a', '#40d0ff', 256, 64, 'bold 30px sans-serif'), sx, y + 6.1, sz); ch.boxes.push(addBoxDyn(sx - .3, sx + .3, sz - .3, sz + .3, y + 9, y - 1));
  for (let k = 0; k < 9; k++) add(ch, new THREE.BoxGeometry(.12, .02, 5), M.white, x - 26 + k * 6, y + .02, z + 4, 0, false); // cajones pintados
  const r2 = mulberry(9090); car(ch, x - 20, z + 4.5, 0, false, { y, t: 'sedan' }); car(ch, x + 4, z + 5, .05, false, { y, t: 'pickup' }); if (r2() < .7) car(ch, x + 10, z + 4, 0, true, { y, t: 'hatch' });
  bloodFloor(ch, x - 14, z - 2, y, 1.2); hooks.spawn?.(x - 8, z - 1, false); hooks.spawn?.(x + 12, z + 6, false);
  { const lx = x - 26 + 2.4, lz = z - 9; loot(pi, [['med', lx, lz, y], ['can', x - 4 + 2, z - 10, y], [r2() < .5 ? 'ammo' : 'water', x + 29, z - 7, y + 1.05]]); }
  ch.needBatch = true;
}
// letrero verde de carretera: dos postes y la lámina (mira hacia +z girado ry)
function buildHSign(ch, pi) {
  const { x, z, ry } = pi, y = heightAt(x, z), c = Math.cos(ry), s = Math.sin(ry);
  for (const e of [-1, 1]) { const px = x + e * 3.6 * c, pz = z - e * 3.6 * s; add(ch, new THREE.CylinderGeometry(.14, .14, 6.4, 8), M.metal, px, y + 3.2, pz); ch.boxes.push(addBoxDyn(px - .2, px + .2, pz - .2, pz + .2, y + 6, y - 1)); }
  add(ch, new THREE.BoxGeometry(8.6, 2.3, .12), signMat(pi.text, '#1d5a32', '#ffffff', 512, 128, 'bold 40px sans-serif'), x, y + 5.3, z, ry, false);
  add(ch, new THREE.BoxGeometry(8.8, 2.5, .08), M.metal, x - s * .1, y + 5.3, z - c * .1, ry, false);
  ch.needBatch = true;
}
// espectacular: anuncio grande sobre una estructura de fierro
function buildBillboard(ch, pi) {
  const { x, z, ry } = pi, y = heightAt(x, z), c = Math.cos(ry), s = Math.sin(ry);
  for (const e of [-1, 1]) { const px = x + e * 4 * c, pz = z - e * 4 * s; add(ch, new THREE.BoxGeometry(.5, 9, .5), M.rust, px, y + 4.5, pz); ch.boxes.push(addBoxDyn(px - .3, px + .3, pz - .3, pz + .3, y + 9, y - 1)); }
  add(ch, new THREE.BoxGeometry(14, 5.2, .25), signMat(pi.text, pi.bg, pi.fg, 1024, 384, 'bold 60px sans-serif'), x, y + 11, z, ry, false);
  add(ch, new THREE.BoxGeometry(14.4, 5.6, .2), M.dark, x - s * .2, y + 11, z - c * .2, ry, false); add(ch, new THREE.BoxGeometry(14, .12, 1.2), M.metal, x + s * .5, y + 8.3, z + c * .5, ry, false);
  ch.needBatch = true;
}
// alcantarilla bajo el camino: tubos de concreto que asoman a los dos lados y barandas
function buildCulvert(ch, pi) {
  const rn = roadNear(pi.x, pi.z); if (!rn.s) return; const s = rn.s, dx = (s.bx - s.ax) / s.len, dz = (s.bz - s.az) / s.len, ry = Math.atan2(dx, dz), hw = s.r.w / 2, y = roadLevel(rn.x, rn.z);
  for (const e of [-1, 1]) { const px = rn.x + dz * e * (hw + 3), pz = rn.z - dx * e * (hw + 3);
    add(ch, new THREE.CylinderGeometry(1.1, 1.1, 2.4, 14, 1, true).rotateX(Math.PI / 2), M.conc, px, y - 1.5, pz, ry + Math.PI / 2);
    add(ch, new THREE.BoxGeometry(5, 1.2, .5), M.conc, rn.x + dz * e * (hw + 1.8), y - .9, rn.z - dx * e * (hw + 1.8), ry + Math.PI / 2);
    for (const k of [-1, 1]) { const bx = rn.x + dz * e * (hw + .6) + dx * k * 6, bz = rn.z - dx * e * (hw + .6) + dz * k * 6; add(ch, new THREE.BoxGeometry(.2, .8, 12), M.metal, rn.x + dz * e * (hw + .6), y + .55, rn.z - dx * e * (hw + .6), ry, false); add(ch, new THREE.BoxGeometry(.15, .9, .15), M.dark, bx, y + .3, bz); } }
  ch.needBatch = true;
}
function buildReten(ch, pi) {
  const T2 = townMats(), rn = roadNear(pi.x, pi.z), s = rn.s, dx = (s.bx - s.ax) / s.len, dz = (s.bz - s.az) / s.len, ry = Math.atan2(dx, dz), nx = dz, nz = -dx;
  const L = (a, c) => [rn.x + dx * a + nx * c, rn.z + dz * a + nz * c], y = roadLevel(rn.x, rn.z);
  for (const [a, c0, c1] of [[0, -4.8, -.6], [7, .6, 4.8], [-14, -4.8, -2]]) for (let c = c0; c <= c1; c += 1.4) { const [bx, bz] = L(a, c); add(ch, new THREE.BoxGeometry(1.3, .85, .6), M.conc, bx, y + .42, bz, ry + Math.PI / 2); obox(ch, bx, bz, ry + Math.PI / 2, 1.3, .6, y + .85, y - 1); }
  for (const side of [-1, 1]) if (!CA.costales(ch, ...L(-10.5, side * 8), ...L(12.5, side * 8), 1.1, heightAt)) for (let a = -10; a <= 12; a += 1.05) for (let lv = 0; lv < 3; lv++) { const [bx, bz] = L(a, side * 8); add(ch, new THREE.BoxGeometry(1, .34, .55), M.sand, bx, heightAt(bx, bz) + .17 + lv * .32, bz, ry + (lv % 2) * .05); }
  for (const side of [-1, 1]) { const [bx, bz] = L(1, side * 8); obox(ch, bx, bz, ry, 23, .6, heightAt(bx, bz) + 1, heightAt(bx, bz) - 1); }
  { const [sx, sz] = L(-20, 4); for (const e of [-1, 1]) add(ch, new THREE.BoxGeometry(.12, 2.4, .12), M.metal, sx + nx * e * 1.4, heightAt(sx, sz) + 1.2, sz + nz * e * 1.4); add(ch, new THREE.BoxGeometry(3.4, 1.1, .08), signMat('ALTO · RETÉN MILITAR', '#c0201a', '#ffffff', 512, 96, 'bold 44px sans-serif'), sx, heightAt(sx, sz) + 2.2, sz, ry + Math.PI, false); }
  { const [tx, tz] = L(3, 14), ty = heightAt(tx, tz); if (!CA.carpaG(ch, tx, ty, tz, ry, 5.4, 8.4)) add(ch, gable(5, 8, 2.8), M.olive2, tx, ty, tz, ry); for (let j = 0; j < 3; j++) add(ch, new THREE.BoxGeometry(.8, .4, 2), M.olive, ...rot(tx, tz, ry, -1.6 + j * 1.6, 0), ty + .2, ry, false); spot(ch, 'crate', ...L(6.5, 14), ty, 1.6); crates(ch, ...L(6, 16), ty, 3); spot(ch, 'radio', ...L(0, 14), ty, 1.4); add(ch, new THREE.BoxGeometry(1, .8, .6), M.dark, ...L(0, 14.6), ty + .4, ry); }
  { const [wx, wz] = L(-6, -13), wy = heightAt(wx, wz); if (CA.torre(ch, wx, wy, wz, ry)) ch.boxes.push(addBoxDyn(wx - 1.2, wx + 1.2, wz - 1.2, wz + 1.2, wy + 8, wy - 1)); else { for (const [a, b] of [[-1.3, -1.3], [1.3, -1.3], [-1.3, 1.3], [1.3, 1.3]]) add(ch, new THREE.BoxGeometry(.2, 4, .2), M.wood, wx + a, wy + 2, wz + b); add(ch, new THREE.BoxGeometry(3.2, .2, 3.2), M.wood, wx, wy + 4, wz); add(ch, new THREE.BoxGeometry(3.4, .2, 3.4), M.olive2, wx, wy + 6.2, wz); for (const [a, b, r2] of [[0, -1.5, 0], [0, 1.5, 0], [-1.5, 0, Math.PI / 2], [1.5, 0, Math.PI / 2]]) add(ch, new THREE.BoxGeometry(3, .9, .4), M.sand, wx + a, wy + 4.55, wz + b, r2); ch.boxes.push(addBoxDyn(wx - 1.5, wx + 1.5, wz - 1.5, wz + 1.5, wy + 4.1, wy + 3.8)); } }
  { const [cx2, cz2] = L(-4, 11); car(ch, cx2, cz2, ry + .3, false, { t: 'army', y: heightAt(cx2, cz2) }); }
  for (let i = 0; i < 3; i++) { const [bx, bz] = L(R(-8, 10), R(-5, 5)); add(ch, new THREE.CapsuleGeometry(.25, 1.2, 3, 8).rotateZ(Math.PI / 2), M.olive, bx, y + .25, bz, R(0, 6), false); spot(ch, 'soldier', bx, bz, y, 1.3); bloodFloor(ch, bx + R(-.6, .6), bz + R(-.6, .6), y, R(1, 1.6)); }
  for (let i = 0; i < 4; i++) hooks.spawn?.(...L(R(-12, 14), R(-6, 6)), true);
  loot(pi, [['ammo', ...L(2, 13), heightAt(...L(2, 13))], ['ammo', ...L(-2, -1), y], ['med', ...L(4, 15), heightAt(...L(4, 15))]]);
  ch.needBatch = true;
}
// helicóptero militar caído en el desierto, con la carga regada y el fuego
function buildHeli(ch, pi) {
  const { x, z } = pi, y = heightAt(x, z), g = new THREE.Group(), ol = M.olive;
  part(g, new THREE.CapsuleGeometry(1.15, 4.4, 4, 12).rotateX(Math.PI / 2), ol, 0, 1.3, 0); part(g, new THREE.SphereGeometry(1, 12, 8).scale(1, .8, 1.2), M.glass, 0, 1.55, 2.6);
  part(g, new THREE.CylinderGeometry(.32, .18, 6.2, 8).rotateX(Math.PI / 2), ol, 0, 1.7, -5.2, .12); part(g, new THREE.BoxGeometry(.14, 1.7, 1.1), ol, 0, 2.4, -8.1); part(g, new THREE.BoxGeometry(.05, 1.6, .18), M.dark, .2, 2.4, -8.2);
  for (const e of [-1, 1]) { part(g, new THREE.CylinderGeometry(.07, .07, 4.6, 6).rotateX(Math.PI / 2), M.dark, e * 1.1, .12, 0); for (const k of [-1.2, 1.2]) part(g, new THREE.BoxGeometry(.06, .7, .06), M.dark, e * 1, .45, k, 0, 0, e * .3); }
  part(g, new THREE.CylinderGeometry(.18, .18, .6, 8), M.dark, 0, 2.6, .2); for (const [a, b] of [[0, 0], [1.4, .3], [2.6, -.4]]) part(g, new THREE.BoxGeometry(.32, .05, 5.4), M.dark, Math.sin(a) * 2.6, 2.85, .2 + Math.cos(a) * 2.6, b, a, 0);
  if (CA.helicoptero(ch, x, y, z, .7, true)) g.traverse(o => o.geometry?.dispose()); else bake(ch, g, x, y + .55, z, .12, .7, .75); obox(ch, x, z, .7, 10, 3.2, y + 3, y - 1);
  for (let i = 0; i < 2; i++) { const bx = x + R(-9, 9), bz = z + R(-9, 9); add(ch, new THREE.BoxGeometry(.32, .05, 5.4), M.dark, bx, heightAt(bx, bz) + .05, bz, R(0, 6), false); }
  { const sc = add(ch, new THREE.CircleGeometry(7, 14).rotateX(-Math.PI / 2), M.burnt, x, y + .06, z, 0, false); sc.renderOrder = 1; }
  hooks.fire?.(x - 1, z + 1, y + 1.2, 1.3);
  for (let i = 0; i < 5; i++) { const bx = x + R(-10, 10), bz = z + R(-10, 10), by = heightAt(bx, bz); add(ch, new THREE.BoxGeometry(1, .7, .7), M.crate, bx, by + .35, bz, R(0, 6)); if (i < 2) spot(ch, 'crate', bx, bz, by, 1.4); }
  for (let i = 0; i < 2; i++) { const bx = x + R(-6, 6), bz = z + R(4, 9), by = heightAt(bx, bz); add(ch, new THREE.CapsuleGeometry(.25, 1.2, 3, 8).rotateZ(Math.PI / 2), M.olive, bx, by + .25, bz, R(0, 6), false); spot(ch, 'soldier', bx, bz, by, 1.3); }
  spot(ch, 'radio', x + 1.5, z + 2, y, 1.6); hooks.spawn?.(x + 12, z - 6, true); hooks.spawn?.(x - 10, z + 8, true);
  loot(pi, [['ammo', x + 4, z - 3], ['med', x - 3, z + 5], ['ammo', x + 6, z + 6]]);
  ch.needBatch = true;
}
// tren detenido: locomotora y vagones (furgón, tanque, tolva); el último se descarriló
function railcar(kind) {
  const M2 = p2Mats(), g = new THREE.Group(), L = kind === 'loco' ? 17 : 13;
  for (const e of [-1, 1]) { part(g, new THREE.BoxGeometry(2.2, .5, 2.8), M.dark, 0, .55, e * (L / 2 - 2.2)); for (const k of [-.75, .75]) for (const s of [-1, 1]) part(g, new THREE.CylinderGeometry(.45, .45, .15, 12).rotateZ(Math.PI / 2), M.dark, s * .72, .45, e * (L / 2 - 2.2) + k); }
  part(g, new THREE.BoxGeometry(2.8, .3, L), M.dark, 0, 1, 0);
  if (kind === 'loco') { part(g, new THREE.BoxGeometry(2.6, 2.4, 11), M2.loco, 0, 2.35, -2.5); part(g, new THREE.BoxGeometry(2.9, 3, 4), M2.loco, 0, 2.65, 5.2); part(g, new THREE.BoxGeometry(2.95, .5, 17), M2.locoB, 0, 1.4, 0); part(g, new THREE.BoxGeometry(2.6, .9, .06), M.glass, 0, 3.4, 7.22); for (const s of [-1, 1]) part(g, new THREE.BoxGeometry(.06, .8, 1.4), M.glass, s * 1.46, 3.3, 5.6); part(g, new THREE.CylinderGeometry(.25, .25, .6, 8), M.dark, 0, 3.8, -6); }
  else if (kind === 'box') { part(g, new THREE.BoxGeometry(2.9, 3, L), M2.boxcar, 0, 2.65, 0); part(g, new THREE.BoxGeometry(3, .15, L + .1), M.rust, 0, 4.2, 0); part(g, new THREE.BoxGeometry(.05, 2.4, 2.6), M.dark, 1.47, 2.4, 0); part(g, new THREE.BoxGeometry(.06, 2.5, 1.4), M2.boxcar, 1.55, 2.4, 2); }
  else if (kind === 'tank') { part(g, new THREE.CylinderGeometry(1.35, 1.35, L - 1, 16).rotateX(Math.PI / 2), M2.tank, 0, 2.55, 0); for (const e of [-1, 1]) part(g, new THREE.SphereGeometry(1.35, 14, 8, 0, 6.29, 0, 1.6).rotateX(e * Math.PI / 2), M2.tank, 0, 2.55, e * (L - 1) / 2); part(g, new THREE.CylinderGeometry(.4, .4, .4, 10), M2.tank, 0, 4, 0); }
  else { part(g, new THREE.BoxGeometry(2.9, 2.2, L), M.olive2, 0, 2.6, 0); for (const e of [-1, 0, 1]) part(g, new THREE.ConeGeometry(1.2, 1.2, 4).rotateX(Math.PI), M.olive2, 0, 1.1, e * 4); }
  return { g, L };
}
function buildTrain(ch, pi) {
  const s = roadNear(pi.x, pi.z).s, dx = (s.bx - s.ax) / s.len, dz = (s.bz - s.az) / s.len, ry = Math.atan2(dx, dz);
  let t = 0; const kinds = ['loco', 'box', 'tank', 'box', 'hopper', 'tank', 'box', 'tank'];
  kinds.forEach((k, i) => { const { g, L } = railcar(k); t += L / 2; const der = i === kinds.length - 1, cx = pi.x + dx * t + (der ? 3.2 : 0), cz = pi.z + dz * t, y = roadLevel(cx - (der ? 3.2 : 0), cz) + .42;
    bake(ch, g, cx, der ? heightAt(cx, cz) + .2 : y, cz, 0, ry + (der ? .18 : 0), der ? .38 : 0); obox(ch, cx, cz, ry + (der ? .18 : 0), L, 3, y + 4.2, y - 1);
    const sx = cx + Math.cos(ry) * 2.2, sz = cz - Math.sin(ry) * 2.2;
    if (k === 'box') spot(ch, 'boxes', sx, sz, null, 1.6); else if (k === 'tank') spot(ch, 'barrel', sx, sz, null, 1.6); else if (k === 'hopper') spot(ch, 'pile', sx, sz, null, 1.6); else { spot(ch, 'toolbox', sx, sz + 5, null, 1.4); spot(ch, 'radio', sx, sz + 3, null, 1.4); }
    t += L / 2 + 1.2; });
  for (let i = 0; i < 6; i++) { const bx = pi.x + R(4, 8), bz = pi.z + R(60, 110); add(ch, new THREE.BoxGeometry(R(.5, 1), R(.4, .8), R(.5, 1)), M.wood, bx, heightAt(bx, bz) + .3, bz, R(0, 6)); }
  hooks.corpse?.(pi.x + 4, pi.z + 10); hooks.spawn?.(pi.x - 6, pi.z + 30, false); hooks.spawn?.(pi.x + 6, pi.z + 70, false); hooks.spawn?.(pi.x - 5, pi.z + 100, false);
  loot(pi, [['can', pi.x + 3, pi.z + 25], ['water', pi.x - 3, pi.z + 60]]);
  ch.needBatch = true;
}
function buildStation(ch, pi) {
  const T2 = townMats(), { x, z } = pi, rl = roadLevel(2600, z);
  const b = townBld(ch, x + 2, z, 'w', { w: 10, d: 16, h: 4, wall: T2.walls[8], kind: 'shop', dw: 2, light: 15, sign: signMat('ESTACIÓN SAN ISIDRO', '#3a2a1a', '#f0e6c8', 512, 64, 'bold 38px sans-serif'), noTank: true });
  const { P, y, rs } = b; furnish(ch, P, rs, y, [['counter', 0, -3, [5, 1.1, .8], M.wood], ['desk', 3, -4.2, [1.4, .76, .7], M.wood], ['filing', -6, -4.3, [.5, 1.3, .6], M.metal]]);
  for (let i = 0; i < 3; i++) { const [sx, sz] = P(-5 + i * 4, 1.5); add(ch, new THREE.BoxGeometry(.5, .25, .7), pick([M.bag, M.blue, M.red]), sx, y + .13, sz, R(0, 6), false); spot(ch, 'suitcase', sx, sz, y, 1.2); }
  // andén con techito, bancas y reloj
  const py = rl + .9; add(ch, new THREE.BoxGeometry(6, py - heightAt(2606, z) + .6, 50), M.conc, 2606, (py + heightAt(2606, z) - .6) / 2, z); ch.boxes.push(addBoxDyn(2603, 2609, z - 25, z + 25, py, py - 2));
  add(ch, new THREE.BoxGeometry(.3, .02, 50), M.yellow, 2603.4, py + .01, z, 0, false);
  for (let k = -20; k <= 20; k += 8) { add(ch, new THREE.BoxGeometry(.18, 3.2, .18), M.metal, 2608, py + 1.6, z + k); ch.boxes.push(addBoxDyn(2607.85, 2608.15, z + k - .15, z + k + .15, py + 3.2, py)); }
  add(ch, new THREE.BoxGeometry(5, .15, 46), M.roof, 2606.5, py + 3.3, z, 0, false);
  for (const k of [-12, 4, 16]) { add(ch, new THREE.BoxGeometry(.5, .45, 2), M.wood, 2607.5, py + .3, z + k); add(ch, new THREE.BoxGeometry(.1, .5, 2), M.wood, 2607.8, py + .7, z + k); }
  add(ch, new THREE.CylinderGeometry(.4, .4, .1, 14).rotateZ(Math.PI / 2), M.white, 2607.9, py + 2.7, z, 0, false);
  { const tx = x + 4, tz = z + 18, ty = heightAt(tx, tz); for (const [a, c] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) add(ch, new THREE.BoxGeometry(.2, 6, .2), M.rust, tx + a * 1.4, ty + 3, tz + c * 1.4); add(ch, new THREE.CylinderGeometry(2, 2, 3, 14), M.rust, tx, ty + 7.5, tz); ch.boxes.push(addBoxDyn(tx - 1.6, tx + 1.6, tz - 1.6, tz + 1.6, ty + 9, ty - 1)); }
  hooks.spawn?.(2606, z - 10, false); hooks.spawn?.(...P(0, 0), false); loot(pi, [['water', ...P(2, 0), y], ['can', 2606, z + 8, py]]);
  ch.needBatch = true;
}
// pueblo pesquero: muelle, lanchas, palapa restaurante, sombrillas y faro (las casas son del tipo 'town')
function boat(ch, x, y, z, ry, roll, mat) { const M2 = p2Mats(); const m = add(ch, M2.boat.clone(), mat || pick([M2.boatA, M2.boatB, M2.boatC]), x, y, z, ry); m.rotation.z = roll; add(ch, new THREE.BoxGeometry(1.4, .08, .4), M.wood, x, y + .55, z, ry, false); ch.boxes.push(addBoxDyn(x - 1.3, x + 1.3, z - 1.3, z + 1.3, y + .7, y - 1)); }
function buildBay(ch, pi) {
  const M2 = p2Mats(), T2 = townMats(), { x, z } = pi;
  if (pi.k === 'muelle') {
    const cx = coastX(z), dy = 1.15, x0 = cx - 14, x1 = cx + 46;
    add(ch, new THREE.BoxGeometry(x1 - x0, .22, 3.2), M.wood, (x0 + x1) / 2, dy, z, 0); ch.boxes.push(addBoxDyn(x0, x1, z - 1.6, z + 1.6, dy + .11, dy - .5));
    add(ch, new THREE.BoxGeometry(10, .22, 6), M.wood, x1 - 5, dy, z + 4.6); ch.boxes.push(addBoxDyn(x1 - 10, x1, z + 1.6, z + 7.6, dy + .11, dy - .5));
    for (let xx = x0 + 2; xx <= x1; xx += 4) for (const e of [-1.5, 1.5]) add(ch, new THREE.CylinderGeometry(.14, .16, 6, 6), M.fence, xx, dy - 2.8, z + e, 0, false);
    { const sy = heightAt(x0 - .6, z); add(ch, new THREE.BoxGeometry(1.2, dy - sy + .3, 3), M.wood, x0 - .6, (dy + sy) / 2 - .1, z); ch.boxes.push(addBoxDyn(x0 - 1.2, x0, z - 1.5, z + 1.5, (dy + sy) / 2 + .1, sy - 1)); }
    boat(ch, x1 - 4, WATER_Y - .25, z + 9.5, Math.PI / 2 + .1, .04); boat(ch, x1 - 12, WATER_Y - .25, z - 3.2, Math.PI / 2 - .05, -.03);
    for (let i = 0; i < 4; i++) { const bx = cx - R(4, 14), bz = z + 12 + i * 7; boat(ch, bx, heightAt(bx, bz) + .05, bz, R(-.4, .4) + Math.PI / 2, R(-.25, .25)); if (i % 2) spot(ch, 'barrel', bx - 2.2, bz, null, 1.3); else spot(ch, 'boxes', bx - 2.2, bz, null, 1.3); add(ch, new THREE.CylinderGeometry(.3, .3, .9, 12).translate(0, .45, 0), M.blue, bx - 2.4, heightAt(bx - 2.4, bz), bz); }
    for (let i = 0; i < 6; i++) add(ch, new THREE.BoxGeometry(.7, .35, .5), pick([M.blue, M.white, M.yellow]), x0 + R(2, 20), dy + .28, z + R(-1.2, 1.2), R(0, 6), false);
    spot(ch, 'boxes', x0 + 12, z + 1, dy + .1, 1.4); hooks.spawn?.(cx - 10, z + 20, false); loot(pi, [['water', x0 + 6, z, dy + .1], ['can', x1 - 6, z + 4, dy + .1]]);
  } else if (pi.k === 'palapas') {
    const y = heightAt(x, z) + .1; add(ch, new THREE.BoxGeometry(14, .3, 12), M.conc, x, y - .05, z);
    for (const [a, b] of [[-6, -5], [6, -5], [-6, 5], [6, 5], [0, -5], [0, 5]]) { add(ch, new THREE.CylinderGeometry(.16, .2, 3.4, 7), M.fence, x + a, y + 1.7, z + b); ch.boxes.push(addBoxDyn(x + a - .2, x + a + .2, z + b - .2, z + b + .2, y + 3.4, y - 1)); }
    add(ch, new THREE.ConeGeometry(10.5, 3.6, 4), M.hay, x, y + 5.1, z, Math.PI / 4);
    for (let i = 0; i < 4; i++) { const tx = x - 3 + (i % 2) * 6, tz = z - 2.5 + Math.floor(i / 2) * 5; add(ch, new THREE.CylinderGeometry(.7, .7, .06, 12), M.white, tx, y + .76, tz, 0, false); add(ch, new THREE.CylinderGeometry(.06, .06, .76, 6), M.white, tx, y + .38, tz, 0, false); for (const e of [-1, 1]) add(ch, new THREE.BoxGeometry(.45, .45, .45), M.white, tx + e * 1, y + .22, tz + R(-.3, .3), R(-.5, .5)); }
    add(ch, new THREE.BoxGeometry(1, 1.1, 6), M.wood, x - 6.3, y + .55, z); ch.boxes.push(addBoxDyn(x - 6.8, x - 5.8, z - 3, z + 3, y + 1.1, y - 1)); spot(ch, 'kitchen', x - 5.4, z - 1.5, y, 1.4); spot(ch, 'shopFridge', x - 5.4, z + 2, y, 1.3);
    for (let i = 0; i < 5; i++) { const ux = coastX(z + 20 + i * 9) - 8 - R(0, 6), uz = z + 20 + i * 9, uy = heightAt(ux, uz); add(ch, new THREE.CylinderGeometry(.07, .07, 2.6, 6), M.fence, ux, uy + 1.3, uz, 0, false); add(ch, new THREE.ConeGeometry(1.8, .9, 8), M.hay, ux, uy + 2.7, uz); add(ch, new THREE.BoxGeometry(.7, .2, 1.8), pick([M.blue, M.white, M.redbox]), ux + 1.4, uy + .2, uz, R(-.3, .3), false); }
    hooks.spawn?.(x + 3, z + 2, false); hooks.corpse?.(x + 2, z - 8); loot(pi, [['water', x - 5, z - 3, y], ['can', x + 3, z + 2.5, y + .78]]);
  } else if (pi.k === 'faro') {
    const y = heightAt(x, z), H = 18;
    add(ch, new THREE.CylinderGeometry(3.6, 3.9, 1, 14), T2.stone, x, y + .3, z); add(ch, new THREE.CylinderGeometry(1.4, 2.2, H, 16), M2.light, x, y + .8 + H / 2, z); ch.boxes.push(addBoxDyn(x - 2.2, x + 2.2, z - 2.2, z + 2.2, y + H + 1, y - 1));
    add(ch, new THREE.CylinderGeometry(2.3, 2.3, .3, 16), M.dark, x, y + H + .9, z); add(ch, new THREE.TorusGeometry(2.2, .05, 4, 20).rotateX(Math.PI / 2), M.dark, x, y + H + 1.9, z, 0, false);
    add(ch, new THREE.CylinderGeometry(1.1, 1.1, 1.8, 12), M.glass, x, y + H + 2, z, 0, false); add(ch, new THREE.SphereGeometry(.55, 10, 8), M.lamp, x, y + H + 2, z, 0, false); add(ch, new THREE.ConeGeometry(1.4, 1.3, 12), M.redbox, x, y + H + 3.55, z);
    add(ch, new THREE.BoxGeometry(.1, 2.2, 1.1), M.dark, x - 2.05, y + 1.9, z, 0, false);
    for (let i = 0; i < 9; i++) { const a = rr() * 6.3, r2 = R(5, 11), bx = x + Math.cos(a) * r2, bz = z + Math.sin(a) * r2, s = R(.8, 2.2); add(ch, TG.rock.clone().scale(s, s * .7, s), rockMat, bx, heightAt(bx, bz) + s * .2, bz, R(0, 6)); }
    const b = townBld(ch, x - 16, z, 'e', { w: 8, d: 9, h: 3, wall: T2.white, door: -2 }); furnish(ch, b.P, b.rs, b.y, [['radio', 2.5, -3.6, [1.4, .9, .5], M.dark], ['desk', -2, -3.4, [1.4, .76, .7], M.wood], ['night', -3, 1.6, [.45, .5, .4], M.wood], [null, -2.6, .4, [1.6, .5, 2], M.sheet], ['kitchen', 2.4, 3.4, [2, .9, .6], M.wood]]);
    hooks.spawn?.(x - 14, z + 1, false); loot(pi, [['med', ...b.P(0, 0), b.y], ['ammo', ...b.P(1, -2), b.y]]);
  }
  ch.needBatch = true;
}
export function drawMapVectors(g, u) {
  g.lineCap = 'round'; g.lineJoin = 'round';
  for (const r of ROADS) { if (r.rail) { g.strokeStyle = '#3a3430'; g.lineWidth = Math.max(3, 1.6 * u); g.setLineDash([]); g.beginPath(); r.pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.stroke(); g.strokeStyle = '#d8d0c0'; g.lineWidth = Math.max(1.2, .6 * u); g.setLineDash([Math.max(6, 3 * u), Math.max(6, 3 * u)]); g.stroke(); g.setLineDash([]); continue; } g.strokeStyle = r.dirt ? '#8a7458' : '#2e2f30'; g.lineWidth = Math.max((r.w || 8) * (r.dirt ? .8 : 1), (r.dirt ? 1.3 : 2.2) * u); g.beginPath(); r.pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.stroke(); }
  g.fillStyle = '#3a3b3c'; g.fillRect(AIR.x - AIR.len / 2, AIR.z - AIR.w / 2, AIR.len, Math.max(AIR.w, 2 * u));
  g.strokeStyle = '#c9c49a'; g.lineWidth = 1.2 * u; g.strokeRect(BASE.x - BASE.w / 2, BASE.z - BASE.d / 2, BASE.w, BASE.d);
  g.fillStyle = '#8a2a1e'; for (const p of POIS) if (p.type === 'farm') g.fillRect(p.x - Math.max(10, 2 * u), p.z - Math.max(10, 2 * u), Math.max(20, 4 * u), Math.max(20, 4 * u));
  // pueblo y hospital: cada edificio como una manzanita
  for (const p of POIS) { if (p.type !== 'town' || p.k === 'entrada') continue; const [w, d] = p.k === 'plaza' ? [44, 44] : p.k === 'iglesia' ? [26, 18] : p.k === 'casa' ? [9, 8] : [13, 12]; g.fillStyle = p.k === 'plaza' ? '#9a9080' : p.k === 'iglesia' ? '#e8dcb8' : '#6e5646'; g.fillRect(p.x - Math.max(w, 1.5 * u) / 2, p.z - Math.max(d, 1.5 * u) / 2, Math.max(w, 1.5 * u), Math.max(d, 1.5 * u)); }
  g.fillStyle = '#cfc6b4'; g.fillRect(MALL.x - MALL.w / 2, MALL.z - MALL.d / 2, MALL.w, MALL.d); g.fillRect(CINE.x - CINE.w / 2, CINE.z - CINE.d / 2, CINE.w, CINE.d); g.fillRect(STATION.x - 3, STATION.z - 8, 10, 16);
  MT.drawMap(g, u);
  g.fillStyle = '#e8ece8'; g.fillRect(HOSP.x - HOSP.w / 2, HOSP.z - HOSP.d / 2, HOSP.w, HOSP.d); g.fillStyle = '#c0201a'; g.fillRect(HOSP.x - 1.2 * u, HOSP.z - .4 * u, 2.4 * u, .8 * u); g.fillRect(HOSP.x - .4 * u, HOSP.z - 1.2 * u, .8 * u, 2.4 * u);
}
export const LABELS = [
  ['Ciudad', 0, 0], ['Granjas del Sur', 100, 1900], ['Bosque Viejo', -2100, -250], ['Lago Azul', LAKE.x, LAKE.z], ['Río Claro', 1330, 1300],
  ['Sierra Norte', 300, -2350], ['Base militar', BASE.x, BASE.z - 140], ['Aeropuerto', AIR.x, AIR.z - 70],
  ['San Isidro', TOWN.x, TOWN.z0 - 40], ['Desierto', 2620, 1250],
  ['Plaza Las Fuentes', MALL.x - 40, MALL.z + 70], [BAY.name, coastX(1960) - 70, 1960 - 120], ['Mar', 2950, 900],
  ['Nueva Aurora', -2131, 1000], ['Parque Central', MT.PARK.fx, MT.PARK.fz], ['Periférico', 0, -1125],
];

export function _dbg() { return { farMesh, farTrees, chunks, waterGroup, citySil, animals, birds }; }
// piezas del terreno que usa Nueva Aurora (metro.js)
MT.setup({ heightAt, hollow, furnish, spot, cottage, crates, bloodFloor, batch, M, get hooks() { return hooks; } });
