// Nueva Aurora: la gran ciudad del suroeste (tipo metrópoli): avenidas largas de norte a sur, calles cortas,
// la Gran Vía en diagonal, el Parque Central, rascacielos al sur, edificios de departamentos, casas de ladrillo
// con escalinata, colonias de casas alrededor, estatuas y el Bastión de los sobrevivientes.
// Se construye por cuadros (los mismos de 160 m del terreno) y todo se junta en pocas mallas por cuadro.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { canvasTex, addBoxDyn } from './util.js';
import * as TX from './tex.js';
import * as V from './vehicles.js';
import * as MU from './mundo.js';
import * as PI from './piel.js';
import * as CA from './campo.js';

// ---------------------------------------------------------------- trazo
export const MET = { x0: -2680, x1: -1580, z0: 780, z1: 2720, name: 'Nueva Aurora' };
export const AVE = [-2680, -2558, -2436, -2314, -2192, -2070, -1948, -1826, -1704, -1580];
export const NS = 30, STEP = (MET.z1 - MET.z0) / NS;
export const STR = Array.from({ length: NS + 1 }, (_, j) => MET.z0 + j * STEP);
export const AW = 18, SW = 12, WALK = 4.5;
export const PK = { x0: AVE[3] + AW / 2, x1: AVE[6] - AW / 2, z0: STR[8] + SW / 2, z1: STR[17] - SW / 2 }; // Parque Central
export const CIRC = { x: AVE[6], z: STR[17], r: 9 }; // glorieta con la Columna de los Fundadores
export const GV = { ax: -1640, az: MET.z1 + SW / 2, bx: AVE[6], bz: STR[17], w: 16 }; // la Gran Vía (diagonal)
export const LUM = { x: AVE[7], z: 0 }; // Plaza Luminosa (donde la Gran Vía cruza la Avenida 8)
{ const t = (AVE[7] - GV.ax) / (GV.bx - GV.ax); LUM.z = GV.az + (GV.bz - GV.az) * t; }
export const AUR = { x: -2131, z: 2835 }; // Plaza de la Aurora (al sur) con la estatua de la Dama de la Aurora
export const SUBS = { w: -2765, n: 700, e: -1515 }; // calles de las colonias de casas (oeste, norte y este)
export const AREA = { x0: -2840, x1: -1445, z0: 630, z1: 2935 }; // todo lo de la ciudad (con colonias y plaza)
export const BASTION = { i: 2, j: 9 };
const SPECIAL = { '4,19': 'tower', '6,21': 'station', '2,12': 'cathedral', '7,6': 'hospital', '1,4': 'police', '6,3': 'fire', '3,3': 'school', '6,12': 'museum', '5,5': 'market', '2,9': 'bastion',
  '0,0': 'houses', '0,1': 'houses', '8,1': 'houses', '8,2': 'houses', '4,6': 'houses' };
const GVL = Math.hypot(GV.bx - GV.ax, GV.bz - GV.az), GVD = [(GV.bx - GV.ax) / GVL, (GV.bz - GV.az) / GVL];
export function gvDist(x, z) { const px = x - GV.ax, pz = z - GV.az; const t = Math.max(0, Math.min(GVL, px * GVD[0] + pz * GVD[1])); return Math.hypot(px - GVD[0] * t, pz - GVD[1] * t); }
export const inGrid = (x, z, m = 0) => x > MET.x0 - AW / 2 - m && x < MET.x1 + AW / 2 + m && z > MET.z0 - SW / 2 - m && z < MET.z1 + SW / 2 + m;
export const inArea = (x, z, m = 0) => x > AREA.x0 - m && x < AREA.x1 + m && z > AREA.z0 - m && z < AREA.z1 + m;
export const inPark = (x, z, m = 0) => x > PK.x0 - m && x < PK.x1 + m && z > PK.z0 - m && z < PK.z1 + m;
export const inAurora = (x, z) => Math.abs(x - AUR.x) < 125 && z > MET.z1 + SW / 2 && z < 2928;
const parkBlock = (i, j) => i >= 3 && i <= 5 && j >= 8 && j <= 16;
function idx(arr, v) { let lo = 0, hi = arr.length - 2; if (v < arr[0] || v > arr[arr.length - 1]) return -1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (arr[m] <= v) lo = m; else hi = m - 1; } return lo; }
// manzana (i, j) que contiene el punto (sin contar calles); null si está en la calle
export function blockAt(x, z) {
  const i = idx(AVE, x), j = idx(STR, z); if (i < 0 || j < 0) return null;
  if (x < AVE[i] + AW / 2 || x > AVE[i + 1] - AW / 2 || z < STR[j] + SW / 2 || z > STR[j + 1] - SW / 2) return null;
  return { i, j };
}
// alto de la banqueta (las manzanas y el parque están 18 cm arriba de la calle)
export function curb(x, z) {
  if (!inGrid(x, z)) return 0;
  if (inPark(x, z)) return .18;
  if (gvDist(x, z) < GV.w / 2) return 0;
  return blockAt(x, z) ? .18 : 0;
}
// ¿se puede caminar al aire libre aquí? (para los perros callejeros y las apariciones)
export function onStreet(x, z) { return inGrid(x, z) && !blockAt(x, z); }
export function zone(x, z) {
  if (inPark(x, z, 4)) return 'Parque Central';
  if (inAurora(x, z)) return 'Plaza de la Aurora';
  if (inGrid(x, z, 6)) { const b = BLD_AT(x, z); if (b?.name) return b.name; const j = idx(STR, Math.min(Math.max(z, STR[0]), STR[NS] - .01)); return j >= 23 ? 'Distrito Financiero' : j >= 17 ? 'Centro de Nueva Aurora' : j >= 8 ? 'Nueva Aurora' : 'Barrio Alto'; }
  if (inArea(x, z)) return x < MET.x0 ? 'Colonia Los Álamos' : z < MET.z0 ? 'Colonia Las Lomas' : x > MET.x1 ? 'Colonia El Mirador' : 'Nueva Aurora';
  return null;
}
export function danger(x, z) {
  const b = blockAt(x, z); if (b && b.i === BASTION.i && b.j === BASTION.j) return { kind: null, mult: .25 };
  if (inPark(x, z)) return { kind: null, mult: 1.15 };
  if (inGrid(x, z, 10)) { const j = idx(STR, Math.min(Math.max(z, STR[0]), STR[NS] - .01)); return { kind: null, mult: j >= 17 ? 1.55 : 1.35 }; }
  return { kind: null, mult: 1 };
}
const NAMES = { tower: 'Torre Aurora', station: 'Estación Central', cathedral: 'Catedral de San Gabriel', hospital: 'Hospital Metropolitano', police: 'Comisaría del Distrito 4', fire: 'Estación de Bomberos 12',
  school: 'Escuela Primaria Aurora', museum: 'Museo de la Ciudad', market: 'Supermercado La Canasta', bastion: 'El Bastión (sobrevivientes)' };
// el centro de la manzana de un lugar especial (para las misiones)
export function placeOf(kind) { for (const k in SPECIAL) if (SPECIAL[k] === kind) { const [i, j] = k.split(',').map(Number); return { x: (AVE[i] + AVE[i + 1]) / 2, z: (STR[j] + STR[j + 1]) / 2, name: NAMES[kind] }; } return null; }
function BLD_AT(x, z) {
  if (Math.hypot(x - LUM.x, z - LUM.z) < 50) return { name: 'Plaza Luminosa' };
  if (Math.hypot(x - CIRC.x, z - CIRC.z) < 30) return { name: 'Glorieta de los Fundadores' };
  const b = blockAt(x, z) || blockAt(x + 8, z) || blockAt(x - 8, z) || blockAt(x, z + 6) || blockAt(x, z - 6); if (!b) return null;
  const k = SPECIAL[b.i + ',' + b.j]; return k && NAMES[k] ? { name: NAMES[k] } : null;
}

// ---------------------------------------------------------------- utilidades
function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const _c = new THREE.Color();
const hex = h => { _c.set(h); return [_c.r, _c.g, _c.b]; };

// ---------------------------------------------------------------- texturas: atlas de fachadas (4 × 4 celdas)
// cada celda es un pedazo de fachada que se repite; CELL[i] = metros que cubre (ancho, alto)
const CELL = [[12, 21.6], [12, 21.6], [12, 21.6], [14, 18], [14, 18], [12, 20], [13, 15], [13, 15], [8, 14.4], [13, 15], [14, 18], [12, 16], [9, 4.6], [9, 4.6], [9, 4.6], [16, 16]];
export const FC = { GLASS: 0, GLASS2: 1, GLASS3: 2, OFFICE: 3, OFFICE2: 4, DECO: 5, BRICK: 6, BRICK2: 7, BROWN: 8, YBRICK: 9, MODERN: 10, STONE: 11, STORE: 12, STORE2: 13, LOBBY: 14, BLANK: 15 };
let ATLAS = null;
function speck(g, x, y, w, h, n, cols, a, s = 2, r) { for (let i = 0; i < n; i++) { g.globalAlpha = a * r(); g.fillStyle = cols[Math.floor(r() * cols.length)]; g.fillRect(x + r() * w, y + r() * h, 1 + r() * s, 1 + r() * s); } g.globalAlpha = 1; }
function glassGrad(g, x, y, w, h, tone) { const gr = g.createLinearGradient(x, y, x + w * .4, y + h); const T = tone || ['#8b9292', '#575e5f', '#2d3233', '#151819']; T.forEach((c, i) => gr.addColorStop(i / (T.length - 1), c)); return gr; }
function drawCell(g, k, S, r) {
  const W = S, H = S;
  const win = (o) => { // rejilla de ventanas genérica
    const cw = W / o.cols, rh = H / o.rows;
    g.fillStyle = o.wall; g.fillRect(0, 0, W, H); speck(g, 0, 0, W, H, 2200, o.speck || ['#000', '#fff'], .08, 2, r);
    if (o.brick) { g.fillStyle = 'rgba(30,18,12,.28)'; for (let y = 0; y < H; y += 4) { g.fillRect(0, y, W, 1); for (let x = (y / 4) % 2 ? 0 : 5; x < W; x += 10) g.fillRect(x, y, 1, 4); } }
    for (let row = 0; row < o.rows; row++) for (let c = 0; c < o.cols; c++) {
      const x = c * cw + cw * (1 - o.ww) / 2, y = row * rh + rh * (1 - o.wh) * .45, w = cw * o.ww, h = rh * o.wh;
      if (o.frame) { g.fillStyle = o.frame; g.fillRect(x - 2, y - 2, w + 4, h + 4); }
      const st = r(); g.fillStyle = st < .07 ? '#2a2016' : st < .12 ? '#8a7a5a' : glassGrad(g, x, y, w, h, o.tone);
      g.fillRect(x, y, w, h);
      if (st < .07) { g.strokeStyle = 'rgba(160,120,70,.8)'; g.lineWidth = 2; for (let b = 0; b < 3; b++) { g.beginPath(); g.moveTo(x, y + h * (b + .5) / 3); g.lineTo(x + w, y + h * (b + .5) / 3 + r() * 4 - 2); g.stroke(); } } // tapiada
      else if (st > .9) { g.fillStyle = 'rgba(10,10,12,.85)'; g.beginPath(); g.moveTo(x + w * r(), y); g.lineTo(x + w, y + h * r()); g.lineTo(x + w * r(), y + h); g.fill(); } // rota
      if (o.mull) { g.fillStyle = o.mull; g.fillRect(x + w / 2 - 1, y, 2, h); g.fillRect(x, y + h * .35, w, 2); }
      if (o.sill) { g.fillStyle = o.sill; g.fillRect(x - 3, y + h, w + 6, 4); if (o.lintel) g.fillRect(x - 3, y - 5, w + 6, 4); }
      if (o.ac && r() < .18) { g.fillStyle = '#9a9a94'; g.fillRect(x + w * .2, y + h * .62, w * .6, h * .3); g.fillStyle = '#5a5a56'; for (let q = 0; q < 4; q++) g.fillRect(x + w * .24, y + h * (.66 + q * .06), w * .52, 1); }
    }
    if (o.slab) { g.fillStyle = o.slab; for (let row = 0; row < o.rows; row++) g.fillRect(0, row * rh, W, rh * .1); }
    if (o.piers) { g.fillStyle = o.piers; for (let c = 0; c <= o.cols; c++) g.fillRect(c * cw - cw * .09, 0, cw * .18, H); }
    // escurrimientos y mugre
    for (let i = 0; i < 14; i++) { const x = r() * W, y = r() * H * .6, l = 20 + r() * 90; const gr = g.createLinearGradient(0, y, 0, y + l); gr.addColorStop(0, 'rgba(40,34,26,.22)'); gr.addColorStop(1, 'rgba(40,34,26,0)'); g.fillStyle = gr; g.fillRect(x, y, 2 + r() * 5, l); }
  };
  const store = (o) => { // planta baja con locales: franja de letrero, vitrinas y puerta
    g.fillStyle = o.wall; g.fillRect(0, 0, W, H); speck(g, 0, 0, W, H, 1500, ['#000', '#fff'], .1, 2, r);
    if (o.brick) { g.fillStyle = 'rgba(30,18,12,.3)'; for (let y = 0; y < H; y += 5) g.fillRect(0, y, W, 1); }
    const n = o.n || 2, cw = W / n;
    for (let s = 0; s < n; s++) {
      const x = s * cw;
      g.fillStyle = o.band || '#2a2a2a'; g.fillRect(x + 6, H * .1, cw - 12, H * .16);
      g.fillStyle = o.glassTone ? glassGrad(g, x, 0, cw, H, o.glassTone) : glassGrad(g, x + 8, H * .32, cw - 16, H * .62); g.fillRect(x + 8, H * .32, cw - 16, H * .6);
      g.fillStyle = '#1a1a1a'; g.fillRect(x + cw * .62, H * .34, cw * .2, H * .62); g.fillStyle = '#3a3a38'; g.fillRect(x + cw * .64, H * .37, cw * .16, H * .58); // puerta
      g.fillStyle = 'rgba(20,20,20,.55)'; for (let b = 0; b < 4; b++) g.fillRect(x + 8 + (cw - 16) * b / 4, H * .32, 2, H * .6); // marcos
      if (r() < .4) { g.strokeStyle = 'rgba(60,60,60,.85)'; g.lineWidth = 1.5; for (let q = 0; q < 14; q++) { g.beginPath(); g.moveTo(x + 8, H * .32 + q * H * .045); g.lineTo(x + cw - 8, H * .32 + q * H * .045); g.stroke(); } } // cortina metálica
      for (let q = 0; q < 3; q++) { g.fillStyle = `rgba(${[200, 40, 40][q]},${[60, 160, 90][q]},${[40, 200, 160][q]},.5)`; g.fillRect(x + 20 + r() * (cw - 60), H * .5 + r() * H * .3, 12 + r() * 14, 2 + r() * 3); } // grafiti
    }
  };
  switch (k) {
    case 0: win({ wall: '#2e3a44', cols: 4, rows: 6, ww: .94, wh: .82, tone: ['#b7cad8', '#7e99ad', '#3e5568', '#1d2a35'], slab: '#26303a', mull: 'rgba(30,40,50,.6)' }); break;
    case 1: win({ wall: '#24332e', cols: 4, rows: 6, ww: .94, wh: .82, tone: ['#a8c8bc', '#6c9284', '#345448', '#17241f'], slab: '#1f2c27' }); break;
    case 2: win({ wall: '#3a2e24', cols: 4, rows: 6, ww: .9, wh: .78, tone: ['#c8b496', '#8a7356', '#4a3a2a', '#221a12'], slab: '#30261c', piers: '#2c231a' }); break;
    case 3: win({ wall: '#b8b0a2', cols: 4, rows: 5, ww: .92, wh: .5, tone: ['#8fa3b2', '#5a6f80', '#2c3a46'], slab: null, speck: ['#000', '#fff', '#8a7a6a'] }); break;
    case 4: win({ wall: '#d6d3cc', cols: 4, rows: 5, ww: .7, wh: .62, frame: '#9a968e', tone: ['#9ab0be', '#5e7686', '#2e3c48'] }); break;
    case 5: win({ wall: '#c8b48e', cols: 4, rows: 5, ww: .5, wh: .7, tone: ['#8a9aa6', '#4e5e6a', '#232c34'], piers: '#b49e76', speck: ['#000', '#fff', '#6a5030'] }); break;
    case 6: win({ wall: '#8a4632', cols: 4, rows: 5, ww: .42, wh: .6, brick: true, sill: '#c8beb0', lintel: true, ac: true, tone: ['#8a9aa2', '#4a5860', '#20282e'] }); break;
    case 7: win({ wall: '#6a3e2c', cols: 4, rows: 5, ww: .44, wh: .6, brick: true, sill: '#b8ae9c', ac: true, tone: ['#7e8c94', '#3e4a52', '#1a2026'] }); break;
    case 8: win({ wall: '#6e4a36', cols: 3, rows: 4, ww: .46, wh: .58, sill: '#8a6a52', lintel: true, frame: '#3a2a20', tone: ['#7a8890', '#3a464e', '#181e22'], speck: ['#000', '#9a7a5a'] }); break;
    case 9: win({ wall: '#cdb57a', cols: 4, rows: 5, ww: .42, wh: .6, brick: true, sill: '#e0d6c0', ac: true, tone: ['#8a9aa2', '#4a5860', '#20282e'] }); break;
    case 10: win({ wall: '#9ea2a4', cols: 4, rows: 6, ww: .8, wh: .62, slab: '#d0d2d0', tone: ['#a0b4c0', '#5e7482', '#2a3640'], mull: 'rgba(40,40,40,.5)' }); break;
    case 11: win({ wall: '#d8cdb4', cols: 4, rows: 4, ww: .4, wh: .66, frame: '#bfb294', sill: '#e8e0cc', lintel: true, tone: ['#8a98a2', '#4a5660', '#1e252b'], speck: ['#000', '#fff', '#8a7a5a'] }); break;
    case 12: store({ wall: '#3a3532', band: '#1e3a5a' }); break;
    case 13: store({ wall: '#7a4030', brick: true, band: '#5a1a14' }); break;
    case 14: store({ wall: '#2a2826', band: '#c8b890', n: 1, glassTone: ['#9aa09f', '#5f6766', '#2a2f30'] }); break;
    case 15: { g.fillStyle = '#7e4634'; g.fillRect(0, 0, W, H); g.fillStyle = 'rgba(30,18,12,.3)'; for (let y = 0; y < H; y += 3) { g.fillRect(0, y, W, 1); for (let x = (y / 3) % 2 ? 0 : 4; x < W; x += 8) g.fillRect(x, y, 1, 3); }
      g.globalAlpha = .28; g.fillStyle = '#e8dcc0'; g.fillRect(W * .12, H * .15, W * .76, H * .42); g.fillStyle = '#8a2018'; g.font = `bold ${S * .09}px serif`; g.textAlign = 'center'; g.fillText('CAFÉ', W / 2, H * .32); g.fillText('EL FARO', W / 2, H * .47); g.globalAlpha = 1;
      speck(g, 0, 0, W, H, 2500, ['#000', '#c08060'], .12, 2, r); break; }
  }
}
function atlas() {
  if (ATLAS) return ATLAS;
  const S = PI.LADO, r = mulberry(4242);
  const tex = canvasTex(S * 4, S * 4, (g) => { for (let k = 0; k < 16; k++) { g.save(); g.translate((k % 4) * S, Math.floor(k / 4) * S); g.beginPath(); g.rect(0, 0, S, S); g.clip(); drawCell(g, k, S, r); g.restore(); } });
  tex.anisotropy = 4;
  PI.aurora(tex); const mat = new THREE.MeshLambertMaterial({ map: tex, vertexColors: true });
  mat.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 cell;\nvarying vec4 vCell;').replace('#include <uv_vertex>', '#include <uv_vertex>\nvCell = cell;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vCell;').replace('#include <map_fragment>',
      '#ifdef USE_MAP\nvec2 cuv = vCell.xy + (fract(vMapUv) * .96 + .02) * vCell.zw;\nvec4 sampledDiffuseColor = textureGrad(map, cuv, dFdx(vMapUv) * vCell.zw, dFdy(vMapUv) * vCell.zw);\ndiffuseColor *= sampledDiffuseColor;\n#endif');
  };
  mat.customProgramCacheKey = () => 'metroFacade';
  ATLAS = { tex, mat }; return ATLAS;
}
// la celda k en coordenadas de textura (y de canvas hacia abajo = v hacia arriba con flipY)
const cellUV = k => [(k % 4) / 4, 1 - (Math.floor(k / 4) + 1) / 4, .25, .25];

