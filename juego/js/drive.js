// Vehículos que se pueden manejar: camionetas de los ranchos, carros con gasolina en la ciudad,
// en gasolineras, la base y el aeropuerto. Gastan gasolina, hacen ruido (atraen zombies),
// atropellan, chocan y se descomponen (se reparan con herramientas y chatarra).
import * as THREE from 'three';
import * as V from './vehicles.js';
import * as MU from './mundo.js';
import { addBoxDyn, removeBox, nearBoxes, groundAt, clamp, damp } from './util.js';

// a: aceleración, max: velocidad máxima (m/s), rev: reversa, st: giro máximo, use: gasto de gasolina
const SPEC = {
  sedan: { a: 6.5, max: 30, rev: 7, st: .6, use: 1 }, hatch: { a: 6.8, max: 27, rev: 7, st: .62, use: .85 },
  suv: { a: 6, max: 28, rev: 7, st: .55, use: 1.25 }, pickup: { a: 6, max: 27, rev: 7, st: .55, use: 1.3 },
  van: { a: 5, max: 24, rev: 6, st: .52, use: 1.3 }, taxi: { a: 6.5, max: 30, rev: 7, st: .6, use: 1 },
  police: { a: 7.5, max: 34, rev: 8, st: .6, use: 1.15 }, amb: { a: 5, max: 26, rev: 6, st: .5, use: 1.4 },
  truck: { a: 3.6, max: 20, rev: 5, st: .45, use: 2 }, army: { a: 3.8, max: 21, rev: 5, st: .45, use: 2 },
};
export const NAME = { sedan: 'el carro', hatch: 'el carro', suv: 'la camioneta', pickup: 'la camioneta', van: 'la camioneta', taxi: 'el taxi', police: 'la patrulla', amb: 'la ambulancia', truck: 'el camión', army: 'el camión militar' };

let CTX = null;
export const list = []; const byKey = new Map();
export let cur = null; // el vehículo que estás manejando
export function init(ctx) { CTX = ctx; }

// crea (una sola vez) un vehículo manejable; key lo identifica para guardarlo
export function spawn(key, t, x, z, ry, o = {}) {
  if (byKey.has(key)) return byKey.get(key);
  const s = V.vsize(t), col = o.col ?? V.vcolor(t, Math.random);
  const grp = V.vehicleGroup(t, col, { din: true, sem: key }); CTX.scene.add(grp);
  const v = { key, t, col, x, z, ry, y: 0, speed: 0, steer: 0, fuel: o.fuel ?? .3, hp: o.hp ?? 100, L: s.L, W: s.W, H: s.H, grp, box: -1, pitch: 0, roll: 0, noiseT: 0 };
  v.orig = { x, z, ry, fuel: v.fuel, hp: v.hp };
  v.y = heightAt(v, x, z, 99); place(v); park(v);
  list.push(v); byKey.set(key, v); return v;
}
function heightAt(v, x, z, y) { return Math.max(CTX.walkHeight(x, z), groundAt(x, z, y + .5)); }
function place(v) { v.grp.position.set(v.x, v.y, v.z); v.grp.rotation.set(v.roll, v.ry, v.pitch, 'YXZ'); }
function park(v) { if (v.box >= 0) return; const b = V.vehicleBox(v.t, v.x, v.z, v.ry, 0); v.box = addBoxDyn(b.x0, b.x1, b.z0, b.z1, v.y + b.h * .9, v.y - .2); }
function unpark(v) { if (v.box >= 0) removeBox(v.box); v.box = -1; }
const loc = (v, lx, lz) => [v.x + lx * Math.cos(v.ry) + lz * Math.sin(v.ry), v.z - lx * Math.sin(v.ry) + lz * Math.cos(v.ry)];

