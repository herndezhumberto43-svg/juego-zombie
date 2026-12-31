// Gente realista: pone los cuerpos nuevos (zombis, protagonista, sobrevivientes, saqueadores) encima de la lógica del juego.
// El juego sigue decidiendo qué hace cada quien; aquí solo se ve. Si los modelos no están, el juego se ve como siempre.
import * as THREE from 'three';
import { gltf, baja, preparaCargador, aliviaTodo, sube, CAL } from './modelos.js';
import * as CU from './cuerpo.js';
import { arma, copiaArma, lodArma } from './armas.js';

const cl = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, ez = x => { x = cl(x); return x * x * (3 - 2 * x); }, R = (a, b) => a + Math.random() * (b - a), damp = (a, b, k, dt) => b + (a - b) * Math.exp(-k * dt), pick = L => L[Math.floor(Math.random() * L.length)];
const giro = (a, b) => ((b - a + Math.PI) % 6.283185 + 6.283185) % 6.283185 - Math.PI;
export const GE = { listo: false, M: {}, A: {}, det: 1, cam: new THREE.Vector3(), n: 0, vista: new THREE.Frustum(), sexo: 'm' };
export const IDS = ['m', 'f', 'z1', 'z2', 'z3', 'z4', 'z5', 'z6', 'z7', 'z8', 'n1', 'n2', 'n3', 'n4', 'n5', 'n6', 'n7', 'n8', 'h2', 'h3', 'h4', 'h5', 'h7'];
const ARM = ['pistola', 'revolver', 'rifle', 'ak', 'carabina', 'subfusil', 'franco', 'escopeta', 'recortada', 'ballesta', 'arco', 'machete', 'hacha', 'bate', 'barreta', 'martillo', 'llave'];
export async function prepara(renderer, ids = IDS, armas = ARM, av) {
  let hechos = 0; const uno = () => av?.(++hechos / (ids.length + armas.length));
  preparaCargador(renderer); CU.cargaMov(await baja('mov.bin')); await Promise.all([...ids.map(async i => { try { const g = await gltf('p_' + i); aliviaTodo(g.scene, i === 'm' || i === 'f' ? [1536, 3072, 3072][CAL] : [1024, 1024, 2048][CAL]); GE.M[i] = CU.modeloDe(g); } catch (e) { console.warn('persona', i, e); } uno(); }), ...armas.map(async n => { try { GE.A[n] = await arma(n); mide(GE.A[n]); aliviaTodo(GE.A[n], [512, 1024, 1024][CAL]); } catch (e) { console.warn('arma', n, e); } uno(); })]);
  await sube(renderer); GE.listo = !!GE.M.m; return GE.listo;
}
const _b = new THREE.Box3(); function mide(g) { _b.makeEmpty(); for (const p of g.userData.piezas) if (p) for (const e of p.children) if (e.userData.lod === 0) { e.geometry.computeBoundingBox(); _b.union(e.geometry.boundingBox.clone().applyMatrix4(e.matrix).translate(p.position)); } g.userData.cen = _b.getCenter(new THREE.Vector3()); g.userData.tam = _b.getSize(new THREE.Vector3()); }
const otra = n => { const g = copiaArma(GE.A[n]); g.userData.cen = GE.A[n].userData.cen; g.userData.tam = GE.A[n].userData.tam; return g; };

// ---------- nivel de detalle y ritmo según la distancia a la cámara
const _p = new THREE.Vector3(), _s = new THREE.Sphere(), _m = new THREE.Matrix4();
export function camara(c) { c.updateMatrixWorld(); GE.cam.setFromMatrixPosition(c.matrixWorld); GE.vista.setFromProjectionMatrix(_m.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse.copy(c.matrixWorld).invert())); GE.n++; }
// devuelve los segundos que hay que avanzar en este cuadro (0 = esta vez no toca)
function toca(c, pos, dt) { const d = pos.distanceTo(GE.cam), k = GE.det; c.setLod(d < 8 * k ? 0 : d < 24 * k ? 1 : 2); c.sombra(d < 40); c.ac = (c.ac || 0) + dt; _s.center.copy(pos); _s.center.y += .9; _s.radius = 2.4; const ve = GE.vista.intersectsSphere(_s), cada = ve ? (d < 22 ? 1 : d < 45 ? 2 : 4) : d < 12 ? 4 : 12; if ((GE.n + c.id) % cada) return 0; const t = c.ac; c.ac = 0; return Math.min(t, .3); }

