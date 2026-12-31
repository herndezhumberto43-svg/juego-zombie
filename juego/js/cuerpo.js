// Cuerpos realistas: esqueleto propio (sin objetos por hueso), animaciones grabadas, manos pegadas al arma y piel que no se deforma.
import * as THREE from 'three';
const NB = 52, FS = 18 + NB * 4, TORSO = [0, 1, 2, 3, 4, 5], LH = 9, RH = 28; // índices de la lista de huesos de mov.bin
export const HU = { Pelvis: 0, Spine: 1, Spine1: 2, Spine2: 3, Neck: 4, Head: 5, L_Clavicle: 6, L_UpperArm: 7, L_Forearm: 8, L_Hand: 9, R_Clavicle: 25, R_UpperArm: 26, R_Forearm: 27, R_Hand: 28, L_Thigh: 44, L_Calf: 45, L_Foot: 46, L_Toe0: 47, R_Thigh: 48, R_Calf: 49, R_Foot: 50, R_Toe0: 51 };
const EXTRA = [1, 6, 25, 44, 48]; // huesos cuyo punto de unión se mueve un poco (columna, clavículas, muslos)
let MOV = null, PAR = null;
export function cargaMov(buf) { const n = new DataView(buf).getUint32(0, true); MOV = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))); MOV.d = new Int16Array(buf.slice(4 + n)); PAR = MOV.par; for (const k in MOV.clips) MOV.clips[k].n = k; return MOV; }
export const clip = n => MOV.clips[n];
export const agarre = (set, w, h) => MOV.grips[set]?.[w]?.[h];

// ---------- cuentas con cuaterniones en arreglos planos
const Q = new Float64Array(4), Q2 = new Float64Array(4), Q3 = new Float64Array(4), Q4 = new Float64Array(4), V1 = new Float64Array(3), V2 = new Float64Array(3);
const mul = (o, oi, a, ai, b, bi) => { const ax = a[ai], ay = a[ai + 1], az = a[ai + 2], aw = a[ai + 3], bx = b[bi], by = b[bi + 1], bz = b[bi + 2], bw = b[bi + 3]; o[oi] = ax * bw + aw * bx + ay * bz - az * by; o[oi + 1] = ay * bw + aw * by + az * bx - ax * bz; o[oi + 2] = az * bw + aw * bz + ax * by - ay * bx; o[oi + 3] = aw * bw - ax * bx - ay * by - az * bz; };
const mulInvB = (o, oi, a, ai, b, bi) => { const ax = a[ai], ay = a[ai + 1], az = a[ai + 2], aw = a[ai + 3], bx = -b[bi], by = -b[bi + 1], bz = -b[bi + 2], bw = b[bi + 3]; o[oi] = ax * bw + aw * bx + ay * bz - az * by; o[oi + 1] = ay * bw + aw * by + az * bx - ax * bz; o[oi + 2] = az * bw + aw * bz + ax * by - ay * bx; o[oi + 3] = aw * bw - ax * bx - ay * by - az * bz; };
const mulInvA = (o, oi, a, ai, b, bi) => { const ax = -a[ai], ay = -a[ai + 1], az = -a[ai + 2], aw = a[ai + 3], bx = b[bi], by = b[bi + 1], bz = b[bi + 2], bw = b[bi + 3]; o[oi] = ax * bw + aw * bx + ay * bz - az * by; o[oi + 1] = ay * bw + aw * by + az * bx - ax * bz; o[oi + 2] = az * bw + aw * bz + ax * by - ay * bx; o[oi + 3] = aw * bw - ax * bx - ay * by - az * bz; };
const rot = (o, oi, q, qi, x, y, z) => { const a = q[qi], b = q[qi + 1], c = q[qi + 2], w = q[qi + 3], tx = 2 * (b * z - c * y), ty = 2 * (c * x - a * z), tz = 2 * (a * y - b * x); o[oi] = x + w * tx + b * tz - c * ty; o[oi + 1] = y + w * ty + c * tx - a * tz; o[oi + 2] = z + w * tz + a * ty - b * tx; };
const norm = (q, i) => { const l = 1 / (Math.hypot(q[i], q[i + 1], q[i + 2], q[i + 3]) || 1); q[i] *= l; q[i + 1] *= l; q[i + 2] *= l; q[i + 3] *= l; };
// mezcla a → b (corta) y deja en o
const mixQ = (o, oi, a, ai, b, bi, t) => { const s = a[ai] * b[bi] + a[ai + 1] * b[bi + 1] + a[ai + 2] * b[bi + 2] + a[ai + 3] * b[bi + 3] < 0 ? -t : t, u = 1 - t; o[oi] = a[ai] * u + b[bi] * s; o[oi + 1] = a[ai + 1] * u + b[bi + 1] * s; o[oi + 2] = a[ai + 2] * u + b[bi + 2] * s; o[oi + 3] = a[ai + 3] * u + b[bi + 3] * s; norm(o, oi); };
const arc = (o, ax, ay, az, bx, by, bz) => { const la = 1 / (Math.hypot(ax, ay, az) || 1), lb = 1 / (Math.hypot(bx, by, bz) || 1); ax *= la; ay *= la; az *= la; bx *= lb; by *= lb; bz *= lb; const d = ax * bx + ay * by + az * bz; if (d < -.9999) { o[0] = 1; o[1] = o[2] = o[3] = 0; return; } o[0] = ay * bz - az * by; o[1] = az * bx - ax * bz; o[2] = ax * by - ay * bx; o[3] = 1 + d; norm(o, 0); };
export const eje = (o, x, y, z, a) => { const s = Math.sin(a / 2); o[0] = x * s; o[1] = y * s; o[2] = z * s; o[3] = Math.cos(a / 2); return o; };
const cl = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
const damp = (a, b, k, dt) => b + (a - b) * Math.exp(-k * dt);