// el vehículo más cercano al jugador (para subirse)
export function near(p) {
  let best = null, bd = 1e9;
  for (const v of list) { const dx = p.x - v.x, dz = p.z - v.z; const lx = dx * Math.cos(v.ry) - dz * Math.sin(v.ry), lz = dx * Math.sin(v.ry) + dz * Math.cos(v.ry);
    const ex = Math.max(0, Math.abs(lx) - v.L / 2), ez = Math.max(0, Math.abs(lz) - v.W / 2), d = Math.hypot(ex, ez);
    if (d < 1.6 && d < bd && Math.abs(p.y - v.y) < 1.6) { bd = d; best = v; } }
  return best;
}
// en qué parte del vehículo está parado el jugador: 'back' (cajuela/tanque), 'front' (cofre/motor) o 'side' (puertas)
export function zone(v, p) { const dx = p.x - v.x, dz = p.z - v.z, lx = dx * Math.cos(v.ry) - dz * Math.sin(v.ry); return lx < -v.L / 2 + .35 ? 'back' : lx > v.L / 2 - .35 ? 'front' : 'side'; }
export function enter(v) { cur = v; unpark(v); v.speed = 0; CTX.sound?.('start', v); }
// bajarse: por la puerta del conductor, la otra o atrás
export function exit() {
  const v = cur; if (!v) return null;
  const spots = [[.3, -(v.W / 2 + .75)], [.3, v.W / 2 + .75], [-(v.L / 2 + .8), 0], [v.L / 2 + .8, 0]];
  let out = null;
  for (const [lx, lz] of spots) { const [x, z] = loc(v, lx, lz); if (!blockedAt(x, z, v.y, .35)) { out = { x, z }; break; } }
  if (!out) return null; // no hay por dónde bajarse
  cur = null; v.speed = 0; park(v); CTX.sound?.('stop', v); return out;
}
function blockedAt(x, z, y, r = 0) {
  for (const c of nearBoxes(x, z, r + .5)) if (x > c.x0 - r && x < c.x1 + r && z > c.z0 - r && z < c.z1 + r && c.h > y + .5 && (c.b === undefined || c.b < y + 1.6)) return true;
  return CTX.inWater(x, z) && CTX.walkHeight(x, z) < CTX.waterY - .6;
}