// ---------- zombis
const TINTES = [0xffffff, 0xe6ead8, 0xd8cfc6, 0xf0e2da], TM = new Map();
function tinte(c, k) { if (!k) return; for (const o of c.mallas) { const id = o.material.uuid + k; let m = TM.get(id); if (!m) { m = o.material.clone(); m.color.multiply(new THREE.Color(TINTES[k])); TM.set(id, m); } o.material = m; } }
const _q = new Float64Array(4), _r = new Float64Array(4);
const mulq = (a, i, b) => { const x = a[i], y = a[i + 1], z = a[i + 2], w = a[i + 3]; a[i] = x * b[3] + w * b[0] + y * b[2] - z * b[1]; a[i + 1] = y * b[3] + w * b[1] + z * b[0] - x * b[2]; a[i + 2] = z * b[3] + w * b[2] + x * b[1] - y * b[0]; a[i + 3] = w * b[3] - x * b[0] - y * b[1] - z * b[2]; };
const tuerce = (c, h, ax, a) => { const e = [0, 0, 0]; e[ax] = 1; CU.eje(_r, ...e, a); mulq(c.lq, CU.HU[h] * 4, _r); };
export function zombi(kind, mil) {
  if (!GE.listo) return null; const id = mil ? 'z8' : kind === 'mich' ? pick(['z3', 'z3', 'z4', 'z7']) : kind === 'soldier' ? pick(['z1', 'z6', 'z5']) : pick(['z2', 'z4', 'z5', 'z7', 'z4', 'z1']); const M = GE.M[id]; if (!M) return null;
  const c = new CU.Cuerpo(M, 'm'); c.zid = id; c.root.scale.multiplyScalar(R(.96, 1.04)); tinte(c, Math.floor(Math.random() * TINTES.length)); c.paso = Math.random() < .5 ? 'z.walk' : 'z.walk2'; c.sg = Math.random() < .5 ? -1 : 1;
  const lad = R(-.3, .3), agacha = R(-.05, .16), tor = R(-.1, .1); c.fl = 0; c.prev = b => { if (b.muerto) return; tuerce(b, 'Neck', 1, lad * .5 + .06 * Math.sin(b.t * 1.3)); tuerce(b, 'Head', 1, lad * .5); tuerce(b, 'Spine1', 2, agacha - b.fl * 1.6); tuerce(b, 'Spine1', 0, tor + b.fl * b.sg); };
  c.base({ [c.paso]: 1 }, 0); c.pose();
  const hd = new THREE.Object3D(); hd.position.x = .07; c.ancla('Head').add(hd); return { cu: c, huesos: { head: hd, spine: c.ancla('Spine1'), spine2: c.ancla('Spine2'), hips: c.ancla('Pelvis') } };
}
// marchas falsas con la forma que espera el juego (las escenas de cine las usan directo)
export function mezclaZ(c) {
  const a = n => ({ w: n === 'walk' ? 1 : 0, timeScale: 1, time: 0, setEffectiveWeight(v) { this.w = v; return this; }, play() { return this; }, stop() { return this; }, getClip: () => ({ duration: 1 }) }), walk = a('walk'), run = a('run');
  return { walk, run, mixer: { timeScale: 1, update(dt) { if (dt) { c.base({ [c.paso]: walk.w, 'z.run': run.w }, dt); c.avanza(dt, (walk.w * walk.timeScale * 1.1 + run.w * run.timeScale * 3.4) * this.timeScale); } c.pose(); }, stopAllAction() {}, uncacheRoot() {} } };
}
// colgado del patín del helicóptero (escena final): las dos manos arriba, agarradas
export function cuelgaZ(z) { const c = z.cu; if (!c || c.metas) return; c.prev = null; c.metas = b => ['L_Hand', 'R_Hand'].map(n => { const i = CU.HU[n], S = (i - 2) * 3; return { h: i, w: 1, p: [b.wp[S] * 1.15, b.wp[S + 1] + .56 / b.m.s, b.wp[S + 2] + .06] }; }); }
export function animaZ(z, dt, want) {
  const c = z.cu; c.fl = z.flinch > 0 ? Math.min(.3, z.flinch * 1.7) : damp(c.fl, 0, 12, dt); if (z.atkPhase >= 0 && !c.pega) { c.pega = true; c.accion('z.atk', { ent: .14, sal: .22, desde: z.atkPhase, solo: z.speed > .5 ? 'arriba' : 'todo' }); } else if (z.atkPhase < 0) c.pega = false;
  const t = toca(c, z.obj.position, dt); if (!t) return; const v = Math.max(0, z.speed), cor = z.runner && v > 2 ? 1 : .55 * cl((v - 1.35) / 1.2), par = 1 - ez(v / .45); c.base({ 'z.idle': par, [c.paso]: (1 - par) * (1 - cor), 'z.run': (1 - par) * cor }, t, 7); c.avanza(t, v); c.pose();
}
// muere: cae según de dónde vino el golpe y se queda como cayó; ya en el suelo no gasta nada
export function muereZ(z, dt) {
  const c = z.cu; if (!c.muerto) { c.muerto = true; c.extra = null; const f = z.fallDir + Math.PI, g = giro(f, z.obj.rotation.y), esp = Math.abs(g) > 1.75; c.meta = esp ? z.fallDir : f; c.cae = esp || Math.random() < .3 ? 'z.die2' : 'z.die'; const K = CU.clip(c.cae); if (z.corpse || z.dead > .9) { z.obj.rotation.set(0, c.meta, 0); c.accion(c.cae, { desde: K.d, ent: 0, queda: true }); c.setLod(1); c.acc.w = 1; c.pose(); c.quieto = true; inclina(z); return; } c.accion(c.cae, { ent: .12, queda: true, vel: c.cae === 'z.die2' ? 1.45 : 1.15 }); }
  z.obj.rotation.x = 0; z.obj.rotation.z = 0; const d = z.obj.position.distanceTo(GE.cam); c.setLod(d < 8 * GE.det ? 0 : d < 24 * GE.det ? 1 : 2); c.sombra(d < 40); if (c.quieto && c.lodP === c.lod) return; z.obj.rotation.y += giro(z.obj.rotation.y, c.meta) * Math.min(1, dt * 9); c.avanza(dt, 0); c.pose(); c.lodP = c.lod; if (!c.quieto && c.acc && c.acc.t >= c.acc.c.d + .1) { c.quieto = true; }
  inclina(z);
}
// el cuerpo tirado sigue la inclinación del terreno
export const SUELO = { h: null }; function inclina(z) { if (!SUELO.h || z.cu.inc) return; const k = z.cu.quieto || z.dead > 1.2; if (!k) return; z.cu.inc = 1; const p = z.obj.position, y = z.obj.rotation.y, fx = Math.sin(y), fz = Math.cos(y), a = SUELO.h(p.x + fx * .8, p.z + fz * .8), b = SUELO.h(p.x - fx * .8, p.z - fz * .8), i = Math.atan2(a - b, 1.6); if (Math.abs(i) < .6) z.cu.root.rotation.x = -i; }

