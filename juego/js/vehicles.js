// Vehículos hechos con código: carrocería con salpicaderas, cristales, defensas, faros, llantas con rin,
// espejos, manijas y placas. Los mismos modelos se usan en la ciudad (instanciados) y en el campo.
// Convención: el frente apunta a +x, el ancho va en z y el suelo es y = 0.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rng, HI } from './tex.js';
import * as MU from './mundo.js';

// ---------------------------------------------------------------- textura de suciedad (se multiplica por el color de cada carro)
function grimeTex() {
  const W = HI ? 512 : 256, H = W / 2, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), r = rng(4321), k = W / 512;
  g.fillStyle = '#fff'; g.fillRect(0, 0, W, H);
  // polvo y lodo de abajo hacia arriba
  let gr = g.createLinearGradient(0, H, 0, H * .68); gr.addColorStop(0, 'rgba(92,78,58,.55)'); gr.addColorStop(.5, 'rgba(110,96,74,.18)'); gr.addColorStop(1, 'rgba(110,96,74,0)'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  // polvo encima (techo y cofre)
  gr = g.createLinearGradient(0, 0, 0, H * .2); gr.addColorStop(0, 'rgba(150,140,120,.25)'); gr.addColorStop(1, 'rgba(150,140,120,0)'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  // salpicaduras de lodo
  for (let i = 0; i < 160; i++) { const x = r() * W, y = H - Math.pow(r(), 2) * H * .32; g.fillStyle = `rgba(${70 + r() * 30 | 0},${58 + r() * 20 | 0},${40 + r() * 15 | 0},${(.15 + r() * .35).toFixed(2)})`; g.beginPath(); g.ellipse(x, y, (1 + r() * 4) * k, (1 + r() * 3) * k, r() * 3, 0, 7); g.fill(); }
  // óxido en manchas (más abajo y en las orillas)
  for (let i = 0; i < 16; i++) { const x = r() * W, y = H * (.5 + r() * .5), s = (3 + r() * 12) * k, rg = g.createRadialGradient(x, y, 0, x, y, s); rg.addColorStop(0, 'rgba(118,58,24,.55)'); rg.addColorStop(.6, 'rgba(140,76,34,.22)'); rg.addColorStop(1, 'rgba(140,76,34,0)'); g.fillStyle = rg; g.fillRect(x - s, y - s, 2 * s, 2 * s); }
  // escurrimientos desde las ventanas
  for (let i = 0; i < 50; i++) { const x = r() * W, y = H * (.2 + r() * .3), l = H * (.1 + r() * .3); gr = g.createLinearGradient(0, y, 0, y + l); gr.addColorStop(0, 'rgba(60,52,40,.35)'); gr.addColorStop(1, 'rgba(60,52,40,0)'); g.fillStyle = gr; g.fillRect(x, y, (1 + r() * 3) * k, l); }
  // rayones
  g.lineWidth = Math.max(1, k); for (let i = 0; i < 70; i++) { const x = r() * W, y = H * (.3 + r() * .6); g.strokeStyle = r() < .5 ? 'rgba(255,255,255,.35)' : 'rgba(30,30,30,.35)'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - .5) * 60 * k, y + (r() - .5) * 8 * k); g.stroke(); }
  // abolladuras: sombras suaves
  for (let i = 0; i < 18; i++) { const x = r() * W, y = H * (.3 + r() * .5), s = (8 + r() * 20) * k, rg = g.createRadialGradient(x - s * .3, y - s * .3, 0, x, y, s); rg.addColorStop(0, 'rgba(0,0,0,.25)'); rg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = rg; g.fillRect(x - s, y - s, 2 * s, 2 * s); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

// ---------------------------------------------------------------- materiales compartidos (todos los carros del juego)
export const VMAT = {
  paint: new THREE.MeshStandardMaterial({ map: grimeTex(), roughness: .5, metalness: .12, envMapIntensity: .9 }),
  glass: new THREE.MeshStandardMaterial({ color: 0x19222a, roughness: .06, metalness: .35, envMapIntensity: 1.6 }),
  misc: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .82, metalness: .05 }),
};

