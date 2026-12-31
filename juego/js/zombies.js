import { buildHuman, makeAnim, gameBones } from './human.js';
import * as THREE from 'three';
import * as SU from 'three/addons/utils/SkeletonUtils.js';
import { R, rnd, pick, collide, pointBlocked, groundAt, rayBoxes } from './util.js';
import { SAFE, rampAt } from './world.js';
import { walkHeight, WORLD, inWater } from './terrain.js';
import { floorOff } from './floor.js';
import * as A from './audio.js';
import * as GE from './gente.js';
import { viste } from './vecinos.js';

let scene, SRC = {}, CLIPS = {};
export const zombies = [];
// clima (lluvia): agit = alterados (rondan, te buscan, gritan más); still = se quedan quietos de la nada
export const ZMOD = { agit: 0, still: 0 };
// ganchos: cerca de la zona segura (las hordas la golpean) y puertas de los interiores
export const HOOKS = { fence: null };
let NAV = [];
export function setNav(list) { NAV = list; }
// cuarto (y piso) en el que está un punto: los pisos de arriba no tienen puerta, se llega por la escalera
const roomAt = (x, z, y = 0) => { for (const r of NAV) if ((r.door || r.below) && !r.noZ && x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1 && y >= (r.y0 ?? -50) - .6 && y < r.h) return r; return null; };
// entrar o salir de un cuarto: primero a la puerta, luego al otro lado
function doorWp(z, zin, pin, dt) {
  const zp = z.obj.position;
  if (zin && (!z.nav || z.nav.r !== zin)) z.nav = { r: zin, out: true, t: 0 };
  else if (!zin && pin && (!z.nav || z.nav.r !== pin)) z.nav = { r: pin, out: false, t: 0 };
  const n = z.nav; if (!n || !n.r.door) { z.nav = null; return null; }
  const dr = n.r.door; n.t += dt;
  const a = n.out ? dr.in : dr.out, b = n.out ? dr.out : dr.in;
  if (!n.pass && Math.hypot(zp.x - a.x, zp.z - a.z) < 1.1) { n.pass = true; n.t = 0; }
  const w = n.pass ? b : a;
  if (n.pass && (Math.hypot(zp.x - b.x, zp.z - b.z) < .8 || n.t > 4)) z.nav = null;
  if (n && n.t > 12) z.nav = null;
  return w;
}
// subir o bajar la escalera de un edificio: al pie (o arriba) y luego al otro extremo
function stairWp(z, up, down, dt) {
  const zp = z.obj.position, s = up.stair;
  if (!z.st || z.st.r !== up || z.st.down !== down) z.st = { r: up, down, pass: false, t: 0 };
  const a = down ? s.b : s.a, b = down ? s.a : s.b; z.st.t += dt;
  if (!z.st.pass && Math.hypot(zp.x - a.x, zp.z - a.z) < 1.0) z.st.pass = true;
  const w = z.st.pass ? b : a;
  if (z.st.t > 25) z.st = null;
  return w;
}
let screamCD = 0;
// casco para los zombies de la base militar
const helmetGeo = (() => { const g = new THREE.SphereGeometry(.15, 14, 8, 0, Math.PI * 2, 0, Math.PI * .52); const b = new THREE.CylinderGeometry(.168, .17, .018, 16).translate(0, -.005, 0); return [g, b]; })();
const helmetMat = new THREE.MeshStandardMaterial({ color: 0x3e4630, roughness: .75, metalness: .1 });

