// La escena final, como de película: te subes al helicóptero, despega sobre la horda, cruza el
// centro de la ciudad, pasa sobre la embotelladora donde empezó todo, un zombie se cuelga del patín,
// llega al mar y la cámara se queda quieta viéndolo alejarse. El piloto cuenta cómo empezó el virus
// y cómo encontraron la cura (voz y subtítulos). La música y la voz vienen en un solo audio.
import * as THREE from 'three';
import * as GE from './gente.js';

let o = null; // scene, camera, heightAt, spawnZombie, zombies, validSpawn, A, $
let S = null;
export const active = () => !!S;
export const time = () => S ? S.t : 0;
export function initCine(opts) { o = opts; }

// lo que dice el piloto: [inicio en segundos, duración, texto]
const LINES = [
  [1.0, 6.1, '¡Suban, rápido! ¡Cierren la puerta! Agárrense de lo que puedan. ¡Despegamos!'],
  [13.0, 10.6, 'Aquí Ramírez, de Base Norte. Respiren. Ya pasó lo peor.|Durante semanas creímos que en esta ciudad no quedaba nadie. Ustedes aguantaron más que el ejército.'],
  [26.0, 12.8, 'Miren la embotelladora junto al río. Ahí empezó todo.|Un aditivo experimental en una bebida de energía, Chispa Verde. Prometía quitar el sueño.|Dañaba el cerebro… y no dejaba morir al cuerpo.'],
  [41.0, 5.5, '¡Impacto en el patín! ¡Tenemos uno colgado! ¡Sosténganse, voy a girar!'],
  [48.0, 4.1, 'Se soltó. Seguimos estables. No miren hacia abajo.'],
  [54.5, 16.7, 'Base Norte no está en el norte. Está en una plataforma, mar adentro.|La doctora Salgado, la química de la embotelladora, escapó con las muestras del lote cero.|Descubrió que el agua de mar frena el virus, y con eso hizo una vacuna. Ya la probamos. Funciona.'],
  [74.0, 6.9, 'Ya no solo estamos sobreviviendo. Ahora vamos a recuperar lo que es nuestro.|Siguiente parada: la plataforma.'],
];
const SUBS = []; // cada frase con su propio tiempo, repartido según su largo
for (const [t0, d, txt] of LINES) { const parts = txt.split('|'), tot = parts.reduce((a, p) => a + p.length, 0); let t = t0; for (const p of parts) { const pd = d * p.length / tot; SUBS.push([t, t + pd + .25, p]); t += pd; } }
const END = 116, FADE = 112;

// recorrido: [segundo, x, z, altura sobre el suelo]
function keys(h0) {
  return [[0, h0.x, h0.z, 0], [8, h0.x, h0.z, 0], [12, h0.x - 30, h0.z + 40, 24], [23, 0, 0, 72], [30, 480, -90, 70], [37, 975, -150, 58], [39.5, 1135, -140, 48],
    [50, 1800, -80, 58], [63, 2790, 0, 46], [76, 3150, 30, 30], [END + 4, 3460, 70, 36]];
}
// Catmull-Rom con tiempos desiguales (Barry y Goldman): la velocidad cambia sin saltos
function crPoint(K, t) {
  let i = 1; while (i < K.length - 2 && t > K[i + 1].t) i++;
  const p0 = K[i - 1], p1 = K[i], p2 = K[i + 1], p3 = K[Math.min(K.length - 1, i + 2)];
  t = Math.max(p1.t, Math.min(p2.t, t));
  const L = (a, b, ta, tb) => { const k = tb === ta ? 0 : (t - ta) / (tb - ta); return a.clone().lerp(b, k); };
  const t0 = p0.t === p1.t ? p1.t - 1 : p0.t, t3 = p3.t === p2.t ? p2.t + 1 : p3.t;
  const A1 = L(p0.v, p1.v, t0, p1.t), A2 = L(p1.v, p2.v, p1.t, p2.t), A3 = L(p2.v, p3.v, p2.t, t3);
  const B1 = L(A1, A2, t0, p2.t), B2 = L(A2, A3, p1.t, t3);
  return L(B1, B2, p1.t, p2.t);
}