// ---------------------------------------------------------------- tipos
// L largo, W ancho, cl altura de la panza, wr radio de llanta, wx posiciones de ejes, belt línea de cintura,
// roof techo, a0/a1 parabrisas (abajo/arriba), c1/c0 medallón (arriba/abajo), pil postes extra, nose/tail perfiles
const D = {
  sedan: { L: 4.5, W: 1.78, cl: .3, wr: .32, wx: [1.38, -1.35], belt: .98, roof: 1.44, a0: .92, a1: .2, c1: -.95, c0: -1.45, pil: [-.38], door: [.85, -.35],
    nose: [[2.25, .34], [2.27, .7], [2.12, .84], [.95, .94]], tail: [[-1.5, .99], [-2.15, .96], [-2.26, .86], [-2.25, .34]], hl: .72, tl: .86 },
  hatch: { L: 3.9, W: 1.7, cl: .3, wr: .31, wx: [1.22, -1.18], belt: .98, roof: 1.46, a0: .82, a1: .12, c1: -1.55, c0: -1.85, pil: [-.48], door: [.75, -.45],
    nose: [[1.95, .34], [1.97, .7], [1.8, .84], [.85, .95]], tail: [[-1.9, .98], [-1.95, .7], [-1.95, .34]], hl: .74, tl: .95 },
  suv: { L: 4.7, W: 1.92, cl: .42, wr: .38, wx: [1.45, -1.45], belt: 1.18, roof: 1.82, a0: 1.05, a1: .35, c1: -2.05, c0: -2.2, pil: [-.4, -1.35], door: [1, -.4],
    nose: [[2.35, .5], [2.37, .95], [2.22, 1.08], [1.1, 1.16]], tail: [[-2.25, 1.18], [-2.35, 1.05], [-2.35, .5]], hl: .92, tl: 1.12 },
  pickup: { L: 5.3, W: 1.92, cl: .45, wr: .38, wx: [1.75, -1.65], belt: 1.15, roof: 1.78, a0: 1.3, a1: .65, c1: -.42, c0: -.5, pil: [.1], door: [1.25, .1], bed: [-.6, -2.6, 1.15],
    nose: [[2.65, .5], [2.67, .98], [2.5, 1.08], [1.35, 1.14]], tail: [[-2.65, 1.15], [-2.67, .5]], hl: .92, tl: .98, chrome: true },
  van: { L: 4.9, W: 1.92, cl: .36, wr: .34, wx: [1.6, -1.55], belt: 1.08, roof: 1.98, a0: 1.75, a1: 1.05, c1: -2.4, c0: -2.45, pil: [.2, -.85, -1.7], door: [1.05, .2],
    nose: [[2.45, .4], [2.47, .88], [2.25, 1.02], [1.8, 1.07]], tail: [[-2.47, 1.0], [-2.47, .4]], hl: .84, tl: 1.05 },
  amb: { L: 5.7, W: 2.02, cl: .4, wr: .37, wx: [1.95, -1.65], belt: 1.12, roof: 2.1, a0: 2.4, a1: 1.75, c1: .85, c0: .85, pil: [1.3], door: [1.7, .9], box: [.85, 2.65],
    nose: [[2.85, .42], [2.87, .9], [2.6, 1.05], [2.45, 1.1]], tail: [[-2.85, 2.65], [-2.85, .42]], hl: .86, tl: 1.2, stripe: 0xc0201a },
  truck: { L: 7.4, W: 2.3, cl: .62, wr: .5, wx: [2.6, -2.2], belt: 1.6, roof: 2.75, a0: 3.55, a1: 3.4, c1: 2.1, c0: 2.1, pil: [2.8], door: [3.3, 2.3], box: [1.9, 3.4], gap: [1.9, 2.05],
    nose: [[3.7, .65], [3.72, 1.55], [3.62, 1.6]], tail: [[-3.7, 3.4], [-3.7, .65]], hl: 1.0, tl: 1.0, cargo: 0xd2d0c6 },
  bus: { L: 11, W: 2.5, cl: .4, wr: .5, wx: [3.6, -3.4], belt: 1.4, roof: 3.05, a0: 5.5, a1: 5.42, c1: -5.4, c0: -5.4, pil: [], bus: true,
    nose: [[5.5, .42], [5.52, 1.4]], tail: [[-5.5, .42]], hl: .8, tl: 1.0 },
};
D.taxi = { ...D.sedan, sign: 0xe8c818 };
D.police = { ...D.sedan, bar: true };
D.army = { ...D.truck, cargo: 0x4e5338, nose: D.truck.nose };
export const VTYPES = Object.keys(D);
export const vsize = t => { const d = D[t] || D.sedan; return { L: d.L, W: d.W, H: d.box ? d.box[1] : d.bus ? d.roof : d.roof } };

