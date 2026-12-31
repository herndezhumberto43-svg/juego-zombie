// El final: con la radio armada contactas a alguien que tiene un helicóptero. Te cita en la pista
// del aeropuerto un día a mediodía. Llegas, prendes la bengala y aguantas hasta que aterriza.
import * as THREE from 'three';
import { AIR } from './terrain.js';

const DAY = 1440, HOLD = 97, APPROACH = 50; // la música de la horda dura lo mismo que la espera: el helicóptero se oye a la mitad y aterriza con el golpe final
// fase: 'off' sin contacto, 'wait' cita acordada, 'hold' aguantando en la pista, 'landed', 'done' rescatado
const st = { phase: 'off', at: 0, tries: 0, holdT: 0 };
export const state = st;
import * as CA from './campo.js';
let scene, api, heli = null, rotor = null, tail = null, flare = null, puffs = [], spawnT = 0, noiseT = 0;
export const LZ = { x: AIR.x - 120, z: AIR.z };

export function initRescue(sc, a) { scene = sc; api = a; }

// ---- la radio (en la mesa de trabajo)
export function radioUsable() {
  if (st.phase === 'done') return { label: 'Radio de onda corta', info: 'Ya no hay nadie más en la frecuencia. Lo lograste.' };
  return { label: st.phase === 'off' ? 'Usar la radio de onda corta' : 'Hablar por la radio', now: () => api.talk(radioMenu) };
}
function when() { const d = Math.floor(st.at / DAY) + 1, mm = Math.round(st.at % DAY), h = Math.floor(mm / 60); return `el día ${d} ${h === 12 && mm % 60 === 0 ? 'al mediodía' : `a las ${h}:${String(mm % 60).padStart(2, '0')}`}`; }
function radioMenu() {
  const opts = [];
  let line = 'La radio prende. Se oye estática.';
  if (st.phase === 'off') {
    opts.push({ label: 'Buscar una frecuencia con alguien', act: () => {
      st.tries++; const h = (api.minutes() / 60) % 24, night = h >= 19 || h < 6;
      if (!night) return st.tries < 2 ? 'Solo estática… y una voz que se corta. De día la señal casi no llega.' : 'Estática. De noche la señal viaja más lejos: inténtalo cuando oscurezca.';
      if (st.tries < 2) return 'Entre la estática, alguien dice algo de "…norte… helicóptero…". Se pierde. Vuelve a intentar.';
      const m = api.minutes(); st.at = (Math.floor(m / DAY) + 2) * DAY + 12 * 60; st.phase = 'wait'; api.save?.();
      return `"Aquí Base Norte. Te escuchamos. Tenemos un helicóptero con combustible para un viaje. Te recogemos en la pista del aeropuerto ${when()}. Prende una bengala y aguanta: el ruido los va a atraer. Cambio."`;
    } });
  } else if (st.phase === 'wait' || st.phase === 'hold') {
    line = `Base Norte: "Seguimos en pie. Pista del aeropuerto, ${when()}. No lleguen tarde."`;
    opts.push({ label: '¿Cuántos pueden venir?', act: () => 'Base Norte: "Hay lugar para ti y para quienes vivan en tu refugio. Los recogemos en la plaza después de ti."' });
    opts.push({ label: '¿Qué hay allá?', act: () => 'Base Norte: "Muros, agua y gente. No es mucho, pero aquí no entran. Cambio."' });
  }
  return { name: 'Radio de onda corta', role: st.phase === 'off' ? 'Sin contacto' : `Base Norte · cita ${when()}`, line, opts, bye: 'Apagar' };
}

