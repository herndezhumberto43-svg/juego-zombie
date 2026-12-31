// Saqueadores: grupos pequeños de personas armadas que patrullan, te ven y te disparan.
// Se cubren a media distancia, disparan en ráfagas y huyen cuando están muy heridos.
import * as THREE from 'three';
import { makeHuman, noise } from './zombies.js';
import { disposeHuman } from './human.js';
import * as VE from './vecinos.js';
import { applyPose } from './colony.js';
import { collide, rayBoxes, pointBlocked, R, clamp } from './util.js';
import { SAFE } from './world.js';
import * as T from './terrain.js';
import { floorOff } from './floor.js';
import * as A from './audio.js';

let scene, api; const rnd = Math.random;
export const raiders = [];
let nextAt = null, warned = false;
const DAY = 1440;
const LOOKS = [
  { kind: 'rpm', look: { skin: 0xb07a58, hair: 0x101010, hairStyle: 'buzz', beard: 0x181210, top: 0x1c1e20, topStyle: 'jacket', shirt: 0x2a2c30, pants: 0x2a2c30, shoes: 0x141414, extras: ['gloves', 'cargo', 'vest'], vestColor: 0x24262a } },
  { kind: 'rpm', look: { skin: 0xb88a6a, hair: 0x2a1c12, hairStyle: 'short', beard: 0x2a1c12, top: 0x3a2e22, topStyle: 'hoodie', pants: 0x1e2226, shoes: 0x2a2a2a, extras: ['cap', 'backpack'], capColor: 0x2a2a2a, packColor: 0x2e2a24 } },
  { kind: 'mich', look: { sex: 'f', skin: 0xc8946c, hair: 0x1a1210, hairStyle: 'pony', top: 0x24262a, topStyle: 'jacket', shirt: 0x5a1814, pants: 0x22242a, shoes: 0x1a1a1a, extras: ['gloves'], scale: .96 } },
];
const gunG = (() => { const g = new THREE.Group(); const m = new THREE.MeshStandardMaterial({ color: 0x18191a, roughness: .5, metalness: .6 });
  for (const [w, h, d, x, y, z] of [[.06, .09, .62, 0, 0, .18], [.05, .14, .06, 0, -.09, .02], [.05, .08, .22, 0, -.01, -.18], [.035, .035, .25, 0, .02, .58]]) { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = true; g.add(b); }
  return g; })();

export function initRaiders(sc, a) { scene = sc; api = a; }
export function resetRaiders() { for (const r of [...raiders]) remove(r); nextAt = null; warned = false; }

function remove(r) { scene.remove(r.obj); scene.remove(r.gun); if (r.cu) VE.quita(r); disposeHuman(r.human); const i = raiders.indexOf(r); if (i >= 0) raiders.splice(i, 1); }
const wp = o => o.getWorldPosition(new THREE.Vector3());

function spawnGroup(pp) {
  for (let k = 0; k < 40; k++) {
    const a = rnd() * 6.28, d = R(75, 115); const cx = pp.x + Math.sin(a) * d, cz = pp.z + Math.cos(a) * d;
    if (Math.abs(cx - SAFE.x) < SAFE.r + 60 && Math.abs(cz - SAFE.z) < SAFE.r + 60) continue;
    if (T.inWater(cx, cz) || pointBlocked(cx, T.walkHeight(cx, cz) + 1, cz)) continue;
    const n = rnd() < .45 ? 3 : 2;
    for (let i = 0; i < n; i++) {
      const x = cx + R(-4, 4), z = cz + R(-4, 4); if (pointBlocked(x, T.walkHeight(x, z) + 1, z)) continue;
      const h = makeHuman(LOOKS[Math.floor(rnd() * LOOKS.length)]); const gun = gunG.clone(); scene.add(gun);
      h.obj.position.set(x, T.walkHeight(x, z) + floorOff(x, z, T.walkHeight(x, z)), z);
      raiders.push({ ...h, gun, hp: 100, alive: true, dead: 0, state: 'patrol', ry: rnd() * 6, cx, cz, wp: null, t: rnd() * 5, cd: R(.6, 1.4), burst: 0, burstT: 0, sp: 0, seen: 0, strafe: rnd() < .5 ? 1 : -1, stuck: 0, last: new THREE.Vector3(x, 0, z), lost: 0 });
    }
    return true;
  }
  return false;
}