// colores reales: muchos blancos, grises y negros; pocos colores vivos
const PAL = [0xe4e4e2, 0xe4e4e2, 0xdedcd6, 0x1a1a1c, 0x1a1a1c, 0x8a8d92, 0x8a8d92, 0x5c6066, 0xa8acb0, 0x7a1612, 0x1f3a66, 0x2a4a38, 0xb8a27a, 0x6a2c1c, 0xc8c0a8, 0x30363e];
export function vcolor(type, r) {
  if (type === 'police') return r() < .5 ? 0x15192a : 0xe8e8e8;
  if (type === 'amb') return 0xf0efea; if (type === 'army') return 0x4b5236; if (type === 'taxi') return r() < .6 ? 0xd8b820 : 0xe8e8e8;
  if (type === 'bus') return [0xd8d8d0, 0x2a5a9a, 0xc8a030, 0x9a2a22][Math.floor(r() * 4)];
  if (type === 'truck') return [0xe8e8e6, 0x9a2018, 0x1f3a66, 0x3a3a3c][Math.floor(r() * 4)];
  return PAL[Math.floor(r() * PAL.length)];
}

// ---------------------------------------------------------------- geometría
const C = new THREE.Color();
function col(g, hex) { g = g.index ? g.toNonIndexed() : g; const n = g.attributes.position.count, a = new Float32Array(n * 3); C.set(hex); for (let i = 0; i < n; i++) { a[i * 3] = C.r; a[i * 3 + 1] = C.g; a[i * 3 + 2] = C.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; }
const box = (w, h, d, x, y, z, hex) => col(new THREE.BoxGeometry(w, h, d).translate(x, y, z), hex);
const ni = g => (g.index ? g.toNonIndexed() : g);
// barra delgada entre dos puntos del perfil (postes del techo), a una distancia z del centro
function strut(ax, ay, bx, by, z, t = .09, d = .06) { const l = Math.hypot(bx - ax, by - ay); return new THREE.BoxGeometry(l + t * .6, t, d).rotateZ(Math.atan2(by - ay, bx - ax)).translate((ax + bx) / 2, (ay + by) / 2, z); }
function uvSide(g, L, H) { const p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + L / 2) / L + p.getZ(i) * .05, p.getY(i) / H); return g; }

