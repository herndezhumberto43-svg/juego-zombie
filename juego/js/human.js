// Personas hechas con código: cuerpo, cara, pelo y ropa armados con piezas, en UNA malla con
// esqueleto. Las articulaciones (rodillas, codos, cadera, hombros, cuello, cintura) se doblan
// suave: los vértices cerca de cada unión se reparten entre los dos huesos.
// Mira a +z, +x es su izquierda, el suelo es y = 0. Rotaciones: muslo adelante = x negativo,
// rodilla doblada = x positivo, brazo adelante = x negativo, codo doblado = x negativo.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const V3 = (a) => new THREE.Vector3(...a);
// calidad de la malla: 1 = completa (jugador, página de muestra); menos = más ligera (gente lejos de la cámara)
let Q = 1; const q = (n, min = 4) => Math.max(min, Math.round(n * Q));
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// ruido suave para que la tela y la piel no se vean planas
const nz = (x, y, z, s = 40) => Math.sin(x * s + 1.3) * Math.sin(y * s * 1.17 + .7) * Math.sin(z * s * .93 + 2.1);

// ---------------------------------------------------------------- piezas
const G = {
  ball: (rx, ry, rz, w = 18, h = 12) => new THREE.SphereGeometry(1, q(w, 6), q(h, 4)).scale(rx, ry, rz),
  // media esfera de arriba (pelo, gorra, casco); t = qué tanto baja (0..1 de media esfera)
  dome: (rx, ry, rz, t = 1, w = 20, h = 10) => new THREE.SphereGeometry(1, w, h, 0, Math.PI * 2, 0, Math.PI / 2 * t).scale(rx, ry, rz),
  limb: (a, b, r0, r1 = r0, seg = 12, rings = 4) => {
    const A = V3(a), B = V3(b), len = A.distanceTo(B) || .001;
    const g = new THREE.CylinderGeometry(r1, r0, len, seg, rings); g.translate(0, len / 2, 0);
    return g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize())).translate(A.x, A.y, A.z);
  },
  cap: (r, len, seg = 12) => new THREE.CapsuleGeometry(r, len, 4, seg),
  box: (w, h, d, sx = 1, sy = 1, sz = 1) => new THREE.BoxGeometry(w, h, d, sx, sy, sz),
  rbox: (w, h, d, r = .3) => { const g = new THREE.BoxGeometry(w, h, d, 4, 4, 4), p = g.attributes.position, v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const n = v.clone().divide(new THREE.Vector3(w / 2, h / 2, d / 2)); const k = 1 - r * (n.lengthSq() - 1) * .25; v.multiplyScalar(Math.min(1, k)); p.setXYZ(i, v.x, v.y, v.z); } g.computeVertexNormals(); return g; },
  torus: (R, r, arc = Math.PI * 2, s1 = 8, s2 = 20) => new THREE.TorusGeometry(R, r, s1, s2, arc),
  cone: (r, h, seg = 10) => new THREE.ConeGeometry(r, h, seg),
};
function at(g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) { if (rx || ry || rz) g.applyQuaternion(new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ'))); return g.translate(x, y, z); }

// ---------------------------------------------------------------- esqueleto (en metros, para 1.76 m)
const BONES = [
  ['hips', null, [0, .95, 0]], ['spine', 'hips', [0, 1.06, 0]], ['chest', 'spine', [0, 1.25, 0]], ['neck', 'chest', [0, 1.49, 0]], ['head', 'neck', [0, 1.57, 0]],
  ['uaL', 'chest', [.185, 1.43, -.01]], ['faL', 'uaL', [.215, 1.15, -.02]], ['hdL', 'faL', [.235, .89, 0]], ['fgL', 'hdL', [.236, .814, .012]],
  ['uaR', 'chest', [-.185, 1.43, -.01]], ['faR', 'uaR', [-.215, 1.15, -.02]], ['hdR', 'faR', [-.235, .89, 0]], ['fgR', 'hdR', [-.236, .814, .012]],
  ['thL', 'hips', [.095, .92, 0]], ['shL', 'thL', [.1, .5, .01]], ['ftL', 'shL', [.105, .085, -.01]],
  ['thR', 'hips', [-.095, .92, 0]], ['shR', 'thR', [-.1, .5, .01]], ['ftR', 'shR', [-.105, .085, -.01]],
];
// uniones que se reparten: [hueso de arriba, hueso de abajo, punto, eje, alcance]
const JOINTS = [
  ['hips', 'spine', [0, 1.02, 0], [0, 1, 0], .07, .3], ['spine', 'chest', [0, 1.2, 0], [0, 1, 0], .08], ['chest', 'neck', [0, 1.49, 0], [0, 1, 0], .04], ['neck', 'head', [0, 1.57, 0], [0, 1, 0], .03],
  ['chest', 'uaL', [.17, 1.42, -.01], [1, -.25, 0], .06], ['uaL', 'faL', [.215, 1.15, -.02], [0, -1, 0], .05], ['faL', 'hdL', [.235, .89, 0], [0, -1, 0], .025], ['hdL', 'fgL', [.236, .814, .012], [0, -1, 0], .01, .05],
  ['chest', 'uaR', [-.17, 1.42, -.01], [-1, -.25, 0], .06], ['uaR', 'faR', [-.215, 1.15, -.02], [0, -1, 0], .05], ['faR', 'hdR', [-.235, .89, 0], [0, -1, 0], .025], ['hdR', 'fgR', [-.236, .814, .012], [0, -1, 0], .01, .05],
  ['hips', 'thL', [.095, .9, 0], [0, -1, 0], .07, .11], ['thL', 'shL', [.1, .5, .01], [0, -1, 0], .06], ['shL', 'ftL', [.105, .09, -.01], [0, -1, 0], .03],
  ['hips', 'thR', [-.095, .9, 0], [0, -1, 0], .07, .11], ['thR', 'shR', [-.1, .5, .01], [0, -1, 0], .06], ['shR', 'ftR', [-.105, .09, -.01], [0, -1, 0], .03],
];

// ---------------------------------------------------------------- armar
function skin(parts, bones) {
  const idx = Object.fromEntries(bones.map((b, i) => [b.name, i]));
  const J = JOINTS.map(([a, b, p, ax, d, r]) => ({ a: idx[a], b: idx[b], p: V3(p), ax: V3(ax).normalize(), d, r: r || (a === 'hips' || a === 'spine' ? .3 : .13) }));
  const v = new THREE.Vector3(), cc = new THREE.Color(), tmp = new THREE.Vector3();
  const geos = parts.map(pt => {
    let g = pt.g.index ? pt.g.toNonIndexed() : pt.g.clone();
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
    const pos = g.attributes.position, n = pos.count, col = new Float32Array(n * 3), si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
    const base = new THREE.Color(pt.c);
    for (let i = 0; i < n; i++) {
      v.fromBufferAttribute(pos, i); const bi = idx[typeof pt.b === 'function' ? pt.b(v.x, v.y, v.z) : pt.b];
      let c = base; if (pt.pat) { const r = pt.pat(v.x, v.y, v.z); if (r !== null && r !== undefined) c = cc.set(r); }
      const k = 1 + (pt.rough ?? .05) * nz(v.x, v.y, v.z, pt.ns || 60) - (pt.ao ? pt.ao(v.x, v.y, v.z) : 0);
      col[i * 3] = c.r * k; col[i * 3 + 1] = c.g * k; col[i * 3 + 2] = c.b * k;
      // pesos: el hueso de la pieza, repartido cerca de sus uniones (mitad y mitad justo en la unión)
      const w = new Map([[bi, 1]]);
      if (!pt.rigid) for (const j of J) {
        if (j.a !== bi && j.b !== bi) continue;
        const t = tmp.copy(v).sub(j.p).dot(j.ax); // + hacia el hueso de abajo
        const radial = tmp.addScaledVector(j.ax, -t).length(); if (radial > j.r) continue; // solo cerca de la unión
        const other = j.a === bi ? j.b : j.a, side = j.a === bi ? t : -t; // side > 0: del lado del otro hueso
        let s = side >= 0 ? .5 + .5 * sm(0, j.d, side) : .5 * (1 - sm(0, j.d, -side)); // mitad y mitad justo en la unión
        s *= 1 - sm(j.r * .6, j.r, radial);
        if (s > .001) { const own = w.get(bi); const take = own * s; w.set(bi, own - take); w.set(other, (w.get(other) || 0) + take); }
      }
      const arr = [...w.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4); const tot = arr.reduce((a, e) => a + e[1], 0) || 1;
      arr.forEach(([b, x], k2) => { si[i * 4 + k2] = b; sw[i * 4 + k2] = x / tot; });
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
    return g;
  });
  return mergeGeometries(geos, false);
}

// ---------------------------------------------------------------- formas continuas
// curva suave (Catmull-Rom) entre llaves [t, a, b, c...]
function spline(K, t) {
  if (t <= K[0][0]) return K[0].slice(1); const L = K.length - 1; if (t >= K[L][0]) return K[L].slice(1);
  let i = 0; while (t > K[i + 1][0]) i++;
  const p0 = K[Math.max(0, i - 1)], p1 = K[i], p2 = K[i + 1], p3 = K[Math.min(L, i + 2)], u = (t - p1[0]) / (p2[0] - p1[0]);
  return p1.slice(1).map((_, k) => { const a = p0[k + 1], b = p1[k + 1], c = p2[k + 1], e = p3[k + 1]; return .5 * (2 * b + (-a + c) * u + (2 * a - 5 * b + 4 * c - e) * u * u + (-a + 3 * b - 3 * c + e) * u * u * u); });
}
function grid(rings, seg, capA, capB) {
  // rings: arreglo de arreglos de [x,y,z] (seg puntos cada uno); une anillos y tapa los extremos
  const pos = [], idx = []; for (const r of rings) for (const p of r) pos.push(...p);
  const n = rings.length;
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < seg; j++) { const a = i * seg + j, b = i * seg + (j + 1) % seg, c = a + seg, e = b + seg; idx.push(a, c, b, b, c, e); }
  const cap = (ring, pt, flip) => { const ci = pos.length / 3; pos.push(...pt); for (let j = 0; j < seg; j++) { const a = ring * seg + j, b = ring * seg + (j + 1) % seg; flip ? idx.push(ci, b, a) : idx.push(ci, a, b); } };
  if (capA) cap(0, capA, true); if (capB) cap(n - 1, capB, false);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
// tronco: llaves [y, medio ancho, medio fondo, corrimiento al frente]; sección casi rectangular redondeada
function trunk(K, sq = 2.6, seg = 32) {
  seg = q(seg, 12); const y0 = K[0][0], y1 = K[K.length - 1][0], n = Math.ceil((y1 - y0) / (.01 / Q)), rings = [];
  for (let i = 0; i <= n; i++) { const y = y0 + (y1 - y0) * i / n, [w, dd, zo] = spline(K, y); const r = [];
    for (let j = 0; j < seg; j++) { const a = j / seg * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); r.push([w * Math.sign(c) * Math.abs(c) ** (2 / sq), y, zo + dd * Math.sign(s) * Math.abs(s) ** (2 / sq)]); } rings.push(r); }
  const [, , zb] = spline(K, y0), [, , zt] = spline(K, y1);
  return grid(rings, seg, [0, y0 - .01, zb], [0, y1, zt]);
}
// tubo a lo largo de una curva: llaves [t(0..1), x, y, z, radio de lado, radio de frente]
const _T = new THREE.Vector3(), _N = new THREE.Vector3(), _B = new THREE.Vector3(), _R = new THREE.Vector3();
function tube(K, seg = 14, step = .012, ref = [0, 0, 1], caps = true) {
  seg = q(seg, 5); step /= Q;
  let len = 0; for (let i = 1; i < K.length; i++) len += Math.hypot(K[i][1] - K[i - 1][1], K[i][2] - K[i - 1][2], K[i][3] - K[i - 1][3]);
  const n = Math.max(4, Math.ceil(len / step)), rings = []; let first, last;
  for (let i = 0; i <= n; i++) {
    const t = i / n, [x, y, z, rx, rz] = spline(K, t), [x2, y2, z2] = spline(K, Math.min(1, t + .01)), [x0, y0, z0] = spline(K, Math.max(0, t - .01));
    _T.set(x2 - x0, y2 - y0, z2 - z0).normalize(); _R.set(...ref); if (Math.abs(_R.dot(_T)) > .9) _R.set(0, 1, 0);
    _N.copy(_R).addScaledVector(_T, -_R.dot(_T)).normalize(); _B.crossVectors(_T, _N);
    const r = []; for (let j = 0; j < seg; j++) { const a = j / seg * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); r.push([x + _B.x * rx * c + _N.x * rz * s, y + _B.y * rx * c + _N.y * rz * s, z + _B.z * rx * c + _N.z * rz * s]); }
    rings.push(r); if (i === 0) first = [x - _T.x * Math.min(rx, rz) * .5, y - _T.y * Math.min(rx, rz) * .5, z - _T.z * Math.min(rx, rz) * .5]; if (i === n) last = [x + _T.x * Math.min(rx, rz) * .5, y + _T.y * Math.min(rx, rz) * .5, z + _T.z * Math.min(rx, rz) * .5];
  }
  return grid(rings, seg, caps ? first : null, caps ? last : null);
}
// esfera deformada por una función (la cabeza)
function shaped(fn, w = 36, h = 26) { const g = new THREE.SphereGeometry(1, q(w, 10), q(h, 8)), p = g.attributes.position, v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const o = fn(v.x, v.y, v.z); p.setXYZ(i, o[0], o[1], o[2]); } g.computeVertexNormals(); return g; }
// cabeza: de una esfera unitaria a una cabeza (mandíbula, barbilla, nuca, cuencas de los ojos)
const HC = [0, 1.655, .002];
function headPt(x, y, z, grow = 0, fem = false) {
  let X = x * .079, Y = y * (y < 0 ? .111 : .104), Z = z * .095;
  const low = sm(0, 1, -y); X *= 1 - (fem ? .2 : .14) * low * low - .05 * low; Z *= 1 - .08 * low;
  if (z > 0) Z += .014 * sm(.5, 1, -y) * z; // barbilla al frente
  if (z < 0 && y > -.3) Z *= 1.08; // nuca
  if (z > .55 && y > -.05 && y < .28 && Math.abs(x) > .1 && Math.abs(x) < .55) Z -= .006 * Math.sin((y + .05) / .33 * Math.PI) * Math.sin((Math.abs(x) - .1) / .45 * Math.PI); // cuencas
  if (z > .3 && y > -.35 && y < -.05) X *= 1.04; // pómulos
  if (y > .35 && z > 0) Z *= .97; // frente
  const k = 1 + grow; return [HC[0] + X * k, HC[1] + Y * k + (grow ? grow * .02 : 0), HC[2] + Z * k];
}

