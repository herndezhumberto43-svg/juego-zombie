import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rnd, R, pick, canvasTex, noise, std, addBox, addBoxDyn, removeBox, colliders, regTree, unregTree, TREES } from './util.js';
import * as TX from './tex.js';
import * as V from './vehicles.js';
import * as SR from './search.js';
import * as MU from './mundo.js';
import * as PI from './piel.js';

export const GRID = 120, ROAD = 18, HALF = 360, WALK = 4;
export const checkpoints = []; // retenes de policía (ahí puede haber una escopeta)
export const SAFE = { x: -60, z: 60, r: 44, active: false, fenced: false };
export const PARK = { x: 60, z: -60 };
export const interiors = [];   // casas y tiendas por las que se puede entrar
export const itemSpots = [];   // lugares donde aparecen objetos {x,y,z,kind}
export const flicker = [];     // luces de fuego
export let scene;

const isSuburb = (cx, cz) => cz >= 180 || cx <= -300;

// ---------------------------------------------------------------- texturas
const concrete = canvasTex(512, 512, (g, w, h) => {
  g.fillStyle = '#a19c92'; g.fillRect(0, 0, w, h); noise(g, w, h, 30000, ['#948f85', '#b0aba0', '#86817a', '#bcb7ab'], .7, 3);
  g.strokeStyle = 'rgba(50,50,50,.4)'; g.lineWidth = 3; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 128, 0); g.lineTo(i * 128, h); g.moveTo(0, i * 128); g.lineTo(w, i * 128); g.stroke(); }
});
const woodFloor = canvasTex(512, 512, (g, w, h) => {
  for (let y = 0; y < h; y += 32) for (let x = -(y * 7 % 128); x < w; x += 128) {
    g.fillStyle = pick(['#8a5f3c', '#7a5234', '#946843', '#6e4a2e']); g.fillRect(x, y, 128, 32);
    g.strokeStyle = 'rgba(30,18,8,.5)'; g.strokeRect(x + .5, y + .5, 127, 31);
    for (let k = 0; k < 6; k++) { g.strokeStyle = 'rgba(40,24,10,.18)'; g.beginPath(); g.moveTo(x, y + R(4, 28)); g.bezierCurveTo(x + 40, y + R(4, 28), x + 80, y + R(4, 28), x + 128, y + R(4, 28)); g.stroke(); }
  }
}, [3, 3]);
const tileFloor = canvasTex(256, 256, (g, w, h) => {
  for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.fillStyle = (x + y) % 2 ? '#d9d4c8' : '#bdb6a6'; g.fillRect(x * 64, y * 64, 64, 64); }
  g.strokeStyle = 'rgba(80,70,60,.6)'; g.lineWidth = 2; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, h); g.moveTo(0, i * 64); g.lineTo(w, i * 64); g.stroke(); }
  noise(g, w, h, 4000, ['rgba(0,0,0,.4)', 'rgba(90,70,40,.5)'], .3, 3);
}, [4, 4]);
const wallpaper = canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = '#e6dccb'; g.fillRect(0, 0, w, h);
  for (let x = 0; x < w; x += 32) { g.fillStyle = 'rgba(160,130,90,.12)'; g.fillRect(x, 0, 12, h); }
  noise(g, w, h, 3000, ['rgba(0,0,0,.25)', 'rgba(110,80,40,.3)'], .3, 2);
  for (let i = 0; i < 3; i++) { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(80,60,30,0)'); gr.addColorStop(1, 'rgba(80,60,30,.25)'); g.fillStyle = gr; g.fillRect(rnd() * w, rnd() * h * .5, R(6, 20), h); }
}, [3, 1]);
const siding = canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 16) { g.fillStyle = 'rgba(0,0,0,.16)'; g.fillRect(0, y + 13, w, 3); g.fillStyle = 'rgba(255,255,255,.4)'; g.fillRect(0, y, w, 2); }
  noise(g, w, h, 6000, ['rgba(0,0,0,.35)', 'rgba(90,70,40,.35)'], .25, 3);
  for (let i = 0; i < 10; i++) { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(60,50,30,0)'); gr.addColorStop(1, 'rgba(60,50,30,.28)'); g.fillStyle = gr; g.fillRect(rnd() * w, rnd() * h * .4, R(4, 14), h); }
}, [3, 1]);
const roofTex = canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 20) for (let x = -(y % 40) / 2; x < w; x += 20) { g.fillStyle = `rgba(0,0,0,${R(.05, .25)})`; g.fillRect(x, y, 19, 18); }
  noise(g, w, h, 5000, ['rgba(0,0,0,.4)', 'rgba(255,255,255,.3)'], .3, 3);
}, [4, 4]);
const bookTex = canvasTex(256, 512, (g, w, h) => {
  g.fillStyle = '#5a3c24'; g.fillRect(0, 0, w, h);
  for (let s = 0; s < 5; s++) {
    const y0 = s * 100 + 14; let x = 10;
    while (x < w - 14) { const bw = R(8, 20), bh = R(60, 84); g.fillStyle = pick(['#7a1e1e', '#1e3a6a', '#2a5a32', '#c8a050', '#3a2a5a', '#d8d0c0', '#8a4a1a', '#244a5a']); g.fillRect(x, y0 + 84 - bh, bw, bh); g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(x + 2, y0 + 90 - bh, bw - 4, 3); x += bw + 1; }
    g.fillStyle = '#3e2816'; g.fillRect(0, y0 + 84, w, 12);
  }
});
const cabinetTex = canvasTex(256, 128, (g, w, h) => {
  g.fillStyle = '#e8e2d6'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 4; i++) { g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 3; g.strokeRect(i * 64 + 4, 6, 56, h - 12); g.fillStyle = '#8a8a8a'; g.fillRect(i * 64 + 48, h / 2 - 8, 4, 16); }
});
const paintingTex = canvasTex(256, 192, (g, w, h) => {
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#e9a860'); gr.addColorStop(.6, '#c86a3a'); gr.addColorStop(1, '#3a4a3a'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  g.fillStyle = '#2a3a2a'; g.beginPath(); g.moveTo(0, h); g.lineTo(60, 110); g.lineTo(120, 150); g.lineTo(190, 90); g.lineTo(w, 130); g.lineTo(w, h); g.fill();
  g.fillStyle = '#ffe2a0'; g.beginPath(); g.arc(170, 60, 20, 0, 7); g.fill(); g.strokeStyle = '#3a2814'; g.lineWidth = 14; g.strokeRect(0, 0, w, h);
});
const productTex = canvasTex(256, 64, (g, w, h) => {
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,255,255,.9)'; g.fillRect(0, 20, w, 22);
  g.fillStyle = 'rgba(0,0,0,.55)'; for (let x = 8; x < w; x += 64) { g.fillRect(x, 26, 40, 4); g.fillRect(x, 34, 28, 3); }
  g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(0, 0, w, 4); g.fillRect(0, h - 4, w, 4);
});
const fridgeGlow = canvasTex(128, 256, (g, w, h) => {
  g.fillStyle = '#cfe8f0'; g.fillRect(0, 0, w, h);
  for (let s = 0; s < 4; s++) { const y = 20 + s * 60; g.fillStyle = '#8a9aa0'; g.fillRect(0, y + 44, w, 4); for (let x = 6; x < w - 10; x += 14) { g.fillStyle = pick(['#c8362a', '#2a6ad8', '#f2c230', '#3a9a4a', '#eeeeee', '#8a3a8a']); g.fillRect(x, y + 10, 10, 34); g.fillRect(x + 3, y + 4, 4, 8); } }
  g.strokeStyle = '#6a7a80'; g.lineWidth = 6; g.strokeRect(0, 0, w, h);
});
function signTex(text, bg, fg) {
  return canvasTex(512, 96, (g, w, h) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = fg; g.font = 'bold 54px system-ui,Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, h / 2 + 2); noise(g, w, h, 3000, ['rgba(0,0,0,.5)'], .3, 3); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(0, h - 8, w, 8); });
}
function facade(type, k) {
  const P = {
    office: { wall: ['#b9b2a5', '#a39c91'][k], cols: 6, rows: 8, inset: .16 },
    glass: { wall: '#16202a', cols: 8, rows: 10, inset: .03 },
    apt: { wall: ['#d9cfbc', '#c2c7c2'][k], cols: 5, rows: 6, inset: .2, balc: true },
    brick: { wall: '#8a4a32', cols: 4, rows: 6, inset: .22, brick: true },
  }[type];
  // solo consume los números al azar de antes (para que el mundo y las partidas guardadas no cambien); la textura nueva sale de tex.js
  return ((g, w, h) => {
    g.fillStyle = P.wall; g.fillRect(0, 0, w, h);
    if (P.brick) { for (let y = 0; y < h; y += 8) for (let x = -(y % 16) * 1.5; x < w; x += 24) { g.fillStyle = pick(['#8a4a32', '#7a3e2a', '#94523a', '#6e3826']); g.fillRect(x, y, 23, 7); } }
    else noise(g, w, h, 12000, ['rgba(0,0,0,.5)', 'rgba(255,255,255,.35)'], .2, 2);
    const cw = w / P.cols, rh = h / P.rows;
    for (let r = 0; r < P.rows; r++) for (let c = 0; c < P.cols; c++) {
      const x = c * cw + cw * P.inset, y = r * rh + rh * (P.inset + .04), ww = cw * (1 - 2 * P.inset), hh = rh * (1 - 2 * P.inset - .04);
      const gr = g.createLinearGradient(x, y, x + ww * .4, y + hh); gr.addColorStop(0, '#9fb7cc'); gr.addColorStop(.4, '#3c5266'); gr.addColorStop(1, '#10161c'); g.fillStyle = gr; g.fillRect(x, y, ww, hh);
      const v = rnd();
      if (v < .08) { g.fillStyle = '#070707'; g.fillRect(x, y, ww, hh); g.strokeStyle = 'rgba(200,220,230,.7)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(x + ww * .2, y); g.lineTo(x + ww * .5, y + hh * .45); g.lineTo(x + ww * .15, y + hh); g.stroke(); }
      else if (v < .4) { g.fillStyle = `rgba(${R(200, 235) | 0},${R(195, 225) | 0},${R(180, 210) | 0},.55)`; g.fillRect(x, y, ww, hh * R(.2, .95)); }
      if (type === 'glass') { g.strokeStyle = '#0b0f13'; g.lineWidth = 3; g.strokeRect(c * cw, r * rh, cw, rh); }
      else { g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(x - 2, y + hh, ww + 4, 3); }
      if (P.balc && c % 2 === 0) { g.fillStyle = 'rgba(60,60,60,.85)'; g.fillRect(x - 4, y + hh * .62, ww + 8, 2); for (let k2 = 0; k2 < 6; k2++) g.fillRect(x - 4 + k2 * (ww + 8) / 5, y + hh * .62, 2, hh * .38); }
    }
    for (let i = 0; i < 20; i++) { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,.22)'); g.fillStyle = gr; g.fillRect(rnd() * w, rnd() * h * .6, R(3, 10), h); }
    if (rnd() < .35) { const x = rnd() * w, y = rnd() * h; const gr = g.createRadialGradient(x, y, 0, x, y, R(50, 140)); gr.addColorStop(0, 'rgba(0,0,0,.7)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }
  });
}
const FAC = {};
const FAKE = new Proxy({}, { get: (t, k) => k === 'createLinearGradient' || k === 'createRadialGradient' ? () => ({ addColorStop() {} }) : () => {}, set: () => true });
// lleva la cuenta: muros sucios con relieve y vidrios que reflejan (el brillo lo da el mapa de rugosidad)
const facMat = (type, k) => { if (FAC[type + k]) return FAC[type + k]; const ft = PI.fachada(type + k); if (ft) { facade(type, k)(FAKE, 512, 512); return (FAC[type + k] = FAC[ft] ||= PI.matFachada(ft)); } facade(type, k)(FAKE, 512, 512); const t = TX.facadeTex(type, k);
  return (FAC[type + k] = new THREE.MeshStandardMaterial({ ...t, roughness: 1, metalness: type === 'glass' ? .55 : .05, envMapIntensity: type === 'glass' ? 1.2 : 1, normalScale: new THREE.Vector2(.9, .9) })); };
const WALLT = TX.wallTex(), ROADT = TX.asphaltTex(), WALKT = TX.sidewalkTex(), ROOFT = TX.roofTex();
const wallMat = (extra = {}) => PI.paredPB(new THREE.MeshStandardMaterial({ ...WALLT, roughness: 1, color: 0xffffff, ...extra }));

// ---------------------------------------------------------------- lotes de geometría fusionada
const batches = new Map();
function push(mat, g) { if (MU.E.mudo) { g.dispose(); return; } if (!batches.has(mat)) batches.set(mat, []); batches.get(mat).push(g); }
function flush(cast = true) { for (const [mat, geos] of batches) { const m = new THREE.Mesh(mergeGeometries(geos, false), mat); m.castShadow = cast; m.receiveShadow = true; scene.add(m); } batches.clear(); }
function boxUV(w, h, d, uw, uh) { const g = new THREE.BoxGeometry(w, h, d); const uv = g.attributes.uv; for (let f = 0; f < 6; f++) { const sx = (f < 2 ? d : w) / uw, sy = (f === 2 || f === 3 ? d / uw : h / uh); for (let v = 0; v < 4; v++) { const i = f * 4 + v; uv.setXY(i, uv.getX(i) * sx, uv.getY(i) * sy); } } return g; }

// Instancias: una pieza = (geometría, material) con muchas matrices
class Parts {
  constructor() { this.map = new Map(); this.re = []; }
  add(key, geo, mat, matrix, color) { if (MU.cambia(key, geo, matrix, undefined, this.re)) return; let p = this.map.get(key); if (!p) { p = { geo, mat, mats: [], cols: [] }; this.map.set(key, p); } p.mats.push(matrix.clone()); p.cols.push(color ?? null); }
  build(cast = true) {
    const out = {};
    for (const [k, p] of this.map) {
      // piezas con muchos triángulos: se parten por zonas de 180 m para que solo se dibuje (y haga sombra) lo que está cerca y a la vista
      const tri = (p.geo.index ? p.geo.index.count : p.geo.attributes.position.count) / 3, groups = new Map();
      p.mats.forEach((m, i) => { const key = tri * p.mats.length > 12000 ? Math.floor(m.elements[12] / 180) + ',' + Math.floor(m.elements[14] / 180) : '0'; if (!groups.has(key)) groups.set(key, []); groups.get(key).push(i); });
      let gi = 0; for (const idx of groups.values()) {
        const im = new THREE.InstancedMesh(p.geo, p.mat, idx.length);
        idx.forEach((i, j) => { im.setMatrixAt(j, p.mats[i]); if (p.cols[i] !== null) im.setColorAt(j, new THREE.Color(p.cols[i])); });
        im.castShadow = (typeof cast === 'function' ? cast(k) : cast) && !k.startsWith('nc:'); im.receiveShadow = true; scene.add(im); out[gi ? k + '#' + gi : k] = im; gi++;
      }
    }
    return out;
  }
}
const _o = new THREE.Object3D(), _l = new THREE.Object3D(), _m = new THREE.Matrix4();
function placeM(x, y, z, ry, lx, ly, lz, lry = 0, lrx = 0, lrz = 0, s = [1, 1, 1]) {
  _o.position.set(x, y, z); _o.rotation.set(0, ry, 0); _o.scale.set(1, 1, 1); _o.updateMatrix();
  _l.position.set(lx, ly, lz); _l.rotation.set(lrx, lry, lrz); _l.scale.set(...s); _l.updateMatrix();
  return _m.multiplyMatrices(_o.matrix, _l.matrix);
}
// caja local -> caja de colisión en el mundo (ry múltiplo de 90°)
function boxWorld(x, z, ry, lx, lz, w, d, h) {
  if (MU.E.mudo) return;
  const c = Math.round(Math.cos(ry)), s = Math.round(Math.sin(ry));
  const wx = x + lx * c + lz * s, wz = z - lx * s + lz * c;
  const ew = Math.abs(c) ? w : d, ed = Math.abs(c) ? d : w;
  addBox(wx - ew / 2, wx + ew / 2, wz - ed / 2, wz + ed / 2, h);
}
const toWorld = (x, z, ry, lx, lz) => { const c = Math.cos(ry), s = Math.sin(ry); return [x + lx * c + lz * s, z - lx * s + lz * c]; };

// ---------------------------------------------------------------- muebles (geometrías fusionadas, se reutilizan)
const G = {};
function mk(list) { return mergeGeometries(list.map(([w, h, d, x, y, z]) => new THREE.BoxGeometry(w, h, d).translate(x, y, z)), false); }
function furnitureGeos() {
  G.sofa = mk([[.9, .45, 2.1, 0, .225, 0], [.22, .55, 2.1, -.34, .72, 0], [.9, .28, .2, 0, .58, -.95], [.9, .28, .2, 0, .58, .95], [.62, .12, .9, .08, .51, -.47], [.62, .12, .9, .08, .51, .47]]);
  G.table = mk([[1.6, .05, .9, 0, .75, 0], [.06, .72, .06, -.72, .36, -.38], [.06, .72, .06, .72, .36, -.38], [.06, .72, .06, -.72, .36, .38], [.06, .72, .06, .72, .36, .38]]);
  G.chair = mk([[.45, .05, .45, 0, .46, 0], [.45, .5, .05, 0, .72, -.2], [.04, .46, .04, -.19, .23, -.19], [.04, .46, .04, .19, .23, -.19], [.04, .46, .04, -.19, .23, .19], [.04, .46, .04, .19, .23, .19]]);
  G.coffee = mk([[.6, .05, 1.1, 0, .42, 0], [.5, .05, 1.0, 0, .12, 0], [.05, .4, .05, -.25, .21, -.5], [.05, .4, .05, .25, .21, -.5], [.05, .4, .05, -.25, .21, .5], [.05, .4, .05, .25, .21, .5]]);
  G.tvstand = mk([[.45, .5, 1.7, 0, .25, 0]]);
  G.tv = mk([[.06, .72, 1.25, 0, .92, 0], [.2, .04, .4, 0, .52, 0]]);
  G.bedframe = mk([[1.7, .32, 2.15, 0, .16, 0], [1.7, .95, .08, 0, .5, -1.04]]);
  G.mattress = mk([[1.6, .22, 2.0, 0, .43, .02]]);
  G.blanket = mk([[1.64, .07, 1.35, 0, .57, .35], [.55, .12, .34, -.4, .6, -.72], [.55, .12, .34, .4, .6, -.72]]);
  G.night = mk([[.45, .5, .4, 0, .25, 0], [.06, .3, .06, 0, .65, 0], [.26, .2, .26, 0, .88, 0]]);
  G.wardrobe = mk([[.6, 2.0, 1.4, 0, 1.0, 0]]);
  G.shelf = mk([[.35, 1.9, 1.2, 0, .95, 0]]);
  G.counter = mk([[4.6, .88, .62, 0, .44, 0]]);
  G.countertop = mk([[4.7, .05, .66, 0, .905, 0]]);
  G.stove = mk([[.6, .02, .5, 0, .94, 0]]);
  G.fridge = mk([[.75, 1.85, .7, 0, .925, 0]]);
  G.upper = mk([[3.4, .7, .35, 0, 0, 0]]);
  G.rug = new THREE.PlaneGeometry(2.4, 3).rotateX(-Math.PI / 2);
  G.painting = mk([[.03, .6, .9, 0, 0, 0]]);
  G.lampc = new THREE.CylinderGeometry(.25, .25, .05, 16);
  G.shelfUnit = mk([[12, .04, .9, 0, .12, 0], [12, .04, .9, 0, .6, 0], [12, .04, .9, 0, 1.08, 0], [12, .04, .9, 0, 1.56, 0], [12, 1.8, .04, 0, .9, 0], [.05, 1.8, .9, -6, .9, 0], [.05, 1.8, .9, 6, .9, 0]]);
  G.can = new THREE.CylinderGeometry(.045, .045, .12, 6, 1).translate(0, .06, 0);
  G.pbox = new THREE.BoxGeometry(.18, .26, .07).translate(0, .13, 0);
  G.fridgeU = mk([[1.5, 2.1, .8, 0, 1.05, 0]]);
  G.fridgeGlass = new THREE.PlaneGeometry(1.34, 1.8).translate(0, 1.1, .41);
  G.medcab = mk([[.12, .55, .45, 0, 0, 0]]); G.medX = mk([[.01, .26, .07, .065, 0, 0], [.01, .07, .26, .065, 0, 0]]);
  G.toolbox = mk([[.52, .22, .24, 0, .11, 0], [.36, .03, .03, 0, .29, 0], [.03, .07, .03, -.17, .25, 0], [.03, .07, .03, .17, .25, 0]]);
  G.dumpster = mk([[1.9, 1.25, 1.1, 0, .72, 0], [2.0, .08, 1.2, 0, 1.38, 0], [.08, .1, 1.1, -.85, .05, 0], [.08, .1, 1.1, .85, .05, 0]]);
  G.shopCounter = mk([[3, 1, .8, 0, .5, 0], [.4, .25, .35, -.8, 1.12, 0]]);
}

// ---------------------------------------------------------------- muros con huecos reales
// Ventanas y puertas son huecos de verdad: por fuera y por dentro se ve a través del vidrio.
const PL = new Map();
function pl(mat, g) { if (MU.E.mudo) { g.dispose(); return; } if (!PL.has(mat)) PL.set(mat, []); PL.get(mat).push(g); }
function flushPL(castFn = () => true) { for (const [m, gs] of PL) { const mesh = new THREE.Mesh(mergeGeometries(gs, false), m); mesh.castShadow = castFn(m); mesh.receiveShadow = true; if (m.transparent) mesh.renderOrder = 2; scene.add(mesh); } PL.clear(); }
const _M2 = new THREE.Matrix4(), _E = new THREE.Euler();
function frameM4(x, z, ry, lx, lz, lry) { return new THREE.Matrix4().makeRotationY(ry).setPosition(x, 0, z).multiply(new THREE.Matrix4().makeRotationY(lry).setPosition(lx, 0, lz)); }
function colorize(g, col) { const c = new THREE.Color(col), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; }
function quad(F, w, h, px, py, pz, ry, rx, uw = 1, uh = 1, u0 = 0, v0 = 0, col) {
  const g = new THREE.PlaneGeometry(w, h); const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, u0 + uv.getX(i) * w / uw, v0 + uv.getY(i) * h / uh);
  g.applyMatrix4(_M2.makeRotationFromEuler(_E.set(rx, ry, 0)).setPosition(px, py, pz)); g.applyMatrix4(F);
  return col === undefined ? g : colorize(g, col);
}
function bar(F, w, h, d, x, y, z) { return new THREE.BoxGeometry(w, h, d).translate(x, y, z).applyMatrix4(F); }
const glassMat = new THREE.MeshStandardMaterial({ color: 0xa8bcc6, roughness: .04, metalness: .2, transparent: true, opacity: .2, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 1.3 });
// F: matriz del muro (x a lo largo, +z hacia afuera). holes: [{c,w,y0,y1,glass,mull}]
function wall(F, len, H, T, holes, ext, int, col, trim, frameMat, uw = 3, uh = 3) {
  const hs = [...holes].sort((a, b) => a.c - b.c), pcs = []; let x = -len / 2;
  for (const h of hs) { const a = h.c - h.w / 2, b = h.c + h.w / 2; if (a > x + .001) pcs.push([(x + a) / 2, a - x, 0, H]); if (h.y0 > 0) pcs.push([h.c, h.w, 0, h.y0]); if (h.y1 < H) pcs.push([h.c, h.w, h.y1, H]); x = b; }
  if (x < len / 2 - .001) pcs.push([(x + len / 2) / 2, len / 2 - x, 0, H]);
  for (const [c, w, y0, y1] of pcs) {
    const hh = y1 - y0, cy = (y0 + y1) / 2, u0 = (c - w / 2 + len / 2) / uw, v0 = y0 / uh;
    pl(ext, quad(F, w, hh, c, cy, T / 2, 0, 0, uw, uh, u0, v0, ext.vertexColors ? col : undefined));
    pl(int, quad(F, w, hh, c, cy, -T / 2, Math.PI, 0, uw, uh, -u0, v0));
  }
  for (const h of hs) {
    const hh = h.y1 - h.y0, cy = (h.y0 + h.y1) / 2;
    if (h.y1 < H) pl(trim, quad(F, h.w, T, h.c, h.y1, 0, 0, Math.PI / 2));
    if (h.y0 > 0) pl(trim, quad(F, h.w, T, h.c, h.y0, 0, 0, -Math.PI / 2));
    pl(trim, quad(F, T, hh, h.c - h.w / 2, cy, 0, Math.PI / 2, 0)); pl(trim, quad(F, T, hh, h.c + h.w / 2, cy, 0, -Math.PI / 2, 0));
    if (h.glass) {
      if (!h.broken) pl(glassMat, quad(F, h.w, hh, h.c, cy, 0, 0, 0));
      if (h.noFrame) continue;
      const fw = .06; pl(frameMat, bar(F, h.w, fw, fw, h.c, h.y1 - fw / 2, 0)); if (h.y0 > 0) pl(frameMat, bar(F, h.w, fw, fw, h.c, h.y0 + fw / 2, 0));
      const n = h.mull || 1; for (let i = 1; i <= n; i++) pl(frameMat, bar(F, fw, hh, fw, h.c - h.w / 2 + h.w * i / (n + 1), cy, 0));
      if (!h.mull) pl(frameMat, bar(F, h.w, fw, fw, h.c, cy, 0));
    }
  }
}
// colisión de un muro con huecos de puerta (las ventanas bloquean)
function wallBoxes(x, z, ry, lx, lz, lry, len, T, H, doors) {
  if (MU.E.mudo) return;
  const F = frameM4(x, z, ry, lx, lz, lry); const p = new THREE.Vector3();
  let a = -len / 2; const segs = [];
  for (const d of [...doors].sort((m, n) => m.c - n.c)) { segs.push([a, d.c - d.w / 2]); a = d.c + d.w / 2; } segs.push([a, len / 2]);
  for (const [s0, s1] of segs) { if (s1 - s0 < .01) continue; const p0 = p.set(s0, 0, -T / 2).applyMatrix4(F).clone(), p1 = p.set(s1, 0, T / 2).applyMatrix4(F).clone(); addBox(p0.x, p1.x, p0.z, p1.z, H); }
}

// ---------------------------------------------------------------- calcomanías (sangre, balazos, grafiti)
export const atlas = canvasTex(1024, 1024, (g) => {
  g.clearRect(0, 0, 1024, 1024);
  const cell = (i, fn) => { g.save(); g.translate((i % 4) * 256, Math.floor(i / 4) * 256); g.beginPath(); g.rect(0, 0, 256, 256); g.clip(); fn(); g.restore(); };
  const red = a => `rgba(${R(70, 110) | 0},${R(4, 12) | 0},${R(2, 8) | 0},${a})`;
  const blob = (x, y, r, a) => { g.fillStyle = red(a); g.beginPath(); g.ellipse(x, y, r, r * R(.6, 1.2), R(0, 3), 0, 7); g.fill(); };
  cell(0, () => { blob(128, 128, 60, .85); for (let i = 0; i < 40; i++) { const a = R(0, 6.28), d = R(50, 120); blob(128 + Math.cos(a) * d, 128 + Math.sin(a) * d, R(2, 12), R(.6, .9)); } for (let i = 0; i < 10; i++) { const a = R(0, 6.28); g.strokeStyle = red(.8); g.lineWidth = R(2, 5); g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + Math.cos(a) * R(70, 125), 128 + Math.sin(a) * R(70, 125)); g.stroke(); } });
  cell(1, () => { for (let k = 0; k < 4; k++) { const x = R(30, 200), y = R(40, 200); g.fillStyle = red(.8); g.beginPath(); g.ellipse(x, y, 16, 20, 0, 0, 7); g.fill(); for (let f = 0; f < 5; f++) { g.beginPath(); g.ellipse(x - 18 + f * 9, y - 28 - (f === 2 ? 6 : 0), 4, 11, (f - 2) * .15, 0, 7); g.fill(); } g.fillRect(x - 8, y, 16, R(30, 60)); } for (let i = 0; i < 3; i++) { g.strokeStyle = red(.6); g.lineWidth = R(14, 26); g.beginPath(); g.moveTo(R(0, 80), R(60, 200)); g.bezierCurveTo(90, R(0, 256), 170, R(0, 256), 256, R(60, 200)); g.stroke(); } });
  cell(2, () => { blob(128, 50, 45, .85); for (let i = 0; i < 12; i++) { const x = R(70, 186), w = R(3, 9), l = R(60, 200); g.fillStyle = red(.8); g.fillRect(x, 40, w, l); g.beginPath(); g.arc(x + w / 2, 40 + l, w * .8, 0, 7); g.fill(); } });
  const hole = (x, y, r) => { g.fillStyle = 'rgba(90,85,80,.55)'; g.beginPath(); g.arc(x, y, r * 2.4, 0, 7); g.fill(); g.strokeStyle = 'rgba(40,36,32,.7)'; g.lineWidth = 1.5; for (let i = 0; i < 6; i++) { const a = R(0, 6.28); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * r * R(2.5, 4.5), y + Math.sin(a) * r * R(2.5, 4.5)); g.stroke(); } g.fillStyle = 'rgba(12,10,9,.95)'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
  cell(3, () => { for (let i = 0; i < 14; i++) hole(R(30, 226), R(30, 226), R(3, 6)); });
  const spray = (lines, col, size) => {
    g.fillStyle = col; g.strokeStyle = col; g.font = `900 ${size}px Impact, "Arial Black", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    lines.forEach((t, i) => { const y = 128 + (i - (lines.length - 1) / 2) * size * 1.05; g.save(); g.translate(128, y); g.rotate(R(-.08, .08)); g.shadowColor = col; g.shadowBlur = 6; g.fillText(t, 0, 0); g.restore();
      for (let k = 0; k < 6; k++) { const x = R(30, 226); g.fillRect(x, y + size * .3, 2, R(10, 40)); } });
  };
  cell(4, () => spray(['NO', 'ENTRAR'], 'rgba(200,20,15,.9)', 70));
  cell(5, () => spray(['INFECTADOS', 'ADENTRO'], 'rgba(20,20,20,.88)', 40));
  cell(6, () => spray(['AYUDA'], 'rgba(230,230,225,.9)', 64));
  cell(7, () => { g.strokeStyle = 'rgba(220,40,20,.9)'; g.lineWidth = 14; g.beginPath(); g.moveTo(40, 40); g.lineTo(216, 216); g.moveTo(216, 40); g.lineTo(40, 216); g.stroke(); g.fillStyle = 'rgba(220,40,20,.9)'; g.font = '900 34px Arial Black, sans-serif'; g.textAlign = 'center'; g.fillText('2', 128, 70); g.fillText('3 †', 128, 205); g.fillText('12/4', 60, 135); });
  cell(8, () => spray(['VIVOS', 'ADENTRO'], 'rgba(40,90,200,.9)', 54));
  cell(9, () => spray(['ZONA', 'SEGURA →'], 'rgba(30,140,40,.9)', 52));
  cell(10, () => spray(['NO HAY', 'COMIDA'], 'rgba(20,20,20,.88)', 52));
  cell(11, () => spray(['DIOS', 'NOS AYUDE'], 'rgba(200,20,15,.9)', 46));
  cell(12, () => { const gr = g.createRadialGradient(128, 128, 10, 128, 128, 125); gr.addColorStop(0, 'rgba(8,7,6,.95)'); gr.addColorStop(.6, 'rgba(20,18,15,.7)'); gr.addColorStop(1, 'rgba(30,25,20,0)'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); });
  cell(13, () => { for (let i = 0; i < 40; i++) { g.fillStyle = red(R(.3, .7)); g.beginPath(); g.ellipse(128 + R(-18, 18), i * 6.5, R(10, 24), R(6, 12), 0, 0, 7); g.fill(); } });
  cell(14, () => { for (let i = 0; i < 18; i++) blob(128 + R(-40, 40), 128 + R(-40, 40), R(20, 50), R(.5, .8)); g.fillStyle = 'rgba(40,2,2,.55)'; g.beginPath(); g.ellipse(128, 128, 55, 45, 0, 0, 7); g.fill(); });
  cell(15, () => hole(128, 128, 22));
});
atlas.wrapS = atlas.wrapT = THREE.ClampToEdgeWrapping;
export const decalMat = new THREE.MeshStandardMaterial({ map: atlas, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, roughness: .55, alphaTest: .02 });
export function decalGeo(cell, w, h) {
  const g = new THREE.PlaneGeometry(w, h); const uv = g.attributes.uv; const u0 = (cell % 4) / 4, v0 = 1 - (Math.floor(cell / 4) + 1) / 4;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, u0 + uv.getX(i) * .25 * .98 + .0025, v0 + uv.getY(i) * .25 * .98 + .0025);
  return g;
}
const decals = [];
function wallDecal(x, y, z, ry, w, h, cell) { if (MU.E.mudo) { R(-.1, .1); return; } decals.push(decalGeo(cell, w, h).rotateZ(R(-.1, .1)).applyMatrix4(_M2.makeRotationY(ry).setPosition(x, y, z))); }
function groundDecal(x, z, w, h, cell, ry = R(0, 6.28), y = .045) { decals.push(decalGeo(cell, w, h).rotateX(-Math.PI / 2).applyMatrix4(_M2.makeRotationY(ry).setPosition(x, y, z))); }
const GRAF = [4, 5, 6, 7, 8, 10, 11], BLOODW = [0, 1, 2];
function randomWallMark() { const k = rnd(); return k < .4 ? pick(GRAF) : k < .75 ? pick(BLOODW) : 3; }

// ---------------------------------------------------------------- casas (con interiores)
const houses = [];
function house(x, z, ry, locked) { houses.push({ x, z, ry, locked }); MU.huella(x + Math.sin(ry) * 7.6, z + Math.cos(ry) * 7.6, ry, 1.25, .6); }
function buildHouses() {
  const P = new Parts(); const H = 3.2, T = .2;
  const wallM = new THREE.MeshStandardMaterial({ map: siding, roughness: .9, vertexColors: true });
  const inM = new THREE.MeshStandardMaterial({ map: wallpaper, roughness: .95 });
  const roofM = new THREE.MeshStandardMaterial({ map: roofTex, roughness: .85 });
  const ceilM = PI.adentro(std(0xc8c2b6, .95), .4); const floorM = PI.pisoAdentro(new THREE.MeshStandardMaterial({ map: woodFloor, color: 0xc0b8ac, roughness: .8 }), 'tabla');
  const tileM = new THREE.MeshStandardMaterial({ map: tileFloor, roughness: .5 });
  const frameM = std(0xeeeae0, .6), trimM = std(0xdcd6ca, .8), doorM = std(0x5a3a26, .6), plankM = std(0x8a6a40, .9);
  const fabric = std(0xffffff, .95), wood = std(0x8a6040, .7), woodD = std(0x4a3222, .6), white = std(0xf0eee8, .5), black = std(0x111214, .25, .2);
  const metalW = std(0xe0e2e2, .3, .6), stone = std(0xcfc8bc, .35), bookM = new THREE.MeshStandardMaterial({ map: bookTex, roughness: .8 });
  const cabM = new THREE.MeshStandardMaterial({ map: cabinetTex, roughness: .6 }), paintM = new THREE.MeshStandardMaterial({ map: paintingTex, roughness: .6 });
  const lampM = new THREE.MeshStandardMaterial({ color: 0xfff2d8, emissive: 0xfff2d8, emissiveIntensity: .6 });
  const wallC = [0xe8dfcf, 0xcfd8d6, 0xd9c7a8, 0xf1ece2, 0xbfa58a, 0xa9b8a0, 0xd8b8a8], roofC = [0x7a4a3a, 0x4f5457, 0x8a5a44, 0x5a4a42];
  const sofaC = [0x6a5a4a, 0x3a4a5a, 0x7a3a32, 0x4a5a3a, 0x8a8478], blanketC = [0x3a5a8a, 0x8a3a3a, 0xd8c8a8, 0x4a6a4a, 0x6a4a7a];
  const geo = {
    partA: new THREE.BoxGeometry(4, H, .12), partB: new THREE.BoxGeometry(.12, H, 4.4),
    floor: new THREE.PlaneGeometry(12, 14).rotateX(-Math.PI / 2), tiles: new THREE.PlaneGeometry(6, 6).rotateX(-Math.PI / 2), ceil: new THREE.PlaneGeometry(12, 14).rotateX(Math.PI / 2),
    door: new THREE.BoxGeometry(1.15, 2.15, .06), plank: new THREE.BoxGeometry(1.9, .22, .06), step: new THREE.BoxGeometry(2.4, .16, 1.2),
  };
  const sh = new THREE.Shape(); sh.moveTo(-6.6, 0); sh.lineTo(0, 2.6); sh.lineTo(6.6, 0); sh.closePath();
  geo.roof = new THREE.ExtrudeGeometry(sh, { depth: 15, bevelEnabled: false }).translate(0, 0, -7.5);
  { const uv = geo.roof.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * .25, uv.getY(i) * .25); }
  const win = (c, broken) => ({ c, w: 1.6, y0: .95, y1: 2.25, glass: true, broken });
  houses.forEach(h => {
    MU.E.mudo = false; MU.E.mudo = MU.casa(h);
    const { x, z, ry, locked } = h; const wc = pick(wallC);
    const A = (k, g, m, lx, ly, lz, lry = 0, col) => P.add(k, g, m, placeM(x, 0, z, ry, lx, ly, lz, lry), col);
    const br = () => !locked && rnd() < .2;
    // muros exteriores con ventanas reales
    wall(frameM4(x, z, ry, 0, -7 + T / 2, Math.PI), 12, H, T, [win(-3, br()), win(3, br())], wallM, inM, wc, trimM, frameM);
    wall(frameM4(x, z, ry, -6 + T / 2, 0, -Math.PI / 2), 14, H, T, [win(3, br()), win(-4, br())], wallM, inM, wc, trimM, frameM);
    wall(frameM4(x, z, ry, 6 - T / 2, 0, Math.PI / 2), 14, H, T, [win(-3, br()), win(4, br())], wallM, inM, wc, trimM, frameM);
    wall(frameM4(x, z, ry, 0, 7 - T / 2, 0), 12, H, T, [{ c: 0, w: 1.2, y0: 0, y1: 2.2 }, win(-3.6, br()), win(3.6, br())], wallM, inM, wc, trimM, frameM);
    // paredes interiores, piso y techo
    A('partA', geo.partA, inM, -4, H / 2, -1); A('partA', geo.partA, inM, 4, H / 2, -1); A('partB', geo.partB, inM, 0, H / 2, -4.8);
    A('nc:floor', geo.floor, floorM, 0, .02, 0); A('nc:tiles', geo.tiles, tileM, 3, .03, -4); A('nc:ceil', geo.ceil, ceilM, 0, H - .01, 0);
    A('roof', geo.roof, roofM, 0, H, 0, 0, pick(roofC));
    A('step', geo.step, std(0x9a958c, .9), 0, .08, 7.6);
    if (locked) {
      A('door', geo.door, doorM, 0, 1.08, 7 - T / 2 + .02);
      P.add('plank', geo.plank, plankM, placeM(x, 0, z, ry, 0, 1.3, 7.06, 0, 0, .5)); P.add('plank', geo.plank, plankM, placeM(x, 0, z, ry, 0, .8, 7.06, 0, 0, -.4));
      for (const lx of [-3.6, 3.6]) { A('plank', geo.plank, plankM, lx, 1.95, 7.08); P.add('plank', geo.plank, plankM, placeM(x, 0, z, ry, lx, 1.4, 7.08, 0, 0, .35)); }
    } else A('door', geo.door, doorM, -.6 + .03, 1.08, 7 - .62, Math.PI / 2);
    // ---- muebles
    const sc = pick(sofaC);
    A('sofa', G.sofa, fabric, -5.3, 0, 3.2, 0, sc); A('nc:rug', G.rug, std(0xffffff, 1), -3.9, .035, 3.2, 0, pick([0x8a5a3a, 0x5a6a7a, 0x7a4a4a]));
    A('coffee', G.coffee, wood, -4.0, 0, 3.2); A('tvstand', G.tvstand, woodD, -2.3, 0, 3.2); A('tv', G.tv, black, -2.3, 0, 3.2);
    A('table', G.table, wood, 3.6, 0, 4.2);
    for (const [cx, cz, r] of [[3.1, 4.9, Math.PI], [4.1, 4.9, Math.PI], [3.1, 3.5, 0], [4.1, 3.5, 0]]) {
      if (rnd() < .2) P.add('chair', G.chair, wood, placeM(x, 0, z, ry, cx + R(-.4, .4), .22, cz + R(-.6, .6), R(0, 6), Math.PI / 2)); // silla tirada
      else A('chair', G.chair, wood, cx, 0, cz, r);
    }
    A('shelf', G.shelf, woodD, 5.6, 0, 1.4); A('books', new THREE.PlaneGeometry(1.1, 1.8), bookM, 5.42, .97, 1.4, -Math.PI / 2);
    A('painting', G.painting, paintM, 5.77, 1.75, 4.6); A('painting', G.painting, paintM, -5.77, 1.8, -4.4);
    A('counter', G.counter, cabM, 3.3, 0, -6.5); A('countertop', G.countertop, stone, 3.3, 0, -6.48); A('stove', G.stove, black, 2.0, 0, -6.5);
    A('fridge', G.fridge, metalW, 5.45, 0, -6.45); A('upper', G.upper, cabM, 2.8, 2.05, -6.72);
    A('bedframe', G.bedframe, woodD, -3.6, 0, -5.6); A('mattress', G.mattress, white, -3.6, 0, -5.6); A('blanket', G.blanket, fabric, -3.6, 0, -5.6, 0, pick(blanketC));
    A('night', G.night, woodD, -2.35, 0, -6.5); A('wardrobe', G.wardrobe, wood, -.5, 0, -4.4);
    A('nc:lampc', G.lampc, lampM, 0, H - .03, 3); A('nc:lampc', G.lampc, lampM, -3, H - .03, -4);
    // ---- colisiones (las ventanas bloquean, la puerta deja pasar)
    wallBoxes(x, z, ry, 0, -7 + T / 2, 0, 12, T, H, []); wallBoxes(x, z, ry, -6 + T / 2, 0, -Math.PI / 2, 14, T, H, []); wallBoxes(x, z, ry, 6 - T / 2, 0, Math.PI / 2, 14, T, H, []);
    wallBoxes(x, z, ry, 0, 7 - T / 2, 0, 12, T, H, locked ? [] : [{ c: 0, w: 1.2 }]);
    boxWorld(x, z, ry, -4, -1, 4, .12, H); boxWorld(x, z, ry, 4, -1, 4, .12, H); boxWorld(x, z, ry, 0, -4.8, .12, 4.4, H);
    boxWorld(x, z, ry, -5.3, 3.2, .9, 2.1, .9); boxWorld(x, z, ry, -2.3, 3.2, .45, 1.7, 1.4); boxWorld(x, z, ry, 3.6, 4.2, 1.6, .9, .8);
    boxWorld(x, z, ry, 5.6, 1.4, .35, 1.2, 1.9); boxWorld(x, z, ry, 3.3, -6.5, 4.6, .62, .95); boxWorld(x, z, ry, 5.45, -6.45, .75, .7, 1.9);
    boxWorld(x, z, ry, -3.6, -5.6, 1.7, 2.15, .7); boxWorld(x, z, ry, -.5, -4.4, .6, 1.4, 2);
    // ---- marcas: grafiti y sangre por fuera, sangre por dentro
    const wd = (lx, ly, lz, lry, w, hh, cell) => { const [wx, wz] = toWorld(x, z, ry, lx, lz); wallDecal(wx, ly, wz, ry + lry, w, hh, cell); };
    if (locked) wd(0, 2.72, 7.03, 0, 1.4, .9, pick([4, 7, 5, 8]));
    else if (rnd() < .35) wd(0, 2.72, 7.03, 0, 1.3, .85, randomWallMark());
    if (rnd() < .3) wd(-6.03, R(1, 1.8), R(-2.4, 1.4), -Math.PI / 2, R(1.6, 2.4), R(1, 1.6), randomWallMark());
    if (rnd() < .3) wd(6.03, R(1, 1.8), R(-1.4, 2.4), Math.PI / 2, R(1.6, 2.4), R(1, 1.6), randomWallMark());
    if (!locked && rnd() < .35) wd(-4, R(.8, 1.6), -1 + .07, 0, R(1, 1.6), R(1, 1.6), pick(BLOODW));
    if (!locked && rnd() < .3) { const [gx, gz] = toWorld(x, z, ry, R(-4.5, -2.5), R(1.5, 5)); groundDecal(gx, gz, R(1.4, 2.2), R(1.4, 2.2), pick([14, 0]), R(0, 6), .05); }
    if (!locked && rnd() < .2) { const [gx, gz] = toWorld(x, z, ry, 0, R(2, 6)); groundDecal(gx, gz, 1, 3, 13, ry + R(-.3, .3), .05); }
    // ---- interior y objetos
    if (!locked) {
      const [lx, lz] = toWorld(x, z, ry, 0, 0); const c = Math.abs(Math.round(Math.cos(ry)));
      interiors.push({ kind: 'house', x0: lx - (c ? 6 : 7), x1: lx + (c ? 6 : 7), z0: lz - (c ? 7 : 6), z1: lz + (c ? 7 : 6), cx: lx, cz: lz, h: H, door: (() => { const [ox, oz] = toWorld(x, z, ry, 0, 8.4), [ix, iz] = toWorld(x, z, ry, 0, 5.4); return { out: { x: ox, z: oz }, in: { x: ix, z: iz } }; })() });
      const spots = [[2.4, .95, -6.5, 'can'], [4.0, .95, -6.5, 'water'], [3.9, .78, 4.0, pick(['can', 'water'])], [-2.35, .52, -6.5, 'med'], [-4.0, .46, 3.0, pick(['can', 'ammo'])]];
      spots.forEach(([sx, sy, sz, k]) => { if (rnd() < .45) { const [wx, wz] = toWorld(x, z, ry, sx, sz); itemSpots.push({ x: wx, y: sy, z: wz, kind: k }); } });
      // muebles que se pueden revisar
      A('medcab', G.medcab, white, .14, 1.5, -3.4); A('medX', G.medX, std(0xc02020, .6), .14, 1.5, -3.4);
      const tb = rnd() < .4; if (tb) A('toolbox', G.toolbox, std(0xb02a1e, .45, .5), 5.1, 0, 5.9, R(-.4, .4));
      for (const [k, sx, sz, r] of [['fridge', 5.3, -5.9, 1.3], ['kitchen', 2.6, -5.9, 1.4], ['night', -2.35, -6, 1.2], ['wardrobe', -.5, -3.8, 1.3], ['tv', -2.9, 3.2, 1.3], ['shelf', 5.0, 1.4, 1.3], ['medcab', .7, -3.4, 1.2], ...(tb ? [['toolbox', 5.1, 5.4, 1.2]] : [])]) {
        const [wx, wz] = toWorld(x, z, ry, sx, sz); SR.addSpot(k, wx, 0, wz, r);
      }
    }
  });
  MU.E.mudo = false; MU.cocheras(houses, blocks);
  flushPL(m => m !== glassMat);
  const outer = new Set(['roof', 'step', 'plank', 'door']);
  P.build(k => outer.has(k));
}

// ---------------------------------------------------------------- tiendas (con interiores y escaparate de vidrio)
const shops = [];
function buildShops() {
  const P = new Parts(); const H = 4.2, T = .25;
  const extM = wallMat({ vertexColors: true }), inM = new THREE.MeshStandardMaterial({ map: wallpaper, color: 0xf4f2ec, roughness: .9 });
  const floorM = new THREE.MeshStandardMaterial({ map: tileFloor.clone(), color: 0xb4aea2, roughness: .5 }); PI.pisoAdentro(floorM); floorM.map.repeat.set(8, 6);
  const ceilM = PI.adentro(std(0xcfcabf, .95), .4), roofM = std(0x4e4b46, .95), shelfM = std(0xdedede, .4, .5), trimM = std(0x3a3c3e, .5, .5), frameM = std(0x2a2c2e, .4, .7);
  const prodM = new THREE.MeshStandardMaterial({ map: productTex, roughness: .5 }), canM = new THREE.MeshStandardMaterial({ map: productTex, roughness: .35, metalness: .4 });
  const fridgeM = std(0xe8e8e8, .3, .4), glowM = new THREE.MeshBasicMaterial({ map: fridgeGlow }), counterM = std(0x6a5a4a, .6), lampM = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: .8 });
  const geo = { floor: new THREE.PlaneGeometry(20, 14).rotateX(-Math.PI / 2), ceil: new THREE.PlaneGeometry(20, 14).rotateX(Math.PI / 2), roof: new THREE.BoxGeometry(20.6, .5, 14.6),
    sign: new THREE.BoxGeometry(8, 1.1, .15), tube: new THREE.BoxGeometry(3, .05, .2) };
  const signs = [['ABARROTES', '#8a2a1a', '#ffe7b0'], ['FARMACIA', '#1a6a3a', '#ffffff'], ['TIENDA 24H', '#1d3f7a', '#ffd84a'], ['FERRETERÍA', '#c8761a', '#1a1208'], ['MINI SÚPER', '#5a1a5a', '#ffffff']];
  const signMats = signs.map(([t, b, f]) => new THREE.MeshStandardMaterial({ map: signTex(t, b, f), roughness: .6 }));
  const prodC = [0xc8362a, 0x2a6ad8, 0xf2c230, 0x3a9a4a, 0xeeeeee, 0x8a3a8a, 0xe87a2a, 0x2a8a8a, 0x8a5a2a], shopC = [0xd8d0c0, 0xc8b8a0, 0xb8c0c0, 0xd0c0b0];
  shops.forEach((s, si) => {
    const { x, z, ry } = s; const A = (k, g, m, lx, ly, lz, lry = 0, col) => P.add(k, g, m, placeM(x, 0, z, ry, lx, ly, lz, lry), col);
    const PP = new Parts(); const col = pick(shopC);
    wall(frameM4(x, z, ry, 0, -7 + T / 2, Math.PI), 20, H, T, [], extM, inM, col, trimM, frameM, 4, 4);
    wall(frameM4(x, z, ry, -10 + T / 2, 0, -Math.PI / 2), 14, H, T, [], extM, inM, col, trimM, frameM, 4, 4);
    wall(frameM4(x, z, ry, 10 - T / 2, 0, Math.PI / 2), 14, H, T, [], extM, inM, col, trimM, frameM, 4, 4);
    wall(frameM4(x, z, ry, 0, 7 - T / 2, 0), 20, H, T, [{ c: 0, w: 2, y0: 0, y1: 2.8 }, { c: -5.6, w: 7.6, y0: .5, y1: 3.3, glass: true, mull: 2, broken: rnd() < .3 }, { c: 5.6, w: 7.6, y0: .5, y1: 3.3, glass: true, mull: 2, broken: rnd() < .3 }], extM, inM, col, trimM, frameM, 4, 4);
    A('nc:floor', geo.floor, floorM, 0, .02, 0); A('nc:ceil', geo.ceil, ceilM, 0, H - .01, 0); A('roof', geo.roof, roofM, 0, H + .25, 0);
    P.add('sign' + (si % signs.length), geo.sign, signMats[si % signs.length], placeM(x, 0, z, ry, 0, H + .9, 7.05));
    for (let i = 0; i < 3; i++) A('nc:tube', geo.tube, lampM, -4 + i * 4, H - .05, 0);
    for (const sz of [-3.6, -.6, 2.4]) {
      A('shelfU', G.shelfUnit, shelfM, -1, 0, sz);
      for (let lvl = 0; lvl < 4; lvl++) for (const side of [-1, 1]) {
        let px = -6.8; const y = .14 + lvl * .48;
        while (px < 4.8) { const can = rnd() < .45; const pc = pick(prodC);
          if (rnd() < .7) PP.add(can ? 'nc:can' : 'nc:pbox', can ? G.can : G.pbox, can ? canM : prodM, placeM(x, 0, z, ry, px, y, sz + side * .24, 0), pc);
          px += can ? .11 : .2; }
      }
      // productos tirados en el pasillo (saqueo)
      for (let i = 0; i < 14; i++) { const can = rnd() < .5; PP.add(can ? 'nc:can' : 'nc:pbox', can ? G.can : G.pbox, can ? canM : prodM, placeM(x, 0, z, ry, R(-7, 5), .02, sz + R(.6, 1.4), R(0, 6), Math.PI / 2), pick(prodC)); }
      boxWorld(x, z, ry, -1, sz, 12.1, .95, 1.8);
      if (rnd() < .8) { const [wx, wz] = toWorld(x, z, ry, R(-6, 4), sz + .55); itemSpots.push({ x: wx, y: .62, z: wz, kind: pick(['can', 'can', 'water', 'water', 'med']) }); }
    }
    for (let i = 0; i < 5; i++) { A('fridgeU', G.fridgeU, fridgeM, -7.6 + i * 1.55, 0, -6.35); A('nc:fridgeGlass', G.fridgeGlass, glowM, -7.6 + i * 1.55, 0, -6.35); }
    boxWorld(x, z, ry, -4.5, -6.35, 7.8, .8, 2.1);
    A('shopCounter', G.shopCounter, counterM, 6.8, 0, 4.4); boxWorld(x, z, ry, 6.8, 4.4, 3, .8, 1);
    if (rnd() < .6) { const [wx, wz] = toWorld(x, z, ry, 6.2, 4.4); itemSpots.push({ x: wx, y: 1.03, z: wz, kind: pick(['ammo', 'med']) }); }
    { // estantes, refrigeradores y caja: lo que hay depende de la tienda
      const sk = ['shopShelf', 'pharmacy', 'shopShelf', 'hardware', 'shopShelf'][si % signs.length];
      const sp = (k, lx, lz, r) => { const [wx, wz] = toWorld(x, z, ry, lx, lz); SR.addSpot(k, wx, 0, wz, r); };
      for (const sz of [-3.6, -.6, 2.4]) for (const lx of [-4.5, 1.5]) sp(sk, lx, sz + 1.05, 1.6);
      sp('shopFridge', -6.8, -5.5, 1.5); sp('shopFridge', -2.2, -5.5, 1.5); sp('register', 6.8, 3.5, 1.4);
    }
    wallBoxes(x, z, ry, 0, -7 + T / 2, 0, 20, T, H, []); wallBoxes(x, z, ry, -10 + T / 2, 0, -Math.PI / 2, 14, T, H, []); wallBoxes(x, z, ry, 10 - T / 2, 0, Math.PI / 2, 14, T, H, []);
    wallBoxes(x, z, ry, 0, 7 - T / 2, 0, 20, T, H, [{ c: 0, w: 2 }]);
    // marcas
    const wd = (lx, ly, lz, lry, w, hh, cell) => { const [wx, wz] = toWorld(x, z, ry, lx, lz); wallDecal(wx, ly, wz, ry + lry, w, hh, cell); };
    if (rnd() < .5) wd(R(-8, 8), R(1, 2.5), -6.84, 0, R(1.2, 2), R(1.2, 2), pick(BLOODW));
    if (rnd() < .6) wd(-9.84, R(1.2, 2.6), R(-4, 4), Math.PI / 2, 1.6, 1.6, 3);
    if (rnd() < .5) wd(10.15, R(1.2, 2.8), R(-4, 4), Math.PI / 2, R(2, 3), R(1.5, 2), randomWallMark());
    if (rnd() < .5) { const [gx, gz] = toWorld(x, z, ry, R(-6, 4), R(-5, 5)); groundDecal(gx, gz, R(1.5, 2.4), R(1.5, 2.4), pick([14, 0, 13]), R(0, 6), .05); }
    const [cx, cz] = toWorld(x, z, ry, 0, 0); const c = Math.abs(Math.round(Math.cos(ry)));
    for (const im of Object.values(PP.build(false))) { im.computeBoundingSphere(); }
    interiors.push({ kind: 'shop', x0: cx - (c ? 10 : 7), x1: cx + (c ? 10 : 7), z0: cz - (c ? 7 : 10), z1: cz + (c ? 7 : 10), cx, cz, h: H, door: (() => { const [ox, oz] = toWorld(x, z, ry, 0, 8.5), [ix, iz] = toWorld(x, z, ry, 0, 5); return { out: { x: ox, z: oz }, in: { x: ix, z: iz } }; })() });
  });
  flushPL(m => m !== glassMat);
  P.build(k => k === 'roof' || k.startsWith('sign'));
}

// ---------------------------------------------------------------- edificios de oficinas con planta baja accesible
const offices = [];
function buildOffices() {
  const P = new Parts(); const H = 4.6, T = .3;
  const extM = wallMat({ vertexColors: true }), inM = PI.adentro(std(0xcfcabf, .95));
  const trimM = std(0x2c2e30, .5, .4), frameM = std(0x1e2022, .35, .8), floorM = new THREE.MeshStandardMaterial({ map: tileFloor.clone(), color: 0xd8d4cc, roughness: .25 }); floorM.map.repeat.set(10, 10);
  const ceilM = PI.adentro(std(0xcfcabf, .95), .4), deskM = std(0xb8a890, .6), metalM = std(0x8a8e92, .4, .6), blackM = std(0x151618, .3, .3), chairM = std(0x26282a, .7), paperM = std(0xf2f0ea, .9);
  const plantM = std(0x3a6a30, .8), potM = std(0x6a4a3a, .8), elevM = std(0xa8acb0, .25, .9), lampM = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: .7 });
  const gDesk = mk([[1.5, .05, .75, 0, .74, 0], [.05, .72, .7, -.7, .36, 0], [.05, .72, .7, .7, .36, 0], [1.4, .4, .03, 0, .52, -.34]]);
  const gMon = mk([[.55, .34, .04, 0, 1.0, -.15], [.06, .2, .06, 0, .8, -.15], [.25, .02, .18, 0, .77, -.15], [.45, .02, .16, 0, .775, .1]]);
  const gChair = mk([[.48, .08, .48, 0, .48, 0], [.48, .55, .07, 0, .8, -.22], [.06, .44, .06, 0, .24, 0], [.5, .04, .08, 0, .03, 0], [.08, .04, .5, 0, .03, 0]]);
  const gCab = mk([[.5, 1.32, .62, 0, .66, 0]]), gCooler = mk([[.32, 1, .32, 0, .5, 0], [.26, .4, .26, 0, 1.2, 0]]);
  const gPlant = new THREE.CylinderGeometry(.25, .2, .45, 10).translate(0, .22, 0);
  const gPaper = new THREE.PlaneGeometry(.21, .3).rotateX(-Math.PI / 2);
  offices.forEach(o => {
    const { x, z, w, d } = o; const ry = Math.PI;
    const A = (k, g, m, lx, ly, lz, lry = 0, col, lrx = 0) => P.add(k, g, m, placeM(x, 0, z, ry, lx, ly, lz, lry, lrx), col);
    const winsAlong = (len, door) => { const out = door ? [{ c: 0, w: 2.4, y0: 0, y1: 3 }] : []; for (let c = -len / 2 + 2.2; c < len / 2 - 1.9; c += 3.4) if (!door || Math.abs(c) > 2.8) out.push({ c, w: 2.4, y0: .9, y1: 3.8, glass: true, broken: rnd() < .22 }); return out; };
    const gc = 0xb8b4ac;
    wall(frameM4(x, z, ry, 0, d / 2 - T / 2, 0), w, H, T, winsAlong(w, true), extM, inM, gc, trimM, frameM, 4, 4);
    wall(frameM4(x, z, ry, 0, -d / 2 + T / 2, Math.PI), w, H, T, [], extM, inM, gc, trimM, frameM, 4, 4);
    wall(frameM4(x, z, ry, -w / 2 + T / 2, 0, -Math.PI / 2), d, H, T, winsAlong(d, false), extM, inM, gc, trimM, frameM, 4, 4);
    wall(frameM4(x, z, ry, w / 2 - T / 2, 0, Math.PI / 2), d, H, T, winsAlong(d, false), extM, inM, gc, trimM, frameM, 4, 4);
    const F0 = frameM4(x, z, ry, 0, 0, 0); pl(floorM, quad(F0, w, d, 0, .025, 0, 0, -Math.PI / 2, 2.4, 2.4)); pl(ceilM, quad(F0, w, d, 0, H - .02, 0, 0, Math.PI / 2));
    wallBoxes(x, z, ry, 0, d / 2 - T / 2, 0, w, T, o.h, [{ c: 0, w: 2.4 }]); wallBoxes(x, z, ry, 0, -d / 2 + T / 2, 0, w, T, o.h, []);
    wallBoxes(x, z, ry, -w / 2 + T / 2, 0, -Math.PI / 2, d, T, o.h, []); wallBoxes(x, z, ry, w / 2 - T / 2, 0, Math.PI / 2, d, T, o.h, []);
    // recepción
    A('desk', G.shopCounter, deskM, 0, 0, d / 2 - 4.2, Math.PI); boxWorld(x, z, ry, 0, d / 2 - 4.2, 3, .8, 1.1);
    A('chair', gChair, chairM, 0, 0, d / 2 - 5.1, 0);
    A('sofa', G.sofa, std(0x3a3e44, .9), -w / 2 + 1, 0, d / 2 - 3.2, 0); boxWorld(x, z, ry, -w / 2 + 1, d / 2 - 3.2, .9, 2.1, .9);
    A('sofa', G.sofa, std(0x3a3e44, .9), w / 2 - 1, 0, d / 2 - 3.2, Math.PI); boxWorld(x, z, ry, w / 2 - 1, d / 2 - 3.2, .9, 2.1, .9);
    for (const [px, pz] of [[-w / 2 + .7, d / 2 - .9], [w / 2 - .7, d / 2 - .9], [-w / 2 + .7, -d / 2 + .9], [w / 2 - .7, -d / 2 + .9]]) { A('plant', gPlant, potM, px, 0, pz); A('plantL', new THREE.IcosahedronGeometry(.45, 0).translate(0, .85, 0), plantM, px, 0, pz); }
    // elevadores
    for (const ex of [-1.6, 1.6]) A('nc:elev', new THREE.PlaneGeometry(1.8, 2.6), elevM, ex, 1.3, -d / 2 + T + .02);
    // escritorios
    for (let lz = -d / 2 + 2.6; lz < d / 2 - 7.5; lz += 2.9) for (let lx = -w / 2 + 2.6; lx < w / 2 - 2.4; lx += 3.3) {
      if (rnd() < .12) continue;
      A('odesk', gDesk, deskM, lx, 0, lz); A('mon', gMon, blackM, lx, 0, lz); boxWorld(x, z, ry, lx, lz, 1.5, .75, .8);
      if (rnd() < .25) P.add('ochair', gChair, chairM, placeM(x, 0, z, ry, lx + R(-1, 1), .25, lz + R(.8, 1.4), R(0, 6), Math.PI / 2));
      else A('ochair', gChair, chairM, lx + R(-.2, .2), 0, lz + .75, R(-.6, .6) + Math.PI);
      if (rnd() < .3) { const [wx, wz] = toWorld(x, z, ry, lx + R(-.5, .5), lz); itemSpots.push({ x: wx, y: .78, z: wz, kind: pick(['water', 'can', 'med', 'ammo']) }); }
      { const [wx, wz] = toWorld(x, z, ry, lx, lz + .8); SR.addSpot('desk', wx, 0, wz, 1.1); if (rnd() < .4) { const [cx2, cz2] = toWorld(x, z, ry, lx + .4, lz + .8); SR.addSpot('computer', cx2, 0, cz2, 1.1); } }
    }
    for (let lz = -d / 2 + 1.2; lz < d / 2 - 7; lz += .62) { A('cab', gCab, metalM, -w / 2 + T + .35, 0, lz); }
    boxWorld(x, z, ry, -w / 2 + T + .35, -d / 2 + 1 + (d - 8) / 2, .62, d - 8, 1.4);
    for (let lz = -d / 2 + 2; lz < d / 2 - 7.5; lz += 3.5) { const [wx, wz] = toWorld(x, z, ry, -w / 2 + T + 1.1, lz); SR.addSpot('filing', wx, 0, wz, 1.3); }
    { const [wx, wz] = toWorld(x, z, ry, 0, d / 2 - 5.1); SR.addSpot('desk', wx, 0, wz, 1.4); }
    A('cooler', gCooler, std(0xdfe8ee, .3), w / 2 - .8, 0, -d / 2 + 1.2);
    for (let i = 0; i < 40; i++) A('nc:paper', gPaper, paperM, R(-w / 2 + 1, w / 2 - 1), .03 + i * .0004, R(-d / 2 + 1, d / 2 - 1), R(0, 6));
    for (let lx = -w / 2 + 3; lx < w / 2 - 2; lx += 4) for (let lz = -d / 2 + 3; lz < d / 2 - 2; lz += 4) A('nc:tube', new THREE.BoxGeometry(1.4, .05, .25), lampM, lx, H - .06, lz);
    // marcas
    const wd = (lx, ly, lz, lry, ww, hh, cell) => { const [wx, wz] = toWorld(x, z, ry, lx, lz); wallDecal(wx, ly, wz, ry + lry, ww, hh, cell); };
    wd(R(-w / 2 + 2, -3.5), R(1.2, 2.4), -d / 2 + T + .03, 0, R(1.5, 2.5), R(1.5, 2.2), pick(BLOODW));
    if (rnd() < .6) wd(R(-w / 2 + 2, w / 2 - 2), R(1.5, 3), -d / 2 + T + .03, 0, 2, 1.4, pick([5, 11, 6]));
    for (let i = 0; i < 2; i++) { const [gx, gz] = toWorld(x, z, ry, R(-w / 2 + 2, w / 2 - 2), R(-d / 2 + 2, d / 2 - 2)); groundDecal(gx, gz, R(1.5, 2.6), R(1.5, 2.6), pick([14, 0, 13]), R(0, 6), .05); }
    if (rnd() < .7) { const [wx, wz] = toWorld(x, z, ry, 0, d / 2 - 4.2); itemSpots.push({ x: wx + R(-1, 1), y: 1.03, z: wz, kind: pick(['ammo', 'med']) }); }
    const c = Math.abs(Math.round(Math.cos(ry)));
    interiors.push({ kind: 'office', x0: x - (c ? w / 2 : d / 2), x1: x + (c ? w / 2 : d / 2), z0: z - (c ? d / 2 : w / 2), z1: z + (c ? d / 2 : w / 2), cx: x, cz: z, h: H, door: (() => { const [ox, oz] = toWorld(x, z, ry, 0, d / 2 + 1.5), [ix, iz] = toWorld(x, z, ry, 0, d / 2 - 2.3); return { out: { x: ox, z: oz }, in: { x: ix, z: iz } }; })() });
  });
  flushPL(m => m !== glassMat);
  P.build(k => false);
}

// ---------------------------------------------------------------- edificios del centro
const roofMat = PI.azotea(new THREE.MeshStandardMaterial({ ...ROOFT, roughness: 1 })), awn = std(0x2a2a2a, .6);
function building(x, z, w, d, h, type, k, enterable, ry = 0) {
  const m = facMat(type, k % 2); const uw = type === 'glass' ? 16 : 14, uh = type === 'glass' ? 22 : 20;
  const base = enterable ? 4.6 : F1; blocks.push({ x, z, w, d, h, t: enterable ? 'o' : 'b' });
  const ft = PI.fachada(type + k % 2), ha = MU.az(x, z, 7), g = (ft ? PI.mapea(new THREE.BoxGeometry(w, h - base, d), ft, w, h - base, d, ha, PI.tinteDe(ft, ha)) : boxUV(w, h - base, d, uw, uh)).translate(x, base + (h - base) / 2, z);
  if (!enterable) g.setIndex(Array.from(g.index.array).filter((_, i) => i < 18 || i >= 24)); // sin cara de abajo: por dentro se ve el techo propio
  push(m, g);
  push(roofMat, new THREE.BoxGeometry(w + .6, .8, d + .6).translate(x, h + .4, z));
  const tbh = R(2, 4), tbx = x + R(-w * .2, w * .2), tbz = z + R(-d * .2, d * .2);
  push(roofMat, new THREE.BoxGeometry(w * .3, tbh, d * .25).translate(tbx, h + 1.6, tbz));
  if (enterable) { push(awn, new THREE.BoxGeometry(w + .8, .4, d + .8).translate(x, 4.8, z)); offices.push({ x, z, w, d, h }); return; }
  for (const s of [-1, 1]) { push(awn, new THREE.BoxGeometry(w + 1.2, .35, .85).translate(x, 4.4, z + s * (d / 2 + .175))); push(awn, new THREE.BoxGeometry(.85, .35, d - .5).translate(x + s * (w / 2 + .175), 4.4, z)); }
  const sw = Math.abs(Math.round(Math.sin(ry))) === 1;
  BLD.push({ id: BLD.length, ft, ha, x, z, w, d, h, type, ry, W: sw ? d : w, D: sw ? w : d, top: { x0: tbx - w * .15, x1: tbx + w * .15, z0: tbz - d * .125, z1: tbz + d * .125, h: h + 1.6 + tbh / 2 }, loaded: null, spawned: false });
  // grafiti, sangre y balazos en la planta baja (mismo orden de números al azar que antes: el mundo no cambia)
  const n = Math.floor(R(1, 4));
  const dx = Math.round(Math.sin(ry)), dz = Math.round(Math.cos(ry)); // hacia dónde mira la puerta
  for (let i = 0; i < n; i++) {
    const f = Math.floor(rnd() * 4), cell = randomWallMark(), sz = cell >= 4 && cell !== 7 ? R(2.2, 3.2) : R(1.4, 2.4);
    const y = R(1.2, 3.1), off = .04, u = rnd() * 2 - 1;
    const nx = [0, 0, 1, -1][f], nz = [1, -1, 0, 0][f];
    let t = u * (f < 2 ? w : d) / 3; if (nx === dx && nz === dz && Math.abs(t) < 3) t = t < 0 ? -3 : 3; // no tapar la puerta
    if (f === 0) wallDecal(x + t, y, z + d / 2 + off, 0, sz, sz * .7, cell);
    else if (f === 1) wallDecal(x + t, y, z - d / 2 - off, Math.PI, sz, sz * .7, cell);
    else if (f === 2) wallDecal(x + w / 2 + off, y, z + t, Math.PI / 2, sz, sz * .7, cell);
    else wallDecal(x - w / 2 - off, y, z + t, -Math.PI / 2, sz, sz * .7, cell);
  }
}

// ---------------------------------------------------------------- edificios huecos: planta baja, escalera, primer piso y azotea
// Cada edificio del centro se puede recorrer: puerta, vestíbulo, escalera al primer piso y escalera de servicio a la azotea.
// La estructura (muros, losas, techo) se arma al inicio; los muebles e interiores solo cuando estás cerca.
export const BLD = [];
const F1 = 4.6, F2 = 8.0, SL = 7.4, SW = 1.6, WT = .3; // piso 1, techo del piso 1, largo y ancho de la escalera, grosor de muro
function lrng(seed) { let s = (Math.abs(seed | 0) % 2147483646) + 1; const f = () => (s = s * 16807 % 2147483647) / 2147483647; f.R = (a, b) => a + f() * (b - a); f.pick = a => a[Math.floor(f() * a.length)]; f.i = n => Math.floor(f() * n); return f; }
// rectángulo local -> caja del mundo (ry múltiplo de 90°)
function rectW(B, lx0, lx1, lz0, lz1) { const [ax, az] = toWorld(B.x, B.z, B.ry, lx0, lz0), [bx, bz] = toWorld(B.x, B.z, B.ry, lx1, lz1); return [Math.min(ax, bx), Math.max(ax, bx), Math.min(az, bz), Math.max(az, bz)]; }
function boxL(B, lx0, lx1, lz0, lz1, h, b) { const [x0, x1, z0, z1] = rectW(B, lx0, lx1, lz0, lz1); const i = addBox(x0, x1, z0, z1, h); if (b !== undefined) colliders[i].b = b; return i; }
function boxLDyn(B, lx0, lx1, lz0, lz1, h, b) { const [x0, x1, z0, z1] = rectW(B, lx0, lx1, lz0, lz1); return addBoxDyn(x0, x1, z0, z1, h, b); }
const toLocal = (B, wx, wz) => { const c = Math.cos(B.ry), s = Math.sin(B.ry), dx = wx - B.x, dz = wz - B.z; return [dx * c - dz * s, dx * s + dz * c]; };
// medidas de la escalera en coordenadas locales (puerta hacia +z, escalera pegada al muro de atrás)
const stairOf = B => { const sx0 = -B.W / 2 + WT + 1.0, bz0 = -B.D / 2 + WT; return { sx0, bz0, lxL: sx0 + SL + 1.4 }; };
const holeRects = B => { const { sx0, bz0 } = stairOf(B), W = B.W, D = B.D, zf = bz0 + SW + .15; // losa del piso 1 con hueco sobre la escalera
  return [[-W / 2, W / 2, zf, D / 2], [-W / 2, sx0, -D / 2, zf], [sx0 + SL, W / 2, -D / 2, zf]]; };
const BCOL = { apt: 0xcfc4b0, brick: 0xa86a50, office: 0xb8b4ac, glass: 0x8a9098 };
let hollowM = null;
function hollowMats() {
  if (hollowM) return hollowM;
  hollowM = {
    ext: wallMat({ vertexColors: true }), int: PI.adentro(std(0xc4bcae, .95)),
    trim: std(0x2c2e30, .5, .4), frame: std(0x1e2022, .35, .8), floor: PI.pisoAdentro(new THREE.MeshStandardMaterial({ map: tileFloor, color: 0xa8a297, roughness: .5 })),
    wood: PI.pisoAdentro(new THREE.MeshStandardMaterial({ map: woodFloor, color: 0xc0b8ac, roughness: .8 }), 'tabla'), ceil: PI.adentro(std(0xc8c2b6, .95), .4), hidden: new THREE.MeshBasicMaterial({ visible: false }),
    stair: std(0x8e8a84, .85), rail: std(0x3a3c3e, .4, .6), rubble: std(0x6e6a64, .95), shed: std(0x5a5650, .9), door: std(0x3a3632, .6, .3),
    fabric: std(0xffffff, .95), woodF: std(0x8a6040, .7), woodD: std(0x4a3222, .6), white: std(0xf0eee8, .5), black: std(0x151618, .3, .3),
    metal: std(0x8a8e92, .4, .6), plant: std(0x3a6a30, .8), pot: std(0x6a4a3a, .8), paper: std(0xf2f0ea, .9), box: std(0x9a7a50, .9),
  };
  return hollowM;
}
// estructura fija de todos los edificios huecos
function buildHollow() {
  const M = hollowMats(); const roofEdge = [];
  for (const B of BLD) {
    const { x, z, ry, W, D, h } = B; const r = lrng(B.id * 7919 + 13); const { sx0, bz0, lxL } = stairOf(B); const col = PI.colorPB(B, BCOL[B.type] || 0xb8b4ac);
    const wins = (len, door) => { const out = door ? [{ c: 0, w: 2.4, y0: 0, y1: 3 }] : []; for (let c = -len / 2 + 2.6; c < len / 2 - 2.2; c += 4.4) if (!door || Math.abs(c) > 3.2) out.push({ c, w: 3, y0: .8, y1: 3.6, glass: true, broken: r() < .35, noFrame: true }); return out; };
    wall(frameM4(x, z, ry, 0, D / 2 - WT / 2, 0), W, F1, WT, wins(W, true), M.ext, M.int, col, M.trim, M.frame, 4, 4);
    wall(frameM4(x, z, ry, 0, -D / 2 + WT / 2, Math.PI), W, F1, WT, [], M.ext, M.int, col, M.trim, M.frame, 4, 4);
    wall(frameM4(x, z, ry, -W / 2 + WT / 2, 0, -Math.PI / 2), D, F1, WT, wins(D, false), M.ext, M.int, col, M.trim, M.frame, 4, 4);
    wall(frameM4(x, z, ry, W / 2 - WT / 2, 0, Math.PI / 2), D, F1, WT, wins(D, false), M.ext, M.int, col, M.trim, M.frame, 4, 4);
    const F0 = frameM4(x, z, ry, 0, 0, 0);
    pl(M.floor, quad(F0, W, D, 0, .025, 0, 0, -Math.PI / 2, 2.4, 2.4));
    for (const [a, b, c, d] of holeRects(B)) { pl(M.ceil, quad(F0, b - a, d - c, (a + b) / 2, F1 - .02, (c + d) / 2, 0, Math.PI / 2)); boxL(B, a, b, c, d, F1, F1 - .3); }
    // muros (toda la altura) con el hueco de la puerta
    boxL(B, -W / 2, -1.2, D / 2 - WT, D / 2, h); boxL(B, 1.2, W / 2, D / 2 - WT, D / 2, h); boxL(B, -1.2, 1.2, D / 2 - WT, D / 2, h, 3);
    boxL(B, -W / 2, W / 2, -D / 2, -D / 2 + WT, h); boxL(B, -W / 2, -W / 2 + WT, -D / 2, D / 2, h); boxL(B, W / 2 - WT, W / 2, -D / 2, D / 2, h);
    // escalera: muro lateral abajo y barandal arriba (no te caes por el hueco)
    boxL(B, sx0 + 1, sx0 + SL, bz0 + SW, bz0 + SW + .15, F1);
    boxL(B, sx0, sx0 + SL - .6, bz0 + SW, bz0 + SW + .15, F1 + 1.1, F1); boxL(B, sx0 - .15, sx0, bz0, bz0 + SW + .15, F1 + 1.1, F1);
    // azotea: losa caminable, pretil y caseta de la escalera
    const top = h + .8, hw = W / 2 + .3, hd = D / 2 + .3;
    boxL(B, -hw, hw, -hd, hd, top, h);
    for (const [a, b, c, d] of [[-hw, hw, hd - .3, hd], [-hw, hw, -hd, -hd + .3], [-hw, -hw + .3, -hd, hd], [hw - .3, hw, -hd, hd]]) { boxL(B, a, b, c, d, top + 1.05, top); roofEdge.push([B, a, b, c, d, top]); }
    const shx0 = lxL - 1.3, shx1 = lxL + 1.3, shz0 = -D / 2 + .3, shz1 = -D / 2 + 2.9;
    boxL(B, shx0, shx1, shz0, shz1, top + 2.5, top);
    push(M.shed, new THREE.BoxGeometry(shx1 - shx0, 2.5, shz1 - shz0).translate((shx0 + shx1) / 2, top + 1.25, (shz0 + shz1) / 2).applyMatrix4(F0));
    push(M.door, new THREE.BoxGeometry(.06, 2.1, 1.1).translate(shx1 + .03, top + 1.05, (shz0 + shz1) / 2).applyMatrix4(F0));
    const t = B.top; const ti = addBox(t.x0, t.x1, t.z0, t.z1, t.h); colliders[ti].b = top;
    // lo que la escalera, la escotilla y los zombies necesitan saber
    const [ax, az] = toWorld(x, z, ry, sx0 - .5, bz0 + SW / 2), [bx, bz] = toWorld(x, z, ry, sx0 + SL + .7, bz0 + SW / 2);
    const [lx1, lz1] = toWorld(x, z, ry, lxL, bz0 + 1.1), [rx1, rz1] = toWorld(x, z, ry, shx1 + 1.1, (shz0 + shz1) / 2);
    B.ladder = { x: lx1, z: lz1 }; B.roofDoor = { x: rx1, z: rz1, y: top };
    const [x0, x1, z0, z1] = rectW(B, -W / 2 + WT, W / 2 - WT, -D / 2 + WT, D / 2 - WT);
    const [ox, oz] = toWorld(x, z, ry, 0, D / 2 + 1.5), [ix, iz] = toWorld(x, z, ry, 0, D / 2 - 2.3);
    const ground = { kind: 'bld', bld: B, x0, x1, z0, z1, cx: x, cz: z, h: F1, y0: 0, dist: 24, light: 13, door: { out: { x: ox, z: oz }, in: { x: ix, z: iz } } };
    const up = { kind: 'bld', bld: B, x0, x1, z0, z1, cx: x, cz: z, h: F2, y0: F1, dist: 24, light: 13, below: ground, stair: { a: { x: ax, z: az }, b: { x: bx, z: bz } } };
    B.rooms = [ground, up]; interiors.push(ground, up);
    // botín (en el piso, en lugares que los muebles dejan libres): planta baja, primer piso y azotea
    const at = (lx, lz, y, k) => { const [wx, wz] = toWorld(x, z, ry, lx, lz); B.loot.push({ x: wx, y, z: wz, kind: k }); };
    B.loot = [];
    if (r() < .55) at(r.R(-1.2, 1.2), r.R(-D / 2 + 5, D / 2 - 3), .03, r.pick(['can', 'water', 'med', 'ammo']));
    const nl = r() < .5 ? 1 : 2; for (let i = 0; i < nl; i++) at(r.R(sx0 + SL + 2.6, W / 2 - 1.2), bz0 + SW + r.R(.5, 1.1), F1 + .03, r.pick(['can', 'can', 'water', 'water', 'med', 'ammo']));
    if (r() < .35) { const lx = r.R(-W / 2 + 2, -W / 2 + 6), lz = r.R(-1, D / 2 - 2), [wx, wz] = toWorld(x, z, ry, lx, lz), t = B.top; if (wx < t.x0 - .6 || wx > t.x1 + .6 || wz < t.z0 - .6 || wz > t.z1 + .6) at(lx, lz, top + .03, r.pick(['ammo', 'water', 'can', 'med'])); }
  }
  // pretiles (una sola malla)
  const M2 = hollowMats();
  for (const [B, a, b, c, d, top] of roofEdge) push(M2.shed, new THREE.BoxGeometry(b - a, 1.05, d - c).translate((a + b) / 2, top + .525, (c + d) / 2).applyMatrix4(frameM4(B.x, B.z, B.ry, 0, 0, 0)));
  flush(); flushPL(m => m !== glassMat && m !== M2.floor && m !== M2.ceil);
}
// altura de la escalera bajo (x, z) si estás sobre ella; -1e9 si no
export function rampAt(x, z, y) {
  for (const B of BLD) {
    if (Math.abs(x - B.x) > 16 || Math.abs(z - B.z) > 16) continue;
    const [lx, lz] = toLocal(B, x, z); const { sx0, bz0 } = stairOf(B);
    if (lx < sx0 || lx > sx0 + SL || lz < bz0 || lz > bz0 + SW) continue;
    const hr = Math.min(1, (lx - sx0) / (SL - .6)) * F1;
    if (hr <= y + .55 && hr >= y - 1.2) return hr;
  }
  return -1e9;
}
// edificio que contiene el punto (para el botín y la escotilla)
export function buildingAt(x, z) { for (const B of BLD) if (Math.abs(x - B.x) < B.w / 2 && Math.abs(z - B.z) < B.d / 2) return B; return null; }
// escotilla de la azotea (usar): sube o baja
export function buildingUsable(p) {
  const B = buildingAt(p.x, p.z); if (!B || !B.ladder) return null;
  if (Math.abs(p.y - F1) < .6 && Math.hypot(p.x - B.ladder.x, p.z - B.ladder.z) < 1.5) return { label: 'Subir a la azotea', work: { kind: 'climb', dur: 2.2, done: () => BH.teleport?.(B.roofDoor.x, B.roofDoor.y, B.roofDoor.z, 'Estás en la azotea. Desde aquí ves lejos y los infectados no te alcanzan.') } };
  if (Math.abs(p.y - B.roofDoor.y) < .6 && Math.hypot(p.x - B.roofDoor.x, p.z - B.roofDoor.z) < 1.6) return { label: 'Bajar por la escotilla', work: { kind: 'climb', dur: 1.6, done: () => BH.teleport?.(B.ladder.x, F1, B.ladder.z, 'Bajaste al primer piso') } };
  return null;
}
const BH = {}; export function setBuildingHooks(h) { Object.assign(BH, h); }
// ---- interiores que se cargan al acercarte
function lazyAdd(L, mat, geo, m4) { if (L.grp && MU.cambia('', geo, m4, L.grp)) return; const g = geo.clone().applyMatrix4(m4); if (!L.has(mat)) L.set(mat, []); L.get(mat).push(g); }
function loadBuilding(B) {
  const M = hollowMats(); const { x, z, ry, W, D } = B; const r = lrng(B.id * 104729 + 7); const { sx0, bz0, lxL } = stairOf(B);
  const L = new Map(), ids = [], grp = new THREE.Group(); L.grp = grp;
  const Fm = (lx, ly, lz, lry = 0, s) => placeM(x, ly, z, ry, lx, 0, lz, lry, 0, 0, s).clone();
  const A = (mat, geo, lx, ly, lz, lry = 0, s) => lazyAdd(L, mat, geo, Fm(lx, ly, lz, lry, s));
  const col = (lx, lz, w, d, y0, hh, lry = 0) => { const sw = Math.abs(Math.round(Math.sin(lry))) === 1; const ew = sw ? d : w, ed = sw ? w : d; ids.push(boxLDyn(B, lx - ew / 2, lx + ew / 2, lz - ed / 2, lz + ed / 2, y0 + hh, y0)); };
  const F0 = frameM4(x, z, ry, 0, 0, 0);
  // escalera (escalones) y descanso
  const n = 24, run = (SL - .6) / n, rise = F1 / n;
  for (let i = 0; i < n; i++) A(M.stair, new THREE.BoxGeometry(run + .01, rise * (i + 1), SW), sx0 + run * (i + .5), rise * (i + 1) / 2, bz0 + SW / 2);
  A(M.stair, new THREE.BoxGeometry(.6, F1, SW), sx0 + SL - .3, F1 / 2, bz0 + SW / 2);
  A(M.int, new THREE.BoxGeometry(SL - 1, F1, .15), sx0 + 1 + (SL - 1) / 2, F1 / 2, bz0 + SW + .075);
  for (let i = 0; i <= 8; i++) A(M.rail, new THREE.BoxGeometry(.05, 1.05, .05), sx0 + i * (SL - .6) / 8, F1 + .52, bz0 + SW + .07);
  A(M.rail, new THREE.BoxGeometry(SL - .6, .06, .07), sx0 + (SL - .6) / 2, F1 + 1.05, bz0 + SW + .07);
  A(M.rail, new THREE.BoxGeometry(.07, .06, SW), sx0 - .07, F1 + 1.05, bz0 + SW / 2);
  // primer piso: piso, techo y muros con ventanas (por fuera ya está la fachada)
  for (const [a, b, c, d] of holeRects(B)) lazyAdd(L, M.wood, quad(F0, b - a, d - c, (a + b) / 2, F1 + .02, (c + d) / 2, 0, -Math.PI / 2, 2, 2), new THREE.Matrix4());
  lazyAdd(L, M.ceil, quad(F0, W, D, 0, F2 - .02, 0, 0, Math.PI / 2), new THREE.Matrix4());
  const up = new THREE.Matrix4().makeTranslation(0, F1, 0);
  const wins = len => { const o = []; for (let c = -len / 2 + 2.2; c < len / 2 - 1.8; c += 3.2) o.push({ c, w: 1.6, y0: .9, y1: 2.5, glass: true, broken: r() < .4, noFrame: true }); return o; };
  const ins = .05;
  wall(up.clone().multiply(frameM4(x, z, ry, 0, D / 2 - WT / 2 - ins, 0)), W - .2, F2 - F1, WT, wins(W), M.hidden, M.int, 0, M.trim, M.frame);
  wall(up.clone().multiply(frameM4(x, z, ry, 0, -D / 2 + WT / 2 + ins, Math.PI)), W - .2, F2 - F1, WT, [], M.hidden, M.int, 0, M.trim, M.frame);
  wall(up.clone().multiply(frameM4(x, z, ry, -W / 2 + WT / 2 + ins, 0, -Math.PI / 2)), D - .2, F2 - F1, WT, wins(D), M.hidden, M.int, 0, M.trim, M.frame);
  wall(up.clone().multiply(frameM4(x, z, ry, W / 2 - WT / 2 - ins, 0, Math.PI / 2)), D - .2, F2 - F1, WT, wins(D), M.hidden, M.int, 0, M.trim, M.frame);
  for (const [m, gs] of PL) { for (const g of gs) { if (!L.has(m)) L.set(m, []); L.get(m).push(g); } } PL.clear();
  // escalera de servicio a la azotea y escotilla
  for (const s of [-.28, .28]) A(M.rail, new THREE.BoxGeometry(.05, F2 - F1, .05), lxL + s, F1 + (F2 - F1) / 2, bz0 + .2);
  for (let y = .3; y < F2 - F1; y += .32) A(M.rail, new THREE.BoxGeometry(.56, .04, .04), lxL, F1 + y, bz0 + .2);
  A(M.black, new THREE.BoxGeometry(1, .02, 1), lxL, F2 - .03, bz0 + .5);
  // escombros: el resto de la escalera se vino abajo
  const rub = mergeGeometries(Array.from({ length: 9 }, () => new THREE.IcosahedronGeometry(r.R(.35, .8), 0).translate(r.R(-1.4, 1.4), r.R(0, .5), r.R(-.6, .6))), false);
  const rbx = Math.min(W / 2 - 2, lxL + 3.2); A(M.rubble, rub, rbx, F1, bz0 + .9, r() * 6); col(rbx, bz0 + .9, 3, 1.6, F1, 1.1);
  // tabique con puerta que divide el piso en dos
  const pz0 = bz0 + SW + 1.3, pz1 = D / 2 - WT, pl1 = (pz1 - pz0 - 1.2) / 2;
  A(M.int, new THREE.BoxGeometry(.12, F2 - F1, pl1), 0, F1 + (F2 - F1) / 2, pz0 + pl1 / 2); col(0, pz0 + pl1 / 2, .14, pl1, F1, F2 - F1);
  A(M.int, new THREE.BoxGeometry(.12, F2 - F1, pl1), 0, F1 + (F2 - F1) / 2, pz1 - pl1 / 2); col(0, pz1 - pl1 / 2, .14, pl1, F1, F2 - F1);
  // muebles del primer piso: departamentos u oficina, en celdas que no estorban el pasillo
  const office = B.type === 'office' || B.type === 'glass';
  const tint = (m, c) => { const k = 'c' + c; return M[k] || (M[k] = std(c, .9)); };
  const cells = [];
  for (let cx = -W / 2 + 2.6; cx < W / 2 - 2; cx += 4.6) for (let cz = pz0 + 1.6; cz < D / 2 - 1.6; cz += 4.4) if (Math.abs(cx) > 1.6) cells.push([cx, cz]);
  const spots = []; const sp = (k, lx, lz, y, rad = 1.7) => { const [wx, wz] = toWorld(x, z, ry, lx, lz); const o = SR.addSpot(k, wx, y, wz, rad); if (o) spots.push(o); };
  for (const [cx, cz] of cells) {
    const v = r(), y = F1, side = cx < 0 ? 1 : -1;
    if (office) {
      if (v < .7) { sp('desk', cx, cz + .7, y); if (r() < .5) sp('computer', cx, cz - .7, y); A(M.woodF, G.table, cx, y, cz); col(cx, cz, 1.6, .9, y, .8); A(M.black, G.tv, cx, y + .52, cz - .2, Math.PI / 2, [.5, .5, .5]); if (r() < .7) A(M.black, G.chair, cx + r.R(-.4, .4), y, cz + .7, Math.PI + r.R(-.5, .5)); else A(M.black, G.chair, cx + r.R(-.6, .6), y, cz + 1.1, r() * 6); }
      else if (v < .85) { sp('shelf', cx, cz, y); A(M.metal, G.shelf, cx, y, cz, 0); col(cx, cz, .35, 1.2, y, 1.9); }
      else { sp('boxes', cx, cz, y); A(M.box, new THREE.BoxGeometry(.6, .45, .5), cx, y + .22, cz, r()); A(M.box, new THREE.BoxGeometry(.5, .4, .45), cx + .3, y + .65, cz + .1, r()); col(cx, cz, .8, .7, y, .9); }
    } else {
      if (v < .3) { const c = r.pick([0x6a5a4a, 0x3a4a5a, 0x7a3a32, 0x4a5a3a]); A(tint(M, c), G.sofa, cx, y, cz, side > 0 ? 0 : Math.PI); col(cx, cz, .9, 2.1, y, .9); A(M.woodD, G.coffee, cx + side * 1.4, y, cz); }
      else if (v < .55) { sp('night', cx + 1.2, cz - .8, y, 1.4); A(M.woodD, G.bedframe, cx, y, cz, 0); A(M.white, G.mattress, cx, y, cz, 0); A(tint(M, r.pick([0x3a5a8a, 0x8a3a3a, 0xd8c8a8, 0x4a6a4a])), G.blanket, cx, y, cz, 0); col(cx, cz, 1.7, 2.15, y, .6); A(M.woodF, G.night, cx + 1.2, y, cz - .8); }
      else if (v < .75) { if (r() < .4) sp('kitchen', cx, cz, y); A(M.woodF, G.table, cx, y, cz); col(cx, cz, 1.6, .9, y, .8); for (const s of [-1, 1]) A(M.woodF, G.chair, cx + s * .5, y, cz + s * .75, s > 0 ? Math.PI : 0); }
      else if (v < .88) { sp('wardrobe', cx, cz, y); A(M.woodD, G.wardrobe, cx, y, cz, side > 0 ? 0 : Math.PI); col(cx, cz, .6, 1.4, y, 2); }
      else { sp('fridge', cx, cz, y); A(M.white, G.fridge, cx, y, cz, r() < .3 ? .4 : 0); col(cx, cz, .75, .7, y, 1.85); }
    }
  }
  for (let i = 0; i < 18; i++) A(M.paper, new THREE.PlaneGeometry(.21, .3).rotateX(-Math.PI / 2), r.R(-W / 2 + 1, W / 2 - 1), F1 + .035 + i * .0004, r.R(pz0, D / 2 - 1), r() * 6);
  // planta baja: vestíbulo (mostrador, sillones, plantas, cajas) dejando libre el pasillo central
  sp('counter', W / 2 - 3.2, D / 2 - 5.3, 0, 1.5); A(M.woodF, G.shopCounter, W / 2 - 3.2, 0, D / 2 - 4.6, Math.PI); col(W / 2 - 3.2, D / 2 - 4.6, 3, .8, 0, 1.1);
  A(tint(M, 0x3a3e44), G.sofa, -W / 2 + 1, 0, D / 2 - 3.4, 0); col(-W / 2 + 1, D / 2 - 3.4, .9, 2.1, 0, .9);
  for (const [px, pz] of [[-W / 2 + .8, D / 2 - .9], [W / 2 - .8, D / 2 - .9]]) { A(M.pot, new THREE.CylinderGeometry(.25, .2, .45, 8).translate(0, .22, 0), px, 0, pz); A(M.plant, new THREE.IcosahedronGeometry(.45, 0).translate(0, .85, 0), px, 0, pz); }
  for (let i = 0; i < 4; i++) { const px = r.R(2, W / 2 - 1.5) * (r() < .5 ? -1 : 1), pz = r.R(-D / 2 + 3.5, D / 2 - 6); if (r() < .5) { A(M.box, new THREE.BoxGeometry(.6, .45, .5), px, .22, pz, r() * 6); col(px, pz, .7, .7, 0, .45); } else A(M.black, G.chair, px, 0, pz, r() * 6); }
  if (B.type === 'apt') for (let i = 0; i < 6; i++) A(M.metal, new THREE.BoxGeometry(.3, .25, .08), -W / 2 + WT + .05, 1.3 + Math.floor(i / 3) * .3, D / 2 - 6 + (i % 3) * .32, Math.PI / 2);
  for (let i = 0; i < 14; i++) A(M.paper, new THREE.PlaneGeometry(.21, .3).rotateX(-Math.PI / 2), r.R(-W / 2 + 1, W / 2 - 1), .04 + i * .0004, r.R(-D / 2 + 3, D / 2 - 1), r() * 6);
  for (const [m, gs] of L) { const mesh = new THREE.Mesh(mergeGeometries(gs, false), m); mesh.receiveShadow = true; mesh.castShadow = false; if (m.transparent) mesh.renderOrder = 2; grp.add(mesh); gs.forEach(g => g.dispose()); }
  scene.add(grp); B.loaded = { grp, ids, spots };
  // infectados que se quedaron encerrados en la planta baja
  if (!B.spawned) { B.spawned = true; if (r() < .45) { const k = r() < .6 ? 1 : 2; for (let i = 0; i < k; i++) { const [wx, wz] = toWorld(x, z, ry, r.R(-W / 2 + 2, W / 2 - 2), r.R(-D / 2 + 4, D / 2 - 3)); BH.spawn?.(wx, wz); } } }
}
function unloadBuilding(B) {
  const L = B.loaded; if (!L) return; scene.remove(L.grp); L.grp.traverse(o => { if (o.geometry) o.geometry.dispose(); }); for (const i of L.ids) removeBox(i); for (const o of L.spots || []) SR.removeSpot(o); B.loaded = null;
}
// carga los 3 edificios más cercanos (a menos de 45 m) y descarga los demás
export function updateBuildings(p) {
  const near = [];
  for (const B of BLD) { const dx = Math.max(0, Math.abs(p.x - B.x) - B.w / 2), dz = Math.max(0, Math.abs(p.z - B.z) - B.d / 2), d = Math.hypot(dx, dz); if (d < 45 || B.loaded) near.push([d, B]); }
  near.sort((a, b) => a[0] - b[0]);
  near.forEach(([d, B], i) => { const want = i < 3 && d < 45; if (want && !B.loaded) loadBuilding(B); else if (!want && B.loaded && (d > 60 || i >= 4)) unloadBuilding(B); });
}

// ---------------------------------------------------------------- calles
// altura de la banqueta en un punto (para pisarla en vez de atravesarla)
export function curbAt(x, z) {
  const E = HALF + ROAD / 2 + WALK; if (Math.abs(x) > E || Math.abs(z) > E) return -1e9;
  const dx = Math.abs(((x + HALF) % GRID + GRID + GRID / 2) % GRID - GRID / 2), dz = Math.abs(((z + HALF) % GRID + GRID + GRID / 2) % GRID - GRID / 2);
  const bx = dx > ROAD / 2 && dx < ROAD / 2 + WALK, bz = dz > ROAD / 2 && dz < ROAD / 2 + WALK;
  return (bx && dz > ROAD / 2) || (bz && dx > ROAD / 2) ? .18 : -1e9;
}
function buildRoads() {
  // el suelo (pasto y cerros) lo pone terrain.js
  const roads = [], walks = [], lines = [];
  for (let i = -HALF; i <= HALF; i += GRID) {
    roads.push(new THREE.PlaneGeometry(2 * HALF + ROAD, ROAD).rotateX(-Math.PI / 2).translate(0, .01, i));
    roads.push(new THREE.PlaneGeometry(ROAD, 2 * HALF + ROAD).rotateX(-Math.PI / 2).translate(i, .012, 0));
    // banquetas por cuadra: se cortan donde cruza la otra calle (las esquinas sí llevan banqueta)
    for (const o of [-1, 1]) for (let j = -HALF - GRID; j <= HALF; j += GRID) {
      const a0 = Math.max(j + ROAD / 2, -HALF - ROAD / 2 - WALK), a1 = Math.min(j + GRID - ROAD / 2, HALF + ROAD / 2 + WALK); if (a1 - a0 < .5) continue; const L = a1 - a0, m = (a0 + a1) / 2;
      walks.push(new THREE.BoxGeometry(L, .18, WALK).translate(m, .09, i + o * (ROAD / 2 + WALK / 2))); walks.push(new THREE.BoxGeometry(WALK, .18, L).translate(i + o * (ROAD / 2 + WALK / 2), .09, m));
    }
    for (let t = -HALF; t < HALF; t += 10) { if (Math.abs(((t + HALF) % GRID)) < ROAD) continue; lines.push(new THREE.PlaneGeometry(4.5, .2).rotateX(-Math.PI / 2).translate(t, .03, i), new THREE.PlaneGeometry(.2, 4.5).rotateX(-Math.PI / 2).translate(i, .03, t)); }
  }
  roads.forEach(g => { const p = g.attributes.position, uv = g.attributes.uv; for (let k = 0; k < p.count; k++) uv.setXY(k, p.getX(k) / 12, p.getZ(k) / 12); });
  walks.forEach(g => { const p = g.attributes.position, uv = g.attributes.uv; for (let k = 0; k < p.count; k++) uv.setXY(k, (p.getX(k) + p.getY(k)) / 3, (p.getZ(k) + p.getY(k)) / 3); });
  const r = new THREE.Mesh(mergeGeometries(roads), PI.calle(new THREE.MeshStandardMaterial({ map: ROADT.map, roughness: 1 }))); r.receiveShadow = true; scene.add(r);
  const w = new THREE.Mesh(mergeGeometries(walks), PI.banqueta(new THREE.MeshStandardMaterial({ ...WALKT, roughness: 1 }))); w.receiveShadow = true; scene.add(w);
  const l = new THREE.Mesh(mergeGeometries(lines), PI.raya(new THREE.MeshStandardMaterial({ color: 0xd9d3bc, roughness: .9 }))); scene.add(l);
}

// ---------------------------------------------------------------- árboles, autos, postes, basura
const trees = [], cars = [], lamps = [], bags = [], blood = [];
function buildTrees() {
  const trunk = new THREE.CylinderGeometry(.18, .3, 4, 7).translate(0, 2, 0);
  const crowns = []; for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2, r = i ? 1.4 : 0; const g = new THREE.IcosahedronGeometry(R(1.5, 2.1), 1); g.translate(Math.cos(a) * r, R(4.6, 6) + (i ? 0 : .8), Math.sin(a) * r); crowns.push(g); }
  const crown = mergeGeometries(crowns.map(g => g.toNonIndexed ? g : g)); crown.computeVertexNormals();
  const leafT = canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#4a6a32'; g.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { g.fillStyle = pick(['#2c4a20', '#4a6e32', '#5d7f3a', '#263f1c', '#6b8a40']); g.beginPath(); g.ellipse(rnd() * w, rnd() * h, R(2, 5), R(1, 3), R(0, 3), 0, 7); g.fill(); } });
  const T = new THREE.InstancedMesh(trunk, std(0x5a4632, .95), trees.length), C = new THREE.InstancedMesh(crown, PI.hoja(new THREE.MeshStandardMaterial({ map: leafT, roughness: .95 })), trees.length);
  const m = new THREE.Matrix4(), c = new THREE.Color();
  const zero = new THREE.Matrix4().makeScale(0, 0, 0), trunkM = T.material, crownM = C.material;
  trees.forEach(([x, z, s], i) => {
    m.compose(new THREE.Vector3(x, 0, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, R(0, 6), 0)), new THREE.Vector3(s, s, s)); T.setMatrixAt(i, m); C.setMatrixAt(i, m); C.setColorAt(i, c.setHSL(R(.2, .28), R(.35, .5), R(.45, .6)));
    const box = addBox(x - .3, x + .3, z - .3, z + .3, 4);
    const t = regTree({ x, z, y: 0, s, fall: { geos: [trunk, crown], mats: [trunkM, crownM], matrix: m.clone(), color: c.clone() } });
    t.hide = () => { T.setMatrixAt(i, zero); C.setMatrixAt(i, zero); T.instanceMatrix.needsUpdate = C.instanceMatrix.needsUpdate = true; removeBox(box); unregTree(t); TREES.chopped.add(t.key); };
  });
  T.castShadow = C.castShadow = true; T.receiveShadow = C.receiveShadow = true; scene.add(T, C);
}
// carros: {x, z, ry, t: tipo, col, burnt, flip (0, 1 de techo, 2 de lado), door (0, 1 derecha, -1 izquierda), doorAng, pitch, roll, y, broken}
function addCar(o) {
  const c = { ry: 0, t: 'sedan', burnt: false, flip: 0, door: 0, doorAng: R(.7, 1.25), pitch: 0, roll: 0, y: 0, broken: false, ...o };
  if (c.col === undefined) c.col = V.vcolor(c.t, rnd);
  if (c.burnt) { c.door = 0; c.sink = .18; } // los quemados quedan sobre los rines
  cars.push(c); return c;
}
const carAt = (x, z, rad) => cars.some(c => Math.abs(c.x - x) < rad && Math.abs(c.z - z) < rad);
function pickW(list) { let t = 0; for (const [, w] of list) t += w; let k = rnd() * t; for (const [v, w] of list) { if ((k -= w) <= 0) return v; } return list[0][0]; }
const JAM_T = [['sedan', 26], ['hatch', 15], ['suv', 14], ['pickup', 14], ['van', 9], ['taxi', 6], ['truck', 4], ['bus', 2], ['police', 3], ['amb', 2]];
const PARK_T = [['sedan', 30], ['hatch', 22], ['suv', 14], ['pickup', 13], ['van', 8], ['taxi', 7], ['truck', 3], ['police', 2], ['amb', 1]];
// cerca (menos de 70 m): carro detallado con sombra; lejos: versión sencilla sin sombra; muy lejos (más de 320 m) no se dibuja
const CARLOD = { groups: [], x: 1e9, z: 1e9 };
function buildCars() {
  // cada carro se puede revisar por la cajuela (patrullas, ambulancias y militares traen otras cosas)
  for (const c of cars) { const k = c.burnt ? 'wreck' : c.t === 'police' ? 'police' : c.t === 'amb' ? 'amb' : c.t === 'army' ? 'army' : 'trunk'; const [wx, wz] = toWorld(c.x, c.z, c.ry, -(V.vsize(c.t).L / 2 + .45), 0); SR.addSpot(k, wx, c.y || 0, wz, 1.4); }
  const by = new Map(); for (const c of cars) { if (MU.carro(c)) { if (c.burnt) groundDecal(c.x, c.z, V.vsize(c.t).L + 1, V.vsize(c.t).L + 1, 12, c.ry, .04); continue; } if (!by.has(c.t)) by.set(c.t, []); by.get(c.t).push(c); }
  const m = new THREE.Matrix4(), dm = new THREE.Matrix4(), col = new THREE.Color();
  for (const [t, list] of by) {
    const g = V.vehicleGeos(t), lo = V.vehicleGeos(t, true), n = list.length;
    const mk = (geo, mat, shadow) => { const im = new THREE.InstancedMesh(geo, mat, n); im.count = 0; im.castShadow = shadow; im.receiveShadow = true; im.frustumCulled = false; scene.add(im); return im; };
    const G = { list, mats: [], pc: [], gc: [], mc: [], P: mk(g.paint, V.VMAT.paint, true), M: mk(g.misc, V.VMAT.misc, true), Pf: mk(lo.paint, V.VMAT.paint, false), Mf: mk(lo.misc, V.VMAT.misc, false) };
    const Gl = new THREE.InstancedMesh(g.glass, V.VMAT.glass, n); Gl.receiveShadow = true;
    const doors = list.filter(c => c.door && g.door); const Dr = doors.length ? new THREE.InstancedMesh(g.door.geo, V.VMAT.paint, doors.length) : null; let di = 0;
    list.forEach((c, i) => {
      V.vehicleMatrix(m, t, c.x, c.z, c.ry, c); G.mats.push(m.clone());
      G.pc.push(c.burnt ? 0x1d1a17 : c.col); G.mc.push(c.burnt ? 0x3a3530 : 0xffffff);
      Gl.setMatrixAt(i, m); Gl.setColorAt(i, col.set(c.burnt ? 0x050505 : c.broken ? 0x6a6a6a : 0xffffff));
      if (Dr && c.door) { Dr.setMatrixAt(di, V.doorMatrix(dm, m, t, c.door, c.doorAng)); Dr.setColorAt(di++, col.set(c.col)); }
      const b = V.vehicleBox(t, c.x, c.z, c.ry, c.flip); const bi = addBox(b.x0, b.x1, b.z0, b.z1, c.y + b.h); if (c.y > .01) colliders[bi].b = c.y - .2;
      if (c.burnt) groundDecal(c.x, c.z, V.vsize(t).L + 1, V.vsize(t).L + 1, 12, c.ry, .04);
    });
    scene.add(Gl); if (Dr) { Dr.receiveShadow = true; scene.add(Dr); }
    CARLOD.groups.push(G);
  }
  AGE.car = V.VMAT.paint;
  updateCarLOD(SAFE.x, SAFE.z, true);
}
const _cc = new THREE.Color();
export function updateCarLOD(px, pz, force) {
  if (!force && Math.abs(px - CARLOD.x) < 6 && Math.abs(pz - CARLOD.z) < 6) return; CARLOD.x = px; CARLOD.z = pz;
  for (const G of CARLOD.groups) {
    let n = 0, f = 0;
    G.list.forEach((c, i) => { const d = Math.max(Math.abs(c.x - px), Math.abs(c.z - pz)); if (d > 250) return;
      if (d < 55) { G.P.setMatrixAt(n, G.mats[i]); G.M.setMatrixAt(n, G.mats[i]); G.P.setColorAt(n, _cc.set(G.pc[i])); G.M.setColorAt(n++, _cc.set(G.mc[i])); }
      else { G.Pf.setMatrixAt(f, G.mats[i]); G.Mf.setMatrixAt(f, G.mats[i]); G.Pf.setColorAt(f, _cc.set(G.pc[i])); G.Mf.setColorAt(f++, _cc.set(G.mc[i])); } });
    G.P.count = G.M.count = n; G.Pf.count = G.Mf.count = f;
    for (const im of [G.P, G.M, G.Pf, G.Mf]) { im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; }
  }
}
// poste inclinado: gira sobre la base para que la punta se vaya hacia (dx, dz)
const _la = new THREE.Vector3(), _lq = new THREE.Quaternion(), _lq2 = new THREE.Quaternion();
function lampQuat(L) { _lq2.setFromAxisAngle(_la.set(0, 1, 0), L[2]); if (!L[3]) return _lq.copy(_lq2); const [dx, dz] = L[4]; _lq.setFromAxisAngle(_la.set(dz, 0, -dx).normalize(), L[3]); return _lq.multiply(_lq2); }
export function lampTop(L, y) { if (!L[3]) return [L[0], y, L[1]]; const s = Math.sin(L[3]) * y; return [L[0] + L[4][0] * s, Math.cos(L[3]) * y, L[1] + L[4][1] * s]; }
function buildLamps() {
  const pole = mergeGeometries([new THREE.CylinderGeometry(.09, .13, 8, 8).translate(0, 4, 0), new THREE.CylinderGeometry(.05, .05, 2.4, 6).rotateZ(Math.PI / 2).translate(-1.1, 7.9, 0), new THREE.BoxGeometry(.8, .16, .36).translate(-2.3, 7.85, 0)]);
  const im = new THREE.InstancedMesh(pole, std(0x2f3133, .45, .8), lamps.length); const m = new THREE.Matrix4(), one = new THREE.Vector3(1, 1, 1), pos = new THREE.Vector3();
  lamps.forEach((L, i) => { const [x, z] = L; m.compose(pos.set(x, 0, z), lampQuat(L), one); im.setMatrixAt(i, m); if ((L[3] || 0) < 1) addBox(x - .15, x + .15, z - .15, z + .15, 8 * Math.cos(L[3] || 0)); });
  im.castShadow = true; scene.add(im);
}
function buildClutter() {
  const bagG = new THREE.SphereGeometry(.4, 8, 6).scale(1, .75, .9).translate(0, .28, 0);
  const im = new THREE.InstancedMesh(bagG, std(0x16181a, .35, .1), bags.length); const m = new THREE.Matrix4();
  bags.forEach(([x, z], i) => { m.compose(new THREE.Vector3(x, .09, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, R(0, 6), 0)), new THREE.Vector3(R(.8, 1.2), R(.8, 1.2), R(.8, 1.2))); im.setMatrixAt(i, m); });
  im.castShadow = true; scene.add(im);
  blood.forEach(([x, z]) => { const k = rnd(); if (k < .3) groundDecal(x, z, 1.4, R(4, 7), 13); else groundDecal(x, z, R(1.6, 3), R(1.6, 3), k < .7 ? 14 : 0); });
}

// ---------------------------------------------------------------- cosas abandonadas
const props = [];
function buildProps() {
  const P = new Parts();
  const stripeT = canvasTex(128, 32, (g, w, h) => { for (let i = -2; i < 10; i++) { g.fillStyle = i % 2 ? '#f0f0ea' : '#c8201a'; g.beginPath(); g.moveTo(i * 16, 0); g.lineTo(i * 16 + 16, 0); g.lineTo(i * 16, h); g.lineTo(i * 16 - 16, h); g.fill(); } });
  const card = new THREE.MeshStandardMaterial({ map: canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#a8845a'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(80,60,30,.5)'; g.fillRect(0, h / 2 - 6, w, 12); noise(g, w, h, 1500, ['rgba(60,40,20,.5)'], .4, 3); }), roughness: .95 });
  const geo = {
    suitcase: new THREE.BoxGeometry(.55, .25, .75).translate(0, .125, 0), bin: mk([[.6, .95, .6, 0, .475, 0], [.66, .06, .66, 0, .97, 0]]),
    cone: mergeGeometries([new THREE.ConeGeometry(.17, .6, 12).translate(0, .33, 0).toNonIndexed(), new THREE.BoxGeometry(.4, .04, .4).translate(0, .02, 0).toNonIndexed()]),
    sawLegs: mk([[.05, .9, .05, -.7, .45, -.12], [.05, .9, .05, -.7, .45, .12], [.05, .9, .05, .7, .45, -.12], [.05, .9, .05, .7, .45, .12]]),
    sawTop: new THREE.BoxGeometry(1.7, .25, .05).translate(0, .78, 0),
    cart: mk([[.9, .04, .55, 0, .45, 0], [.9, .45, .03, 0, .67, -.27], [.9, .45, .03, 0, .67, .27], [.03, .45, .55, -.45, .67, 0], [.03, .45, .55, .45, .67, 0], [.04, .45, .04, -.4, .22, -.24], [.04, .45, .04, -.4, .22, .24], [.04, .45, .04, .4, .22, -.24], [.04, .45, .04, .4, .22, .24], [.03, .03, .6, .58, .95, 0]]),
    mattress: new THREE.BoxGeometry(1.9, .22, 1.35).translate(0, .11, 0), tire: new THREE.TorusGeometry(.32, .12, 8, 16).rotateX(Math.PI / 2).translate(0, .12, 0),
    box: new THREE.BoxGeometry(.55, .45, .45).translate(0, .225, 0),
    bike: mergeGeometries([new THREE.TorusGeometry(.33, .025, 6, 18).translate(-.52, 0, 0), new THREE.TorusGeometry(.33, .025, 6, 18).translate(.52, 0, 0), new THREE.BoxGeometry(1.0, .04, .04).translate(0, .15, 0), new THREE.BoxGeometry(.04, .5, .04).rotateZ(.4).translate(-.15, .3, 0), new THREE.BoxGeometry(.5, .04, .04).rotateZ(-.3).translate(.25, .3, 0)].map(g => g.toNonIndexed())).rotateX(Math.PI / 2).translate(0, .05, 0),
    bodybag: new THREE.CapsuleGeometry(.24, 1.3, 4, 10).rotateZ(Math.PI / 2).scale(1, .7, 1).translate(0, .17, 0),
    clothes: new THREE.DodecahedronGeometry(.35, 0).scale(1, .2, .8).translate(0, .05, 0), barrel: new THREE.CylinderGeometry(.3, .3, .9, 14).translate(0, .45, 0),
    rubble: new THREE.DodecahedronGeometry(.5, 0), paper: new THREE.PlaneGeometry(.22, .3).rotateX(-Math.PI / 2).translate(0, .035, 0),
    glass: new THREE.PlaneGeometry(.09, .07).rotateX(-Math.PI / 2).translate(0, .03, 0), can: new THREE.CylinderGeometry(.033, .033, .12, 8).rotateZ(Math.PI / 2).translate(0, .035, 0),
    leaf: new THREE.PlaneGeometry(.1, .07).rotateX(-Math.PI / 2).translate(0, .028, 0),
  };
  const M = { suitcase: std(0xffffff, .6), bin: std(0xffffff, .7, .3), cone: std(0xe8641a, .6), saw: std(0xe8e4dc, .7), sawTop: new THREE.MeshStandardMaterial({ map: stripeT, roughness: .6 }), cart: std(0x9aa0a6, .35, .9),
    mattress: std(0xd8d0c0, .95), tire: std(0x161616, .9), glass: new THREE.MeshStandardMaterial({ color: 0xc8dce6, roughness: .05, metalness: .6, envMapIntensity: 2 }), can: std(0xffffff, .35, .8), leaf: std(0xffffff, .9), bike: std(0x2a5a9a, .4, .6), bodybag: std(0x0c0d0e, .3, .2), clothes: std(0xffffff, .95), barrel: std(0x6a3a22, .7, .5), rubble: std(0x8a8680, .95), paper: std(0xeeeae0, .95) };
  const SPK = { suitcase: 'suitcase', bodybag: 'body', pile: 'pile', box: 'boxes', dumpster: 'dumpster' };
  for (const [type, x, z, ry, v] of props) {
    if (SPK[type] || (type === 'bin' && !v) || (type === 'barrel' && !v)) SR.addSpot(SPK[type] || type, x, 0, z, type === 'pile' || type === 'dumpster' ? 2 : 1.3);
    const at = (lx = 0, ly = 0, lz = 0, lry = 0, lrx = 0, lrz = 0, sc) => placeM(x, ly, z, ry, lx, 0, lz, lry, lrx, lrz, sc);
    switch (type) {
      case 'suitcase': P.add('suit', geo.suitcase, M.suitcase, at(), pick([0x2a2a2a, 0x6a1a1a, 0x1a3a6a, 0x5a4a3a])); break;
      case 'bin': if (v) { P.add('bin', geo.bin, M.bin, placeM(x, .32, z, ry, 0, 0, 0, 0, 0, Math.PI / 2), pick([0x2a4a2a, 0x3a3a3a])); P.add('nc:paper', geo.paper, M.paper, at(R(.8, 1.5), 0, R(-.4, .4), R(0, 6))); }
        else { P.add('bin', geo.bin, M.bin, at(), pick([0x2a4a2a, 0x3a3a3a])); addBox(x - .32, x + .32, z - .32, z + .32, 1); } break;
      case 'cone': P.add('cone', geo.cone, M.cone, v ? placeM(x, .17, z, ry, 0, 0, 0, 0, 0, Math.PI / 2) : at()); break;
      case 'saw': P.add('saw', geo.sawLegs, M.saw, at()); P.add('sawTop', geo.sawTop, M.sawTop, at()); boxWorld(x, z, Math.round(ry / (Math.PI / 2)) * Math.PI / 2, 0, 0, 1.7, .3, 1); break;
      case 'cart': P.add('cart', geo.cart, M.cart, v ? placeM(x, .3, z, ry, 0, 0, 0, 0, 0, Math.PI / 2) : at()); if (!v) addBox(x - .5, x + .5, z - .5, z + .5, 1); break;
      case 'mattress': P.add('matt', geo.mattress, M.mattress, at()); if (rnd() < .6) groundDecal(x, z, 1.2, 1.2, pick([0, 14]), R(0, 6), .24); break;
      case 'tire': P.add('tire', geo.tire, M.tire, at()); break;
      case 'box': P.add('box', geo.box, card, at(0, 0, 0, 0, 0, 0, [R(.8, 1.4), R(.8, 1.4), R(.8, 1.4)])); break;
      case 'bike': P.add('bike', geo.bike, M.bike, at(), pick([0x2a5a9a, 0x9a2a2a, 0x2a2a2a, 0xd8c020])); break;
      case 'bodybag': P.add('bag', geo.bodybag, M.bodybag, at()); if (rnd() < .5) groundDecal(x + R(-.5, .5), z + R(-.5, .5), 1.4, 1.4, 14); break;
      case 'clothes': P.add('clothes', geo.clothes, M.clothes, at(0, 0, 0, 0, 0, 0, [R(.8, 1.6), 1, R(.8, 1.4)]), pick([0x3a4a6a, 0x8a2a2a, 0xd8d0c0, 0x2a2a2a, 0x6a5a3a])); break;
      case 'barrel': P.add('barrel', geo.barrel, M.barrel, at()); addBox(x - .3, x + .3, z - .3, z + .3, .9); if (v) addFire(x, z, .85, .55); break;
      case 'rubble': MU.escombro(x, z, ry); for (let i = 0; i < 7; i++) P.add('rubble', geo.rubble, M.rubble, placeM(x, R(.1, .4), z, ry, R(-1.4, 1.4), 0, R(-1.4, 1.4), R(0, 6), R(0, 3), 0, [R(.4, 1.3), R(.3, .9), R(.4, 1.2)])); addBox(x - 1, x + 1, z - 1, z + 1, .7); break;
      case 'paper': for (let i = 0; i < 6; i++) P.add('nc:paper', geo.paper, M.paper, at(R(-1.5, 1.5), 0, R(-1.5, 1.5), R(0, 6))); break;
      case 'glass': for (let i = 0; i < 22; i++) { const a = R(0, 6.28), d = Math.pow(rnd(), .6) * 2.2; P.add('nc:glass', geo.glass, M.glass, at(Math.cos(a) * d, 0, Math.sin(a) * d, R(0, 6), 0, 0, [R(.5, 1.6), 1, R(.5, 1.6)])); } break;
      case 'can': for (let i = 0; i < 1 + (rnd() * 4 | 0); i++) P.add('nc:can', geo.can, M.can, at(R(-1.2, 1.2), 0, R(-1.2, 1.2), R(0, 6)), pick([0xc02020, 0xd0d0d0, 0x2050b0, 0x30a040, 0xd8a020])); break;
      case 'leaves': for (let i = 0; i < 26; i++) P.add('nc:leaf', geo.leaf, M.leaf, at(R(-2, 2), 0, R(-2, 2), R(0, 6)), pick([0x7a5a2a, 0x8a6a30, 0x5a4a22, 0x9a7a3a])); break;
      case 'dumpster': P.add('dump', G.dumpster, M.dump || (M.dump = std(0xffffff, .55, .4)), placeM(x, 0, z, Math.round(ry / (Math.PI / 2)) * Math.PI / 2, 0, 0, 0, 0), pick([0x2a4a32, 0x2a3a5a, 0x5a3a22, 0x3a3c3e])); boxWorld(x, z, Math.round(ry / (Math.PI / 2)) * Math.PI / 2, 0, 0, 2, 1.2, 1.4); if (rnd() < .6) for (let i = 0; i < 2; i++) bags.push([x + R(-1.4, 1.4), z + R(-1.4, 1.4)]); break;
      case 'pile': // montón de basura: bolsas, cajas, papeles y latas
        for (let i = 0; i < 4 + (rnd() * 3 | 0); i++) bags.push([x + R(-1.1, 1.1), z + R(-1.1, 1.1)]);
        for (let i = 0; i < 2; i++) P.add('box', geo.box, card, at(R(-1, 1), 0, R(-1, 1), R(0, 6), 0, 0, [R(.7, 1.3), R(.6, 1.2), R(.7, 1.3)]));
        for (let i = 0; i < 8; i++) P.add('nc:paper', geo.paper, M.paper, at(R(-2, 2), 0, R(-2, 2), R(0, 6)));
        for (let i = 0; i < 4; i++) P.add('nc:can', geo.can, M.can, at(R(-1.8, 1.8), 0, R(-1.8, 1.8), R(0, 6)), pick([0xc02020, 0xd0d0d0, 0x2050b0]));
        break;
    }
  }
  P.build();
}

// ---------------------------------------------------------------- fuego y humo
export const fires = [];
const fireTexG = canvasTex(64, 64, (g, w, h) => { const gr = g.createRadialGradient(32, 36, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,245,200,1)'); gr.addColorStop(.3, 'rgba(255,170,50,.9)'); gr.addColorStop(.7, 'rgba(230,70,10,.4)'); gr.addColorStop(1, 'rgba(150,20,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
const smokeTex = canvasTex(64, 64, (g, w, h) => { for (let i = 0; i < 8; i++) { const x = 32 + R(-8, 8), y = 32 + R(-8, 8); const gr = g.createRadialGradient(x, y, 0, x, y, R(18, 30)); gr.addColorStop(0, 'rgba(255,255,255,.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); } });
export function addFire(x, z, y = 0, s = 1) {
  const grp = new THREE.Group(); grp.position.set(x, y, z); grp.visible = false;
  for (let i = 0; i < 8; i++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: fireTexG, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, color: new THREE.Color().setHSL(R(.03, .1), 1, R(.5, .62)) })); sp.userData = { fire: true, y0: R(0, .5) * s, s0: R(.6, 1.3) * s, ph: R(0, 6), r: R(-.6, .6) * s, q: R(-.6, .6) * s }; sp.position.set(sp.userData.r, sp.userData.y0, sp.userData.q); grp.add(sp); }
  for (let i = 0; i < 5; i++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: smokeTex, transparent: true, depthWrite: false, color: 0x2a2826, opacity: .5 })); sp.userData = { smoke: true, ph: i / 5, s: s, dx: R(-.4, .4) }; grp.add(sp); }
  scene.add(grp); fires.push({ x, y, z, s, grp });
  if (y < .2) groundDecal(x, z, 3 * s + 1, 3 * s + 1, 12);
}
let fireLights = [];

// ---------------------------------------------------------------- mapa (para el mapa completo)
export const blocks = [];   // {x,z,w,d,t}: b edificio, o oficina, h casa, s tienda


// ---------------------------------------------------------------- zona segura
function fireSprites(x, z, parent) {
  const fireTex = canvasTex(64, 64, (g, w, h) => { const gr = g.createRadialGradient(32, 36, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,245,200,1)'); gr.addColorStop(.3, 'rgba(255,170,50,.9)'); gr.addColorStop(.7, 'rgba(230,70,10,.4)'); gr.addColorStop(1, 'rgba(150,20,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
  const grp = new THREE.Group(); grp.position.set(x, 0, z);
  for (let i = 0; i < 14; i++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: fireTex, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, color: new THREE.Color().setHSL(R(.03, .1), 1, R(.5, .65)) })); sp.userData = { y0: R(.1, .9), s0: R(.5, 1.1), ph: R(0, 6) }; sp.position.set(R(-.35, .35), sp.userData.y0, R(-.35, .35)); grp.add(sp); }
  (parent || scene).add(grp);
  const L = new THREE.PointLight(0xff8a30, 25, 22, 1.6); L.position.set(x, 1.3, z); (parent || scene).add(L);
  const f = { light: L, grp, base: 25 }; flicker.push(f); return f;
}
// La zona segura empieza como una plaza abandonada (escombros, sin cerca ni fogata).
// colony.js la va armando con la misión: SZ guarda las piezas y los lugares importantes.
export const SZ = { groups: {}, fence: [], debris: [], tents: [], seats: [] };
function buildSafeZone() {
  const { x, z } = SAFE; const r = 44;
  const root = new THREE.Group(); scene.add(root);
  const grpOf = (P, name) => { const g = new THREE.Group(); const out = P.build(); for (const k in out) g.add(out[k]); root.add(g); MU.ata(P.re, g); if (name) SZ.groups[name] = g; return g; };
  const dynBoxes = (list) => ({ list, ids: [], on: false, set(on) { if (on === this.on) return; this.on = on; if (on) this.ids = this.list.map(b => addBoxDyn(...b)); else { this.ids.forEach(removeBox); this.ids = []; } } });
  const conc = PI.concreto(new THREE.MeshStandardMaterial({ map: concrete, roughness: .9 }));
  const plaza = new THREE.Mesh(new THREE.PlaneGeometry(2 * r + 4, 2 * r + 4).rotateX(-Math.PI / 2), PI.banqueta(new THREE.MeshStandardMaterial({ map: concrete.clone(), roughness: .9 }))); plaza.material.map.repeat.set(16, 16); plaza.position.set(x, .02, z); plaza.receiveShadow = true; root.add(plaza);
  // ---- cerca: 4 lados que se levantan con leña
  const barrier = mergeGeometries([new THREE.BoxGeometry(3, .35, .7).translate(0, .175, 0), new THREE.BoxGeometry(3, .55, .38).translate(0, .62, 0), new THREE.BoxGeometry(3, .1, .2).translate(0, .95, 0)]);
  const fenceG = mergeGeometries([new THREE.BoxGeometry(.06, 2.2, .06).translate(-1.5, 2.1, 0), new THREE.BoxGeometry(3, .05, .05).translate(0, 3.15, 0), new THREE.BoxGeometry(3, .05, .05).translate(0, 1.05, 0)]);
  const meshT = canvasTex(64, 64, (g, w, h) => { g.clearRect(0, 0, w, h); g.strokeStyle = 'rgba(190,195,200,.9)'; g.lineWidth = 2; for (let i = -64; i < 128; i += 10) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 64, 64); g.moveTo(i + 64, 0); g.lineTo(i, 64); g.stroke(); } }, [3, 2]);
  const meshM = new THREE.MeshStandardMaterial({ map: meshT, transparent: true, alphaTest: .3, side: THREE.DoubleSide, metalness: .6, roughness: .5 });
  const meshG = new THREE.PlaneGeometry(3, 2.1).translate(0, 2.1, 0);
  const sandG = new THREE.BoxGeometry(2.2, .9, 1).translate(0, .45, 0);
  const names = ['norte', 'sur', 'oeste', 'este'];
  [[0, -1, 0], [0, 1, 0], [-1, 0, Math.PI / 2], [1, 0, Math.PI / 2]].forEach(([dx, dz, ry], si) => {
    const P = new Parts(); const boxes = [];
    for (let t = -r + 1.5; t < r; t += 3) {
      if (Math.abs(t) < 5) continue;
      const px = x + (dx ? dx * r : t), pz = z + (dz ? dz * r : t);
      P.add('barrier', barrier, conc, placeM(px, 0, pz, ry, 0, 0, 0)); P.add('fence', fenceG, std(0x8a8e92, .5, .7), placeM(px, 0, pz, ry, 0, 0, 0)); P.add('nc:mesh', meshG, meshM, placeM(px, 0, pz, ry, 0, 0, 0));
    }
    if (!dx) boxes.push([x - r, x - 5, z + dz * r - .4, z + dz * r + .4, 3.2], [x + 5, x + r, z + dz * r - .4, z + dz * r + .4, 3.2]);
    else boxes.push([x + dx * r - .4, x + dx * r + .4, z - r, z - 5, 3.2], [x + dx * r - .4, x + dx * r + .4, z + 5, z + r, 3.2]);
    for (const o of [-1, 1]) { const sx = x + (dx ? dx * (r + 1.5) : o * 6), sz = z + (dz ? dz * (r + 1.5) : o * 6); P.add('sand', sandG, std(0x9a8a62, 1), placeM(sx, 0, sz, ry, 0, 0, 0)); const c = Math.abs(Math.round(Math.cos(ry))); boxes.push(c ? [sx - 1.1, sx + 1.1, sz - .5, sz + .5, .9] : [sx - .5, sx + .5, sz - 1.1, sz + 1.1, .9]); }
    const g = grpOf(P); g.visible = false;
    SZ.fence.push({ name: names[si], grp: g, col: dynBoxes(boxes), x: x + dx * (r - 3), z: z + dz * (r - 3), gate: { x: x + dx * (r - 2), z: z + dz * (r - 2) }, out: { x: dx, z: dz } });
  });
  SZ.setFence = (i, on) => { const f = SZ.fence[i]; f.grp.visible = on; f.col.set(on); };
  // ---- escombros que hay que retirar para despejar la plaza
  const woodM = std(0x6a5038, .95), concM = std(0x8c877e, .95), tireM = std(0x1c1c1c, .9), bagM = std(0x18181a, .55), metM = std(0xb8b4aa, .6, .3);
  [[-13, -9], [11, -17], [19, 7], [-21, 18], [5, 21], [-29, -5]].forEach(([ox, oz], di) => {
    const px = x + ox, pz = z + oz, gw = [], gc = [], gt = [], gb = [], gm = [];
    for (let i = 0; i < 14; i++) { const L = R(1.2, 2.8); gw.push(new THREE.BoxGeometry(L, R(.06, .12), R(.15, .3)).rotateX(R(-.4, .4)).rotateZ(R(-.5, .5)).rotateY(R(0, 3.1)).translate(R(-1.1, 1.1), R(.1, .95), R(-1.1, 1.1))); }
    for (let i = 0; i < 8; i++) { const s = R(.25, .6); gc.push(new THREE.DodecahedronGeometry(s, 0).scale(1, R(.5, .9), 1).translate(R(-1.1, 1.1), s * .4, R(-1.1, 1.1))); }
    for (let i = 0; i < 2; i++) gt.push(new THREE.TorusGeometry(.34, .13, 6, 12).rotateX(Math.PI / 2 + R(-.3, .3)).translate(R(-.9, .9), .13 + i * .26, R(-.9, .9)));
    for (let i = 0; i < 3; i++) gb.push(new THREE.SphereGeometry(.35, 8, 6).scale(1, .8, 1.1).translate(R(-1.2, 1.2), .25, R(-1.2, 1.2)));
    if (di % 2 === 0) gm.push(new THREE.BoxGeometry(.75, 1.6, .7).translate(0, .8, 0).rotateZ(1.25).rotateY(R(0, 3)).translate(R(-.4, .4), 0, R(-.4, .4)));
    else gm.push(new THREE.BoxGeometry(1.4, .06, .8).rotateZ(.5).translate(0, .45, 0), new THREE.CylinderGeometry(.03, .03, .8, 5).rotateZ(.5).translate(.5, .3, .3));
    const g = new THREE.Group(); g.position.set(px, 0, pz); root.add(g); if (MU.monton(g, di)) gc.length = gt.length = gm.length = 0;
    for (const [list, m] of [[gw, woodM], [gc, concM], [gt, tireM], [gb, bagM], [gm, metM]]) if (list.length) { const me = new THREE.Mesh(mergeGeometries(list.map(q => q.index ? q.toNonIndexed() : q)), m); me.castShadow = me.receiveShadow = true; g.add(me); }
    const col = dynBoxes([[px - 1.75, px + 1.75, pz - 1.75, pz + 1.75, .9]]); col.set(true);
    SZ.debris.push({ x: px, z: pz, grp: g, col, removed: false });
  });
  SZ.removeDebris = (i, instant) => { const d = SZ.debris[i]; if (d.removed) return; d.removed = true; d.col.set(false); if (instant) d.grp.visible = false; else d.t = 0; };
  // ---- fogata: piedras siempre; troncos, fuego y bancas cuando se enciende
  const P0 = new Parts();
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; P0.add('stone', new THREE.DodecahedronGeometry(.25, 0), std(0x7a7670, .9), placeM(x + Math.cos(a) * .9, .12, z + Math.sin(a) * .9, a, 0, 0, 0)); }
  P0.add('ash', new THREE.CircleGeometry(.75, 12).rotateX(-Math.PI / 2), std(0x1e1c1a, 1), placeM(x, .03, z, 0, 0, 0, 0));
  grpOf(P0); addBox(x - .8, x + .8, z - .8, z + .8, .7);
  const P1 = new Parts();
  for (let i = 0; i < 4; i++) P1.add('log', new THREE.CylinderGeometry(.09, .1, 1.2, 6).rotateZ(Math.PI / 2), std(0x3a2a1a, .95), placeM(x, .15, z, i * .8, 0, 0, 0, 0, 0, .3));
  const fireG = grpOf(P1, 'fire'); const flick = fireSprites(x, z, fireG); fireG.visible = false; flick.base = 0; flick.light.intensity = 0;
  SZ.fireSpot = { x, z };
  SZ.setFire = on => { fireG.visible = on; flick.base = on ? 25 : 0; if (!on) flick.light.intensity = 0; };
  const P2 = new Parts(); const benchBoxes = [];
  for (const [lx, lz, r2] of [[-2.6, 0, Math.PI / 2], [2.6, 0, Math.PI / 2], [0, 2.6, 0]]) {
    P2.add('bench', new THREE.BoxGeometry(2.2, .45, .45).translate(0, .22, 0), std(0x5a4030, .9), placeM(x + lx, 0, z + lz, r2, 0, 0, 0));
    const c = Math.abs(Math.round(Math.cos(r2))); benchBoxes.push(c ? [x + lx - 1.1, x + lx + 1.1, z + lz - .22, z + lz + .22, .45] : [x + lx - .22, x + lx + .22, z + lz - 1.1, z + lz + 1.1, .45]);
    // dos asientos por banca, mirando a la fogata
    for (const o of [-.55, .55]) { const sx = x + lx + (c ? o : 0) + (lx ? Math.sign(lx) * .15 : 0), sz = z + lz + (c ? 0 : o) + (lz ? Math.sign(lz) * .15 : 0); const ry2 = Math.atan2(x - sx, z - sz); SZ.seats.push({ x: sx, z: sz, ry: ry2, wx: sx + Math.sin(ry2) * .75, wz: sz + Math.cos(ry2) * .75, used: null }); }
  }
  const benchG = grpOf(P2, 'benches'); benchG.visible = false; const benchCol = dynBoxes(benchBoxes);
  SZ.setBenches = on => { benchG.visible = on; benchCol.set(on); };
  // ---- pila de leña junto a la fogata
  SZ.woodpile = { x: x + 5, z: z - 4 };
  { const logG = new THREE.CylinderGeometry(.11, .12, 1.3, 7).rotateZ(Math.PI / 2); const im = new THREE.InstancedMesh(logG, PI.viste(std(0x8a7254, .95), { t: 'tabla', m: 1.5, k: .8, bump: .9, acostada: 1 }), 24); const m4 = new THREE.Matrix4();
    for (let i = 0; i < 24; i++) { const row = Math.floor(i / 6), col = i % 6 - row * .5; m4.makeRotationY(R(-.08, .08)).setPosition(SZ.woodpile.x, .12 + row * .21, SZ.woodpile.z - 1.1 + col * .23 + row * .11); im.setMatrixAt(i, m4); }
    // la esfera de recorte se calcula con los 24 troncos: si se calcula vacía, la pila desaparece según el ángulo de la cámara
    im.computeBoundingSphere(); im.computeBoundingBox(); im.count = 0; im.castShadow = im.receiveShadow = true; root.add(im);
    let caja = null, cv = 0; SZ.setWood = n => { const c = im.count = Math.min(24, Math.max(0, n * 2)), f = Math.ceil(c / 6), k = f * 10 + Math.min(6, c); if (k === cv) return; cv = k; if (caja !== null) removeBox(caja);
      caja = c ? addBoxDyn(SZ.woodpile.x - .68, SZ.woodpile.x + .68, SZ.woodpile.z - 1.23, SZ.woodpile.z - .95 + (Math.min(6, c) - 1) * .23, Math.max(.6, .24 + (f - 1) * .21)) : null; }; }
  // ---- tiendas de campaña (una por sobreviviente adulto)
  const tentS = new THREE.Shape(); tentS.moveTo(-1.6, 0); tentS.lineTo(0, 2); tentS.lineTo(1.6, 0); tentS.closePath();
  const tent = new THREE.ExtrudeGeometry(tentS, { depth: 3.2, bevelEnabled: false }).translate(0, 0, -1.6);
  const tentC = [0x4a5a3a, 0x3a4a5a, 0x7a5a3a, 0x5a6a4a, 0x6a3a2a];
  [[-22, -20, .3], [-14, -26, -.2], [20, -22, -.4], [26, -12, .2], [-26, 14, 1.5], [22, 22, 2.8], [-18, 26, -1.2]].forEach(([tx, tz, r2], i) => {
    const me = MU.carpa(i) || new THREE.Mesh(tent, std(tentC[i % 5], .95)); me.position.set(x + tx, 0, z + tz); me.rotation.y = r2; me.castShadow = me.receiveShadow = true; me.visible = false; root.add(me);
    const col = dynBoxes([[x + tx - 1.7, x + tx + 1.7, z + tz - 1.7, z + tz + 1.7, 2]]);
    // la puerta queda en el frente (eje z local)
    const door = { x: x + tx + Math.sin(r2) * 2.6, z: z + tz + Math.cos(r2) * 2.6 };
    SZ.tents.push({ mesh: me, col, x: x + tx, z: z + tz, ry: r2, door, on: false });
  });
  SZ.setTent = (i, on) => { const t = SZ.tents[i]; t.on = on; t.mesh.visible = on; t.col.set(on); };
  // ---- provisiones del campamento: mesa, cajas, tanque de agua, generador, reflectores
  const crate = new THREE.BoxGeometry(1, 1, 1).translate(0, .5, 0); const crateM = new THREE.MeshStandardMaterial({ map: canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#8a6a40'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 21) { g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(0, y, w, 2); } g.strokeStyle = '#5a4020'; g.lineWidth = 8; g.strokeRect(4, 4, w - 8, h - 8); g.beginPath(); g.moveTo(4, 4); g.lineTo(w - 4, h - 4); g.stroke(); }), roughness: .9 });
  const P3 = new Parts(); const supBoxes = [];
  [[8, -14], [9.1, -14], [8.5, -12.9], [-10, 10], [-10, 11.1], [14, 12]].forEach(([cx, cz]) => { P3.add('crate', crate, crateM, placeM(x + cx, 0, z + cz, R(-.2, .2), 0, 0, 0)); supBoxes.push([x + cx - .55, x + cx + .55, z + cz - .55, z + cz + .55, 1]); });
  P3.add('table', G.table, std(0x8a6040, .7), placeM(x + 6, 0, z + 6, .4, 0, 0, 0)); supBoxes.push([x + 5.1, x + 6.9, z + 5.4, z + 6.6, .8]);
  P3.add('tank', new THREE.CylinderGeometry(1.2, 1.2, 2.4, 16).translate(0, 1.6, 0), std(0x2a5a8a, .5, .2), placeM(x - 30, 0, z - 30, 0, 0, 0, 0)); supBoxes.push([x - 31.2, x - 28.8, z - 31.2, z - 28.8, 2.8]);
  P3.add('gen', new THREE.BoxGeometry(1.6, 1, 1).translate(0, .5, 0), std(0xc8a020, .5, .3), placeM(x + 30, 0, z - 30, .2, 0, 0, 0)); supBoxes.push([x + 29.1, x + 30.9, z - 30.6, z - 29.4, 1]);
  for (const [lx, lz] of [[-r + 2, -r + 2], [r - 2, -r + 2], [-r + 2, r - 2], [r - 2, r - 2]]) P3.add('pole', new THREE.CylinderGeometry(.1, .12, 7, 6).translate(0, 3.5, 0), std(0x3a3a3a, .5, .6), placeM(x + lx, 0, z + lz, 0, 0, 0, 0));
  const supG = grpOf(P3, 'supplies'); supG.visible = false; const supCol = dynBoxes(supBoxes);
  SZ.table = { x: x + 6, z: z + 7.4 };
  SZ.setSupplies = on => { supG.visible = on; supCol.set(on); };
  // ---- huerto
  const P4 = new Parts();
  for (let i = 0; i < 4; i++) { P4.add('bed', new THREE.BoxGeometry(2, .35, 1.2).translate(0, .18, 0), std(0x5a4a2a, 1), placeM(x + 28, 0, z + 18 + i * 2, 0, 0, 0, 0)); for (let k = 0; k < 3; k++) P4.add('nc:crop', new THREE.ConeGeometry(.22, .6, 5).translate(0, .6, 0), std(0x4a8a3a, .8), placeM(x + 27.4 + k * .6, 0, z + 18 + i * 2, 0, R(-.6, .6), 0, 0)); }
  const garG = grpOf(P4, 'garden'); garG.visible = false; SZ.garden = { x: x + 26, z: z + 21 };
  SZ.setGarden = on => { garG.visible = on; };
  // ---- camión militar abandonado (siempre ahí)
  addCar({ x: x - 34, z: z + 8, t: 'army', ry: Math.PI / 2, col: 0x4a5236, door: 1, doorAng: .9 });
  SZ.truck = { x: x - 31.5, z: z + 8 };
  // árboles de la plaza (se pueden talar para leña)
  for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; trees.push([x + Math.cos(a) * 36, z + Math.sin(a) * 36, R(.9, 1.15)]); }
  // provisiones tiradas al inicio
  itemSpots.push({ x: x + 4.2, y: .03, z: z + 12, kind: 'water' }, { x: x + 4.6, y: .03, z: z + 12.3, kind: 'can' }, { x: x - 8.5, y: .03, z: z - 2, kind: 'ammo' });
}
// anima los escombros que se retiran (se hunden y desaparecen)
export function updateSafeZone(dt) { for (const d of SZ.debris) if (d.removed && d.t !== undefined && d.grp.visible) { d.t += dt; const k = Math.min(1, d.t / .7); d.grp.scale.setScalar(1 - k * .9); d.grp.position.y = -k * .4; if (k >= 1) d.grp.visible = false; } }

// ---------------------------------------------------------------- parque
function buildPark() {
  const { x, z } = PARK; const s = 92;
  const gt = new THREE.TextureLoader().load('./assets/grass.jpg'); gt.wrapS = gt.wrapT = THREE.RepeatWrapping; gt.repeat.set(18, 18); gt.colorSpace = THREE.SRGBColorSpace;
  const g = new THREE.Mesh(new THREE.PlaneGeometry(s, s).rotateX(-Math.PI / 2), PI.parque(new THREE.MeshStandardMaterial({ map: gt, color: 0xb8c49a, roughness: 1 }))); g.position.set(x, .03, z); g.receiveShadow = true; scene.add(g);
  const pathM = PI.azotea(new THREE.MeshStandardMaterial({ map: concrete, color: 0xd8ccb0, roughness: 1 }));
  for (const r of [0, Math.PI / 2]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(4, s).rotateX(-Math.PI / 2).rotateY(r), pathM); p.position.set(x, .05, z); p.receiveShadow = true; scene.add(p); }
  const P = new Parts();
  const bench = mergeGeometries([new THREE.BoxGeometry(1.9, .06, .45).translate(0, .45, 0), new THREE.BoxGeometry(1.9, .4, .05).translate(0, .72, -.22), new THREE.BoxGeometry(.06, .45, .45).translate(-.85, .22, 0), new THREE.BoxGeometry(.06, .45, .45).translate(.85, .22, 0)]);
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + .4; P.add('bench', bench, std(0x6a4a30, .8), placeM(x + Math.cos(a) * 12, 0, z + Math.sin(a) * 12, -a - Math.PI / 2, 0, 0, 0)); }
  const fount = mergeGeometries([new THREE.CylinderGeometry(6, 6.2, .8, 32).translate(0, .4, 0), new THREE.CylinderGeometry(.6, .8, 2.4, 12).translate(0, 1.4, 0), new THREE.CylinderGeometry(2.2, 1, .5, 20).translate(0, 2.8, 0)]);
  P.add('fount', fount, std(0xd8d0c0, .85), placeM(x, 0, z, 0, 0, 0, 0)); addBox(x - 6, x + 6, z - 6, z + 6, 1);
  const water = new THREE.Mesh(new THREE.CircleGeometry(5.8, 32).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x2f4a4a, roughness: .05, metalness: .3 })); water.position.set(x, .72, z); scene.add(water);
  P.build();
  for (let i = 0; i < 50; i++) { const tx = x + R(-42, 42), tz = z + R(-42, 42); if (Math.abs(tx - x) < 4 || Math.abs(tz - z) < 4 || Math.hypot(tx - x, tz - z) < 14) continue; trees.push([tx, tz, R(.8, 1.25)]); }
}

// ---------------------------------------------------------------- armado general
export function buildWorld(sc) {
  scene = sc; furnitureGeos(); MU.empieza(scene); MU.registra(G); buildRoads();
  fireLights = [0, 1, 2].map(() => { const L = new THREE.PointLight(0xff7a2a, 0, 22, 1.5); scene.add(L); return L; });
  let k = 0;
  const nearSafe = (px, pz, m = 50) => Math.abs(px - SAFE.x) < m && Math.abs(pz - SAFE.z) < m;
  for (let bx = -HALF; bx < HALF; bx += GRID) for (let bz = -HALF; bz < HALF; bz += GRID) {
    const cx = bx + GRID / 2, cz = bz + GRID / 2; const inner = GRID - ROAD - 2 * WALK; // 94
    if (cx === SAFE.x && cz === SAFE.z) continue;
    if (cx === PARK.x && cz === PARK.z) continue;
    if (isSuburb(cx, cz)) {
      for (const lx of [-30, 0, 30]) for (const [lz, ry] of [[-28, Math.PI], [28, 0]]) { house(cx + lx, cz + lz, ry, rnd() < .35); blocks.push({ x: cx + lx, z: cz + lz, w: 12, d: 14, h: 6.5, t: 'h' }); }
      for (let i = 0; i < 8; i++) trees.push([cx + R(-44, 44), cz + R(-8, 8), R(.8, 1.2)]);
      // cosas tiradas en los jardines
      for (let i = 0; i < 6; i++) props.push([pick(['clothes', 'suitcase', 'bike', 'box', 'tire', 'mattress', 'bin']), cx + R(-44, 44), cz + R(-10, 10), R(0, 6), rnd() < .5]);
      continue;
    }
    // centro: una tienda en la orilla sur, una oficina abierta en la orilla norte, el resto edificios
    const shopAt = [cx + pick([-28, 0, 28]), cz + inner / 2 - 8];
    shops.push({ x: shopAt[0], z: shopAt[1], ry: 0 }); blocks.push({ x: shopAt[0], z: shopAt[1], w: 20, d: 14, h: 5.5, t: 's' });
    const openIx = pick([-1, 0, 1]);
    const dist = Math.hypot(cx, cz); const tall = Math.max(0, 1 - dist / 380);
    for (const ix of [-1, 0, 1]) for (const iz of [-1, 0, 1]) {
      const x = cx + ix * 31, z = cz + iz * 31;
      if (iz === 1 && Math.abs(x - shopAt[0]) < 16) continue;
      const open = iz === -1 && ix === openIx;
      const w = open ? R(22, 26) : R(20, 27), d = open ? R(22, 26) : R(20, 27), h = R(12, 24) + tall * tall * R(20, 90);
      const type = h > 60 ? pick(['glass', 'glass', 'office']) : pick(['office', 'apt', 'brick', 'office', 'apt']);
      building(x, z, w, d, h, type, k++, open, iz ? (iz > 0 ? 0 : Math.PI) : ix ? (ix > 0 ? Math.PI / 2 : -Math.PI / 2) : 0);
    }
    // escombros en los callejones entre edificios
    for (let i = 0; i < 3; i++) props.push([pick(['rubble', 'box', 'paper', 'bin', 'barrel', 'dumpster', 'dumpster']), cx + pick([-15.5, 15.5]), cz + R(-40, 40), R(0, 6), rnd() < .35]);
  }
  flush();
  buildSafeZone(); buildPark();
  buildHouses(); buildShops(); buildOffices(); buildHollow();
  // embotellamientos: la gente intentó huir de la ciudad; los carros quedaron chuecos, atravesados, con puertas abiertas
  const sgn = v => v < 0 ? -1 : 1;
  const debris = (x, z, n = 3, kinds = ['suitcase', 'clothes', 'paper', 'box', 'can']) => { for (let j = 0; j < n; j++) props.push([pick(kinds), x + R(-4, 4), z + R(-4, 4), R(0, 6), rnd() < .4]); };
  const jam = (horiz, line, t0, t1, dir, lanes) => {
    for (const lane of lanes) {
      let t = t0 + R(0, 4);
      while (dir > 0 ? t < t1 : t > t1) {
        const ty = pickW(JAM_T), L = V.vsize(ty).L; t += dir * L / 2;
        const off = sgn(lane) * (Math.abs(lane) === 1 ? R(2.1, 3.1) : R(5.5, 6.4));
        const along = horiz ? (dir > 0 ? 0 : Math.PI) : (dir > 0 ? -Math.PI / 2 : Math.PI / 2);
        let px = horiz ? t : line + off, pz = horiz ? line + off : t;
        if (!nearSafe(px, pz, 60) && !carAt(px, pz, 2.2)) {
          const k = rnd(); let ry = along + R(-.12, .12), y = 0, roll = 0;
          if (k < .14) ry = along + R(-.8, .8); // quedó atravesado
          else if (k < .24 && Math.abs(lane) === 2 && L < 6) { const push = sgn(off) * R(2.4, 3.2); if (horiz) pz += push; else px += push; y = .12; roll = R(.04, .07) * pick([-1, 1]); ry = along + R(-.3, .3); } // se subió a la banqueta
          const burnt = rnd() < .05; addCar({ x: px, z: pz, ry, t: ty, y, roll, burnt, broken: rnd() < .22, door: rnd() < .28 ? pick([1, -1]) : 0 });
          const sx = horiz ? 0 : 1.6, sz = horiz ? 1.6 : 0; const s = pick([-1, 1]);
          if (rnd() < .22) groundDecal(px + sx * s * 1.4, pz + sz * s * 1.4, R(1.4, 2.6), R(1.4, 2.6), pick([14, 0]));
          if (rnd() < .14) groundDecal(px + sx * s * 3, pz + sz * s * 3, 1.3, R(4, 8), 13, along + Math.PI / 2 + R(-.6, .6));
          if (rnd() < .25) props.push([pick(['suitcase', 'suitcase', 'clothes', 'bodybag', 'box', 'paper', 'can', 'glass']), px + sx * s * 2.2, pz + sz * s * 2.2, R(0, 6), rnd() < .5]);
        }
        t += dir * (L / 2 + (rnd() < .1 ? R(3, 10) : R(.4, 1.5)));
      }
    }
  };
  // las cuatro salidas de la ciudad, llenas hacia afuera (en sentido contrario también)
  jam(true, 0, 30, HALF - 4, 1, [1, -1, 2]); jam(true, 0, -30, -HALF + 4, -1, [-1, 1, -2]);
  jam(false, 0, 30, HALF - 4, 1, [1, -1, -2]); jam(false, 0, -30, -HALF + 4, -1, [-1, 1, 2]);
  // algunas calles más, atascadas a medias
  for (let k = 0; k < 9; k++) {
    const horiz = rnd() < .5, line = -HALF + GRID * (1 + Math.floor(rnd() * 5)), t0 = R(-HALF + 20, HALF - 120), dir = pick([-1, 1]);
    jam(horiz, line, t0, t0 + dir * R(40, 110), dir, rnd() < .4 ? [pick([-1, 1]), pick([-2, 2])] : [pick([-1, 1])]);
  }
  // choque: dos o tres carros encimados, vidrios, sangre, a veces uno volteado o quemado
  const crash = (x, z) => {
    const ta = pickW(PARK_T), ra = R(0, 6.28), A = addCar({ x, z, ry: ra, t: ta, broken: true, burnt: rnd() < .25, door: rnd() < .4 ? pick([1, -1]) : 0 });
    const s = pick([-1, 1]), tb = pickW(PARK_T), Wa = V.vsize(ta).W, Lb = V.vsize(tb).L, fx = Math.cos(ra), fz = -Math.sin(ra), rx = Math.sin(ra), rz = Math.cos(ra);
    const along = R(-1.2, 1.2), d = Wa / 2 + Lb / 2 - .25, bx = x + rx * s * d + fx * along, bz = z + rz * s * d + fz * along;
    addCar({ x: bx, z: bz, ry: Math.atan2(rz * s, -rx * s) + R(-.35, .35), t: tb, broken: true, burnt: !A.burnt && rnd() < .15, door: rnd() < .5 ? pick([1, -1]) : 0 }); // le pegó de lado
    if (rnd() < .45) { const a = R(0, 6.28), dd = R(5, 8); addCar({ x: x + Math.cos(a) * dd, z: z + Math.sin(a) * dd, ry: R(0, 6.28), t: pickW(PARK_T), flip: rnd() < .6 ? 1 : 2, broken: true }); }
    if (A.burnt && rnd() < .6) addFire(x, z, .7, 1.1);
    for (let j = 0; j < 3; j++) props.push(['glass', x + R(-3, 3), z + R(-3, 3), R(0, 6), false]);
    groundDecal(x + R(-3, 3), z + R(-3, 3), 3, 3, pick([14, 0])); if (rnd() < .5) groundDecal(x + R(-2, 2), z + R(-2, 2), 1.3, R(4, 8), 13);
    debris(x, z, 3, ['suitcase', 'clothes', 'paper', 'tire', 'box', 'can']);
  };
  // autos, basura y sangre en calles
  for (let i = -HALF; i <= HALF; i += GRID) for (let t = -HALF + 12; t < HALF - 12; t += R(9, 26)) {
    if (Math.abs(((t + HALF) % GRID) - 0) < ROAD || Math.abs(((t + HALF) % GRID) - GRID) < ROAD) continue;
    // estacionados junto a la banqueta (algunos medio subidos, con la puerta abierta o los vidrios rotos)
    const park = (horiz) => {
      const side = pick([-1, 1]), ty = pickW(PARK_T), up = rnd() < .16 && V.vsize(ty).L < 6, d = ROAD / 2 - 1.4 + (up ? 1.3 : 0);
      const px = horiz ? t : i + side * d, pz = horiz ? i + side * d : t; if (nearSafe(px, pz) || carAt(px, pz, 3)) return;
      const ry = (horiz ? (side > 0 ? 0 : Math.PI) : (side > 0 ? -Math.PI / 2 : Math.PI / 2)) + R(-.1, .1) + (up ? R(-.2, .2) : 0);
      addCar({ x: px, z: pz, ry, t: ty, y: up ? .1 : 0, roll: up ? R(.04, .07) * pick([-1, 1]) : 0, burnt: rnd() < .08, broken: rnd() < .18, door: rnd() < .12 ? pick([1, -1]) : 0 });
    };
    if (rnd() < .3) park(true);
    if (rnd() < .25) park(false);
    // carros sueltos a media calle, abandonados con la puerta abierta
    if (rnd() < .04) { const h = rnd() < .5, px = h ? t : i + R(-5, 5), pz = h ? i + R(-5, 5) : t; if (!nearSafe(px, pz, 56) && !carAt(px, pz, 6)) addCar({ x: px, z: pz, ry: R(0, 6.28), t: pickW(PARK_T), door: rnd() < .6 ? pick([1, -1]) : 0, broken: rnd() < .3 }); }
    // choques en medio de la calle
    if (rnd() < .07) { const h = rnd() < .5, px = h ? t : i + R(-4, 4), pz = h ? i + R(-4, 4) : t; if (!nearSafe(px, pz, 56) && !carAt(px, pz, 8)) crash(px, pz); }
    if (rnd() < .35) bags.push([t + R(-2, 2), i + pick([-1, 1]) * (ROAD / 2 + R(.6, 3))]);
    if (rnd() < .3) bags.push([i + pick([-1, 1]) * (ROAD / 2 + R(.6, 3)), t + R(-2, 2)]);
    if (rnd() < .42) blood.push([t + R(-7, 7), i + R(-7, 7)]);
    if (rnd() < .3) blood.push([i + R(-7, 7), t + R(-7, 7)]);
    // rastros: alguien fue arrastrado por la banqueta
    if (rnd() < .12) { const side = pick([-1, 1]); groundDecal(t, i + side * (ROAD / 2 + R(.5, 2.5)), 1.3, R(5, 10), 13, Math.PI / 2 + R(-.4, .4)); }
    if (rnd() < .1) { const side = pick([-1, 1]); groundDecal(i + side * (ROAD / 2 + R(.5, 2.5)), t, 1.3, R(5, 10), 13, R(-.4, .4)); }
    // cosas abandonadas en las banquetas
    if (rnd() < .5) { const side = pick([-1, 1]); const px = t + R(-3, 3), pz = i + side * (ROAD / 2 + R(.8, 3.2)); if (!nearSafe(px, pz)) props.push([pick(['suitcase', 'bin', 'bin', 'cone', 'cart', 'mattress', 'tire', 'box', 'box', 'bike', 'bodybag', 'clothes', 'paper', 'paper', 'barrel', 'can', 'pile']), px, pz, R(0, 6), rnd() < .45]); }
    if (rnd() < .4) { const side = pick([-1, 1]); const px = i + side * (ROAD / 2 + R(.8, 3.2)), pz = t + R(-3, 3); if (!nearSafe(px, pz)) props.push([pick(['suitcase', 'bin', 'cone', 'cart', 'box', 'bike', 'bodybag', 'clothes', 'paper', 'barrel', 'can', 'pile']), px, pz, R(0, 6), rnd() < .45]); }
    // basura que se lleva el viento por toda la calle
    if (rnd() < .5) { const h = rnd() < .5; props.push([pick(['paper', 'paper', 'can', 'leaves']), h ? t + R(-4, 4) : i + R(-8, 8), h ? i + R(-8, 8) : t + R(-4, 4), R(0, 6), false]); }
    if (rnd() < .06) itemSpots.push({ x: t + R(-2, 2), y: .2, z: i + pick([-1, 1]) * (ROAD / 2 + 2), kind: pick(['can', 'water', 'ammo', 'ammo']) });
  }
  // barricadas: un autobús o camión atravesado a media calle (queda un hueco para pasar)
  for (let n = 0; n < 7; n++) {
    const horiz = rnd() < .5, line = -HALF + GRID * Math.floor(rnd() * 7), tt = -HALF + GRID * Math.floor(rnd() * 6) + GRID / 2 + R(-20, 20);
    const px = horiz ? tt : line + R(-3, 3), pz = horiz ? line + R(-3, 3) : tt; if (nearSafe(px, pz, 70) || carAt(px, pz, 8)) continue;
    const ty = pick(['bus', 'truck', 'truck', 'army']), ry = (horiz ? Math.PI / 2 : 0) + R(-.3, .3) + pick([0, Math.PI]);
    addCar({ x: px, z: pz, ry, t: ty, broken: rnd() < .5, burnt: rnd() < .2 });
    for (let s = 0; s < 4; s++) props.push([pick(['tire', 'saw', 'barrel', 'rubble', 'box']), px + R(-6, 6), pz + R(-6, 6), R(0, 6), rnd() < .3]);
    debris(px, pz, 4, ['paper', 'can', 'glass', 'clothes']);
  }
  // retenes abandonados en algunos cruces: patrulla, ambulancia, camión del ejército, vallas, conos, bolsas para cadáveres
  for (let i = -HALF + GRID; i < HALF; i += GRID) for (let j = -HALF + GRID; j < HALF; j += GRID) {
    if (nearSafe(i, j, 70) || rnd() > .3 || carAt(i, j, 12)) continue;
    checkpoints.push({ x: i, z: j });
    const ry = pick([0, Math.PI / 2]), c = Math.cos(ry), sn = Math.sin(ry);
    const at = (a, b) => [i + a * c + b * sn, j - a * sn + b * c];
    let [px, pz] = at(-4, 3); addCar({ x: px, z: pz, ry: ry + .5, t: 'police', door: rnd() < .6 ? pick([1, -1]) : 0 });
    [px, pz] = at(5, -3); addCar({ x: px, z: pz, ry: ry - .3, t: rnd() < .5 ? 'amb' : 'police', door: rnd() < .4 ? 1 : 0 });
    if (rnd() < .45) { [px, pz] = at(-2, -9); addCar({ x: px, z: pz, ry: ry + R(-.2, .2), t: 'army' }); }
    for (let s = -6; s <= 6; s += 3) { [px, pz] = at(s, 8); props.push(['saw', px, pz, ry, false]); }
    for (let s = 0; s < 5; s++) { [px, pz] = at(R(-7, 7), R(-6, 6)); props.push(['cone', px, pz, R(0, 6), rnd() < .4]); }
    for (let s = 0; s < 3; s++) { [px, pz] = at(R(-6, 6), R(-2, 4)); props.push(['bodybag', px, pz, R(0, 6), false]); }
    [px, pz] = at(R(-3, 3), R(-3, 3)); groundDecal(px, pz, 1.4, 6, 13); if (rnd() < .5) { [px, pz] = at(-9, -6); props.push(['barrel', px, pz, 0, true]); }
  }
  // fuegos en tambos y escombros sueltos por la ciudad
  for (let n = 0; n < 14; n++) { const p = roadPoint(); if (nearSafe(p.x, p.z, 60)) continue; if (rnd() < .5) props.push(['barrel', p.x, p.z, 0, true]); else { props.push(['rubble', p.x, p.z, R(0, 6), false]); addFire(p.x, p.z, .3, .8); } }
  for (let i = -HALF; i <= HALF; i += GRID) for (let t = -HALF + 15; t < HALF; t += 30) { lamps.push([t, i + ROAD / 2 + 1, Math.PI / 2]); lamps.push([i - ROAD / 2 - 1, t + 15, 0]); }
  // carros que se estrellaron contra un poste; otros postes quedaron chuecos o tirados (L[3] inclinación, L[4] hacia dónde)
  for (const L of lamps) {
    const [x, z, ry] = L, nx = ry ? 0 : -1, nz = ry ? 1 : 0; // de la calle hacia el poste
    if (nearSafe(x, z, 60)) continue;
    const k = rnd();
    if (k < .05) { const ty = pickW(PARK_T), Lc = V.vsize(ty).L, cx = x - nx * (Lc / 2 + .3), cz = z - nz * (Lc / 2 + .3); if (carAt(cx, cz, 3.5)) continue;
      addCar({ x: cx, z: cz, ry: Math.atan2(-nz, nx) + R(-.3, .3), t: ty, broken: true, pitch: .05, y: .03, door: rnd() < .5 ? pick([1, -1]) : 0 });
      const a = R(-.4, .4); L[3] = R(.25, .5); L[4] = [nx * Math.cos(a) - nz * Math.sin(a), nz * Math.cos(a) + nx * Math.sin(a)]; props.push(['glass', x - nx * 2, z - nz * 2, 0, false]); }
    else if (k < .09) { const a = R(0, 6.28); L[3] = R(.12, .35); L[4] = [Math.cos(a), Math.sin(a)]; }           // chueco
    else if (k < .11) { const s = pick([-1, 1]); L[3] = 1.47; L[4] = rnd() < .5 ? [nz * s, -nx * s] : [-nx, -nz]; } // tirado (sobre la banqueta o atravesado en la calle)
  }
  // grafiti en el muro de la zona segura
  wallDecal(SAFE.x - 14, 1.8, SAFE.z - SAFE.r - .5, Math.PI, 4, 2.4, 9); wallDecal(SAFE.x + 16, 1.6, SAFE.z - SAFE.r - .5, Math.PI, 3, 2, 8);
  buildTrees(); buildCars(); buildLamps(); buildProps(); buildClutter();
  buildDetails(); buildAging(); MU.decorado({ shops, offices, lamps, checkpoints, SAFE, PARK, GRID, HALF, ROAD, scene, blocks });
  // todas las calcomanías (sangre, grafiti, balazos) en una sola malla
  // botín de los edificios huecos: al final, para no mover el orden de los objetos de partidas guardadas
  for (const B of BLD) itemSpots.push(...B.loot);
  if (decals.length) { const dm = new THREE.Mesh(mergeGeometries(decals, false), decalMat); dm.receiveShadow = true; dm.renderOrder = 1; scene.add(dm); decals.length = 0; }
}

// ---------------------------------------------------------------- detalles que hacen creíble la ciudad
// sombras suaves de contacto, aires acondicionados, bajantes, tinacos, antenas, letreros y cables de luz
function buildDetails() {
  const r = lrng(9090);
  // sombras de contacto (todo en dos mallas: degradado lineal y redondo)
  const lin = [], rnd2 = [];
  const strip = (x0, z0, x1, z1, nx, nz, wd) => { const len = Math.hypot(x1 - x0, z1 - z0), g = new THREE.PlaneGeometry(len, wd).rotateX(-Math.PI / 2); g.rotateY(Math.atan2(-nz, nx) + Math.PI / 2); g.translate((x0 + x1) / 2 + nx * wd / 2, .05, (z0 + z1) / 2 + nz * wd / 2);
    const uv = g.attributes.uv, p = g.attributes.position; for (let i = 0; i < uv.count; i++) { const dx = p.getX(i) - (x0 + x1) / 2, dz = p.getZ(i) - (z0 + z1) / 2; uv.setXY(i, uv.getX(i), Math.max(0, Math.min(1, (dx * nx + dz * nz) / wd))); } lin.push(g); };
  for (const b of blocks) { const hw = b.w / 2, hd = b.d / 2, wd = b.t === 'h' ? 1 : 1.6;
    strip(b.x - hw, b.z + hd, b.x + hw, b.z + hd, 0, 1, wd); strip(b.x - hw, b.z - hd, b.x + hw, b.z - hd, 0, -1, wd); strip(b.x + hw, b.z - hd, b.x + hw, b.z + hd, 1, 0, wd); strip(b.x - hw, b.z - hd, b.x - hw, b.z + hd, -1, 0, wd); }
  const blob = (x, z, w, d, ry, y = .06) => rnd2.push(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2).rotateY(ry).translate(x, y, z));
  for (const c of cars) { const v = V.vsize(c.t); blob(c.x, c.z, v.W + 1.2, v.L + 1.4, c.ry + Math.PI / 2, c.y + .06); }
  for (const [x, z, s] of trees) blob(x, z, 5 * s, 5 * s, 0, .055);
  const shM = t => new THREE.MeshBasicMaterial({ map: t, color: 0x000000, transparent: true, opacity: .55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
  const mL = new THREE.Mesh(mergeGeometries(lin, false), shM(TX.shadeTex(false))); mL.renderOrder = 1; scene.add(mL);
  const mR = new THREE.Mesh(mergeGeometries(rnd2, false), shM(TX.shadeTex(true))); mR.renderOrder = 1; mR.material.opacity = .7; scene.add(mR);
  // piezas instanciadas
  const P = new Parts(); const acM = new THREE.MeshStandardMaterial({ map: TX.acTex(), roughness: .7, metalness: .2 });
  const pipeM = std(0x5a5c5e, .5, .6), tankM = std(0x151515, .7), metalM = std(0x6a6c6e, .55, .7), ventM = std(0x8a8c88, .6, .5), rustM = std(0x6a4632, .9, .3);
  const gAC = new THREE.BoxGeometry(.85, .6, .5).translate(0, .3, .25), gBr = mk([[.05, .05, .55, -.35, -.02, .27], [.05, .05, .55, .35, -.02, .27]]);
  const gPipe = new THREE.CylinderGeometry(.07, .07, 1, 6).translate(0, .5, 0);
  const gTank = mergeGeometries([new THREE.CylinderGeometry(.75, .7, 1.7, 14).translate(0, 1.05, 0), new THREE.CylinderGeometry(.35, .35, .2, 10).translate(0, 2, 0), new THREE.TorusGeometry(.74, .04, 4, 14).rotateX(Math.PI / 2).translate(0, .7, 0), new THREE.TorusGeometry(.74, .04, 4, 14).rotateX(Math.PI / 2).translate(0, 1.4, 0)].map(g => g.toNonIndexed()), false);
  const gBase = mk([[1.8, .2, 1.8, 0, .1, 0]]), gVent = mk([[.9, .7, .9, 0, .35, 0], [1, .08, 1, 0, .72, 0]]), gRoofAC = mk([[1.4, 1, 1.1, 0, .5, 0]]);
  const gMast = mergeGeometries([new THREE.CylinderGeometry(.04, .05, 4, 5).translate(0, 2, 0), new THREE.CylinderGeometry(.02, .02, 1.4, 4).rotateZ(Math.PI / 2).translate(0, 3.2, 0), new THREE.CylinderGeometry(.02, .02, 1, 4).rotateZ(Math.PI / 2).translate(0, 3.7, 0)].map(g => g.toNonIndexed()), false);
  const facadeBits = (x, z, w, d, h, type, base) => {
    for (const [nx, nz, len] of [[0, 1, w], [0, -1, w], [1, 0, d], [-1, 0, d]]) {
      const ry = Math.atan2(nx, nz), fx = x + nx * w / 2, fz = z + nz * d / 2, ux = nz, uz = -nx; // ux,uz: a lo largo de la cara
      if (type !== 'glass') { const n = r.i(4) + (h > 20 ? 1 : 0); for (let i = 0; i < n; i++) { const u = r.R(-len / 2 + 1.5, len / 2 - 1.5), fl = r.i(Math.max(1, Math.min(7, Math.floor((h - base - 3) / 3.4)))), y = base + .4 + fl * 3.4; const px = fx + ux * u, pz = fz + uz * u; P.add('ac', gAC, acM, placeM(px, y, pz, ry, 0, 0, 0)); P.add('acb', gBr, metalM, placeM(px, y, pz, ry, 0, 0, 0)); } }
      if (r() < .6) { const u = (r() < .5 ? -1 : 1) * (len / 2 - .3); P.add('pipe', gPipe, pipeM, placeM(fx + ux * u + nx * .12, 0, fz + uz * u + nz * .12, 0, 0, 0, 0, 0, 0, 0, [1, h, 1])); }
    }
  };
  // edificios huecos: fachada, azotea (con colisión: se puede caminar ahí) y letrero sobre la puerta
  const signs = TX.signAtlas(), sg = [];
  for (const B of BLD) {
    facadeBits(B.x, B.z, B.w, B.d, B.h, B.type, F1);
    const top = B.h + .8, t = B.top, loot = B.loot.filter(l => l.y > F2);
    const free = (wx, wz, rad) => !(wx > t.x0 - rad && wx < t.x1 + rad && wz > t.z0 - rad && wz < t.z1 + rad) && Math.hypot(wx - B.roofDoor.x, wz - B.roofDoor.z) > rad + 2 && !loot.some(l => Math.hypot(l.x - wx, l.z - wz) < rad + 1);
    const put = (key, geo, mat, rad, hh, extra) => { for (let tr = 0; tr < 8; tr++) { const lx = r.R(-B.W / 2 + 2, B.W / 2 - 2), lz = r.R(-B.D / 2 + 4, B.D / 2 - 2), [wx, wz] = toWorld(B.x, B.z, B.ry, lx, lz); if (!free(wx, wz, rad)) continue; P.add(key, geo, mat, placeM(wx, top, wz, r() * 6, 0, 0, 0)); extra?.(wx, wz); const i = addBox(wx - rad, wx + rad, wz - rad, wz + rad, top + hh); colliders[i].b = top; return [wx, wz]; } return null; };
    const nt = r() < .75 ? 1 + r.i(3) : 0; for (let i = 0; i < nt; i++) put('tank', gTank, tankM, .8, 2.1, (wx, wz) => P.add('tbase', gBase, rustM, placeM(wx, top, wz, 0, 0, 0, 0)));
    for (let i = 0; i < 1 + r.i(3); i++) put(r() < .5 ? 'vent' : 'rac', r() < .5 ? gVent : gRoofAC, r() < .5 ? ventM : acM, .7, 1);
    if (r() < .35) { const [wx, wz] = toWorld(B.x, B.z, B.ry, B.W / 2 - 1, -B.D / 2 + 1); P.add('mast', gMast, metalM, placeM(wx, top, wz, r() * 6, 0, 0, 0)); }
    // letrero despintado sobre la puerta
    const cell = r.i(TX.SIGNS.length), cu = (cell % signs.cols) / signs.cols, cv = 1 - (Math.floor(cell / signs.cols) + 1) / signs.rows;
    const g = new THREE.PlaneGeometry(4.2, .95); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, cu + uv.getX(i) / signs.cols, cv + uv.getY(i) / signs.rows);
    g.translate(0, 3.72, B.D / 2 + .05).applyMatrix4(frameM4(B.x, B.z, B.ry, 0, 0, 0)); sg.push(g);
  }
  for (const o of offices) facadeBits(o.x, o.z, o.w, o.d, o.h, 'office', 4.6);
  for (const o of offices) { const top = o.h + .8; for (let i = 0; i < 2 + r.i(3); i++) { const wx = o.x + r.R(-o.w / 2 + 2, o.w / 2 - 2), wz = o.z + r.R(-o.d / 2 + 2, o.d / 2 - 2); P.add(r() < .5 ? 'tank' : 'rac', r() < .5 ? gTank : gRoofAC, r() < .5 ? tankM : acM, placeM(wx, top, wz, r() * 6, 0, 0, 0)); } }
  P.build(k => k === 'tank' || k === 'rac' || k === 'mast');
  const sm = new THREE.Mesh(mergeGeometries(sg, false), new THREE.MeshStandardMaterial({ map: signs.tex, roughness: .8, metalness: .1, polygonOffset: true, polygonOffsetFactor: -2 })); scene.add(sm);
  // cables de luz entre postes (cuelgan un poco)
  const pts = [], byLine = new Map();
  for (const L of lamps) { const [x, z, ry] = L; const k = ry === 0 ? 'x' + x.toFixed(1) : 'z' + z.toFixed(1); if (!byLine.has(k)) byLine.set(k, []); byLine.get(k).push([x, z, L]); }
  for (const [k, l] of byLine) { l.sort((a, b) => k[0] === 'x' ? a[1] - b[1] : a[0] - b[0]);
    for (let i = 0; i + 1 < l.length; i++) { const A = l[i][2], B = l[i + 1][2]; if (Math.hypot(B[0] - A[0], B[1] - A[1]) > 40) continue;
      if (A[3] > 1 && B[3] > 1) continue;
      for (const y0 of [7.3, 6.9]) { const [ax, ay, az] = lampTop(A, y0), [bx, by, bz] = lampTop(B, y0), n = 12, broken = A[3] > 1 || B[3] > 1;
        for (let s = 0; s < n; s++) { const t0 = s / n, t1 = (s + 1) / n, sag = t => 4 * t * (1 - t) * (broken ? 2.5 : .8); pts.push(ax + (bx - ax) * t0, Math.max(.05, ay + (by - ay) * t0 - sag(t0)), az + (bz - az) * t0, ax + (bx - ax) * t1, Math.max(.05, ay + (by - ay) * t1 - sag(t1)), az + (bz - az) * t1); } } } }
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); scene.add(new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: 0x161616 })));
}

// ---------------------------------------------------------------- el mundo envejece: pasto, enredaderas, óxido y musgo con los días
// Todo se prepara al inicio (posiciones fijas) y solo cambia cuánto se ve cuando pasa un día.
const AGE = { day: -1, grass: null, gData: [], vines: null, vData: [], trees: null, tData: [], moss: null, mData: [], car: null };
function buildAging() {
  const r = lrng(424242);
  const grassT = canvasTex(128, 128, (g, w, h) => { g.clearRect(0, 0, w, h); for (let i = 0; i < 70; i++) { const x = r.R(8, w - 8), hh = r.R(h * .35, h * .98), lean = r.R(-18, 18); g.strokeStyle = r.pick(['#4f6e2e', '#5f7f36', '#3e5a24', '#7a8a3e', '#6a7a38']); g.lineWidth = r.R(1.5, 3.5); g.beginPath(); g.moveTo(x, h); g.quadraticCurveTo(x + lean * .3, h - hh * .6, x + lean, h - hh); g.stroke(); } });
  const vineT = canvasTex(128, 256, (g, w, h) => { g.clearRect(0, 0, w, h); for (let k = 0; k < 4; k++) { let x = r.R(20, w - 20), y = h; g.strokeStyle = '#3a4a22'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y); while (y > 10) { x += r.R(-9, 9); y -= r.R(8, 16); g.lineTo(x, y); } g.stroke(); } for (let i = 0; i < 520; i++) { const y = h * Math.pow(r(), .7); g.fillStyle = r.pick(['#3d5a26', '#4e6e2e', '#2f4a1e', '#5a7a34']); g.beginPath(); g.ellipse(r.R(6, w - 6), h - y, r.R(3, 7), r.R(2, 5), r.R(0, 3), 0, 7); g.fill(); } });
  const gM = new THREE.MeshStandardMaterial({ map: grassT, alphaTest: .45, side: THREE.DoubleSide, roughness: .95 });
  const vM = new THREE.MeshStandardMaterial({ map: vineT, alphaTest: .4, roughness: .95, polygonOffset: true, polygonOffsetFactor: -2 });
  const tuft = mergeGeometries([0, 1, 2].map(i => new THREE.PlaneGeometry(.8, .55).translate(0, .275, 0).rotateY(i * Math.PI / 3)), false);
  // pasto: grietas de banquetas y calles, más tarde alrededor de los carros
  const G0 = AGE.gData, nearSafe = (x, z) => Math.abs(x - SAFE.x) < SAFE.r + 6 && Math.abs(z - SAFE.z) < SAFE.r + 6;
  for (let i = -HALF; i <= HALF; i += GRID) for (let t = -HALF + 2; t < HALF - 2; t += r.R(1.6, 4.2)) {
    for (const horiz of [true, false]) {
      const side = r() < .5 ? -1 : 1, o = r() < .7 ? side * (ROAD / 2 + r.R(.15, WALK - .2)) : r.R(-ROAD / 2 + .6, ROAD / 2 - .6);
      const x = horiz ? t : i + o, z = horiz ? i + o : t; if (nearSafe(x, z)) continue;
      const th = r(), n = 1 + Math.floor(r() * 3); for (let k = 0; k < n; k++) G0.push([x + r.R(-.5, .5), z + r.R(-.5, .5), Math.min(1, th + k * r.R(.02, .12)), r.R(.6, 1.15), r() * 6]);
      if (r() < .45) AGE.mData.push([x + r.R(-1, 1), z + r.R(-1, 1), r(), r.R(1.2, 3.2), r() * 6]);
    }
  }
  for (const { x, z } of cars) for (let k = 0; k < 7; k++) { const a = r() * 6.28, d = r.R(1.2, 2.8); G0.push([x + Math.cos(a) * d * 1.4, z + Math.sin(a) * d, r.R(.45, 1), r.R(.9, 1.35), r() * 6]); }
  AGE.mData.sort((a, b) => a[2] - b[2]);
  const mossT = canvasTex(128, 128, (g, w, h) => { g.clearRect(0, 0, w, h); for (let i = 0; i < 60; i++) { const x = r.R(20, w - 20), y = r.R(20, h - 20), rr = r.R(6, 22); const gr = g.createRadialGradient(x, y, 0, x, y, rr); gr.addColorStop(0, r.pick(['rgba(70,96,40,.95)', 'rgba(88,110,48,.9)', 'rgba(60,80,36,.9)'])); gr.addColorStop(1, 'rgba(70,96,40,0)'); g.fillStyle = gr; g.fillRect(x - rr, y - rr, rr * 2, rr * 2); } });
  AGE.moss = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: mossT, transparent: true, depthWrite: false, roughness: 1, polygonOffset: true, polygonOffsetFactor: -3 }), Math.max(1, AGE.mData.length)); AGE.moss.count = 0; AGE.moss.frustumCulled = false; AGE.moss.renderOrder = 1; scene.add(AGE.moss);
  G0.sort((a, b) => a[2] - b[2]);
  AGE.grass = new THREE.InstancedMesh(tuft, gM, G0.length); AGE.grass.count = 0; AGE.grass.frustumCulled = false; scene.add(AGE.grass);
  // enredaderas en las paredes de los edificios huecos
  for (const B of BLD) {
    const door = B.rooms[0].door.out; const faces = [[0, 1, B.w, B.d], [0, -1, B.w, B.d], [1, 0, B.d, B.w], [-1, 0, B.d, B.w]];
    for (const [nx, nz, len, dep] of faces) for (let k = 0; k < 5; k++) {
      const u = r.R(-len / 2 + 1.5, len / 2 - 1.5), x = B.x + (nx ? nx * (dep / 2 + .07) : u), z = B.z + (nz ? nz * (dep / 2 + .07) : u);
      if (Math.hypot(x - door.x, z - door.z) < 3.2) continue;
      const hh = r.R(3, Math.min(11, B.h - 1)); AGE.vData.push([x, z, r.R(.28, 1), Math.atan2(nx, nz), r.R(1.6, 3.2), hh]);
    }
  }
  AGE.vData.sort((a, b) => a[2] - b[2]);
  AGE.vines = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).translate(0, .5, 0), vM, Math.max(1, AGE.vData.length)); AGE.vines.count = 0; AGE.vines.frustumCulled = false; scene.add(AGE.vines);
  // arbolitos que rompen el asfalto (después de varios meses)
  const tg = mergeGeometries([new THREE.CylinderGeometry(.04, .07, 1.2, 5).translate(0, .6, 0).toNonIndexed(), new THREE.IcosahedronGeometry(.55, 0).translate(0, 1.45, 0)], false);
  const tc = new Float32Array(tg.attributes.position.count * 3); for (let i = 0; i < tg.attributes.position.count; i++) { const leaf = tg.attributes.position.getY(i) > 1.05; tc.set(leaf ? [.32, .45, .2] : [.36, .27, .18], i * 3); } tg.setAttribute('color', new THREE.BufferAttribute(tc, 3));
  for (let n = 0; n < 260; n++) { const p = { x: 0, z: 0 }; const i = -HALF + Math.floor(r() * 7) * GRID, t = r.R(-HALF + 5, HALF - 5), o = r.R(-ROAD / 2 - WALK + .5, ROAD / 2 + WALK - .5); if (r() < .5) { p.x = t; p.z = i + o; } else { p.x = i + o; p.z = t; } if (nearSafe(p.x, p.z)) continue; AGE.tData.push([p.x, p.z, r.R(.55, 1), r.R(.8, 1.6), r() * 6]); }
  AGE.tData.sort((a, b) => a[2] - b[2]);
  AGE.trees = new THREE.InstancedMesh(tg, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9 }), AGE.tData.length); AGE.trees.count = 0; AGE.trees.castShadow = true; AGE.trees.frustumCulled = false; scene.add(AGE.trees);
}
const _am = new THREE.Matrix4(), _aq = new THREE.Quaternion(), _av = new THREE.Vector3(), _as = new THREE.Vector3(), _ae = new THREE.Euler(), WHITE = new THREE.Color(0xffffff);
// día de juego -> cómo se ve la ciudad (se llama cuando cambia el día)
export function setWorldAge(day) {
  day = Math.max(0, Math.floor(day)); if (day === AGE.day || !AGE.grass) return; AGE.day = day;
  const g = Math.min(1, Math.max(0, (day - 5) / 360));           // vegetación
  const rust = Math.min(1, Math.max(0, (day - 30) / 300));       // óxido de los carros
  const show = (im, data, lim, fill) => { let k = 0; for (const d of data) { if (d[2] > lim) break; fill(d, lim - d[2]); im.setMatrixAt(k++, _am); } im.count = k; im.instanceMatrix.needsUpdate = true; };
  show(AGE.grass, AGE.gData, g, ([x, z, th, s, ry], since) => { const grow = s * (.3 + Math.min(.85, since * 4 + g * .45)); _am.compose(_av.set(x, .02, z), _aq.setFromEuler(_ae.set(0, ry, 0)), _as.set(grow, grow * (1 + g * .6), grow)); });
  show(AGE.moss, AGE.mData, g * 1.1, ([x, z, th, s, ry], since) => { const k = s * Math.min(1, .4 + since * 4); _am.compose(_av.set(x, .05 + th * .004, z), _aq.setFromEuler(_ae.set(0, ry, 0)), _as.set(k, 1, k)); });
  show(AGE.vines, AGE.vData, g, ([x, z, th, ry, w, h], since) => { const k = Math.min(1, since * 4 + .25); _am.compose(_av.set(x, 0, z), _aq.setFromEuler(_ae.set(0, ry, 0)), _as.set(w, h * k, 1)); });
  show(AGE.trees, AGE.tData, g, ([x, z, th, s, ry], since) => { const k = s * Math.min(1.6, .3 + since * 3); _am.compose(_av.set(x, 0, z), _aq.setFromEuler(_ae.set(0, ry, 0)), _as.set(k, k, k)); });
  if (AGE.car) { AGE.car.color.lerpColors(WHITE, new THREE.Color(0x8a5434), rust * .8); AGE.car.roughness = .5 + rust * .42; AGE.car.metalness = .12 - rust * .1; } // todos los carros, ciudad y campo
  // fachadas y planta baja más sucias y con musgo; vidrios opacos de polvo
  const moss = new THREE.Color(0xa9b096);
  for (const m of Object.values(FAC)) m.color.lerpColors(WHITE, moss, g * .6);
  if (hollowM) hollowM.ext.color.lerpColors(WHITE, moss, g * .45);
  glassMat.opacity = .2 + g * .3; glassMat.color.lerpColors(new THREE.Color(0xa8bcc6), new THREE.Color(0x8a8a6a), g * .7);
}

// punto aleatorio en una calle (para zombies)
export function roadPoint() {
  const i = -HALF + Math.floor(rnd() * 7) * GRID; const t = R(-HALF, HALF); const o = R(-ROAD / 2 + 1, ROAD / 2 - 1);
  return rnd() < .5 ? { x: t, z: i + o } : { x: i + o, z: t };
}
const _fd = [];
export function updateWorld(t, pos) {
  if (pos) updateCarLOD(pos.x, pos.z);
  for (const f of flicker) {
    f.light.intensity = f.base * (.8 + .25 * Math.sin(t * 13) + .15 * Math.sin(t * 29.7));
    f.grp.children.forEach(sp => { const u = sp.userData; const k = (t * 1.4 + u.ph) % 1; sp.position.y = u.y0 + k * 1.1; sp.scale.setScalar(u.s0 * (1 - k * .7)); sp.material.opacity = 1 - k; });
  }
  let near = 1e9; _fd.length = 0;
  if (pos) for (const f of fires) {
    const d = Math.hypot(f.x - pos.x, f.z - pos.z); if (d < near) near = d;
    f.grp.visible = d < 85; if (!f.grp.visible) continue; _fd.push([d, f]);
    for (const sp of f.grp.children) {
      const u = sp.userData;
      if (u.fire) { const k = (t * 1.3 + u.ph) % 1; sp.position.set(u.r * (1 - k * .5), u.y0 + k * 1.6 * f.s, u.q * (1 - k * .5)); sp.scale.setScalar(u.s0 * (1.1 - k * .8)); sp.material.opacity = 1 - k; }
      else { const k = (t * .08 + u.ph) % 1; sp.position.set(u.dx + k * 2.2 * u.s, 1 + k * 9 * u.s, k * .8); sp.scale.setScalar((1.2 + k * 5) * u.s); sp.material.opacity = .55 * Math.sin(k * Math.PI); }
    }
  }
  _fd.sort((a, b) => a[0] - b[0]);
  fireLights.forEach((L, i) => { const e = _fd[i]; if (!e || e[0] > 60) { L.intensity = 0; return; } const f = e[1]; L.position.set(f.x, f.y + 1.4, f.z); L.intensity = 30 * f.s * (.8 + .22 * Math.sin(t * 12 + i) + .12 * Math.sin(t * 31 + i * 2)); });
  return near;
}
export { colliders, cars, lamps };