// ---------- modelo: lo que comparten todos los cuerpos del mismo personaje
const ART = []; for (const s of ['L', 'R']) for (const [c, p, n, t] of [['UpperArm', 'Clavicle', 'Forearm', 1], ['Forearm', 'UpperArm', 'Hand', 2], ['Hand', 'Forearm', 0, 0], ['Thigh', 0, 'Calf', 1], ['Calf', 'Thigh', 'Foot', 2], ['Foot', 'Calf', 0, 0]]) ART.push({ c: HU[`${s}_${c}`], p: p ? HU[`${s}_${p}`] : 0, n: n ? HU[`${s}_${n}`] : -1, t });
export function modeloDe(gltf) {
  const sc = gltf.scene, x = sc.userData.bind ? sc.userData : gltf.userData, B = x.bind; const m = { s: x.s, lo: x.lo, bq: new Float64Array(NB * 4), bp: new Float64Array(NB * 3), off: new Float64Array(NB * 3), partes: [], nj: NB + x.helpers.length };
  for (let i = 0; i < NB; i++) { for (let k = 0; k < 3; k++) m.bp[i * 3 + k] = B[i][k]; for (let k = 0; k < 4; k++) m.bq[i * 4 + k] = B[i][3 + k]; norm(m.bq, i * 4); }
  for (let i = 1; i < NB; i++) { const p = PAR[i]; Q[0] = -m.bq[p * 4]; Q[1] = -m.bq[p * 4 + 1]; Q[2] = -m.bq[p * 4 + 2]; Q[3] = m.bq[p * 4 + 3]; rot(m.off, i * 3, Q, 0, m.bp[i * 3] - m.bp[p * 3], m.bp[i * 3 + 1] - m.bp[p * 3 + 1], m.bp[i * 3 + 2] - m.bp[p * 3 + 2]); }
  let h = NB; m.art = ART.map(a => { const r = { ...a, h: [h, h + 1, h + 2], rest: new Float64Array(4), nr: new Float64Array(4) }; h += 3; if (a.t) { r.tw = [h, h + 1, h + 2, h + 3]; h += 4; } mulInvA(r.rest, 0, m.bq, a.p * 4, m.bq, a.c * 4); if (a.n >= 0) mulInvA(r.nr, 0, m.bq, a.c * 4, m.bq, a.n * 4); return r; });
  sc.updateMatrixWorld(true); sc.traverse(o => { if (o.isMesh) m.partes.push({ cls: o.name[0], lod: +o.name[1], g: o.geometry, mat: o.material, M: o.matrixWorld.clone() }); });
  for (const p of m.partes) { p.mat.envMapIntensity = 1; if (p.mat.map) p.mat.map.anisotropy = 4; const I = p.M.clone().invert(); p.g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, .9, 0).applyMatrix4(I), 1.35 * I.getMaxScaleOnAxis()); p.esf = p.g.boundingSphere; }
  return m;
}
class Esqueleto { constructor(n) { const z = Math.ceil(Math.sqrt(n * 4) / 4) * 4; this.bones = Array(n); this.boneInverses = []; this.boneMatrices = new Float32Array(z * z * 4); this.boneTexture = new THREE.DataTexture(this.boneMatrices, z, z, THREE.RGBAFormat, THREE.FloatType); this.boneTexture.needsUpdate = true; this.frame = -1; this.uuid = THREE.MathUtils.generateUUID(); } update() {} computeBoneTexture() { return this; } dispose() { this.boneTexture?.dispose(); this.boneTexture = null; } }