function zombieMap(srcTex, strength = 1) {
  const img = srcTex.image; const w = Math.min(img.width, 1024), h = Math.min(img.height, 1024);
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.drawImage(img, 0, 0, w, h);
  const d = g.getImageData(0, 0, w, h), p = d.data;
  for (let i = 0; i < p.length; i += 4) { const l = p[i] * .3 + p[i + 1] * .59 + p[i + 2] * .11; p[i] = (p[i] * (1 - .75 * strength) + l * .75 * strength) * .82; p[i + 1] = (p[i + 1] * (1 - .75 * strength) + l * .8 * strength) * .9; p[i + 2] = (p[i + 2] * (1 - .75 * strength) + l * .62 * strength) * .76; }
  g.putImageData(d, 0, 0);
  for (let i = 0; i < 60 * strength; i++) { g.fillStyle = `rgba(${R(60, 110) | 0},${R(5, 15) | 0},${R(3, 10) | 0},${R(.35, .8)})`; const x = rnd() * w, y = rnd() * h, r = R(2, w / 40); g.beginPath(); g.ellipse(x, y, r, r * R(.5, 2.5), R(0, 3), 0, 7); g.fill(); if (rnd() < .4) g.fillRect(x - 1, y, R(1, 3), R(10, h / 12)); }
  for (let i = 0; i < 3000; i++) { g.fillStyle = `rgba(30,25,15,${R(.05, .25)})`; g.fillRect(rnd() * w, rnd() * h, R(2, 8), R(2, 8)); }
  const t = new THREE.CanvasTexture(c); t.flipY = srcTex.flipY; t.colorSpace = THREE.SRGBColorSpace; t.wrapS = srcTex.wrapS; t.wrapT = srcTex.wrapT; return t;
}
const zCache = new Map();
function zombify(root, strength, outfit) {
  root.traverse(o => {
    if (!o.isMesh) return;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    const nm = mats.map(m => {
      const oc = outfit && outfit[m.name] !== undefined ? outfit[m.name] : null;
      const k = m.uuid + strength + (oc ?? '');
      let z = zCache.get(k);
      if (!z) { z = m.clone(); if (m.map) z.map = zombieMap(m.map, strength); z.color = new THREE.Color(oc ?? 0xb8c2a6); if (oc !== null) z.color.multiply(new THREE.Color(0xc8d0b8)); z.roughness = Math.max(.75, m.roughness ?? .8); z.metalness = 0; zCache.set(k, z); }
      return z;
    });
    o.material = Array.isArray(o.material) ? nm : nm[0];
    o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false;
  });
}
function retarget(clip, prefix) {
  const c = clip.clone();
  c.tracks = c.tracks.filter(t => !t.name.endsWith('.position') && !t.name.startsWith('mixamorigHips')).map(t => { t = t.clone(); t.name = t.name.replace('mixamorig', prefix); return t; });
  return c;
}
const zOutfits = [{ Wolf3D_Outfit_Top: 0x7a6a58, Wolf3D_Outfit_Bottom: 0x3a3a40, Wolf3D_Headwear: 0x333333 }, { Wolf3D_Outfit_Top: 0x5a2a26, Wolf3D_Outfit_Bottom: 0x2a3550 }, { Wolf3D_Outfit_Top: 0xcfcfc8, Wolf3D_Outfit_Bottom: 0x404448 }, { Wolf3D_Outfit_Top: 0x3a4a5a, Wolf3D_Outfit_Bottom: 0x2b2b2b }];

export function initZombies(sc, gSoldier, gMich, gRpm) {
  scene = sc; SRC = { soldier: gSoldier, mich: gMich, rpm: gRpm };
  gSoldier.animations.forEach(a => CLIPS[a.name] = a);
  // clips ya convertidos por modelo
  for (const k of ['soldier', 'mich', 'rpm']) {
    const pre = k === 'rpm' ? '' : 'mixamorig';
    CLIPS[k] = { Walk: k === 'soldier' ? CLIPS.Walk : retarget(CLIPS.Walk, pre), Run: k === 'soldier' ? CLIPS.Run : retarget(CLIPS.Run, pre), Idle: k === 'soldier' ? CLIPS.Idle : retarget(CLIPS.Idle, pre) };
  }
}

// personaje no zombie (aliados de la zona segura)
export function spawnNPC(kind, x, z, ry, outfit) {
  const o = SU.clone(SRC[kind].scene);
  o.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; if (outfit && outfit[m.material.name] !== undefined) { m.material = m.material.clone(); m.material.color = new THREE.Color(outfit[m.material.name]); } } });
  const g = new THREE.Group(); g.add(o); if (kind === 'soldier') o.rotation.y = Math.PI;
  g.position.set(x, 0, z); g.rotation.y = ry; scene.add(g);
  const mx = new THREE.AnimationMixer(o); const a = mx.clipAction(CLIPS[kind].Idle); a.play(); mx.update(R(0, 2));
  return { obj: g, mixer: mx };
}