const CACHE = {};
// lo = versión sencilla para carros lejanos (menos triángulos, sin manijas ni espejos)
export function vehicleGeos(type, lo = false) {
  const key = type + (lo ? ':lo' : ''); if (CACHE[key]) return CACHE[key];
  const d = D[type] || D.sedan, { L, W, cl, wr, belt, roof } = d, H = d.box ? d.box[1] : roof;
  const BV = .07; // biselado de las orillas
  // perfil lateral: panza con huecos para las llantas, frente, cintura, caja y cola
  const s = new THREE.Shape(), ra = wr + .1, wx = [...d.wx].sort((a, b) => a - b);
  const tail = d.tail, nose = d.nose;
  s.moveTo(tail[tail.length - 1][0], cl);
  for (const x of wx) { s.lineTo(x - ra, cl); s.absarc(x, wr, ra, Math.PI, 0, true); }
  s.lineTo(nose[0][0], cl);
  for (const p of nose) s.lineTo(p[0], p[1]);
  if (d.bus) { s.lineTo(L / 2 - .05, roof); s.lineTo(-L / 2, roof); }
  else if (d.box) { // cabina baja y caja alta atrás
    if (d.gap) { s.lineTo(d.a0, belt); s.lineTo(d.gap[1], belt); s.lineTo(d.gap[1], cl + .35); s.lineTo(d.gap[0], cl + .35); s.lineTo(d.gap[0], d.box[1]); }
    else { s.lineTo(d.a0, belt); s.lineTo(d.box[0], belt); s.lineTo(d.box[0], d.box[1]); }
  } else if (d.bed) { s.lineTo(d.a0, belt); s.lineTo(d.c0, belt); s.lineTo(d.bed[0], belt); }
  else { s.lineTo(d.a0, belt); s.lineTo(d.c0, belt); }
  for (const p of tail) s.lineTo(p[0], p[1]);
  const body = lo ? new THREE.ExtrudeGeometry(s, { depth: W, curveSegments: 2, bevelEnabled: false }).translate(0, 0, -W / 2)
    : new THREE.ExtrudeGeometry(s, { depth: W - 2 * BV, curveSegments: 4, bevelEnabled: true, bevelSize: .045, bevelThickness: BV, bevelSegments: 1 }).translate(0, 0, -(W - 2 * BV) / 2);
  const paint = [ni(body)];
  const glass = [], misc = [];
  const Wg = W - .2; // los cristales quedan un poco adentro (la "cintura" del carro)
  if (d.bus) {
    // franja de ventanas que atraviesa la carrocería y parabrisas grande
    glass.push(ni(new THREE.BoxGeometry(L - 1.4, roof - belt - .55, W + .03).translate(-.35, belt + (roof - belt - .55) / 2 + .15, 0)));
    glass.push(ni(new THREE.BoxGeometry(.05, roof - .9, W - .3).translate(L / 2 + .08, .55 + (roof - .9) / 2 + .15, 0)));
    for (let x = -L / 2 + 1.1; x < L / 2 - .9; x += 1.25) for (const z of [-1, 1]) paint.push(ni(new THREE.BoxGeometry(.12, roof - belt - .5, .04).translate(x, belt + (roof - belt - .55) / 2 + .15, z * (W / 2 + .03))));
    misc.push(box(.9, 1.9, .04, L / 2 - 1.2, 1.35, W / 2 + .02, 0x1a1c1e)); // puerta
    misc.push(box(.3, .3, W - .3, L / 2 + .02, roof - .25, 0, 0x101010)); // letrero de ruta
  } else {
    const gTop = roof - .05, front = d.box ? (d.gap ? d.gap[1] : d.box[0]) : d.c0;
    const gs = new THREE.Shape(); gs.moveTo(d.a0 + .02, belt - .03); gs.lineTo(d.a1, gTop); gs.lineTo(d.box ? front : d.c1, gTop); gs.lineTo(d.box ? front : d.c0 - .02, belt - .03); gs.closePath();
    glass.push(ni(new THREE.ExtrudeGeometry(gs, { depth: Wg, bevelEnabled: false }).translate(0, 0, -Wg / 2)));
    // techo y postes en el color del carro
    const rx0 = d.box ? front : d.c1, rx1 = d.a1;
    paint.push(ni(new THREE.BoxGeometry(rx1 - rx0 + .08, .07, Wg + .04).translate((rx0 + rx1) / 2, gTop + .03, 0)));
    for (const z of [-1, 1]) {
      const zz = z * (Wg / 2 + .01);
      paint.push(ni(strut(d.a0, belt, d.a1, gTop, zz)));
      if (!d.box) paint.push(ni(strut(d.c0, belt, d.c1, gTop, zz)));
      for (const x of d.pil) paint.push(ni(new THREE.BoxGeometry(.1, gTop - belt, .06).translate(x, (belt + gTop) / 2, zz)));
    }
    // postes del parabrisas y del medallón (de frente)
    if (!lo) for (const z of [-1, 1]) paint.push(ni(strut(d.a0, belt, d.a1, gTop, z * (Wg / 2 - .03), .1, .1)));
  }
  // caja de carga (camión), batea (pickup)
  if (d.cargo) { const y0 = cl + .3, y1 = d.box[1] + .02; misc.push(box(d.box[0] + L / 2 + .04, y1 - y0, W + .05, (d.box[0] - L / 2) / 2, (y0 + y1) / 2, 0, d.cargo)); for (let x = -L / 2 + .6; x < d.box[0] - .3; x += .9) for (const z of [-1, 1]) misc.push(box(.05, y1 - y0 - .1, .02, x, (y0 + y1) / 2, z * (W / 2 + .04), d.cargo === 0xd2d0c6 ? 0xb0aea4 : 0x3e4230)); }
  if (d.bed) { misc.push(box(d.bed[0] - d.bed[1] - .2, .04, W - .3, (d.bed[0] + d.bed[1]) / 2, d.bed[2] + .005, 0, 0x1c1c1e)); misc.push(box(.06, .3, W - .3, d.bed[0] + .05, d.bed[2] + .15, 0, 0x2a2a2a)); }
  if (d.stripe) for (const z of [-1, 1]) misc.push(box(L - .4, .22, .02, -.1, belt + .05, z * (W / 2 + .07), d.stripe));
  if (d.stripe) for (const z of [-1, 1]) { misc.push(box(.6, .16, .02, -1, 1.85, z * (W / 2 + .07), d.stripe)); misc.push(box(.16, .6, .02, -1, 1.85, z * (W / 2 + .07), d.stripe)); }
  // defensas, parrilla, faros, calaveras y placas
  const nx = nose[0][0], tx = tail[tail.length - 1][0], bumper = d.chrome ? 0xb8b8b4 : 0x232426;
  misc.push(box(.18, .2, W + .02, nx + .06, cl + .14, 0, bumper), box(.18, .2, W + .02, tx - .06, cl + .14, 0, bumper));
  misc.push(box(.05, Math.min(.22, d.hl - cl - .2), W * .42, nx + .045, d.hl - .02, 0, 0x121314));
  for (const z of [-1, 1]) {
    misc.push(box(.07, .15, d.bus ? .3 : .36, nx + .04, d.hl, z * (W / 2 - .3), 0xeeeee6));
    misc.push(box(.07, .14, .3, tx - .04, d.tl, z * (W / 2 - .28), 0x8a0e0c));
    misc.push(box(.07, .05, .3, tx - .04, d.tl - .1, z * (W / 2 - .28), 0xd88a20));
  }
  if (!lo) misc.push(box(.03, .13, .34, nx + .16, cl + .14, 0, 0xdcdcd0), box(.03, .13, .34, tx - .16, cl + .14, 0, 0xdcdcd0));
  // espejos y manijas
  if (!d.bus && !lo) for (const z of [-1, 1]) {
    misc.push(box(.1, .1, .2, d.a0 - .05, belt + .1, z * (W / 2 + .09), 0x1a1a1a));
    for (const x of d.door) misc.push(box(.16, .035, .03, x - .25, belt - .1, z * (W / 2 + .02), 0x303030));
  }
  // torreta de patrulla, letrero de taxi, torreta de ambulancia
  if (d.bar) { misc.push(box(.3, .1, W * .75, (d.a1 + d.c1) / 2, roof + .1, 0, 0x202020)); misc.push(box(.26, .1, W * .33, (d.a1 + d.c1) / 2, roof + .17, -W * .2, 0xd02020), box(.26, .1, W * .33, (d.a1 + d.c1) / 2, roof + .17, W * .2, 0x2040d0)); }
  if (d.sign) misc.push(box(.25, .16, .6, (d.a1 + d.c1) / 2, roof + .1, 0, d.sign));
  if (d.stripe) misc.push(box(.25, .14, .9, 1.7, d.box[1] + .07, 0, 0xd02020));
  // llantas con rin
  const tyreW = d.bus || d.box ? .32 : .24, tz = W / 2 - tyreW / 2 - .04;
  for (const x of d.wx) for (const z of [-1, 1]) {
    misc.push(col(new THREE.CylinderGeometry(wr, wr, tyreW, lo ? 6 : 12).rotateX(Math.PI / 2).translate(x, wr, z * tz), 0x151515));
    if (!lo) misc.push(col(new THREE.CylinderGeometry(wr * .55, wr * .55, tyreW + .02, 8, 1).rotateX(Math.PI / 2).translate(x, wr, z * tz), d.box || d.bus ? 0x6a6c6e : 0x55575a));
  }
  // panza oscura
  misc.push(box(L * .82, .12, W - .4, 0, cl + .02, 0, 0x0e0e0e));
  const P = mergeGeometries(paint.map(g => { g.deleteAttribute('color'); return g; }), false); uvSide(P, L, H); P.computeBoundingSphere();
  const G = mergeGeometries(glass.map(g => { if (g.attributes.color) g.deleteAttribute('color'); return g; }), false);
  const M = mergeGeometries(misc.map(g => { g.deleteAttribute('uv'); return g; }), false);
  // puerta suelta (para dejarla abierta): panel con el marco de la ventana, bisagra en el origen, se extiende hacia -x
  let door = null;
  if (d.door && !d.bus && !d.box && !lo) {
    const dl = d.door[0] - d.door[1], top = roof - .07;
    const dp = [new THREE.BoxGeometry(dl, belt - cl - .12, .07).translate(-dl / 2, (belt + cl + .12) / 2, 0), new THREE.BoxGeometry(dl, .06, .05).translate(-dl / 2, top, 0), new THREE.BoxGeometry(.06, top - belt, .05).translate(-dl + .03, (top + belt) / 2, 0)].map(ni);
    door = { geo: mergeGeometries(dp, false), x: d.door[0], len: dl };
    uvSide(door.geo, L, H);
  }
  return (CACHE[key] = { paint: P, glass: G, misc: M, door, L, W, H, wr });
}