// ---------- armas del juego → modelos
export const DE = { pistol: 'pistola', revolver: 'revolver', rifle: 'ak', sniper: 'franco', shotgun: 'escopeta', crossbow: 'ballesta', bow: 'arco', machete: 'machete', axe: 'hacha', bat: 'bate' };
const CORTA = new Set(['pistola', 'revolver']), GOLPE = new Set(['machete', 'hacha', 'bate', 'barreta', 'martillo', 'llave']), DOS = new Set(['hacha', 'bate']);
// las del jugador: mismas claves del juego, misma forma (grupo con punta)
export function armasJugador(orig, scene) {
  if (!GE.listo) return orig; const o = {}; for (const k in orig) { const n = DE[k]; if (!GE.A[n]) { o[k] = orig[k]; continue; } const g = otra(n); g.visible = false; const u = g.userData; g.userData = {}; for (const q in u) Object.defineProperty(g.userData, q, { value: u[q], enumerable: false, writable: true }); scene.add(g); orig[k].visible = false; orig[k].removeFromParent(); o[k] = g; } return o;
}
export const real = g => !!g?.userData?.piezas;
const base3 = (z, x) => { const Z = new THREE.Vector3(...z).normalize(), X = new THREE.Vector3(...x), Y = new THREE.Vector3().crossVectors(Z, X).normalize(); X.crossVectors(Y, Z).normalize(); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z)); };
const Q_ESP = base3([.42, -.9, .02], [0, 0, -1]), Q_ESP2 = base3([-.42, -.9, .02], [0, 0, -1]), Q_BAL = base3([.35, -.92, .02], [-.92, -.35, 0]), Q_ARC = (() => { const y = new THREE.Vector3(.5, .86, 0).normalize(), z = new THREE.Vector3(-y.y, y.x, 0), x = new THREE.Vector3().crossVectors(y, z); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)); })(), Q_CAD = base3([0, -1, .12], [-1, 0, 0]), Q_MAC = base3([.05, -1, -.22], [1, 0, 0]);
// guarda las armas que no se están usando: largas a la espalda, cortas en la cadera
function guarda(c, k, g, n) {
  const t = g.userData.tam, f = c.set === 'f' ? .94 : 1; g.visible = true; for (const p of g.userData.piezas) if (p) { p.position.copy(p.userData.p0); p.quaternion.identity(); p.visible = true; }
  if (CORTA.has(k)) c.cuelga(g, 'Pelvis', [-.185 * f, -.07, .01], Q_CAD, g.userData.cen); else if (k === 'machete') c.cuelga(g, 'Pelvis', [.2 * f, -.17, -.02], Q_MAC, g.userData.cen); else if (k === 'ballesta') c.cuelga(g, 'Spine2', [n % 2 ? -.03 : .03, .0, -.118 * f - t.y / 2 - n * .06], Q_BAL, g.userData.cen); else if (k === 'arco') c.cuelga(g, 'Spine2', [0, -.05, -.15 * f - n * .06], Q_ARC, g.userData.cen); else c.cuelga(g, 'Spine2', [n % 2 ? -.03 : .03, .0, -.118 * f - t.x / 2 - n * .06], n % 2 ? Q_ESP2 : Q_ESP, g.userData.cen);
}