// letreros y anuncios (un atlas de 8 × 16 letreros de 256 × 64 y 8 anuncios grandes)
const SIGN_T = ['FARMACIA', 'DELI 24 H', 'LAVANDERÍA', 'PIZZERÍA', 'CAFÉ', 'FERRETERÍA', 'BANCO DEL VALLE', 'HOTEL CENTRAL', 'BAR LA ESQUINA', 'TINTORERÍA', 'ÓPTICA', 'LIBRERÍA', 'PANADERÍA', 'ABARROTES', 'ELECTRÓNICA', 'ROPA', 'ZAPATERÍA', 'ARMERÍA', 'JOYERÍA', 'TACOS', 'SUSHI', 'GIMNASIO', 'FLORERÍA', 'PAPELERÍA',
  'METRO', 'ALTO', 'Av. 1', 'Av. 2', 'Av. 3', 'Av. 4', 'Av. 5', 'Av. 6', 'Av. 7', 'Av. 8', 'Av. 9', 'Av. 10', 'GRAN VÍA', 'HOSPITAL METROPOLITANO', 'COMISARÍA', 'BOMBEROS 12', 'ESCUELA PRIMARIA AURORA', 'MUSEO DE LA CIUDAD', 'SUPERMERCADO LA CANASTA', 'ESTACIÓN CENTRAL', 'TORRE AURORA', 'EL BASTIÓN', 'MOTEL EL DESCANSO', 'NUEVA AURORA'];
const ADS = [['BURBUJA', 'el refresco de la ciudad', '#d8262a', '#fff'], ['NOVA X', 'el teléfono que lo hace todo', '#121a2a', '#7fd8ff'], ['AEROLÍNEAS CÓNDOR', 'vuela más lejos', '#1d4a8a', '#ffd040'], ['PIZZA DON CHUY', 'llega caliente o es gratis', '#f0c020', '#8a1a10'],
  ['LUNA', 'perfume', '#2a1830', '#f0d0ff'], ['CANAL 9 NOTICIAS', 'la verdad a tiempo', '#c01818', '#fff'], ['BANCO DEL VALLE', 'tu futuro seguro', '#0e5a3a', '#e8f0e0'], ['CINE ESTRELLA', 'estreno este viernes', '#101010', '#ffcc33']];
let SIGNS = null;
function signs() {
  if (SIGNS) return SIGNS;
  const tex = canvasTex(2048, 1024, (g) => {
    const r = mulberry(77);
    SIGN_T.forEach((t, i) => { const x = (i % 8) * 256, y = Math.floor(i / 8) * 64; const green = i >= 26 && i <= 36; const bg = green ? '#1d5a32' : ['#1e3a5a', '#7a1a14', '#e8e0c8', '#204a2a', '#2a2a2a', '#c89a20'][i % 6]; const fg = green ? '#fff' : bg === '#e8e0c8' || bg === '#c89a20' ? '#2a1a10' : '#f4efe0';
      g.fillStyle = bg; g.fillRect(x, y, 256, 64); g.fillStyle = fg; g.font = `bold ${t.length > 16 ? 22 : 34}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, x + 128, y + 33); speck(g, x, y, 256, 64, 300, ['#000', '#6a4030'], .2, 2, r); });
    ADS.forEach(([a, b, bg, fg], i) => { const x = (i % 4) * 512, y = 384 + Math.floor(i / 4) * 256; const gr = g.createLinearGradient(x, y, x + 512, y + 256); gr.addColorStop(0, bg); gr.addColorStop(1, '#000'); g.fillStyle = gr; g.fillRect(x, y, 512, 256);
      g.fillStyle = fg; g.font = `bold ${a.length > 12 ? 54 : 84}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(a, x + 256, y + 110); g.font = 'italic 30px sans-serif'; g.fillText(b, x + 256, y + 190);
      for (let q = 0; q < 6; q++) { g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(x + r() * 512, y + r() * 256, 30 + r() * 80, 4 + r() * 10); } speck(g, x, y, 512, 256, 900, ['#000', '#fff'], .18, 3, r); });
  });
  tex.anisotropy = 4;
  SIGNS = { tex, mat: new THREE.MeshLambertMaterial({ map: tex, emissive: 0x222222, emissiveMap: tex }) }; return SIGNS;
}
const signUV = i => { const x = (i % 8) * 256, y = Math.floor(i / 8) * 64; return [x / 2048, 1 - (y + 64) / 1024, 256 / 2048, 64 / 1024]; };
const adUV = i => { const x = (i % 4) * 512, y = 384 + Math.floor(i / 4) * 256; return [x / 2048, 1 - (y + 256) / 1024, 512 / 2048, 256 / 1024]; };
export const signIdx = t => SIGN_T.indexOf(t);

// ---------------------------------------------------------------- constructor de mallas (todo junto por material)
class MB {
  constructor(cell = false) { this.p = []; this.n = []; this.u = []; this.k = []; this.i = []; this.c = cell ? [] : null; }
  // a, b, c, d: esquinas (abajo-izq, abajo-der, arriba-der, arriba-izq vistas de frente); uv: [u0, v0, u1, v1]
  quad(a, b, c, d, uv, col, cell) {
    const v = this.p.length / 3; this.p.push(...a, ...b, ...c, ...d);
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], wx = d[0] - a[0], wy = d[1] - a[1], wz = d[2] - a[2];
    let nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    for (let q = 0; q < 4; q++) { this.n.push(nx, ny, nz); this.k.push(col[0], col[1], col[2]); if (this.c) this.c.push(...cell); }
    this.u.push(uv[0], uv[1], uv[2], uv[1], uv[2], uv[3], uv[0], uv[3]);
    this.i.push(v, v + 1, v + 2, v, v + 2, v + 3);
  }
  poly(pts, y, col, ts = 2.5, down = false) { // polígono convexo horizontal (abanico)
    const v = this.p.length / 3; for (const [x, z] of pts) { this.p.push(x, y, z); this.n.push(0, down ? -1 : 1, 0); this.u.push(x / ts, -z / ts); this.k.push(col[0], col[1], col[2]); }
    for (let q = 1; q < pts.length - 1; q++) { const a = v, b = v + q, c = v + q + 1; // que mire hacia arriba
      const cr = (pts[q][0] - pts[0][0]) * (pts[q + 1][1] - pts[0][1]) - (pts[q][1] - pts[0][1]) * (pts[q + 1][0] - pts[0][0]); if ((cr < 0) !== down) this.i.push(a, b, c); else this.i.push(a, c, b); }
  }
  geo(g, m4, col) { // geometría de three ya hecha, colocada con la matriz m4
    const P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, v = this.p.length / 3, nm = new THREE.Matrix3().getNormalMatrix(m4), t = new THREE.Vector3();
    for (let q = 0; q < P.count; q++) { t.fromBufferAttribute(P, q).applyMatrix4(m4); this.p.push(t.x, t.y, t.z); t.fromBufferAttribute(N, q).applyMatrix3(nm).normalize(); this.n.push(t.x, t.y, t.z); this.u.push(U ? U.getX(q) : 0, U ? U.getY(q) : 0); const K0 = g.attributes.color; if (K0) this.k.push(col[0] * K0.getX(q), col[1] * K0.getY(q), col[2] * K0.getZ(q)); else this.k.push(col[0], col[1], col[2]); }
    if (g.index) for (let q = 0; q < g.index.count; q++) this.i.push(v + g.index.getX(q)); else for (let q = 0; q < P.count; q++) this.i.push(v + q);
  }
  // caja (girada ry sobre su centro); ts = metros por repetición de textura
  box(cx, y0, cz, w, h, d, col, ry = 0, ts = 0, sides = 63) {
    const c = Math.cos(ry), s = Math.sin(ry), P = (lx, y, lz) => [cx + lx * c + lz * s, y, cz - lx * s + lz * c], x0 = -w / 2, x1 = w / 2, z0 = -d / 2, z1 = d / 2, y1 = y0 + h;
    const U = (a, b) => ts ? [0, 0, a / ts, b / ts] : [0, 0, 1, 1];
    if (sides & 1) this.quad(P(x0, y0, z1), P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1), U(w, h), col);
    if (sides & 2) this.quad(P(x1, y0, z0), P(x0, y0, z0), P(x0, y1, z0), P(x1, y1, z0), U(w, h), col);
    if (sides & 4) this.quad(P(x1, y0, z1), P(x1, y0, z0), P(x1, y1, z0), P(x1, y1, z1), U(d, h), col);
    if (sides & 8) this.quad(P(x0, y0, z0), P(x0, y0, z1), P(x0, y1, z1), P(x0, y1, z0), U(d, h), col);
    if (sides & 16) this.quad(P(x0, y1, z1), P(x1, y1, z1), P(x1, y1, z0), P(x0, y1, z0), U(w, d), col);
    if (sides & 32) this.quad(P(x0, y0, z0), P(x1, y0, z0), P(x1, y0, z1), P(x0, y0, z1), U(w, d), col);
  }
  mesh(mat, cast = true) {
    if (!this.i.length) return null; const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.k, 3));
    if (this.c) g.setAttribute('cell', new THREE.Float32BufferAttribute(this.c, 4));
    g.setIndex(this.i.length > 65000 ? new THREE.Uint32BufferAttribute(this.i, 1) : this.i); g.computeBoundingSphere();
    const m = new THREE.Mesh(g, mat); m.castShadow = cast; m.receiveShadow = true; m.matrixAutoUpdate = false; return m;
  }
}
// paredes de un prisma recto con la celda k del atlas; v0 = altura donde empieza la textura
function walls(mb, x0, x1, z0, z1, y0, y1, k, col, v0 = y0, sides = 15) {
  const [cw, chh] = CELL[k], cell = cellUV(k), va = (y0 - v0) / chh, vb = (y1 - v0) / chh;
  if (sides & 1) mb.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, va, (x1 - x0) / cw, vb], col, cell);
  if (sides & 2) mb.quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [0, va, (x1 - x0) / cw, vb], col, cell);
  if (sides & 4) mb.quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [0, va, (z1 - z0) / cw, vb], col, cell);
  if (sides & 8) mb.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [0, va, (z1 - z0) / cw, vb], col, cell);
}
const top = (mb, x0, x1, z0, z1, y, col) => mb.quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], [x0 / 4, -z1 / 4, x1 / 4, -z0 / 4], col);
// recorte de un polígono convexo con el semiplano a·p + b ≥ 0
function clipPoly(pts, a, b) {
  const out = []; for (let q = 0; q < pts.length; q++) { const P = pts[q], Q = pts[(q + 1) % pts.length]; const dp = a[0] * P[0] + a[1] * P[1] + b, dq = a[0] * Q[0] + a[1] * Q[1] + b;
    if (dp >= 0) out.push(P); if ((dp >= 0) !== (dq >= 0)) { const t = dp / (dp - dq); out.push([P[0] + (Q[0] - P[0]) * t, P[1] + (Q[1] - P[1]) * t]); } }
  return out;
}
// la manzana sin la franja de la Gran Vía (0, 1 o 2 pedazos)
function blockPieces(x0, x1, z0, z1) {
  const rect = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2; if (gvDist(cx, cz) > 80) return [rect];
  const nx = -GVD[1], nz = GVD[0], c0 = -(nx * GV.ax + nz * GV.az), hw = GV.w / 2;
  // la diagonal es un segmento: fuera de su largo no corta
  const along = p => (p[0] - GV.ax) * GVD[0] + (p[1] - GV.az) * GVD[1];
  if (rect.every(p => along(p) < -hw) || rect.every(p => along(p) > GVL + hw)) return [rect];
  const A = clipPoly(rect, [nx, nz], c0 - hw), B = clipPoly(rect, [-nx, -nz], -c0 - hw);
  return [A, B].filter(p => p.length >= 3);
}