// ¿puede verte? distancia según luz y postura, y nada sólido en medio
function canSee(r, pp, ctx) {
  const p = r.obj.position; const d = Math.hypot(pp.x - p.x, pp.z - p.z);
  let see = ctx.night ? 26 : 48; if (ctx.player.prone) see *= .4; else if (ctx.player.crouch) see *= .65; if (ctx.rain) see *= .75;
  if (r.state === 'fight') see *= 1.6;
  if (d > see) return false;
  const o = new THREE.Vector3(p.x, p.y + 1.6, p.z), t = new THREE.Vector3(pp.x, pp.y + (ctx.player.prone ? .35 : ctx.player.crouch ? 1 : 1.5), pp.z);
  const dir = t.clone().sub(o); const L = dir.length(); dir.divideScalar(L);
  return rayBoxes(o, dir, L) >= L - .3;
}

function moveTo(r, tx, tz, speed, dt) {
  const p = r.obj.position; const dx = tx - p.x, dz = tz - p.z, d = Math.hypot(dx, dz); if (d < .4) { r.sp = 0; return true; }
  let want = Math.atan2(dx, dz); if (r.avoid > 0) { r.avoid -= dt; want += r.avoidDir; }
  const dr = ((want - r.ry + Math.PI) % 6.2832 + 6.2832) % 6.2832 - Math.PI; r.ry += dr * Math.min(1, dt * 6);
  const v = Math.min(speed, d * 2); p.x += Math.sin(r.ry) * v * dt; p.z += Math.cos(r.ry) * v * dt; const py = p.y; collide(p, .35); p.y = py; r.sp = v;
  r.stuck += dt; if (r.stuck > 1) { if (Math.hypot(p.x - r.last.x, p.z - r.last.z) < .3 * speed) { r.avoid = 1.4; r.avoidDir = (r.avoidDir > 0 ? -1 : 1) * 1.4; r.strafe *= -1; } r.stuck = 0; r.last.copy(p); }
  return false;
}
// movimiento lateral sin girar el cuerpo (sigue apuntando)
function slide(r, ax, az, v, dt) { const p = r.obj.position; p.x += ax * v * dt; p.z += az * v * dt; const py = p.y; collide(p, .35); p.y = py; r.sp = Math.abs(v); }

function fire(r, pp, ctx) {
  const p = r.obj.position; const d = Math.hypot(pp.x - p.x, pp.z - p.z);
  A.npcShot(p); noise(p, 60); VE.dispara(r);
  let hit = clamp(.52 - d / 110, .1, .46);
  if (ctx.player.prone) hit *= .45; else if (ctx.player.crouch) hit *= .7;
  if (ctx.player.running) hit *= .65; if (ctx.night) hit *= .6; if (ctx.rain) hit *= .85;
  if (rnd() < hit) ctx.hit(Math.round(R(7, 13)), 'raider');
  else if (d < 45) A.whiz();
}

function die(r, dir) {
  r.alive = false; r.dead = 0; r.fall = Math.atan2(dir.x, dir.z); r.gun.visible = false;
  setTimeout(() => A.bodyFall?.(r.obj.position), 400);
  const p = r.obj.position; api.item('ammo', p.x + R(-.6, .6), T.walkHeight(p.x, p.z) + .2, p.z + R(-.6, .6));
  if (rnd() < .5) api.item(rnd() < .5 ? 'can' : 'med', p.x + R(-.8, .8), T.walkHeight(p.x, p.z) + .2, p.z + R(-.8, .8));
  if (!raiders.some(o => o.alive)) api.toast('Ya no quedan saqueadores. Revisa lo que dejaron.', 3);
}