// ---------------------------------------------------------------- un personaje
// def: { skin, hair, hairStyle, eyes, top, topStyle, shirt, pants, shoes, shoeStyle, extras: [...], sex, scale, beard }
export function buildHuman(def) {
  const d = { skin: 0xc68a62, hair: 0x2a1c12, hairStyle: 'short', eyes: 0x3a2a1a, top: 0x5a6a4a, shirt: 0xd8d4c8, topStyle: 'jacket', pants: 0x2e3a52, shoes: 0x3a2a1e, sole: 0x1a1612, sex: 'm', scale: 1, extras: [], ...def };
  Q = d.lite ? .5 : 1;
  const fem = d.sex === 'f', P = [], ex = k => d.extras.includes(k);
  const add = (b, g, c, o = {}) => P.push({ b, g, c, ...o });
  const S = d.skin, dk = (c, k = .8) => new THREE.Color(c).multiplyScalar(k).getHex(), mix = (a, b, k) => new THREE.Color(a).lerp(new THREE.Color(b), k).getHex();
  const lips = mix(S, 0x9a4038, fem ? .5 : .28), H = d.hair;
  // ---- cabeza y cara
  add('head', shaped((x, y, z) => headPt(x, y, z, 0, fem)), S, { rough: .03, ao: (x, y, z) => (z > .06 && y > 1.66 && y < 1.69 && Math.abs(x) > .012 && Math.abs(x) < .05) ? .1 : 0 });
  add('head', tube([[0, 0, 1.678, .088, .007, .006], [.6, 0, 1.643, .104, .009, .008], [1, 0, 1.63, .108, .013, .012]], 10, .006, [0, 0, 1]), S); // nariz
  add('head', at(G.ball(.017, .009, .011), 0, 1.627, .101), S, { ao: (x, y) => y < 1.624 ? .25 : 0 });
  add('head', at(G.ball(.023, .0065, .009), 0, 1.611, .094), lips, { rough: 0 }); add('head', at(G.ball(.021, .0075, .009), 0, 1.6, .092), lips, { rough: 0 });
  for (const s of [1, -1]) {
    add('head', at(G.ball(.011, .027, .019), s * .081, 1.652, -.004, 0, s * .3, 0), S, { ao: (x, y, z) => Math.abs(x) > .084 && z > -.01 ? .2 : 0 }); // oreja
    add('head', at(G.ball(.0135, .0115, .008), s * .03, 1.672, .084), 0xeeebe4, { rough: 0 });
    add('head', at(G.ball(.0072, .0072, .004), s * .03, 1.672, .0905), d.eyes, { rough: 0 }); add('head', at(G.ball(.0034, .0034, .002), s * .03, 1.672, .0938), 0x050505, { rough: 0 });
    add('head', at(G.dome(.0155, .0105, .011, 1, 12, 5), s * .03, 1.6745, .083, .5), S, { ao: () => .07 }); // párpado
    add('head', at(G.box(.026, .0022, .006), s * .03, 1.6795, .0905), 0x1a120c); // pestañas
    add('head', tube([[0, s * .016, 1.69, .093, .003, .003], [.5, s * .033, 1.6935, .094, .0045, .003], [1, s * .05, 1.689, .088, .0025, .0025]], 6, .004), dk(H, .9), { rough: .2 }); // ceja
  }
  // pelo: una capa sobre la cabeza recortada por la línea del pelo
  // pelo, barba y gorra: una capa sobre la cabeza que se hunde bajo la piel fuera de su zona;
  // así el borde (línea del pelo) sale suave y se adelgaza, sin escalones.
  const clamp1 = v => Math.max(-1, Math.min(1, v));
  const hairTh = (nx, ny, nz) => {
    const front = .4 - .1 * nx * nx, side = .24, back = -.62 + .1 * nx;
    let th = nz > .35 ? front + (side - front) * (1 - sm(.35, .75, nz)) : nz > -.35 ? side : side + (back - side) * sm(-.35, -.75, nz);
    if (!fem && nz > .02 && nz < .32 && nx > .82) th = Math.min(th, -.1); // patilla
    if (d.hairStyle === 'long') th = Math.min(th, nz > .35 ? .5 - .45 * sm(.3, .9, nx) : nz > -.35 ? -.4 : -.75);
    if (d.hairStyle === 'pony') th = Math.min(th, nz > .35 ? front : nz > -.35 ? .1 : -.55);
    return th; };
  const shell = (grow, edge, inside, w = 64, h = 44) => shaped((x, y, z) => { const m = clamp1(inside(Math.abs(x), y, z) / edge); return headPt(x, y, z, m > 0 ? grow(y) * Math.min(1, m * 1.6) : -.04, fem); }, w, h);
  if (d.hairStyle !== 'bald') {
    const grow = d.hairStyle === 'buzz' ? .025 : d.hairStyle === 'short' ? .075 : .06;
    add('head', shell(y => grow * (1 + Math.max(0, y) * (d.hairStyle === 'short' ? .5 : .2)), .09, (nx, ny, nz) => ny - hairTh(nx, ny, nz)), H, { rough: .14, ns: 220 });
  }
  if (d.hairStyle === 'long') { add('head', tube([[0, 0, 1.72, -.07, .085, .045], [.5, 0, 1.6, -.09, .095, .05], [1, 0, 1.46, -.085, .08, .03]], 18, .01), H, { rough: .14, ns: 220 }); for (const s of [1, -1]) add('head', tube([[0, s * .06, 1.69, .015, .02, .028], [.5, s * .088, 1.6, -.005, .022, .03], [1, s * .095, 1.49, -.02, .015, .02]], 10, .01), H, { rough: .14, ns: 220 }); }
  if (d.hairStyle === 'pony') { add('head', at(G.ball(.03, .028, .028), 0, 1.685, -.1), H); add('head', tube([[0, 0, 1.685, -.11, .022, .02], [.4, 0, 1.6, -.135, .026, .024], [1, 0, 1.47, -.115, .012, .012]], 10, .01), H, { rough: .14, ns: 220 }); }
  if (d.beard) { const B = d.beard === true ? H : d.beard;
    add('head', shell(() => .05, .08, (nx, ny, nz) => Math.min(-.1 - ny, nz + .3, nz > .4 ? Math.hypot(nx / .28, (ny + .42) / .085) - 1 : 9)), B, { rough: .3, ns: 300 });
    add('head', tube([[0, -.024, 1.613, .094, .005, .005], [.5, 0, 1.618, .1, .007, .006], [1, .024, 1.613, .094, .005, .005]], 8, .004), B); }
  if (ex('glasses')) { for (const s of [1, -1]) add('head', at(G.torus(.016, .0022, Math.PI * 2, 6, 18), s * .03, 1.672, .1), 0x1a1a1a, { rigid: true }); add('head', at(G.box(.022, .003, .003), 0, 1.677, .101), 0x1a1a1a); for (const s of [1, -1]) add('head', at(G.box(.003, .003, .09), s * .07, 1.676, .055), 0x1a1a1a); }
  if (ex('cap')) { const cc = d.capColor || 0x8a2a20; add('head', shell(y => .1 + Math.max(0, y) * .03, .03, (nx, ny, nz) => ny - (nz > 0 ? .42 : .2), 48, 32), cc, { rough: .08 }); add('head', at(G.ball(.072, .007, .07), 0, 1.718, .1, -.15), cc); add('head', at(G.ball(.008, .006, .008), 0, 1.77, .002), dk(cc)); }
  if (ex('helmet')) { const hc = d.helmetColor || 0x4a5236; add('head', at(G.dome(.108, .102, .118, 1.05), 0, 1.69, -.004, -.06), hc, { rough: .1, ns: 90 }); add('head', at(G.torus(.11, .008, Math.PI * 2, 6, 28), 0, 1.69, -.004, Math.PI / 2 - .06), dk(hc)); for (const s of [1, -1]) add('head', G.limb([s * .09, 1.66, .02], [s * .06, 1.57, .05], .004), 0x2a2a22); }
  // ---- cuello
  add('neck', tube([[0, 0, 1.43, -.014, fem ? .056 : .066, fem ? .052 : .06], [.5, 0, 1.52, -.008, fem ? .055 : .064, fem ? .052 : .06], [1, 0, 1.62, .0, fem ? .054 : .062, fem ? .052 : .058]], 16, .012), S, { rough: .03 });
  // ---- tronco (pantalón abajo, ropa arriba)
  const T = fem
    ? [[.85, .05, .05, 0], [.89, .145, .1, 0], [.95, .178, .118, -.008], [1.02, .158, .108, 0], [1.1, .13, .098, .005], [1.2, .142, .1, .012], [1.29, .158, .118, .025], [1.36, .162, .108, .015], [1.43, .148, .088, -.005], [1.475, .095, .066, -.01], [1.5, .05, .046, -.008]]
    : [[.85, .05, .05, 0], [.89, .14, .1, 0], [.95, .165, .114, -.005], [1.02, .155, .108, 0], [1.1, .147, .104, .006], [1.2, .162, .11, .012], [1.3, .178, .12, .016], [1.38, .183, .114, .01], [1.44, .168, .092, -.006], [1.48, .108, .072, -.01], [1.5, .05, .046, -.008]];
  const open = d.topStyle === 'jacket' || d.topStyle === 'flannel', top = d.top, shirt = d.shirt;
  const plaid = (x, y) => { const a = Math.sin(x * 70 + .8) > .5, b = Math.sin(y * 70) > .5; return a && b ? dk(top, .55) : a || b ? dk(top, .76) : null; };
  const torsoPat = (x, y, z) => {
    if (y < .985) return d.pants;
    if (y < 1.017) return Math.abs(x) < .02 && z > .05 ? 0xa09880 : 0x2a201a; // cinturón
    if (d.topStyle === 'tank' && y > 1.36 && Math.abs(x) > .09) return S;
    if (open && z > .04 && Math.abs(x) < (y > 1.3 ? .05 + (y - 1.3) * .2 : .035)) return y > 1.44 ? S : shirt; // abierta al frente
    if (open && z > .04 && Math.abs(Math.abs(x) - .036) < .004 && y < 1.3) return dk(top, .7); // orilla
    if (d.topStyle === 'hoodie' && z > .06 && y > 1.07 && y < 1.17 && Math.abs(x) < .085) return dk(top, .85); // bolsa
    if (d.topStyle === 'flannel') return plaid(x, y);
    if (y < 1.04 && d.topStyle !== 'tshirt' && d.topStyle !== 'tank') return dk(top, .85); // dobladillo
    return null;
  };
  add((x, y) => y < 1.0 ? 'hips' : y < 1.2 ? 'spine' : 'chest', trunk(T), top, { pat: torsoPat, rough: .06, ns: 120 });
  if (d.topStyle === 'jacket') { add('chest', tube([[0, -.07, 1.44, .045, .016, .028], [.5, 0, 1.485, -.06, .02, .03], [1, .07, 1.44, .045, .016, .028]], 10, .01, [0, 1, 0]), top, { rigid: true }); for (const s of [1, -1]) add('chest', at(G.box(.065, .055, .012), s * .095, 1.29, .118, -.12, s * -.15, 0), dk(top, .85)); }
  if (d.topStyle === 'flannel') { add('chest', tube([[0, -.06, 1.45, .05, .014, .02], [.5, 0, 1.485, -.05, .016, .02], [1, .06, 1.45, .05, .014, .02]], 10, .01, [0, 1, 0]), top); }
  if (d.topStyle === 'hoodie') { add('chest', tube([[0, -.075, 1.45, .02, .03, .03], [.5, 0, 1.47, -.1, .045, .035], [1, .075, 1.45, .02, .03, .03]], 12, .01, [0, 1, 0]), top); for (const s of [1, -1]) add('chest', G.limb([s * .025, 1.44, .095], [s * .028, 1.34, .118], .0035), 0xe8e4d8); }
  if (ex('vest')) { const vc = d.vestColor || 0x3e4632, V = T.filter(k => k[0] >= 1.1 && k[0] <= 1.44).map(([y, w, dd, zo]) => [y, w + .022, dd + .03, zo]); add((x, y) => y < 1.2 ? 'spine' : 'chest', trunk([[1.09, .15, .115, .006], ...V, [1.45, .12, .08, -.006]], 3.2, 28), vc, { rough: .12, ns: 80, pat: (x, y, z) => (z > .05 && y > 1.15 && y < 1.25 && Math.sin(x * 50) > .85) ? dk(vc, .7) : null });
    for (const x of [-.085, 0, .085]) add('spine', at(G.rbox(.065, .085, .04), x, 1.18, .14), dk(vc, .85)); add('chest', at(G.rbox(.075, .055, .035), .09, 1.35, .14), dk(vc, .9)); add('chest', at(G.box(.05, .02, .005), -.08, 1.38, .14), 0x8a8a70); }
  if (ex('backpack')) { const bc = d.packColor || 0x4a3e2e; add('chest', at(G.rbox(.3, .4, .16, .55), 0, 1.25, -.2), bc, { rough: .12, ns: 90 }); add('chest', at(G.rbox(.24, .13, .06, .6), 0, 1.11, -.285), dk(bc, .88)); add('chest', at(G.rbox(.2, .1, .05, .6), 0, 1.33, -.285), dk(bc, .92)); add('chest', at(G.cap(.048, .22), 0, 1.48, -.18, 0, 0, Math.PI / 2), dk(bc, .75));
    for (const s of [1, -1]) add('chest', tube([[0, s * .1, 1.44, -.12, .016, .006], [.3, s * .105, 1.47, .0, .016, .006], [.6, s * .1, 1.38, .118, .016, .006], [1, s * .11, 1.16, .11, .016, .006]], 6, .01), 0x2a241c, { rigid: true }); }
  // ---- brazos (un tubo desde el hombro hasta la muñeca)
  const longSl = d.topStyle !== 'tshirt' && d.topStyle !== 'tank', glove = ex('gloves') ? 0x2a2622 : S, cuff = dk(top, .85);
  for (const s of [1, -1]) {
    const L = s > 0 ? 'L' : 'R', sw = fem ? .94 : 1;
    const A = [[0, s * .15 * sw, 1.44, -.012, .058, .06], [.12, s * .19 * sw, 1.39, -.012, .056, .055], [.33, s * .205, 1.28, -.018, .048, .05], [.5, s * .213, 1.16, -.02, .041, .042], [.62, s * .218, 1.09, -.016, .043, .044], [1, s * .233, .9, 0, .03, .023]];
    add((x, y) => y > 1.16 ? 'ua' + L : y > .895 ? 'fa' + L : 'hd' + L, tube(A, 14, .012), longSl ? top : S, { rough: longSl ? .06 : .03, pat: (x, y) => longSl ? (y < .935 ? S : (d.topStyle === 'flannel' ? plaid(x, y) : null)) : (d.topStyle === 'tank' ? null : (y > 1.3 ? top : null)) });
    if (longSl) add('fa' + L, at(G.torus(.034, .008, Math.PI * 2, 6, 16), s * .231, .935, -.002, Math.PI / 2), cuff);
    if (d.topStyle === 'tshirt') add((x, y) => 'ua' + L, tube([[0, s * .16 * sw, 1.44, -.012, .064, .066], [1, s * .2, 1.3, -.016, .055, .056]], 14, .012, [0, 0, 1], false), top);
    // mano
    add('hd' + L, tube(ex('gloves') ? [[0, s * .232, .932, 0, .034, .027], [.4, s * .233, .91, 0, .032, .025], [1, s * .236, .87, .004, .026, .025]] : [[0, s * .233, .915, 0, .029, .022], [1, s * .236, .87, .004, .025, .024]], 12, .01), glove, { rough: .03 });
    add('hd' + L, at(G.rbox(.03, .078, .066, .8), s * .237, .848, .006), glove, { rough: .03 });
    for (let f = 0; f < 4; f++) { const z = -.022 + f * .015, l = [.052, .06, .057, .046][f]; add((x, y) => y < .816 ? 'fg' + L : 'hd' + L, tube([[0, s * .236, .812, z + .006, .0075, .008], [.6, s * .234, .812 - l * .7, z + .01, .007, .007], [1, s * .231, .812 - l, z + .02, .0062, .0062]], 6, .006), glove); }
    add('hd' + L, tube([[0, s * .23, .872, .03, .01, .01], [.5, s * .225, .845, .047, .0095, .009], [1, s * .224, .826, .054, .0078, .0075]], 6, .006), glove);
  }
  // ---- piernas (cadera a tobillo) y zapatos
  const boot = d.shoeStyle !== 'sneaker', cargo = ex('cargo');
  for (const s of [1, -1]) {
    const L = s > 0 ? 'L' : 'R', fw = fem ? 1.04 : 1;
    const Lg = [[0, s * .093, .95, -.004, .085 * fw, .088], [.13, s * .097, .84, .004, .078 * fw, .08], [.5, s * .1, .56, .012, .056, .06], [.58, s * .1, .5, .012, .052, .056], [.7, s * .101, .41, .0, .054, .058], [1, s * .105, .1, -.01, .036, .038]];
    add((x, y) => y > .5 ? 'th' + L : y > .095 ? 'sh' + L : 'ft' + L, tube(Lg, 16, .012), d.pants, { rough: .07, ns: 120 });
    if (cargo) add('th' + L, at(G.rbox(.03, .12, .1, .6), s * .163, .68, .006), dk(d.pants, .85));
    if (boot) add('sh' + L, tube([[0, s * .105, .27, -.008, .049, .051], [1, s * .105, .1, -.01, .047, .05]], 14, .01, [0, 0, 1], false), d.shoes, { rough: .05, pat: (x, y, z) => (z > .03 && Math.sin(y * 150) > .6 && Math.abs(x - s * .105) < .02) ? 0x2a2418 : null });
    const F = [[0, s * .105, .055, -.065, .042, .05], [.3, s * .106, .052, .01, .046, .045], [.75, s * .107, .042, .12, .046, .036], [1, s * .107, .036, .165, .036, .028]];
    add('ft' + L, tube(F, 14, .01, [0, 1, 0]), boot ? d.shoes : mix(d.shoes, 0xffffff, .0), { rough: .04, pat: (x, y, z) => !boot && y > .07 && z < .06 ? 0xe8e6e0 : (!boot && z > .1 && y > .055 ? 0xe8e6e0 : null) });
    add('ft' + L, at(G.rbox(.096, .022, .25, .5), s * .106, .011, .048), d.sole, { rough: 0 });
  }
  // cabeza un poco más abajo (cuello más corto); los niños tienen la cabeza más grande para su cuerpo
  const hk = d.headScale || 1;
  for (const pt of P) if (pt.b === 'head') pt.g.translate(0, -1.57, 0).scale(hk, hk, hk).translate(0, 1.555, 0);
  // ---- armar
  const bones = [], map = {};
  for (const [n, p, a] of BONES) { const b = new THREE.Bone(); b.name = n; b.userData.w = V3(a); if (p) { b.position.copy(b.userData.w).sub(map[p].userData.w); map[p].add(b); } else b.position.copy(b.userData.w); map[n] = b; bones.push(b); }
  const geo = skin(P, bones); geo.computeBoundingSphere(); geo.boundingSphere.radius *= 1.5;
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8, metalness: 0 });
  const mesh = new THREE.SkinnedMesh(geo, mat); mesh.castShadow = mesh.receiveShadow = true; mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, .9, 0), 1.35);
  mesh.add(bones[0]); mesh.bind(new THREE.Skeleton(bones));
  for (const b of bones) { b.userData.q0 = b.quaternion.clone(); b.userData.p0 = b.position.clone(); }
  const root = new THREE.Group(); root.add(mesh); root.scale.setScalar(d.scale);
  Q = 1;
  return { root, mesh, bones: map, list: bones, def: d, tris: geo.attributes.position.count / 3 };
}
// ---------------------------------------------------------------- posturas
const _q = new THREE.Quaternion(), _e = new THREE.Euler();
function R(b, x = 0, y = 0, z = 0) { _q.setFromEuler(_e.set(x, y, z, 'YXZ')); b.quaternion.multiply(_q); }
function reset(h) { for (const b of h.list) { b.quaternion.copy(b.userData.q0); b.position.copy(b.userData.p0); } }
// pierna: muslo (adelante -), rodilla (+), y el pie queda plano
function leg(B, L, th, kn, out = 0, foot = 0) { R(B['th' + L], th, 0, out); R(B['sh' + L], kn, 0, 0); R(B['ft' + L], -(th + kn) + foot, 0, 0); }
function fist(B, k) { R(B.fgL, 0, 0, -k); R(B.fgR, 0, 0, k); }
function arm(B, L, sw, el, out = 0, tw = 0) { const s = L === 'L' ? 1 : -1; R(B['ua' + L], sw, tw, s * out); R(B['fa' + L], el, 0, 0); }
// tablas de la marcha: [u, cadera (grados, + adelante), rodilla (+ doblada), pie (+ punta abajo, - punta arriba)]
const D2R = Math.PI / 180, LEG = { a: .42, b: .415, f: .2 };
const WALK = { mid: 7, k: [[0, 25, 4, -14], [.08, 22, 15, 0], [.2, 13, 12, 0], [.35, 2, 5, 0], [.48, -9, 8, 3], [.56, -10, 22, 20], [.63, -2, 42, 38], [.73, 16, 60, 18], [.84, 27, 38, 0], [.94, 27, 10, -10]] };
const RUN = { mid: 16, k: [[0, 32, 18, -6], [.1, 21, 32, 0], [.22, 2, 26, 10], [.33, -19, 14, 34], [.42, -13, 50, 40], [.55, 16, 105, 24], [.68, 44, 118, 8], [.8, 52, 70, -2], [.92, 40, 22, -10]] };
// curva suave y cíclica entre los cuadros (Catmull-Rom)
function gait(G, u) {
  const K = G.k, n = K.length; let i = n - 1; while (i > 0 && K[i][0] > u) i--;
  const p1 = K[i], p2 = K[(i + 1) % n], u2 = p2[0] <= p1[0] ? p2[0] + 1 : p2[0], f = (u - p1[0]) / (u2 - p1[0]);
  const p0 = K[(i - 1 + n) % n], p3 = K[(i + 2) % n], out = [0, 0, 0];
  for (let j = 1; j < 4; j++) { const a = p0[j], b = p1[j], c = p2[j], d = p3[j]; out[j - 1] = b + .5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a))); }
  return out;
}
export const POSES = {
  idle: 'Parado', walk: 'Caminar', run: 'Correr', jump: 'Brincar', sit: 'Sentado en silla', ground: 'Sentado en el suelo', crouch: 'Agachado', wave: 'Saludar', aim: 'Apuntar', hurt: 'Herido',
};
// t en segundos; devuelve cuánto sube/baja la cadera (para colocar al personaje)
export function pose(h, name, t) {
  reset(h); const B = h.bones; let dy = 0, dz = 0;
  const br = Math.sin(t * 1.7) * .015;
  if (name === 'idle') {
    R(B.chest, br, 0, 0); R(B.hips, 0, 0, Math.sin(t * .6) * .02); R(B.head, Math.sin(t * .5) * .03, Math.sin(t * .37) * .15, 0);
    leg(B, 'L', -.02, .04, .03); leg(B, 'R', .03, .06, -.03); arm(B, 'L', .03, -.12, .1); arm(B, 'R', .03, -.15, .1); fist(B, .35);
  } else if (name === 'walk' || name === 'run') {
    // marcha de persona por fases (u: 0 = el talón izquierdo toca el piso): el talón apoya, el pie rueda plano,
    // la punta empuja y se despega, la rodilla se dobla al pasar y se estira antes de volver a pisar
    const run = name === 'run', G = run ? RUN : WALK, sp = run ? 9.5 : 5.4, u = ((t * sp / 6.2832) % 1 + 1) % 1;
    const st = run ? 1 : (h.stride || 1), kL = gait(G, u), kR = gait(G, (u + .5) % 1);
    const hip = k => (k[0] - G.mid) * st + G.mid; // al ir más rápido el paso se alarga alrededor de la postura media
    fist(B, run ? 1.1 : .35);
    leg(B, 'L', -hip(kL) * D2R, kL[1] * D2R, .02, kL[2] * D2R); leg(B, 'R', -hip(kR) * D2R, kR[1] * D2R, -.02, kR[2] * D2R);
    // la cadera gira con la pierna que avanza y baja del lado que se levanta; el pecho gira al revés (contrapeso)
    const sw = Math.sin(u * 6.2832), dd = Math.cos(u * 12.566);
    R(B.hips, 0, -sw * (run ? .13 : .07) * st, sw * (run ? .03 : .035));
    if (run) { R(B.spine, .17, 0, 0); R(B.chest, .03 + dd * .02, sw * .2, 0); R(B.head, -.17, -sw * .06, 0); }
    else { R(B.spine, .03, 0, 0); R(B.chest, .02 + br * .5, sw * .09 * st, -sw * .015); R(B.head, -.02, -sw * .05, 0); }
    // brazos: van al revés de las piernas, el codo se dobla más cuando el brazo va al frente
    for (const [L, k, s] of [['L', kL, 1], ['R', kR, -1]]) {
      const a = (hip(k) - G.mid) * D2R; // pierna adelante: brazo de ese lado atrás
      if (run) arm(B, L, a * .95 + .05, -1.5 - Math.max(0, -a) * .35 + Math.max(0, a) * .25, .12, s * -.15);
      else arm(B, L, a * .75 + .02, -.22 - Math.max(0, -a) * .55, .09, 0);
    }
    // altura de la cadera: la pierna más larga en ese instante es la que pisa (sube a media pisada, baja al cambiar de pie)
    const ext = k => { const hh = hip(k) * D2R, kn = k[1] * D2R; return LEG.a * Math.cos(hh) + LEG.b * Math.cos(hh - kn) + Math.max(0, k[2] * D2R) * LEG.f * .6; };
    dy = Math.max(ext(kL), ext(kR)) - LEG.a - LEG.b + (run ? -.008 : -.008);
    if (run) { const w = ((u % .5) - .28 + .5) % .5; if (w < .24) dy += Math.sin(Math.PI * w / .24) * .045; } // en el aire entre pisadas
  } else if (name === 'hurt') {
    fist(B, name === 'hurt' ? .7 : .4); const hurt = name === 'hurt', sp = hurt ? 3.6 : 5.4, ph = t * sp, s = Math.sin(ph), c = Math.cos(ph);
    // zancada: al caminar más rápido el paso se alarga (no solo se acelera)
    const st = hurt ? 1 : (h.stride || 1), kn = p => Math.max(0, Math.sin(p + 1.9)) * (hurt ? .5 : .9) * (.75 + .25 * st) + .08;
    leg(B, 'L', -s * .42 * st, kn(ph), .02); leg(B, 'R', s * .42 * st * (hurt ? .6 : 1), kn(ph + Math.PI) * (hurt ? .5 : 1), -.02);
    arm(B, 'L', s * .38 * st, -.25 - Math.max(0, s) * .25 * st, .08); if (hurt) { R(B.uaR, -.6, 0, -.25); R(B.faR, -1.4, 0, 0); } else arm(B, 'R', -s * .38 * st, -.25 - Math.max(0, -s) * .25 * st, .08);
    R(B.hips, 0, s * .08, c * .03); R(B.chest, .04 + (hurt ? .18 : 0), -s * .1, 0); R(B.head, hurt ? .1 : 0, s * .04, hurt ? .08 : 0);
    dy = -Math.abs(c) * .025 + .01 - (hurt ? .03 : 0);
  } else if (name === 'jump') {
    fist(B, .45); const T = t % 1.6;
    if (T < .3) { const k = sm(0, .3, T); leg(B, 'L', -1.0 * k, 1.7 * k, .03); leg(B, 'R', -1.0 * k, 1.7 * k, -.03); R(B.spine, .55 * k, 0, 0); arm(B, 'L', .7 * k, -.3, .1); arm(B, 'R', .7 * k, -.3, .1); dy = -.3 * k; }
    else if (T < 1.1) { const u = (T - .3) / .8, up = 4 * u * (1 - u); // en el aire
      const tuck = Math.sin(u * Math.PI); leg(B, 'L', -1.1 * tuck - .1, 1.6 * tuck + .1, .04); leg(B, 'R', -1.1 * tuck - .1, 1.6 * tuck + .1, -.04);
      arm(B, 'L', -2.4 * (1 - u) - .4 * u, -.3, .25); arm(B, 'R', -2.4 * (1 - u) - .4 * u, -.3, .25); R(B.spine, .15 * tuck, 0, 0); R(B.head, -.15, 0, 0); dy = up * .55 + (1 - sm(0, .15, u)) * -.1; }
    else { const k = 1 - sm(1.1, 1.6, T), q = Math.sin(Math.min(1, (T - 1.1) / .25) * Math.PI / 2) * k; leg(B, 'L', -.9 * q, 1.5 * q, .03); leg(B, 'R', -.9 * q, 1.5 * q, -.03); R(B.spine, .45 * q, 0, 0); arm(B, 'L', -.5 * q, -.4, .3 * q + .05); arm(B, 'R', -.5 * q, -.4, .3 * q + .05); dy = -.26 * q; }
  } else if (name === 'air') {
    // en el aire el paso se congela. h.jp.u: 0 despegue · .5 lo más alto · 1 a punto de caer; h.jp.run: 0 parado … 1 corriendo;
    // h.jp.side: pierna que va al frente (1 izquierda, -1 derecha)
    const J = h.jp || { u: .5, run: 0, side: 1 }, r = J.run, s = J.side >= 0 ? 'L' : 'R', o = s === 'L' ? 'R' : 'L', sg = x => (x === 'L' ? 1 : -1);
    const down = sm(.45, 1, J.u); // al bajar las piernas se estiran un poco para recibir el piso
    const mx = (a, b) => a + (b - a) * r, lp = (a, b) => a + (b - a) * down;
    // parado: las dos rodillas encogidas · corriendo: zancada (rodilla al frente, la pierna que empujó queda atrás)
    const leadTh = mx(lp(-.8, -.4), lp(-1.05, -.5)), leadKn = mx(lp(1.3, .5), lp(1.35, .55));
    const trailTh = mx(lp(-.72, -.32), lp(.42, -.15)), trailKn = mx(lp(1.25, .48), lp(.95, .6));
    leg(B, s, leadTh, leadKn, .04 * sg(s), .12); leg(B, o, trailTh, trailKn, .04 * sg(o), mx(.12, lp(.4, .15)));
    fist(B, .6 + .5 * r);
    // brazos: parado suben con el impulso y bajan abiertos para equilibrar; corriendo van al revés de las piernas
    const upA = lp(-1.45, -.55), upE = lp(-.35, -.5), outA = .16 + .22 * down;
    arm(B, s, mx(upA, lp(.55, -.35)), mx(upE, lp(-1.2, -.6)), mx(outA, .12 + .25 * down));
    arm(B, o, mx(upA, lp(-1.05, -.55)), mx(upE, lp(-1.25, -.6)), mx(outA, .12 + .25 * down));
    const lean = mx(lp(.12, .06), lp(.24, .1));
    R(B.hips, 0, -sg(s) * .1 * r * (1 - down), 0); R(B.spine, lean, 0, 0); R(B.chest, .02, sg(s) * .12 * r * (1 - down), 0); R(B.head, -lean * .85, 0, 0);
    // al llegar abajo, los pies quedan a la altura del piso (si no, aterriza 'flotando')
    const ext = (th, kn) => LEG.a * Math.cos(th) + LEG.b * Math.cos(th + kn);
    dy = -(LEG.a + LEG.b - Math.max(ext(leadTh, leadKn), ext(trailTh, trailKn))) * down * down;
  } else if (name === 'squat') {
    // impulso antes de brincar y amortiguar al caer: rodillas dobladas, cadera abajo, torso adelante, brazos al frente
    const th = -.85, kn = 1.45;
    leg(B, 'L', th, kn, .05, .05); leg(B, 'R', th + .05, kn - .05, -.05, .05); R(B.spine, .38, 0, 0); R(B.chest, .05, 0, 0); R(B.head, -.32, 0, 0);
    arm(B, 'L', -.45, -.55, .18); arm(B, 'R', -.45, -.55, .18); fist(B, .7);
    dy = LEG.a * Math.cos(th) + LEG.b * Math.cos(th + kn) - LEG.a - LEG.b;
  } else if (name === 'sit') {
    leg(B, 'L', -1.57, 1.5, .06, .05); leg(B, 'R', -1.5, 1.42, -.05, .05); R(B.spine, -.06 + br, 0, 0); R(B.chest, .1, 0, 0); R(B.head, .05, Math.sin(t * .4) * .2, 0);
    arm(B, 'L', -.55, -.75, .12); arm(B, 'R', -.5, -.85, .14); fist(B, .55);
    dy = -.43; dz = -.02;
  } else if (name === 'ground') {
    leg(B, 'L', -2.05, 2.45, .35, .3); leg(B, 'R', -2.0, 2.4, -.35, .3); R(B.spine, .32, 0, 0); R(B.chest, .15 + br, 0, 0); R(B.head, -.25, 0, 0);
    arm(B, 'L', -1.0, -1.05, -.15, -.3); arm(B, 'R', -1.0, -1.05, -.15, .3); fist(B, .6);
    dy = -.8; dz = -.05;
  } else if (name === 'crouch') {
    leg(B, 'L', -1.55, 2.25, .12, .05); leg(B, 'R', -.9, 1.95, -.1, .3); R(B.spine, .5, 0, 0); R(B.chest, .15 + br, 0, 0); R(B.head, -.45, Math.sin(t * .6) * .3, 0);
    arm(B, 'L', -.7, -.9, .15); arm(B, 'R', -.3, -.6, .05); fist(B, .5);
    dy = -.45;
  } else if (name === 'wave') {
    R(B.chest, br, .1, 0); R(B.head, -.05, -.15, .05); leg(B, 'L', -.02, .04, .03); leg(B, 'R', .03, .06, -.03); arm(B, 'L', .03, -.12, .1);
    const w = Math.sin(t * 6.5); R(B.uaR, -.25, 0, -1.55); R(B.faR, 0, -.2, -1.35 + w * .35); R(B.hdR, 0, -.3, w * .15);
  } else if (name === 'aim') {
    // rifle al hombro derecho, de lado (hombro izquierdo adelante), mejilla sobre la culata
    leg(B, 'L', -.22, .22, .1, .05); leg(B, 'R', .18, .18, -.14, .1); R(B.hips, 0, -.38, 0); R(B.spine, .06, -.04, 0); R(B.chest, br * .3, -.06, 0);
    fist(B, 1.3); R(B.neck, .12, .2, 0); R(B.head, .22, .24, -.16);
    dy = -.02;
  }
  if (!h.rifle && name === 'aim') { h.rifle = rifle(); h.root.add(h.rifle); }
  if (h.rifle) h.rifle.visible = name === 'aim';
  h.mesh.position.set(0, dy, dz);
  if (name === 'aim') { const sway = Math.sin(t * 1.3) * .004; h.rifle.position.set(0, sway - .035, 0); reach(h, 'R', _v.set(-.12, 1.42 + sway, .21), _p.set(-1, -.6, -.2)); reach(h, 'L', _v.set(-.115, 1.47 + sway, .47), _p.set(.4, -1, .1)); }
  return dy;
}

