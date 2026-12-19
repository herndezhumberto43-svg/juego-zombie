import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rnd, R, pick, canvasTex, noise, std, addBox, colliders } from './util.js';

export const GRID = 120, ROAD = 18, HALF = 360, WALK = 4;
export const SAFE = { x: -60, z: 60, r: 44 };
export const PARK = { x: 60, z: -60 };
export const interiors = [];   // casas y tiendas por las que se puede entrar
export const itemSpots = [];   // lugares donde aparecen objetos {x,y,z,kind}
export const flicker = [];     // luces de fuego
export let scene;

const isSuburb = (cx, cz) => cz >= 180 || cx <= -300;

// ---------------------------------------------------------------- texturas
const asphalt = canvasTex(512, 512, (g, w, h) => {
  g.fillStyle = '#4a4a4c'; g.fillRect(0, 0, w, h);
  noise(g, w, h, 60000, ['#3d3d40', '#58585b', '#454547', '#606062', '#333336'], .9, 2);
  for (let i = 0; i < 8; i++) { g.strokeStyle = 'rgba(18,18,18,.5)'; g.lineWidth = R(1, 2.5); g.beginPath(); let x = rnd() * w, y = rnd() * h; g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += R(-40, 40); y += R(-40, 40); g.lineTo(x, y); } g.stroke(); }
  for (let i = 0; i < 6; i++) { g.fillStyle = 'rgba(12,12,12,.22)'; g.beginPath(); g.ellipse(rnd() * w, rnd() * h, R(20, 70), R(10, 30), R(0, 3), 0, 7); g.fill(); }
});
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
  return canvasTex(512, 512, (g, w, h) => {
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
const facMat = (type, k) => FAC[type + k] || (FAC[type + k] = new THREE.MeshStandardMaterial({ map: facade(type, k), roughness: type === 'glass' ? .1 : .85, metalness: type === 'glass' ? .7 : 0, envMapIntensity: type === 'glass' ? 1.1 : .7 }));

// ---------------------------------------------------------------- lotes de geometría fusionada
const batches = new Map();
function push(mat, g) { if (!batches.has(mat)) batches.set(mat, []); batches.get(mat).push(g); }
function flush(cast = true) { for (const [mat, geos] of batches) { const m = new THREE.Mesh(mergeGeometries(geos, false), mat); m.castShadow = cast; m.receiveShadow = true; scene.add(m); } batches.clear(); }
function boxUV(w, h, d, uw, uh) { const g = new THREE.BoxGeometry(w, h, d); const uv = g.attributes.uv; for (let f = 0; f < 6; f++) { const sx = (f < 2 ? d : w) / uw, sy = (f === 2 || f === 3 ? d / uw : h / uh); for (let v = 0; v < 4; v++) { const i = f * 4 + v; uv.setXY(i, uv.getX(i) * sx, uv.getY(i) * sy); } } return g; }

// Instancias: una pieza = (geometría, material) con muchas matrices
class Parts {
  constructor() { this.map = new Map(); }
  add(key, geo, mat, matrix, color) { let p = this.map.get(key); if (!p) { p = { geo, mat, mats: [], cols: [] }; this.map.set(key, p); } p.mats.push(matrix.clone()); p.cols.push(color ?? null); }
  build(cast = true) {
    const out = {};
    for (const [k, p] of this.map) {
      const im = new THREE.InstancedMesh(p.geo, p.mat, p.mats.length);
      p.mats.forEach((m, i) => { im.setMatrixAt(i, m); if (p.cols[i] !== null) im.setColorAt(i, new THREE.Color(p.cols[i])); });
      if (p.cols.some(c => c !== null) && !im.instanceColor) { }
      im.castShadow = (typeof cast === 'function' ? cast(k) : cast) && !k.startsWith('nc:'); im.receiveShadow = true; scene.add(im); out[k] = im;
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
  G.shopCounter = mk([[3, 1, .8, 0, .5, 0], [.4, .25, .35, -.8, 1.12, 0]]);
}

// ---------------------------------------------------------------- casas (con interiores)
const houses = [];
function house(x, z, ry, locked) { houses.push({ x, z, ry, locked }); }
function buildHouses() {
  const P = new Parts(); const H = 3.2, T = .2;
  const wallM = new THREE.MeshStandardMaterial({ map: siding, roughness: .9 });
  const inM = new THREE.MeshStandardMaterial({ map: wallpaper, roughness: .95 });
  const roofM = new THREE.MeshStandardMaterial({ map: roofTex, roughness: .85 });
  const ceilM = std(0xe8e4dc, .95); const floorM = new THREE.MeshStandardMaterial({ map: woodFloor, roughness: .7 });
  const tileM = new THREE.MeshStandardMaterial({ map: tileFloor, roughness: .5 });
  const glassM = new THREE.MeshStandardMaterial({ color: 0x1d2834, roughness: .05, metalness: .6, envMapIntensity: 1.4 });
  const inWinM = new THREE.MeshBasicMaterial({ map: canvasTex(128, 128, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#dfe6ea'); gr.addColorStop(.55, '#c9d2d4'); gr.addColorStop(.62, '#7d8a6a'); gr.addColorStop(1, '#5a6650'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 8; i++) { g.fillStyle = 'rgba(70,90,60,.6)'; g.beginPath(); g.ellipse(rnd() * w, h * .6, R(8, 20), R(10, 22), 0, 0, 7); g.fill(); }
    g.fillStyle = '#eeeae0'; g.fillRect(0, 0, w, 7); g.fillRect(0, h - 7, w, 7); g.fillRect(0, 0, 7, h); g.fillRect(w - 7, 0, 7, h); g.fillRect(w / 2 - 3, 0, 6, h); g.fillRect(0, h / 2 - 3, w, 6);
  }), toneMapped: true });
  const frameM = std(0xeeeae0, .6), doorM = std(0x5a3a26, .6), plankM = std(0x8a6a40, .9);
  const fabric = std(0xffffff, .95), wood = std(0x8a6040, .7), woodD = std(0x4a3222, .6), white = std(0xf0eee8, .5), black = std(0x111214, .25, .2);
  const metalW = std(0xe0e2e2, .3, .6), stone = std(0xcfc8bc, .35), bookM = new THREE.MeshStandardMaterial({ map: bookTex, roughness: .8 });
  const cabM = new THREE.MeshStandardMaterial({ map: cabinetTex, roughness: .6 }), paintM = new THREE.MeshStandardMaterial({ map: paintingTex, roughness: .6 });
  const lampM = new THREE.MeshStandardMaterial({ color: 0xfff2d8, emissive: 0xfff2d8, emissiveIntensity: .6 });
  const wallC = [0xe8dfcf, 0xcfd8d6, 0xd9c7a8, 0xf1ece2, 0xbfa58a, 0xa9b8a0, 0xd8b8a8], roofC = [0x7a4a3a, 0x4f5457, 0x8a5a44, 0x5a4a42];
  const sofaC = [0x6a5a4a, 0x3a4a5a, 0x7a3a32, 0x4a5a3a, 0x8a8478], blanketC = [0x3a5a8a, 0x8a3a3a, 0xd8c8a8, 0x4a6a4a, 0x6a4a7a];
  const geo = {
    back: new THREE.BoxGeometry(12, H, T), side: new THREE.BoxGeometry(T, H, 14), front: new THREE.BoxGeometry(5.4, H, T), lintel: new THREE.BoxGeometry(1.2, 1.0, T),
    partA: new THREE.BoxGeometry(4, H, .12), partB: new THREE.BoxGeometry(.12, H, 4.4),
    floor: new THREE.PlaneGeometry(12, 14).rotateX(-Math.PI / 2), tiles: new THREE.PlaneGeometry(6, 6).rotateX(-Math.PI / 2), ceil: new THREE.PlaneGeometry(12, 14).rotateX(Math.PI / 2),
    win: new THREE.BoxGeometry(1.6, 1.3, .06), winF: new THREE.BoxGeometry(1.8, 1.5, .04), inWin: new THREE.PlaneGeometry(1.5, 1.2),
    linB: new THREE.PlaneGeometry(11.58, H), linS: new THREE.PlaneGeometry(13.58, H), linF: new THREE.PlaneGeometry(5.38, H),
    door: new THREE.BoxGeometry(1.15, 2.15, .06), plank: new THREE.BoxGeometry(1.9, .22, .06), step: new THREE.BoxGeometry(2.4, .16, 1.2),
  };
  const sh = new THREE.Shape(); sh.moveTo(-6.6, 0); sh.lineTo(0, 2.6); sh.lineTo(6.6, 0); sh.closePath();
  geo.roof = new THREE.ExtrudeGeometry(sh, { depth: 15, bevelEnabled: false }).translate(0, 0, -7.5);
  { const uv = geo.roof.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * .25, uv.getY(i) * .25); }
  const roofIdx = [];
  houses.forEach((h, hi) => {
    const { x, z, ry, locked } = h; const wc = pick(wallC);
    const A = (k, g, m, lx, ly, lz, lry = 0, col) => P.add(k, g, m, placeM(x, 0, z, ry, lx, ly, lz, lry), col);
    // muros exteriores
    A('back', geo.back, wallM, 0, H / 2, -7 + T / 2, 0, wc); A('side', geo.side, wallM, -6 + T / 2, H / 2, 0, 0, wc); A('side', geo.side, wallM, 6 - T / 2, H / 2, 0, 0, wc);
    A('front', geo.front, wallM, -3.3, H / 2, 7 - T / 2, 0, wc); A('front', geo.front, wallM, 3.3, H / 2, 7 - T / 2, 0, wc); A('lintel', geo.lintel, wallM, 0, 2.7, 7 - T / 2, 0, wc);
    // paredes interiores, piso y techo
    A('nc:linB', geo.linB, inM, 0, H / 2, -6.79); A('nc:linS', geo.linS, inM, -5.79, H / 2, 0, Math.PI / 2); A('nc:linS', geo.linS, inM, 5.79, H / 2, 0, -Math.PI / 2);
    A('nc:linF', geo.linF, inM, -3.3, H / 2, 6.79, Math.PI); A('nc:linF', geo.linF, inM, 3.3, H / 2, 6.79, Math.PI);
    A('partA', geo.partA, inM, -4, H / 2, -1); A('partA', geo.partA, inM, 4, H / 2, -1); A('partB', geo.partB, inM, 0, H / 2, -4.8);
    A('nc:floor', geo.floor, floorM, 0, .02, 0); A('nc:tiles', geo.tiles, tileM, 3, .03, -4); A('nc:ceil', geo.ceil, ceilM, 0, H - .01, 0);
    roofIdx.push(hi); A('roof', geo.roof, roofM, 0, H, 0, 0, pick(roofC));
    // ventanas (vidrio por fuera, luz de día por dentro)
    for (const [lx, lz, r] of [[-3.6, 7.03, 0], [3.6, 7.03, 0], [-3, -7.03, Math.PI], [3, -7.03, Math.PI], [-6.03, 3, -Math.PI / 2], [6.03, 3, Math.PI / 2], [-6.03, -4, -Math.PI / 2], [6.03, -4, Math.PI / 2]]) {
      A('winF', geo.winF, frameM, lx * .998, 1.7, lz * .998, r); A('win', geo.win, glassM, lx, 1.7, lz, r);
      const ix = lx === 0 ? 0 : (Math.abs(lx) > 6 ? Math.sign(lx) * 5.76 : lx), iz = Math.abs(lz) > 7 ? Math.sign(lz) * 6.76 : lz;
      A('nc:inWin', geo.inWin, inWinM, ix, 1.7, iz, r + Math.PI);
      if (locked && lz > 7) { A('plank', geo.plank, plankM, lx, 1.95, lz + .06, 0); P.add('plank', geo.plank, plankM, placeM(x, 0, z, ry, lx, 1.45, lz + .06, 0, 0, .35)); }
    }
    A('step', geo.step, std(0x9a958c, .9), 0, .08, 7.6);
    // puerta: abierta o cerrada con tablas
    if (locked) {
      A('door', geo.door, doorM, 0, 1.08, 7 - T / 2 + .02);
      P.add('plank', geo.plank, plankM, placeM(x, 0, z, ry, 0, 1.3, 7.06, 0, 0, .5)); P.add('plank', geo.plank, plankM, placeM(x, 0, z, ry, 0, .8, 7.06, 0, 0, -.4));
    } else A('door', geo.door, doorM, -.6 + .03, 1.08, 7 - .62, Math.PI / 2);
    // ---- muebles
    const sc = pick(sofaC);
    A('sofa', G.sofa, fabric, -5.3, 0, 3.2, 0, sc); A('nc:rug', G.rug, std(0xffffff, 1), -3.9, .035, 3.2, 0, pick([0x8a5a3a, 0x5a6a7a, 0x7a4a4a]));
    A('coffee', G.coffee, wood, -4.0, 0, 3.2); A('tvstand', G.tvstand, woodD, -2.3, 0, 3.2); A('tv', G.tv, black, -2.3, 0, 3.2);
    A('table', G.table, wood, 3.6, 0, 4.2); for (const [cx, cz, r] of [[3.1, 4.9, Math.PI], [4.1, 4.9, Math.PI], [3.1, 3.5, 0], [4.1, 3.5, 0]]) A('chair', G.chair, wood, cx, 0, cz, r);
    A('shelf', G.shelf, woodD, 5.6, 0, 1.4); A('books', new THREE.PlaneGeometry(1.1, 1.8), bookM, 5.42, .97, 1.4, -Math.PI / 2);
    A('painting', G.painting, paintM, 5.77, 1.75, 4.6); A('painting', G.painting, paintM, -5.77, 1.8, -4.4);
    A('counter', G.counter, cabM, 3.3, 0, -6.5); A('countertop', G.countertop, stone, 3.3, 0, -6.48); A('stove', G.stove, black, 2.0, 0, -6.5);
    A('fridge', G.fridge, metalW, 5.45, 0, -6.45); A('upper', G.upper, cabM, 2.8, 2.05, -6.72);
    A('bedframe', G.bedframe, woodD, -3.6, 0, -5.6); A('mattress', G.mattress, white, -3.6, 0, -5.6); A('blanket', G.blanket, fabric, -3.6, 0, -5.6, 0, pick(blanketC));
    A('night', G.night, woodD, -2.35, 0, -6.5); A('wardrobe', G.wardrobe, wood, -.5, 0, -4.4);
    A('nc:lampc', G.lampc, lampM, 0, H - .03, 3); A('nc:lampc', G.lampc, lampM, -3, H - .03, -4);
    // ---- colisiones (muros con hueco de puerta + muebles grandes)
    boxWorld(x, z, ry, 0, -7 + T / 2, 12, T, H); boxWorld(x, z, ry, -6 + T / 2, 0, T, 14, H); boxWorld(x, z, ry, 6 - T / 2, 0, T, 14, H);
    boxWorld(x, z, ry, -3.3, 7 - T / 2, 5.4, T, H); boxWorld(x, z, ry, 3.3, 7 - T / 2, 5.4, T, H);
    if (locked) boxWorld(x, z, ry, 0, 7 - T / 2, 1.2, T, H);
    boxWorld(x, z, ry, -4, -1, 4, .12, H); boxWorld(x, z, ry, 4, -1, 4, .12, H); boxWorld(x, z, ry, 0, -4.8, .12, 4.4, H);
    boxWorld(x, z, ry, -5.3, 3.2, .9, 2.1, .9); boxWorld(x, z, ry, -2.3, 3.2, .45, 1.7, 1.4); boxWorld(x, z, ry, 3.6, 4.2, 1.6, .9, .8);
    boxWorld(x, z, ry, 5.6, 1.4, .35, 1.2, 1.9); boxWorld(x, z, ry, 3.3, -6.5, 4.6, .62, .95); boxWorld(x, z, ry, 5.45, -6.45, .75, .7, 1.9);
    boxWorld(x, z, ry, -3.6, -5.6, 1.7, 2.15, .7); boxWorld(x, z, ry, -.5, -4.4, .6, 1.4, 2);
    // ---- interior y objetos
    if (!locked) {
      const [lx, lz] = toWorld(x, z, ry, 0, 0); const c = Math.abs(Math.round(Math.cos(ry)));
      interiors.push({ kind: 'house', x0: lx - (c ? 6 : 7), x1: lx + (c ? 6 : 7), z0: lz - (c ? 7 : 6), z1: lz + (c ? 7 : 6), cx: lx, cz: lz, h: H, roof: roofIdx.length - 1 });
      const spots = [[2.4, .95, -6.5, 'can'], [4.0, .95, -6.5, 'water'], [3.9, .78, 4.0, pick(['can', 'water'])], [-2.35, .52, -6.5, 'med'], [-4.0, .46, 3.0, pick(['can', 'ammo'])]];
      spots.forEach(([sx, sy, sz, k]) => { if (rnd() < .45) { const [wx, wz] = toWorld(x, z, ry, sx, sz); itemSpots.push({ x: wx, y: sy, z: wz, kind: k }); } });
    }
  });
  const outer = new Set(['back', 'side', 'front', 'lintel', 'roof', 'step', 'plank', 'door']);
  const ims = P.build(k => outer.has(k));
  return { roofs: ims.roof };
}

// ---------------------------------------------------------------- tiendas (con interiores)
const shops = [];
function buildShops() {
  const P = new Parts(); const H = 4.2, T = .25;
  const wallM = facMat('office', 1), inM = new THREE.MeshStandardMaterial({ map: wallpaper, color: 0xf4f2ec, roughness: .9 }), floorM = new THREE.MeshStandardMaterial({ map: tileFloor.clone(), roughness: .4 }); floorM.map.repeat.set(8, 6);
  const ceilM = std(0xf2f0ea, .9), roofM = std(0x4e4b46, .95), shelfM = std(0xdedede, .4, .5), glassM = new THREE.MeshStandardMaterial({ color: 0x1a2630, roughness: .04, metalness: .7, envMapIntensity: 1.5, transparent: true, opacity: .55 });
  const prodM = new THREE.MeshStandardMaterial({ map: productTex, roughness: .5 }), canM = new THREE.MeshStandardMaterial({ map: productTex, roughness: .35, metalness: .4 });
  const fridgeM = std(0xe8e8e8, .3, .4), glowM = new THREE.MeshBasicMaterial({ map: fridgeGlow }), counterM = std(0x6a5a4a, .6), lampM = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: .8 });
  const geo = { back: new THREE.BoxGeometry(20, H, T), side: new THREE.BoxGeometry(T, H, 14), front: new THREE.BoxGeometry(9, H, T), lintel: new THREE.BoxGeometry(2, 1.6, T),
    floor: new THREE.PlaneGeometry(20, 14).rotateX(-Math.PI / 2), ceil: new THREE.PlaneGeometry(20, 14).rotateX(Math.PI / 2), roof: new THREE.BoxGeometry(20.6, .5, 14.6),
    window: new THREE.PlaneGeometry(7.5, 2.6), linB: new THREE.PlaneGeometry(19.5, H), linS: new THREE.PlaneGeometry(13.5, H), linF: new THREE.PlaneGeometry(9, H), sign: new THREE.BoxGeometry(8, 1.1, .15), tube: new THREE.BoxGeometry(3, .05, .2) };
  const signs = [['ABARROTES', '#8a2a1a', '#ffe7b0'], ['FARMACIA', '#1a6a3a', '#ffffff'], ['TIENDA 24H', '#1d3f7a', '#ffd84a'], ['FERRETERÍA', '#c8761a', '#1a1208'], ['MINI SÚPER', '#5a1a5a', '#ffffff']];
  const signMats = signs.map(([t, b, f]) => new THREE.MeshStandardMaterial({ map: signTex(t, b, f), roughness: .6 }));
  const prodC = [0xc8362a, 0x2a6ad8, 0xf2c230, 0x3a9a4a, 0xeeeeee, 0x8a3a8a, 0xe87a2a, 0x2a8a8a, 0x8a5a2a];
  shops.forEach((s, si) => {
    const { x, z, ry } = s; const A = (k, g, m, lx, ly, lz, lry = 0, col) => P.add(k, g, m, placeM(x, 0, z, ry, lx, ly, lz, lry), col);
    const PP = new Parts(); // productos: una malla por tienda para que se recorte fuera de cámara
    A('back', geo.back, wallM, 0, H / 2, -7 + T / 2); A('side', geo.side, wallM, -10 + T / 2, H / 2, 0); A('side', geo.side, wallM, 10 - T / 2, H / 2, 0);
    A('front', geo.front, wallM, -5.5, H / 2, 7 - T / 2); A('front', geo.front, wallM, 5.5, H / 2, 7 - T / 2); A('lintel', geo.lintel, wallM, 0, H - .8, 7 - T / 2);
    A('nc:linB', geo.linB, inM, 0, H / 2, -6.74); A('nc:linS', geo.linS, inM, -9.74, H / 2, 0, Math.PI / 2); A('nc:linS', geo.linS, inM, 9.74, H / 2, 0, -Math.PI / 2);
    A('nc:linF', geo.linF, inM, -5.5, H / 2, 6.74, Math.PI); A('nc:linF', geo.linF, inM, 5.5, H / 2, 6.74, Math.PI);
    A('nc:win', geo.window, glassM, -5.5, 1.6, 7.02); A('nc:winIn', geo.window, glassM, -5.5, 1.6, 6.72, Math.PI); A('nc:winIn', geo.window, glassM, 5.5, 1.6, 6.72, Math.PI); A('nc:win', geo.window, glassM, 5.5, 1.6, 7.02);
    A('nc:floor', geo.floor, floorM, 0, .02, 0); A('nc:ceil', geo.ceil, ceilM, 0, H - .01, 0); A('roof', geo.roof, roofM, 0, H + .25, 0);
    P.add('sign' + (si % signs.length), geo.sign, signMats[si % signs.length], placeM(x, 0, z, ry, 0, H + .9, 7.05));
    for (let i = 0; i < 3; i++) A('nc:tube', geo.tube, lampM, -4 + i * 4, H - .05, 0);
    // estantes con productos
    for (const sz of [-3.6, -.6, 2.4]) {
      A('shelfU', G.shelfUnit, shelfM, -1, 0, sz);
      for (let lvl = 0; lvl < 4; lvl++) for (const side of [-1, 1]) {
        let px = -6.8; const y = .14 + lvl * .48;
        while (px < 4.8) { const can = rnd() < .45; const col = pick(prodC);
          if (rnd() < .82) PP.add(can ? 'nc:can' : 'nc:pbox', can ? G.can : G.pbox, can ? canM : prodM, placeM(x, 0, z, ry, px, y, sz + side * .24, 0), col);
          px += can ? .11 : .2; }
      }
      boxWorld(x, z, ry, -1, sz, 12.1, .95, 1.8);
      if (rnd() < .8) { const [wx, wz] = toWorld(x, z, ry, R(-6, 4), sz + .55); itemSpots.push({ x: wx, y: .62, z: wz, kind: pick(['can', 'can', 'water', 'water', 'med']) }); }
    }
    for (let i = 0; i < 5; i++) { A('fridgeU', G.fridgeU, fridgeM, -7.6 + i * 1.55, 0, -6.35); A('nc:fridgeGlass', G.fridgeGlass, glowM, -7.6 + i * 1.55, 0, -6.35); }
    boxWorld(x, z, ry, -4.5, -6.35, 7.8, .8, 2.1);
    A('shopCounter', G.shopCounter, counterM, 6.8, 0, 4.4); boxWorld(x, z, ry, 6.8, 4.4, 3, .8, 1);
    if (rnd() < .6) { const [wx, wz] = toWorld(x, z, ry, 6.2, 4.4); itemSpots.push({ x: wx, y: 1.03, z: wz, kind: pick(['ammo', 'med']) }); }
    // muros
    boxWorld(x, z, ry, 0, -7 + T / 2, 20, T, H); boxWorld(x, z, ry, -10 + T / 2, 0, T, 14, H); boxWorld(x, z, ry, 10 - T / 2, 0, T, 14, H);
    boxWorld(x, z, ry, -5.5, 7 - T / 2, 9, T, H); boxWorld(x, z, ry, 5.5, 7 - T / 2, 9, T, H);
    const [cx, cz] = toWorld(x, z, ry, 0, 0); const c = Math.abs(Math.round(Math.cos(ry)));
    for (const im of Object.values(PP.build(false))) { im.computeBoundingSphere(); }
    interiors.push({ kind: 'shop', x0: cx - (c ? 10 : 7), x1: cx + (c ? 10 : 7), z0: cz - (c ? 7 : 10), z1: cz + (c ? 7 : 10), cx, cz, h: H });
  });
  const shell = new Set(['back', 'side', 'front', 'lintel', 'roof']);
  P.build(k => shell.has(k) || k.startsWith('sign'));
}