// ---------------------------------------------------------------- colocación
// o: { y, pitch (nariz arriba), roll, flip: 0 normal | 1 de techo | 2 de lado, sink (sin llantas) }
const _q = new THREE.Quaternion(), _e = new THREE.Euler(0, 0, 0, 'YXZ'), _v = new THREE.Vector3(), _s = new THREE.Vector3(1, 1, 1);
export function vehicleMatrix(m, type, x, z, ry, o = {}) {
  const sz = vsize(type); const lift = o.flip === 1 ? sz.H + .02 : o.flip === 2 ? sz.W / 2 : 0;
  _e.set((o.roll || 0) + (o.flip === 1 ? Math.PI : o.flip === 2 ? Math.PI / 2 : 0), ry, o.pitch || 0, 'YXZ');
  return m.compose(_v.set(x, (o.y || 0) + lift - (o.sink || 0), z), _q.setFromEuler(_e), _s);
}
const _d = new THREE.Matrix4(), _r = new THREE.Matrix4();
// matriz de la puerta abierta: side 1 = derecha (+z), -1 = izquierda; ang en radianes
export function doorMatrix(out, carM, type, side, ang) {
  const g = vehicleGeos(type); if (!g.door) return null;
  _d.makeTranslation(g.door.x, 0, side * (g.W / 2 - .02)); _r.makeRotationY(side * ang);
  return out.copy(carM).multiply(_d).multiply(_r);
}
// caja de colisión aproximada (eje alineado) de un carro girado
export function vehicleBox(type, x, z, ry, flip) {
  const s = vsize(type), ca = Math.abs(Math.cos(ry)), sa = Math.abs(Math.sin(ry)), hl = s.L / 2 - .05, hw = (flip === 2 ? s.H : s.W) / 2;
  return { x0: x - hl * ca - hw * sa, x1: x + hl * ca + hw * sa, z0: z - hl * sa - hw * ca, z1: z + hl * sa + hw * ca, h: flip === 2 ? s.W : flip === 1 ? s.H * .9 : s.H };
}