// ---------------------------------------------------------------- plan de cada manzana (igual siempre: semilla por manzana)
const PLANS = new Map();
const SHOPS = ['pharmacy', 'deli', 'hardware', 'electronics', 'clothes', 'gun', 'cafe', 'deli', 'pharmacy', 'liquor'];
const SHOP_SIGN = { pharmacy: 'FARMACIA', deli: 'DELI 24 H', hardware: 'FERRETERÍA', electronics: 'ELECTRÓNICA', clothes: 'ROPA', gun: 'ARMERÍA', cafe: 'CAFÉ', liquor: 'ABARROTES', bank: 'BANCO DEL VALLE', house: null, office: null };
const DECOR_SIGNS = ['LAVANDERÍA', 'PIZZERÍA', 'HOTEL CENTRAL', 'BAR LA ESQUINA', 'TINTORERÍA', 'ÓPTICA', 'LIBRERÍA', 'PANADERÍA', 'ZAPATERÍA', 'JOYERÍA', 'TACOS', 'SUSHI', 'GIMNASIO', 'FLORERÍA', 'PAPELERÍA', 'CAFÉ', 'DELI 24 H'];
const TINTS = [[1, 1, 1], [.94, .93, .9], [.88, .88, .86], [1, .97, .92], [.92, .95, 1], [.85, .83, .8]];
function bRec(o) { return Object.assign({ tiers: [], gcell: -1, face: 's', tank: false, crown: null, fe: false, corn: false, enter: null, sign: -1, awn: null }, o); }
export function plan(i, j) {
  const key = i + ',' + j; if (PLANS.has(key)) return PLANS.get(key);
  const r = mulberry(9000 + i * 131 + j * 977), R = (a, b) => a + r() * (b - a), pick = a => a[Math.floor(r() * a.length)];
  const bx0 = AVE[i] + AW / 2, bx1 = AVE[i + 1] - AW / 2, bz0 = STR[j] + SW / 2, bz1 = STR[j + 1] - SW / 2;
  const P = { i, j, bx0, bx1, bz0, bz1, cx: (bx0 + bx1) / 2, cz: (bz0 + bz1) / 2, list: [], kind: SPECIAL[key] || null, pieces: blockPieces(bx0, bx1, bz0, bz1) };
  PLANS.set(key, P);
  if (parkBlock(i, j)) { P.kind = 'park'; return P; }
  const ix0 = bx0 + WALK, ix1 = bx1 - WALK, iz0 = bz0 + WALK, iz1 = bz1 - WALK, D = iz1 - iz0;
  const dist = j >= 23 ? 'fin' : j >= 17 ? 'mid' : j >= 8 ? 'lux' : 'up';
  const avenueFace = (x0, x1) => x0 - ix0 < 1 ? 'w' : ix1 - x1 < 1 ? 'e' : null;
  const lots = (min, max) => { const o = []; let x = ix0; while (x < ix1 - .5) { let w = R(min, max); if (ix1 - x - w < min * .8) w = ix1 - x; o.push([x, Math.min(ix1, x + w)]); x += w; } return o; };
  const add = b => { if (gvDist((b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2) < Math.hypot(b.x1 - b.x0, b.z1 - b.z0) / 2 + GV.w / 2 + WALK) { // ¿lo toca la Gran Vía?
      const cs = [[b.x0, b.z0], [b.x1, b.z0], [b.x1, b.z1], [b.x0, b.z1], [(b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2]]; if (cs.some(([x, z]) => gvDist(x, z) < GV.w / 2 + WALK + 1)) return; }
    if (Math.hypot((b.x0 + b.x1) / 2 - LUM.x, (b.z0 + b.z1) / 2 - LUM.z) < 34) return; // la Plaza Luminosa queda libre
    b.tint = pick(TINTS); P.list.push(b); };
  if (P.kind === 'houses') { P.houses = []; for (const [zz, face] of [[iz0 + 7, 'n'], [iz1 - 7, 's']]) for (let x = ix0 + 8; x < ix1 - 6; x += R(15, 18)) P.houses.push({ x, z: zz, face, w: R(7.5, 9.5), d: R(7, 8.5), h: R(2.9, 3.3), col: Math.floor(r() * 9), enter: r() < .45, porch: r() < .5 }); return P; }
  if (P.kind) return specialPlan(P, r, R, pick, add);
  if (dist === 'fin' || dist === 'mid') {
    const fin = dist === 'fin', south = (j - 17) / 13;
    for (const [x0, x1] of lots(fin ? 24 : 16, fin ? 44 : 34)) {
      const w = x1 - x0, split = w > (fin ? 36 : 22) && r() < (fin ? .35 : .5);
      for (const [z0, z1] of split ? [[iz0, iz0 + D / 2], [iz0 + D / 2, iz1]] : [[iz0, iz1]]) {
        const h = fin ? 70 + Math.pow(r(), 1.4) * 150 + south * 25 : 28 + Math.pow(r(), 1.3) * 110;
        const cell = fin ? pick([FC.GLASS, FC.GLASS, FC.GLASS2, FC.GLASS3, FC.OFFICE, FC.OFFICE2, FC.DECO]) : pick([FC.GLASS, FC.OFFICE, FC.OFFICE2, FC.DECO, FC.STONE, FC.BRICK, FC.YBRICK, FC.MODERN, FC.GLASS3]);
        const b = bRec({ x0, x1, z0, z1, h, cell, face: split ? (z0 === iz0 ? 'n' : 's') : (r() < .5 ? 'n' : 's') });
        const ins = Math.min(w, z1 - z0);
        if (h > 95 && ins > 22) { const p = R(16, 30); b.tiers.push([0, p]); const a = R(2.5, 6); if (h > 165 && ins > 30) { b.tiers.push([a, h * R(.62, .78)]); b.tiers.push([a + R(2.5, 4.5), h]); } else b.tiers.push([a, h]); }
        else b.tiers.push([0, h]);
        b.crown = cell === FC.DECO ? (h > 120 ? 'spire' : 'step') : cell <= FC.GLASS3 ? (r() < .35 ? 'slope' : 'antenna') : cell === FC.BRICK || cell === FC.YBRICK ? 'tank' : 'hvac';
        b.tank = b.crown === 'tank'; b.fe = (cell === FC.BRICK || cell === FC.YBRICK) && r() < .7; b.corn = cell === FC.STONE || cell === FC.DECO;
        const af = avenueFace(x0, x1); b.gcell = cell <= FC.GLASS3 || cell === FC.OFFICE || cell === FC.OFFICE2 ? FC.LOBBY : r() < .5 ? FC.STORE : FC.STORE2;
        if (b.gcell !== FC.LOBBY) { b.sign = signIdx(pick(DECOR_SIGNS)); b.awn = af || b.face; }
        if ((w <= 34 && r() < .75) || r() < .35) { /* casi todas las plantas bajas se pueden abrir */ b.enter = b.gcell === FC.LOBBY ? pick(['bank', 'office', 'office']) : pick(SHOPS); if (SHOP_SIGN[b.enter]) b.sign = signIdx(SHOP_SIGN[b.enter]); if (af) b.face = af; }
        add(b);
      }
    }
  } else if (dist === 'lux') {
    const park = i === 2 || i === 6;
    for (const [z0, z1, face] of [[iz0, iz0 + D / 2 - .5, 'n'], [iz0 + D / 2 + .5, iz1, 's']]) for (const [x0, x1] of lots(14, 26)) {
      const h = 20 + r() * 32 + (park ? 22 : 0), cell = pick([FC.STONE, FC.STONE, FC.YBRICK, FC.BRICK2, FC.MODERN, FC.BRICK]);
      const b = bRec({ x0, x1, z0, z1, h, cell, face, tiers: [[0, h]] }); const af = avenueFace(x0, x1);
      b.tank = (cell === FC.BRICK || cell === FC.YBRICK || cell === FC.BRICK2) && r() < .65; b.crown = b.tank ? 'tank' : 'hvac'; b.fe = b.tank && r() < .6; b.corn = cell === FC.STONE || cell === FC.BRICK2;
      if (af) { b.gcell = r() < .5 ? FC.STORE : FC.STORE2; b.sign = signIdx(pick(DECOR_SIGNS)); b.awn = af; if (r() < .75) { b.enter = pick(SHOPS); b.sign = signIdx(SHOP_SIGN[b.enter]); b.face = af; } }
      else { b.gcell = cell === FC.MODERN ? FC.LOBBY : -1; if (r() < .45) b.enter = b.gcell === FC.LOBBY ? 'office' : 'house'; } // vestíbulo de departamentos
      add(b);
    }
  } else { // barrio alto: casas de ladrillo en hilera y edificios en las esquinas
    for (const [face, z0, z1] of [['n', iz0, iz0 + 15], ['s', iz1 - 15, iz1]]) {
      const cA = R(18, 24), cB = R(18, 24), dep = Math.min(21, D / 2 - .5);
      for (const [x0, x1, af] of [[ix0, ix0 + cA, 'w'], [ix1 - cB, ix1, 'e']]) {
        const zz0 = face === 'n' ? iz0 : iz1 - dep, zz1 = face === 'n' ? iz0 + dep : iz1, h = R(20, 34), cell = pick([FC.BRICK, FC.BRICK2, FC.YBRICK]);
        const b = bRec({ x0, x1, z0: zz0, z1: zz1, h, cell, face, tiers: [[0, h]], tank: r() < .8, crown: 'tank', fe: true, corn: true, gcell: r() < .5 ? FC.STORE : FC.STORE2, sign: signIdx(pick(DECOR_SIGNS)), awn: af });
        if (r() < .45) { b.enter = pick(SHOPS); b.sign = signIdx(SHOP_SIGN[b.enter]); b.face = af; }
        add(b);
      }
      let x = ix0 + cA; const end = ix1 - cB;
      while (x < end - 5) { let w = R(7, 9); if (end - x - w < 6) w = end - x; const h = R(12.5, 16.5), cell = r() < .7 ? FC.BROWN : pick([FC.BRICK, FC.BRICK2]);
        const b = bRec({ x0: x, x1: x + w, z0, z1, h, cell, face, tiers: [[0, h]], corn: true, stoop: true, crown: r() < .15 ? 'hvac' : null });
        if (r() < .5) b.enter = 'house'; add(b); x += w; }
    }
    P.yard = [ix0 + 20, ix1 - 20, iz0 + 15, iz1 - 15];
  }
  return P;
}
function specialPlan(P, r, R, pick, add) {
  const ix0 = P.bx0 + WALK, ix1 = P.bx1 - WALK, iz0 = P.bz0 + WALK, iz1 = P.bz1 - WALK, cx = P.cx, cz = P.cz;
  const side = (x0, x1, h, cell) => add(bRec({ x0, x1, z0: iz0, z1: iz1, h, cell, face: 'n', tiers: [[0, h]], gcell: FC.STORE2, sign: signIdx(pick(DECOR_SIGNS)), awn: 'n', corn: true, crown: 'hvac' }));
  switch (P.kind) {
    case 'tower': // Torre Aurora: la más alta de la ciudad, escalonada y con aguja
      add(bRec({ x0: cx - 22, x1: cx + 22, z0: cz - 19, z1: cz + 19, h: 252, cell: FC.DECO, face: 's', tiers: [[0, 38], [4.5, 150], [8.5, 210], [12.5, 240], [15, 252]], gcell: FC.LOBBY, crown: 'spire', corn: true, name: 'Torre Aurora', hollowGround: true, enter: 'bank' }));
      side(ix0, cx - 28, R(45, 70), FC.STONE); side(cx + 28, ix1, R(45, 70), FC.OFFICE); break;
    case 'hospital':
      add(bRec({ x0: cx - 36, x1: cx + 36, z0: iz0 + 16, z1: iz1, h: 44, cell: FC.OFFICE2, face: 'n', tiers: [[0, 44]], crown: 'hvac', tint: [.97, .98, 1], hollowGround: true, gcell: FC.LOBBY })); P.list.at(-1).tint = [.98, 1, 1]; break;
    case 'police': add(bRec({ x0: cx - 16, x1: cx + 16, z0: iz0, z1: iz0 + 22, h: 15, cell: FC.BRICK2, face: 'n', tiers: [[0, 15]], corn: true, crown: 'hvac', hollowGround: true }));
      side(cx + 20, ix1, R(18, 28), FC.BRICK); side(ix0, cx - 20, R(18, 28), FC.YBRICK); break;
    case 'fire': add(bRec({ x0: cx - 14, x1: cx + 14, z0: iz0, z1: iz0 + 20, h: 13, cell: FC.BRICK, face: 'n', tiers: [[0, 13]], corn: true, crown: 'tank', tank: true, hollowGround: true }));
      side(cx + 18, ix1, R(18, 30), FC.BRICK2); side(ix0, cx - 18, R(18, 30), FC.YBRICK); break;
    case 'school': add(bRec({ x0: cx - 30, x1: cx + 30, z0: iz0, z1: iz0 + 20, h: 12, cell: FC.YBRICK, face: 'n', tiers: [[0, 12]], corn: true, crown: 'hvac', hollowGround: true })); break;
    case 'museum': add(bRec({ x0: cx - 32, x1: cx + 32, z0: iz0 + 8, z1: iz1 - 2, h: 18, cell: FC.STONE, face: 'n', tiers: [[0, 18]], corn: true, hollowGround: true })); break;
    case 'market': add(bRec({ x0: cx - 32, x1: cx + 32, z0: iz0 + 12, z1: iz1, h: 7.5, cell: FC.BLANK, face: 'n', tiers: [[0, 7.5]], crown: 'hvac', hollowGround: true })); break;
    case 'cathedral': case 'station': case 'bastion': break;
  }
  for (const b of P.list) if (!b.tint) b.tint = [1, 1, 1];
  return P;
}

// ---------------------------------------------------------------- materiales y piezas compartidas
let MAT = null, K = null, H0 = null;
export function setup(kit) { K = kit; }
function mats() {
  if (MAT) return MAT;
  const lam = (o) => new THREE.MeshLambertMaterial(o);
  MAT = { f: atlas().mat, sign: signs().mat, vc: lam({ vertexColors: true }),
    roof: PI.techo2(lam({ map: TX.roofTex().map, vertexColors: true })), walk: PI.banqueta2(new THREE.MeshStandardMaterial({ map: TX.sidewalkTex().map, roughness: 1, vertexColors: true })), asph: PI.calle(new THREE.MeshStandardMaterial({ roughness: 1, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 })), // gana al suelo de abajo (sin parpadeo)
    paint: lam({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
    grass: PI.pasto2(lam({ vertexColors: true, map: canvasTex(8, 8, (g, w, h) => { g.fillStyle = '#5d7a3a'; g.fillRect(0, 0, w, h); const r = mulberry(5); for (let i = 0; i < 3000; i++) { g.fillStyle = ['#4a6a2c', '#6f8a44', '#7a7a3a', '#3e5a26', '#8a8a50'][i % 5]; g.globalAlpha = .5 * r(); g.fillRect(r() * w, r() * h, 1 + r() * 2, 2 + r() * 3); } g.globalAlpha = 1; }) })),
    copa: PI.hoja(lam({ vertexColors: true })), lamp: lam({ color: 0xfff2d0, emissive: 0x6a5a30 }) };
  MAT.walk.map.wrapS = MAT.walk.map.wrapT = THREE.RepeatWrapping;
  return MAT;
}
const base = () => H0 ?? (H0 = K.heightAt(-2140, 1750));
export function groundY() { return base(); }
const C = { conc: hex(0xa8a39a), stone: hex(0xc8bca4), dark: hex(0x2a2c2e), metal: hex(0x5a5e62), rust: hex(0x6a4a34), wood: hex(0x7a5a3a), red: hex(0xa82018), green: hex(0x2a5a32), yellow: hex(0xd8b420), white: hex(0xe8e6e0),
  bronze: hex(0x5a6a52), gold: hex(0xc8a040), black: hex(0x141414), blue: hex(0x2a4a8a), tank: hex(0x6a4e36), curb: hex(0x9a968c), leaf: hex(0x4a6a30), bark: hex(0x4a3a2a), glassD: hex(0x22303a), brick: hex(0x8a4632) };
const AWN = [hex(0x2a5a32), hex(0x8a1a14), hex(0x1e3a5a), hex(0x5a2a4a), hex(0xb8862a), hex(0x2a2a2a)];
// geometrías de piezas (se transforman al juntar)
const G = {};
function geos() {
  if (G.cyl) return G;
  G.cyl = new THREE.CylinderGeometry(1, 1, 1, 10).translate(0, .5, 0); G.cyl6 = new THREE.CylinderGeometry(1, 1, 1, 6).translate(0, .5, 0);
  G.cone = new THREE.ConeGeometry(1, 1, 10).translate(0, .5, 0); G.cone4 = new THREE.ConeGeometry(1, 1, 4).rotateY(Math.PI / 4).translate(0, .5, 0);
  G.sph = new THREE.SphereGeometry(1, 10, 7); G.ico = new THREE.IcosahedronGeometry(1, 1); G.ico2 = new THREE.IcosahedronGeometry(1, 2); G.box = new THREE.BoxGeometry(1, 1, 1).translate(0, .5, 0);
  G.hcyl = new THREE.CylinderGeometry(1, 1, 1, 12, 1, false, 0, Math.PI).translate(0, .5, 0); G.hcone = new THREE.ConeGeometry(1, 1, 12, 1, false, 0, Math.PI).translate(0, .5, 0);
  G.torus = new THREE.TorusGeometry(1, .08, 6, 20); G.robe = new THREE.CylinderGeometry(.45, 1, 1, 14, 1).translate(0, .5, 0);
  return G;
}
const M4 = new THREE.Matrix4(), Q4 = new THREE.Quaternion(), E4 = new THREE.Euler(), S4 = new THREE.Vector3(), V4 = new THREE.Vector3();
const mtx = (x, y, z, sx, sy, sz, ry = 0, rx = 0, rz = 0) => M4.compose(V4.set(x, y, z), Q4.setFromEuler(E4.set(rx, ry, rz, 'YXZ')), S4.set(sx, sy, sz));

// ---------------------------------------------------------------- edificios
const hash = (x, z) => { const s = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453; return s - Math.floor(s); };
function waterTank(X, x, y, z, s = 1) {
  const g = geos();
  for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) X.vc.box(x + a * 1.3 * s, y, z + b * 1.3 * s, .22, 2.2 * s, .22, C.metal);
  X.vc.box(x, y + 2.2 * s, z, 3.4 * s, .15, 3.4 * s, C.wood);
  X.vc.geo(g.cyl, mtx(x, y + 2.35 * s, z, 1.8 * s, 3.6 * s, 1.8 * s).clone(), C.tank);
  X.vc.geo(g.cone, mtx(x, y + 5.95 * s, z, 1.95 * s, 1.3 * s, 1.95 * s).clone(), C.dark);
  for (const hh of [.9, 1.9, 2.9]) X.vc.geo(g.torus, mtx(x, y + 2.35 * s + hh * s, z, 1.82 * s, 1.82 * s, 1.82 * s, 0, Math.PI / 2).clone(), C.metal);
}
function fireEscape(X, b, y0) { // escalera de incendios zigzag en la fachada
  const face = b.face, w = Math.min(6, (face === 'n' || face === 's' ? b.x1 - b.x0 : b.z1 - b.z0) - 3); if (w < 3) return;
  const along = face === 'n' || face === 's', out = face === 'n' ? -1 : face === 's' ? 1 : face === 'w' ? -1 : 1;
  const cA = along ? (b.x0 + b.x1) / 2 + (hash(b.x0, b.z0) - .5) * ((b.x1 - b.x0) - w - 2) : (b.z0 + b.z1) / 2;
  const wall = face === 'n' ? b.z0 : face === 's' ? b.z1 : face === 'w' ? b.x0 : b.x1;
  const top = Math.min(b.tiers[0][1], b.h) - 2;
  for (let y = 7.6; y < top; y += 3.6) {
    const P = (a, o) => along ? [cA + a, wall + out * o] : [wall + out * o, cA + a];
    const [px, pz] = P(0, .7); X.vc.box(px, y0 + y, pz, along ? w : 1.4, .08, along ? 1.4 : w, C.dark);
    const [rx, rz] = P(0, 1.38); X.vc.box(rx, y0 + y + .5, rz, along ? w : .05, .05, along ? .05 : w, C.dark); X.vc.box(rx, y0 + y + 1, rz, along ? w : .05, .05, along ? .05 : w, C.dark);
    for (const e of [-1, 1]) { const [qx, qz] = P(e * w / 2, 1.38); X.vc.box(qx, y0 + y, qz, .05, 1, .05, C.dark); }
    const [sx, sz] = P(0, .7), L = Math.hypot(w * .8, 3.6), ang = Math.atan2(3.6, w * .8) * (Math.round(y / 3.6) % 2 ? 1 : -1);
    if (y + 3.6 < top) X.vc.geo(geos().box, mtx(sx, y0 + y + 1.8, sz, along ? L : .7, .06, along ? .7 : L, 0, along ? 0 : ang, along ? ang : 0).clone(), C.dark);
  }
}
function crown(X, b, x0, x1, z0, z1, y) {
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, w = x1 - x0, d = z1 - z0, g = geos();
  switch (b.crown) {
    case 'spire': { X.vc.box(cx, y, cz, w * .7, 6, d * .7, C.stone); X.vc.box(cx, y + 6, cz, w * .45, 7, d * .45, C.stone); X.vc.geo(g.cone4, mtx(cx, y + 13, cz, w * .32, 20, d * .32).clone(), C.metal);
      X.vc.box(cx, y + 33, cz, .5, b.h > 200 ? 34 : 14, .5, C.metal); break; }
    case 'step': X.vc.box(cx, y, cz, w * .75, 4, d * .75, C.stone); X.vc.box(cx, y + 4, cz, w * .5, 3.5, d * .5, C.stone); break;
    case 'slope': X.vc.geo(g.cone4, mtx(cx, y, cz, w * .72, Math.min(w, d) * .5, d * .72).clone(), C.glassD); break;
    case 'antenna': X.vc.box(cx, y, cz, w * .4, 3.5, d * .4, C.metal); X.vc.box(cx + w * .1, y + 3.5, cz, .3, 18, .3, C.metal); X.vc.box(cx - w * .12, y + 3.5, cz + 1, .2, 9, .2, C.metal); break;
    case 'hvac': for (let q = 0; q < 3; q++) { const hx = cx + (hash(x0 + q, z0) - .5) * w * .6, hz = cz + (hash(z0 + q, x0) - .5) * d * .6; X.vc.box(hx, y, hz, R0(2, 4, q + x0), 1.6, R0(2, 3.5, q + z0), C.metal); } break;
  }
  if (b.tank) waterTank(X, cx + (hash(x0, z1) - .5) * w * .4, y, cz + (hash(x1, z0) - .5) * d * .4, .9 + hash(x1, z1) * .35);
}
const R0 = (a, b, s) => a + hash(s, s * 1.7) * (b - a);
function awning(X, b, y0) {
  const col = AWN[Math.floor(hash(b.x0, b.z1) * AWN.length)], f = b.awn, along = f === 'n' || f === 's';
  const L = along ? b.x1 - b.x0 - 1 : b.z1 - b.z0 - 1, out = f === 'n' || f === 'w' ? -1 : 1, wall = f === 'n' ? b.z0 : f === 's' ? b.z1 : f === 'w' ? b.x0 : b.x1;
  const cA = along ? (b.x0 + b.x1) / 2 : (b.z0 + b.z1) / 2, px = along ? cA : wall + out * .9, pz = along ? wall + out * .9 : cA;
  X.vc.geo(geos().box, mtx(px, y0 + 3.2, pz, along ? L : 1.9, .08, along ? 1.9 : L, 0, along ? out * .32 : 0, along ? 0 : -out * .32).clone(), col);
  if (b.sign >= 0) { const sw = Math.min(L - 1, 7), y = y0 + 3.95; const u = signUV(b.sign), uv = [u[0], u[1], u[0] + u[2], u[1] + u[3]];
    if (f === 's') X.sign.quad([cA - sw / 2, y, wall + .06], [cA + sw / 2, y, wall + .06], [cA + sw / 2, y + .9, wall + .06], [cA - sw / 2, y + .9, wall + .06], uv, C.white);
    else if (f === 'n') X.sign.quad([cA + sw / 2, y, wall - .06], [cA - sw / 2, y, wall - .06], [cA - sw / 2, y + .9, wall - .06], [cA + sw / 2, y + .9, wall - .06], uv, C.white);
    else if (f === 'e') X.sign.quad([wall + .06, y, cA + sw / 2], [wall + .06, y, cA - sw / 2], [wall + .06, y + .9, cA - sw / 2], [wall + .06, y + .9, cA + sw / 2], uv, C.white);
    else X.sign.quad([wall - .06, y, cA - sw / 2], [wall - .06, y, cA + sw / 2], [wall - .06, y + .9, cA + sw / 2], [wall - .06, y + .9, cA - sw / 2], uv, C.white); }
}
function stoop(X, b, y0) { // escalinata de las casas de ladrillo
  const f = b.face, cxx = (b.x0 + b.x1) / 2 + (b.x1 - b.x0) * .18, wall = f === 'n' ? b.z0 : b.z1, o = f === 'n' ? -1 : 1;
  for (let s = 0; s < 6; s++) X.vc.box(cxx, y0, wall + o * (s * .42 + .21), 1.7, 1.7 - s * .28, .42, C.stone);
  for (const e of [-1, 1]) X.vc.box(cxx + e * .9, y0, wall + o * 1.3, .12, 2.6, 2.6, C.dark, 0, 0, 15);
  X.vc.box(cxx, y0 + 1.7, wall + o * .04, 1.1, 2.2, .1, hex(0x3a2418)); // puerta
  X.boxes.push(addBoxDyn(Math.min(cxx - .95, cxx + .95), cxx + .95, Math.min(wall, wall + o * 2.6), Math.max(wall, wall + o * 2.6), y0 + 1.1, y0 - 1));
}
// relieve de la fachada para que el edificio no se vea de cartón: esquinas, franjas cada tres pisos y el pretil de la azotea
const GLASSY = c => c <= FC.GLASS3 || c === FC.MODERN;
function relief(X, b, x0, x1, z0, z1, ya, yb, parapet) {
  const glass = GLASSY(b.cell), col = glass ? hex(0x3a4046) : b.cell === FC.BRICK || b.cell === FC.BRICK2 || b.cell === FC.BROWN ? hex(0x7a3e2c) : b.cell === FC.YBRICK ? hex(0xb8a070) : hex(0xb8b0a0);
  const pw = glass ? .35 : .55, po = glass ? .12 : .22, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, W = x1 - x0, D = z1 - z0;
  const nb = b.nb || {}, side = x0 === b.x0, sideX = nb.l || nb.r, sideZ = nb.n || nb.s; // pegado a otro edificio: sin esquinas ni franjas que choquen
  for (const [px, pz, a, c] of [[x0, z0, 'l', 'n'], [x1, z0, 'r', 'n'], [x0, z1, 'l', 's'], [x1, z1, 'r', 's']]) if (!(side && (nb[a] || nb[c]))) X.vc.box(px, ya, pz, pw + po * 2, yb - ya, pw + po * 2, col, 0, 0, 15); // esquinas
  const bw = side && sideX ? W - .04 : W + .3, bd = side && sideZ ? D - .04 : D + .3;
  if (!glass) for (let y = ya + 10.8 - ((ya - 4.6) % 10.8 + 10.8) % 10.8; y < yb - 2.5; y += 10.8) X.vc.box(cx, y, cz, bw, .32, bd, col, 0, 0, 63); // franjas
  if (glass && yb - ya > 30) for (let y = ya + 40; y < yb - 6; y += 40) X.vc.box(cx, y, cz, bw - .1, .6, bd - .1, col, 0, 0, 63);
  if (!parapet) return;
  const ph = glass ? 1.2 : .95, th = .3, pc = glass ? hex(0x4a5058) : col;
  X.vc.box(cx, yb, z0 + th / 2, W, ph, th, pc, 0, 0, 31); X.vc.box(cx, yb, z1 - th / 2, W, ph, th, pc, 0, 0, 31);
  X.vc.box(x0 + th / 2, yb, cz, th, ph, D - th * 2, pc, 0, 0, 31); X.vc.box(x1 - th / 2, yb, cz, th, ph, D - th * 2, pc, 0, 0, 31);
}
function building(X, b, y0) {
  if (CA.edificioNA(X, b, y0)) return;
  const T = b.tint || [1, 1, 1], g0 = b.enter || b.hollowGround ? 4.95 : 0;
  if (b.enter || b.hollowGround) enterable(X, b, y0);
  else if (b.gcell >= 0) walls(X.f, b.x0, b.x1, b.z0, b.z1, y0, y0 + 4.6, b.gcell, T, y0);
  let from = g0 || (b.gcell >= 0 ? 4.6 : 0), lx0 = b.x0, lx1 = b.x1, lz0 = b.z0, lz1 = b.z1;
  for (const [ins, h] of b.tiers) {
    const a = Math.min(ins, (b.x1 - b.x0) / 2 - 2, (b.z1 - b.z0) / 2 - 2); lx0 = b.x0 + a; lx1 = b.x1 - a; lz0 = b.z0 + a; lz1 = b.z1 - a;
    walls(X.f, lx0, lx1, lz0, lz1, y0 + from, y0 + h, b.cell, T, y0 + 4.6); top(X.roof, lx0, lx1, lz0, lz1, y0 + h, C.white);
    relief(X, b, lx0, lx1, lz0, lz1, y0 + from, y0 + h, b.crown !== 'slope' || h < b.h);
    if (b.corn || b.tiers.length > 1) X.vc.box((lx0 + lx1) / 2, y0 + h - .5, (lz0 + lz1) / 2, lx1 - lx0 + .7, .5, lz1 - lz0 + .7, b.cell === FC.BROWN ? hex(0x5a3a2a) : C.stone, 0, 0, 47);
    from = h;
  }
  crown(X, b, lx0, lx1, lz0, lz1, y0 + b.h);
  if (b.fe) fireEscape(X, b, y0);
  if (b.awn && !b.enter) awning(X, b, y0);
  if (b.stoop && !b.enter) stoop(X, b, y0);
  X.boxes.push(addBoxDyn(b.x0, b.x1, b.z0, b.z1, y0 + b.h, g0 ? y0 + g0 : y0 - 1));
}

// planta baja por la que se entra (locales, banco, oficinas, comisaría…): usa los muros con puerta del terreno
const SHOP_FURN = {
  pharmacy: [['pharmacy', -1, -2, [.6, 2, 6]], ['medcab', 1, -2, [.6, 2, 5]], ['register', 0, 2, [2.4, 1, .7]]],
  deli: [['shopShelf', -1.5, -1, [.8, 1.7, 6]], ['shopShelf', 1.5, -1, [.8, 1.7, 6]], ['shopFridge', 0, -3.6, [5, 2, .8]], ['register', 0, 2.5, [2.4, 1, .7]]],
  liquor: [['shopShelf', -1.5, -1, [.8, 1.7, 6]], ['shopShelf', 1.5, -1, [.8, 1.7, 6]], ['register', 0, 2.5, [2.4, 1, .7]]],
  hardware: [['hardware', -1.6, -1, [.7, 2.2, 7]], ['hardware', 1.6, -1, [.7, 2.2, 7]], ['toolbox', 0, -3.5, [1.4, .9, .6]], ['register', 0, 2.5, [2, 1, .7]]],
  electronics: [['shelf', -1.6, -1, [.7, 1.8, 6]], ['computer', 1.6, -1, [1.6, .9, 2.5]], ['register', 0, 2.5, [2.2, 1, .7]]],
  clothes: [['wardrobe', -1.6, -1, [.6, 1.9, 6]], ['suitcase', 1.6, 0, [1, .6, .8]], ['register', 0, 2.5, [2, 1, .7]]],
  gun: [['locker', -1.8, -1, [.6, 2.1, 6]], ['crate', 1.6, -2, [1.2, 1, 1.2]], ['counter', 0, 2, [3.5, 1.05, .7]]],
  cafe: [['kitchen', 0, -3.5, [4, 1, .7]], ['fridge', -2, -3.5, [.9, 2, .8]], ['counter', 0, 1, [3.5, 1.05, .7]]],
  bank: [['counter', 0, -1, [6, 1.1, .8]], ['filing', -3, -3.5, [.6, 1.5, 2]], ['computer', 2.5, -2.5, [1.4, .8, .8]], ['locker', 3.5, -3.5, [.6, 2, 1.6]]],
  office: [['desk', -2, -1, [1.6, .8, .8]], ['desk', 2, -1, [1.6, .8, .8]], ['filing', 0, -3.5, [2, 1.5, .6]], ['computer', -2, 1.5, [1.4, .8, .8]]],
  house: [['kitchen', -1.5, -3, [3, 1, .7]], ['night', 1.5, 1.5, [.6, .7, .6]], ['wardrobe', 2, -3, [1.5, 2, .6]]],
  police: [['locker', -6, -2, [.6, 2.1, 4]], ['filing', 0, -3.5, [3, 1.5, .6]], ['desk', 3, 0, [1.8, .8, .9]], ['radio', 5, -3, [1, 1, .6]], ['computer', -2, 1, [1.4, .8, .8]]],
  fire: [['toolbox', -6, -3, [1.4, .9, .6]], ['locker', 6, -3, [.6, 2.1, 4]], ['medcab', 0, -4, [2, 2, .5]]],
  school: [['desk', -8, 0, [1.4, .8, .8]], ['desk', -4, 0, [1.4, .8, .8]], ['desk', 4, 0, [1.4, .8, .8]], ['filing', 9, -4, [2, 1.5, .6]], ['medcab', 0, -4, [2, 2, .5]]],
  hospital: [['medcab', -20, -8, [2, 2, .5]], ['pharmacy', -10, -8, [.6, 2, 5]], [null, 0, -6, [1, .6, 2.1]], [null, 4, -6, [1, .6, 2.1]], [null, 8, -6, [1, .6, 2.1]], ['counter', 0, 6, [6, 1.1, .8]], ['computer', 16, 2, [1.4, .8, .8]], ['medcab', 24, -8, [2, 2, .5]]],
  museum: [['counter', 0, 3, [4, 1.05, .7]], ['boxes', -10, -3, [2, 1, 2]], ['filing', 10, -3, [2, 1.5, .6]]],
  market: [['shopShelf', -9, -2, [.9, 1.8, 16]], ['shopShelf', -4, -2, [.9, 1.8, 16]], ['shopShelf', 1, -2, [.9, 1.8, 16]], ['shopShelf', 6, -2, [.9, 1.8, 16]], ['shopFridge', 0, -11, [24, 2, .9]], ['register', -6, 9, [2.4, 1, .7]], ['register', 2, 9, [2.4, 1, .7]], ['pharmacy', 12, -2, [.9, 2, 10]]],
};
function enterable(X, b, y0) {
  const kind = b.enter || X.kind, W = b.x1 - b.x0, D = b.z1 - b.z0, cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2;
  const doorC = (b.face === 'n' || b.face === 's') ? 0 : 0, dw = kind === 'market' || kind === 'fire' ? 5 : 2.2;
  const mat = X.wallMat(b);
  X.doors?.push(b.face === 'n' ? [cx, b.z0] : b.face === 's' ? [cx, b.z1] : b.face === 'e' ? [b.x1, cz] : [b.x0, cz]); // la entrada queda libre de carros
  const r = K.hollow(X.ch, cx, cz, W, D, 4.95, y0, mat, [{ s: b.face, c: doorC, w: dw }], { kind: 'big', glass: b.gcell === FC.LOBBY || kind === 'market' ? [b.face] : undefined, floor: K.M.floor });
  // muebles mirando hacia adentro (+z local apunta a la puerta)
  const rs = { s: 0, n: Math.PI, e: Math.PI / 2, w: -Math.PI / 2 }[b.face];
  const P = (lx, lz) => { const c = Math.cos(rs), s = Math.sin(rs); return [cx + lx * c + lz * s, cz - lx * s + lz * c]; };
  const big = Math.min(W, D) / 12; const f = (SHOP_FURN[kind] || SHOP_FURN.office).map(([k, lx, lz, s]) => [k, lx * (kind === 'market' || kind === 'police' || kind === 'school' || kind === 'museum' || kind === 'fire' || kind === 'hospital' ? 1 : Math.min(Math.max(1, big), 2.2)), lz, s, K.M.wood]);
  K.furnish(X.ch, P, rs, y0, f);
  // letrero de la entrada
  if (b.sign >= 0) awning(X, { ...b, awn: b.face }, y0);
  if (hash(cx, cz) < .35) K.bloodFloor(X.ch, cx + (hash(cz, cx) - .5) * W * .5, cz + (hash(cx + 1, cz) - .5) * D * .5, y0, 1.2);
  if (hash(cx + 3, cz) < .5) K.hooks.spawn?.(cx, cz, false);
  return r;
}

// ---------------------------------------------------------------- casas sencillas (colonias y manzanas de casas)
const HCOL = [0xd8cfb8, 0xb8c4c8, 0xe0d0a0, 0xc8a890, 0x9aae94, 0xe4e0d8, 0xc0b4a4, 0xa8b8d0, 0xd4b4a4, 0xe8d8c0].map(hex);
const RCOL = [0x5a3a2e, 0x3e3e40, 0x6a4a34, 0x4a5058, 0x7a3a2a].map(hex);
function simpleHouse(X, h, y0) { // h: { x, z, face, w, d, h, col }; face = lado de la puerta
  const rot = { s: 0, n: Math.PI, e: Math.PI / 2, w: -Math.PI / 2 }[h.face], c = Math.cos(rot), s = Math.sin(rot), P = (lx, ly, lz) => [h.x + lx * c + lz * s, y0 + ly, h.z - lx * s + lz * c];
  const w = h.w, d = h.d, H = h.h, col = HCOL[h.col % HCOL.length], rc = RCOL[h.col % RCOL.length];
  X.vc.box(h.x, y0 - .3, h.z, Math.abs(c) > .5 ? w : d, H + .3, Math.abs(c) > .5 ? d : w, col, 0, 0, 15);
  X.vc.box(h.x, y0 - .3, h.z, Math.abs(c) > .5 ? w + .3 : d + .3, .6, Math.abs(c) > .5 ? d + .3 : w + .3, C.conc, 0, 0, 15); // zoclo
  // techo de dos aguas
  const rh = 2, o = .5, A = P(-w / 2 - o, H, -d / 2 - o), B = P(w / 2 + o, H, -d / 2 - o), Cc = P(w / 2 + o, H, d / 2 + o), Dd = P(-w / 2 - o, H, d / 2 + o), E = P(-w / 2 - o, H + rh, 0), F = P(w / 2 + o, H + rh, 0);
  X.roof.quad(Dd, Cc, F, E, [0, 0, w / 3, 1.2], rc); X.roof.quad(B, A, E, F, [0, 0, w / 3, 1.2], rc);
  const G1 = P(-w / 2, H, -d / 2), G2 = P(-w / 2, H, d / 2), G3 = P(-w / 2, H + rh - .2, 0), G4 = P(w / 2, H, d / 2), G5 = P(w / 2, H, -d / 2), G6 = P(w / 2, H + rh - .2, 0);
  X.vc.quad(G1, G2, G3, G3, [0, 0, 1, 1], col); X.vc.quad(G4, G5, G6, G6, [0, 0, 1, 1], col);
  // puerta, ventanas y porche (al frente: +z local)
  const fz = d / 2 + .03, win = (lx, ly, ww, hh, cc, z = fz) => X.vc.quad(P(lx - ww / 2, ly, z), P(lx + ww / 2, ly, z), P(lx + ww / 2, ly + hh, z), P(lx - ww / 2, ly + hh, z), [0, 0, 1, 1], cc);
  win(-w * .22, 0, 1.1, 2.15, hex(0x4a2e1e)); win(w * .2, .95, 1.6, 1.2, C.glassD); win(w * .2, .9, 1.8, .1, C.white);
  const bz = -d / 2 - .03; X.vc.quad(P(w * .2 + .8, .95, bz), P(w * .2 - .8, .95, bz), P(w * .2 - .8, 2.15, bz), P(w * .2 + .8, 2.15, bz), [0, 0, 1, 1], C.glassD);
  X.vc.quad(P(-w * .2 + .8, .95, bz), P(-w * .2 - .8, .95, bz), P(-w * .2 - .8, 2.15, bz), P(-w * .2 + .8, 2.15, bz), [0, 0, 1, 1], C.glassD);
  for (const e of [-1, 1]) { const zz = e * d * .2, xx = e < 0 ? -w / 2 - .03 : w / 2 + .03; const a = P(xx, .95, zz - .7), b = P(xx, .95, zz + .7), cc = P(xx, 2.15, zz + .7), dd = P(xx, 2.15, zz - .7); if (e < 0) X.vc.quad(a, b, cc, dd, [0, 0, 1, 1], C.glassD); else X.vc.quad(b, a, dd, cc, [0, 0, 1, 1], C.glassD); }
  if (h.porch) { const [px, , pz] = P(0, 0, d / 2 + 1.2); X.vc.box(px, y0, pz, Math.abs(c) > .5 ? w * .8 : 2.4, .3, Math.abs(c) > .5 ? 2.4 : w * .8, C.wood);
    for (const e of [-1, 1]) { const [qx, , qz] = P(e * w * .38, 0, d / 2 + 2.2); X.vc.box(qx, y0 + .3, qz, .18, 2.3, .18, C.white); }
    const [tx, , tz] = P(0, 0, d / 2 + 1.25); X.vc.box(tx, y0 + 2.6, tz, Math.abs(c) > .5 ? w * .85 : 2.6, .12, Math.abs(c) > .5 ? 2.6 : w * .85, rc); }
  // buzón y cerca baja
  const [mx, , mz] = P(w / 2 + .5, 0, d / 2 + 5.5); X.vc.box(mx, y0, mz, .1, 1, .1, C.wood); X.vc.box(mx, y0 + 1, mz, .3, .3, .5, C.metal);
  X.boxes.push(addBoxDyn(h.x - (Math.abs(c) > .5 ? w : d) / 2, h.x + (Math.abs(c) > .5 ? w : d) / 2, h.z - (Math.abs(c) > .5 ? d : w) / 2, h.z + (Math.abs(c) > .5 ? d : w) / 2, y0 + H + rh, y0 - 1));
}
// casa por la que se entra: la del terreno (con muebles y cajones)
// casas de la ciudad: muros repellados de colores y tejas de varios tonos (como las del resto del mapa, con marco, postigos y porche)
let HM = null;
function houseMats() { if (HM) return HM; const w = TX.wallTex().map, rf = TX.roofTex().map;
  HM = { wall: [0xe8dcc0, 0xc8d4d8, 0xf0dca0, 0xd8b8a0, 0xb8ccb0, 0xf2eee4, 0xd0c4b0, 0xb8c8e0, 0xe4c4b4, 0xc89a80].map(c => PI.casaNA(new THREE.MeshLambertMaterial({ map: w, color: c }))),
    roof: [0x8a4a34, 0x4a4c50, 0x6a4a38, 0x5a6470, 0x9a5a3a].map(c => PI.tejaNA(new THREE.MeshLambertMaterial({ map: rf, color: c }))) }; return HM; }
function realHouse(X, h) {
  const ry = { s: 0, n: Math.PI, e: Math.PI / 2, w: -Math.PI / 2 }[h.face], HMt = houseMats();
  K.cottage(X.ch, { x: h.x, z: h.z, ry, w: h.w, d: h.d, h: h.h, rh: 2.2, wall: HMt.wall[h.col % HMt.wall.length], roof: HMt.roof[(h.col >> 1) % HMt.roof.length], door: -1.3, porch: h.porch, chimney: h.col % 4 === 0,
    win: [['f', 1.9], ['l', 0], ['r', 0], ['b', -1.5], ['b', 1.8]],
    furn: [['night', -h.w / 2 + .8, -h.d / 2 + .7, [.5, .55, .45], K.M.wood], [null, -h.w / 2 + 1.6, -h.d / 2 + 2, [1.5, .45, 2.1], K.M.sheet], ['wardrobe', .4, -h.d / 2 + .45, [1.3, 2, .55], K.M.wood],
      ['kitchen', h.w / 2 - 1.5, h.d / 2 - .5, [2.2, .9, .6], K.M.wood], ['fridge', h.w / 2 - .6, -h.d / 2 + 1.5, [.8, 1.8, .7], K.M.white], [null, 1, .4, [1.3, .76, .8], K.M.wood]] });
}

// ---------------------------------------------------------------- calles: asfalto, banquetas, rayas, coladeras
function streets(X, x0, z0, x1, z1, y0) {
  const gx0 = Math.max(x0, MET.x0 - AW / 2), gx1 = Math.min(x1, MET.x1 + AW / 2), gz0 = Math.max(z0, MET.z0 - SW / 2), gz1 = Math.min(z1, MET.z1 + SW / 2);
  if (gx0 < gx1 && gz0 < gz1) X.asph.quad([gx0, y0 + .03, gz1], [gx1, y0 + .03, gz1], [gx1, y0 + .03, gz0], [gx0, y0 + .03, gz0], [gx0 / 7, -gz1 / 7, gx1 / 7, -gz0 / 7], C.white);
  const yp = y0 + .055, W = C.white, Y = C.yellow, inC = (x, z) => x >= x0 && x < x1 && z >= z0 && z < z1;
  const dash = (ax, az, bx, bz, col, on = 3, off = 6, w = .15) => { const L = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / L, dz = (bz - az) / L, nx = -dz * w / 2, nz = dx * w / 2;
    for (let t = 0; t < L; t += on + off) { const e = Math.min(L, t + on), px = ax + dx * t, pz = az + dz * t, qx = ax + dx * e, qz = az + dz * e; if (!inC((px + qx) / 2, (pz + qz) / 2)) continue; X.paint.quad([px - nx, yp, pz - nz], [qx - nx, yp, qz - nz], [qx + nx, yp, qz + nz], [px + nx, yp, pz + nz], [0, 0, 1, 1], col); } };
  const solidL = (ax, az, bx, bz, col) => dash(ax, az, bx, bz, col, 4, 0);
  // avenidas (norte-sur): doble raya amarilla y carriles
  for (let i = 0; i < AVE.length; i++) { const x = AVE[i]; if (x < x0 - 10 || x > x1 + 10) continue;
    for (let j = 0; j < NS; j++) { if ((i === 4 || i === 5) && j >= 8 && j <= 16) continue; const za = STR[j] + SW / 2 + 1, zb = STR[j + 1] - SW / 2 - 1; if (zb < z0 || za > z1) continue;
      for (const o of [-.18, .18]) solidL(x + o, za, x + o, zb, Y); for (const o of [-4.5, 4.5]) dash(x + o, za, x + o, zb, W); } }
  // calles (oriente-poniente): raya blanca discontinua
  for (let j = 0; j <= NS; j++) { const z = STR[j]; if (z < z0 - 10 || z > z1 + 10) continue;
    for (let i = 0; i < AVE.length - 1; i++) { if (j >= 9 && j <= 16 && i >= 3 && i <= 5) continue; dash(AVE[i] + AW / 2 + 1, z, AVE[i + 1] - AW / 2 - 1, z, W, 3, 5); } }
  // Gran Vía
  dash(GV.ax, GV.az, GV.bx, GV.bz, Y, 4, 0, .3);
  // pasos peatonales en cada cruce
  for (let i = 0; i < AVE.length; i++) for (let j = 0; j <= NS; j++) { const x = AVE[i], z = STR[j]; if (!inC(x, z) || inPark(x, z, -2)) continue;
    for (const e of [-1, 1]) { for (let k = -AW / 2 + 1; k < AW / 2 - .5; k += 1.4) { const zz = z + e * (SW / 2 + 1.6); X.paint.quad([x + k, yp, zz + 1.4], [x + k + .7, yp, zz + 1.4], [x + k + .7, yp, zz - 1.4], [x + k, yp, zz - 1.4], [0, 0, 1, 1], W); }
      for (let k = -SW / 2 + 1; k < SW / 2 - .5; k += 1.4) { const xx = x + e * (AW / 2 + 1.6); X.paint.quad([xx - 1.4, yp, z + k + .7], [xx + 1.4, yp, z + k + .7], [xx + 1.4, yp, z + k], [xx - 1.4, yp, z + k], [0, 0, 1, 1], W); } }
    // coladera (tapa de alcantarilla) a un lado del cruce
    const mx = x + 4.5, mz = z + (hash(x, z) < .5 ? -2.5 : 2.5); X.vc.geo(geos().cyl, mtx(mx, y0 + .02, mz, .8, .05, .8).clone(), C.dark); X.manholes.push({ x: mx, z: mz });
  }
}
// banqueta de una manzana (o de cada pedazo cortado por la Gran Vía)
function sidewalk(X, pieces, y0, grass) {
  const top = y0 + .18;
  for (const pts of pieces) {
    X.walk.poly(pts, top, C.white, 3);
    for (let q = 0; q < pts.length; q++) { const a = pts[q], b = pts[(q + 1) % pts.length]; X.vc.quad([b[0], y0, b[1]], [a[0], y0, a[1]], [a[0], top, a[1]], [b[0], top, b[1]], [0, 0, 1, 1], C.curb); }
  }
  if (grass) X.grass.poly(grass, top + .035, C.white, 6);
}

// ---------------------------------------------------------------- mobiliario urbano
function tree(X, x, z, y, s = 1) {
  const g = geos(); X.vc.geo(g.cyl6, mtx(x, y, z, .18 * s, 3.2 * s, .18 * s).clone(), C.bark);
  const k = hash(x, z), lc = [C.leaf, hex(0x5a7a34), hex(0x3e5a2a), hex(0x6a6a30)][Math.floor(k * 4)];
  X.copa.geo(g.ico2, mtx(x, y + 4 * s, z, 2 * s, 1.7 * s, 2 * s, k * 6).clone(), lc); X.copa.geo(g.ico2, mtx(x + .8 * s, y + 3.3 * s, z + .4 * s, 1.3 * s, 1.1 * s, 1.3 * s, k * 3).clone(), lc);
  X.boxes.push(addBoxDyn(x - .25, x + .25, z - .25, z + .25, y + 3, y - .5));
}
function lamp(X, x, z, y, ry) {
  const dx = Math.sin(ry), dz = Math.cos(ry); X.vc.box(x, y, z, .18, 7, .18, C.dark); X.vc.geo(geos().box, mtx(x + dx * 1.1, y + 6.9, z + dz * 1.1, .12, .12, 2.2, ry).clone(), C.dark);
  X.lamp.box(x + dx * 2.1, y + 6.7, z + dz * 2.1, .5, .2, .8, C.white, ry); X.boxes.push(addBoxDyn(x - .12, x + .12, z - .12, z + .12, y + 7, y - .5));
}
// cable de luz que cuelga entre dos puntos
function cable(X, a, b, sag = .7) { const n = 10; for (let s = 0; s < n; s++) { const t0 = s / n, t1 = (s + 1) / n, f = t => 4 * t * (1 - t) * sag; X.lines.push(a[0] + (b[0] - a[0]) * t0, a[1] + (b[1] - a[1]) * t0 - f(t0), a[2] + (b[2] - a[2]) * t0, a[0] + (b[0] - a[0]) * t1, a[1] + (b[1] - a[1]) * t1 - f(t1), a[2] + (b[2] - a[2]) * t1); } }
// semáforo en la esquina: poste, brazo sobre la calle y las tres luces (unos siguen prendidos en rojo o en ámbar parpadeante)
function trafficLight(X, x, z, y, ry) {
  const dx = Math.sin(ry), dz = Math.cos(ry); X.vc.box(x, y, z, .22, 6.2, .22, C.dark); X.vc.geo(geos().box, mtx(x + dx * 3, y + 6, z + dz * 3, .14, .14, 6, ry).clone(), C.dark);
  if (!CA.semaforos(X, x, y, z, ry)) for (const k of [2.6, 5.4]) { const hx = x + dx * k, hz = z + dz * k; X.vc.box(hx, y + 4.9, hz, .42, 1.15, .42, hex(0x2a2c1e), ry); const lit = hash(hx, hz);
    for (let q = 0; q < 3; q++) { const col = q === 0 ? (lit < .4 ? hex(0xff3020) : hex(0x5a1810)) : q === 1 ? (lit > .85 ? hex(0xffb020) : hex(0x5a4010)) : hex(0x10401a); (q === 0 && lit < .4 || q === 1 && lit > .85 ? X.lamp : X.vc).box(hx + Math.cos(ry) * .22, y + 5.7 - q * .36, hz - Math.sin(ry) * .22, .24, .24, .06, col, ry); } }
  X.boxes.push(addBoxDyn(x - .15, x + .15, z - .15, z + .15, y + 6.2, y - .5));
}
// poste de luz de madera con cruceta (colonias)
function woodPole(X, x, z, y) { X.vc.geo(geos().cyl6, mtx(x, y, z, .16, 8.2, .16).clone(), hex(0x5a4430)); X.vc.box(x, y + 7.6, z, 1.8, .14, .14, hex(0x4a3a2a)); X.vc.geo(geos().cyl, mtx(x + .5, y + 6.8, z, .22, .6, .22).clone(), C.metal);
  X.boxes.push(addBoxDyn(x - .2, x + .2, z - .2, z + .2, y + 8, y - .5)); }
function hydrant(X, x, z, y) { const g = geos(); X.vc.geo(g.cyl, mtx(x, y, z, .17, .7, .17).clone(), C.red); X.vc.geo(g.sph, mtx(x, y + .72, z, .17, .12, .17).clone(), C.red); X.vc.box(x, y + .4, z, .5, .12, .12, C.red); }
function bin(X, x, z, y) { X.vc.geo(geos().cyl, mtx(x, y, z, .3, .95, .3).clone(), hex(0x2a4a32)); }
function newsBox(X, x, z, y, ry) { X.vc.box(x, y, z, .55, 1.1, .5, [C.blue, C.red, C.yellow][Math.floor(hash(x, z) * 3)], ry); }
function bench(X, x, z, y, ry) { X.vc.box(x, y + .42, z, 1.8, .08, .5, C.wood, ry); const dx = Math.cos(ry) * .8, dz = -Math.sin(ry) * .8; for (const e of [-1, 1]) X.vc.box(x + dx * e, y, z + dz * e, .1, .42, .45, C.dark, ry); }
function metroEntrance(X, x, z, y, ry) { // boca del metro: barandal, escaleras que bajan y faroles verdes
  const c = Math.cos(ry), s = Math.sin(ry), P = (lx, lz) => [x + lx * c + lz * s, z - lx * s + lz * c];
  for (const e of [-1, 1]) { const [a, b] = P(e * 1.5, 0); X.vc.box(a, y, b, Math.abs(c) > .5 ? .08 : 5, 1.05, Math.abs(c) > .5 ? 5 : .08, C.green); }
  { const [a, b] = P(0, -2.5); X.vc.box(a, y, b, Math.abs(c) > .5 ? 3 : .08, 1.05, Math.abs(c) > .5 ? .08 : 3, C.green); }
  { const q = [P(-1.45, -2.45), P(1.45, -2.45), P(1.45, 2.45), P(-1.45, 2.45)]; X.paint.poly(q, y + .012, C.black, 1); // el hueco oscuro de la escalera
    for (let k = 0; k < 4; k++) { const z0 = -2.4 + k * .5; X.paint.poly([P(-1.4, z0), P(1.4, z0), P(1.4, z0 + .08), P(-1.4, z0 + .08)], y + .014, C.conc, 1); } }
  for (const e of [-1, 1]) { const [a, b] = P(e * 1.5, 2.4); X.vc.box(a, y, b, .1, 2.4, .1, C.green); X.lamp.box(a, y + 2.4, b, .35, .35, .35, C.white); }
  const [a, b] = P(0, -2.6); const u = signUV(signIdx('METRO')); X.sign.quad(...(Math.abs(c) > .5 ? [[a + 1.2 * c, y + 1.1, b - 1.2 * s - .05 * c], [a - 1.2 * c, y + 1.1, b + 1.2 * s - .05 * c], [a - 1.2 * c, y + 1.7, b + 1.2 * s - .05 * c], [a + 1.2 * c, y + 1.7, b - 1.2 * s - .05 * c]] : [[a, y + 1.1, b + 1.2], [a, y + 1.1, b - 1.2], [a, y + 1.7, b - 1.2], [a, y + 1.7, b + 1.2]]), [u[0], u[1], u[0] + u[2], u[1] + u[3]], C.white);
  // la boca está bloqueada abajo: no se cae nadie
  const [bx, bz] = P(0, 0); X.boxes.push(addBoxDyn(bx - 1.6, bx + 1.6, bz - 1.6, bz + 1.6, y + 1.05, y - 4));
}
function blockProps(X, P, y0, r) {
  const top = y0 + .18, dist = P.j >= 23 ? 'fin' : P.j >= 17 ? 'mid' : P.j >= 8 ? 'lux' : 'up';
  const edges = [[P.bx0, P.bz0 + 1, P.bx1, P.bz0 + 1, 0], [P.bx0, P.bz1 - 1, P.bx1, P.bz1 - 1, Math.PI], [P.bx0 + 1, P.bz0, P.bx0 + 1, P.bz1, Math.PI / 2], [P.bx1 - 1, P.bz0, P.bx1 - 1, P.bz1, -Math.PI / 2]];
  const ok = (x, z) => gvDist(x, z) > GV.w / 2 + 1 && !inPark(x, z, 1);
  for (const [ax, az, bx, bz, ry] of edges) {
    const L = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / L, dz = (bz - az) / L;
    let prev = null; for (let t = 6; t < L - 4; t += 26) { const x = ax + dx * t, z = az + dz * t; if (!ok(x, z)) { prev = null; continue; } lamp(X, x, z, top, ry + Math.PI); const tp = [x, top + 6.85, z]; if (prev) { cable(X, prev, tp, .6); cable(X, [prev[0], prev[1] - .35, prev[2]], [tp[0], tp[1] - .35, tp[2]], .8); } prev = tp; }
    for (let k = 0; k < 2; k++) if (r() < .5) { const t = 4 + r() * (L - 8), x = ax + dx * t, z = az + dz * t; if (ok(x, z)) for (let q = 0; q < 3 + r() * 4; q++) X.vc.geo(geos().sph, mtx(x + (r() - .5) * 1.6, top + .25, z + (r() - .5) * 1.6, .35 + r() * .2, .3, .35 + r() * .2, r() * 6).clone(), hex(0x18181a)); } // bolsas de basura
    if (dist !== 'fin') for (let t = 14; t < L - 8; t += 13) { const x = ax + dx * t + (ry === 0 ? 0 : 0), z = az + dz * t; if (ok(x, z) && r() < .7) tree(X, x + Math.sin(ry) * .4, z + Math.cos(ry) * .4, top, .8 + r() * .4); }
    for (let k = 0; k < 2; k++) { const t = 3 + r() * (L - 6), x = ax + dx * t, z = az + dz * t; if (!ok(x, z)) continue; const q = r(); if (q < .35) bin(X, x, z, top); else if (q < .6) newsBox(X, x, z, top, ry); else if (q < .7) bench(X, x, z, top, ry); }
  }
  hydrant(X, P.bx0 + 1.2, P.bz0 + 1.2, top); hydrant(X, P.bx1 - 1.2, P.bz1 - 1.2, top);
  if ((P.i * 7 + P.j * 3) % 9 === 0 && ok(P.bx0 + 3, P.bz0 + 8)) metroEntrance(X, P.bx0 + 2.6, P.bz0 + 10, top, 0);
}

// ---------------------------------------------------------------- estatuas inventadas
function pedestal(X, x, z, y, w, h) { X.vc.box(x, y, z, w + 3, .8, w + 3, C.stone); X.vc.box(x, y + .8, z, w + 1.4, .8, w + 1.4, C.stone); X.vc.box(x, y + 1.6, z, w, h, w, C.stone); X.vc.box(x, y + 1.6 + h, z, w + .8, .6, w + .8, C.stone);
  X.boxes.push(addBoxDyn(x - w / 2 - 1.5, x + w / 2 + 1.5, z - w / 2 - 1.5, z + w / 2 + 1.5, y + 2.2 + h, y - 1)); return y + 2.2 + h; }
// La Dama de la Aurora: mujer con túnica que levanta un disco de sol con rayos; en la otra mano, una rama de olivo
function dama(X, x, z, y) {
  const g = geos(), B = hex(0x6f8a74), top = pedestal(X, x, z, y, 9, 9), s = 1.6;
  X.vc.geo(g.robe, mtx(x, top, z, 2.4 * s, 6 * s, 2.1 * s).clone(), B); X.vc.geo(g.cyl, mtx(x, top + 5.6 * s, z, 1.25 * s, .5 * s, 1.05 * s).clone(), B); // túnica y cinto
  X.vc.geo(g.cyl, mtx(x, top + 5.5 * s, z, 1.05 * s, 3 * s, .85 * s).clone(), B); // torso
  X.vc.geo(g.sph, mtx(x, top + 9.1 * s, z, .7 * s, .85 * s, .7 * s).clone(), B); // cabeza
  X.vc.geo(g.cone, mtx(x, top + 8.2 * s, z - .5 * s, 1 * s, 2.2 * s, .7 * s, 0, .25).clone(), B); // cabello largo
  X.vc.geo(g.cyl, mtx(x + 1.1 * s, top + 8 * s, z, .3 * s, 4.2 * s, .3 * s, 0, 0, -.35).clone(), B); // brazo alzado
  const sx = x + 2.6 * s, sy = top + 12.2 * s; X.vc.geo(g.cyl, mtx(sx, sy, z, 1.3 * s, .25 * s, 1.3 * s, 0, Math.PI / 2).clone(), hex(0xb8a050)); // disco del sol
  for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; X.vc.geo(g.box, mtx(sx + Math.cos(a) * 1.9 * s, sy + Math.sin(a) * 1.9 * s - .45 * s, z, .18 * s, .9 * s, .14 * s, 0, 0, a - Math.PI / 2).clone(), hex(0xb8a050)); }
  X.vc.geo(g.cyl, mtx(x - 1.2 * s, top + 5.4 * s, z + .3 * s, .28 * s, 3 * s, .28 * s, 0, 0, .25).clone(), B); // brazo bajo
  for (let k = 0; k < 5; k++) X.vc.geo(g.ico, mtx(x - 1.9 * s, top + (4.6 + k * .5) * s, z + .6 * s, .3 * s, .45 * s, .2 * s).clone(), hex(0x56705a)); // rama
  const u = signUV(signIdx('NUEVA AURORA')); X.sign.quad([x - 3, top - 5, z + 4.53], [x + 3, top - 5, z + 4.53], [x + 3, top - 3.5, z + 4.53], [x - 3, top - 3.5, z + 4.53], [u[0], u[1], u[0] + u[2], u[1] + u[3]], C.white);
}
// El Jinete: caballo encabritado con su jinete y la espada abajo
function jinete(X, x, z, y, ry = 0) {
  const g = geos(), B = hex(0x4e5e4a), top = pedestal(X, x, z, y, 6, 4), c = Math.cos(ry), s = Math.sin(ry), P = (lx, ly, lz) => [x + lx * c + lz * s, top + ly, z - lx * s + lz * c];
  const at = (geo, lx, ly, lz, sx, sy, sz, rx = 0, rz = 0) => { const [a, b, cc] = P(lx, ly, lz); X.vc.geo(geo, mtx(a, b, cc, sx, sy, sz, ry, rx, rz).clone(), B); };
  at(g.box, 0, 2.2, 0, 1.4, 1.5, 3.8, -.35); at(g.box, 0, 3.6, 2, .8, 2.2, .9, .6); at(g.box, 0, 4.6, 2.9, .6, .6, 1.4, .9); // cuerpo, cuello, cabeza
  for (const e of [-.45, .45]) { at(g.box, e, 0, -1.2, .35, 2.4, .35); at(g.box, e, 2.6, 1.6, .3, 1.8, .3, -1.1); } // patas
  at(g.box, 0, 2.8, -2.2, .3, .3, 1.8, .8); // cola
  at(g.box, 0, 3.6, .1, 1, 1.8, .7); at(g.sph, 0, 5.7, .2, .4, .48, .4); at(g.box, -.7, 3.4, .5, .25, .25, 2, -.3); at(g.box, .75, 4.4, .2, .25, 1.6, .25, 0, .4); // jinete
}
// Columna de los Fundadores, con un pebetero de bronce arriba
function columna(X, x, z, y) {
  const g = geos(); X.vc.box(x, y, z, 14, 1, 14, C.stone); X.vc.box(x, y + 1, z, 9, 5, 9, C.stone);
  X.vc.geo(g.cyl, mtx(x, y + 6, z, 1.8, 30, 1.8).clone(), C.stone); for (let k = 1; k < 6; k++) X.vc.geo(g.torus, mtx(x, y + 6 + k * 5, z, 1.85, 1.85, 1.85, 0, Math.PI / 2).clone(), hex(0xb8a060));
  X.vc.box(x, y + 36, z, 4.4, 1.4, 4.4, C.stone); X.vc.geo(g.cone, mtx(x, y + 37.4, z, 1.8, -2.2, 1.8).clone(), hex(0x8a7a40)); X.vc.geo(g.cyl, mtx(x, y + 37.4, z, 1.9, .5, 1.9).clone(), hex(0x8a7a40));
  X.lamp.box(x, y + 37.9, z, 1.4, 1.4, 1.4, C.white);
  for (const [a, b] of [[-5.5, 0], [5.5, 0], [0, -5.5], [0, 5.5]]) { X.vc.box(x + a, y + 1, z + b, 1.6, 2.4, 1.6, C.stone); X.vc.geo(g.sph, mtx(x + a, y + 4.2, z + b, .8, .8, .8).clone(), hex(0x4e5e4a)); }
  X.boxes.push(addBoxDyn(x - 7, x + 7, z - 7, z + 7, y + 6, y - 1));
}
// Fuente de los Tres Ríos: tres figuras de espaldas vierten agua en la pila
function fuente(X, x, z, y) {
  const g = geos(); X.vc.geo(g.cyl, mtx(x, y, z, 9, .9, 9).clone(), C.stone); X.paint.poly(Array.from({ length: 20 }, (_, k) => [x + Math.cos(k / 20 * 6.283) * 8.4, z + Math.sin(k / 20 * 6.283) * 8.4]), y + .93, hex(0x2c4a52), 1);
  X.vc.geo(g.cyl, mtx(x, y, z, 1.6, 3, 1.6).clone(), C.stone); X.vc.geo(g.cyl, mtx(x, y + 3, z, 3.4, .4, 3.4).clone(), C.stone);
  for (let k = 0; k < 3; k++) { const a = k / 3 * Math.PI * 2, px = x + Math.cos(a) * 1.2, pz = z + Math.sin(a) * 1.2, B = hex(0x5a6e5a);
    X.vc.geo(g.cone, mtx(px, y + 3.4, pz, .7, 2.4, .7).clone(), B); X.vc.geo(g.sph, mtx(px, y + 6.1, pz, .35, .42, .35).clone(), B);
    X.vc.geo(g.cyl, mtx(px + Math.cos(a) * .9, y + 4.4, pz + Math.sin(a) * .9, .45, .6, .45, 0, 0, 0).clone(), B); // cántaro
    X.paint.geo(g.box, mtx(px + Math.cos(a) * 1.8, y + .9, pz + Math.sin(a) * 1.8, .25, 3.4, .25, -a).clone(), hex(0x9ab8c0)); } // chorro
  X.boxes.push(addBoxDyn(x - 8.6, x + 8.6, z - 8.6, z + 8.6, y + .9, y - 1));
}

// ---------------------------------------------------------------- manzanas especiales
function bigSign(X, text, x, y, z, w, face) { const u = signUV(signIdx(text)), uv = [u[0], u[1], u[0] + u[2], u[1] + u[3]], h = w / 4;
  if (face === 'n') X.sign.quad([x + w / 2, y, z], [x - w / 2, y, z], [x - w / 2, y + h, z], [x + w / 2, y + h, z], uv, C.white); else X.sign.quad([x - w / 2, y, z], [x + w / 2, y, z], [x + w / 2, y + h, z], [x - w / 2, y + h, z], uv, C.white); }
function cathedral(X, P, y0) { // a lo largo de la manzana: la fachada con sus dos torres mira a la avenida del poniente
  const L = 54, W = 26, H = 17, cx = P.bx0 + WALK + 12 + L / 2, cz = P.cz, fx = cx - L / 2, g = geos(), slate = hex(0x4a5458);
  const r = K.hollow(X.ch, cx, cz, L, W, H, y0, X.stoneMat(), [{ s: 'w', c: 0, w: 4 }], { kind: 'big', light: 30, lampStep: 10, noZ: true });
  // dos torres al frente, a los lados de la puerta, con chapitel de pizarra
  for (const e of [-1, 1]) { const tx = fx - 4, tz = cz + e * 8.5; X.vc.box(tx, y0, tz, 8, 42, 8, C.stone); X.vc.box(tx, y0 + 42, tz, 8.8, 1, 8.8, C.stone); X.vc.geo(g.cone4, mtx(tx, y0 + 43, tz, 5.8, 17, 5.8).clone(), slate);
    X.vc.geo(g.box, mtx(tx, y0 + 60, tz, .25, 3, .25).clone(), C.gold); X.vc.geo(g.box, mtx(tx, y0 + 61, tz, 1.4, .25, .25).clone(), C.gold);
    for (let k = 0; k < 3; k++) { const yy = y0 + 18 + k * 8; X.vc.quad([tx - 4.03, yy, tz - 1], [tx - 4.03, yy, tz + 1], [tx - 4.03, yy + 5, tz + 1], [tx - 4.03, yy + 5, tz - 1], [0, 0, 1, 1], C.glassD); }
    X.boxes.push(addBoxDyn(tx - 4, tx + 4, tz - 4, tz + 4, y0 + 42, y0 - 1)); }
  // fachada: escalinata, pórtico con arco, rosetón y frontón
  X.vc.box(fx - 2.2, y0 - .05, cz, 4.4, .12, 9, C.stone); // atrio de piedra
  X.vc.box(fx - .35, y0 + 3.6, cz, .5, 1.2, 6, C.stone); for (const e of [-1, 1]) X.vc.box(fx - .35, y0, cz + e * 2.6, .6, 3.6, .8, C.stone);
  X.vc.geo(g.cyl, mtx(fx - .25, y0 + 11, cz, 3.6, .2, 3.6, 0, 0, Math.PI / 2).clone(), hex(0x3a2a5a)); X.vc.geo(g.torus, mtx(fx - .4, y0 + 11, cz, 3.7, 3.7, 3.7, Math.PI / 2).clone(), C.stone);
  for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; X.vc.geo(g.box, mtx(fx - .4, y0 + 11 + Math.sin(a) * 1.8, cz + Math.cos(a) * 1.8, .1, .12, 3.4, 0, -a, 0).clone(), C.stone); }
  const rh = 8, A = [fx, y0 + H, cz - W / 2 - .6], B = [fx, y0 + H, cz + W / 2 + .6], E = [fx, y0 + H + rh, cz], A2 = [fx + L, y0 + H, cz - W / 2 - .6], B2 = [fx + L, y0 + H, cz + W / 2 + .6], E2 = [fx + L, y0 + H + rh, cz];
  X.roof.quad(A2, A, E, E2, [0, 0, 10, 3], slate); X.roof.quad(B, B2, E2, E, [0, 0, 10, 3], slate);
  X.roof.quad(A, A2, [A2[0], A2[1] - .5, A2[2]], [A[0], A[1] - .5, A[2]], [0, 0, 10, .2], slate); X.roof.quad(B2, B, [B[0], B[1] - .5, B[2]], [B2[0], B2[1] - .5, B2[2]], [0, 0, 10, .2], slate); // canto del techo (que no se vea de papel)
  X.vc.quad([fx - .02, y0 + H, cz - W / 2], [fx - .02, y0 + H, cz + W / 2], E, E, [0, 0, 1, 1], C.stone); X.vc.quad([fx + L + .02, y0 + H, cz + W / 2], [fx + L + .02, y0 + H, cz - W / 2], E2, E2, [0, 0, 1, 1], C.stone);
  X.vc.box(fx + L / 2, y0 + H, cz, L + 1, .5, W + 1, C.stone, 0, 0, 15); // cornisa
  // vitrales y contrafuertes en los costados; ábside al fondo
  for (let k = 0; k < 6; k++) { const xx = fx + 6 + k * 8.4; for (const e of [-1, 1]) { const zz = cz + e * (W / 2 + .03), q = [[xx - 1.3, y0 + 4.5], [xx + 1.3, y0 + 4.5], [xx + 1.3, y0 + 13], [xx - 1.3, y0 + 13]].map(([a, y]) => [a, y, zz]);
      if (e > 0) X.vc.quad(q[0], q[1], q[2], q[3], [0, 0, 1, 1], hex(0x3a3060)); else X.vc.quad(q[1], q[0], q[3], q[2], [0, 0, 1, 1], hex(0x3a3060));
      X.vc.box(xx + 4.2, y0, cz + e * (W / 2 + .8), 1.4, H - 2, 1.6, C.stone); X.vc.geo(g.cone4, mtx(xx + 4.2, y0 + H - 2, cz + e * (W / 2 + .8), 1, 3, 1.1).clone(), slate); } }
  X.vc.geo(g.hcyl, mtx(fx + L, y0, cz, 9, H - 3, 9).clone(), C.stone); X.vc.geo(g.hcone, mtx(fx + L, y0 + H - 3, cz, 9.4, 6, 9.4).clone(), slate); X.boxes.push(addBoxDyn(fx + L, fx + L + 9, cz - 9, cz + 9, y0 + H, y0 - 1));
  // adentro: bancas en dos filas mirando al altar
  const rs = -Math.PI / 2, Pp = (lx, lz) => [cx - lz, cz + lx]; const pews = []; for (let k = 0; k < 8; k++) for (const e of [-1, 1]) pews.push([null, e * 6, 14 - k * 4.2, [8, .9, .7], K.M.wood]);
  pews.push(['counter', 0, -L / 2 + 4, [5, 1.1, 1.5], K.M.white], ['boxes', 9, -L / 2 + 3, [1.5, 1, 1.5], K.M.wood], ['medcab', -10, -L / 2 + 2.5, [1.5, 2, .5], K.M.wood]);
  K.furnish(X.ch, Pp, rs, y0, pews);
  return r;
}
function station(X, P, y0) { // Estación Central: gran vestíbulo con columnas, reloj y andenes cerrados
  const cx = P.cx, cz = P.cz, W = 84, D = 38, H = 14;
  K.hollow(X.ch, cx, cz, W, D, H, y0, X.stoneMat(), [{ s: 'n', c: -16, w: 4 }, { s: 'n', c: 16, w: 4 }, { s: 's', c: 0, w: 4 }], { kind: 'big', light: 34, lampStep: 9, glass: ['e', 'w'] });
  for (let k = -4; k <= 4; k++) { const x = cx + k * 9.5; X.vc.geo(geos().cyl, mtx(x, y0, cz - D / 2 - 2.4, .9, H + 2, .9).clone(), C.stone); }
  X.vc.box(cx, y0 + H, cz - D / 2 - 2.4, W + 2, 3, 3.4, C.stone); X.vc.box(cx, y0 + H + .35, cz, W + 1, 4, D + 1, C.stone, 0, 0, 63);
  X.vc.geo(geos().cyl, mtx(cx, y0 + H + 7, cz - D / 2 - .5, 3, .4, 3, 0, Math.PI / 2).clone(), C.white); X.vc.geo(geos().torus, mtx(cx, y0 + H + 7, cz - D / 2 - .75, 3.05, 3.05, 3.05).clone(), C.gold);
  X.vc.geo(geos().box, mtx(cx, y0 + H + 7, cz - D / 2 - .8, .2, 2.4, .1, 0, 0, .4).clone(), C.black); X.vc.geo(geos().box, mtx(cx, y0 + H + 7, cz - D / 2 - .8, .2, 1.6, .1, 0, 0, 2.2).clone(), C.black);
  X.vc.box(cx, y0 + H + 4.35, cz - D / 2 - .5, 16, 6, 1, C.stone); bigSign(X, 'ESTACIÓN CENTRAL', cx, y0 + H + 1, cz - D / 2 - 4.15, 14, 'n');
  const fur = []; for (let k = -3; k <= 3; k++) fur.push([null, k * 9, 2, [5, .5, 1.6], K.M.wood]); fur.push(['counter', -30, 14, [8, 1.2, 1.2], K.M.wood], ['register', 30, 14, [3, 1.1, .8], K.M.wood], ['suitcase', -10, -12, [1, .6, .8], K.M.bag], ['suitcase', 12, -10, [1, .6, .8], K.M.bag], ['boxes', 36, -14, [2, 1, 2], K.M.wood]);
  K.furnish(X.ch, (lx, lz) => [cx + lx, cz + lz], 0, y0, fur);
  for (let k = 0; k < 6; k++) K.hooks.spawn?.(cx + (hash(k, cx) - .5) * 70, cz + (hash(cz, k) - .5) * 28, false);
}
function bastion(X, P, y0) { // El Bastión: los sobrevivientes amurallaron la manzana con contenedores, autos y costales
  const x0 = P.bx0 + 2, x1 = P.bx1 - 2, z0 = P.bz0 + 2, z1 = P.bz1 - 2, gate = (x0 + x1) / 2, top = y0 + .18, CT = [hex(0x8a3a24), hex(0x2a5a7a), hex(0x4a6a3a), hex(0x8a7a2a), hex(0x6a6a6a)];
  const wallSeg = (ax, az, bx, bz) => { const L = Math.hypot(bx - ax, bz - az), alongX = Math.abs(bx - ax) > Math.abs(bz - az); let t = 0, k = 0;
    while (t < L - .5) { const len = Math.min(6.1, L - t), mx = alongX ? ax + Math.sign(bx - ax) * (t + len / 2) : ax, mz = alongX ? az : az + Math.sign(bz - az) * (t + len / 2), col = CT[Math.floor(hash(mx, mz) * CT.length)];
      X.vc.box(mx, top, mz, alongX ? len : 2.4, 2.6, alongX ? 2.4 : len, col); if (hash(mz, mx) < .5) X.vc.box(mx, top + 2.6, mz, alongX ? len * .9 : 2.4, 2.6, alongX ? 2.4 : len * .9, CT[(Math.floor(hash(mx, mz) * 9) + 2) % CT.length]);
      X.boxes.push(addBoxDyn(mx - (alongX ? len / 2 : 1.2), mx + (alongX ? len / 2 : 1.2), mz - (alongX ? 1.2 : len / 2), mz + (alongX ? 1.2 : len / 2), top + 3, y0 - 1)); t += len; k++; } };
  wallSeg(x0, z0, gate - 3, z0); wallSeg(gate + 3, z0, x1, z0); wallSeg(x0, z1, x1, z1); wallSeg(x0, z0 + 2.4, x0, z1 - 2.4); wallSeg(x1, z0 + 2.4, x1, z1 - 2.4);
  // portón de malla y torre de vigilancia
  for (const e of [-1, 1]) X.vc.box(gate + e * 3.2, top, z0, .3, 4, .3, C.metal); X.vc.box(gate, top + 3.8, z0, 6.6, .25, .25, C.metal);
  const bR = CA.bastionReal(X, top, gate, x0, x1, z0, z1, P.cx, P.cz);
  const bx = gate - 10, bz = z0 + 6; if (!bR) for (const [a, b] of [[-1.5, -1.5], [1.5, -1.5], [-1.5, 1.5], [1.5, 1.5]]) X.vc.box(bx + a, top, bz + b, .3, 7, .3, C.wood);
  if (!bR) { X.vc.box(bx, top + 7, bz, 4, .3, 4, C.wood); X.vc.box(bx, top + 7.3, bz - 2, 4, 1.1, .1, C.wood); X.vc.box(bx, top + 9, bz, 4.4, .2, 4.4, C.rust); }
  // costales, tiendas de campaña, fogata, huerto en macetas y letrero pintado
  if (!bR) for (let k = 0; k < 7; k++) X.vc.box(gate - 4.5 + (k % 3) * 1.1, top + Math.floor(k / 3) * .4, z0 + 2.2, 1, .4, .6, hex(0x8a7a5a));
  const tents = [[x0 + 12, z1 - 10], [x0 + 26, z1 - 10], [x1 - 14, z1 - 10], [x1 - 28, z1 - 11], [x0 + 14, z0 + 20]];
  if (!bR) for (const [tx, tz] of tents) { X.vc.geo(geos().cone4, mtx(tx, top, tz, 3, 2.6, 2.4).clone(), [hex(0x4a6a3a), hex(0x2a4a7a), hex(0x8a6a2a)][Math.floor(hash(tx, tz) * 3)]); X.boxes.push(addBoxDyn(tx - 2, tx + 2, tz - 1.7, tz + 1.7, top + 2.4, y0 - 1)); }
  if (!bR) X.vc.geo(geos().cyl, mtx(P.cx, top, P.cz, .5, .9, .5).clone(), C.rust); K.hooks.fire?.(P.cx, P.cz, top + .9, .6);
  for (let k = 0; k < 6; k++) { const px = P.cx + 14 + (k % 3) * 3, pz = P.cz - 4 + Math.floor(k / 3) * 3; X.vc.box(px, top, pz, 2.4, .5, 1.2, C.wood); X.vc.geo(geos().ico, mtx(px, top + .8, pz, .9, .5, .5).clone(), C.leaf); }
  K.crates(X.ch, x1 - 12, z0 + 6, top, 6); K.spot(X.ch, 'crate', x1 - 10.5, z0 + 6.5, top, 2);
  const u = signUV(signIdx('EL BASTIÓN')); X.sign.quad([gate + 3, top + 4.2, z0 - 1.25], [gate - 3, top + 4.2, z0 - 1.25], [gate - 3, top + 5.7, z0 - 1.25], [gate + 3, top + 5.7, z0 - 1.25], [u[0], u[1], u[0] + u[2], u[1] + u[3]], C.white);
}

// ---------------------------------------------------------------- Parque Central, plazas y colonias
const clipR = (pts, x0, z0, x1, z1) => { let p = pts; p = clipPoly(p, [1, 0], -x0); if (p.length < 3) return null; p = clipPoly(p, [-1, 0], x1); if (p.length < 3) return null; p = clipPoly(p, [0, 1], -z0); if (p.length < 3) return null; p = clipPoly(p, [0, -1], z1); return p.length >= 3 ? p : null; };
const rectP = (a, b, c, d) => [[a, c], [b, c], [b, d], [a, d]];
export const PARK = { fx: (PK.x0 + PK.x1) / 2, fz: (PK.z0 + PK.z1) / 2, pond: { x: PK.x1 - 75, z: PK.z1 - 110, r: 38 }, jin: { x: (PK.x0 + PK.x1) / 2, z: PK.z0 + 70 }, gaz: { x: PK.x0 + 70, z: PK.z1 - 90 } };
function parkPath(x, z) { const { fx, fz } = PARK; if (Math.abs(x - fx) < 4.5 || Math.abs(z - fz) < 4.5) return true; const L = Math.hypot(PK.x1 - PK.x0, PK.z1 - PK.z0), ux = (PK.x1 - PK.x0) / L, uz = (PK.z1 - PK.z0) / L;
  const d1 = Math.abs((x - PK.x0) * uz - (z - PK.z0) * ux), d2 = Math.abs((x - PK.x0) * uz + (z - PK.z1) * ux); return d1 < 3 || d2 < 3 || Math.hypot(x - fx, z - fz) < 16; }
function* park(X, x0, z0, x1, z1, y0) {
  const top = y0 + .18, s = clipR(rectP(PK.x0, PK.x1, PK.z0, PK.z1), x0, z0, x1, z1); if (!s) return;
  sidewalk(X, [s], y0, clipR(rectP(PK.x0 + 5, PK.x1 - 5, PK.z0 + 5, PK.z1 - 5), x0, z0, x1, z1));
  const { fx, fz } = PARK, yp = top + .07, pth = (pts) => { const c = clipR(pts, x0, z0, x1, z1); if (c) X.walk.poly(c, yp, hex(0xc8b89a), 3); };
  pth(rectP(fx - 4.5, fx + 4.5, PK.z0 + 5, PK.z1 - 5)); pth(rectP(PK.x0 + 5, PK.x1 - 5, fz - 4.5, fz + 4.5));
  for (const [ax, az, bx, bz] of [[PK.x0, PK.z0, PK.x1, PK.z1], [PK.x0, PK.z1, PK.x1, PK.z0]]) { const L = Math.hypot(bx - ax, bz - az), nx = -(bz - az) / L * 3, nz = (bx - ax) / L * 3; pth([[ax + nx, az + nz], [bx + nx, bz + nz], [bx - nx, bz - nz], [ax - nx, az - nz]]); }
  { const c = clipR(Array.from({ length: 24 }, (_, k) => [fx + Math.cos(k / 24 * 6.283) * 16, fz + Math.sin(k / 24 * 6.283) * 16]), x0, z0, x1, z1); if (c) X.walk.poly(c, yp + .03, hex(0xc8b89a), 3); }
  const pd = PARK.pond; { const c = clipR(Array.from({ length: 28 }, (_, k) => [pd.x + Math.cos(k / 28 * 6.283) * pd.r * (1 + .12 * Math.sin(k * 1.7)), pd.z + Math.sin(k / 28 * 6.283) * pd.r * .8]), x0, z0, x1, z1); if (c) X.paint.poly(c, top + .09, hex(0x31474a), 1); }
  const inC = (x, z) => x >= x0 && x < x1 && z >= z0 && z < z1;
  if (inC(fx, fz)) fuente(X, fx, fz, top);
  if (inC(PARK.jin.x, PARK.jin.z)) jinete(X, PARK.jin.x, PARK.jin.z, top, 0);
  const gz = PARK.gaz; if (inC(gz.x, gz.z)) { X.vc.geo(geos().cyl, mtx(gz.x, top, gz.z, 6, .5, 6).clone(), C.white); for (let k = 0; k < 8; k++) { const a = k / 8 * 6.283; X.vc.box(gz.x + Math.cos(a) * 5.4, top + .5, gz.z + Math.sin(a) * 5.4, .25, 3.2, .25, C.white); }
    X.vc.geo(geos().cone, mtx(gz.x, top + 3.7, gz.z, 6.6, 2.6, 6.6).clone(), hex(0x3a5a4a)); }
  const r = mulberry(Math.floor(x0 * 3 + z0 * 7)); yield 'park'; let nt = 0;
  for (let x = PK.x0 + 9; x < PK.x1 - 6; x += 11) for (let z = PK.z0 + 9; z < PK.z1 - 6; z += 11) { const tx = x + (r() - .5) * 7, tz = z + (r() - .5) * 7;
    if (!inC(tx, tz) || parkPath(tx, tz) || Math.hypot(tx - pd.x, (tz - pd.z) / .8) < pd.r + 4 || Math.hypot(tx - gz.x, tz - gz.z) < 10 || Math.hypot(tx - PARK.jin.x, tz - PARK.jin.z) < 10 || r() < .25) continue; tree(X, tx, tz, top, .9 + r() * .7); if (++nt % 25 === 0) yield 'tree'; }
  for (let t = PK.z0 + 20; t < PK.z1 - 10; t += 30) { if (inC(fx + 5.5, t)) { lamp(X, fx + 5.5, t, top, -Math.PI / 2); bench(X, fx - 5.6, t + 6, top, Math.PI / 2); } }
  for (let t = PK.x0 + 20; t < PK.x1 - 10; t += 30) { if (inC(t, fz + 5.5)) { lamp(X, t, fz + 5.5, top, Math.PI); bench(X, t + 6, fz - 5.6, top, 0); } }
}
function aurora(X, x0, z0, x1, z1, y0) { // Plaza de la Aurora, al sur de la ciudad
  const zA = MET.z1 + SW / 2, s = clipR(rectP(AUR.x - 125, AUR.x + 125, zA, 2928), x0, z0, x1, z1); if (!s) return;
  sidewalk(X, [s], y0); const top = y0 + .18, inC = (x, z) => x >= x0 && x < x1 && z >= z0 && z < z1;
  if (inC(AUR.x, AUR.z)) dama(X, AUR.x, AUR.z, top);
  for (const e of [-1, 1]) for (let z = zA + 12; z < 2920; z += 14) { const x = AUR.x + e * 60; if (inC(x, z)) tree(X, x, z, top, 1.1); const x2 = AUR.x + e * 100; if (inC(x2, z)) tree(X, x2, z, top, 1); if (inC(AUR.x + e * 30, z)) lamp(X, AUR.x + e * 30, z, top, e < 0 ? Math.PI / 2 : -Math.PI / 2); }
  for (const [dx, dz] of [[-40, -40], [40, -40], [-40, 40], [40, 40]]) { const x = AUR.x + dx, z = AUR.z + dz; if (!inC(x, z)) continue; X.vc.box(x, top, z, 12, .6, 6, C.stone); X.grass.poly(rectP(x - 5.6, x + 5.6, z - 2.6, z + 2.6), top + .65, C.white, 3);
    for (let k = 0; k < 6; k++) X.vc.geo(geos().ico, mtx(x - 4.5 + k * 1.8, top + .9, z + (k % 2 - .5) * 2, .6, .5, .6).clone(), [hex(0xc83a3a), hex(0xd8b030), hex(0xb050a0)][k % 3]); bench(X, x, z + (dz < 0 ? 5 : -5), top, dz < 0 ? Math.PI : 0); }
}
function luminosa(X, x0, z0, x1, z1, y0) { // Plaza Luminosa: anuncios enormes alrededor del cruce
  if (!(LUM.x + 60 > x0 && LUM.x - 60 < x1 && LUM.z + 60 > z0 && LUM.z - 60 < z1)) return;
  const spots = [[LUM.x - 32, LUM.z - 30, 0, 0], [LUM.x + 32, LUM.z - 28, 1, 0], [LUM.x - 30, LUM.z + 32, 2, Math.PI], [LUM.x + 33, LUM.z + 30, 3, Math.PI], [LUM.x - 36, LUM.z, 4, Math.PI / 2], [LUM.x + 36, LUM.z + 2, 5, -Math.PI / 2], [LUM.x, LUM.z - 38, 6, 0], [LUM.x + 2, LUM.z + 38, 7, Math.PI]];
  for (const [x, z, ad, ry] of spots) { if (!(x >= x0 && x < x1 && z >= z0 && z < z1)) continue; const top = y0 + .18, w = 18, h = 9, y = top + 9 + (ad % 3) * 4, c = Math.cos(ry), s = Math.sin(ry);
    X.vc.box(x, top, z, .8, y - top, .8, C.dark); X.vc.box(x, y - .3, z, Math.abs(c) > .5 ? w + 1 : 1.2, h + .6, Math.abs(c) > .5 ? 1.2 : w + 1, C.dark);
    const u = adUV(ad), uv = [u[0], u[1], u[0] + u[2], u[1] + u[3]], f = .62, P = (lx, ly) => [x + lx * c + f * s, y + ly, z - lx * s + f * c];
    X.sign.quad(P(-w / 2, 0), P(w / 2, 0), P(w / 2, h), P(-w / 2, h), uv, C.white); X.boxes.push(addBoxDyn(x - .5, x + .5, z - .5, z + .5, y, y0 - 1)); }
}
// colonias de casas alrededor: calles de las colonias y sus casas (siempre iguales)
let SUBH = null;
const SUBST = [[SUBS.w, 660, SUBS.w, 2900], [SUBS.w, SUBS.n, SUBS.e, SUBS.n], [SUBS.e, 660, SUBS.e, 2900], [SUBS.w, 2840, SUBS.e, 2840]];
const STUBS = () => { const o = []; for (const x of AVE) o.push([x, SUBS.n, x, MET.z0 - SW / 2]); for (let j = 0; j <= NS; j += 5) { o.push([SUBS.w, STR[j], MET.x0 - AW / 2, STR[j]]); o.push([MET.x1 + AW / 2, STR[j], SUBS.e, STR[j]]); } for (const x of AVE) if (Math.abs(x - AUR.x) > 140) o.push([x, MET.z1 + SW / 2, x, 2840]); return o; };
function suburbs() {
  if (SUBH) return SUBH; SUBH = []; const r = mulberry(31337), st = STUBS(), conn = [1103, 1750, 2397];
  const free = (x, z) => !st.some(([ax, az, bx, bz]) => ax === bx ? Math.abs(x - ax) < 18 && z > Math.min(az, bz) - 14 && z < Math.max(az, bz) + 14 : Math.abs(z - az) < 18 && x > Math.min(ax, bx) - 14 && x < Math.max(ax, bx) + 14)
    && !(x < MET.x0 && conn.some(c => Math.abs(z - c) < 20)) && !inAurora(x, z) && !(Math.abs(x - AUR.x) < 140 && z > 2740) && !(Math.abs(x - (-2070)) < 18 && z < 780);
  const put = (x, z, face) => { if (!free(x, z)) return; SUBH.push({ x, z, face, w: 8 + r() * 2.5, d: 7 + r() * 2, h: 2.9 + r() * .5, col: Math.floor(r() * 30), porch: r() < .55, real: r() < .12, tree: r() < .6 }); };
  for (let z = 690; z < 2890; z += 21) { put(SUBS.w - 17, z, 'e'); put(SUBS.w + 17, z, 'w'); put(SUBS.e - 17, z, 'e'); put(SUBS.e + 17, z, 'w'); }
  for (let x = SUBS.w + 40; x < SUBS.e - 30; x += 21) { put(x, SUBS.n - 17, 's'); if (SUBS.n + 17 < MET.z0 - SW / 2 - 6) put(x, SUBS.n + 17, 'n'); put(x, 2840 - 17, 's'); put(x, 2840 + 17, 'n'); }
  return SUBH;
}
function* subStreets(X, x0, z0, x1, z1, y0) {
  const y = y0 + .03, inC = (x, z) => x >= x0 - 1 && x < x1 + 1 && z >= z0 - 1 && z < z1 + 1;
  for (const [ax, az, bx, bz] of [...SUBST, ...STUBS()]) { const w = ax === bx ? 10 : 10, c = clipR(ax === bx ? rectP(ax - w / 2, ax + w / 2, Math.min(az, bz), Math.max(az, bz)) : rectP(Math.min(ax, bx), Math.max(ax, bx), az - w / 2, az + w / 2), x0, z0, x1, z1); if (!c) continue;
    X.asph.poly(c, y - .005, C.white, 7); }
  for (const [ax, az, bx, bz] of SUBST) { const L = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / L, dz = (bz - az) / L; let prev = null;
    for (let t = 10; t < L; t += 36) { const x = ax + dx * t - dz * 6.5, z = az + dz * t + dx * 6.5; if (!inC(x, z)) { prev = null; continue; } woodPole(X, x, z, y0); const tp = [x, y0 + 7.65, z];
      if (prev) for (const o of [-.8, .8]) cable(X, [prev[0] + dz * 0 + (dx ? 0 : o), prev[1], prev[2] + (dz ? 0 : o)], [tp[0] + (dx ? 0 : o), tp[1], tp[2] + (dz ? 0 : o)], .9); prev = tp; } }
  let nh = 0; for (const h of suburbs()) { if (!inC(h.x, h.z)) continue; if (++nh % 5 === 0) yield 'house';
    realHouse(X, h); yield 'rh';
    const off = { e: [-9, 0], w: [9, 0], s: [0, -9], n: [0, 9] }[h.face]; if (h.tree) tree(X, h.x + off[0] + (off[1] ? 5 : 0), h.z + off[1] + (off[0] ? 5 : 0), y0, 1 + hash(h.x, h.z) * .5);
    const dw = { e: [1, 0], w: [-1, 0], s: [0, 1], n: [0, -1] }[h.face]; { const a = h.d / 2, b = 12; X.walk.poly(dw[0] ? rectP(h.x + Math.min(dw[0] * a, dw[0] * b), h.x + Math.max(dw[0] * a, dw[0] * b), h.z - 1, h.z + 1) : rectP(h.x - 1, h.x + 1, h.z + Math.min(dw[1] * a, dw[1] * b), h.z + Math.max(dw[1] * a, dw[1] * b)), y0 + .04, hex(0xb0aaa0), 3); }
    if (hash(h.z, h.x) < .25) X.cars.push({ t: ['sedan', 'pickup', 'hatch', 'suv'][Math.floor(hash(h.x + 1, h.z) * 4)], x: h.x + dw[0] * 9 + (dw[1] ? 4 : 0), z: h.z + dw[1] * 9 + (dw[0] ? 4 : 0), ry: dw[0] ? Math.PI / 2 : 0 });
  }
}

// ---------------------------------------------------------------- autos (instancias por tipo en cada cuadro)
const CAR_T = [['sedan', 30], ['taxi', 14], ['hatch', 14], ['suv', 14], ['van', 8], ['pickup', 6], ['truck', 4], ['bus', 3], ['police', 3], ['amb', 2]];
function ctype(r) { let t = 0; for (const [, w] of CAR_T) t += w; let k = r() * t; for (const [v, w] of CAR_T) if ((k -= w) <= 0) return v; return 'sedan'; }
function blockCars(X, P, r) {
  const ok = (x, z) => gvDist(x, z) > GV.w / 2 + 4 && !inPark(x, z, 3) && Math.hypot(x - CIRC.x, z - CIRC.z) > 20 && Math.hypot(x - LUM.x, z - LUM.z) > 12;
  const runs = [[P.bx0 + 8, P.bz0 - 1.4, P.bx1 - 8, P.bz0 - 1.4, Math.PI / 2], [P.bx0 + 8, P.bz1 + 1.4, P.bx1 - 8, P.bz1 + 1.4, -Math.PI / 2], [P.bx0 - 1.6, P.bz0 + 6, P.bx0 - 1.6, P.bz1 - 6, Math.PI], [P.bx1 + 1.6, P.bz0 + 6, P.bx1 + 1.6, P.bz1 - 6, 0]];
  for (const [ax, az, bx, bz, ry] of runs) { const L = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / L, dz = (bz - az) / L;
    for (let t = 0; t < L; t += 6.2) { if (r() > .38) continue; const x = ax + dx * t, z = az + dz * t; if (!ok(x, z)) continue; const ty = ctype(r); if (ty === 'bus' && r() < .7) continue;
      X.cars.push({ t: ty, x, z, ry: ry + (r() - .5) * .08, burnt: r() < .07 }); } }
}
function crossCars(X, x, z, r) {
  if (!inPark(x, z, 4) && Math.hypot(x - CIRC.x, z - CIRC.z) > 20 && gvDist(x, z) > 14) { const y = base() + .18; trafficLight(X, x - AW / 2 - 1, z - SW / 2 - 1, y, Math.PI / 2); trafficLight(X, x + AW / 2 + 1, z + SW / 2 + 1, y, -Math.PI / 2); }
  if (r() > .3 || inPark(x, z, 4) || Math.hypot(x - CIRC.x, z - CIRC.z) < 20) return;
  const n = 1 + Math.floor(r() * 2.4); for (let k = 0; k < n; k++) X.cars.push({ t: ctype(r), x: x + (r() - .5) * 10, z: z + (r() - .5) * 7, ry: r() * 6.28, burnt: r() < .18, flip: r() < .12 ? 1 : 0 });
  if (r() < .4) K.bloodFloor(X.ch, x + (r() - .5) * 8, z + (r() - .5) * 8, base() + .02, 1.3);
}
const _m = new THREE.Matrix4(), _col = new THREE.Color();
let CVM = null;
function carMats() { if (CVM) return CVM; const p = V.VMAT.paint.clone(), g = V.VMAT.glass.clone(); p.vertexColors = g.vertexColors = true; CVM = { p, g, m: V.VMAT.misc }; return CVM; }
// los autos de la ciudad se juntan en tres mallas por cuadro (carrocería, vidrios y lo demás)
function* emitCars(X, y0) {
  if (!X.cars.length) return; const CM2 = carMats(), P = new MB(), G2 = new MB(), Mi = new MB(), r = mulberry(Math.floor(X.cars[0].x * 13 + X.cars[0].z));
  let nc = 0; for (const c of X.cars) { if (X.doors.some(([dx, dz]) => Math.hypot(c.x - dx, c.z - dz) < 8.5)) continue; if (++nc % 6 === 0) yield 'car'; const t = c.t, g = V.vehicleGeos(t, true), y = c.y ?? y0;
    V.vehicleMatrix(_m, t, c.x, c.z, c.ry - Math.PI / 2, { y: y - .03, flip: c.flip || 0, sink: c.burnt ? .18 : 0 });
    const cv = c.burnt ? 0x1d1a17 : V.vcolor(t, r); if (!MU.carroEn(X.ch.grp, c, y, cv)) { P.geo(g.paint, _m, hex(cv)); G2.geo(g.glass, _m, hex(c.burnt ? 0x050505 : c.flip ? 0x8a8a8a : 0xffffff)); Mi.geo(g.misc, _m, hex(c.burnt ? 0x3a3530 : 0xffffff)); }
    const b = V.vehicleBox(t, c.x, c.z, c.ry - Math.PI / 2, c.flip || 0); X.boxes.push(addBoxDyn(b.x0, b.x1, b.z0, b.z1, y + b.h, y - 1));
    if (hash(c.x, c.z) < .45) { const a = c.ry - Math.PI / 2, back = V.vsize(t).L / 2 + .45; K.spot(X.ch, c.burnt ? 'wreck' : t === 'police' ? 'police' : t === 'amb' ? 'amb' : 'trunk', c.x - back * Math.cos(a), c.z + back * Math.sin(a), y, 1.4); }
    if (c.burnt && hash(c.z, c.x) < .3) K.hooks.fire?.(c.x, c.z, y + .9, .7); }
  for (const [mb, mat] of [[P, CM2.p], [G2, CM2.g], [Mi, CM2.m]]) { yield 'carmesh'; const m = mb.mesh(mat, true); if (m) { X.ch.grp.add(m); X.ch.geos.push(m.geometry); } }
}

// todo lo pesado de una sola vez mientras carga el juego (texturas, materiales y sus programas): ya en el juego no se atora
export function prewarm(scene) {
  const MM = mats(); wallMats(); carMats(); geos();
  const mb = new MB(true); mb.quad([0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0], [0, 0, 1, 1], [1, 1, 1], [0, 0, .25, .25]);
  const list = [MM.f, MM.vc, MM.roof, MM.sign, MM.walk, MM.asph, MM.paint, MM.grass, MM.copa, MM.lamp, ...wallMats(), houseMats().wall[0], houseMats().roof[0], CVM.p, CVM.g];
  const grp = new THREE.Group(); grp.position.set(0, -300, 0);
  for (const m of list) { const o = mb.mesh(m, true); o.frustumCulled = false; o.matrixAutoUpdate = true; grp.add(o); }
  scene.add(grp); setTimeout(() => { scene.remove(grp); grp.children.forEach(o => o.geometry.dispose()); }, 8000);
}

// ---------------------------------------------------------------- un cuadro de la ciudad
let WM = null; const LINE_M = new THREE.LineBasicMaterial({ color: 0x161616 });
function wallMats() { if (WM) return WM; const t = TX.wallTex().map; WM = [0x9a5a44, 0xd0c4a8, 0x6a6662, 0xc8b890].map(c => PI.paredNA(new THREE.MeshLambertMaterial({ map: t, color: c }))); return WM; }
// el cuadro se arma en pedacitos (unos milisegundos por cuadro de animación) para que el juego no se atore
export function job(ch, x0, z0) { const x1 = x0 + 160, z1 = z0 + 160; if (x1 < AREA.x0 - 20 || x0 > AREA.x1 + 20 || z1 < AREA.z0 - 20 || z0 > AREA.z1 + 20) return null; return buildGen(ch, x0, z0); }
export function build(ch, x0, z0) { const g = job(ch, x0, z0); if (!g) return false; while (!g.next().done); return true; }
function* buildGen(ch, x0, z0) {
  const x1 = x0 + 160, z1 = z0 + 160;
  const MM = mats(), y0 = base(); let from = ch.grp.children.length;
  const X = { ch, f: new MB(true), vc: new MB(), roof: new MB(), sign: new MB(), walk: new MB(), asph: new MB(), paint: new MB(), grass: new MB(), copa: new MB(), lamp: new MB(), boxes: ch.boxes, cars: [], doors: [], manholes: [], lines: [], kind: null,
    wallMat: b => wallMats()[b.cell === FC.STONE || b.cell === FC.DECO || b.cell === FC.OFFICE2 ? 1 : b.cell === FC.BRICK || b.cell === FC.BRICK2 || b.cell === FC.BROWN ? 0 : b.cell === FC.YBRICK ? 3 : 2], stoneMat: () => wallMats()[1] };
  const r = mulberry(Math.floor(x0 * 31 + z0 * 17));
  if (x1 > MET.x0 - AW && x0 < MET.x1 + AW && z1 > MET.z0 - SW && z0 < MET.z1 + SW) {
    streets(X, x0, z0, x1, z1, y0); yield 'y1';
    for (let i = 0; i < AVE.length - 1; i++) for (let j = 0; j < NS; j++) {
      const cx = (AVE[i] + AVE[i + 1]) / 2, cz = (STR[j] + STR[j + 1]) / 2; if (cx < x0 || cx >= x1 || cz < z0 || cz >= z1) continue;
      const P = plan(i, j); if (P.kind === 'park') continue; X.kind = P.kind;
      sidewalk(X, P.pieces, y0, P.yard ? clipR(rectP(...P.yard), -1e9, -1e9, 1e9, 1e9) : null);
      const yb = y0 + .18;
      if (P.kind === 'cathedral' || P.kind === 'station' || P.kind === 'bastion') { yield 'sp0'; if (P.kind === 'cathedral') cathedral(X, P, yb); else if (P.kind === 'station') station(X, P, yb); else bastion(X, P, y0); yield 'sp1'; K.batch(ch, from); from = ch.grp.children.length; yield 'sp2'; }
      if (P.houses) for (const h of P.houses) { realHouse(X, h); yield 'rh'; } // todas se pueden abrir
      for (const b of P.list) { const ov = (a0, a1, c0, c1) => Math.min(a1, c1) - Math.max(a0, c0) > .5, nb = b.nb = {};
        for (const o of P.list) { if (o === b) continue; if (ov(b.z0, b.z1, o.z0, o.z1)) { if (Math.abs(o.x1 - b.x0) < .05) nb.l = true; if (Math.abs(o.x0 - b.x1) < .05) nb.r = true; } if (ov(b.x0, b.x1, o.x0, o.x1)) { if (Math.abs(o.z1 - b.z0) < .05) nb.n = true; if (Math.abs(o.z0 - b.z1) < .05) nb.s = true; } } }
      for (const b of P.list) { building(X, b, yb); if (b.enter || b.hollowGround) yield 'en'; }
      if (ch.grp.children.length - from > 60) { yield 'b0'; K.batch(ch, from); from = ch.grp.children.length; }
      if (P.kind === 'hospital') bigSign(X, 'HOSPITAL METROPOLITANO', P.cx, yb + 5.4, P.bz0 + WALK + 16 - .1, 16, 'n');
      if (P.kind && NAMES[P.kind] && P.kind !== 'tower' && P.kind !== 'station' && P.kind !== 'hospital' && P.kind !== 'bastion' && P.kind !== 'cathedral') { const t = { police: 'COMISARÍA', fire: 'BOMBEROS 12', school: 'ESCUELA PRIMARIA AURORA', museum: 'MUSEO DE LA CIUDAD', market: 'SUPERMERCADO LA CANASTA' }[P.kind]; const b = P.list[0]; if (t && b) bigSign(X, t, (b.x0 + b.x1) / 2, yb + 5.2, b.z0 - .08, Math.min(14, b.x1 - b.x0 - 2), 'n'); }
      if (P.kind === 'tower') { const b = P.list[0]; bigSign(X, 'TORRE AURORA', (b.x0 + b.x1) / 2, yb + 5.4, b.z1 + .08, 12, 's'); }
      blockProps(X, P, y0, r); blockCars(X, P, r);
      if (P.kind !== 'bastion' && P.kind !== 'houses' && r() < .6) K.hooks.spawn?.(P.cx + (r() - .5) * 60, P.bz0 - 3, false);
      yield 'y2';
    }
    for (let i = 0; i < AVE.length; i++) for (let j = 0; j <= NS; j++) { const x = AVE[i], z = STR[j]; if (x >= x0 && x < x1 && z >= z0 && z < z1) crossCars(X, x, z, r); }
    yield 'y3'; yield* park(X, x0, z0, x1, z1, y0); yield 'y4'; luminosa(X, x0, z0, x1, z1, y0);
    if (CIRC.x >= x0 && CIRC.x < x1 && CIRC.z >= z0 && CIRC.z < z1) { sidewalk(X, [Array.from({ length: 24 }, (_, k) => [CIRC.x + Math.cos(k / 24 * 6.283) * 9, CIRC.z + Math.sin(k / 24 * 6.283) * 9])], y0); columna(X, CIRC.x, CIRC.z, y0 + .18); }
  }
  aurora(X, x0, z0, x1, z1, y0); yield 'y5'; yield* subStreets(X, x0, z0, x1, z1, y0); yield 'y6';
  K.batch(ch, from); yield 'y7'; // lo que pusieron las piezas del terreno (cuartos, muebles, casas por dentro)
  const put = (mb, mat, cast) => { const m = mb.mesh(mat, cast); if (m) { ch.grp.add(m); ch.geos.push(m.geometry); } };
  put(X.f, MM.f, true); yield 'y8'; put(X.vc, MM.vc, true); yield 'y9'; put(X.roof, MM.roof, false); put(X.sign, MM.sign, false); put(X.walk, MM.walk, false); yield 'y10'; put(X.asph, MM.asph, false); put(X.paint, MM.paint, false); put(X.grass, MM.grass, false); put(X.copa, MM.copa, true); put(X.lamp, MM.lamp, false); yield 'y11';
  yield* emitCars(X, y0);
  if (X.lines.length) { const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(X.lines, 3)); ch.grp.add(new THREE.LineSegments(lg, LINE_M)); ch.geos.push(lg); }
  ch.manholes = X.manholes;
}