// ---------- recarga: la mano izquierda va al arma, al cinturón y de regreso
const CARGA = { ak: { p: null, n: 1 }, pistola: { d: [.03, -.13, -.02], n: 1 }, revolver: { d: [.045, -.02, .1], n: 1 }, franco: { d: [.055, .03, .12], n: 1 }, escopeta: { d: [.06, -.03, .13], n: 3 }, recortada: { d: [.06, -.03, .13], n: 2 }, ballesta: { d: [.05, .09, .18], n: 1 }, rifle: { d: [.055, -.02, .12], n: 1 }, carabina: { d: [.05, -.08, .12], n: 1 }, subfusil: { d: [.05, -.12, .1], n: 1 } };
function recarga(c, tipo, dur) {
  const G = CU.agarre(c.set, tipo, 'L'), GR = CU.agarre(c.set, tipo, 'R'), K = CARGA[tipo]; if (!G || !GR || !K) return; const M = CU.agarre(c.set, 'ak', 'M'), n = K.n, pm = [GR.p[0] + K.d[0], GR.p[1] + K.d[1], GR.p[2] + K.d[2]], qm = CORTA.has(tipo) ? G.q : M.q, o = { t: 0, dur }; const V = new THREE.Vector3(), Qg = new THREE.Quaternion(), A = new THREE.Quaternion(), B = new THREE.Quaternion(), P = new THREE.Vector3(), Pf = new THREE.Vector3();
  const U = [[0, 0]]; const t0 = .12, t1 = .9; for (let i = 0; i < n; i++) { const a = t0 + (t1 - t0) * i / n, L = (t1 - t0) / n; U.push([a, i ? 1 : 0], [a + L * .22, 1], [a + L * .55, 2], [a + L * .66, 2], [a + L * .92, 1]); } U.push([1, 0]);
  c.recarga = (gq, gp, s) => { const u = cl(o.t / o.dur); let j = 0; while (j < U.length - 2 && u > U[j + 1][0]) j++; const e = ez((u - U[j][0]) / Math.max(1e-4, U[j + 1][0] - U[j][0])); Qg.set(gq[0], gq[1], gq[2], gq[3]); const wq = c.wq, wp = c.wp;
    const pt = (k, v, q) => { if (k === 2) { q.set(wq[0], wq[1], wq[2], wq[3]); const b = c.m.bq, i = new THREE.Quaternion(-b[0], -b[1], -b[2], b[3]); q.multiply(i); v.set(.2, .02, .1).applyQuaternion(q).add(_p.set(wp[0], wp[1], wp[2])); const y = v.y; q.multiply(QCIN); return; } const g = k ? pm : G.p, h = k ? qm : G.q; v.set(g[0] / s, g[1] / s, g[2] / s).applyQuaternion(Qg); v.x += gp[0]; v.y += gp[1]; v.z += gp[2]; q.set(h[0], h[1], h[2], h[3]).premultiply(Qg); };
    pt(U[j][1], V, A); pt(U[j + 1][1], P, B); Pf.copy(V).lerp(P, e); if (U[j][1] !== U[j + 1][1]) Pf.y -= .035 * Math.sin(e * Math.PI); A.slerp(B, e); return { p: [Pf.x, Pf.y, Pf.z], q: [A.x, A.y, A.z, A.w], w: 1 }; };
  c.recDatos = o;
}
// mano en el cinturón: palma hacia la cadera, dedos hacia abajo (x del hueso = hacia los dedos)
const QCIN = (() => { const x = new THREE.Vector3(.1, -1, .25).normalize(), y0 = new THREE.Vector3(-1, -.1, .1), z = new THREE.Vector3().crossVectors(x, y0).normalize(), y = new THREE.Vector3().crossVectors(z, x); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)); })();

