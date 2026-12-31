// El protagonista realista: lee el estado del juego (velocidad, postura, puntería, golpe, recarga, trabajo) y lo muestra con los movimientos aprobados.
import * as THREE from 'three';
import { GE, CU, DE, GOLPE, DOS, postura, empuna, guarda, tiro as tiroArma, recarga, piezas, trabajo, tala, HINCA, otra, lodArma, damp, cl } from './gente.js';
import * as RO from './ropa.js';
const LARGA = k => !['pistola', 'revolver', 'machete'].includes(k);
export function ponJugador(pg, h, gunMesh) {
  if (!GE.listo) return null; let c = null; h.mesh.visible = false; const herr = {}; const her = n => herr[n] ||= GE.A[n] ? otra(n) : null; const E = { rec: 0, prevSw: -1, prevPie: 0, dolor: 0, vivo: true, arma: null, pt: 0, pw: 0, pm: 28 };
  let fit = 'mateo', acc = []; const pon = sx => { const v = c; c = RO.cuerpo(sx === 'f' ? 'f' : 'm', fit, acc); c.setLod(0); c.sombra(true); c.prev = cierraPuños; c.trasBrazos = muñeca; pg.add(c.root); GE.sexo = sx; if (v) { for (const k in gunMesh) gunMesh[k].removeFromParent(); for (const n in herr) herr[n]?.removeFromParent(); v.dispose(); } c.base({ [c.set + '.idle']: 1 }, 0); c.pose(); J.c = c; };
  const J = {
    c: null, pon, viste(f, a) { fit = f; acc = a; pon(GE.sexo); }, get sexo() { return GE.sexo; },
    tiro(id) { if (DE[id]) tiroArma(c, DE[id]); },
    recarga(id, dur) { const k = DE[id]; if (!k) return; c.tiroT = null; if (c.acc) c.acc = null; if (k === 'ak') { c.accion(c.set + '.reload.ak', { solo: 'brazos', vel: 3.7 / dur, ent: .12, sal: .16 }); J.carg = { t: 0, v: 3.7 / dur }; } else recarga(c, k, dur); },
    golpe() { if (E.dolor > 0 || !E.vivo) return; E.dolor = .7; if (!c.acc && !c.recarga) c.accion(c.set + '.hit', { solo: 'arriba', vel: 1.35, ent: .06, sal: .2 }); },
    // o: dt, hs, atras, vivo, aim (0/1), aimB, pie, corre, yaw, pitch, aire, aireCorre, cae, arma (id), tiene{}, sw (tiempo del golpe), work, hp, slope, PB, EAT, rec
    cuadro(o) {
      const dt = o.dt; E.dolor -= dt; const k = DE[o.arma], mel = GOLPE.has(k), W = o.work, come = W && W.eat, W0 = W?.kind; if (!pg.visible) return;
      if (!o.vivo) { if (E.vivo) { E.vivo = false; c.extra = c.metas = null; c.recarga = c.recDatos = null; empuna(c, null); for (const x in gunMesh) gunMesh[x].visible = false; for (const n in herr) if (herr[n]) herr[n].visible = false; c.brazos.clear(); c.sumaB = 0; c.mira(null, 0); c.accion(c.set + '.die', { queda: true, ent: .16 }); } c.avanza(dt, 0); c.pose(); return; }
      if (!E.vivo) { E.vivo = true; c.acc = null; }
      const herido = o.hp < 25, libre = !!W || (herido && !o.aim && !o.pie && !mel && !c.recarga && o.sw < 0) || (o.pie === 2 && mel); let nh = null; if (W0 === 'chop') nh = 'hacha'; else if (W0 === 'build') nh = 'martillo'; const enMano = libre ? nh : k;
      const g = libre ? (nh ? her(nh) : null) : gunMesh[o.arma]; empuna(c, enMano, g); if (g) g.visible = true; for (const n in herr) if (herr[n] && herr[n] !== g) { herr[n].visible = false; herr[n].removeFromParent(); }
      let nb = 0; for (const x in gunMesh) { const q = gunMesh[x]; if (!o.tiene[x]) { q.visible = false; continue; } if (q === g) continue; const kk = DE[x]; guarda(c, kk, q, LARGA(kk) ? nb++ : 0); if (LARGA(kk) && nb > 2) q.visible = false; }
      if (o.pie === 2 && E.prevPie !== 2) c.accion(c.set + '.drop', { solo: 'todo', desde: E.prevPie === 1 ? .45 : .1, vel: 1.7, ent: .12, sal: .22 }); else if (o.pie !== 2 && c.acc?.n.endsWith('.drop')) c.acc = null; E.prevPie = o.pie;
      // a mano limpia: se pone en guardia y pega un puñetazo, una vez con cada mano
      const pu = o.arma === 'mano' && !W && o.sw >= 0 && o.sw < .42; if (pu && (E.prevSw < 0 || o.sw < E.prevSw)) E.pm = E.pm === 28 ? 9 : 28; if (pu) E.pt = .7; else E.pt -= dt; E.pw = damp(E.pw, E.pt > 0 && !W ? 1 : 0, 14, dt); if (pu) { E.pe = puño(o.sw); if (!c.metas) c.metas = jab; } else { E.pe = 0; if (c.metas === jab) c.metas = null; }
      if (o.sw >= 0 && (E.prevSw < 0 || o.sw < E.prevSw) && mel) c.accion(c.set + (k === 'hacha' || k === 'bate' ? '.slash.' + k : '.slash'), { desde: .17 + o.sw, ent: .07, sal: .25, solo: o.hs > .6 || o.pie ? 'arriba' : 'todo' }); E.prevSw = o.sw;
      postura(c, { k: libre ? null : k, rodilla: HINCA.has(W0), v: o.hs, atras: o.atras, pie: o.pie, ap: W ? 0 : Math.max(o.aim, o.arma === 'mano' && o.pie !== 2 ? E.pw : 0), yaw: o.yaw, pitch: o.pitch, corre: o.corre, herido, aire: o.aire, aireCorre: o.aireCorre, cae: o.cae }, dt);
      if (W0 === 'chop') tala(c, W.t); else if (c.acc?.n.endsWith('.slash.hacha') && libre) c.acc = null; trabajo(c, W0 === 'chop' ? null : W0, o.PB, pg, dt); come && W0 !== 'heal' && W0 !== 'eat0' ? c.metas = boca(o.PB, W0, W.t) : c.metas && c.metas.boca && (c.metas = null);
      c.root.rotation.x = -(o.slope || 0) * cl(o.pieK); c.root.rotation.y = (E.pe || 0) * (E.pm === 28 ? .34 : -.34); c.pose(); if (!libre && g) piezas(c, g, k); if (J.carg) cargador(g, dt);
      if (come) comida(o.EAT, W0);
    },
  };
  // puños cerrados al pegar: los dedos se doblan sobre su propio eje (z) y el pulgar queda como al agarrar un mango
  const PU = {}, puños = set => PU[set] ||= (() => { const Q4 = (P, i) => new THREE.Quaternion(P.q[i * 4], P.q[i * 4 + 1], P.q[i * 4 + 2], P.q[i * 4 + 3]), re = CU.pechoDe(set + '.idle'), o = []; if (!re) return o; const z = new THREE.Vector3(0, 0, 1), dobla = g => new THREE.Quaternion().setFromAxisAngle(z, g * Math.PI / 180);
    for (const [n, a] of [['.slash.bate', 10], ['.A.barreta.hand', 29]]) { const P = CU.pechoDe(set + n); for (let i = 0; i < 15; i++) { const h = a + i, k = i % 3, r = i < 3 ? (P ? Q4(P, h) : Q4(re, h)) : k === 0 ? Q4(re, h).multiply(dobla(52)) : dobla(k === 1 ? 98 : 62); o.push([h * 4, r.x, r.y, r.z, r.w]); } } return o; })();
  // y la muñeca derecha, en línea con el antebrazo
  const muñeca = x => { const w = E.pw * cl((E.pe || 0) * 2.5); if (w < .02) return; const h = E.pm, b = x.m.bq, W = x.wq, Q4 = (t, i) => new THREE.Quaternion(t[i * 4], t[i * 4 + 1], t[i * 4 + 2], t[i * 4 + 3]), r = Q4(W, h).slerp(Q4(W, h - 1).multiply(Q4(b, h - 1).invert()).multiply(Q4(b, h)), w); W[h * 4] = r.x; W[h * 4 + 1] = r.y; W[h * 4 + 2] = r.z; W[h * 4 + 3] = r.w; };
  const cierraPuños = x => { const w = E.pw; if (w < .02) return; const l = x.lq; for (const [i, ...f] of puños(x.set)) { const s = l[i] * f[0] + l[i + 1] * f[1] + l[i + 2] * f[2] + l[i + 3] * f[3] < 0 ? -w : w; let n = 0; for (let k = 0; k < 4; k++) { l[i + k] = l[i + k] * (1 - w) + f[k] * s; n += l[i + k] ** 2; } n = Math.sqrt(n) || 1; for (let k = 0; k < 4; k++) l[i + k] /= n; } };
  // puñetazo: la mano sale rápido desde la guardia hasta el frente del hombro, pega (0.15 s) y regresa
  const puño = t => t < .15 ? 1 - (1 - t / .15) ** 2 : t < .2 ? 1 : 1 - cl((t - .2) / .22) ** .8, jab = x => { const h = E.pm, H = h * 3, S = (h - 2) * 3, w = x.wp, e = E.pe || 0, l = (a, b) => a + (b - a) * e; return [{ h, w: cl(e * 4), p: [l(w[H], w[S] * .45), l(w[H + 1], w[S + 1] + .02), l(w[H + 2], w[S + 2] + .56 / x.m.s)] }]; };
  // la mano llega de verdad a la boca: misma distancia mano–cabeza que en el juego
  const a = new THREE.Vector3(), b = new THREE.Vector3(), q = new THREE.Quaternion(); const boca = (B, kind, t) => { const f = x => { const s = x.m.s; b.setFromMatrixPosition(B.head.matrixWorld); a.setFromMatrixPosition(B.rh.matrixWorld).sub(b).applyQuaternion(q.setFromAxisAngle(b.set(0, 1, 0), -pg.rotation.y)); const w = cl(t / .25) * .9; return [{ h: 28, p: [x.wp[15] + a.x / s, x.wp[16] + a.y / s, x.wp[17] + (a.z + .02) / s], w }]; }; f.boca = 1; return f; };
  const comida = (EAT, kind) => { if (!EAT?.[kind]) return; pg.updateMatrixWorld(true); const iz = kind === 'eat', o = EAT[kind], h = iz ? 'L_Hand' : 'R_Hand', p = c.mundo(h, a), f = c.mundo(iz ? 'L_Forearm' : 'R_Forearm', b); f.subVectors(p, f).normalize(); o.position.copy(p).addScaledVector(f, .085); if (kind === 'heal' && EAT.wrap?.visible) EAT.wrap.position.copy(c.mundo('L_Forearm', a)).lerp(c.mundo('L_Hand', b), .6); };
  // el cargador va en la mano izquierda mientras recarga
  const cargador = (g, dt) => { const C = J.carg, p = g?.userData.piezas?.[1]; C.t += dt * C.v; if (!p || C.t > 3 || !c.acc?.n.endsWith('reload.ak')) { J.carg = null; if (p) { p.visible = true; p.position.copy(p.userData.p0); p.quaternion.identity(); } return; } if (C.t < .98) return; if (C.t > 1.45 && C.t < 1.8) { p.visible = false; return; } p.visible = true; const M = CU.agarre(c.set, 'ak', 'M'), s = c.m.s, gq = q.set(c.gq[0], c.gq[1], c.gq[2], c.gq[3]).invert(), hq = new THREE.Quaternion(c.wq[36], c.wq[37], c.wq[38], c.wq[39]).premultiply(gq), hp = a.set(c.wp[27] - c.gp[0], c.wp[28] - c.gp[1], c.wp[29] - c.gp[2]).multiplyScalar(s).applyQuaternion(gq); const mq = new THREE.Quaternion(...M.q).invert().premultiply(hq); const mp = b.set(...M.p).applyQuaternion(mq).negate().add(hp); p.quaternion.copy(mq); p.position.copy(p.userData.p0).applyQuaternion(mq).add(mp); };
  let sx = 'm'; try { sx = localStorage.getItem('ur:sexo') || 'm'; } catch { /* sin guardado */ } pon(sx); return J;
}