export function startCine({ heli, rotor, tail, onEnd }) {
  const ground = (x, z) => Math.max(o.heightAt(x, z), 0);
  const h0 = heli.position.clone(), K = keys(h0).map(([t, x, z, a]) => ({ t, v: new THREE.Vector3(x, (t <= 8 ? h0.y : ground(x, z)) + a, z) }));
  S = { t: 0, heli, rotor, tail, onEnd, K, yaw: heli.rotation.y, bank: 0, cam: new THREE.Vector3(), look: new THREE.Vector3(), shot: -1, freeze: null, spawnT: 0, skid: null, music: false, sub: -1, ended: false, fadeOn: false,
    restore: { fog: o.scene.fog.density, fov: o.camera.fov } };
  heli.rotation.set(0, S.yaw, 0);
  const el = o.$('cine'); el.classList.add('on'); requestAnimationFrame(() => el.classList.add('bars'));
  o.$('cineSub').classList.remove('on'); o.$('cineFade').classList.remove('on');
  const sk = o.$('cineSkip'); sk.classList.remove('on'); setTimeout(() => S && sk.classList.add('on'), 2500);
  sk.onclick = () => { if (S && !S.fadeOn) { S.t = Math.max(S.t, FADE); S.skipped = true; o.A.stopMusic(1.4); } };
  o.A.heli(-1, 0); o.A.stopMusic(.25);
  o.A.playMusic('final', () => S ? S.t : 0).then(ok => { if (S) S.music = !!ok; });
}

