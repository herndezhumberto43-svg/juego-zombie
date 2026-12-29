// Posturas hechas con código para el jugador: golpe cuerpo a cuerpo, comer, beber y curarse.
// Todo se calcula con direcciones del mundo (adelante f, izquierda L, arriba U) a partir del rumbo del personaje,
// encima de la animación base (parado/caminar/correr).
import * as THREE from 'three';

const U = new THREE.Vector3(0, 1, 0);
const wp = o => o.getWorldPosition(new THREE.Vector3());
const ss = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
function rotWorld(bone, axis, ang) {
  if (!bone || !ang) return;
  const q = bone.getWorldQuaternion(new THREE.Quaternion()), pq = bone.parent.getWorldQuaternion(new THREE.Quaternion());
  bone.quaternion.copy(pq.invert().multiply(new THREE.Quaternion().setFromAxisAngle(axis, ang).multiply(q))); bone.updateMatrixWorld(true);
}
function aim(bone, child, dir, w) {
  if (!bone || !child || w <= 0) return;
  bone.updateMatrixWorld(true);
  const cur = wp(child).sub(wp(bone)).normalize();
  const dq = new THREE.Quaternion().setFromUnitVectors(cur, dir.clone().normalize());
  if (w < 1) dq.slerp(new THREE.Quaternion(), 1 - w);
  const q = bone.getWorldQuaternion(new THREE.Quaternion()), pq = bone.parent.getWorldQuaternion(new THREE.Quaternion());
  bone.quaternion.copy(pq.invert().multiply(dq.multiply(q))); bone.updateMatrixWorld(true);
}
const frame = h => { const f = new THREE.Vector3(Math.sin(h), 0, Math.cos(h)), L = new THREE.Vector3(Math.cos(h), 0, -Math.sin(h)); return { f, L, V: (a, b, c) => f.clone().multiplyScalar(a).addScaledVector(L, b).addScaledVector(U, c) }; };
// interpola una lista de cuadros clave [u, valores...] con curva suave en cada tramo
function keyed(keys, u) {
  if (u <= keys[0][0]) return keys[0];
  for (let i = 1; i < keys.length; i++) if (u <= keys[i][0]) {
    const a = keys[i - 1], b = keys[i], k = ss((u - a[0]) / (b[0] - a[0]));
    return a.map((v, j) => j === 0 ? u : Array.isArray(v) ? v.map((x, m) => x + (b[j][m] - x) * k) : v + (b[j] - v) * k);
  }
  return keys[keys.length - 1];
}