// ---------- piezas que se mueven: bomba de la escopeta y cerrojo del francotirador
function piezas(c, g, k) {
  const P = g?.userData.piezas; if (!P?.[1]) return; const p = P[1], x = c.tiroT ?? 9; p.position.copy(p.userData.p0); p.quaternion.identity(); p.visible = true;
  if (k === 'escopeta') p.position.z -= .085 * CU.bombeo(x); else if (k === 'franco' || k === 'rifle') { const [a, b] = CU.cerrojo(x), an = -a * 62 * Math.PI / 180, cy = k === 'rifle' ? .1465 : p.userData.p0.y; const dy = p.userData.p0.y - cy, dx = p.userData.p0.x; p.position.set(dx * Math.cos(an) - dy * Math.sin(an), cy + dx * Math.sin(an) + dy * Math.cos(an), p.userData.p0.z - .085 * b); p.rotation.set(0, 0, an); }
}
// disparo: retroceso y, según el arma, bombeo o cerrojo
export function tiro(c, k) { c.ret = Math.min(1.8, c.ret + (k === 'escopeta' || k === 'recortada' || k === 'franco' ? 1.7 : k === 'revolver' ? 1.3 : k === 'ballesta' || k === 'arco' ? .35 : .8)); c.tiroT = 0; if (k === 'escopeta') c.accion('pump'.replace(/^/, c.set + '.'), { solo: 'brazos', desde: .05, ent: .16, sal: .16 }); else if (k === 'franco' || k === 'rifle') { c.accion(c.set + '.bolt', { solo: 'brazos', desde: .02, ent: .2, sal: .2 }); } }

