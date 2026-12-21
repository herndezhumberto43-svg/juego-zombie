// Perro compañero (tienda): te sigue, ladra cuando ve infectados y muerde a los que se acercan.
// No es parte de la fauna que se caza: no se le puede disparar y no muere (si lo lastiman, se repone).
import * as THREE from 'three';
import * as F from './fauna.js';
import { collide } from './util.js';

let H = null, dog = null, barkCD = 0, biteCD = 0, foe = null, hurtT = 0;
const R = (a, b) => a + Math.random() * (b - a);
const wrap = a => ((a + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
export const has = () => !!dog;
export const obj = () => dog;
// h: { player, zombies, ground(x,z,y), damage(z,dmg,dir), sound(k,p), inCar(), kill(z) }
export function init(h) { H = h; }
let breedNow = null;
export function spawn(breed = 'criollo') {
  if (dog && breed === breedNow) return dog;
  const old = dog; breedNow = breed;
  const p = old ? old.obj.position : H.player().pos, x = p.x - (old ? 0 : 1.6), z = p.z - (old ? 0 : 1.6);
  if (old) F.removeAnimal(old);
  dog = F.makeAnimal('dog', x, z, { pack: { hungry: false }, breed }); dog.companion = true; dog.state = 'idle'; dog.obj.position.y = H.ground(x, z, p.y);
  return dog;
}
export function remove() { if (dog) F.removeAnimal(dog); dog = null; breedNow = null; }
// junto al jugador (al salir del carro, al cargar la partida o si se quedó muy lejos)
function bring() { const pl = H.player(), p = dog.obj.position, a = pl.heading + Math.PI + .6; p.x = pl.pos.x + Math.sin(a) * 1.8; p.z = pl.pos.z + Math.cos(a) * 1.8; p.y = H.ground(p.x, p.z, pl.pos.y + .5); dog.speed = 0; }
const _d = new THREE.Vector3();
export function update(dt) {
  if (!dog) return;
  const pl = H.player(), p = dog.obj.position;
  if (!pl.alive) { dog.speed = 0; dog.state = 'idle'; F.animate(dog, dt, 0); return; }
  if (H.inCar()) { dog.obj.visible = false; return; }
  if (!dog.obj.visible) { dog.obj.visible = true; bring(); }
  barkCD -= dt; biteCD -= dt; hurtT -= dt;
  let dx = pl.pos.x - p.x, dz = pl.pos.z - p.z, dPl = Math.hypot(dx, dz);
  if (dPl > 45 || Math.abs(pl.pos.y - p.y) > 6 && dPl > 12) { bring(); dx = pl.pos.x - p.x; dz = pl.pos.z - p.z; dPl = Math.hypot(dx, dz); }
  // el infectado más cercano a ti o a él
  if (!foe || !foe.alive || foe.obj.position.distanceTo(p) > 22) {
    foe = null; let bd = 16;
    for (const z of H.zombies) { if (!z.alive) continue; const zp = z.obj.position, d = Math.hypot(zp.x - p.x, zp.z - p.z); if (d < bd && Math.hypot(zp.x - pl.pos.x, zp.z - pl.pos.z) < 20 && Math.abs(zp.y - p.y) < 2.5) { bd = d; foe = z; } }
    if (!foe && barkCD <= 0) for (const z of H.zombies) { if (z.alive && z.obj.position.distanceTo(p) < 28) { H.sound('bark', p); barkCD = R(5, 9); break; } } // aviso: hay infectados cerca
  }
  let target = dog.obj.rotation.y, want = 0;
  if (foe && hurtT <= 0) {
    const zp = foe.obj.position, fx = zp.x - p.x, fz = zp.z - p.z, d = Math.hypot(fx, fz);
    dog.state = 'chase'; target = Math.atan2(fx, fz); want = d > 1.3 ? 8 : 0;
    if (barkCD <= 0) { H.sound('bark', p); barkCD = R(1.5, 3); }
    if (d < 1.5 && biteCD <= 0) {
      biteCD = R(.9, 1.3); dog.lunge = .35; H.sound('bite', p); _d.set(fx, 0, fz).normalize();
      if (H.damage(foe, R(40, 50) * (H.vest?.() ? 1.4 : 1), Math.random() < .15, _d)) { H.kill(foe); foe = null; }
      else if (!H.vest?.() && Math.random() < .12) hurtT = 2.5; // a veces lo avientan: se aparta un momento
    }
  } else {
    // te sigue un poco atrás y a un lado; si estás quieto, se sienta
    const a = pl.heading + Math.PI + .7, tx = pl.pos.x + Math.sin(a) * 2.2, tz = pl.pos.z + Math.cos(a) * 2.2, d = Math.hypot(tx - p.x, tz - p.z);
    if (d > 1.2 || hurtT > 0) { target = Math.atan2(tx - p.x, tz - p.z); want = d > 9 ? 8 : d > 4 ? 4.5 : Math.max(1.2, Math.min(2.6, pl.vel?.length?.() || 1.5)); dog.state = 'walk'; }
    else { dog.state = 'idle'; target = Math.atan2(dx, dz); }
  }
  const dh = wrap(target - dog.obj.rotation.y); dog.obj.rotation.y += dh * Math.min(1, dt * 6);
  dog.speed += (want - dog.speed) * Math.min(1, dt * (want < dog.speed ? 5 : 3));
  if (want === 0 && dog.speed < .2) dog.speed = 0;
  p.x += Math.sin(dog.obj.rotation.y) * dog.speed * dt; p.z += Math.cos(dog.obj.rotation.y) * dog.speed * dt;
  collide(p, .32, .5);
  const gy = H.ground(p.x, p.z, p.y + .5); p.y += (gy - p.y) * Math.min(1, dt * 12);
  F.animate(dog, dt, dPl);
}