const AQ = new Float64Array(NB * 4), AP = new Float64Array(18), BQ = new Float64Array(NB * 4), BP = new Float64Array(18);
// suma una animación con peso w en aq/ap
function suma(c, t, w, aq, ap, from = 0, to = NB) {
  const d = MOV.d, N = c.f - 1; let u = 0; if (N > 0) { u = c.loop ? (t / c.d - Math.floor(t / c.d)) * N : cl(t / c.d) * N; } const i = Math.min(N, Math.floor(u)), f = u - i, a = c.o + i * FS, b = i < N ? a + FS : a; const w0 = w * (1 - f), w1 = w * f;
  if (from === 0) for (let k = 0; k < 18; k++) ap[k] += (d[a + k] * w0 + d[b + k] * w1) / 8000;
  const W0 = w0 / 32767, W1 = w1 / 32767; for (let j = from; j < to; j++) { const k = j * 4, A = a + 18 + k, B = b + 18 + k; let x = d[A] * W0 + d[B] * W1, y = d[A + 1] * W0 + d[B + 1] * W1, z = d[A + 2] * W0 + d[B + 2] * W1, v = d[A + 3] * W0 + d[B + 3] * W1; if (aq[k] * x + aq[k + 1] * y + aq[k + 2] * z + aq[k + 3] * v < 0) { x = -x; y = -y; z = -z; v = -v; } aq[k] += x; aq[k + 1] += y; aq[k + 2] += z; aq[k + 3] += v; }
}
// orientación (en el personaje) del pecho y la cabeza en una postura quieta: sirve para apuntar sin que el arma baile
const POSE = new Map();
export function pechoDe(n) { let r = POSE.get(n); if (r) return r; const c = clip(n); if (!c) return null; const q = new Float64Array(NB * 4), p = new Float64Array(18), w = new Float64Array(NB * 4); suma(c, 0, 1, q, p); for (let i = 0; i < NB; i++) { norm(q, i * 4); if (i) mul(w, i * 4, w, PAR[i] * 4, q, i * 4); else for (let k = 0; k < 4; k++) w[k] = q[k]; } r = { pecho: w.slice(12, 16), cabeza: w.slice(20, 24), cuello: w.slice(16, 20), q, p }; POSE.set(n, r); return r; }