// ---------- postura del cuerpo con cualquier arma. o: {k arma o null, v m/s, vx atrás, pie 0/1/2, ap 0-1, yaw, pitch, corre 0-1, herido, aire}
export function postura(c, o, dt) {
  const g = c.set + '.', k = o.k, mel = GOLPE.has(k), L = k && !mel ? (CORTA.has(k) ? 'P' : 'L') : null, S = c.S ||= {}; S.ap = damp(S.ap || 0, o.ap || 0, 13, dt); const v = o.v || 0, cor = o.corre || 0, mov = cl(v / .9), and = mov * (1 - cor), qui = 1 - mov; const b = {}, br = {}; const kb = k === 'arco' ? 'ballesta' : k; const ar = (n, w) => { if (w > .001) br[g + 'A.' + kb + '.' + n] = (br[g + 'A.' + kb + '.' + n] || 0) + w; }, su = (n, w) => { if (w > .001) b[g + n] = (b[g + n] || 0) + w; }; let kd = 9, ref = null; const ap = o.ap || 0;
  if (o.rodilla) { su('L.knee', 1); kd = 7; }
  else if (o.pie === 2) { if (mov > .15 || !L) su('crawl', 1); else { su(L + '.prone', 1); ar('prone', 1); ref = L + '.prone'; } kd = 6; }
  else if (o.pie === 1) { if (L) { su(L + '.low', qui * (1 - ap)); su(L + '.lowW', mov * (1 - ap)); su(L + '.knee', qui * ap); su(L + '.lowaimW', mov * ap); ar('low', 1 - ap); ar(mov > .5 ? 'aim' : 'knee', ap); ref = L + (mov > .5 ? '.aim' : '.knee'); } else { su('M.low', qui); su('L.lowW', mov); br[g + 'M.low'] = 1;  } }
  else if (o.herido && !ap) { su('hidle', qui); su('hwalk', and); su('hrun', mov * cor); }
  else if (L) { su(L + '.ready', qui * (1 - ap)); su(L + '.readyW', and * (1 - ap)); su(L + '.runW', mov * cor * (1 - ap)); su(L + '.aim', qui * ap); su(L + '.aimW', mov * ap); ar('ready', (1 - ap) * (1 - mov * cor)); ar('run', (1 - ap) * mov * cor); ar('aim', ap); ref = L + '.aim'; }
  else { su('idle', qui * (1 - ap)); su('walk', and * (1 - ap)); su('run', mov * cor * (1 - ap)); if (ap) { su('M.guard', qui * ap); su('L.aimW', mov * ap); if (mov * ap > .3) br[g + 'M.guard'] = 1; } if (k && !ap) br[g + 'A.' + k + '.hand'] = 1; }
  c.lado = mel && !ap && o.pie !== 1 ? 'R' : null;
  if (o.aire > .02) { const n = o.aireCorre > .5 ? 'airrun' : 'air'; for (const x in b) b[x] *= 1 - o.aire; su(n, o.aire); kd = 20; } if (o.cae > .02) { for (const x in b) b[x] *= 1 - o.cae; su('land', o.cae); kd = 20; } if (ap > .5 || S.ap > .4) kd = Math.max(kd, 13);
  if (c.arma) c.arma.solo = mel && !(ap && DOS.has(k)) ? 'R' : null;
  c.base(b, dt, kd); c.baseBrazos(br, dt, 12); c.avanza(dt, v, o.atras); if (c.tiroT != null) c.tiroT += dt; if (c.recDatos) { c.recDatos.t += dt; if (c.recDatos.t >= c.recDatos.dur) { c.recDatos = null; c.recarga = null; } }
  if (L && ref && S.ap > .02) c.mira(g + ref, ez(S.ap), o.yaw || 0, o.pitch || 0); else c.mira(null, 0);
  if (k === 'arco' && o.pie !== 2) arco(c, S.ap, o); else if (c.metas && c.metas.arco) c.metas = null;
  c.mano = k === 'arco' ? 'L' : (k === 'franco' || k === 'rifle') && c.acc?.n.endsWith('.bolt') ? 'L' : null;
}
// arco: la izquierda lo sostiene al frente y la derecha jala la cuerda (más tensa mientras más se apunta)
const _ga = new THREE.Quaternion(), _ea = new THREE.Euler(0, 0, 0, 'YXZ'), _va = new THREE.Vector3(), _vb = new THREE.Vector3(), _qa = new THREE.Quaternion();
function arco(c, ap, o) { const G = CU.agarre(c.set, 'arco', 'L'), H = CU.agarre(c.set, 'arco', 'R'); if (!G || !H) return; const e = ez(ap), s = c.m.s, d = c.tiroT != null && c.tiroT < .5 ? 0 : 1; const f = c.metas = b => { _ea.set(-(-.75 + (.75 + (o.pitch || 0)) * e), (o.yaw || 0) + .25 * (1 - e), (1 - e) * .5); _ga.setFromEuler(_ea); const w = b.wp; _va.set(0, 0, (.42 + .13 * e) / s).applyQuaternion(_ga); const L = [w[21] + _va.x, w[22] + _va.y - .02 * e, w[23] + _va.z]; _qa.set(...G.q).premultiply(_ga); const A = { h: 9, p: L, q: [_qa.x, _qa.y, _qa.z, _qa.w], w: 1 }; _vb.set(H.p[0] - G.p[0], H.p[1] - G.p[1], H.p[2] - G.p[2] - .36 * e * d).divideScalar(s).applyQuaternion(_ga); _qa.set(...H.q).premultiply(_ga); return [A, { h: 28, p: [L[0] + _vb.x, L[1] + _vb.y, L[2] + _vb.z], q: [_qa.x, _qa.y, _qa.z, _qa.w], w: e }]; }; f.arco = 1; }
// talar: el hachazo aprobado, repetido al ritmo del juego (el golpe entra en la fase .96)
export function tala(c, t) { const n = c.set + '.slash.hacha', ph = (t * .75) % 1, x = ((ph - .705 + 1) % 1) / .75; if (c.acc?.n !== n || x < c.talaX) c.accion(n, { desde: x, ent: .12, sal: .12 }); c.talaX = x; }
// el arma que lleva en la mano
export function empuna(c, k, g) { if (c.arma?.obj === g && c.arma?.tipo === k) return; if (c.arma?.obj && c.arma.obj !== g) c.arma.obj.removeFromParent(); if (!g) { c.arma = null; c.recarga = c.recDatos = null; return; } g.position.set(0, 0, 0); g.quaternion.identity(); c.toma(k, g); }