// ---- sobrevivientes: mismo cuerpo, distinta ropa (y niños a escala con cabeza un poco más grande)
const texCache = new Map();
function texCanvas(tex, fn) {
  const img = tex.image; const w = Math.min(img.width, 1024), h = Math.min(img.height, 1024);
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.drawImage(img, 0, 0, w, h);
  const d = g.getImageData(0, 0, w, h); fn(d.data); g.putImageData(d, 0, 0);
  const t = new THREE.CanvasTexture(c); t.flipY = tex.flipY; t.colorSpace = THREE.SRGBColorSpace; t.wrapS = tex.wrapS; t.wrapT = tex.wrapT; return t;
}
// gris claro: el color del material decide el color de la prenda
const greyMap = tex => texCanvas(tex, p => { for (let i = 0; i < p.length; i += 4) { const l = Math.min(255, (p[i] * .3 + p[i + 1] * .59 + p[i + 2] * .11) * 1.25 + 18); p[i] = p[i + 1] = p[i + 2] = l; } });
// Michelle es una sola textura: se tiñe la ropa (grises/negros y acentos rojos) y se respeta piel y cabello
function tintMich(tex, top, accent, bottom) {
  const T = new THREE.Color(top), A2 = new THREE.Color(accent ?? top), B = new THREE.Color(bottom ?? 0x3a4a6a);
  return texCanvas(tex, p => {
    for (let i = 0; i < p.length; i += 4) {
      const r = p[i] / 255, g = p[i + 1] / 255, b = p[i + 2] / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b), s = mx ? (mx - mn) / mx : 0;
      let h = 0; if (mx !== mn) { h = mx === r ? ((g - b) / (mx - mn)) % 6 : mx === g ? (b - r) / (mx - mn) + 2 : (r - g) / (mx - mn) + 4; h *= 60; if (h < 0) h += 360; }
      let C = null, k = 0;
      if (s > .4 && h > 38 && h < 70) { C = B; k = .25 + mx * .95; }            // pantalón (amarillo en el original)
      else if (s < .22 && mx > .12 && mx < .75) { C = T; k = .3 + mx * 1.6; }    // blusa gris/negra
      else if (s > .35 && ((h < 14 || h > 340) || (h > 165 && h < 205))) { C = A2; k = .55 + mx * .9; } // detalles rojos y turquesa
      if (C) { p[i] = Math.min(255, C.r * k * 255); p[i + 1] = Math.min(255, C.g * k * 255); p[i + 2] = Math.min(255, C.b * k * 255); }
    }
  });
}
export function makeHuman(def) {
  if (def.look) { // persona hecha con código
    const h = buildHuman({ ...def.look, lite: def.lite ?? true }); const g = new THREE.Group(); g.add(h.root); scene.add(g);
    const mx = makeAnim(h);
    return viste({ obj: g, model: h.root, mixer: mx, acts: mx.acts, bones: gameBones(h), human: h }, def);
  }
  const kind = def.kind; const o = SU.clone(SRC[kind].scene);
  o.traverse(m => {
    if (!m.isMesh) return; m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false;
    const n = m.material.name;
    if (kind === 'rpm') {
      if (n === 'Wolf3D_Beard' && (def.child || def.beard === false)) m.visible = false;
      if (n === 'Wolf3D_Headwear' && def.hat === false) m.visible = false;
      const c = def.outfit?.[n];
      if (c !== undefined) { const key = m.material.uuid + '|' + c; let mt = texCache.get(key); if (!mt) { mt = m.material.clone(); if (m.material.map) mt.map = greyMap(m.material.map); mt.color = new THREE.Color(c); texCache.set(key, mt); } m.material = mt; }
      else if (def.skin && (n === 'Wolf3D_Skin' || n === 'Wolf3D_Body')) { m.material = m.material.clone(); m.material.color = new THREE.Color(def.skin); }
    } else if (kind === 'mich' && def.outfit) {
      const key = 'mich|' + def.outfit.top + '|' + def.outfit.accent + '|' + def.outfit.bottom; let mt = texCache.get(key);
      if (!mt) { mt = m.material.clone(); mt.map = tintMich(m.material.map, def.outfit.top, def.outfit.accent, def.outfit.bottom); texCache.set(key, mt); } m.material = mt;
    }
  });
  const g = new THREE.Group(); g.add(o); if (kind === 'soldier') o.rotation.y = Math.PI;
  const pre = kind === 'rpm' ? '' : 'mixamorig'; const bn = n => o.getObjectByName(pre + n);
  if (def.child) { o.scale.multiplyScalar(def.scale || .62); bn('Head')?.scale.setScalar(1.22); }
  scene.add(g);
  const mx = new THREE.AnimationMixer(o); const acts = {};
  for (const k of ['Idle', 'Walk', 'Run']) { acts[k] = mx.clipAction(CLIPS[kind][k]); acts[k].play(); acts[k].setEffectiveWeight(k === 'Idle' ? 1 : 0); acts[k].time = R(0, 2); }
  const bones = { hips: bn('Hips'), lu: bn('LeftUpLeg'), ll: bn('LeftLeg'), lft: bn('LeftFoot'), ru: bn('RightUpLeg'), rl: bn('RightLeg'), rft: bn('RightFoot'), la: bn('LeftArm'), lf: bn('LeftForeArm'), lh: bn('LeftHand'), ra: bn('RightArm'), rf: bn('RightForeArm'), rh: bn('RightHand'), sp: bn('Spine1'), sp2: bn('Spine2') || bn('Spine1'), head: bn('Head') };
  return { obj: g, model: o, mixer: mx, acts, bones };
}