const _dir = new THREE.Vector3(), _p = new THREE.Vector3();
// manejar: thr -1..1 (adelante/atrás), steer -1..1 (derecha positiva)
export function drive(dt, thr, steer) {
  const v = cur; if (!v) return;
  const S = SPEC[v.t] || SPEC.sedan, dead = v.hp <= 0, dry = v.fuel <= 0;
  if ((dead || dry) && Math.abs(thr) > .3 && !v._warn) { v._warn = true; CTX.toast?.(dead ? 'El motor no prende: está descompuesto. Repáralo con herramientas y chatarra.' : 'Se acabó la gasolina. Bájate y échale gasolina (la sacas de las bombas de las gasolineras).', 3.5); }
  if (!dead && !dry) v._warn = false; else thr = 0;
  const wet = CTX.inWater(v.x, v.z), max = S.max * (wet ? .25 : 1) * (v.hp < 30 ? .6 : 1);
  if (thr > .05) { if (v.speed < -.3) v.speed += 14 * thr * dt; else v.speed += S.a * thr * dt * Math.max(0, 1 - v.speed / max); }
  else if (thr < -.05) { if (v.speed > .3) v.speed -= 14 * -thr * dt; else v.speed = Math.max(-S.rev, v.speed - S.a * .7 * -thr * dt); }
  else { const f = (1.4 + Math.abs(v.speed) * .06) * dt; v.speed = Math.abs(v.speed) < f ? 0 : v.speed - Math.sign(v.speed) * f; }
  if (wet) v.speed *= 1 - 1.5 * dt;
  const stMax = S.st * (1 - Math.min(.65, Math.abs(v.speed) / 45));
  v.steer = damp(v.steer, steer * stMax, 6, dt);
  // gasolina: un tanque lleno alcanza para unos 2 km
  if (!dead && !dry) v.fuel = Math.max(0, v.fuel - dt * S.use * (.0002 + Math.abs(v.speed) * .00028));
  // modelo de bicicleta: gira según la velocidad y la distancia entre ejes
  const wb = v.L * .6, ox = v.x, oz = v.z, ory = v.ry;
  v.ry -= v.speed / wb * Math.tan(v.steer) * dt;
  v.x += Math.cos(v.ry) * v.speed * dt; v.z -= Math.sin(v.ry) * v.speed * dt;
  // choques: puntos alrededor de la carrocería
  const fw = v.speed >= 0 ? 1 : -1, hl = v.L / 2, hw = v.W / 2 - .05;
  const pts = [[fw * hl, -hw], [fw * hl, hw], [fw * hl, 0], [0, -hw - .02], [0, hw + .02], [fw * hl * .5, -hw], [fw * hl * .5, hw]];
  const blocked = () => { for (const [lx, lz] of pts) { const [x, z] = loc(v, lx, lz); if (blockedAt(x, z, v.y)) return true; } return false; };
  const WL = CTX.worldEdge; const hit = blocked() || Math.abs(v.x) > WL || Math.abs(v.z) > WL;
  if (hit) {
    // vuelve atrás; si girar no choca, conserva el giro (así te puedes despegar de una pared)
    const imp = Math.abs(v.speed); v.x = ox; v.z = oz; if (blocked()) v.ry = ory; v.speed = -v.speed * .25;
    if (imp > 4) { v.hp = Math.max(0, v.hp - (imp - 4) * 2.2); CTX.sound?.('crash', v, imp); CTX.shake?.(Math.min(.12, imp * .006)); if (imp > 14) CTX.hurt?.(Math.round((imp - 14) * 2.5)); if (v.hp <= 0) CTX.toast?.('¡El motor se descompuso por el choque!', 3); }
  }
  // altura, inclinación y ladeo según el suelo
  const cy = heightAt(v, v.x, v.z, v.y), c = Math.cos(v.ry), s = Math.sin(v.ry);
  const hf = heightAt(v, v.x + c * hl * .8, v.z - s * hl * .8, v.y), hb = heightAt(v, v.x - c * hl * .8, v.z + s * hl * .8, v.y);
  const hL = heightAt(v, v.x - s * hw, v.z - c * hw, v.y), hR = heightAt(v, v.x + s * hw, v.z + c * hw, v.y);
  v.y = damp(v.y, Math.max(cy, (hf + hb) / 2), 14, dt);
  v.pitch = damp(v.pitch, Math.atan2(hf - hb, hl * 1.6), 10, dt); v.roll = damp(v.roll, Math.atan2(hL - hR, v.W), 10, dt);
  place(v);
  // atropellar zombies y animales
  const sp = Math.abs(v.speed);
  for (const z of CTX.zombies) {
    if (!z.alive) continue; const zp = z.obj.position, dx = zp.x - v.x, dz = zp.z - v.z; if (dx * dx + dz * dz > 50) continue;
    const lx = dx * c - dz * s, lz = dx * s + dz * c;
    if (Math.abs(lx) < hl + .35 && Math.abs(lz) < hw + .4 && Math.abs(zp.y - v.y) < 2) {
      if (sp > 3.5) { _dir.set(c * fw, 0, -s * fw); CTX.damage(z, sp * 9, false, _dir); v.speed *= .88; v.hp = Math.max(0, v.hp - .7); CTX.sound?.('thud', v); CTX.splat?.(zp); }
      else { const k = lz >= 0 ? 1 : -1, [px, pz] = loc(v, lx, k * (hw + .45)); zp.x = px; zp.z = pz; }
    }
  }
  if (sp > 4) for (const a of CTX.animals) { if (!a.alive) continue; const ap = a.obj.position, dx = ap.x - v.x, dz = ap.z - v.z; if (dx * dx + dz * dz > 40) continue; const lx = dx * c - dz * s, lz = dx * s + dz * c; if (Math.abs(lx) < hl + a.r && Math.abs(lz) < hw + a.r) { CTX.hurtAnimal(a, sp * 6); v.speed *= .9; } }
  // el motor se oye: los zombies cercanos vienen
  if ((v.noiseT -= dt) <= 0) { v.noiseT = .8; if (!dead && !dry) CTX.noise(_p.set(v.x, v.y, v.z), 16 + sp * 2.6); }
  CTX.engine?.(dead || dry ? -1 : clamp(sp / S.max, 0, 1) * .85 + Math.abs(thr) * .15);
}
// claxon: se oye lejos
export function horn() { if (!cur) return; CTX.sound?.('horn', cur); CTX.noise(_p.set(cur.x, cur.y, cur.z), 90); }
// asiento del conductor (para la cámara y la posición del jugador)
export function seat(out) { const v = cur; const [x, z] = loc(v, .2, -.38); return out.set(x, v.y + .1, z); }
// a lo lejos no se dibujan
export function update(px, pz) { for (const v of list) v.grp.visible = v === cur || Math.max(Math.abs(v.x - px), Math.abs(v.z - pz)) < 260; }