// ---------------------------------------------------------------- golpe cuerpo a cuerpo
// tres tiempos como una persona: cargar (el brazo atrás, el torso gira y el peso va atrás),
// soltar (el torso gira de regreso y el brazo baja en diagonal, paso corto adelante) y terminar (el brazo cruza el cuerpo).
// cuadro: [u, brazo der arriba, antebrazo der, brazo izq arriba, antebrazo izq, giro del torso, inclinación, paso]
const SWING = [
  [0, [.1, -.25, -1], [.45, -.1, -.8], [.1, .25, -1], [.45, .1, -.8], 0, 0, 0],
  [.30, [-.3, -.92, .22], [-.55, .1, .85], [.8, .3, -.2], [.7, -.4, .35], -.6, -.1, 0],
  [.40, [.85, -.2, .2], [1, .25, -.1], [-.1, .45, -.85], [.4, .1, -.7], .15, .22, .8],
  [.58, [.5, .55, -.6], [.25, .95, -.5], [-.3, .4, -.85], [.2, .2, -.8], .55, .32, 1],
  [1, [.2, .2, -1], [.4, .3, -.8], [.05, .3, -1], [.4, .1, -.8], .3, .15, .4],
];
export const SWING_T = .45; // duración del golpe (el daño entra a los .17 s: justo al soltar)
export function meleePose(B, t, heading, root, twoHands, crouched) {
  if (!B.ra) return null;
  const u = Math.min(1, t / SWING_T), w = ss(u / .1) * (1 - ss((u - .78) / .22));
  if (w <= 0) return null;
  const k = keyed(SWING, u), { f, L } = frame(heading);
  root.updateMatrixWorld(true);
  const foot0 = Math.min(wp(B.lft).y, wp(B.rft).y);
  // el torso gira y se inclina: el pecho primero, la cintura la mitad
  const twist = k[5] * w, lean = k[6] * w;
  rotWorld(B.sp, U, twist * .55); rotWorld(B.sp2, U, twist * .45);
  rotWorld(B.sp, L, lean * .6); rotWorld(B.sp2, L, lean * .4);
  // los brazos siguen al pecho girado
  const tf = f.clone().applyAxisAngle(U, twist), tL = L.clone().applyAxisAngle(U, twist);
  const D = a => tf.clone().multiplyScalar(a[0]).addScaledVector(tL, a[1]).addScaledVector(U, a[2]);
  aim(B.ra, B.rf, D(k[1]), w); aim(B.rf, B.rh, D(k[2]), w);
  if (twoHands) { // hacha y bate: la mano izquierda va junto a la derecha en el mango
    const grip = wp(B.rh).addScaledVector(D(k[2]).normalize(), -.12);
    aim(B.la, B.lf, D(k[1]).addScaledVector(tL, .7).addScaledVector(U, -.15), w);
    aim(B.lf, B.lh, grip.sub(wp(B.lf)), w);
  } else { aim(B.la, B.lf, D(k[3]), w); aim(B.lf, B.lh, D(k[4]), w); }
  // la cabeza no gira con el torso: sigue mirando al zombie
  rotWorld(B.head, U, -twist * .75); rotWorld(B.head, L, -lean * .5);
  // paso corto con la pierna izquierda y rodillas un poco dobladas (el peso va hacia el golpe)
  const st = k[7] * w;
  if (st > .01 && !crouched) {
    aim(B.lu, B.ll, f.clone().multiplyScalar(.32).addScaledVector(L, .1).addScaledVector(U, -1), st);
    aim(B.ll, B.lft, f.clone().multiplyScalar(-.05).addScaledVector(U, -1), st);
    aim(B.ru, B.rl, f.clone().multiplyScalar(-.22).addScaledVector(L, -.1).addScaledVector(U, -1), st);
    aim(B.rl, B.rft, f.clone().multiplyScalar(-.38).addScaledVector(U, -1), st);
    root.updateMatrixWorld(true); root.position.y += foot0 - Math.min(wp(B.lft).y, wp(B.rft).y);
  }
  root.updateMatrixWorld(true);
  // hacia dónde apunta la hoja: siguiendo el antebrazo y un poco hacia arriba al cargar
  const blade = wp(B.rh).sub(wp(B.rf)).normalize().addScaledVector(U, u < .35 ? .5 : 0).normalize();
  return blade;
}