export function spawnZombie(x, z, force, opt = {}) {
  const k = rnd(); const kind = opt.mil ? 'soldier' : force || (k < .55 ? 'rpm' : k < .8 ? 'soldier' : 'mich');
  const re = GE.zombi(kind, !!opt.mil);
  if (re) { // cuerpo realista: mismos datos que los de siempre
    const g = new THREE.Group(), mil = !!opt.mil, runner = kind === 'mich' || (mil && rnd() < .2), mz = GE.mezclaZ(re.cu); g.add(re.cu.root); g.position.set(x, walkHeight(x, z), z); g.rotation.y = R(0, 6.28); scene.add(g);
    const z0 = { obj: g, model: re.cu.root, cu: re.cu, kind, mixer: mz.mixer, walk: mz.walk, run: mz.run, runner, bones: re.huesos, off: { la: 0, ra: 0, lf: 0, hz: 0, hx: 0, sx: 0 },
      hp: mil ? 180 : kind === 'soldier' ? 140 : runner ? 70 : 100, alive: true, dead: 0, mil, state: 'wander', wanderT: 0, heading: g.rotation.y, speed: 0, atkT: 0, atkPhase: -1, groanT: R(2, 9), stuck: 0,
      walkSpeed: mil ? R(1.25, 1.5) : R(.9, 1.35), alertR: mil ? R(22, 28) : R(16, 22), lastSeen: 0, raid: opt.raid || null, horde: !!opt.raid, nav: null };
    zombies.push(z0); return z0;
  }
  const o = SU.clone(SRC[kind].scene);
  zombify(o, kind === 'mich' ? 1.2 : 1, kind === 'rpm' ? pick(zOutfits) : null);
  const g = new THREE.Group(); g.add(o); if (kind === 'soldier') o.rotation.y = Math.PI;
  const s = R(.94, 1.06); o.scale.multiplyScalar(s);
  if (kind !== 'soldier') o.position.y -= .05 * s; // estos modelos traen los pies 5 cm arriba de su base: así pisan el suelo
  g.position.set(x, walkHeight(x, z), z); g.rotation.y = R(0, 6.28); scene.add(g);
  const pre = kind === 'rpm' ? '' : 'mixamorig'; const bn = n => o.getObjectByName(pre + n);
  const mx = new THREE.AnimationMixer(o);
  const walk = mx.clipAction(CLIPS[kind].Walk), run = mx.clipAction(CLIPS[kind].Run);
  walk.play(); walk.time = R(0, walk.getClip().duration); run.play(); run.setEffectiveWeight(0);
  const mil = !!opt.mil;
  const runner = kind === 'mich' || (mil && rnd() < .2);
  if (mil) { // casco sobre la cabeza (sigue al hueso)
    mx.update(0); o.updateMatrixWorld(true); const hb = bn('Head');
    if (hb) { const hp = hb.getWorldPosition(new THREE.Vector3()); const hm = new THREE.Group(); hm.add(new THREE.Mesh(helmetGeo[0], helmetMat), new THREE.Mesh(helmetGeo[1], helmetMat)); hm.children.forEach(m => m.castShadow = true); hm.position.set(hp.x, hp.y + .11, hp.z); hm.rotation.y = g.rotation.y; scene.add(hm); hb.attach(hm); }
  }
  const z0 = {
    obj: g, model: o, kind, mixer: mx, walk, run, runner,
    bones: { la: bn('LeftArm'), ra: bn('RightArm'), lf: bn('LeftForeArm'), head: bn('Head'), spine: bn('Spine1'), spine2: bn('Spine2') || bn('Spine1'), hips: bn('Hips') },
    off: { la: -1.25 + R(-.2, .2), ra: 1.25 + R(-.2, .2), lf: R(0, .3), hz: R(-.35, .35), hx: R(.1, .35), sx: R(.1, .3) },
    hp: mil ? 180 : kind === 'soldier' ? 140 : runner ? 70 : 100, alive: true, dead: 0, mil,
    state: 'wander', wanderT: 0, heading: g.rotation.y, speed: 0, atkT: 0, atkPhase: -1, groanT: R(2, 9), stuck: 0,
    walkSpeed: mil ? R(1.25, 1.5) : R(.9, 1.35), alertR: mil ? R(22, 28) : R(16, 22), lastSeen: 0, raid: opt.raid || null, horde: !!opt.raid, nav: null,
  };
  zombies.push(z0); return z0;
}