// brazo de dos huesos que lleva la mano a un punto (coordenadas del personaje, en metros)
const _v = new THREE.Vector3(), _p = new THREE.Vector3(), _qa = new THREE.Quaternion(), _qb = new THREE.Quaternion(), _qc = new THREE.Quaternion();
function aimBone(b, from, to) { _qa.setFromUnitVectors(from.normalize(), to.normalize()); b.getWorldQuaternion(_qb); b.parent.getWorldQuaternion(_qc); b.quaternion.copy(_qc.invert().multiply(_qa.multiply(_qb))); b.updateMatrixWorld(true); }
function reach(h, L, target, pole) {
  const ua = h.bones['ua' + L], fa = h.bones['fa' + L], hd = h.bones['hd' + L]; h.root.updateMatrixWorld(true);
  const S = ua.getWorldPosition(new THREE.Vector3()), E = fa.getWorldPosition(new THREE.Vector3()), W = hd.getWorldPosition(new THREE.Vector3());
  const a = S.distanceTo(E), b = E.distanceTo(W), T = h.root.localToWorld(target.clone()), P = pole.clone().transformDirection(h.root.matrixWorld);
  const n = T.clone().sub(S), d = Math.min(a + b - 1e-4, Math.max(Math.abs(a - b) + 1e-4, n.length())); n.normalize();
  const x = (a * a - b * b + d * d) / (2 * d), hh = Math.sqrt(Math.max(0, a * a - x * x)), m = P.sub(n.clone().multiplyScalar(P.dot(n))).normalize();
  const Ep = S.clone().addScaledVector(n, x).addScaledVector(m, hh), Tp = S.clone().addScaledVector(n, d);
  aimBone(ua, E.clone().sub(S), Ep.clone().sub(S));
  const E2 = fa.getWorldPosition(new THREE.Vector3()), W2 = hd.getWorldPosition(new THREE.Vector3()); aimBone(fa, W2.clone().sub(E2), Tp.sub(E2));
}