// ---------------------------------------------------------------- edificios del centro (macizos)
const roofMat = std(0x4e4b46, .95), shopFront = std(0x1a2026, .08, .7, { envMapIntensity: 1.2 }), awn = std(0x2a2a2a, .6);
function building(x, z, w, d, h, type, k) {
  const m = facMat(type, k % 2); const uw = type === 'glass' ? 16 : 14, uh = type === 'glass' ? 22 : 20;
  const g = boxUV(w, h, d, uw, uh).translate(x, h / 2, z); push(m, g);
  push(roofMat, new THREE.BoxGeometry(w + .6, .8, d + .6).translate(x, h + .4, z));
  push(roofMat, new THREE.BoxGeometry(w * .3, R(2, 4), d * .25).translate(x + R(-w * .2, w * .2), h + 1.6, z + R(-d * .2, d * .2)));
  push(shopFront, new THREE.BoxGeometry(w + .3, 4.2, d + .3).translate(x, 2.1, z)); push(awn, new THREE.BoxGeometry(w + 1.2, .35, d + 1.2).translate(x, 4.4, z));
  addBox(x - w / 2 - .15, x + w / 2 + .15, z - d / 2 - .15, z + d / 2 + .15, h);
}

// ---------------------------------------------------------------- calles
function buildRoads() {
  const grassT = new THREE.TextureLoader().load('./assets/grass.jpg'); grassT.wrapS = grassT.wrapT = THREE.RepeatWrapping; grassT.repeat.set(300, 300); grassT.colorSpace = THREE.SRGBColorSpace; grassT.anisotropy = 4;
  const gnd = new THREE.Mesh(new THREE.PlaneGeometry(1800, 1800), new THREE.MeshStandardMaterial({ map: grassT, color: 0x9aa080, roughness: 1 }));
  gnd.rotation.x = -Math.PI / 2; gnd.position.y = -.02; gnd.receiveShadow = true; scene.add(gnd);
  const roads = [], walks = [], lines = [];
  for (let i = -HALF; i <= HALF; i += GRID) {
    roads.push(new THREE.PlaneGeometry(2 * HALF + ROAD, ROAD).rotateX(-Math.PI / 2).translate(0, .01, i));
    roads.push(new THREE.PlaneGeometry(ROAD, 2 * HALF + ROAD).rotateX(-Math.PI / 2).translate(i, .012, 0));
    for (const o of [-1, 1]) { walks.push(new THREE.BoxGeometry(2 * HALF + ROAD + 2 * WALK, .18, WALK).translate(0, .09, i + o * (ROAD / 2 + WALK / 2))); walks.push(new THREE.BoxGeometry(WALK, .18, 2 * HALF + ROAD + 2 * WALK).translate(i + o * (ROAD / 2 + WALK / 2), .09, 0)); }
    for (let t = -HALF; t < HALF; t += 10) { if (Math.abs(((t + HALF) % GRID)) < ROAD) continue; lines.push(new THREE.PlaneGeometry(4.5, .2).rotateX(-Math.PI / 2).translate(t, .03, i), new THREE.PlaneGeometry(.2, 4.5).rotateX(-Math.PI / 2).translate(i, .03, t)); }
  }
  roads.forEach(g => { const p = g.attributes.position, uv = g.attributes.uv; for (let k = 0; k < p.count; k++) uv.setXY(k, p.getX(k) / 12, p.getZ(k) / 12); });
  walks.forEach(g => { const p = g.attributes.position, uv = g.attributes.uv; for (let k = 0; k < p.count; k++) uv.setXY(k, (p.getX(k) + p.getY(k)) / 3, (p.getZ(k) + p.getY(k)) / 3); });
  const r = new THREE.Mesh(mergeGeometries(roads), new THREE.MeshStandardMaterial({ map: asphalt, roughness: .92, envMapIntensity: .5 })); r.receiveShadow = true; scene.add(r);
  const w = new THREE.Mesh(mergeGeometries(walks), new THREE.MeshStandardMaterial({ map: concrete, roughness: .9 })); w.receiveShadow = true; scene.add(w);
  const l = new THREE.Mesh(mergeGeometries(lines), std(0xe9e3cc, .6)); scene.add(l);
  // borde del mapa
  const E = HALF + 40; addBox(-E - 5, E + 5, -E - 5, -E, 50); addBox(-E - 5, E + 5, E, E + 5, 50); addBox(-E - 5, -E, -E, E, 50); addBox(E, E + 5, -E, E, 50);
}