// ---- helicóptero hecho con código
function buildHeli() {
  const real = CA.vuelo(); if (real) { rotor = real.rotor; tail = real.tail; return real.g; }
  const g = new THREE.Group(), body = new THREE.MeshStandardMaterial({ color: 0x3f4a3a, roughness: .55, metalness: .3 }), dk = new THREE.MeshStandardMaterial({ color: 0x1c1f1d, roughness: .5, metalness: .4 }), gl = new THREE.MeshStandardMaterial({ color: 0x1a2530, roughness: .1, metalness: .5 });
  const add = (geo, m, x, y, z, rx = 0, ry = 0, rz = 0) => { const me = new THREE.Mesh(geo, m); me.position.set(x, y, z); me.rotation.set(rx, ry, rz); me.castShadow = true; g.add(me); return me; };
  add(new THREE.CapsuleGeometry(1.25, 3.2, 6, 14).rotateZ(Math.PI / 2), body, 0, 1.9, 0); // cabina
  add(new THREE.SphereGeometry(1.15, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2).rotateZ(-Math.PI / 2), gl, 2.15, 2.05, 0).scale.set(1, .9, .95); // cristal
  add(new THREE.CylinderGeometry(.22, .42, 5.6, 8).rotateZ(Math.PI / 2), body, -4.6, 2.35, 0); // cola
  add(new THREE.BoxGeometry(1, 1.4, .12), body, -7.2, 2.9, 0); add(new THREE.BoxGeometry(1.6, .1, .6), body, -6.8, 2.4, 0);
  add(new THREE.BoxGeometry(1.2, .5, 1.2), dk, -.2, 3.3, 0); add(new THREE.CylinderGeometry(.12, .12, .6, 8), dk, 0, 3.7, 0); // motor y eje
  for (const s of [-1, 1]) { add(new THREE.BoxGeometry(4.2, .1, .12), dk, 0, .15, s * 1.15); for (const x of [-1.1, 1.1]) add(new THREE.BoxGeometry(.08, .9, .08), dk, x, .6, s * 1.05, s * .2); }
  add(new THREE.BoxGeometry(1.6, 1.2, .05), dk, .2, 1.8, 1.27); // puerta abierta (hueco oscuro)
  rotor = new THREE.Group(); rotor.position.set(0, 4, 0); for (let i = 0; i < 4; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(5.6, .05, .3), dk); b.position.x = 2.8; const arm = new THREE.Group(); arm.rotation.y = i * Math.PI / 2; arm.add(b); rotor.add(arm); } g.add(rotor);
  tail = new THREE.Group(); tail.position.set(-7.25, 2.9, .12); for (let i = 0; i < 2; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(.12, 1.5, .05), dk); b.rotation.z = i * Math.PI / 2; tail.add(b); } g.add(tail);
  const light = new THREE.PointLight(0xff3020, 0, 14, 2); light.position.set(-7.2, 3.7, 0); g.add(light); g.userData.beacon = light;
  return g;
}
function buildFlare() {
  const g = new THREE.Group(), y = api.heightAt(LZ.x, LZ.z);
  const stick = new THREE.Mesh(new THREE.CylinderGeometry(.04, .04, .35, 6), new THREE.MeshStandardMaterial({ color: 0xaa2020, emissive: 0xff3010, emissiveIntensity: 4 })); stick.position.set(0, .18, 0); g.add(stick);
  const l = new THREE.PointLight(0xff4020, 600, 30, 1.8); l.position.set(0, .8, 0); g.add(l);
  const pm = new THREE.MeshBasicMaterial({ color: 0xb04a3a, transparent: true, opacity: .35, depthWrite: false });
  for (let i = 0; i < 14; i++) { const p = new THREE.Mesh(new THREE.SphereGeometry(.5, 8, 6), pm.clone()); p.userData.t = i / 14 * 6; g.add(p); puffs.push(p); }
  g.position.set(LZ.x, y, LZ.z); return g;
}