export function refuel(v, units) { v.fuel = Math.min(1, v.fuel + units * .25); }
export function repair(v) { v.hp = 100; }
export function paint(v, col) { v.col = col; if (MU.pintaCarro(v.grp, col)) return; const im = v.grp.children[0]; if (im?.setColorAt) { im.setColorAt(0, new THREE.Color(col)); im.instanceColor.needsUpdate = true; } for (const o of v.grp.children.slice(3)) if (o.material === v.grp.children[0].material && o.setColorAt) { o.setColorAt(0, new THREE.Color(col)); o.instanceColor.needsUpdate = true; } }

// guardar: posición, gasolina y daño de cada vehículo
export function serialize() { const o = {}; for (const v of list) o[v.key] = [v.t, v.col, +v.x.toFixed(2), +v.z.toFixed(2), +v.ry.toFixed(3), +v.fuel.toFixed(3), Math.round(v.hp)]; return o; }
export function load(o) {
  cur = null; if (!o) return;
  for (const [k, a] of Object.entries(o)) {
    if (!Array.isArray(a) || !SPEC[a[0]]) continue;
    const v = byKey.get(k);
    if (v) { unpark(v); Object.assign(v, { x: a[2], z: a[3], ry: a[4], fuel: a[5], hp: a[6], speed: 0 }); v.y = heightAt(v, v.x, v.z, 99); place(v); park(v); }
    else spawn(k, a[0], a[2], a[3], a[4], { col: a[1], fuel: a[5], hp: a[6] });
  }
}
// partida nueva: todos vuelven a donde estaban
export function reset() { cur = null; for (const v of list) { unpark(v); Object.assign(v, v.orig, { speed: 0 }); v.y = heightAt(v, v.x, v.z, 99); place(v); park(v); } }
export const hasKey = k => byKey.has(k);
// ¿cabe un vehículo aquí? (para acomodarlos al crear el mundo)
export function free(t, x, z, ry) {
  const s = V.vsize(t), v = { x, z, ry };
  for (let lx = -s.L / 2 - .3; lx <= s.L / 2 + .3; lx += .8) for (const lz of [-s.W / 2 - .3, 0, s.W / 2 + .3]) { const [px, pz] = loc(v, lx, lz); if (blockedAt(px, pz, CTX.walkHeight(px, pz))) return false; }
  for (const o of list) if (Math.hypot(o.x - x, o.z - z) < (o.L + s.L) / 2 + 1) return false;
  return true;
}
// sacar al jugador del carro sin buscar puerta (teletransporte, muerte)
export function forceExit() { if (!cur) return; const v = cur; cur = null; v.speed = 0; park(v); }