// rifle hecho con piezas (para la postura de apuntar)
export function rifle() {
  const g = new THREE.Group(), met = new THREE.MeshStandardMaterial({ color: 0x26272a, roughness: .45, metalness: .6 }), pol = new THREE.MeshStandardMaterial({ color: 0x3a3630, roughness: .8 });
  const put = (geo, m, x, y, z, rx = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.x = rx; o.castShadow = true; g.add(o); };
  const X = -.12;
  put(G.rbox(.04, .12, .05, .5), pol, X, 1.47, .0); // cantonera
  put(new THREE.BoxGeometry(.036, .05, .24), pol, X, 1.52, .12, .16); // culata
  put(new THREE.BoxGeometry(.034, .03, .2), pol, X, 1.49, .1, -.05);
  put(new THREE.BoxGeometry(.044, .07, .24), met, X, 1.545, .34); // cajón
  put(new THREE.BoxGeometry(.032, .085, .03), pol, X, 1.47, .25, -.35); // empuñadura
  put(new THREE.BoxGeometry(.03, .11, .05), met, X, 1.47, .4, .25); // cargador
  put(new THREE.CylinderGeometry(.024, .024, .26, 10), pol, X, 1.545, .58, Math.PI / 2); // guardamanos
  put(new THREE.CylinderGeometry(.009, .009, .34, 8), met, X, 1.55, .82, Math.PI / 2); // cañón
  put(new THREE.CylinderGeometry(.013, .011, .05, 8), met, X, 1.55, 1.0, Math.PI / 2);
  put(new THREE.BoxGeometry(.02, .03, .05), met, X, 1.59, .27); // mira
  put(new THREE.BoxGeometry(.008, .03, .01), met, X, 1.585, .7);
  put(new THREE.TorusGeometry(.028, .004, 6, 12, Math.PI), met, X, 1.44, .3, 0);
  g.children[g.children.length - 1].rotation.set(0, Math.PI / 2, Math.PI);
  return g;
}