// ---------------------------------------------------------------- árboles, autos, postes, basura
const trees = [], cars = [], lamps = [], bags = [], blood = [];
function buildTrees() {
  const trunk = new THREE.CylinderGeometry(.18, .3, 4, 7).translate(0, 2, 0);
  const crowns = []; for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2, r = i ? 1.4 : 0; const g = new THREE.IcosahedronGeometry(R(1.5, 2.1), 1); g.translate(Math.cos(a) * r, R(4.6, 6) + (i ? 0 : .8), Math.sin(a) * r); crowns.push(g); }
  const crown = mergeGeometries(crowns.map(g => g.toNonIndexed ? g : g)); crown.computeVertexNormals();
  const leafT = canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#4a6a32'; g.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { g.fillStyle = pick(['#2c4a20', '#4a6e32', '#5d7f3a', '#263f1c', '#6b8a40']); g.beginPath(); g.ellipse(rnd() * w, rnd() * h, R(2, 5), R(1, 3), R(0, 3), 0, 7); g.fill(); } });
  const T = new THREE.InstancedMesh(trunk, std(0x5a4632, .95), trees.length), C = new THREE.InstancedMesh(crown, new THREE.MeshStandardMaterial({ map: leafT, roughness: .85 }), trees.length);
  const m = new THREE.Matrix4(), c = new THREE.Color();
  trees.forEach(([x, z, s], i) => { m.compose(new THREE.Vector3(x, 0, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, R(0, 6), 0)), new THREE.Vector3(s, s, s)); T.setMatrixAt(i, m); C.setMatrixAt(i, m); C.setColorAt(i, c.setHSL(R(.2, .28), R(.35, .5), R(.45, .6))); addBox(x - .3, x + .3, z - .3, z + .3, 4); });
  T.castShadow = C.castShadow = true; T.receiveShadow = C.receiveShadow = true; scene.add(T, C);
}
function carGeos() {
  const s = new THREE.Shape(); const pts = [[-2.25, .32], [-2.25, .78], [-2.05, .95], [-1.05, 1.0], [-.62, 1.42], [.88, 1.45], [1.38, 1.02], [2.15, .94], [2.27, .72], [2.25, .32]];
  s.moveTo(...pts[0]); pts.slice(1).forEach(p => s.lineTo(...p)); s.closePath();
  const body = new THREE.ExtrudeGeometry(s, { depth: 1.74, bevelEnabled: true, bevelSize: .05, bevelThickness: .05, bevelSegments: 2 }).translate(0, 0, -.87);
  const w = new THREE.Shape(); [[-.98, 1.03], [-.58, 1.37], [.85, 1.4], [1.3, 1.03]].forEach((p, i) => i ? w.lineTo(...p) : w.moveTo(...p)); w.closePath();
  const glass = new THREE.ExtrudeGeometry(w, { depth: 1.86, bevelEnabled: false }).translate(0, 0, -.93);
  const wheels = mergeGeometries([[-1.4, -.82], [-1.4, .82], [1.45, -.82], [1.45, .82]].map(([x, z]) => new THREE.CylinderGeometry(.34, .34, .24, 14).rotateX(Math.PI / 2).translate(x, .34, z)));
  const lights = mergeGeometries([new THREE.BoxGeometry(.05, .14, .35).translate(2.27, .78, -.6), new THREE.BoxGeometry(.05, .14, .35).translate(2.27, .78, .6)]);
  return { body, glass, wheels, lights };
}
function buildCars() {
  const g = carGeos(); const n = cars.length;
  const B = new THREE.InstancedMesh(g.body, new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: .6, roughness: .38, clearcoat: .8, clearcoatRoughness: .2 }), n);
  const Gl = new THREE.InstancedMesh(g.glass, new THREE.MeshStandardMaterial({ color: 0x0c1116, roughness: .05, metalness: .5, envMapIntensity: 1.3 }), n);
  const Wh = new THREE.InstancedMesh(g.wheels, std(0x141414, .9), n); const Li = new THREE.InstancedMesh(g.lights, std(0xeeeeee, .2, .2), n);
  const m = new THREE.Matrix4(), c = new THREE.Color(); const cols = [0xd9d9d9, 0x151515, 0x6e1515, 0x1f3d66, 0x6f7277, 0xb19a68, 0x2b4a37, 0xa8acb0, 0x404850];
  cars.forEach(([x, z, ry, burnt], i) => {
    m.compose(new THREE.Vector3(x, 0, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(burnt ? .03 : 0, ry, burnt ? -.04 : 0)), new THREE.Vector3(1, 1, 1));
    [B, Gl, Wh, Li].forEach(im => im.setMatrixAt(i, m)); B.setColorAt(i, burnt ? c.set(0x1c1a18) : c.set(pick(cols))); Gl.setColorAt(i, c.set(burnt ? 0x050505 : 0xffffff));
    const ca = Math.abs(Math.cos(ry)), sa = Math.abs(Math.sin(ry)); const ex = 2.3 * ca + .95 * sa, ez = 2.3 * sa + .95 * ca; addBox(x - ex, x + ex, z - ez, z + ez, 1.5);
  });
  [B, Gl, Wh, Li].forEach(im => { im.castShadow = true; im.receiveShadow = true; scene.add(im); });
}
function buildLamps() {
  const pole = mergeGeometries([new THREE.CylinderGeometry(.09, .13, 8, 8).translate(0, 4, 0), new THREE.CylinderGeometry(.05, .05, 2.4, 6).rotateZ(Math.PI / 2).translate(-1.1, 7.9, 0), new THREE.BoxGeometry(.8, .16, .36).translate(-2.3, 7.85, 0)]);
  const im = new THREE.InstancedMesh(pole, std(0x2f3133, .45, .8), lamps.length); const m = new THREE.Matrix4();
  lamps.forEach(([x, z, ry], i) => { m.compose(new THREE.Vector3(x, 0, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), new THREE.Vector3(1, 1, 1)); im.setMatrixAt(i, m); addBox(x - .15, x + .15, z - .15, z + .15, 8); });
  im.castShadow = true; scene.add(im);
}
function buildClutter() {
  const bagG = new THREE.SphereGeometry(.4, 8, 6).scale(1, .75, .9).translate(0, .28, 0);
  const im = new THREE.InstancedMesh(bagG, std(0x16181a, .35, .1), bags.length); const m = new THREE.Matrix4();
  bags.forEach(([x, z], i) => { m.compose(new THREE.Vector3(x, .09, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, R(0, 6), 0)), new THREE.Vector3(R(.8, 1.2), R(.8, 1.2), R(.8, 1.2))); im.setMatrixAt(i, m); });
  im.castShadow = true; scene.add(im);
  const bt = canvasTex(256, 256, (g, w, h) => { for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(${R(55, 95) | 0},6,4,${R(.4, .85)})`; g.beginPath(); g.ellipse(128 + R(-60, 60), 128 + R(-60, 60), R(4, 34), R(4, 24), R(0, 3), 0, 7); g.fill(); } });
  bt.colorSpace = THREE.SRGBColorSpace;
  const bm = new THREE.InstancedMesh(new THREE.PlaneGeometry(2.4, 2.4).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: bt, transparent: true, roughness: 1, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), blood.length);
  blood.forEach(([x, z], i) => { m.compose(new THREE.Vector3(x, .045, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, R(0, 6), 0)), new THREE.Vector3(1, 1, 1)); bm.setMatrixAt(i, m); });
  bm.receiveShadow = true; scene.add(bm);
}

// ---------------------------------------------------------------- zona segura
function fireSprites(x, z) {
  const fireTex = canvasTex(64, 64, (g, w, h) => { const gr = g.createRadialGradient(32, 36, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,245,200,1)'); gr.addColorStop(.3, 'rgba(255,170,50,.9)'); gr.addColorStop(.7, 'rgba(230,70,10,.4)'); gr.addColorStop(1, 'rgba(150,20,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
  const grp = new THREE.Group(); grp.position.set(x, 0, z);
  for (let i = 0; i < 14; i++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: fireTex, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, color: new THREE.Color().setHSL(R(.03, .1), 1, R(.5, .65)) })); sp.userData = { y0: R(.1, .9), s0: R(.5, 1.1), ph: R(0, 6) }; sp.position.set(R(-.35, .35), sp.userData.y0, R(-.35, .35)); grp.add(sp); }
  scene.add(grp);
  const L = new THREE.PointLight(0xff8a30, 25, 22, 1.6); L.position.set(x, 1.3, z); scene.add(L);
  flicker.push({ light: L, grp, base: 25 });
}
function buildSafeZone() {
  const { x, z } = SAFE; const r = 44; const P = new Parts();
  const conc = new THREE.MeshStandardMaterial({ map: concrete, roughness: .9 });
  const plaza = new THREE.Mesh(new THREE.PlaneGeometry(2 * r + 4, 2 * r + 4).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: concrete.clone(), roughness: .9 })); plaza.material.map.repeat.set(16, 16); plaza.position.set(x, .02, z); plaza.receiveShadow = true; scene.add(plaza);
  const barrier = mergeGeometries([new THREE.BoxGeometry(3, .35, .7).translate(0, .175, 0), new THREE.BoxGeometry(3, .55, .38).translate(0, .62, 0), new THREE.BoxGeometry(3, .1, .2).translate(0, .95, 0)]);
  const fenceG = mergeGeometries([new THREE.BoxGeometry(.06, 2.2, .06).translate(-1.5, 2.1, 0), new THREE.BoxGeometry(3, .05, .05).translate(0, 3.15, 0), new THREE.BoxGeometry(3, .05, .05).translate(0, 1.05, 0)]);
  const meshT = canvasTex(64, 64, (g, w, h) => { g.clearRect(0, 0, w, h); g.strokeStyle = 'rgba(190,195,200,.9)'; g.lineWidth = 2; for (let i = -64; i < 128; i += 10) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 64, 64); g.moveTo(i + 64, 0); g.lineTo(i, 64); g.stroke(); } }, [3, 2]);
  const meshM = new THREE.MeshStandardMaterial({ map: meshT, transparent: true, alphaTest: .3, side: THREE.DoubleSide, metalness: .6, roughness: .5 });
  const meshG = new THREE.PlaneGeometry(3, 2.1).translate(0, 2.1, 0);
  // perímetro con 4 puertas
  for (const [dx, dz, ry] of [[0, -1, 0], [0, 1, 0], [-1, 0, Math.PI / 2], [1, 0, Math.PI / 2]]) {
    for (let t = -r + 1.5; t < r; t += 3) {
      if (Math.abs(t) < 5) continue;
      const px = x + (dx ? dx * r : t), pz = z + (dz ? dz * r : t);
      P.add('barrier', barrier, conc, placeM(px, 0, pz, ry, 0, 0, 0)); P.add('fence', fenceG, std(0x8a8e92, .5, .7), placeM(px, 0, pz, ry, 0, 0, 0)); P.add('nc:mesh', meshG, meshM, placeM(px, 0, pz, ry, 0, 0, 0));
    }
    const ax = dx ? 'z' : 'x';
    if (ax === 'x') { addBox(x - r, x - 5, z + dz * r - .4, z + dz * r + .4, 3.2); addBox(x + 5, x + r, z + dz * r - .4, z + dz * r + .4, 3.2); }
    else { addBox(x + dx * r - .4, x + dx * r + .4, z - r, z - 5, 3.2); addBox(x + dx * r - .4, x + dx * r + .4, z + 5, z + r, 3.2); }
    // sacos de arena en la puerta
    for (const o of [-1, 1]) { const sx = x + (dx ? dx * (r + 1.5) : o * 6), sz = z + (dz ? dz * (r + 1.5) : o * 6); P.add('sand', new THREE.BoxGeometry(2.2, .9, 1).translate(0, .45, 0), std(0x9a8a62, 1), placeM(sx, 0, sz, ry, 0, 0, 0)); boxWorld(sx, sz, ry, 0, 0, 2.2, 1, .9); }
  }
  // tiendas de campaña
  const tentS = new THREE.Shape(); tentS.moveTo(-1.6, 0); tentS.lineTo(0, 2); tentS.lineTo(1.6, 0); tentS.closePath();
  const tent = new THREE.ExtrudeGeometry(tentS, { depth: 3.2, bevelEnabled: false }).translate(0, 0, -1.6);
  const tentC = [0x4a5a3a, 0x3a4a5a, 0x7a5a3a, 0x5a6a4a, 0x6a3a2a];
  [[-22, -20, .3], [-14, -26, -.2], [20, -22, -.4], [26, -12, .2], [-26, 14, 1.5], [22, 22, 2.8], [-18, 26, -1.2]].forEach(([tx, tz, r2], i) => { P.add('tent', tent, std(0xffffff, .95), placeM(x + tx, 0, z + tz, r2, 0, 0, 0), tentC[i % 5]); addBox(x + tx - 1.7, x + tx + 1.7, z + tz - 1.7, z + tz + 1.7, 2); });
  // cajas, mesas, tanque de agua, generador, huerto
  const crate = new THREE.BoxGeometry(1, 1, 1).translate(0, .5, 0); const crateM = new THREE.MeshStandardMaterial({ map: canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#8a6a40'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 21) { g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(0, y, w, 2); } g.strokeStyle = '#5a4020'; g.lineWidth = 8; g.strokeRect(4, 4, w - 8, h - 8); g.beginPath(); g.moveTo(4, 4); g.lineTo(w - 4, h - 4); g.stroke(); }), roughness: .9 });
  [[8, -14], [9.1, -14], [8.5, -12.9], [-10, 10], [-10, 11.1], [14, 12]].forEach(([cx, cz]) => { P.add('crate', crate, crateM, placeM(x + cx, 0, z + cz, R(-.2, .2), 0, 0, 0)); addBox(x + cx - .55, x + cx + .55, z + cz - .55, z + cz + .55, 1); });
  P.add('table', G.table, std(0x8a6040, .7), placeM(x + 6, 0, z + 6, .4, 0, 0, 0)); addBox(x + 5.1, x + 6.9, z + 5.4, z + 6.6, .8);
  const tank = new THREE.CylinderGeometry(1.2, 1.2, 2.4, 16).translate(0, 1.6, 0); P.add('tank', tank, std(0x2a5a8a, .5, .2), placeM(x - 30, 0, z - 30, 0, 0, 0, 0)); addBox(x - 31.2, x - 28.8, z - 31.2, z - 28.8, 2.8);
  P.add('gen', new THREE.BoxGeometry(1.6, 1, 1).translate(0, .5, 0), std(0xc8a020, .5, .3), placeM(x + 30, 0, z - 30, .2, 0, 0, 0)); addBox(x + 29.1, x + 30.9, z - 30.6, z - 29.4, 1);
  for (let i = 0; i < 4; i++) { P.add('bed', new THREE.BoxGeometry(2, .35, 1.2).translate(0, .18, 0), std(0x5a4a2a, 1), placeM(x + 28, 0, z + 18 + i * 2, 0, 0, 0, 0)); P.add('nc:crop', new THREE.ConeGeometry(.25, .6, 5).translate(0, .6, 0), std(0x4a8a3a, .8), placeM(x + 28, 0, z + 18 + i * 2, 0, R(-.6, .6), 0, 0)); }
  // fogata con troncos y piedras
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; P.add('stone', new THREE.DodecahedronGeometry(.25, 0), std(0x7a7670, .9), placeM(x + Math.cos(a) * .9, .12, z + Math.sin(a) * .9, a, 0, 0, 0)); }
  for (let i = 0; i < 4; i++) P.add('log', new THREE.CylinderGeometry(.09, .1, 1.2, 6).rotateZ(Math.PI / 2), std(0x3a2a1a, .95), placeM(x, .15, z, i * .8, 0, 0, 0, 0, 0, .3));
  for (const [lx, lz, r2] of [[-2.6, 0, Math.PI / 2], [2.6, 0, Math.PI / 2], [0, 2.6, 0]]) { P.add('bench', new THREE.BoxGeometry(2.2, .45, .45).translate(0, .22, 0), std(0x5a4030, .9), placeM(x + lx, 0, z + lz, r2, 0, 0, 0)); boxWorld(x + lx, z + lz, r2, 0, 0, 2.2, .45, .45); }
  fireSprites(x, z); addBox(x - .9, x + .9, z - .9, z + .9, .6);
  // reflectores
  for (const [lx, lz] of [[-r + 2, -r + 2], [r - 2, -r + 2], [-r + 2, r - 2], [r - 2, r - 2]]) { P.add('pole', new THREE.CylinderGeometry(.1, .12, 7, 6).translate(0, 3.5, 0), std(0x3a3a3a, .5, .6), placeM(x + lx, 0, z + lz, 0, 0, 0, 0)); }
  // camión militar estacionado
  const truck = mergeGeometries([new THREE.BoxGeometry(2.4, 1.2, 7).translate(0, 1.3, 0), new THREE.BoxGeometry(2.4, 1.4, 2).translate(0, 2.4, 2.4), new THREE.BoxGeometry(2.5, 1.8, 4.6).translate(0, 2.8, -1.1)]);
  P.add('truck', truck, std(0x4a5236, .85), placeM(x - 34, 0, z + 8, 0, 0, 0, 0)); addBox(x - 35.3, x - 32.7, z + 4.4, z + 11.6, 3.5);
  P.add('truckW', mergeGeometries([[-1, 2.2], [1, 2.2], [-1, -2], [1, -2]].map(([wx, wz]) => new THREE.CylinderGeometry(.55, .55, .4, 12).rotateZ(Math.PI / 2).translate(wx * 1.25, .55, wz))), std(0x151515, .9), placeM(x - 34, 0, z + 8, 0, 0, 0, 0));
  P.build();
  // árboles de la plaza
  for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; trees.push([x + Math.cos(a) * 36, z + Math.sin(a) * 36, R(.9, 1.15)]); }
  itemSpots.push({ x: x + 6.2, y: .8, z: z + 6, kind: 'water' }, { x: x + 5.6, y: .8, z: z + 6.1, kind: 'can' }, { x: x + 8.5, y: 1.0, z: z - 13, kind: 'ammo' });
}

// ---------------------------------------------------------------- parque
function buildPark() {
  const { x, z } = PARK; const s = 92;
  const gt = new THREE.TextureLoader().load('./assets/grass.jpg'); gt.wrapS = gt.wrapT = THREE.RepeatWrapping; gt.repeat.set(18, 18); gt.colorSpace = THREE.SRGBColorSpace;
  const g = new THREE.Mesh(new THREE.PlaneGeometry(s, s).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: gt, color: 0xb8c49a, roughness: 1 })); g.position.set(x, .03, z); g.receiveShadow = true; scene.add(g);
  const pathM = new THREE.MeshStandardMaterial({ map: concrete, color: 0xd8ccb0, roughness: 1 });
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
  scene = sc; furnitureGeos(); buildRoads();
  let k = 0;
  for (let bx = -HALF; bx < HALF; bx += GRID) for (let bz = -HALF; bz < HALF; bz += GRID) {
    const cx = bx + GRID / 2, cz = bz + GRID / 2; const inner = GRID - ROAD - 2 * WALK; // 94
    if (cx === SAFE.x && cz === SAFE.z) continue;
    if (cx === PARK.x && cz === PARK.z) continue;
    if (isSuburb(cx, cz)) {
      for (const lx of [-30, 0, 30]) for (const [lz, ry] of [[-28, Math.PI], [28, 0]]) house(cx + lx, cz + lz, ry, rnd() < .35);
      for (let i = 0; i < 8; i++) trees.push([cx + R(-44, 44), cz + R(-8, 8), R(.8, 1.2)]);
      continue;
    }
    // centro: una tienda en la orilla sur, el resto edificios
    const shopAt = [cx + pick([-28, 0, 28]), cz + inner / 2 - 8];
    shops.push({ x: shopAt[0], z: shopAt[1], ry: 0 });
    const dist = Math.hypot(cx, cz); const tall = Math.max(0, 1 - dist / 380);
    for (const ix of [-1, 0, 1]) for (const iz of [-1, 0, 1]) {
      const x = cx + ix * 31, z = cz + iz * 31;
      if (iz === 1 && Math.abs(x - shopAt[0]) < 16) continue;
      const w = R(20, 27), d = R(20, 27), h = R(12, 24) + tall * tall * R(20, 90);
      const type = h > 60 ? pick(['glass', 'glass', 'office']) : pick(['office', 'apt', 'brick', 'office', 'apt']);
      building(x, z, w, d, h, type, k++);
    }
  }
  flush();
  buildSafeZone(); buildPark();
  const houseData = buildHouses(); buildShops();
  // autos, postes, basura, sangre en calles
  for (let i = -HALF; i <= HALF; i += GRID) for (let t = -HALF + 12; t < HALF - 12; t += R(9, 26)) {
    if (Math.abs(((t + HALF) % GRID) - 0) < ROAD || Math.abs(((t + HALF) % GRID) - GRID) < ROAD) continue;
    const nearSafe = (px, pz) => Math.abs(px - SAFE.x) < 50 && Math.abs(pz - SAFE.z) < 50;
    if (rnd() < .28) { const side = pick([-1, 1]); const px = t, pz = i + side * (ROAD / 2 - 1.6); if (!nearSafe(px, pz)) cars.push([px, pz, (side > 0 ? 0 : Math.PI) + R(-.08, .08), rnd() < .15]); }
    if (rnd() < .22) { const side = pick([-1, 1]); const px = i + side * (ROAD / 2 - 1.6), pz = t; if (!nearSafe(px, pz)) cars.push([px, pz, (side > 0 ? -Math.PI / 2 : Math.PI / 2) + R(-.08, .08), rnd() < .15]); }
    if (rnd() < .05) cars.push([t, i + R(-3, 3), R(0, 6), rnd() < .5]);
    if (rnd() < .35) bags.push([t + R(-2, 2), i + pick([-1, 1]) * (ROAD / 2 + R(.6, 3))]);
    if (rnd() < .3) bags.push([i + pick([-1, 1]) * (ROAD / 2 + R(.6, 3)), t + R(-2, 2)]);
    if (rnd() < .12) blood.push([t + R(-6, 6), i + R(-6, 6)]);
    if (rnd() < .06) itemSpots.push({ x: t + R(-2, 2), y: .2, z: i + pick([-1, 1]) * (ROAD / 2 + 2), kind: pick(['can', 'water', 'ammo', 'ammo']) });
  }
  for (let i = -HALF; i <= HALF; i += GRID) for (let t = -HALF + 15; t < HALF; t += 30) { lamps.push([t, i + ROAD / 2 + 1, Math.PI / 2]); lamps.push([i - ROAD / 2 - 1, t + 15, 0]); }
  buildTrees(); buildCars(); buildLamps(); buildClutter();
  return houseData;
}

// punto aleatorio en una calle (para zombies)
export function roadPoint() {
  const i = -HALF + Math.floor(rnd() * 7) * GRID; const t = R(-HALF, HALF); const o = R(-ROAD / 2 + 1, ROAD / 2 - 1);
  return rnd() < .5 ? { x: t, z: i + o } : { x: i + o, z: t };
}
export function updateWorld(t) {
  for (const f of flicker) {
    f.light.intensity = f.base * (.8 + .25 * Math.sin(t * 13) + .15 * Math.sin(t * 29.7));
    f.grp.children.forEach(sp => { const u = sp.userData; const k = (t * 1.4 + u.ph) % 1; sp.position.y = u.y0 + k * 1.1; sp.scale.setScalar(u.s0 * (1 - k * .7)); sp.material.opacity = 1 - k; });
  }
}
export { colliders };