function removeZombie(z) {
  scene.remove(z.obj); z.mixer.stopAllAction(); z.mixer.uncacheRoot(z.model);
  z.obj.traverse(o => { if (o.isSkinnedMesh) o.skeleton.dispose(); });
  zombies.splice(zombies.indexOf(z), 1);
}

// punto de impacto: esferas de cabeza / torso / cadera en el mundo
const _v = new THREE.Vector3(), _c = new THREE.Vector3();
function raySphere(o, d, c, r) { _v.subVectors(o, c); const b = _v.dot(d), cc = _v.lengthSq() - r * r, h = b * b - cc; if (h < 0) return Infinity; const t = -b - Math.sqrt(h); return t > 0 ? t : Infinity; }
export function rayZombies(o, d, maxD, assist = 1) {
  let best = { t: maxD, z: null, head: false, p: null };
  for (const z of zombies) {
    if (!z.alive) continue;
    if (z.obj.position.distanceToSquared(o) > (maxD + 3) ** 2) continue;
    const parts = [[z.bones.head, .17 * assist, true, .05], [z.bones.spine2, .3 * assist, false, 0], [z.bones.hips, .28 * assist, false, -.1]];
    for (const [b, r, head, dy] of parts) {
      if (!b) continue; b.getWorldPosition(_c); _c.y += dy;
      const t = raySphere(o, d, _c, r); if (t < best.t) best = { t, z, head, p: o.clone().addScaledVector(d, t) };
    }
  }
  return best;
}
// daño; devuelve true si murió
// cabeza: 1 o 2 tiros (militares, 2); cuerpo: muchos más
export function damage(z, amount, head, dir) {
  if (!z.alive) return false;
  z.hp -= head ? amount * 3 : amount * .65; z.state = 'chase'; z.lastSeen = 0;
  z.flinch = .18; z.flinchDir = dir;
  A.zombieHit(z.obj.position, head);
  if (z.hp <= 0) {
    z.alive = false; z.dead = 0; z.fallDir = Math.atan2(dir.x, dir.z); z.mixer.timeScale = .25;
    setTimeout(() => A.bodyFall(z.obj.position), 450);
    return true;
  }
  return false;
}
// todos los zombies cercanos oyen el disparo
export function noise(p, r) { for (const z of zombies) if (z.alive && z.obj.position.distanceTo(p) < r) { z.state = 'chase'; z.lastSeen = 0; } }

const inSafe = (x, z, m = 0) => Math.abs(x - SAFE.x) < SAFE.r + m && Math.abs(z - SAFE.z) < SAFE.r + m;
// SAFE.active: fogata encendida (ya no aparecen zombies dentro); SAFE.fenced: cerca completa (no pueden entrar)
export function validSpawn(x, z) { return Math.abs(x) < WORLD - 20 && Math.abs(z) < WORLD - 20 && !(SAFE.active && inSafe(x, z, 12)) && !inWater(x, z) && !pointBlocked(x, walkHeight(x, z) + 1, z); }