// un carro suelto como grupo (campo): comparte geometría y material, el color va por instancia
export function vehicleGroup(type, color, o = {}) {
  const re = MU.grupoCarro(type, color, o); if (re) return re;
  const g = vehicleGeos(type), grp = new THREE.Group(), m = new THREE.Matrix4(), c = new THREE.Color();
  const mk = (geo, mat, hex) => { const im = new THREE.InstancedMesh(geo, mat, 1); im.setMatrixAt(0, m.identity()); im.setColorAt(0, c.set(hex)); im.castShadow = true; im.receiveShadow = true; grp.add(im); return im; };
  const burnt = !!o.burnt;
  mk(g.paint, VMAT.paint, burnt ? 0x1d1a17 : color); mk(g.glass, VMAT.glass, burnt ? 0x050505 : o.broken ? 0x8a8a8a : 0xffffff); mk(g.misc, VMAT.misc, burnt ? 0x3a3530 : 0xffffff);
  if (o.door && g.door) { const im = new THREE.InstancedMesh(g.door.geo, VMAT.paint, 1); im.setMatrixAt(0, doorMatrix(new THREE.Matrix4(), m.identity(), type, o.door, o.doorAng || 1.1)); im.setColorAt(0, c.set(burnt ? 0x1d1a17 : color)); im.castShadow = true; grp.add(im); }
  return grp;
}
