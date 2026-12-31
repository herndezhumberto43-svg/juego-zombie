// Sobrevivientes, vecinos del Bastión y saqueadores con cuerpos realistas. Los niños se quedan como estaban.
import * as THREE from 'three';
import { GE, CU, toca, postura, empuna, tiro, trabajo, tala, HINCA, otra, lodArma, giro, cl, piezas } from './gente.js';
const QUIEN = { raul: 'n1', ana: 'n3', tomas: 'h5', elena: 'h3', marcos: 'n6', sofia: 'f', aurelio: 'h4', ines: 'n3', bruno: 'n4', chava: 'n6', carmen: 'h3', valeria: 'f', profe: 'h2' };
const MALOS = { rpm: ['n8', 'h4', 'h7', 'n8'], mich: ['h3', 'f'] }, ARM_MALOS = ['ak', 'carabina', 'subfusil', 'recortada', 'rifle'], MUJER = new Set(['f', 'n3', 'h3']); let nm = 0;
const pick = L => L[Math.floor(Math.random() * L.length)];
// viste a una persona del juego: el esqueleto de antes sigue trabajando, pero ya no se dibuja
export function viste(res, def) {
  if (!GE.listo || def.child || def.kid || (def.look?.scale || 1) < .85) return res; let id = QUIEN[def.id] || (def.kind && MALOS[def.kind] ? pick(MALOS[def.kind]) : MUJER.has('f') && def.look?.sex === 'f' ? 'h3' : 'n8'); if (id === 'f' && GE.sexo === 'f') id = 'h3'; const M = GE.M[id]; if (!M) return res;
  const c = new CU.Cuerpo(M, MUJER.has(id) ? 'f' : 'm'); c.ac = 9; c.malo = !def.id; if (c.malo) { for (const o of c.mallas) { const k = o.material.uuid + '|m'; let m = OSC.get(k); if (!m) { m = o.material.clone(); m.color.multiplyScalar(.72); OSC.set(k, m); } o.material = m; } c.k = ARM_MALOS[nm++ % ARM_MALOS.length]; } else if (def.id === 'raul') c.k = 'rifle'; else if (def.id === 'bruno') c.k = 'carabina';
  if (c.k && !GE.A[c.k]) c.k = null; c.g = c.k ? otra(c.k) : null; c.base({ [c.set + '.idle']: 1 }, 0); c.pose(); res.obj.add(c.root); res.cu = c; if (res.human) { res.human.mesh.visible = false; res.human.cu = c; } return res;
}
const OSC = new Map(), herr = (c, n) => (c.herr ||= {})[n] ||= GE.A[n] ? otra(n) : null, _v = new THREE.Vector3();
const lod = c => { if (c.arma?.obj?.userData.piezas) lodArma(c.arma.obj, c.lod); };
// quien solo está parado (vecinos del Bastión)
export function vecino(s, dt) { const c = s.cu, t = toca(c, s.obj.position, dt); if (!t) return; empuna(c, c.k || null, c.g); postura(c, { k: c.k, v: 0 }, t); c.pose(); lod(c); }
// sobrevivientes del refugio: caminan, cargan, talan, martillan, se sientan, vigilan y disparan
export function aldeano(s, dt) {
  const c = s.cu; if (!s.obj.visible) return; const t = toca(c, s.obj.position, dt); if (!t) return; const m = s.mode, ap = m === 'aim' && s.aimAt ? 1 : 0; for (const x of s.tool?.children || []) x.visible = false;
  const h = m === 'chop' ? 'hacha' : m === 'build' ? 'martillo' : null, usa = h || (m === 'sit' || m === 'tend' || m === 'fire' || m === 'dig' || m === 'wave' ? null : c.k), g = h ? herr(c, h) : usa ? c.g : null; empuna(c, usa, g);
  let yaw = 0, pitch = 0; if (ap) { const a = s.obj.position, b = s.aimAt.obj.position; yaw = giro(s.ry, Math.atan2(b.x - a.x, b.z - a.z)); pitch = Math.atan2(b.y - a.y - .25, Math.hypot(b.x - a.x, b.z - a.z)); if (s.shootCD > (c.cd0 ?? 9) + .3) tiro(c, c.k); } c.cd0 = s.shootCD;
  postura(c, { k: h ? null : usa, v: s.sp, ap, rodilla: HINCA.has(m), yaw: cl(yaw, -.6, .6), pitch, corre: cl((s.sp - 2.4) / 1.4) }, t); if (h === 'hacha') tala(c, s.t); else if (c.acc?.n.endsWith('.slash.hacha')) c.acc = null; trabajo(c, m === 'chop' || m === 'aim' ? null : m, s.bones, s.obj, t); c.pose(); if (usa && g) piezas(c, g, usa); lod(c);
}
// saqueadores: rifle listo al patrullar, apuntan y disparan de verdad, y caen
export function saqueador(r, dt, aim, pp) {
  const c = r.cu, p = r.obj.position; for (const x of r.gun.children) x.visible = false; const t = toca(c, p, dt); if (!t) return; empuna(c, c.k, c.g); const dx = pp.x - p.x, dz = pp.z - p.z, d = Math.hypot(dx, dz); let atras = false; if (r.lx != null) atras = (p.x - r.lx) * Math.sin(r.ry) + (p.z - r.lz) * Math.cos(r.ry) < -.004; r.lx = p.x; r.lz = p.z;
  postura(c, { k: c.k, v: r.sp, atras, ap: aim ? 1 : 0, yaw: aim ? cl(giro(r.ry, Math.atan2(dx, dz)), -.7, .7) : 0, pitch: Math.atan2(pp.y - p.y - .2, d), corre: cl((r.sp - 2.4) / 1.4) }, t); c.pose(); piezas(c, c.g, c.k); lod(c);
  if (c.g) { r.obj.updateWorldMatrix(true, true); c.g.userData.tip.getWorldPosition(r.gun.position); }
}
export const dispara = r => { if (r.cu?.k) tiro(r.cu, r.cu.k); }, duele = r => { const c = r.cu; if (c && !c.acc) c.accion(c.set + '.hit', { solo: 'arriba', vel: 1.4, ent: .05, sal: .2 }); };
export function cae(r, dt, scene) {
  const c = r.cu, K = c.cae || (c.cae = Math.random() < .55 ? c.set + '.die' : 'z.die'); if (!c.muerto) { c.muerto = true; c.extra = c.metas = null; c.recarga = null; c.mira(null, 0); c.brazos.clear(); c.sumaB = 0; c.accion(K, { queda: true, ent: .14, vel: 1.2 }); const g = c.g; c.arma = null; if (g) { scene.attach(g); r.suelta = { g, vy: .6, y: r.obj.position.y + .035, a: Math.random() * 6 }; } }
  const s = r.suelta; if (s && !s.ya) { s.vy -= 9.8 * dt; s.g.position.y += s.vy * dt; s.g.rotation.set(0, s.a, Math.PI / 2 * cl(1 - (s.g.position.y - s.y))); if (s.g.position.y <= s.y) { s.g.position.y = s.y; s.g.rotation.set(0, s.a, Math.PI / 2); s.ya = true; } }
  r.obj.rotation.set(0, r.obj.rotation.y + giro(r.obj.rotation.y, r.fall + Math.PI) * Math.min(1, dt * 9), 0); c.setLod(r.obj.position.distanceTo(GE.cam) < 10 ? 0 : 1); if (c.quieto && c.lodP === c.lod) return; c.avanza(dt, 0); c.pose(); c.lodP = c.lod; if (c.acc && c.acc.t > c.acc.c.d + .1) c.quieto = true;
}
export function quita(r) { r.suelta?.g.removeFromParent(); r.cu?.dispose(); }