// ---------------------------------------------------------------- reparto
export const CAST = {
  mateo: { label: 'Mateo (tú)', skin: 0xc28a62, hair: 0x1e140c, hairStyle: 'short', beard: 0x2a1c12, top: 0x6a6a52, topStyle: 'jacket', shirt: 0x3a4048, pants: 0x34425e, shoes: 0x4a3524, extras: ['backpack', 'cargo', 'gloves'], packColor: 0x3e3a2e },
  ana: { label: 'Ana (enfermera)', sex: 'f', skin: 0xd9a582, hair: 0x5a3220, hairStyle: 'pony', eyes: 0x4a6a3a, top: 0x5a86a0, topStyle: 'hoodie', pants: 0x3a4a6a, shoes: 0xe0ddd5, shoeStyle: 'sneaker', sole: 0xd8d4cc, scale: .95, headScale: 1.03, extras: [] },
  raul: { label: 'Raúl (soldado)', skin: 0xa8704c, hair: 0x101010, hairStyle: 'buzz', top: 0x5a6248, topStyle: 'jacket', shirt: 0x4a5040, pants: 0x55603f, shoes: 0x2a2520, extras: ['vest', 'helmet', 'gloves', 'cargo'], vestColor: 0x434b35, helmetColor: 0x4f5739 },
  tomas: { label: 'Tomás (carpintero)', skin: 0xe0b090, hair: 0xb8b4ac, hairStyle: 'short', beard: 0xc8c4bc, top: 0x8a3a2e, topStyle: 'flannel', shirt: 0xd8d0c0, pants: 0x5a4a38, shoes: 0x4a3a2a, extras: ['glasses', 'cap'], capColor: 0x2e4a3a, scale: .98 },
  sofia: { label: 'Sofía (niña)', sex: 'f', skin: 0xc89070, hair: 0x241810, hairStyle: 'long', eyes: 0x2a1a10, top: 0xd8a040, topStyle: 'tshirt', pants: 0x404a6a, shoes: 0xa03040, shoeStyle: 'sneaker', sole: 0xf0f0f0, scale: .68, headScale: 1.2, extras: [] },
};