// disparo del jugador: cabeza mata, cuerpo ~3 tiros
const _c = new THREE.Vector3(), _v = new THREE.Vector3();
function raySphere(o, d, c, rr) { _v.subVectors(o, c); const b = _v.dot(d), cc = _v.lengthSq() - rr * rr, h = b * b - cc; if (h < 0) return Infinity; const t = -b - Math.sqrt(h); return t > 0 ? t : Infinity; }
export function rayRaiders(o, d, maxD, assist = 1) {
  let best = { t: maxD, r: null, head: false, p: null };
  for (const r of raiders) {
    if (!r.alive || r.obj.position.distanceToSquared(o) > (maxD + 3) ** 2) continue;
    for (const [b, rad, head, dy] of [[r.bones.head, .17 * assist, true, .05], [r.bones.sp2 || r.bones.sp, .3 * assist, false, 0], [r.bones.hips, .28 * assist, false, -.1]]) {
      if (!b) continue; b.getWorldPosition(_c); _c.y += dy; const t = raySphere(o, d, _c, rad); if (t < best.t) best = { t, r, head, p: o.clone().addScaledVector(d, t) };
    }
  }
  return best;
}
export function hurtRaider(r, amount, head, dir) {
  if (!r.alive) return false;
  VE.duele(r); r.hp -= head ? 999 : amount * .85; A.zombieHit?.(r.obj.position, head);
  for (const o of raiders) if (o.alive && o.state !== 'flee') o.state = 'fight';
  if (r.hp <= 0) { die(r, dir); return true; }
  if (r.hp < 35 && rnd() < .6) r.state = 'flee';
  return false;
}