// ---------- trabajo: se copian las direcciones de brazos y piernas del esqueleto del juego (sentarse, martillar, escombros, fogata, saludar, comer)
const _i = new THREE.Quaternion(), _w = new THREE.Vector3(), _w2 = new THREE.Vector3(); const wp = (o, v) => v.setFromMatrixPosition(o.matrixWorld);
const TRAB = { sit: { p: 1, b: 3, i: .3, alto: .5 }, dig: { b: 3, i: .5 }, build: { b: 3, i: .28 }, tend: { b: 3, i: .34 }, fire: { b: 3, i: .34 }, wave: { b: 1, i: 0 }, eat: { b: 3, i: .08 }, meat: { b: 1, i: .08 }, drink: { b: 1, i: 0 }, sip: { b: 3, i: .05 }, heal: { b: 3, i: .2 }, search: { b: 3, i: .35 } };
export function trabajo(c, modo, B, obj, dt) {
  const T = TRAB[modo]; if (!T && !c.extra) return; const X = c.extra ||= { wL: 0, wBL: 0, wBR: 0, pL: [0, -1, 0, 0, -1, 0], pR: [0, -1, 0, 0, -1, 0], bL: [0, -1, 0, 0, -1, 0], bR: [0, -1, 0, 0, -1, 0], incl: 0, giro: 0, alto: null, z: 0 }; if (T && B?.la) { if (modo !== 'search') { obj.updateWorldMatrix(true, true); _i.setFromAxisAngle(_w.set(0, 1, 0), -obj.rotation.y); const dir = (a, b, o, k) => { wp(B[b], _w).sub(wp(B[a], _w2)).applyQuaternion(_i).normalize(); o[k] = _w.x; o[k + 1] = _w.y; o[k + 2] = _w.z; }; if (T.p) { dir('lu', 'll', X.pL, 0); dir('ll', 'lft', X.pL, 3); dir('ru', 'rl', X.pR, 0); dir('rl', 'rft', X.pR, 3); X.alto = T.alto ?? null; } if (T.b & 2) { dir('la', 'lf', X.bL, 0); dir('lf', 'lh', X.bL, 3); } if (T.b & 1) { dir('ra', 'rf', X.bR, 0); dir('rf', 'rh', X.bR, 3); } } else manosBuscan(X, c.t); }
  const k = 9; X.wL = damp(X.wL, T?.p ? 1 : 0, k, dt); X.wBL = damp(X.wBL, T && T.b & 2 ? 1 : 0, k, dt); X.wBR = damp(X.wBR, T && T.b & 1 ? 1 : 0, k, dt); X.incl = damp(X.incl, T?.i || 0, k, dt); if (Math.max(X.wL, X.wBL, X.wBR) < .01 && Math.abs(X.incl) < .01) c.extra = null;
}
export const HINCA = new Set(['dig', 'build', 'tend', 'fire']);
// buscar en un mueble o cajuela: las manos remueven al frente
export function manosBuscan(X, t) { const s = Math.sin(t * 5.2), q = Math.sin(t * 5.2 + 1.9); const n = (o, i, x, y, z) => { const l = Math.hypot(x, y, z); o[i] = x / l; o[i + 1] = y / l; o[i + 2] = z / l; }; n(X.bL, 0, .14, -.8, .5 + .12 * s); n(X.bL, 3, -.2 - .12 * q, -.12 + .16 * s, 1); n(X.bR, 0, -.14, -.8, .5 + .12 * q); n(X.bR, 3, .2 + .12 * s, -.12 + .16 * q, 1); }
export { CU, lodArma, otra, toca, ez, damp, cl, giro, GOLPE, CORTA, DOS, guarda, recarga, piezas };