const _q = new THREE.Quaternion(), _ax = new THREE.Vector3(), _lo = new THREE.Vector3(), _ld = new THREE.Vector3();
// ¿hay una pared entre el zombie y el jugador? (para que no te peguen a través de muros)
function wallBetween(zp, pp, d) { if (d < .45) return false; _lo.set(zp.x, zp.y + 1.2, zp.z); _ld.set(pp.x - zp.x, 0, pp.z - zp.z).normalize(); return rayBoxes(_lo, _ld, d) < d - .3; }
export function updateZombies(dt, player, t, onHitPlayer) {
  const pp = player.pos; const pSafe = SAFE.fenced && inSafe(pp.x, pp.z, -1); screamCD -= dt;
  const pinG = roomAt(pp.x, pp.z, pp.y); // dónde estás tú (cuarto y piso)
  for (let i = zombies.length - 1; i >= 0; i--) {
    const z = zombies[i]; const zp = z.obj.position;
    const dx = pp.x - zp.x, dz = pp.z - zp.z, d = Math.hypot(dx, dz);
    // ---- muerte: cae y después de un rato se hunde
    if (!z.alive) {
      z.dead += dt; const k = Math.min(1, z.dead / .55); const e = k * k;
      if (z.cu) GE.muereZ(z, dt); else { z.obj.rotation.set(0, z.fallDir + Math.PI, 0); z.model.rotation.x = -e * Math.PI / 2 * .96; if (z.dead < .6) z.mixer.update(dt); }
      if (z.corpse) { if (d > 150) removeZombie(z); continue; }
      if (z.dead > 55) zp.y -= dt * .25;
      if (z.dead > 60 || d > 120) removeZombie(z);
      continue;
    }
    if (d > (z.raid ? 260 : 130)) { removeZombie(z); continue; }
    // ---- decisión
    const still = ZMOD.still > .5 && z.state !== 'chase';
    const seeR = z.alertR * (player.running ? 1.6 : player.prone ? .35 : player.crouch ? .6 : 1) * (1 + .45 * ZMOD.agit) * (still ? .45 : 1) * (player.seenMul || 1);
    const dy = pp.y - zp.y;
    const ps = (pSafe && !z.inside) || (dy > 2.5 && !pinG); // en el refugio o en una azotea no te alcanzan
    if (z.state !== 'chase' && !ps && d < seeR) {
      // te vio: grita y avisa a los que están cerca
      z.state = 'chase'; z.lastSeen = 0;
      if (screamCD <= 0) { screamCD = .7; A.zombieScream(zp); } else if (rnd() < .5) A.groan(zp);
      for (const o of zombies) if (o !== z && o.alive && o.state !== 'chase' && o.obj.position.distanceToSquared(zp) < 196) { o.state = 'chase'; o.lastSeen = 0; }
    }
    if (z.state === 'chase' && (d > 70 + 40 * ZMOD.agit || ps)) z.state = 'wander';
    let target = null, want = 0, tx = pp.x, tz = pp.z;
    if (z.state === 'chase') {
      // entrar (o salir) de donde estás: primero a la puerta, luego adentro
      const zin = roomAt(zp.x, zp.z, zp.y); let w = null;
      if (pinG !== zin) {
        if (zin && zin.below) w = stairWp(z, zin, true, dt);                         // está arriba: baja primero
        else if (pinG && pinG.below && zin === pinG.below) w = stairWp(z, pinG, false, dt); // tú arriba, él abajo: sube
        else w = doorWp(z, zin, pinG && pinG.below ? pinG.below : pinG, dt);           // entrar o salir por la puerta
      } else { z.nav = null; z.st = null; }
      if (w) { tx = w.x; tz = w.z; }
      target = Math.atan2(tx - zp.x, tz - zp.z); if (z.detourT > 0) { z.detourT -= dt; target += z.detourDir * 1.3; } // rodea muebles y esquinas
      want = z.runner ? (z.mil ? 4.4 : 4.1) : z.walkSpeed * (z.mil ? 1.55 : 1.25);
    } else if (z.raid) { target = Math.atan2(z.raid.x - zp.x, z.raid.z - zp.z); want = z.walkSpeed * 1.1; }
    else if (ZMOD.agit > .5 && d < 90) { // alterados por la lluvia: rondan hacia donde estás, más de prisa
      z.wanderT -= dt; if (z.wanderT < 0) { z.wanderT = R(2, 5); z.heading = Math.atan2(dx, dz) + R(-.9, .9); z.idle = false; }
      target = z.heading; want = z.runner && rnd() < .5 ? 3.2 : z.walkSpeed * 1.1;
    }
    else { z.wanderT -= dt; if (z.wanderT < 0) { z.wanderT = R(3, 8); z.heading += R(-1.5, 1.5); z.idle = rnd() < .3; } target = z.heading; want = z.idle || still ? 0 : z.walkSpeed * .55; }
    // ---- ataque
    if (z.state === 'chase' && d < 1.25 && Math.abs(dy) < 1.5 && !wallBetween(zp, pp, d)) {
      want = 0; z.atkT -= dt;
      if (z.atkT <= 0 && z.atkPhase < 0) { z.atkPhase = 0; A.zombieAttack(zp); }
    }
    if (z.atkPhase >= 0) {
      z.atkPhase += dt;
      if (z.atkPhase > .45 && !z.atkDone) { z.atkDone = true; if (d < 1.6 && Math.abs(dy) < 1.5 && !ps && !wallBetween(zp, pp, d)) onHitPlayer(z.mil ? 17 : z.kind === 'soldier' ? 12 : z.runner ? 8 : 10, z); else if (z.fenceAtk) A.fenceHit(zp); }
      if (z.atkPhase > 1.0) { z.atkPhase = -1; z.atkDone = false; z.atkT = z.mil ? R(.25, .5) : R(.4, .8); }
    }
    if (z.flinch > 0) { z.flinch -= dt; want *= .2; }
    // ---- giro y movimiento
    let dh = ((target - z.obj.rotation.y + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
    z.obj.rotation.y += dh * Math.min(1, dt * (z.state === 'chase' ? 5 : 2));
    z.speed += (want - z.speed) * Math.min(1, dt * 3);
    const fx = Math.sin(z.obj.rotation.y), fz = Math.cos(z.obj.rotation.y);
    const ox = zp.x, oz = zp.z;
    zp.x += fx * z.speed * dt; zp.z += fz * z.speed * dt;
    // separación entre zombies
    for (const o of zombies) { if (o === z || !o.alive) continue; const sx = zp.x - o.obj.position.x, sz = zp.z - o.obj.position.z, s2 = sx * sx + sz * sz; if (s2 < .64 && s2 > 1e-6) { const s = Math.sqrt(s2), push = (.8 - s) * .5; zp.x += sx / s * push; zp.z += sz / s * push; } }
    // no se meten al jugador ni a la zona segura
    if (d < .7 && Math.abs(dy) < 1.5) { zp.x = pp.x - dx / d * .7; zp.z = pp.z - dz / d * .7; }
    collide(zp, .32, .45); // escalones, banquetas y umbrales se suben caminando (como el jugador)
    for (const r of NAV) if (r.noZ && zp.x > r.x0 - .5 && zp.x < r.x1 + .5 && zp.z > r.z0 - .5 && zp.z < r.z1 + .5 && zp.y < r.h) { // las iglesias son refugio: no entran
      const l = zp.x - r.x0, rr2 = r.x1 - zp.x, tt = zp.z - r.z0, bb = r.z1 - zp.z, m = Math.min(l, rr2, tt, bb);
      if (m === l) zp.x = r.x0 - .5; else if (m === rr2) zp.x = r.x1 + .5; else if (m === tt) zp.z = r.z0 - .5; else zp.z = r.z1 + .5; z.stuck += dt; }
    zp.y = Math.max(walkHeight(zp.x, zp.z), groundAt(zp.x, zp.z, zp.y + .4 - (z.fl || 0)), rampAt(zp.x, zp.z, zp.y - (z.fl || 0)));
    z.fl = floorOff(zp.x, zp.z, zp.y); zp.y += z.fl; // pisa la losa o banqueta que se ve
    if (SAFE.fenced && inSafe(zp.x, zp.z, 2)) { const ex = zp.x - SAFE.x, ez = zp.z - SAFE.z; if (Math.abs(ex) > Math.abs(ez)) zp.x = SAFE.x + Math.sign(ex) * (SAFE.r + 2); else zp.z = SAFE.z + Math.sign(ez) * (SAFE.r + 2); if (!z.raid) z.heading += Math.PI; }
    // horda: al llegar a la cerca la golpea hasta romperla
    z.fenceAtk = false;
    if (z.raid && (z.state !== 'chase' || pSafe) && HOOKS.fence && inSafe(zp.x, zp.z, 3.2) && !inSafe(zp.x, zp.z, -.5)) {
      if (HOOKS.fence(zp, dt)) { z.fenceAtk = true; z.speed = 0; z.obj.rotation.y = Math.atan2(SAFE.x - zp.x, SAFE.z - zp.z); if (z.atkPhase < 0) { z.atkT -= dt; if (z.atkT <= 0) z.atkPhase = 0; } }
    }
    if (z.raid && inSafe(zp.x, zp.z, -6)) z.raid = null; // ya entró
    // atorado contra algo: cambia de rumbo
    const moved = Math.hypot(zp.x - ox, zp.z - oz);
    if (want > .1 && moved < want * dt * .25 && !z.fenceAtk) { z.stuck += dt; if (z.stuck > .5) { z.heading = z.obj.rotation.y + R(1.2, 2.2) * (rnd() < .5 ? -1 : 1); if (z.state === 'chase') { z.detourDir = z.detourT > -1.5 ? -(z.detourDir || 1) : (rnd() < .5 ? -1 : 1); z.detourT = R(.7, 1.3); } z.stuck = 0; } } else z.stuck = 0;
    // ---- animación (cerca cada cuadro; lejos menos seguido para ahorrar, pero sin congelarse)
    z.animAcc = (z.animAcc || 0) + dt;
    if (z.cu) { GE.animaZ(z, z.animAcc, want); z.animAcc = 0; }
    else if (d < 75 || z.animAcc >= (d < 105 ? .07 : .14)) {
      const adt = z.animAcc; z.animAcc = 0;
      // los corredores arrancan a correr de golpe, sin aviso
      const runW = z.runner && z.speed > 2 ? 1 : 0;
      z.run.setEffectiveWeight(runW); z.walk.setEffectiveWeight(1 - runW);
      z.walk.timeScale = Math.max(.15, z.speed / 1.55); z.run.timeScale = Math.max(.3, z.speed / 4.3);
      if (want === 0 && z.speed < .1) z.walk.timeScale = ZMOD.still > .5 && z.state !== 'chase' ? 0 : .08;
      z.mixer.update(adt);
      const b = z.bones, f = z.off;
      const swing = z.atkPhase >= 0 ? Math.sin(Math.min(1, z.atkPhase / .5) * Math.PI) * .9 : 0;
      b.la?.rotateX(f.la - swing); b.ra?.rotateX(f.ra + swing); b.lf?.rotateZ(f.lf);
      b.head?.rotateZ(f.hz + Math.sin(t * 1.3 + i) * .08); b.head?.rotateX(f.hx);
      b.spine?.rotateX(f.sx + swing * .25 + (z.flinch > 0 ? -z.flinch * 2 : 0));
    }
    // ---- gemidos
    if (d < 38 && !(ZMOD.still > .5 && z.state !== 'chase')) { z.groanT -= dt * (1 + 1.5 * ZMOD.agit); if (z.groanT < 0) { z.groanT = R(8, 18); if (ZMOD.agit > .5 && rnd() < .35 && screamCD <= 0) { screamCD = 2; A.zombieScream(zp); } else A.groan(zp); } }
  }
}
// cadáver tirado (no se mueve ni desaparece mientras estés cerca)
export function spawnCorpse(x, z) {
  const c = spawnZombie(x, z); c.alive = false; c.corpse = true; c.dead = 1; c.fallDir = R(0, 6.28);
  if (c.cu) GE.muereZ(c, 0); else { c.obj.rotation.set(0, c.fallDir + Math.PI, 0); c.model.rotation.x = -Math.PI / 2 * .96; c.mixer.update(0); }
  return c;
}
export function clearZombies() { while (zombies.length) removeZombie(zombies[0]); }