// ---------------------------------------------------------------- mapa y pasto
export function noGrass(x, z) {
  if (!inArea(x, z, 8)) return false; if (inGrid(x, z, 12) || inAurora(x, z)) return true;
  for (const [ax, az, bx, bz] of [...SUBST, ...STUBS()]) { if (ax === bx ? Math.abs(x - ax) < 6.5 && z > Math.min(az, bz) - 6 && z < Math.max(az, bz) + 6 : Math.abs(z - az) < 6.5 && x > Math.min(ax, bx) - 6 && x < Math.max(ax, bx) + 6) return true; }
  return false;
}
export function drawMap(g, u) {
  g.fillStyle = '#4a4b4d'; g.fillRect(MET.x0 - AW / 2, MET.z0 - SW / 2, MET.x1 - MET.x0 + AW, MET.z1 - MET.z0 + SW);
  g.strokeStyle = '#5a5b5d'; g.lineWidth = Math.max(8, 2.2 * u); g.lineCap = 'butt';
  for (const [ax, az, bx, bz] of [...SUBST, ...STUBS()]) { g.beginPath(); g.moveTo(ax, az); g.lineTo(bx, bz); g.stroke(); }
  for (let i = 0; i < AVE.length - 1; i++) for (let j = 0; j < NS; j++) { const P = plan(i, j); if (P.kind === 'park') continue;
    g.fillStyle = P.kind === 'bastion' ? '#5a7a4a' : P.kind ? '#b8ab94' : j >= 23 ? '#8e8a86' : j >= 17 ? '#9a928a' : j >= 8 ? '#a8987e' : '#94705e';
    for (const pts of P.pieces) { g.beginPath(); pts.forEach((p, k) => k ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); g.fill(); } }
  g.fillStyle = '#5f7f45'; g.fillRect(PK.x0, PK.z0, PK.x1 - PK.x0, PK.z1 - PK.z0); g.fillStyle = '#3a5a6a'; g.beginPath(); g.ellipse(PARK.pond.x, PARK.pond.z, PARK.pond.r, PARK.pond.r * .8, 0, 0, 7); g.fill();
  g.fillStyle = '#c8bca4'; g.fillRect(AUR.x - 125, MET.z1 + SW / 2, 250, 2928 - MET.z1 - SW / 2); g.beginPath(); g.arc(CIRC.x, CIRC.z, Math.max(9, 1.5 * u), 0, 7); g.fill();
  g.fillStyle = '#7a6a5a'; for (const h of suburbs()) g.fillRect(h.x - 5, h.z - 5, 10, 10);
}