export function updateRaiders(dt, ctx) {
  const m = ctx.minutes, pp = ctx.player.pos, hr = (m / 60) % 24;
  // aparecen desde el día 3, de día, lejos de la zona segura, un grupo a la vez
  if (nextAt === null) nextAt = Math.max(2 * DAY + 9 * 60, m + R(.5, 1) * DAY);
  const inSafe = Math.abs(pp.x - SAFE.x) < SAFE.r + 40 && Math.abs(pp.z - SAFE.z) < SAFE.r + 40;
  if (m >= nextAt && !raiders.length && hr > 7 && hr < 19 && !inSafe && ctx.player.alive) { if (spawnGroup(pp)) { warned = false; nextAt = m + R(.8, 1.7) * DAY; } else nextAt = m + 30; }
  for (const r of [...raiders]) {
    const p = r.obj.position; r.t += dt; const dP = Math.hypot(pp.x - p.x, pp.z - p.z);
    if (!r.alive) {
      r.dead += dt; const k = Math.min(1, r.dead / .55); if (r.cu) VE.cae(r, dt, scene); else { r.obj.rotation.set(0, r.fall + Math.PI, 0); r.model.rotation.x = -k * Math.PI / 2; r.model.position.y = .15 * k; }
      if (r.dead < 1 && !r.cu) { r.acts.Idle.setEffectiveWeight(1); r.acts.Walk.setEffectiveWeight(0); r.acts.Run.setEffectiveWeight(0); r.mixer.update(dt * .2); }
      if (r.dead > 120 || dP > 220) remove(r); continue;
    }
    if (dP > 240) { remove(r); continue; }
    const sees = ctx.player.alive && canSee(r, pp, ctx);
    if (sees) { r.lost = 0; if (r.state === 'patrol' || r.state === 'alert') { r.seen += dt; if (r.seen > (r.state === 'alert' ? .3 : .9)) { for (const o of raiders) if (o.alive && o.state !== 'flee' && Math.hypot(o.obj.position.x - p.x, o.obj.position.z - p.z) < 40) o.state = 'fight';
      if (!warned) { warned = true; api.toast('¡Saqueadores! Te vieron: cúbrete, agáchate o acuéstate para que fallen.', 4); api.shout?.('¡Ahí está! ¡Tiene cosas, quítenselas!', p); } } } }
    else { r.seen = Math.max(0, r.seen - dt * .5); if (r.state === 'fight') { r.lost += dt; if (r.lost > 14) r.state = 'alert'; } }
    // escuchan tus disparos
    if (r.state === 'patrol' && ctx.shotAt && Math.hypot(ctx.shotAt.x - p.x, ctx.shotAt.z - p.z) < 90) { r.state = 'alert'; r.wp = { x: ctx.shotAt.x + R(-8, 8), z: ctx.shotAt.z + R(-8, 8) }; }
    let aim = false;
    if (r.state === 'patrol') {
      if (!r.wp || moveTo(r, r.wp.x, r.wp.z, 1.3, dt)) { r.wait = (r.wait || 0) + dt; r.sp = 0; if (!r.wp || r.wait > R(2, 6)) { r.wait = 0; r.wp = { x: r.cx + R(-22, 22), z: r.cz + R(-22, 22) }; } }
    } else if (r.state === 'alert') {
      if (r.wp && !moveTo(r, r.wp.x, r.wp.z, 2.6, dt)) { } else { r.sp = 0; r.ry += dt * .8; r.lost += dt; if (r.lost > 25) { r.state = 'patrol'; r.lost = 0; } }
    } else if (r.state === 'fight') {
      aim = true; const want = Math.atan2(pp.x - p.x, pp.z - p.z); const dr = ((want - r.ry + Math.PI) % 6.2832 + 6.2832) % 6.2832 - Math.PI; r.ry += dr * Math.min(1, dt * 7);
      const fx = Math.sin(r.ry), fz = Math.cos(r.ry);
      if (dP > 25 || !sees) { aim = dP < 35 && sees; moveTo(r, pp.x, pp.z, sees ? 2.6 : 4, dt); }
      else if (dP < 12) slide(r, -fx, -fz, 2.2, dt);
      else { if (rnd() < dt * .25) r.strafe *= -1; slide(r, fz * r.strafe, -fx * r.strafe, 1.1, dt); }
      // ráfagas de 2 a 4 disparos
      if (sees && dP < 55) {
        if (r.burst > 0) { r.burstT -= dt; if (r.burstT <= 0) { r.burst--; r.burstT = .16; fire(r, pp, ctx); } }
        else { r.cd -= dt; if (r.cd <= 0) { r.burst = 2 + Math.floor(rnd() * 3); r.burstT = 0; r.cd = R(1.6, 3.2); } }
      }
    } else if (r.state === 'flee') {
      const a = Math.atan2(p.x - pp.x, p.z - pp.z); moveTo(r, p.x + Math.sin(a) * 10, p.z + Math.cos(a) * 10, 4.2, dt);
      if (dP > 150) { remove(r); continue; }
    }
    // animación
    const v = r.sp, wRun = clamp((v - 2.4) / 1.4, 0, 1), wWalk = clamp(v / 1.1, 0, 1) * (1 - wRun);
    r.acts.Idle.setEffectiveWeight(1 - wWalk - wRun); r.acts.Walk.setEffectiveWeight(wWalk); r.acts.Run.setEffectiveWeight(wRun);
    r.acts.Walk.timeScale = Math.max(.6, v / 1.45); r.acts.Run.timeScale = Math.max(.7, v / 5);
    r.obj.rotation.y = r.ry; p.y = T.walkHeight(p.x, p.z); p.y += floorOff(p.x, p.z, p.y);
    const cdR = ctx.camDist(p), near = cdR < 110; r.animAcc = (r.animAcc || 0) + dt;
    if (near || r.animAcc >= (cdR < 200 ? .1 : .25)) { r.mixer.update(r.animAcc); r.animAcc = 0; }
    r.obj.updateMatrixWorld(true);
    if (near && aim) { applyPose(r.bones, 'aim', r.t, r.ry, r.obj); r.obj.updateMatrixWorld(true); }
    // el arma en las manos, apuntando hacia adelante (o hacia ti)
    if (r.cu) VE.saqueador(r, dt, aim, pp); else if (r.bones.rh) { const h = wp(r.bones.rh); r.gun.position.copy(h); const f = aim ? new THREE.Vector3(pp.x - h.x, pp.y + 1.2 - h.y, pp.z - h.z).normalize() : new THREE.Vector3(Math.sin(r.ry) * .8, -.55, Math.cos(r.ry) * .8).normalize(); r.gun.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), f); r.gun.visible = true; }
  }
}
export function _debug() { return { raiders, spawnGroup, setNext: v => nextAt = v }; }