// ---------------------------------------------------------------- comer, beber, curarse
// devuelve dónde dibujar el objeto (lata, botella, carne o venda) en la mano
export function consumePose(B, kind, t, dur, heading, root, crouched) {
  if (!B.ra) return null;
  const w = ss(t / .25) * (1 - ss((t - dur + .3) / .3)), { f, L, V } = frame(heading);
  root.updateMatrixWorld(true);
  const head = wp(B.head), mouth = head.clone().addScaledVector(f, .13).addScaledVector(U, -.06);
  const chest = wp(B.sp2);
  if (!crouched) { rotWorld(B.sp, L, (kind === 'heal' ? .18 : .06) * w); }
  if (kind === 'eat' || kind === 'meat') {
    rotWorld(B.head, L, .28 * w);
    const bite = .5 - .5 * Math.cos(Math.max(0, t - .25) * Math.PI * 2 * 1.3); // la mano va y viene a la boca
    if (kind === 'eat') {
      // la lata en la izquierda frente al pecho; la derecha saca con los dedos y se lleva a la boca
      const can = chest.clone().addScaledVector(f, .3).addScaledVector(L, .06).addScaledVector(U, -.08);
      aim(B.la, B.lf, V(.2, .32, -.95), w); aim(B.lf, B.lh, can.clone().sub(wp(B.lf)), w);
      const to = can.clone().addScaledVector(U, .06).lerp(mouth, bite);
      aim(B.ra, B.rf, V(.28, -.3, -.9), w); aim(B.rf, B.rh, to.sub(wp(B.rf)), w);
      return { hand: wp(B.lh), up: U.clone(), w };
    }
    const to = chest.clone().addScaledVector(f, .32).addScaledVector(U, -.02).lerp(mouth, bite);
    aim(B.ra, B.rf, V(.3, -.25, -.9), w); aim(B.rf, B.rh, to.sub(wp(B.rf)), w);
    aim(B.la, B.lf, V(.1, .3, -1), w * .6);
    return { hand: wp(B.rh), up: f.clone(), w };
  }
  if (kind === 'drink' || kind === 'sip') {
    // sube la botella, echa la cabeza para atrás mientras bebe y la baja
    const up = ss((t - .15) / .35) * (1 - ss((t - dur + .45) / .35));
    rotWorld(B.head, L, -.42 * up * w);
    const at = chest.clone().addScaledVector(f, .3).addScaledVector(U, -.1).lerp(mouth.clone().addScaledVector(f, .03), up);
    aim(B.ra, B.rf, V(.3, -.32, -.85 + up * .55), w); aim(B.rf, B.rh, at.sub(wp(B.rf)), w);
    if (kind === 'sip') { // con las manos: las dos juntas como cuenco
      aim(B.la, B.lf, V(.3, .32, -.85 + up * .55), w); aim(B.lf, B.lh, wp(B.rh).addScaledVector(L, .06).sub(wp(B.lf)), w); return null;
    }
    aim(B.la, B.lf, V(.05, .28, -1), w);
    const neck = U.clone().lerp(f.clone().multiplyScalar(-.75).addScaledVector(U, -.45), up * .9).normalize();
    return { hand: wp(B.rh), up: neck, w };
  }
  if (kind === 'heal') {
    // el antebrazo izquierdo al frente y la derecha da vueltas con la venda alrededor
    rotWorld(B.head, L, .5 * w);
    aim(B.la, B.lf, V(.3, .38, -.88), w); aim(B.lf, B.lh, V(.75, -.6, .08), w);
    const a = wp(B.lf), b = wp(B.lh), mid = a.clone().lerp(b, .55), ang = t * 8.5;
    const ax = b.clone().sub(a).normalize(), p1 = U.clone().cross(ax).normalize(), p2 = ax.clone().cross(p1).normalize();
    const to = mid.clone().addScaledVector(p1, Math.cos(ang) * .085).addScaledVector(p2, Math.sin(ang) * .085);
    aim(B.ra, B.rf, V(.35, -.25, -.85), w); aim(B.rf, B.rh, to.sub(wp(B.rf)), w);
    return { hand: wp(B.rh), up: ax, w, wrapA: a, wrapB: b };
  }
  return null;
}

// postura agachada de persona: cadera abajo y hacia atrás, rodillas al frente sobre los pies,
// muslos casi horizontales, espinillas inclinadas, el torso se echa adelante para equilibrarse y la cabeza mira al frente
export function crouchPose(B, heading, root, w, walkPh, moving) {
  const { f, L } = frame(heading), dn = new THREE.Vector3(0, -1, 0);
  root.updateMatrixWorld(true);
  const foot0 = Math.min(wp(B.lft).y, wp(B.rft).y);
  const sw = moving ? Math.sin(walkPh) : 0, lift = moving ? Math.max(0, Math.cos(walkPh)) : 0, lift2 = moving ? Math.max(0, -Math.cos(walkPh)) : 0;
  // izquierda un poco adelantada (como al avanzar con cuidado); al caminar los pasos son cortos y el pie apenas se levanta
  aim(B.lu, B.ll, f.clone().multiplyScalar(1 + .08 + sw * .2).addScaledVector(L, .22).addScaledVector(dn, .32 - lift * .1), w);
  aim(B.ll, B.lft, f.clone().multiplyScalar(-.5 - lift * .2).addScaledVector(L, -.05).add(dn), w);
  aim(B.ru, B.rl, f.clone().multiplyScalar(1 - .08 - sw * .2).addScaledVector(L, -.22).addScaledVector(dn, .32 - lift2 * .1), w);
  aim(B.rl, B.rft, f.clone().multiplyScalar(-.5 - lift2 * .2).addScaledVector(L, .05).add(dn), w);
  rotWorld(B.sp, L, .5 * w); rotWorld(B.sp2, L, .25 * w);
  rotWorld(B.head, L, -.68 * w);
  root.position.z -= .06 * w; // los pies quedan bajo el cuerpo (la cadera se va atrás)
  root.updateMatrixWorld(true);
  root.position.y += foot0 - Math.min(wp(B.lft).y, wp(B.rft).y);
  root.updateMatrixWorld(true);
}