// ---------------------------------------------------------------- para el juego
// huesos con los nombres que usa el juego (los mismos que antes tenían los modelos)
export function gameBones(h) {
  const B = h.bones;
  return { hips: B.hips, lu: B.thL, ll: B.shL, lft: B.ftL, ru: B.thR, rl: B.shR, rft: B.ftR, la: B.uaL, lf: B.faL, lh: B.hdL, ra: B.uaR, rf: B.faR, rh: B.hdR, sp: B.spine, sp2: B.chest, head: B.head };
}
// mezcla de posturas parado / caminar / correr con pesos, como un mezclador de animaciones
const _acc = [];
export function makeAnim(h, extra = {}) {
  const acts = {};
  for (const [k, n] of [['Idle', 'idle'], ['Walk', 'walk'], ['Run', 'run'], ...Object.entries(extra)]) acts[k] = { pose: n, w: k === 'Idle' ? 1 : 0, timeScale: 1, time: Math.random() * 4, setEffectiveWeight(v) { this.w = v; return this; }, play() { return this; }, stop() { return this; }, getClip: () => ({ duration: 4 }) };
  const L = h.list, n = L.length;
  for (let i = _acc.length; i < n; i++) _acc.push(new THREE.Quaternion());
  const mix = {
    acts, timeScale: 1,
    ph: Math.random() * 6.28,
    update(dt) {
      let tot = 0; for (const k in acts) { const a = acts[k]; a.time += dt * a.timeScale * mix.timeScale; if (a.w > .001) tot += a.w; }
      // caminar y correr comparten UNA fase (el mismo pie al mismo tiempo), así la mezcla no cruza las piernas
      const W = acts.Walk, Rn = acts.Run;
      if (W && Rn) {
        const tw = W.timeScale, st = Math.min(1.45, Math.max(.8, Math.sqrt(Math.abs(tw))));
        h.stride = st;
        const rw = 5.4 * tw / st, rr = 9.5 * Rn.timeScale, sw = W.w + Rn.w;
        const rate = sw > .001 ? (rw * W.w + rr * Rn.w) / sw : rw;
        mix.ph += dt * rate * mix.timeScale; W.time = mix.ph / 5.4; Rn.time = mix.ph / 9.5;
      }
      if (tot < .001) { acts.Idle.w = 1; tot = 1; }
      for (let i = 0; i < n; i++) _acc[i].set(0, 0, 0, 0);
      let dy = 0;
      for (const k in acts) {
        const a = acts[k]; if (a.w <= .001) continue; const w = a.w / tot;
        pose(h, a.pose, a.time); dy += h.mesh.position.y * w;
        for (let i = 0; i < n; i++) { const qq = L[i].quaternion, ac = _acc[i], s = (ac.x * qq.x + ac.y * qq.y + ac.z * qq.z + ac.w * qq.w) < 0 ? -w : w; ac.x += qq.x * s; ac.y += qq.y * s; ac.z += qq.z * s; ac.w += qq.w * s; }
      }
      for (let i = 0; i < n; i++) L[i].quaternion.copy(_acc[i]).normalize();
      h.mesh.position.set(0, dy, 0);
    },
    stopAllAction() {}, uncacheRoot() {},
  };
  mix.update(0);
  return mix;
}
// libera la malla de una persona que ya no se usa
export function disposeHuman(h) { if (!h) return; h.cu?.dispose(); h.mesh.geometry.dispose(); h.mesh.material.dispose(); h.mesh.skeleton.dispose(); }
