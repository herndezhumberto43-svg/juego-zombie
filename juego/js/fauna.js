// Animales hechos con código: venado, vaca, cerdo, perro, conejo, gallina y cuervo.
// Cada uno es una malla con huesos (rig.js) y se mueve desde aquí: pasta, camina, huye, salta,
// ladra y muerde (perros). Al matarlos quedan tirados para destazarlos.
import * as THREE from 'three';
import { floorOff } from './floor.js';
import { P, at, buildRig, rest, rot, blot } from './rig.js';

const R = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];
const wrap = a => ((a + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;

// ---------------------------------------------------------------- cuadrúpedo genérico
// o: L largo del cuerpo, H altura de la cadera, R grosor, W medio ancho, colores y extras
function quad(o) {
  const by = o.H + o.R * .55, sh = by - o.R * .35, kn = sh * .5, lz = o.L * .36, lx = o.W * .62;
  const nk = [0, by + o.R * .35, o.L * .45];
  const na = o.neckA ?? .9, nl = o.neckL ?? o.R * 1.4;
  const hd = [0, nk[1] + Math.sin(na) * nl, nk[2] + Math.cos(na) * nl];
  const bones = [
    { n: 'root', p: null, at: [0, 0, 0] }, { n: 'body', p: 'root', at: [0, by, 0] },
    { n: 'neck', p: 'body', at: nk }, { n: 'head', p: 'neck', at: hd }, { n: 'tail', p: 'body', at: [0, by + o.R * .25, -o.L * .5] },
  ];
  for (const [k, sx, sz] of [['FL', 1, 1], ['FR', -1, 1], ['BL', 1, -1], ['BR', -1, -1]]) {
    bones.push({ n: 'u' + k, p: 'body', at: [sx * lx, sh, sz * lz] }, { n: 'l' + k, p: 'u' + k, at: [sx * lx, kn, sz * lz + (sz > 0 ? 0 : -.04)] });
  }
  const c = o.col, b = o.belly ?? c, lg = o.legC ?? c, hf = o.hoof ?? 0x2a2420;
  const pat = o.pat;
  const parts = [
    { b: 'body', g: at(P.ball(o.W, o.R, o.L * .52, 14, 10), 0, by, 0), c, pat },
    { b: 'body', g: at(P.ball(o.W * 1.04, o.R * 1.05, o.L * .26, 12, 8), 0, by + o.R * .05, o.L * .26), c, pat },
    { b: 'body', g: at(P.ball(o.W * .9, o.R * .7, o.L * .4, 10, 6), 0, by - o.R * .38, 0), c: b },
    { b: 'body', g: at(P.ball(o.W * .95, o.R * .95, o.L * .22, 12, 8), 0, by + o.R * .02, -o.L * .3), c, pat },
    { b: 'neck', g: P.limb(nk, hd, o.R * (o.neckR ?? .55), o.R * (o.neckR ?? .55) * .75, 8), c: o.neckC ?? c, pat },
    { b: 'head', g: at(P.ball(o.headR * .9, o.headR, o.headL * .5, 10, 7), hd[0], hd[1], hd[2] + o.headL * .2), c: o.headC ?? c },
    { b: 'head', g: at(P.ball(o.headR * .62, o.headR * .58, o.headL * .32, 8, 6), hd[0], hd[1] - o.headR * .25, hd[2] + o.headL * .62), c: o.snout ?? c },
    { b: 'head', g: at(P.ball(o.headR * .12), o.headR * .55, hd[1] + o.headR * .28, hd[2] + o.headL * .38), c: 0x0a0a0a, flat: 1 },
    { b: 'head', g: at(P.ball(o.headR * .12), -o.headR * .55, hd[1] + o.headR * .28, hd[2] + o.headL * .38), c: 0x0a0a0a, flat: 1 },
    { b: 'tail', g: P.limb([0, by + o.R * .25, -o.L * .5], [0, by + o.R * .25 - (o.tailL ?? .3) * .9, -o.L * .5 - (o.tailL ?? .3) * .3], o.tailR ?? .05, (o.tailR ?? .05) * .5, 5), c: o.tailC ?? c },
  ];
  // orejas
  for (const s of [1, -1]) {
    const e = o.ear ?? [.12, .06];
    parts.push({ b: 'head', g: at(P.ball(e[1], e[0], e[1] * .45, 6, 4), s * o.headR * .75, hd[1] + o.headR * .75, hd[2] - o.headL * .05, 0, 0, s * (o.earA ?? .9)), c: o.earC ?? c });
  }
  // patas: muslo + pierna + pezuña
  for (const [k, sx, sz] of [['FL', 1, 1], ['FR', -1, 1], ['BL', 1, -1], ['BR', -1, -1]]) {
    const top = [sx * lx, sh + o.R * .3, sz * lz], knee = [sx * lx, kn, sz * lz + (sz > 0 ? 0 : -.04)], foot = [sx * lx, o.hoofH ?? .05, sz * lz];
    const r = o.legR ?? .07;
    parts.push({ b: 'u' + k, g: P.limb(top, knee, r * (sz > 0 ? 1.5 : 1.9), r, 7), c: sz > 0 ? c : (o.thighC ?? c), pat });
    parts.push({ b: 'l' + k, g: P.limb(knee, foot, r, r * .75, 6), c: lg });
    parts.push({ b: 'l' + k, g: at(P.limb([0, 0, 0], [0, o.hoofH ?? .07, 0], r * .85, r * .7, 6), foot[0], 0, foot[2]), c: hf });
  }
  if (o.extra) parts.push(...o.extra({ by, hd, nk }));
  return { rig: buildRig(bones, parts), by, hd };
}

// ---------------------------------------------------------------- especies
const SP = {
  deer: {
    label: 'venado', gait: .75, hp: 45, meat: 4, hide: 1, r: .6, hgt: .95, see: 38, speed: [1.1, 9.5],
    make: () => { const male = Math.random() < .4; const c = pick([0x8a5a34, 0x7a5030, 0x946238]);
      return quad({ L: 1.15, H: .72, R: .3, W: .24, col: c, belly: 0xe8dcc4, legC: c, headL: .4, headR: .12, snout: 0x3a2a1e, neckA: .78, neckL: .48, neckR: .42, pat: (x, y, z) => z < -.5 && y > .85 ? 0xeee6d6 : null, tailL: .14, tailR: .06, tailC: 0xf0ece0, ear: [.13, .06], legR: .04,
        extra: ({ hd }) => male ? [-1, 1].flatMap(s => [
          { b: 'head', g: P.limb([s * .06, hd[1] + .12, hd[2]], [s * .2, hd[1] + .42, hd[2] - .05], .02, .012, 5), c: 0xc8b494 },
          { b: 'head', g: P.limb([s * .14, hd[1] + .28, hd[2] - .02], [s * .26, hd[1] + .36, hd[2] + .12], .015, .01, 4), c: 0xc8b494 },
          { b: 'head', g: P.limb([s * .2, hd[1] + .42, hd[2] - .05], [s * .3, hd[1] + .55, hd[2] - .12], .012, .008, 4), c: 0xc8b494 }]) : [] }); },
  },
  cow: {
    label: 'vaca', hp: 120, meat: 7, hide: 2, r: 1, hgt: 1.1, see: 5, speed: [.8, 4],
    make: () => { const c = pick([0x1e1a18, 0x6a3a22, 0xe8e2d6, 0x8a5a3a]), spot = c === 0xe8e2d6 ? pick([0x1e1a18, 0x6a3a22]) : 0xeeeae0;
      const bl = blot(R(0, 99), 5.5); return quad({ pat: (x, y, z) => bl(x, y, z) > .25 ? spot : null, L: 1.75, H: .78, R: .48, W: .38, col: c, belly: c, legC: c, headL: .52, headR: .2, snout: 0xd8a8a0, neckA: .35, neckL: .38, neckR: .75, tailL: .7, tailR: .03, ear: [.1, .08], earA: 1.5, legR: .07, hoofH: .08,
        extra: ({ by, hd }) => {
          const o = [-1, 1].map(s => ({ b: 'head', g: P.limb([s * .12, hd[1] + .18, hd[2]], [s * .3, hd[1] + .28, hd[2] + .06], .03, .012, 5), c: 0xd8ccb0 }));
          o.push({ b: 'body', g: at(P.ball(.17, .1, .18, 8, 5), 0, by - .52, -.38), c: 0xe0a8a0 });
          void spot;
          return o; } }); },
  },
  pig: {
    label: 'cerdo', hp: 60, meat: 4, hide: 1, r: .55, hgt: .5, see: 6, speed: [.7, 4.5],
    make: () => { const c = pick([0xe8b0a0, 0xd89c8c, 0x3a3030]);
      return quad({ L: 1.0, H: .32, R: .3, W: .27, col: c, legC: c, headL: .34, headR: .17, snout: 0xc88070, neckA: .1, neckL: .12, neckR: .9, tailL: .14, tailR: .025, ear: [.1, .08], earA: 1.2, legR: .05, hoofH: .05,
        extra: ({ hd }) => [{ b: 'head', g: at(P.limb([0, 0, 0], [0, 0, .06], .07, .075, 10), hd[0], hd[1] - .04, hd[2] + .33), c: 0xb86a5a }] }); },
  },
  dog: {
    label: 'perro', hp: 40, meat: 2, hide: 1, r: .45, hgt: .45, see: 26, speed: [1.3, 8.5], dog: true,
    make: (o = {}) => {
      if (o.breed && o.breed !== 'criollo') { const B = { // razas del perro compañero (tienda)
        pastor: { L: .8, H: .42, R: .19, W: .15, col: 0x2a1e16, belly: 0xa8783e, legC: 0xa8783e, headL: .3, headR: .105, snout: 0x1e1610, neckA: .75, neckL: .22, neckR: .6, tailL: .34, tailR: .04, ear: [.12, .05], earA: .05, legR: .038, hoofH: .04, hoof: 0x1a1612 },
        husky: { L: .76, H: .4, R: .19, W: .15, col: 0x6a6e72, belly: 0xe8e8e4, legC: 0xd8d8d4, headL: .27, headR: .105, snout: 0xe0e0dc, neckA: .72, neckL: .2, neckR: .62, tailL: .3, tailR: .06, ear: [.1, .05], earA: .08, legR: .037, hoofH: .04, hoof: 0x2a2624 },
        xolo: { L: .7, H: .44, R: .14, W: .12, col: 0x2a2624, belly: 0x3a3430, legC: 0x2a2624, headL: .27, headR: .085, snout: 0x2a2624, neckA: .78, neckL: .24, neckR: .55, tailL: .32, tailR: .02, ear: [.13, .05], earA: .02, legR: .028, hoofH: .035, hoof: 0x1a1612 } }[o.breed];
        if (B) return quad(B); }
      const c = pick([0x3a2a1e, 0x8a6a42, 0x1a1816, 0xb89a6a, 0x5a4a3a]);
      const bl = blot(R(0, 99), 9), pinto = Math.random() < .35;
      return quad({ pat: pinto ? (x, y, z) => bl(x, y, z) > .3 ? 0xe8e0d0 : null : null, L: .72, H: .36, R: .17, W: .14, col: c, belly: c === 0x1a1816 ? 0x3a3430 : 0xc8b494, legC: c, headL: .28, headR: .1, snout: c, neckA: .7, neckL: .2, neckR: .6, tailL: .3, tailR: .03, ear: [.09, .05], earA: .35, legR: .035, hoofH: .04, hoof: 0x1a1612 }); },
  },
  rabbit: {
    label: 'conejo', hp: 12, meat: 1, hide: 1, r: .25, hgt: .18, see: 14, speed: [.6, 7], hop: true,
    make: () => { const c = pick([0x8a7a62, 0x9a8a72, 0x6a5a48]);
      return quad({ L: .32, H: .1, R: .1, W: .09, col: c, belly: 0xe8e0d0, legC: c, headL: .12, headR: .065, snout: c, neckA: .8, neckL: .05, neckR: .7, tailL: .02, tailR: .045, tailC: 0xf4f0e8, ear: [.11, .025], earA: .15, legR: .02, hoofH: .02, hoof: c }); },
  },
};
// gallina (dos patas) y cuervo (vuela)
function bird(o) {
  const by = o.H + o.R * .5;
  const bones = [{ n: 'root', p: null, at: [0, 0, 0] }, { n: 'body', p: 'root', at: [0, by, 0] }, { n: 'neck', p: 'body', at: [0, by + o.R * .5, o.L * .32] },
    { n: 'head', p: 'neck', at: [0, by + o.R * 1.25, o.L * .42] }, { n: 'wL', p: 'body', at: [o.R * .8, by + o.R * .3, o.L * .1] }, { n: 'wR', p: 'body', at: [-o.R * .8, by + o.R * .3, o.L * .1] },
    { n: 'uL', p: 'body', at: [o.R * .4, by - o.R * .4, 0] }, { n: 'uR', p: 'body', at: [-o.R * .4, by - o.R * .4, 0] }, { n: 'tail', p: 'body', at: [0, by + o.R * .2, -o.L * .45] }];
  const hd = [0, by + o.R * 1.25, o.L * .42];
  const parts = [
    { b: 'body', g: at(P.ball(o.R * .85, o.R, o.L * .5, 10, 7), 0, by, 0), c: o.col },
    { b: 'neck', g: P.limb([0, by + o.R * .3, o.L * .3], hd, o.R * .45, o.R * .35, 7), c: o.col },
    { b: 'head', g: at(P.ball(o.R * .42, o.R * .45, o.R * .5, 8, 6), ...hd), c: o.headC ?? o.col },
    { b: 'head', g: at(P.cone(o.R * .14, o.R * .5, 5), hd[0], hd[1] - o.R * .05, hd[2] + o.R * .55, Math.PI / 2), c: o.beak },
    { b: 'head', g: at(P.ball(o.R * .08), o.R * .3, hd[1] + o.R * .1, hd[2] + o.R * .25), c: 0x0a0a0a, flat: 1 },
    { b: 'head', g: at(P.ball(o.R * .08), -o.R * .3, hd[1] + o.R * .1, hd[2] + o.R * .25), c: 0x0a0a0a, flat: 1 },
    { b: 'tail', g: at(P.ball(o.R * .5, o.R * .35, o.L * .35, 6, 4), 0, by + o.R * .35, -o.L * .55, -.5), c: o.tailC ?? o.col },
  ];
  for (const s of [1, -1]) {
    const w = s > 0 ? 'wL' : 'wR';
    parts.push({ b: w, g: at(P.ball(o.wing, o.R * .12, o.L * .32, 8, 4), s * (o.R * .8 + o.wing * .8), by + o.R * .3, o.L * .02), c: o.wingC ?? o.col });
    parts.push({ b: s > 0 ? 'uL' : 'uR', g: P.limb([s * o.R * .4, by - o.R * .4, 0], [s * o.R * .4, .02, .02], o.R * .07, o.R * .06, 5), c: o.legC });
    parts.push({ b: s > 0 ? 'uL' : 'uR', g: at(P.box(o.R * .3, .015, o.R * .4), s * o.R * .4, .008, o.R * .12), c: o.legC });
  }
  if (o.comb) parts.push({ b: 'head', g: at(P.ball(o.R * .08, o.R * .2, o.R * .25, 6, 4), 0, hd[1] + o.R * .45, hd[2]), c: 0xc81e1e }, { b: 'head', g: at(P.ball(o.R * .1, o.R * .14, o.R * .08, 6, 4), 0, hd[1] - o.R * .35, hd[2] + o.R * .3), c: 0xc81e1e });
  return { rig: buildRig(bones, parts), by, hd };
}
SP.chicken = { label: 'gallina', hp: 8, meat: 1, hide: 0, r: .25, hgt: .25, see: 5, speed: [.5, 3.5], biped: true,
  make: () => { const c = pick([0xf2eee6, 0x8a4a22, 0x2a2420, 0xc88a3a]); return bird({ L: .34, H: .16, R: .14, col: c, wing: .1, beak: 0xe8b030, legC: 0xe8b030, comb: true, tailC: c === 0xf2eee6 ? c : 0x1a2a22 }); } };
SP.crow = { label: 'cuervo', hp: 5, meat: 0, hide: 0, r: .25, hgt: .15, see: 12, speed: [.4, 2], biped: true, fly: true,
  make: () => bird({ L: .3, H: .08, R: .09, col: 0x141416, wing: .2, beak: 0x1a1a1a, legC: 0x1a1a1a }) };
export const SPECIES = SP;

// ---------------------------------------------------------------- crear y mover
let CTX = null; // { scene, heightAt, inWater, blocked, player(): {pos, crouch, alive}, bite(dmg), sound(kind, pos) }
export function initFauna(ctx) { CTX = ctx; }
export function makeAnimal(kind, x, z, opt = {}) {
  const S = SP[kind]; const built = S.make(opt); const obj = new THREE.Group(); obj.add(built.rig.mesh);
  obj.position.set(x, CTX.heightAt(x, z) + floorOff(x, z, CTX.heightAt(x, z)), z); obj.rotation.y = R(0, 6.28); CTX.scene.add(obj);
  const a = { proc: true, kind, name: kind, S, obj, rig: built.rig, alive: true, hp: S.hp, r: S.r, hgt: S.hgt, dead: 0, heading: obj.rotation.y, speed: 0,
    label: built.label || S.label, legL: Math.max(.08, (built.rig.bones.uFL || built.rig.bones.uL)?.userData.w.y || .5), runK: 0, animAcc: 0,
    state: 'idle', t: R(1, 5), ph: R(0, 6), home: opt.home || [x, z, 40], corral: opt.corral, pack: opt.pack, butchered: false, air: 0, bite: 0, look: 0 };
  if (S.fly && opt.flying) { a.state = 'fly'; a.air = R(8, 20); a.flyA = R(0, 6); }
  return a;
}
export function removeAnimal(a) { CTX.scene.remove(a.obj); if (a.rig.real) { a.rig.sk.dispose(); return; } a.rig.mesh.geometry.dispose(); a.rig.mesh.skeleton.dispose?.(); }

const _pp = new THREE.Vector3();
const CALL = { cow: ['moo', .025], chicken: ['cluck', .12], pig: ['oink', .05], crow: ['caw', .04], deer: ['deer', .006], dog: ['bark', .012] };
export function updateFauna(a, dt) {
  const S = a.S, p = a.obj.position, pl = CTX.player(); _pp.copy(pl.pos);
  const dx = p.x - _pp.x, dz = p.z - _pp.z, d = Math.hypot(dx, dz);
  if (!a.alive) { animate(a, dt, d); return; }
  if (d > 220) return;
  a.t -= dt; a.bite -= dt; let want = 0, target = a.heading;
  // sonidos de vez en cuando (las vacas mugen, las gallinas cacarean...)
  if (d < 70 && Math.random() < dt * (CALL[a.kind]?.[1] || 0)) CTX.sound?.(CALL[a.kind][0], p);
  const see = S.see * (pl.crouch ? .55 : 1);
  // perros: algunas jaurías cazan al jugador
  if (S.dog && a.pack?.hungry && pl.alive && a.state !== 'flee') {
    if (d < 9 || (a.state === 'chase' && d < 45)) a.state = 'chase';
    else if (d < 24 && a.state !== 'chase') { if (a.state !== 'stalk') CTX.sound?.('growl', p); a.state = 'stalk'; }
  } else if (a.state !== 'flee' && a.state !== 'fly' && d < see) {
    a.state = 'flee'; a.t = R(4, 8); if (S.dog) CTX.sound?.('bark', p); if (S.fly) { a.state = 'fly'; a.air = 0; a.flyA = Math.atan2(dx, dz); CTX.sound?.('caw', p); }
  }
  if (a.state === 'chase') {
    target = Math.atan2(-dx, -dz); want = d > 1.6 ? S.speed[1] : 0;
    if (d < 1.7 && a.bite <= 0) { a.bite = R(.9, 1.4); a.lunge = .35; CTX.bite?.(R(5, 9), a); CTX.sound?.('bite', p); }
    if (Math.random() < dt * .25) CTX.sound?.('bark', p);
  } else if (a.state === 'stalk') {
    target = Math.atan2(-dx, -dz) + Math.sin(a.t) * .8; want = d > 12 ? S.speed[0] * 1.2 : 0;
  } else if (a.state === 'flee') {
    target = Math.atan2(dx, dz) + Math.sin(a.t * 2) * .35; want = S.speed[1];
    if (a.t < 0 && d > see * 1.4) { a.state = 'idle'; a.t = R(2, 5); }
  } else if (a.state === 'fly') {
    // vuela en círculos y vuelve a bajar lejos de ti
    a.flyA += dt * .9; a.air = Math.min(14, a.air + dt * 6); target = a.flyA; want = 7;
    if (a.t < -8 && d > 30) { a.air -= dt * 9; if (a.air <= 0) { a.air = 0; a.state = 'idle'; a.t = R(3, 8); } }
  } else {
    if (a.t < 0) { a.state = pick(S.biped ? ['idle', 'walk', 'peck', 'walk'] : ['idle', 'walk', 'graze', 'graze']); a.t = R(2.5, 7); a.heading += R(-1.5, 1.5); }
    const hx = a.home[0] - p.x, hz = a.home[1] - p.z; if (Math.hypot(hx, hz) > a.home[2]) a.heading = Math.atan2(hx, hz);
    target = a.heading; want = a.state === 'walk' ? S.speed[0] : 0;
  }
  if (a.corral) { const hx = a.home[0] - p.x, hz = a.home[1] - p.z; if (Math.hypot(hx, hz) > a.home[2]) { target = Math.atan2(hx, hz); want = Math.min(want, S.speed[0] * 1.5); } }
  const dh = wrap(target - a.obj.rotation.y); a.obj.rotation.y += dh * Math.min(1, dt * (S.dog ? 5 : 3));
  a.speed += (want - a.speed) * Math.min(1, dt * 3);
  if (S.hop && a.speed > .3 && Math.sin(a.ph) < 0) a.speed *= .985; // salta a brincos
  const nx = p.x + Math.sin(a.obj.rotation.y) * a.speed * dt, nz = p.z + Math.cos(a.obj.rotation.y) * a.speed * dt;
  if (a.state === 'fly' || (!CTX.inWater(nx, nz) && !CTX.blocked(nx, nz, a))) { p.x = nx; p.z = nz; } else { a.heading += Math.PI * R(.6, 1.4); a.obj.rotation.y += dh > 0 ? .2 : -.2; }
  { const g = CTX.heightAt(p.x, p.z); p.y = g + floorOff(p.x, p.z, g) + (a.air || 0); }
  animate(a, dt, d);
}

// ---------------------------------------------------------------- poses y pasos
export function animate(a, dt, d) {
  a.rig.lod?.(d);
  const B = a.rig.bones, S = a.S;
  // lejos se anima menos seguido (no se congela: antes se deslizaban quietos)
  if (a.alive && d > 60) { a.animAcc += dt; if (a.animAcc < (d > 130 ? .2 : .08)) return; dt = a.animAcc; }
  a.animAcc = 0;
  rest(a.rig); a.rig.pliega?.(a.state === 'fly' && a.alive, dt);
  if (!a.alive) { // tirado de lado
    a.dead += dt; const k = Math.min(1, a.dead / .5);
    rot(B.root, 0, 0, k * Math.PI / 2 * .96); B.root.position.y = B.root.userData.p0.y + k * (a.r * .35);
    for (const n of ['uFL', 'uFR', 'uBL', 'uBR']) rot(B[n], k * (n[1] === 'F' ? -.4 : .4));
    rot(B.neck, -.3 * k); return;
  }
  const sp = a.speed, moving = sp > .15;
  if (a.state === 'fly') { a.ph += dt * 14; const f = Math.sin(a.ph); rot(B.wL, 0, 0, f * 1.1); rot(B.wR, 0, 0, -f * 1.1); rot(B.uL, .9); rot(B.uR, .9); return; }
  // el ritmo de las patas sale de la velocidad y el largo de la pata: así no patinan
  a.runK += ((sp > S.speed[1] * .5 ? 1 : 0) - a.runK) * Math.min(1, dt * 4);
  const amp = S.biped ? .7 : Math.min(.75 + .2 * a.runK, .3 + sp * .07), reach = 2 * a.legL * Math.sin(amp) * (1.5 - a.runK * .27);
  const fr = S.hop ? 5 + sp * 1.6 : Math.min(S.biped ? 26 : 30, Math.max(2.5, Math.PI * sp / Math.max(.05, reach))) * (1 + ((S.gait || 1) - 1) * a.runK);
  a.ph += dt * (moving ? fr : 1.2);
  const ph = a.ph;
  if (S.biped) {
    if (moving) { rot(B.uL, Math.sin(ph) * .7); rot(B.uR, -Math.sin(ph) * .7); B.body.position.y += Math.abs(Math.cos(ph)) * .015; B.neck.position.z += Math.sin(ph * 2) * .02; }
    if (a.state === 'peck') { const k = Math.max(0, Math.sin(ph * 3)); rot(B.body, .5 * k); rot(B.neck, .7 * k); }
    if (S.fly && moving) { rot(B.wL, 0, 0, .3); rot(B.wR, 0, 0, -.3); }
    return;
  }
  if (S.hop) {
    if (moving) { const s = Math.sin(ph), up = Math.max(0, s); B.body.position.y += up * .12; rot(B.body, -s * .25); for (const n of ['uFL', 'uFR']) rot(B[n], -s * .9); for (const n of ['uBL', 'uBR']) rot(B[n], s * 1.1); }
    else { rot(B.head, Math.sin(ph * 4) * .05); if (Math.sin(ph * .7) > .6) rot(B.body, -.25); }
    return;
  }
  if (moving) {
    const rk = a.runK;
    // al paso las patas cruzadas van juntas; al galope, las de adelante y las de atrás (cambio suave)
    const o = { FL: 0, BR: rk * (Math.PI + .25), FR: Math.PI + rk * (.25 - Math.PI), BL: Math.PI };
    for (const k of ['FL', 'FR', 'BL', 'BR']) {
      const f = ph + o[k], s = Math.sin(f), front = k[0] === 'F';
      rot(B['u' + k], -s * amp);
      rot(B['l' + k], (front ? 1 : -1) * Math.max(0, Math.cos(f)) * amp * 1.2);
    }
    B.body.position.y += (Math.abs(Math.sin(ph)) * .06 * rk + Math.abs(Math.sin(ph * 2)) * .02 * (1 - rk)) * (a.r + .3);
    rot(B.body, Math.sin(ph) * .08 * rk);
    rot(B.neck, (.15 + Math.sin(ph) * .1) * rk + Math.sin(ph * 2) * .05 * (1 - rk));
    rot(B.tail, -.8 * rk + (-.2 + Math.sin(ph * 2) * .15) * (1 - rk));
    if (a.lunge > 0) { a.lunge -= dt; rot(B.neck, .4); rot(B.body, .15); }
  } else if (a.state === 'graze') {
    const k = Math.min(1, (a.graze = (a.graze || 0) + dt * 1.5)); rot(B.neck, 1.05 * k); rot(B.head, .35 * k + Math.sin(ph * 5) * .04); rot(B.tail, 0, Math.sin(ph * 1.7) * .4);
  } else if (a.state === 'stalk') {
    rot(B.body, .12); rot(B.neck, .35); rot(B.tail, .5); for (const n of ['uFL', 'uFR']) rot(B[n], -.15);
  } else {
    a.graze = 0; rot(B.neck, Math.sin(ph * .5) * .1, Math.sin(ph * .3) * .5); rot(B.tail, 0, Math.sin(ph * 1.3) * .35);
    B.body.position.y += Math.sin(ph * 1.5) * .006; // respira
    if (S.dog && a.pack && !a.pack.hungry) { rot(B.uBL, -.9); rot(B.uBR, -.9); rot(B.lBL, 1.3); rot(B.lBR, 1.3); rot(B.body, -.35); B.body.position.y -= .1; rot(B.neck, -.3); } // perro sentado
  }
}