// ---- cada cuadro
export function update(dt, ctx) {
  const m = ctx.minutes, pp = ctx.player.pos, dLZ = Math.hypot(pp.x - LZ.x, pp.z - LZ.z);
  if (st.phase === 'wait') {
    if (m > st.at + 6 * 60) { st.phase = 'off'; st.tries = 1; api.toast('El helicóptero llegó a la pista y no te encontró. Se fue. Vuelve a llamar por radio de noche.', 6); return; }
    if (m >= st.at - 180 && dLZ < 600 && !st.pre) { st.pre = true; api.preload?.('horda'); api.preload?.('final'); }
    if (m >= st.at - 40 && dLZ < 70) { st.phase = 'hold'; st.holdT = HOLD; api.music?.('horda'); spawnT = 3; flare = buildFlare(); scene.add(flare); api.toast('¡Se oye un helicóptero a lo lejos! Prendiste la bengala. Aguanta: los zombies vienen hacia la luz y el ruido.', 6); api.sound?.('flare'); }
  }
  if (st.phase === 'hold' || st.phase === 'landed') {
    // humo de la bengala
    for (const p of puffs) { p.userData.t += dt; const t = p.userData.t % 6; p.position.set(Math.sin(t * 1.7 + p.id) * .3 * t, .5 + t * 1.6, Math.cos(t * 1.3) * .3 * t); p.scale.setScalar(.4 + t * .55); p.material.opacity = .4 * (1 - t / 6); }
  }
  if (st.phase === 'hold') {
    st.holdT -= dt;
    // oleadas: aparecen corriendo desde lejos
    if ((spawnT -= dt) <= 0 && st.holdT > 12) { spawnT = 5.5; for (let i = 0; i < 2 + (st.holdT < 60 ? 1 : 0); i++) { const a = Math.random() * 6.28, r = 45 + Math.random() * 20; ctx.spawn(LZ.x + Math.cos(a) * r, LZ.z + Math.sin(a) * r); } }
    if ((noiseT -= dt) <= 0) { noiseT = 2; ctx.noise(new THREE.Vector3(LZ.x, 0, LZ.z), 140); }
    // el helicóptero se acerca los últimos 35 segundos
    if (st.holdT < APPROACH && !heli) { heli = buildHeli(); scene.add(heli); }
    if (heli) {
      const k = Math.min(1, 1 - st.holdT / APPROACH), e = 1 - Math.pow(1 - k, 3), y0 = api.heightAt(LZ.x + 8, LZ.z + 6);
      const from = new THREE.Vector3(LZ.x + 700, y0 + 140, LZ.z - 300), to = new THREE.Vector3(LZ.x + 8, y0, LZ.z + 6);
      heli.position.lerpVectors(from, to, e); heli.position.y = from.y + (to.y - from.y) * Math.min(1, e * e * 1.1);
      heli.rotation.y = Math.atan2(-(to.z - from.z), to.x - from.x) * (1 - k * .3); heli.rotation.z = (1 - k) * -.12;
      ctx.heliSound?.(Math.min(1, .25 + k), Math.hypot(heli.position.x - pp.x, heli.position.z - pp.z));
    }
    if (st.holdT <= 0) { st.phase = 'landed'; api.toast('¡Aterrizó! Corre al helicóptero y súbete (USAR).', 6); }
  }
  if (heli) { rotor.rotation.y += dt * 28; tail.rotation.z += dt * 40; heli.userData.beacon.intensity = Math.sin(performance.now() / 180) > .6 ? 30 : 0; if (st.phase === 'landed') ctx.heliSound?.(.7, Math.hypot(heli.position.x - pp.x, heli.position.z - pp.z)); }
}
export function usable(p) {
  if (st.phase === 'landed' && heli && Math.hypot(p.x - heli.position.x, p.z - heli.position.z) < 6.5) return { label: 'Subir al helicóptero', now: () => { st.phase = 'done'; api.ending(); } };
  return null;
}
// lo que se ve en el recuadro de objetivo
export function objective(minutes) {
  if (st.phase === 'wait') { const left = st.at - minutes, h = Math.floor(left / 60), mm = Math.max(0, Math.floor(left % 60)); return { title: 'EL RESCATE', lines: [`➜ Ve a la pista del aeropuerto (marca amarilla)`, left > 0 ? `Llegan en ${h > 0 ? h + ' h ' : ''}${mm} min (${when()})` : '¡Ya están llegando! Corre a la pista', 'Prepárate: munición, botiquines y un carro'] }; }
  if (st.phase === 'hold') return { title: 'AGUANTA', lines: [`El helicóptero llega en ${Math.max(0, Math.ceil(st.holdT))} s`, 'Quédate cerca de la bengala'] };
  if (st.phase === 'landed') return { title: '¡SÚBETE!', lines: ['➜ Corre al helicóptero y presiona USAR'] };
  return null;
}
export function markers() { return st.phase === 'wait' || st.phase === 'hold' || st.phase === 'landed' ? [{ x: LZ.x, z: LZ.z, kind: 'help' }] : []; }
// después del final: el helicóptero se va y puedes seguir explorando
// menú de pruebas: saltar a la espera en la pista o directo al helicóptero aterrizado
export function devHold() { cleanup(); st.at = api.minutes() + 10; st.phase = 'wait'; st.pre = false; }
export function devArrive(sec = 11) { // menú de pruebas: el helicóptero aparece ya en camino y aterriza en unos segundos
  if (st.phase !== 'hold') { cleanup(); st.phase = 'hold'; spawnT = 3; flare = buildFlare(); scene.add(flare); api.sound?.('flare'); api.music?.('horda', HOLD - sec); }
  st.holdT = Math.min(st.holdT || sec, sec); if (!heli) { heli = buildHeli(); scene.add(heli); }
}
export function devLanded() { cleanup(); st.phase = 'landed'; heli = buildHeli(); scene.add(heli); const y0 = api.heightAt(LZ.x + 8, LZ.z + 6); heli.position.set(LZ.x + 8, y0, LZ.z + 6); flare = buildFlare(); scene.add(flare); }
export function heliParts() { return heli ? { heli, rotor, tail } : null; }
export function cleanup() { if (heli) { scene.remove(heli); heli = null; } if (flare) { scene.remove(flare); flare = null; puffs = []; } }
export function serialize() { return { p: st.phase === 'hold' || st.phase === 'landed' ? 'wait' : st.phase, a: st.at, t: st.tries }; }
export function load(d) { cleanup(); st.pre = false; st.phase = d?.p || 'off'; st.at = d?.a || 0; st.tries = d?.t || 0; st.holdT = 0; }