const v = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
// cada cuadro: mueve el helicóptero y la cámara. Devuelve el punto del suelo bajo el helicóptero
// (para que el mundo y los zombies se carguen ahí) o null cuando terminó.
export function tickCine(dt) {
  if (!S) return null;
  const mt = o.A.musicTime(); S.t = S.music && mt >= 0 && !S.skipped ? mt : S.t + dt;
  const t = S.t, H = S.heli, cam = o.camera;
  // ---- helicóptero
  const p = crPoint(S.K, t), q = crPoint(S.K, t + .25), vel = q.clone().sub(p).multiplyScalar(4), sp = Math.hypot(vel.x, vel.z);
  if (t < 8) p.y += Math.sin(t * 9) * .02 * Math.min(1, t / 3); // vibra en el suelo
  H.position.copy(p);
  if (sp > 2) { const want = Math.atan2(-vel.z, vel.x); let d = want - S.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); S.yaw += d * (1 - Math.exp(-2.2 * dt)); S.bank = damp(S.bank, THREE.MathUtils.clamp(-d * 1.4, -.5, .5), 3, dt); }
  let roll = S.bank; if (t > 46.3 && t < 49.5) roll += Math.sin((t - 46.3) / 3.2 * Math.PI) * .75; // el giro brusco para soltar al zombie
  H.rotation.set(0, S.yaw, 0); H.rotateX(roll); H.rotateZ(-Math.min(.22, sp * .0035));
  S.rotor.rotation.y += dt * 30; S.tail.rotation.z += dt * 44;
  if (H.userData.beacon) H.userData.beacon.intensity = Math.sin(performance.now() / 180) > .6 ? 30 : 0;
  const fwd = v(Math.cos(S.yaw), 0, -Math.sin(S.yaw)), side = v(Math.sin(S.yaw), 0, Math.cos(S.yaw)), up = v(0, 1, 0); // side: lado de la puerta
  // ---- el zombie colgado del patín
  if (t > 40 && !S.skid && !S.skidDone) {
    const z = o.spawnZombie(p.x, p.z); if (z) { const i = o.zombies.indexOf(z); if (i >= 0) o.zombies.splice(i, 1); z.walk.setEffectiveWeight(0); z.run.setEffectiveWeight(1); z.run.timeScale = 1.6; S.skid = { z, vy: 0, free: false, y: 0 }; }
  }
  if (S.skid) {
    const k = S.skid, zo = k.z.obj; k.z.mixer.update(dt);
    if (!k.free) {
      const at = H.localToWorld(v(.3, -.3, 1.15)); zo.position.set(at.x, at.y - 1.55, at.z); zo.rotation.set(Math.sin(t * 7) * .12, S.yaw + Math.PI / 2, Math.sin(t * 5) * .1);
      GE.cuelgaZ(k.z); if (k.z.bones.la) { k.z.bones.la.rotation.z = -2.6; k.z.bones.ra.rotation.z = 2.6; } // brazos arriba, agarrado
      if (t > 47.6) { k.free = true; k.vx = side.x * 9 + vel.x * .6; k.vz = side.z * 9 + vel.z * .6; k.vy = 2; }
    } else {
      k.vy -= 9.8 * dt; zo.position.x += k.vx * dt; zo.position.z += k.vz * dt; zo.position.y += k.vy * dt; zo.rotation.x += dt * 3; zo.rotation.z += dt * 2;
      if (zo.position.y < o.heightAt(zo.position.x, zo.position.z) - 1 || t > 58) { o.scene.remove(zo); k.z.mixer.stopAllAction(); S.skid = null; S.skidDone = true; }
    }
  }
  // ---- la horda abajo: aparecen adelante, corriendo hacia la sombra del helicóptero
  const fp = v(p.x, o.heightAt(p.x, p.z), p.z);
  if (t > 12 && t < 62 && (S.spawnT -= dt) <= 0) {
    S.spawnT = .18; const alive = o.zombies.filter(z => z.alive).length;
    if (alive < 30) for (let n = 0; n < 6; n++) { const x = p.x + fwd.x * R(30, 120) + side.x * R(-55, 55), z = p.z + fwd.z * R(30, 120) + side.z * R(-55, 55); if (o.validSpawn(x, z)) { const zz = o.spawnZombie(x, z); if (zz) { zz.state = 'chase'; zz.lastSeen = 0; } break; } }
  }
  // ---- cámara: tomas por tiempo
  const shot = t < 8 ? 0 : t < 14 ? 1 : t < 23 ? 2 : t < 30 ? 3 : t < 40 ? 4 : t < 47.5 ? 5 : t < 51 ? 6 : t < 63 ? 7 : t < 76 ? 8 : 9;
  const P = v(), L = v(); let snap = shot !== S.shot;
  if (shot === 0) { const a = v(-9, 0, 15).applyAxisAngle(up, S.yaw); P.set(S.K[0].v.x + a.x, S.K[0].v.y + 1.4, S.K[0].v.z + a.z).addScaledVector(fwd, t * .35); L.copy(p).add(v(0, 2.2, 0)); }
  else if (shot === 1) { if (snap) { const h = S.K[0].v, dc = v(-h.x, 0, -h.z).normalize(), pr = v(-dc.z, 0, dc.x); S.g1 = h.clone().addScaledVector(dc, -30).addScaledVector(pr, 16); S.g1.y = o.heightAt(S.g1.x, S.g1.z) + 1.7; } P.copy(S.g1); L.copy(p).add(v(0, 1.5, 0)); }
  else if (shot === 2) { P.copy(p).addScaledVector(fwd, -26).addScaledVector(up, 8).addScaledVector(side, 7); L.copy(p).addScaledVector(fwd, 25); }
  else if (shot === 3) { P.copy(p).addScaledVector(side, 34).addScaledVector(up, 14).addScaledVector(fwd, -12 + (t - 23) * 2); L.copy(p).addScaledVector(up, -16).addScaledVector(fwd, 10); }
  else if (shot === 4) { P.copy(p).addScaledVector(fwd, -24).addScaledVector(up, 7); L.copy(p).addScaledVector(fwd, 90).addScaledVector(up, -45); }
  else if (shot === 5) { P.copy(p).addScaledVector(side, 8.5).addScaledVector(up, -1.2).addScaledVector(fwd, -3.5); L.copy(p).addScaledVector(side, 1.2).addScaledVector(up, -1.4); }
  else if (shot === 6) { P.copy(p).addScaledVector(side, 2.6).addScaledVector(up, .6); L.copy(S.skid ? S.skid.z.obj.position : p.clone().addScaledVector(up, -30)); }
  else if (shot === 7) { P.copy(p).addScaledVector(side, 30).addScaledVector(fwd, -18).addScaledVector(up, 4); L.copy(p).addScaledVector(fwd, 30); }
  else if (shot === 8) { P.copy(p).addScaledVector(fwd, -30).addScaledVector(up, 11).addScaledVector(side, -4); L.copy(p).addScaledVector(fwd, 45).addScaledVector(up, -6); }
  else { if (snap) S.freeze = p.clone().addScaledVector(fwd, -30).addScaledVector(up, 3).addScaledVector(side, -4); P.copy(S.freeze); L.copy(p).add(v(0, -2, 0)); }
  if (snap || shot === 0 || shot === 1) { S.cam.copy(P); S.look.copy(L); } else { const k = shot === 9 ? 2 : 6; S.cam.x = damp(S.cam.x, P.x, k, dt); S.cam.y = damp(S.cam.y, P.y, k, dt); S.cam.z = damp(S.cam.z, P.z, k, dt); S.look.lerp(L, 1 - Math.exp(-k * dt)); }
  S.shot = shot;
  { const gy = o.heightAt(S.cam.x, S.cam.z) + 1; if (S.cam.y < gy) S.cam.y = gy; }
  cam.position.copy(S.cam); cam.lookAt(S.look);
  // al final la cámara se queda quieta y hace zoom: el helicóptero se va haciendo chico poco a poco
  { const base = S.restore.fov; let f = base; if (shot === 9) { const d = S.cam.distanceTo(p), w = 34 + (t - 76) * 2.4; f = Math.min(base, Math.max(9, 2 * Math.atan(w / 2 / d) * 180 / Math.PI)); }
    if (Math.abs(cam.fov - f) > .01) { cam.fov = shot === 9 ? damp(cam.fov, f, 3, dt) : f; cam.updateProjectionMatrix(); } }
  // niebla más ligera para ver lejos (la ciudad, la embotelladora y el mar)
  o.scene.fog.density = damp(o.scene.fog.density, t > 72 ? .0034 : .0026, .8, dt); // al final la niebla esconde la orilla del mar
  // ---- subtítulos
  const si = SUBS.findIndex(s => t >= s[0] && t < s[1]), sub = o.$('cineSub');
  if (si !== S.sub) { S.sub = si; if (si < 0) sub.classList.remove('on'); else { sub.querySelector('span').textContent = SUBS[si][2]; sub.classList.add('on'); } }
  // ---- final
  if (t >= FADE && !S.fadeOn) { S.fadeOn = true; o.$('cineFade').classList.add('on'); o.$('cineSkip').classList.remove('on'); }
  if (t >= (S.skipped ? FADE + 1.7 : END) && !S.ended) { S.ended = true; const end = S.onEnd; stopCine(); end?.(); return null; }
  return fp;
}
function R(a, b) { return a + Math.random() * (b - a); }
export function stopCine() {
  if (!S) return; if (S.skid) { o.scene.remove(S.skid.z.obj); } o.scene.fog.density = S.restore.fog; o.camera.fov = S.restore.fov; o.camera.updateProjectionMatrix();
  const el = o.$('cine'); el.classList.remove('bars', 'on'); o.$('cineSub').classList.remove('on'); o.$('cineFade').classList.remove('on'); o.$('cineSkip').classList.remove('on');
  o.A.stopMusic(1.2); S = null;
}
// solo pruebas: brincar a un momento de la escena
export function seek(t) { if (S) { S.music = false; o.A.stopMusic(.1); S.t = t; } }