let uid = 0;
export class Cuerpo {
  constructor(m, set = 'm') {
    this.m = m; this.set = set; this.id = uid++; this.root = new THREE.Group(); this.root.scale.setScalar(m.s); this.esq = new Esqueleto(m.nj); this.mallas = [];
    for (const p of m.partes) { const o = new THREE.SkinnedMesh(p.g, p.mat); o.matrixAutoUpdate = false; o.matrix.copy(p.M); o.bindMode = 'detached'; o.bindMatrix.copy(p.M); o.bindMatrixInverse.copy(p.M).invert(); o.skeleton = this.esq; o.boundingSphere = p.esf; o.boundingBox = null; o.castShadow = true; o.receiveShadow = true; o.visible = false; o.raycast = () => {}; o.userData = { lod: p.lod, cls: p.cls }; this.root.add(o); this.mallas.push(o); }
    this.lq = new Float64Array(NB * 4); this.lp = new Float64Array(18); this.wq = new Float64Array(NB * 4); this.wp = new Float64Array(NB * 3); this.lod = -1; this.setLod(0);
    this.pesos = new Map(); this.fase = Math.random(); this.t = Math.random() * 5; this.vel = 0; this.acc = null; this.brazos = new Map(); this.arma = null; this.apuntaK = 0; this.yaw = 0; this.pitch = 0; this.ret = 0; this.iz = 1; this.anclas = {}; this.fijo = 0;
  }
  setLod(l) { if (l === this.lod) return; this.lod = l; for (const o of this.mallas) o.visible = o.userData.lod === l; }
  sombra(b) { if (this._s === b) return; this._s = b; for (const o of this.mallas) o.castShadow = b; }
  // punto que sigue a un hueso (para focos, cascos, efectos)
  ancla(h) { return this.anclas[h] ||= (() => { const o = new THREE.Object3D(); o.userData.h = HU[h]; this.root.add(o); return o; })(); }
  // ---- animación base: {nombre: peso}. Los pesos cambian poco a poco, las marchas comparten la fase del paso.
  base(obj, dt, k = 9) { for (const n in obj) if (!this.pesos.has(n)) this.pesos.set(n, this.pesos.size ? 0 : 1); let s = 0; for (const [n, w] of this.pesos) { const v = damp(w, obj[n] || 0, k, dt); if (v < .004 && !obj[n]) this.pesos.delete(n); else { this.pesos.set(n, v); s += v; } } this.sumaP = s || 1; }
  // brazos de otra animación (postura del arma): {nombre: peso}
  baseBrazos(obj, dt, k = 11) { for (const n in obj) if (!this.brazos.has(n)) this.brazos.set(n, this.brazos.size ? 0 : 1); let s = 0; for (const [n, w] of this.brazos) { const v = damp(w, obj[n] || 0, k, dt); if (v < .004 && !obj[n]) this.brazos.delete(n); else { this.brazos.set(n, v); s += v; } } this.sumaB = s; }
  // acción de una vez: todo el cuerpo o solo los brazos
  accion(n, o = {}) { const c = clip(n); if (!c) return null; return this.acc = { c, t: o.desde || 0, v: o.vel || 1, w: 0, ent: o.ent ?? .1, sal: o.sal ?? .18, solo: o.solo || 'todo', queda: !!o.queda, n }; }
  // avanza relojes; vel = m/s reales sobre el suelo
  avanza(dt, vel = 0, atras = false) { this.t += dt; let v = 0, w = 0; for (const [n, p] of this.pesos) { const c = clip(n); if (c?.v) { v += c.v * p; w += p; } } if (w > .01) { const largo = v / w * this.m.s; this.fase += (atras ? -1 : 1) * Math.min(vel, 9) * dt / Math.max(.3, largo); } this.fase -= Math.floor(this.fase); const a = this.acc; if (a) { a.t += dt * a.v; const T = a.c.d; a.w = cl(Math.min(a.ent ? a.t / a.ent : 1, a.queda ? 1 : (T - a.t) / (a.sal * a.v || .01))); if (a.t >= T && !a.queda) this.acc = null; } this.ret = damp(this.ret, 0, 11, dt); }
  pose() {
    const { m, lq, lp, wq, wp } = this; AQ.fill(0); AP.fill(0); const S = this.sumaP || 1;
    for (const [n, w] of this.pesos) { const c = clip(n); if (!c) continue; suma(c, c.v ? this.fase * c.d : c.loop ? this.t : 0, w / S, AQ, AP); }
    for (let i = 0; i < NB; i++) norm(AQ, i * 4);
    const a = this.acc; let ab = 0;
    if (this.brazos.size && this.sumaB > .01) { BQ.fill(0); for (const [n, w] of this.brazos) { const c = clip(n); if (c) suma(c, 0, w, BQ, BP, 6, 44); } const k = Math.min(1, this.sumaB); for (let i = this.lado === 'R' ? 25 : 6; i < 44; i++) { norm(BQ, i * 4); mixQ(AQ, i * 4, AQ, i * 4, BQ, i * 4, k); } }
    if (a && a.w > 0) { BQ.fill(0); BP.fill(0); suma(a.c, a.t, 1, BQ, BP); const i0 = a.solo === 'brazos' ? 6 : 0, i1 = a.solo === 'brazos' ? 44 : a.solo === 'arriba' ? 44 : NB, e = a.w * a.w * (3 - 2 * a.w); for (let i = a.solo === 'arriba' ? 1 : i0; i < i1; i++) { norm(BQ, i * 4); mixQ(AQ, i * 4, AQ, i * 4, BQ, i * 4, e); } if (a.solo === 'todo') for (let k = 0; k < 18; k++) AP[k] += (BP[k] - AP[k]) * e; ab = a.solo === 'arriba' ? 0 : e; if (a.n.includes('reload') || a.n.includes('pump') || a.n.includes('bolt') || a.n.includes('slash') || a.n.includes('drop') || a.n.includes('die')) ab = Math.max(ab, e); }
    for (let i = 0; i < NB * 4; i++) lq[i] = AQ[i]; for (let i = 0; i < 18; i++) lp[i] = AP[i];
    if (this.prev) this.prev(this); // ajustes propios (zombi que cojea, cabeza ladeada…)
    const X = this.extra; if (X && X.wL > .01) { // piernas dobladas: la cadera baja hasta que los pies tocan el piso
      const l1 = Math.hypot(m.off[135], m.off[136], m.off[137]), l2 = Math.hypot(m.off[138], m.off[139], m.off[140]), L = X.pL, R = X.pR, b = Math.max(-L[1] * l1 - L[4] * l2, -R[1] * l1 - R[4] * l2) + m.bp[139] + m.bp[1] - m.bp[133], y = X.alto != null ? X.alto / m.s : b; lp[1] += (y - lp[1]) * X.wL; lp[2] += ((X.z || 0) / m.s - lp[2]) * X.wL; lp[0] *= 1 - X.wL; }
    // tronco
    wp[0] = lp[0]; wp[1] = lp[1]; wp[2] = lp[2]; for (let k = 0; k < 4; k++) wq[k] = lq[k]; if (this.cadera) { mul(Q, 0, this.cadera, 0, wq, 0); for (let k = 0; k < 4; k++) wq[k] = Q[k]; }
    for (let i = 1; i < 4; i++) { this.fk(i); if (X && i < 3 && (X.incl || X.giro)) { eje(Q, 1, 0, 0, X.incl * .5); eje(Q2, 0, 1, 0, X.giro * .5); mul(Q3, 0, Q2, 0, Q, 0); mul(Q4, 0, Q3, 0, wq, i * 4); for (let k = 0; k < 4; k++) wq[i * 4 + k] = Q4[k]; } }
    const F = this.fija; if (F && F.w > .01) { // pecho hacia donde se apunta, repartido en la columna
      mul(Q3, 0, F.q, 0, F.pecho, 0); const w = F.w * (1 - (a && a.solo === 'todo' ? a.w : 0)); for (let i = 1; i < 4; i++) { mulInvB(Q, 0, Q3, 0, wq, 12); Q2[0] = Q2[1] = Q2[2] = 0; Q2[3] = 1; mixQ(Q, 0, Q2, 0, Q, 0, i === 3 ? w : w * (i === 1 ? .34 : .5)); for (let j = i; j < 4; j++) { mul(Q4, 0, Q, 0, wq, j * 4); for (let k = 0; k < 4; k++) wq[j * 4 + k] = Q4[k]; } for (let j = i + 1; j < 4; j++) this.pos(j); } }
    this.fk(4); this.fk(5); if (F && F.w > .01) { const w = F.w * (1 - (a && a.solo === 'todo' ? a.w : 0)); mul(Q3, 0, F.q, 0, F.cabeza, 0); mulInvB(Q, 0, Q3, 0, wq, 20); Q2[0] = Q2[1] = Q2[2] = 0; Q2[3] = 1; mixQ(Q4, 0, Q2, 0, Q, 0, .5 * w); mul(Q, 0, Q4, 0, wq, 16); for (let k = 0; k < 4; k++) wq[16 + k] = Q[k]; this.pos(5); mixQ(wq, 20, wq, 20, Q3, 0, w); }
    for (let i = 6; i < 10; i++) this.fk(i); for (let i = 25; i < 29; i++) this.fk(i);
    if (X) { if (X.wBL > .01) this.dirige(7, 8, 9, X.bL, X.wBL); if (X.wBR > .01) this.dirige(26, 27, 28, X.bR, X.wBR); }
    if (this.metas) for (const M of this.metas(this)) if (M.w > .01) this.ik(M.h, M.p, M.q || null, 0, M.w);
    if (this.arma) this.manos(1 - ab); else if (this.trasBrazos) this.trasBrazos(this);
    for (let i = 10; i < 25; i++) this.fk(i); for (let i = 29; i < 44; i++) this.fk(i); for (let i = 44; i < 52; i++) this.fk(i);
    if (X && X.wL > .01) { this.dirige(44, 45, 46, X.pL, X.wL, 47); this.dirige(48, 49, 50, X.pR, X.wL, 51); }
    this.escribe();
  }
  // apunta un miembro (muslo+pierna o brazo+antebrazo) a dos direcciones dadas; pies: la planta queda pareja con el piso
  dirige(a, b, c, d, w, dedo) {
    const { wq, wp } = this; const gira = (i, n, x, y, z, L) => { arc(Q, wp[n * 3] - wp[i * 3], wp[n * 3 + 1] - wp[i * 3 + 1], wp[n * 3 + 2] - wp[i * 3 + 2], x, y, z); if (w < 1) { Q2[0] = Q2[1] = Q2[2] = 0; Q2[3] = 1; mixQ(Q, 0, Q2, 0, Q, 0, w); } for (const j of L) { mul(Q4, 0, Q, 0, wq, j * 4); for (let k = 0; k < 4; k++) wq[j * 4 + k] = Q4[k]; } };
    let pie = null; if (dedo) { pie = this._pie ||= new Float64Array(8); const m = this.m; for (let k = 0; k < 4; k++) { pie[k] = m.bq[c * 4 + k]; pie[4 + k] = m.bq[dedo * 4 + k]; } }
    gira(a, b, d[0], d[1], d[2], [a, b, c]); this.pos(b); this.pos(c); gira(b, c, d[3], d[4], d[5], [b, c]); this.pos(c);
    if (pie) { mixQ(wq, c * 4, wq, c * 4, pie, 0, w); this.pos(dedo); mixQ(wq, dedo * 4, wq, dedo * 4, pie, 4, w); }
  }
  pos(i) { const { wq, wp, lp, m } = this, p = PAR[i], e = EXTRA.indexOf(i); const o = e < 0 ? m.off : lp, k = e < 0 ? i * 3 : 3 + e * 3; rot(V1, 0, wq, p * 4, o[k], o[k + 1], o[k + 2]); wp[i * 3] = wp[p * 3] + V1[0]; wp[i * 3 + 1] = wp[p * 3 + 1] + V1[1]; wp[i * 3 + 2] = wp[p * 3 + 2] + V1[2]; }
  fk(i) { mul(this.wq, i * 4, this.wq, PAR[i] * 4, this.lq, i * 4); this.pos(i); }
  // lleva la muñeca a un punto moviendo codo y hombro lo mínimo
  ik(h, T, q, qi, w) {
    if (w <= .001) return; const { wq, wp } = this, f = h - 1, u = h - 2, S = u * 3, E = f * 3, H = h * 3; let tx = wp[H] + (T[0] - wp[H]) * w, ty = wp[H + 1] + (T[1] - wp[H + 1]) * w, tz = wp[H + 2] + (T[2] - wp[H + 2]) * w;
    const l1 = Math.hypot(wp[E] - wp[S], wp[E + 1] - wp[S + 1], wp[E + 2] - wp[S + 2]), l2 = Math.hypot(wp[H] - wp[E], wp[H + 1] - wp[E + 1], wp[H + 2] - wp[E + 2]); let dx = tx - wp[S], dy = ty - wp[S + 1], dz = tz - wp[S + 2]; const L0 = Math.hypot(dx, dy, dz), L = cl(L0, .08, (l1 + l2) * .998); dx /= L0; dy /= L0; dz /= L0;
    const hx = wp[H] - wp[S], hy = wp[H + 1] - wp[S + 1], hz = wp[H + 2] - wp[S + 2]; arc(Q, hx, hy, hz, dx, dy, dz); rot(V1, 0, Q, 0, wp[E] - wp[S], wp[E + 1] - wp[S + 1], wp[E + 2] - wp[S + 2]); let k = V1[0] * dx + V1[1] * dy + V1[2] * dz, px = V1[0] - dx * k, py = V1[1] - dy * k, pz = V1[2] - dz * k; const pl = Math.hypot(px, py, pz) || 1; px /= pl; py /= pl; pz /= pl; const ca = cl((l1 * l1 + L * L - l2 * l2) / (2 * l1 * L), -1, 1), sa = Math.sqrt(1 - ca * ca); const ex = dx * l1 * ca + px * l1 * sa, ey = dy * l1 * ca + py * l1 * sa, ez = dz * l1 * ca + pz * l1 * sa;
    arc(Q2, V1[0], V1[1], V1[2], ex, ey, ez); mul(Q3, 0, Q2, 0, Q, 0); rot(V2, 0, Q, 0, wp[H] - wp[E], wp[H + 1] - wp[E + 1], wp[H + 2] - wp[E + 2]); mul(Q4, 0, Q3, 0, wq, u * 4); for (let i = 0; i < 4; i++) wq[u * 4 + i] = Q4[i]; const fx = dx * L - ex, fy = dy * L - ey, fz = dz * L - ez; arc(Q2, V2[0], V2[1], V2[2], fx, fy, fz); mul(Q3, 0, Q2, 0, Q, 0); mul(Q4, 0, Q3, 0, wq, f * 4); for (let i = 0; i < 4; i++) wq[f * 4 + i] = Q4[i];
    wp[E] = wp[S] + ex; wp[E + 1] = wp[S + 1] + ey; wp[E + 2] = wp[S + 2] + ez; wp[H] = wp[E] + fx; wp[H + 1] = wp[E + 1] + fy; wp[H + 2] = wp[E + 2] + fz; if (q) mixQ(wq, h * 4, wq, h * 4, q, qi, w);
  }
  // arma en la mano derecha (o en la izquierda mientras se mueve el cerrojo) y la otra mano a su agarre
  manos(w) {
    const { arma: g, wq, wp, m } = this, s = m.s; if (!g.R) return; const due = this.mano || (g.solo === 'L' ? 'L' : 'R'), G = due === 'R' ? g.R : g.L, h = due === 'R' ? RH : LH;
    mulInvB(Q, 0, wq, h * 4, G.q, 0); const gq = this.gq ||= new Float64Array(4), gp = this.gp ||= new Float64Array(3); for (let k = 0; k < 4; k++) gq[k] = Q[k]; rot(V1, 0, gq, 0, G.p[0] / s, G.p[1] / s, G.p[2] / s); for (let k = 0; k < 3; k++) gp[k] = wp[h * 3 + k] - V1[k];
    const r = this.ret * w; if (r > .002 && due === 'R') { rot(V1, 0, gq, 0, 0, .004 * r, -.024 * r); for (let k = 0; k < 3; k++) gp[k] += V1[k] / s; rot(V2, 0, gq, 0, 1, 0, 0); eje(Q2, V2[0], V2[1], V2[2], -.045 * r); mul(Q, 0, Q2, 0, gq, 0); for (let k = 0; k < 4; k++) gq[k] = Q[k]; rot(V1, 0, gq, 0, g.R.p[0] / s, g.R.p[1] / s, g.R.p[2] / s); for (let k = 0; k < 3; k++) V2[k] = gp[k] + V1[k]; const T = [V2[0], V2[1], V2[2]]; const q = new Float64Array(4); mul(q, 0, gq, 0, g.R.q, 0); this.ik(RH, T, q, 0, 1); }
    if (this.recarga && due === 'R') { const T = this.recarga(gq, gp, s); if (T) this.ik(LH, T.p, T.q, 0, T.w); }
    else if (g.L && due === 'R' && g.solo !== 'R') { const wi = this.iz * w; if (wi > .01) { rot(V1, 0, gq, 0, g.L.p[0] / s, g.L.p[1] / s, g.L.p[2] / s); const T = [gp[0] + V1[0], gp[1] + V1[1], gp[2] + V1[2]], q = new Float64Array(4); mul(q, 0, gq, 0, g.L.q, 0); this.ik(LH, T, q, 0, wi); } }
    const o = g.obj; if (o) { o.position.set(gp[0], gp[1], gp[2]); o.quaternion.set(gq[0], gq[1], gq[2], gq[3]); o.scale.setScalar(1 / s); }
  }
  // arma: {obj, tipo, R, L, solo}
  toma(tipo, obj, solo) { if (this.arma?.obj && this.arma.obj !== obj) this.root.remove(this.arma.obj); if (!tipo) { this.arma = null; return; } const S = MOV.grips[this.set === 'f' ? 'f' : 'm'][tipo]; this.arma = { tipo, obj, R: S?.R, L: S?.L, solo }; if (obj) this.root.add(obj); }
  escribe() {
    const { m, wq, wp, esq } = this, M = esq.boneMatrices, bq = m.bq, bp = m.bp; const put = (j, c, q, qi) => { mulInvB(Q, 0, q, qi, bq, c * 4); const x = Q[0], y = Q[1], z = Q[2], w = Q[3], x2 = x + x, y2 = y + y, z2 = z + z, xx = x * x2, xy = x * y2, xz = x * z2, yy = y * y2, yz = y * z2, zz = z * z2, wx = w * x2, wy = w * y2, wz = w * z2; const a = 1 - yy - zz, b = xy + wz, d = xz - wy, e = xy - wz, f = 1 - xx - zz, g = yz + wx, h = xz + wy, i = yz - wx, k = 1 - xx - yy, X = bp[c * 3], Y = bp[c * 3 + 1], Z = bp[c * 3 + 2], o = j * 16; M[o] = a; M[o + 1] = b; M[o + 2] = d; M[o + 3] = 0; M[o + 4] = e; M[o + 5] = f; M[o + 6] = g; M[o + 7] = 0; M[o + 8] = h; M[o + 9] = i; M[o + 10] = k; M[o + 11] = 0; M[o + 12] = wp[c * 3] - (a * X + e * Y + h * Z); M[o + 13] = wp[c * 3 + 1] - (b * X + f * Y + i * Z); M[o + 14] = wp[c * 3 + 2] - (d * X + g * Y + k * Z); M[o + 15] = 1; };
    for (let i = 0; i < NB; i++) put(i, i, wq, i * 4);
    if (this.lod > 0) { for (const a of m.art) { const s = a.c * 16; for (const j of a.h) M.copyWithin(j * 16, s, s + 16); if (a.tw) for (const j of a.tw) M.copyWithin(j * 16, s, s + 16); } }
    else for (let pasada = 0; pasada < 2; pasada++) for (const a of m.art) { if (!!a.t === !!pasada) continue; const c = a.c * 4; const base = this.bb ||= new Float64Array(4), C0 = this.bc ||= new Float64Array(4), T = a.T ||= new Float64Array(4); mul(base, 0, wq, a.p * 4, a.rest, 0); for (let k = 0; k < 4; k++) C0[k] = wq[c + k];
      if (a.t) { if (a.t === 1) mulInvA(Q, 0, base, 0, wq, c); else { mulInvA(Q2, 0, wq, c, wq, a.n * 4); mulInvB(Q, 0, Q2, 0, a.nr, 0); } let x = Q[0], w = Q[3]; const l = Math.hypot(x, w); if (l < 1e-5) { x = 0; w = 1; } else { x /= l; w /= l; } if (w < 0) { x = -x; w = -w; } const an = 2 * Math.atan2(x, w); a.an = an; if (a.t === 1) { Q2[0] = -x; Q2[1] = Q2[2] = 0; Q2[3] = w; mul(C0, 0, wq, c, Q2, 0); } for (let i = 0; i < 4; i++) { const g = (a.t === 1 ? -(1 - i / 3) : i / 3) * an / 2; Q2[0] = Math.sin(g); Q2[1] = Q2[2] = 0; Q2[3] = Math.cos(g); mul(Q3, 0, wq, c, Q2, 0); put(a.tw[i], a.c, Q3, 0); } }
      else { const pj = m.art.find(x => x.c === a.p); if (pj) { Q2[0] = Math.sin(pj.an / 2); Q2[1] = Q2[2] = 0; Q2[3] = Math.cos(pj.an / 2); mul(Q3, 0, wq, a.p * 4, Q2, 0); mul(base, 0, Q3, 0, a.rest, 0); } }
      for (let i = 0; i < 3; i++) { mixQ(Q3, 0, base, 0, C0, 0, (i + 1) / 4); put(a.h[i], a.c, Q3, 0); } }
    esq.boneTexture.needsUpdate = true;
    for (const h in this.anclas) { const o = this.anclas[h], i = o.userData.h; o.position.set(wp[i * 3], wp[i * 3 + 1], wp[i * 3 + 2]); o.quaternion.set(wq[i * 4], wq[i * 4 + 1], wq[i * 4 + 2], wq[i * 4 + 3]); }
  }
  // apuntar: yaw (+ a su izquierda) y pitch (+ hacia arriba) respecto al frente del cuerpo; n = postura quieta de referencia
  mira(n, w, yaw = 0, pitch = 0) { const r = pechoDe(n); if (!r || w <= .01) { this.fija = null; return; } const F = this._f ||= { q: new Float64Array(4), pecho: new Float64Array(4), cabeza: new Float64Array(4), n: null }; if (F.n !== n) { if (!F.n || !this.fija) { F.pecho.set(r.pecho); F.cabeza.set(r.cabeza); } F.n = n; } mixQ(F.pecho, 0, F.pecho, 0, r.pecho, 0, .16); mixQ(F.cabeza, 0, F.cabeza, 0, r.cabeza, 0, .16); eje(Q, 0, 1, 0, yaw); eje(Q2, 1, 0, 0, -pitch); mul(F.q, 0, Q, 0, Q2, 0); F.w = w; this.fija = F; }
  mundo(h, out = new THREE.Vector3()) { const i = HU[h] * 3; return out.set(this.wp[i], this.wp[i + 1], this.wp[i + 2]).applyMatrix4(this.root.matrixWorld); }
  cuelga(obj, h, p, q, cen) { const i = HU[h], a = this.ancla(h), b = this.m.bq, iq = new THREE.Quaternion(-b[i * 4], -b[i * 4 + 1], -b[i * 4 + 2], b[i * 4 + 3]), s = this.m.s, Q0 = q.clone(), v = new THREE.Vector3(...p); if (cen) v.sub(cen.clone().applyQuaternion(Q0)); if (obj.parent !== a) a.add(obj); obj.scale.setScalar(1 / s); obj.position.copy(v).divideScalar(s).applyQuaternion(iq); obj.quaternion.copy(iq).multiply(Q0); }
  dispose() { this.esq.dispose(); this.root.removeFromParent(); }
}
// cerrojo, bomba y cargador: mismas medidas que las tomas aprobadas (x = segundos desde el disparo)
const ez = x => { x = cl(x); return x * x * (3 - 2 * x); };
export const bombeo = x => { x -= .42; return x < 0 ? 0 : x < .2 ? ez(x / .2) : x < .28 ? 1 : 1 - ez((x - .28) / .2); };
export const cerrojo = x => [x < .5 ? 0 : x < .62 ? ez((x - .5) / .12) : x < 1 ? 1 : 1 - ez((x - 1) / .12), x < .62 ? 0 : x < .78 ? ez((x - .62) / .16) : x < .84 ? 1 : 1 - ez((x - .84) / .16)];
