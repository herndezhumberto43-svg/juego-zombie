// La colonia: la misión para fundar la zona segura (despejar, leña, fogata, cerca)
// y los sobrevivientes que van apareciendo con los días (adultos y, de vez en cuando, niños).
import * as THREE from 'three';
import { SAFE, SZ } from './world.js';
import { disposeHuman } from './human.js';
import { aldeano } from './vecinos.js';
import { makeHuman, spawnZombie, validSpawn, zombies, noise, damage, HOOKS } from './zombies.js';
import { collide, pointBlocked, nearestTree, TREES, R, clamp, damp, rayBoxes } from './util.js';
import * as T from './terrain.js';
import { floorOff } from './floor.js';
import * as A from './audio.js';

let scene, api;
const rnd = Math.random;
const DAY = 1440;
export const MOD = { fence: 1 }; // la lámina de la base hace que la cerca aguante más
export const WOOD_MAX = 15, FIRE_COST = 3, FENCE_COST = 5, LOG_FUEL = 240;

// ---------------------------------------------------------------- quiénes llegan y cuándo
// mismo cuerpo base, distinta ropa; los niños son el mismo modelo a escala
const ROSTER = [
  { id: 'raul', look: { skin: 0xa8704c, hair: 0x101010, hairStyle: 'buzz', top: 0x5a6248, topStyle: 'jacket', shirt: 0x4a5040, pants: 0x55603f, shoes: 0x2a2520, extras: ['vest', 'helmet', 'gloves', 'cargo'], vestColor: 0x434b35, helmetColor: 0x4f5739 }, name: 'Raúl', role: 'exmilitar', job: 'guard', kind: 'soldier', day: 3,
    radio: 'Aquí Raúl, exmilitar. Estoy atrincherado {w}. Se me acaba la munición…', join: 'Raúl: "Gracias. Yo vigilo la entrada; tú no bajes la guardia."' },
  { id: 'ana', look: { sex: 'f', skin: 0xd9a582, hair: 0x5a3220, hairStyle: 'pony', eyes: 0x4a6a3a, top: 0x5a86a0, topStyle: 'hoodie', pants: 0x3a4a6a, shoes: 0xe0ddd5, shoeStyle: 'sneaker', sole: 0xd8d4cc, scale: .95, headScale: 1.03 }, name: 'Ana', role: 'médica', job: 'medic', kind: 'mich', outfit: { top: 0xd8dde0, accent: 0x3a8a9a, bottom: 0x3a5a8a }, day: 5,
    radio: '¿Alguien me escucha? Soy Ana, soy médica. Estoy {w}, rodeada…', join: 'Ana: "Si te muerden o te hieren, ven conmigo. Tengo vendas."' },
  { id: 'lucia', look: { sex: 'f', skin: 0xc89070, hair: 0x241810, hairStyle: 'long', eyes: 0x2a1a10, top: 0xb04a72, topStyle: 'tshirt', pants: 0x6a4a8a, shoes: 0xa03040, shoeStyle: 'sneaker', sole: 0xf0f0f0, scale: .7, headScale: 1.2 }, name: 'Lucía', role: 'niña, 8 años', job: 'child', kind: 'mich', child: true, outfit: { top: 0xb04a72, accent: 0xf0c040, bottom: 0x6a4a8a }, day: 8,
    radio: '(voz de niña, llorando) …¿hola? Me llamo Lucía… estoy escondida {w}. Tengo miedo…', join: 'Lucía: "¿Aquí no entran los monstruos? …Me quedo cerca de la fogata."' },
  { id: 'tomas', look: { skin: 0xe0b090, hair: 0xb8b4ac, hairStyle: 'short', beard: 0xc8c4bc, top: 0x8a3a2e, topStyle: 'flannel', shirt: 0xd8d0c0, pants: 0x5a4a38, shoes: 0x4a3a2a, extras: ['glasses', 'cap'], capColor: 0x2e4a3a, scale: .98 }, name: 'Tomás', role: 'carpintero', job: 'wood', kind: 'rpm', outfit: { Wolf3D_Outfit_Top: 0x8a2a22, Wolf3D_Outfit_Bottom: 0x34445e, Wolf3D_Headwear: 0x4a3a2a }, day: 10,
    radio: 'Soy Tomás, carpintero. Estoy {w}. Si me sacan de aquí les corto toda la leña que quieran.', join: 'Tomás: "Dame un hacha y no les faltará leña."' },
  { id: 'elena', look: { sex: 'f', skin: 0xb88060, hair: 0x3a2618, hairStyle: 'long', eyes: 0x3a2a1a, top: 0x5e6e3a, topStyle: 'flannel', shirt: 0xd8cfb8, pants: 0x6a4e34, shoes: 0x4a3524, scale: .96, headScale: 1.02 }, name: 'Elena', role: 'agricultora', job: 'cook', kind: 'mich', outfit: { top: 0x5e6e3a, accent: 0xc89a40, bottom: 0x6a4e34 }, day: 13,
    radio: 'Me llamo Elena. Tenía una granja… ahora estoy sola {w}. Sé cultivar y cocinar.', join: 'Elena: "Con unas semillas armo un huerto. Comida no nos va a faltar."' },
  { id: 'diego', look: { skin: 0xc49070, hair: 0x2a1c12, hairStyle: 'short', top: 0x2a6ab0, topStyle: 'tshirt', pants: 0x4a4a52, shoes: 0xd0d0d0, shoeStyle: 'sneaker', sole: 0xf0f0f0, scale: .6, headScale: 1.24 }, name: 'Diego', role: 'niño, 6 años', job: 'child', kind: 'rpm', child: true, scale: .56, outfit: { Wolf3D_Outfit_Top: 0x2a6ab0, Wolf3D_Outfit_Bottom: 0x4a4a52, Wolf3D_Outfit_Footwear: 0xd0d0d0, Wolf3D_Headwear: 0x2a1c12 }, day: 16,
    radio: '(se oye a un niño) …mi mamá no regresó… estoy {w}…', join: 'Diego: "¿Puedo dormir con Lucía? …¿tienen algo de comer?"' },
  { id: 'marcos', look: { skin: 0xc08a6a, hair: 0x1a120c, hairStyle: 'buzz', beard: 0x2a1c12, top: 0x50585e, topStyle: 'jacket', shirt: 0x2e3238, pants: 0x2a2e36, shoes: 0x2a2420, extras: ['cap', 'gloves', 'cargo'], capColor: 0x8a6a20 }, name: 'Marcos', role: 'mecánico', job: 'wood', kind: 'rpm', outfit: { Wolf3D_Outfit_Top: 0x50585e, Wolf3D_Outfit_Bottom: 0x2a2e36, Wolf3D_Headwear: 0x8a6a20 }, skin: 0xc08a6a, day: 19,
    radio: 'Habla Marcos, mecánico. Estoy {w}. Si alguien tiene un refugio, sé arreglar lo que sea.', join: 'Marcos: "Ese camión del ejército… a lo mejor lo hago andar algún día."' },
  { id: 'sofia', look: { sex: 'f', skin: 0xa87050, hair: 0x141010, hairStyle: 'pony', eyes: 0x2a1a10, top: 0x3a3e44, topStyle: 'jacket', shirt: 0x2a2c30, pants: 0x2a3a5a, shoes: 0x2a2420, extras: ['vest', 'gloves'], vestColor: 0xb8861e, scale: .97, headScale: 1.02 }, name: 'Sofía', role: 'exbombera', job: 'guard', kind: 'mich', outfit: { top: 0x3a3e44, accent: 0xe0a020, bottom: 0x2a3a5a }, day: 23,
    radio: 'Aquí Sofía, era bombera. Estoy {w}. Puedo ayudar a defender un refugio.', join: 'Sofía: "Me turno con Raúl en la guardia."' },
];
// quiénes eran antes: edad, oficio e historia (se cuenta por partes al hablar)
const BIO = {
  raul: { age: 47, perk: 'Trae más munición cuando sale a buscar', story: [
    'Raúl: "Veinte años en el ejército. Me retiré hace dos… pensé que ya había visto lo peor."',
    'Raúl: "Cuando empezó, mi unidad intentó contener el brote en la base. Duramos tres días."',
    'Raúl: "Mi hermano vivía en el norte de la ciudad. Algún día iré a buscarlo. Hoy no."'] },
  ana: { age: 34, perk: 'Los heridos se recuperan el doble de rápido', story: [
    'Ana: "Trabajaba en urgencias del hospital central. Turnos de treinta horas."',
    'Ana: "Los primeros mordidos llegaron con fiebre. Nadie sabía qué era. Yo les tomé la temperatura…"',
    'Ana: "Me encerré en la farmacia dos semanas. Por eso sé qué medicinas sirven y cuáles no."'] },
  lucia: { age: 8, perk: 'Levanta el ánimo de los demás', story: [
    'Lucía: "Me gusta dibujar. Dibujé la fogata y a todos. Tú eres el de la mochila."',
    'Lucía: "Mi papá me dijo que me escondiera en el clóset y no saliera. Esperé mucho."',
    'Lucía: "Ya no lloro de noche. Bueno… a veces. Ana dice que está bien llorar."'] },
  tomas: { age: 52, perk: 'Repara la cerca él solo con la leña de la pila', story: [
    'Tomás: "Tenía un taller de muebles. Mesas, sillas, cunas… treinta años de oficio."',
    'Tomás: "Atranqué mi taller con mis propias puertas. Aguantó un mes."',
    'Tomás: "Mi esposa se fue antes de todo esto, por una enfermedad. Hoy casi me alegro de que no lo viera."'] },
  elena: { age: 41, perk: 'Cocina para todos y a veces deja latas en la mesa', story: [
    'Elena: "Teníamos maíz, frijol y unas gallinas al sur del río. Vida tranquila."',
    'Elena: "Los infectados llegaron siguiendo la carretera. Escapé en la camioneta y se acabó la gasolina."',
    'Elena: "Guardé semillas en los bolsillos. Mientras haya tierra, hay comida."'] },
  diego: { age: 6, perk: 'Levanta el ánimo de los demás', story: [
    'Diego: "Tengo seis. Bueno, casi siete. ¿Aquí hay pastel en los cumpleaños?"',
    'Diego: "Mi mamá fue por agua y me dijo que contara hasta mil. Conté muchas veces."',
    'Diego: "Cuando sea grande voy a ser como Raúl. O como tú."'] },
  marcos: { age: 38, perk: 'Refuerza la cerca: los zombies la dañan menos', story: [
    'Marcos: "Taller mecánico en la avenida. Arreglaba de todo: autos, motos, bombas de agua."',
    'Marcos: "Vi el embotellamiento desde la azotea. La gente dejaba los autos con el motor prendido."',
    'Marcos: "Si consigo piezas, ese camión del ejército vuelve a andar. Y entonces podemos irnos lejos."'] },
  sofia: { age: 36, perk: 'Cuida la fogata: la leña rinde más', story: [
    'Sofía: "Bombera doce años. Sé apagar incendios… y prender los que hagan falta."',
    'Sofía: "Mi estación quedó junto al aeropuerto. Ayudamos a evacuar hasta que ya no hubo a quién."',
    'Sofía: "Perdí a mi equipo en una noche. No pienso perder a este."'] },
};
const TALK = {
  raul: ['Raúl: "Toma 30 balas. No las desperdicies."', 'Raúl: "No me queda más por ahora. Sal a buscar."'],
  ana: ['Ana: "Quédate quieto… listo, te curé las heridas."', 'Ana: "Ya te revisé. Vuelve más tarde."'],
  elena: ['Elena: "Te guardé un plato de comida. Llévatelo."', 'Elena: "Todavía no hay nada listo, vuelve en unas horas."'],
  tomas: ['Tomás: "Hay {p} de leña en la pila."'], marcos: ['Marcos: "Hay {p} de leña en la pila. Yo sigo talando."'],
  sofia: ['Sofía: "Todo tranquilo en la cerca. Por ahora."'],
  lucia: ['Lucía: "Diego dice que tú eres el más valiente."', 'Lucía: "¿Cuándo va a volver todo a como era antes?"', 'Lucía: "Ana me enseñó a poner vendas."'],
  diego: ['Diego: "¡Mira, junté piedras para la fogata!"', 'Diego: "Tomás dice que cuando sea grande me enseña a usar el hacha."', 'Diego: "No me gusta la noche…"'],
};

// ---------------------------------------------------------------- estado de la partida
const C = { stage: 0, wood: 0, pile: 0, fuel: 0, fire: false, lit: false, fence: [false, false, false, false], next: 0, lastRescue: -1e9, pending: null, arrivalAt: null, talkNext: {},
  fhp: [100, 100, 100, 100], hordeAt: null, hordeOn: false, hordeEnd: 0, stash: { can: 0, water: 0, ammo: 0, med: 0 }, eventAt: null, turn: null, lost: [], cookAt: 0 };
const S = []; // sobrevivientes en el mundo
export const state = C, survivors = S;
export const homeCount = () => S.filter(s => s.state === 'home').length;

// ---------------------------------------------------------------- utilidades de huesos y poses
const wp = o => o.getWorldPosition(new THREE.Vector3());
const UP = new THREE.Vector3(0, 1, 0), DN = new THREE.Vector3(0, -1, 0);
function aimB(bone, child, dir, w) {
  if (!bone || !child || w <= 0) return;
  bone.updateMatrixWorld(true);
  const cur = wp(child).sub(wp(bone)).normalize();
  const dq = new THREE.Quaternion().setFromUnitVectors(cur, dir.clone().normalize());
  if (w < 1) dq.slerp(new THREE.Quaternion(), 1 - w);
  const q = bone.getWorldQuaternion(new THREE.Quaternion()), pq = bone.parent.getWorldQuaternion(new THREE.Quaternion());
  bone.quaternion.copy(pq.invert().multiply(dq.multiply(q))); bone.updateMatrixWorld(true);
}
const V = (f, a, L, b, c) => f.clone().multiplyScalar(a).addScaledVector(L, b).addScaledVector(UP, c);
// Poses de trabajo sobre la animación base. heading = hacia dónde mira el cuerpo.
// Devuelve cuánto hay que bajar/subir el cuerpo para que los pies sigan en el suelo.
export function applyPose(B, mode, t, heading, root, w = 1) {
  if (!B.la || w <= 0) return 0;
  root.updateMatrixWorld(true);
  const f = new THREE.Vector3(Math.sin(heading), 0, Math.cos(heading)), L = new THREE.Vector3(Math.cos(heading), 0, -Math.sin(heading));
  const foot0 = Math.min(wp(B.lft).y, wp(B.rft).y);
  const crouch = mode === 'dig' || mode === 'build' || mode === 'tend' || mode === 'fire';
  if (crouch) {
    aimB(B.lu, B.ll, V(f, 1.1, L, .2, -.5), w); aimB(B.ll, B.lft, V(f, -.5, L, 0, -1), w);
    aimB(B.ru, B.rl, V(f, .7, L, -.2, -1), w); aimB(B.rl, B.rft, V(f, -.7, L, 0, -1), w);
    if (B.sp) { B.sp.rotateX(.5 * w); B.sp.updateMatrixWorld(true); }
  }
  if (mode === 'sit') {
    aimB(B.lu, B.ll, V(f, 1, L, .12, -.08), w); aimB(B.ll, B.lft, V(f, .12, L, 0, -1), w);
    aimB(B.ru, B.rl, V(f, 1, L, -.12, -.08), w); aimB(B.rl, B.rft, V(f, .12, L, 0, -1), w);
    // codos sobre las rodillas, manos al frente (calentándose en la fogata)
    aimB(B.la, B.lf, V(f, .7, L, .25, -.7), w); aimB(B.lf, B.lh, V(f, 1, L, -.35, .1), w);
    aimB(B.ra, B.rf, V(f, .7, L, -.25, -.7), w); aimB(B.rf, B.rh, V(f, 1, L, .35, .1), w);
    if (B.sp) { B.sp.rotateX(.25 * w); B.sp.updateMatrixWorld(true); }
  }
  if (mode === 'chop') {
    // hachazo: sube por encima del hombro derecho y baja con fuerza
    const ph = (t * .75) % 1, up = ph < .62 ? ph / .62 : 1 - (ph - .62) / .38 * 1.0, k = up * up * (3 - 2 * up);
    const high = V(f, -.15, L, -.45, 1), low = V(f, 1, L, -.12, -.12);
    const dir = low.clone().lerp(high, k);
    aimB(B.ra, B.rf, dir.clone().addScaledVector(L, -.25), w); aimB(B.rf, B.rh, dir, w);
    aimB(B.la, B.lf, dir.clone().addScaledVector(L, .35), w); aimB(B.lf, B.lh, dir.clone().addScaledVector(L, -.25), w);
    if (B.sp) { B.sp.rotateX((.35 - k * .45) * w); B.sp.rotateY(k * .35 * w); B.sp.updateMatrixWorld(true); }
  }
  if (mode === 'dig') {
    // levantar escombros: brazos bajan, agarran y suben
    const k = Math.sin(t * 3.2) * .5 + .5;
    for (const [ua, fa, hd, s] of [[B.la, B.lf, B.lh, 1], [B.ra, B.rf, B.rh, -1]]) { aimB(ua, fa, V(f, .6, L, s * .25, -1 + k * .8), w); aimB(fa, hd, V(f, 1, L, s * -.1, -.6 + k * .9), w); }
  }
  if (mode === 'build') {
    // martillar: brazo derecho golpea, el izquierdo sostiene
    const k = Math.max(0, Math.sin(t * 9));
    aimB(B.la, B.lf, V(f, .9, L, .2, -.6), w); aimB(B.lf, B.lh, V(f, 1, L, -.3, -.2), w);
    aimB(B.ra, B.rf, V(f, .8, L, -.3, -.4 + k * .5), w); aimB(B.rf, B.rh, V(f, .6, L, 0, -.8 + k * 1.6), w);
  }
  if (mode === 'tend' || mode === 'fire') {
    const k = Math.sin(t * 2) * .15;
    for (const [ua, fa, hd, s] of [[B.la, B.lf, B.lh, 1], [B.ra, B.rf, B.rh, -1]]) { aimB(ua, fa, V(f, .8, L, s * .2, -.75 + k), w); aimB(fa, hd, V(f, 1, L, s * -.25, -.35 - k), w); }
  }
  if (mode === 'aim') {
    // rifle al hombro: brazo derecho al frente, el izquierdo sostiene el cañón
    aimB(B.ra, B.rf, V(f, 1, L, -.2, -.1), w); aimB(B.rf, B.rh, V(f, 1, L, .3, .05), w);
    aimB(B.la, B.lf, V(f, .9, L, .3, -.3), w); aimB(B.lf, B.lh, V(f, 1, L, -.5, .08), w);
  }
  if (mode === 'wave') {
    const k = Math.sin(t * 9) * .35;
    aimB(B.ra, B.rf, V(f, .2, L, -.6, 1), w); aimB(B.rf, B.rh, V(f, .15, L, -.25 + k, 1), w);
    if (B.head) { B.head.rotateX(-.15 * w); B.head.updateMatrixWorld(true); }
  }
  if (crouch || mode === 'sit') { root.updateMatrixWorld(true); const foot1 = Math.min(wp(B.lft).y, wp(B.rft).y); return (foot0 - foot1) * (mode === 'sit' ? 0 : 1); }
  return 0;
}
// hacha o martillo en la mano derecha, a lo largo del antebrazo
const toolGeo = {
  axe: (() => { const h = new THREE.CylinderGeometry(.022, .026, .75, 6).translate(0, .3, 0); const b = new THREE.BoxGeometry(.04, .13, .2).translate(0, .62, .07); return [h, b]; })(),
  rifle: (() => { const h = new THREE.BoxGeometry(.05, .3, .1).translate(0, -.12, 0); const b = new THREE.BoxGeometry(.05, .75, .07).translate(0, .3, 0); return [h, b]; })(),
  hammer: (() => { const h = new THREE.CylinderGeometry(.018, .02, .34, 6).translate(0, .12, 0); const b = new THREE.BoxGeometry(.05, .05, .15).translate(0, .28, 0); return [h, b]; })(),
};
const handleM = new THREE.MeshStandardMaterial({ color: 0x6a4a2a, roughness: .8 }), steelM = new THREE.MeshStandardMaterial({ color: 0x8a8e92, roughness: .35, metalness: .8 });
export function makeTool(kind) { const g = new THREE.Group(); const [h, b] = toolGeo[kind]; g.add(new THREE.Mesh(h, kind === 'rifle' ? gunM : handleM), new THREE.Mesh(b, kind === 'rifle' ? gunM : steelM)); g.children.forEach(m => m.castShadow = true); g.visible = false; scene.add(g); return g; }
const gunM = new THREE.MeshStandardMaterial({ color: 0x1a1b1c, roughness: .5, metalness: .6 });
const _q1 = new THREE.Quaternion();
export function holdTool(tool, B, show) {
  tool.visible = !!show; if (!show || !B.rh) return;
  const h = wp(B.rh), e = wp(B.rf); const d = h.clone().sub(e).normalize();
  tool.position.copy(h); tool.quaternion.setFromUnitVectors(UP, d);
}

// ---------------------------------------------------------------- árboles: caen al talarlos y queda el tocón
let stumps, stumpN = 0; const falling = [];
function addStump(x, y, z, s) { if (stumpN >= 1500) return; const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, rnd() * 6, 0)), new THREE.Vector3(s, s, s)); stumps.setMatrixAt(stumpN++, m); stumps.count = stumpN; stumps.instanceMatrix.needsUpdate = true; stumps.computeBoundingSphere(); }
export function fellTree(t, fromX, fromZ) {
  if (!t || t.down) return; t.down = true; t.hide();
  addStump(t.x, t.y - .05, t.z, t.s);
  const base = new THREE.Vector3(t.x, t.y, t.z);
  let dx = t.x - fromX, dz = t.z - fromZ; const dl = Math.hypot(dx, dz) || 1; dx /= dl; dz /= dl;
  const pivot = new THREE.Group(); pivot.position.copy(base); scene.add(pivot);
  t.fall.geos.forEach((g, i) => {
    let m = t.fall.mats[i]; if (i === 1 && t.fall.color) { m = m.clone(); m.color = t.fall.color.clone().multiply(m.color); }
    const me = new THREE.Mesh(g, m); me.applyMatrix4(t.fall.matrix); me.position.sub(base); me.castShadow = true; pivot.add(me);
  });
  falling.push({ pivot, axis: new THREE.Vector3(dz, 0, -dx), a: .02, w: 0, t: 0, own: t.fall.color ? pivot.children[1]?.material : null });
  A.treeFall(base); 
}
function updateFalling(dt) {
  for (let i = falling.length - 1; i >= 0; i--) {
    const f = falling[i]; f.t += dt;
    if (f.a < 1.5) { f.w += dt * 4.2 * Math.sin(f.a + .1); f.a = Math.min(1.5, f.a + f.w * dt); if (f.a >= 1.5) f.w = 0; }
    f.pivot.quaternion.setFromAxisAngle(f.axis, f.a);
    if (f.t > 9) f.pivot.position.y -= dt * .4;
    if (f.t > 12) { scene.remove(f.pivot); f.own?.dispose(); falling.splice(i, 1); }
  }
}

// ---------------------------------------------------------------- inicio
export function initColony(sc, a) {
  scene = sc; api = a;
  stumps = new THREE.InstancedMesh(new THREE.CylinderGeometry(.24, .32, .45, 7).translate(0, .2, 0), new THREE.MeshStandardMaterial({ color: 0x6a5034, roughness: .9 }), 1500);
  stumps.count = 0; for (let i = 0; i < 1500; i++) stumps.setMatrixAt(i, new THREE.Matrix4().makeScale(0, 0, 0)); stumps.castShadow = stumps.receiveShadow = true; stumps.frustumCulled = false; scene.add(stumps);
  HOOKS.fence = fenceHit;
  syncWorld();
}
// partida nueva: la plaza tiene algunos infectados entre los escombros
export function newGame() {
  for (const [ox, oz] of [[-16, -12], [14, -20], [22, 10], [-24, 22], [-30, -10]]) spawnZombie(SAFE.x + ox + R(-2, 2), SAFE.z + oz + R(-2, 2));
  C.arrivalAt = arrivalTime(0);
}
function arrivalTime(i) { const d = ROSTER[i]; if (!d) return Infinity; return Math.max((d.day - 1) * DAY + 8 * 60 + Math.floor(rnd() * 8) * 60, C.lastRescue + 2 * DAY); }

// lo que se ve en la plaza según el avance
function syncWorld() {
  SAFE.active = C.fire; SAFE.fenced = C.fence.every(Boolean);
  SZ.setFire(C.fire); SZ.setBenches(C.lit);
  C.fence.forEach((on, i) => SZ.setFence(i, on));
  const home = S.filter(s => s.state === 'home');
  SZ.setSupplies(SAFE.fenced || home.length >= 2);
  SZ.setGarden(home.some(s => s.def.id === 'elena'));
  SZ.setWood(C.pile);
}

// ---------------------------------------------------------------- objetivo en pantalla
const inPlaza = (x, z, m = 0) => Math.abs(x - SAFE.x) < SAFE.r + m && Math.abs(z - SAFE.z) < SAFE.r + m;
export function zombiesInPlaza() { let n = 0; for (const z of zombies) if (z.alive && inPlaza(z.obj.position.x, z.obj.position.z, -1)) n++; return n; }
export function objective() {
  const debrisLeft = SZ.debris.filter(d => !d.removed).length;
  let title = 'UN LUGAR SEGURO', lines = [];
  if (C.stage === 0) { const zn = zombiesInPlaza(); lines.push(`${zn ? '◻' : '☑'} Elimina a los zombies de la plaza${zn ? ` (${zn})` : ''}`, `${debrisLeft ? '◻' : '☑'} Retira los escombros (${6 - debrisLeft}/6)`); }
  else if (C.stage === 1) lines.push(`${C.wood >= FIRE_COST ? '☑' : '◻'} Tala árboles: leña ${Math.min(C.wood, FIRE_COST)}/${FIRE_COST}`, '◻ Enciende la fogata en el centro');
  else if (C.stage === 2) lines.push(`◻ Levanta la cerca: ${C.fence.filter(Boolean).length}/4 lados (${FENCE_COST} de leña c/u)`);
  else { title = 'ZONA SEGURA'; lines.push('Mantén la fogata encendida'); }
  if (C.stage >= 2 && !C.fire) lines.unshift('⚠ La fogata se apagó: reenciéndela (1 leña)');
  else if (C.fire && C.fuel < 120) lines.unshift('⚠ La fogata se está apagando: échale leña');
  if (C.hordeOn) lines.unshift('⚠ ¡Una horda ataca la zona segura!');
  C.fence.forEach((on, i) => { if (on && C.fhp[i] < 70) lines.push(`◻ Repara la cerca del lado ${SZ.fence[i].name} (${Math.round(C.fhp[i])}%)`); });
  const st = C.stash; if (st.can + st.water + st.med + st.ammo) lines.push('➜ Hay provisiones en la mesa');
  for (const o of S) if (o.state === 'away') lines.push(`· ${o.def.name} salió a buscar recursos`);
  if (C.pending) { const p = C.pending; lines.push(p.state === 'pending' ? `➜ Rescata a ${p.def.name} (marca amarilla)` : `➜ Lleva a ${p.def.name} a la plaza`); }
  return { title, lines, wood: C.wood, pile: C.pile, fuelH: C.fire ? Math.ceil(C.fuel / 60) : 0 };
}
export function markers() {
  const out = []; if (C.pending) out.push({ x: C.pending.obj.position.x, z: C.pending.obj.position.z, kind: C.pending.state === 'pending' ? 'help' : 'follow' });
  if (C.stage < 3) out.push({ x: SAFE.x, z: SAFE.z, kind: 'goal' });
  return out;
}

// ---------------------------------------------------------------- acciones del jugador (USAR)
// devuelve { label, work: {kind, dur, done} } o { label, now() } o { label, info }
export function usable(p) {
  // sobrevivientes
  for (const s of S) {
    if (s.hidden) continue; const d = Math.hypot(s.obj.position.x - p.x, s.obj.position.z - p.z);
    if (d < 2.5) {
      if (s.state === 'pending') return { label: `Hablar con ${s.def.name}`, now: () => rescue(s) };
      if (s.state === 'follow') return { label: `${s.def.name} te sigue`, info: `${s.def.name}: "Vamos, te sigo. Llévame a un lugar seguro."` };
      if (s.state === 'away') continue;
      return { label: `Hablar con ${s.def.name} (${s.def.role})`, now: () => api.talk ? api.talk(() => talkMenu(s)) : talk(s) };
    }
  }
  const dF = Math.hypot(p.x - SZ.fireSpot.x, p.z - SZ.fireSpot.z);
  if (dF < 2.6 && C.stage >= 1) {
    if (!C.fire) { const cost = C.lit ? 1 : FIRE_COST; return C.wood >= cost ? { label: `Encender la fogata (${cost} de leña)`, work: { kind: 'fire', dur: 3, done: () => lightFire(cost) } } : { label: `Necesitas ${cost} de leña para la fogata`, info: `Tala árboles para conseguir leña (tienes ${C.wood}).` }; }
    if (C.wood > 0 && C.fuel < DAY - LOG_FUEL) return { label: `Echar leña a la fogata (+4 h)`, work: { kind: 'fire', dur: 1.2, done: () => { C.wood--; C.fuel += LOG_FUEL; A.fireStart(); api.toast(`La fogata tiene leña para ${Math.ceil(C.fuel / 60)} horas`); } } };
  }
  // pila de leña del refugio
  if ((C.pile > 0 || C.lit && C.wood > 0) && Math.hypot(Math.max(0, Math.abs(p.x - SZ.woodpile.x) - .7), Math.max(0, Math.abs(p.z - SZ.woodpile.z + .55) - .7)) < 1.4) { const m = menuPila(); return m.opts.length > 1 ? { label: `Pila de leña (${C.pile})`, now: () => api.talk(menuPila) } : { label: m.opts[0].una, now: m.opts[0].act }; }
  // leña apilada junto a las cabañas
  const lc = T.lenaCerca(p); if (lc) return C.wood >= WOOD_MAX ? { label: 'Ya no puedes cargar más leña', info: `Llevas ${C.wood} de leña: úsala o déjala en la pila.` } : { label: `Tomar leña (+${Math.min(lc.n, WOOD_MAX - C.wood)})`, now: () => { const n = Math.min(lc.n, WOOD_MAX - C.wood); if (n <= 0 || !lc.toma(n)) return; C.wood += n; A.pickup(); api.toast(`+${n} de leña (llevas ${C.wood})`); checkStage(); } };
  // provisiones que trajeron los que salieron a buscar
  const st = C.stash, nSt = st.can + st.water + st.med + (st.ammo ? 1 : 0);
  if (nSt && Math.hypot(p.x - SZ.table.x, p.z - SZ.table.z) < 2.4) return { label: `Tomar provisiones (${stashText()})`, now: () => {
    const P = api.player; P.inv.can += st.can; P.inv.water += st.water; P.inv.med += st.med; P.reserve += st.ammo; api.toast(`Tomaste: ${stashText()}`, 3); A.pickup(); C.stash = { can: 0, water: 0, ammo: 0, med: 0 }; } };
  // reparar la cerca dañada
  for (let i = 0; i < 4; i++) {
    if (!C.fence[i] || C.fhp[i] >= 99) continue; const f = SZ.fence[i];
    const along = f.out.x ? Math.abs(p.z - SAFE.z) : Math.abs(p.x - SAFE.x), across = f.out.x ? (p.x - SAFE.x) * f.out.x : (p.z - SAFE.z) * f.out.z;
    if (along < SAFE.r && across > SAFE.r - 6 && across < SAFE.r + 3) return C.wood >= 1 ? { label: `Reparar la cerca del lado ${f.name} (${Math.round(C.fhp[i])}%, 1 de leña)`, work: { kind: 'build', dur: 4, done: () => { C.wood--; C.fhp[i] = 100; api.toast(`Cerca del lado ${f.name} reparada`); } } } : { label: `Cerca del lado ${f.name} al ${Math.round(C.fhp[i])}%: necesitas 1 de leña`, info: 'Tala un árbol para conseguir leña y repararla.' };
  }
  // escombros
  for (let i = 0; i < SZ.debris.length; i++) { const d = SZ.debris[i]; if (!d.removed && Math.hypot(Math.max(0, Math.abs(d.x - p.x) - 1.75), Math.max(0, Math.abs(d.z - p.z) - 1.75)) < 1.1) return { label: 'Retirar escombros', work: { kind: 'dig', dur: 3.5, done: () => { SZ.removeDebris(i); A.scrape(); if (C.wood < WOOD_MAX) { C.wood++; api.toast(`+1 de leña (llevas ${C.wood})`); } checkStage(); } } }; }
  // cerca
  if (C.stage >= 2) for (let i = 0; i < 4; i++) {
    if (C.fence[i]) continue; const f = SZ.fence[i];
    const along = f.out.x ? Math.abs(p.z - SAFE.z) : Math.abs(p.x - SAFE.x), across = f.out.x ? (p.x - SAFE.x) * f.out.x : (p.z - SAFE.z) * f.out.z;
    if (along < SAFE.r && across > SAFE.r - 6 && across < SAFE.r + 3) return C.wood >= FENCE_COST ? { label: `Levantar la cerca del lado ${f.name} (${FENCE_COST} de leña)`, work: { kind: 'build', dur: 6, done: () => buildFence(i) } } : { label: `Cerca del lado ${f.name}: necesitas ${FENCE_COST} de leña`, info: `Tienes ${C.wood} de leña. Tala árboles cerca de la plaza.` };
  }
  // árboles
  const t = nearestTree(p.x, p.z, 2.3);
  if (t) return C.wood >= WOOD_MAX ? { label: 'Ya no puedes cargar más leña', info: `Llevas ${C.wood} de leña: úsala o déjala en la pila.` } : { label: 'Talar el árbol (+3 de leña)', work: { kind: 'chop', dur: 5.5, tree: t, done: () => { if (t.down) return; fellTree(t, p.x, p.z); C.wood = Math.min(WOOD_MAX, C.wood + 3); api.toast(`+3 de leña (llevas ${C.wood})`); noise(new THREE.Vector3(t.x, 1, t.z), 40); checkStage(); } } };
  return null;
}
const cabe = () => Math.max(0, Math.min(C.pile, WOOD_MAX - C.wood));
function menuPila() {
  const opts = [], n = cabe();
  if (n) opts.push({ label: `Tomar ${n} de leña`, una: `Tomar leña de la pila (${n})`, close: true, act: () => { const k = cabe(); if (!k) return; C.pile -= k; C.wood += k; SZ.setWood(C.pile); A.pickup(); api.toast(`Tomaste ${k} de leña. En la pila quedan ${C.pile}.`); } });
  if (C.wood) opts.push({ label: `Dejar mis ${C.wood} de leña`, una: `Dejar tu leña en la pila (${C.wood})`, close: true, act: () => { const k = C.wood; if (!k) return; C.pile += k; C.wood = 0; SZ.setWood(C.pile); A.pickup(); api.toast(`Dejaste ${k} de leña. En la pila hay ${C.pile}.`); } });
  if (!opts.length) opts.push({ label: 'Ya no puedes cargar más leña', una: 'Ya no puedes cargar más leña', close: true, act: () => {} });
  return { name: 'Pila de leña', role: `Hay ${C.pile} · llevas ${C.wood} de ${WOOD_MAX}`, line: '¿Qué quieres hacer?', opts, bye: 'Cerrar' };
}
function lightFire(cost) {
  C.wood -= cost; C.fire = true; C.fuel = cost === FIRE_COST ? 3 * LOG_FUEL : LOG_FUEL; const first = !C.lit; C.lit = true; A.fireStart();
  if (first) { C.stage = 2; api.toast('La fogata está encendida. La plaza ya es una zona segura: aquí no aparecen zombies. Ahora levanta la cerca.', 6); }
  else api.toast('Volviste a encender la fogata.');
  syncWorld();
}
function buildFence(i) {
  C.wood -= FENCE_COST; C.fence[i] = true; C.fhp[i] = 100; syncWorld();
  const n = C.fence.filter(Boolean).length;
  if (n === 4) { C.stage = 3; api.toast('¡La cerca está completa! Los zombies ya no pueden entrar a la zona segura.', 6); }
  else api.toast(`Cerca del lado ${SZ.fence[i].name} terminada (${n}/4)`);
}
function checkStage() {
  if (C.stage === 0 && SZ.debris.every(d => d.removed) && zombiesInPlaza() === 0) { C.stage = 1; api.toast('Plaza despejada. Ahora consigue leña talando árboles y enciende la fogata.', 5); }
}
function talk(s) {
  const id = s.def.id, L = TALK[id] || ['…'], m = api.minutes();
  if (id === 'raul' || id === 'ana' || id === 'elena') {
    if ((C.talkNext[id] || 0) > m) return api.toast(L[1], 3);
    const sv0 = S.find(o => o.def.id === id); C.talkNext[id] = m + (id === 'elena' ? 360 : 120) * (sv0 && moodOf(sv0) < 30 ? 2 : sv0 && moodOf(sv0) >= 75 ? .75 : 1);
    if (id === 'raul') { api.player.reserve += 30; A.reloadSound(); }
    if (id === 'ana') { api.player.hp = 100; A.bandage(); }
    if (id === 'elena') { api.player.inv.can++; A.pickup(); }
    return api.toast(L[0], 3.2);
  }
  api.toast(L[Math.floor(rnd() * L.length)].replace('{p}', C.pile), 3.2);
}

// ---------------------------------------------------------------- conversación (menú)
function stashText() { const st = C.stash, o = []; if (st.can) o.push(`${st.can} ${st.can === 1 ? 'lata' : 'latas'}`); if (st.water) o.push(`${st.water} agua`); if (st.med) o.push(`${st.med} ${st.med === 1 ? 'botiquín' : 'botiquines'}`); if (st.ammo) o.push(`${st.ammo} balas`); return o.join(', ') || 'nada'; }
const hrsLeft = until => { const h = Math.max(1, Math.ceil((until - api.minutes()) / 60)); return h === 1 ? '1 hora' : `${h} horas`; };
const SERVICE = { raul: { label: 'Pedir munición', cd: 120 }, ana: { label: 'Pedir que te cure', cd: 120 }, elena: { label: 'Pedir comida', cd: 360 } };
const CHAT = {
  raul: ['Raúl: "De noche se oyen más. Si vienen en grupo, apunta a la cabeza."', 'Raúl: "Los de la base eran soldados. Aguantan más tiros, ten cuidado allá."'],
  ana: ['Ana: "Duerme cuando puedas. El cansancio mata tanto como ellos."', 'Ana: "Si alguien vuelve herido, tráemelo."'],
  elena: ['Elena: "Cuando llueve se ponen raros. A veces corren, a veces se quedan quietos."', 'Elena: "Con más semillas podría plantar maíz."'],
  tomas: ['Tomás: "Hay {p} de leña en la pila."', 'Tomás: "Esa cerca aguanta, pero hay que repararla después de cada ataque."'],
  marcos: ['Marcos: "Hay {p} de leña en la pila."', 'Marcos: "En la carretera hay una fila de autos que nunca salió. Algo útil habrá."'],
  sofia: ['Sofía: "Vi gente armada en las afueras. No todos los vivos son amigos."', 'Sofía: "Todo tranquilo en la cerca. Por ahora."'],
};
function talkMenu(s) {
  const id = s.def.id, m = api.minutes(), kid = !!s.def.child, hurt = (s.hurtUntil || 0) > m, bio = BIO[id], mood = moodOf(s);
  const opts = []; const L = TALK[id] || ['…'];
  let line = hurt ? `${s.def.name}: "Me lastimé allá afuera… necesito descansar unas horas."` : mood < 30 ? `${s.def.name}: "${kid ? 'Tengo miedo… ¿y si vienen otra vez?' : 'No sé cuánto más vamos a aguantar así.'}"` : (CHAT[id] || L)[Math.floor(rnd() * (CHAT[id] || L).length)].replace('{p}', C.pile);
  const sv = SERVICE[id];
  if (sv) { const wait = (C.talkNext[id] || 0) > m; opts.push({ label: sv.label, sub: hurt ? 'Está herido' : wait ? `Vuelve en ${hrsLeft(C.talkNext[id])}` : null, disabled: hurt || wait, act: () => { talk(s); return L[0]; } }); }
  if (!kid) {
    const out = S.filter(o => o.state === 'away').length, sad = mood < 25;
    opts.push({ label: 'Mandar a buscar recursos', sub: hurt ? 'Está herido' : sad ? 'No tiene ánimo para salir' : out >= 2 ? 'Ya hay dos afuera' : 'Regresa en 6 a 10 horas · puede volver herido', disabled: hurt || sad || out >= 2, close: true, act: () => sendOut(s) });
  }
  const cans = api.player.inv.can | 0;
  opts.push({ label: 'Darle una lata de comida', sub: cans ? `Te ${cans === 1 ? 'queda 1' : `quedan ${cans}`} · le levanta el ánimo` : 'No tienes latas', disabled: !cans, act: () => { api.player.inv.can--; addMood(s, kid ? 20 : 15); A.eat(); return `${s.def.name}: "${kid ? '¡Gracias! …¿Me puedo comer todo?' : 'Gracias. Hacía días que no comía bien.'}"`; } });
  if (bio) { const st = s.story | 0, done = st >= bio.story.length; opts.push({ label: done ? 'Su historia' : st ? 'Seguir escuchando su historia' : 'Conocer su historia', sub: done ? 'Ya te lo contó todo' : `${st + 1} de ${bio.story.length}`, disabled: done, act: () => { s.story = st + 1; addMood(s, 3); return bio.story[st]; } }); }
  if (bio) opts.push({ label: '¿En qué nos ayudas?', act: () => `${s.def.name}: ${bio.perk.charAt(0).toLowerCase() + bio.perk.slice(1)}.` });
  opts.push({ label: '¿Cómo va todo?', act: () => statusLine(s) });
  const role = s.def.role + (bio && !kid ? ` · ${bio.age} años` : '') + ` · ánimo: ${moodWord(mood)}` + (hurt ? ' · herido' : '');
  return { name: s.def.name, role, line, opts };
}
function statusLine(s) {
  const weak = C.fence.map((on, i) => on && C.fhp[i] < 60 ? SZ.fence[i].name : null).filter(Boolean);
  const away = S.filter(o => o.state === 'away').map(o => o.def.name);
  const bits = [`${s.def.name}: "Hay ${C.pile} de leña en la pila`];
  if (C.fire) bits.push(`la fogata aguanta ${Math.ceil(C.fuel / 60)} h`);
  if (weak.length) bits.push(`la cerca del lado ${weak.join(' y ')} está dañada`);
  if (away.length) bits.push(`${away.join(' y ')} ${away.length > 1 ? 'salieron' : 'salió'} a buscar cosas`);
  return bits.join(', ') + '."';
}
function sendOut(s) {
  const m = api.minutes(); s.state = 'away'; s.task = null; for (const q of SZ.seats) if (q.used === s) q.used = null;
  const p = s.obj.position; let g = SZ.fence[0].gate, best = 1e9; for (const f of SZ.fence) { const d = Math.hypot(f.gate.x - p.x, f.gate.z - p.z); if (d < best) { best = d; g = f.gate; } }
  s.away = { until: m + R(360, 600), gx: g.x, gz: g.z, out: true };
  api.toast(`${s.def.name}: "Voy a ver qué encuentro. Vuelvo antes de que oscurezca… espero."`, 3.5);
}
function comeBack(s) {
  const m = api.minutes(); const g = s.away; s.state = 'home'; s.away = null; s.hidden = false; s.obj.visible = true; s.task = null;
  s.obj.position.set(g.gx, T.walkHeight(g.gx, g.gz), g.gz);
  const id = s.def.id, k = moodOf(s) >= 75 ? 1.3 : moodOf(s) < 35 ? .7 : 1;
  const st = C.stash, got = { can: Math.floor(R(0, 3.99) * k) + (id === 'elena' ? 2 : 0), water: Math.floor(R(0, 2.99) * k), med: rnd() < (id === 'ana' ? .7 : .35) ? 1 : 0, ammo: Math.round(R(6, 36) * k * (id === 'raul' || id === 'sofia' ? 1.6 : 1)) };
  st.can += got.can; st.water += got.water; st.med += got.med; st.ammo += got.ammo; const wood = Math.floor(R(0, 3.99)); C.pile += wood; SZ.setWood(C.pile);
  const bitten = !C.turn && rnd() < .12, hurt = !bitten && rnd() < .15; if (hurt) { s.hurtUntil = m + (anaHome() ? 360 : 720); addMood(s, -10); }
  const list = [got.can && `${got.can} latas`, got.water && `${got.water} agua`, got.med && '1 botiquín', `${got.ammo} balas`, wood && `${wood} de leña`].filter(Boolean).join(', ');
  A.radio(); api.toast(`📻 ${s.def.name} volvió a la zona segura${hurt ? ' herido' : ''} con: ${list}. Está en la mesa de provisiones.`, 5.5);
  addMood(s, 4);
  if (bitten) setTimeout(() => evBitten(s), 6500);
}
const anaHome = () => S.some(o => o.def.id === 'ana' && o.state === 'home');

// ---------------------------------------------------------------- ánimo
const moodOf = s => s.mood ?? 70;
function addMood(s, n) { s.mood = clamp(moodOf(s) + n, 0, 100); }
function moodAll(n, kids = 0) { for (const o of home()) addMood(o, n + (o.def.child ? kids : 0)); }
const moodWord = v => v >= 75 ? 'animado' : v >= 45 ? 'tranquilo' : v >= 25 ? 'desanimado' : 'muy mal';
// cada hora del juego: el ánimo se mueve según cómo está el refugio, y cada oficio aporta lo suyo
function hourly(m) {
  const H = home(), kids = H.some(o => o.def.child);
  for (const o of H) {
    let d = C.fire ? .5 : -1.5; if (C.hordeOn) d -= 1; if (kids && !o.def.child) d += .3; if ((o.hurtUntil || 0) > m) d -= .4;
    if (moodOf(o) > 80 && d > 0) d *= .3; addMood(o, d);
  }
  const has = id => H.some(o => o.def.id === id && !o.isolated && (o.hurtUntil || 0) <= m);
  // Tomás repara la cerca con la leña de la pila
  if (has('tomas') && C.pile > 0) { let wi = -1; C.fhp.forEach((v, i) => { if (C.fence[i] && v < 90 && (wi < 0 || v < C.fhp[wi])) wi = i; }); if (wi >= 0) { C.fhp[wi] = Math.min(100, C.fhp[wi] + 20); C.pile--; SZ.setWood(C.pile); } }
  // Elena cocina dos veces al día y a veces deja una lata en la mesa
  if (has('elena') && m >= (C.cookAt || 0)) { C.cookAt = m + 720; moodAll(2); if (rnd() < .5) C.stash.can++; }
}

// ---------------------------------------------------------------- decisiones difíciles
function planEvent(m) { C.eventAt = m + R(1.1, 2) * DAY; }
let deciding = false;
async function decide(o) { deciding = true; try { return await api.decide(o); } finally { deciding = false; } }
function maybeEvent(m, ctx) {
  if (C.eventAt === null || C.eventAt === undefined) { planEvent(m); return; }
  if (m < C.eventAt || C.stage < 2 || C.hordeOn || deciding || !api.decide) return;
  if (ctx.hour < 9 || ctx.hour > 18) return;
  const pp = ctx.player.pos; if (Math.hypot(pp.x - SAFE.x, pp.z - SAFE.z) > SAFE.r + 20 || !ctx.player.alive) return;
  const H = home(); if (!H.length || (api.busy && api.busy())) return;
  planEvent(m);
  const pool = C.turn ? [] : ['stranger'];
  if (H.length >= 2 && C.stash.can === 0) pool.push('food', 'food');
  const ev = pool[Math.floor(rnd() * pool.length)];
  if (ev === 'stranger') evStranger(m); else if (ev === 'food') evFood();
}
async function evStranger(m) {
  A.radio();
  const ok = await decide({ title: 'Un desconocido en la cerca', body: 'Un hombre herido golpea la cerca: "¡Por favor, déjenme entrar! Me vienen siguiendo." Tiene el brazo envuelto en un trapo con sangre. Dice que se cortó con un vidrio… pero podría ser una mordida.', facts: ['Si entra y está infectado, se convertirá dentro del refugio.', 'Si no le abres, tu grupo lo verá irse solo.'], yes: 'DEJARLO ENTRAR', no: 'NO ABRIR' });
  if (ok) {
    if (rnd() < .7) { C.stash.can += 2; C.stash.ammo += 12; moodAll(6); api.toast('Decía la verdad: era un corte. Antes de seguir su camino dejó 2 latas y 12 balas en la mesa. El grupo está orgulloso de ti.', 6); }
    else { C.turn = { kind: 'stranger', at: api.minutes() + R(90, 200) }; api.toast('El desconocido entra, da las gracias y se sienta junto a la fogata. No deja de sudar…', 5); }
  } else { moodAll(-5, -6); const kid = home().find(o => o.def.child); api.toast(kid ? `${kid.def.name}: "¿Por qué no lo dejaste entrar? …Se veía asustado."` : 'El desconocido se aleja cojeando. Nadie habla en un buen rato.', 5); }
}
async function evFood() {
  const ok = await decide({ title: 'Se acaba la comida', body: 'Las provisiones del refugio están casi vacías. Esta noche no alcanza para que todos coman bien.', facts: ['Tú comes menos: pasas mucha hambre, pero el grupo come completo.', 'Racionar: todos comen menos y el ánimo baja.'], yes: 'YO COMO MENOS', no: 'RACIONAR A TODOS' });
  if (ok) { api.player.food = Math.max(0, api.player.food - 35); moodAll(8); api.toast('Le diste tu parte al grupo. Tienes más hambre, pero te lo agradecen.', 5); }
  else { moodAll(-7, -3); api.toast('Todos comen un poco menos. Hay caras largas alrededor de la fogata.', 5); }
}
async function evBitten(s) {
  if (s.state !== 'home' || C.turn) return;
  const ok = await decide({ title: `${s.def.name} volvió con una herida`, body: `${s.def.name} trae una herida en la pierna. "Fue un alambre de púas, lo juro." Nadie más lo vio pasar.`, facts: ['Aislar: pasa la noche solo en su tienda, lejos del grupo.', 'Confiar: se queda con todos, como siempre.'], yes: 'AISLAR', no: 'CONFIAR' });
  const m = api.minutes(); s.hurtUntil = m + (anaHome() ? 420 : 600);
  C.turn = { kind: 'bite', id: s.def.id, iso: ok, inf: rnd() < .3, at: m + R(240, 420) };
  if (ok) { s.isolated = true; addMood(s, -8); api.toast(`${s.def.name} se encierra en su tienda sin decir nada.`, 4); }
  else { addMood(s, 6); api.toast(`${s.def.name}: "Gracias por confiar en mí."`, 4); }
}
function loseSurvivor(s) {
  for (const q of SZ.seats) if (q.used === s) q.used = null;
  scene.remove(s.obj); disposeHuman(s.human); s.tool?.parent?.remove(s.tool); S.splice(S.indexOf(s), 1); C.lost.push(s.def.id);
}
function resolveTurn(m) {
  const t = C.turn; if (!t || m < t.at) return; C.turn = null;
  if (t.kind === 'stranger') {
    const x = SZ.fireSpot.x + R(-3, 3), z = SZ.fireSpot.z + R(-3, 3); { const zz = spawnZombie(x, z); if (zz) zz.inside = true; } noise(new THREE.Vector3(x, 1, z), 30); moodAll(-12);
    A.radio(); api.toast('¡El desconocido se convirtió junto a la fogata! Estaba infectado.', 5.5); return;
  }
  const s = S.find(o => o.def.id === t.id); if (!s) return; s.isolated = false;
  if (!t.inf) { s.hurtUntil = 0; addMood(s, t.iso ? -4 : 8); if (t.iso) moodAll(2); api.toast(`${s.def.name} amaneció bien: solo era un rasguño.${t.iso ? ' Te lo reprocha un poco, pero entiende.' : ''}`, 5); return; }
  const p = s.obj.position.clone(); loseSurvivor(s); { const zz = spawnZombie(p.x, p.z); if (zz) zz.inside = true; } noise(new THREE.Vector3(p.x, 1, p.z), 30);
  if (!t.iso) { const o = home().filter(x => !x.def.child)[0]; if (o) { o.hurtUntil = m + 600; addMood(o, -10); } }
  moodAll(t.iso ? -15 : -25, -5);
  A.radio(); api.toast(t.iso ? `${s.def.name} estaba infectado y se convirtió en su tienda. Aislarlo salvó al grupo, pero duele.` : `¡${s.def.name} se convirtió en medio del refugio! Estaba infectado.`, 6);
}

// ---------------------------------------------------------------- hordas nocturnas contra la zona segura
function sideOf(x, z) { const ex = x - SAFE.x, ez = z - SAFE.z; let bi = 0, bd = -1e9; SZ.fence.forEach((f, i) => { const d = ex * f.out.x + ez * f.out.z; if (d > bd) { bd = d; bi = i; } }); return bi; }
function fenceHit(zp, dt) {
  const i = sideOf(zp.x, zp.z); if (!C.fence[i]) return false;
  const before = C.fhp[i]; C.fhp[i] -= dt * .5 * MOD.fence * (home().some(o => o.def.id === 'marcos') ? .7 : 1); // cada zombie: ~3 min para romper un lado solo
  if (before >= 50 && C.fhp[i] < 50) api.toast(`¡La cerca del lado ${SZ.fence[i].name} está cediendo!`, 3);
  if (C.fhp[i] <= 0) { C.fhp[i] = 0; C.fence[i] = false; if (C.stage > 2) C.stage = 2; syncWorld(); A.fenceHit?.(zp); api.toast(`¡Rompieron la cerca del lado ${SZ.fence[i].name}! Detenlos y vuelve a levantarla (${FENCE_COST} de leña).`, 5); return false; }
  return true;
}
function planHorde(m) { const day = Math.floor(m / DAY); C.hordeAt = Math.max(6 * DAY, (day + 2 + Math.floor(rnd() * 2)) * DAY) + 23 * 60 + Math.floor(rnd() * 180); }
const DIRS = ['norte', 'sur', 'este', 'oeste'];
function startHorde(m, pp) {
  const day = Math.floor(m / DAY) + 1, n = Math.min(18, 7 + Math.floor(day / 4)); const adults = home().filter(s => !s.def.child);
  const caller = adults.find(s => s.def.job === 'guard') || adults[0];
  if (Math.hypot(pp.x - SAFE.x, pp.z - SAFE.z) < 230) {
    const a0 = Math.floor(rnd() * 4); const sides = rnd() < .5 ? [a0] : [a0, (a0 + 1 + Math.floor(rnd() * 3)) % 4];
    let made = 0;
    for (let k = 0; k < 80 && made < n; k++) {
      const f = SZ.fence[sides[k % sides.length]]; const d = R(70, 100), sp = R(-35, 35);
      const x = SAFE.x + f.out.x * d + f.out.z * sp, z = SAFE.z + f.out.z * d + f.out.x * sp;
      if (validSpawn(x, z)) { spawnZombie(x, z, undefined, { raid: { x: SAFE.x, z: SAFE.z } }); made++; }
    }
    C.hordeOn = true; C.hordeEnd = m + 300;
    A.radio(); api.toast(`📻 ${caller ? caller.def.name + ': "' : '"'}¡Viene una horda por el ${sides.map(i => SZ.fence[i].name).join(' y por el ')}! ¡Todos a la cerca!"`, 6);
    for (const s of S) if (s.state === 'home' && s.task) s.task.done = true;
  } else {
    // el jugador está lejos: lo cuentan por radio
    const guards = adults.filter(s => s.def.job === 'guard').length, broken = [];
    C.fence.forEach((on, i) => { if (!on) return; C.fhp[i] -= R(15, 55) * (guards ? .55 : 1) * (n / 12); if (C.fhp[i] <= 0) { C.fhp[i] = 0; C.fence[i] = false; broken.push(SZ.fence[i].name); } });
    if (broken.length && C.stage > 2) C.stage = 2;
    const lost = Math.min(C.pile, Math.floor(R(0, 4))); C.pile -= lost; syncWorld();
    A.radio(); api.toast(`📻 ${caller ? caller.def.name : 'Alguien'}: "Anoche nos atacó una horda. ${guards ? 'La guardia los contuvo' : 'Apenas los contuvimos'}${broken.length ? `, pero rompieron la cerca del lado ${broken.join(' y ')}` : ''}. Hay que reparar la cerca."`, 7);
    planHorde(m);
  }
}
function updateHorde(dt, m, pp) {
  const ok = C.stage >= 2 && home().length > 0;
  if (!ok) return;
  if (C.hordeAt === null) planHorde(m);
  if (!C.hordeOn && m >= C.hordeAt) startHorde(m, pp);
  if (C.hordeOn) {
    const left = zombies.filter(z => z.alive && z.horde && Math.hypot(z.obj.position.x - SAFE.x, z.obj.position.z - SAFE.z) < 160).length;
    if ((left === 0 && m > C.hordeAt + 5) || m > C.hordeEnd) { C.hordeOn = false; planHorde(m); api.toast('La horda terminó. Revisa la cerca y repárala con leña.', 4.5); if (left === 0) api.reward?.('horde'); }
  }
}
// los guardias disparan a los infectados que se acercan a la zona segura
function guardShoot(s, dt) {
  s.shootCD = (s.shootCD || 0) - dt; s.aimAt = null;
  const p = s.obj.position; let best = null, bd = 32;
  for (const z of zombies) { if (!z.alive) continue; const d = Math.hypot(z.obj.position.x - p.x, z.obj.position.z - p.z); if (d < bd && Math.hypot(z.obj.position.x - SAFE.x, z.obj.position.z - SAFE.z) < SAFE.r + 40) { bd = d; best = z; } }
  if (!best) return false;
  s.aimAt = best; const zp = best.obj.position;
  if (s.shootCD <= 0) {
    s.shootCD = R(1.1, 2.2) * (moodOf(s) < 30 ? 1.5 : 1);
    const o = new THREE.Vector3(p.x, p.y + 1.5, p.z), dir = new THREE.Vector3(zp.x - p.x, zp.y + 1.3 - o.y, zp.z - p.z); const L = dir.length(); dir.divideScalar(L);
    if (rayBoxes(o, dir, L) < L - .5) { s.shootCD = .5; return true; }
    A.npcShot(o); noise(o, 50);
    if (rnd() < .55) damage(best, R(30, 40), rnd() < .3, dir);
  }
  return true;
}

// ---------------------------------------------------------------- sobrevivientes
function makeSurvivor(def, x, z) {
  const h = makeHuman(def); const s = { def, ...h, state: 'pending', task: null, mode: 'idle', ry: 0, tent: -1, sp: 0, t: rnd() * 10, tool: makeTool(def.job === 'wood' ? 'axe' : def.job === 'guard' ? 'rifle' : 'hammer'), stuck: 0, last: new THREE.Vector3() };
  s.obj.position.set(x, T.walkHeight(x, z) + floorOff(x, z, T.walkHeight(x, z)), z); s.obj.rotation.y = s.ry = rnd() * 6; s.last.copy(s.obj.position);
  S.push(s); return s;
}
function findHelpSpot() {
  for (let k = 0; k < 80; k++) {
    const a = rnd() * Math.PI * 2, d = 170 + rnd() * 140; const x = SAFE.x + Math.sin(a) * d, z = SAFE.z + Math.cos(a) * d;
    if (Math.abs(x) > 370 || Math.abs(z) > 370) continue;
    if (T.inWater(x, z) || pointBlocked(x, T.walkHeight(x, z) + 1, z) || pointBlocked(x + 1, T.walkHeight(x, z) + 1, z) || pointBlocked(x, T.walkHeight(x, z) + 1, z + 1)) continue;
    return { x, z };
  }
  return { x: SAFE.x + 200, z: SAFE.z };
}
function where(x, z) {
  const zn = T.zoneName(x, z); const dx = x - SAFE.x, dz = z - SAFE.z;
  const dir = Math.abs(dx) > Math.abs(dz) ? (dx > 0 ? 'al este' : 'al oeste') : (dz > 0 ? 'al sur' : 'al norte');
  return (zn && zn !== 'Afueras' ? `en ${zn.toLowerCase()}, ` : 'en la ciudad, ') + `${dir} de la plaza`;
}
// misiones: pide que llame ya el siguiente sobreviviente (si no hay nadie esperando)
export function callNext() { if (C.pending || !ROSTER[C.next]) return false; startPending(); return true; }
function startPending() {
  const def = ROSTER[C.next]; const p = findHelpSpot(); const s = makeSurvivor(def, p.x, p.z);
  C.pending = s; s.state = 'pending'; s.spawnedZ = false;
  A.radio(); api.toast('📻 ' + def.radio.replace('{w}', where(p.x, p.z)), 7);
}
function rescue(s) {
  s.state = 'follow'; A.pickup();
  api.toast(`${s.def.name}: "¡Gracias! Te sigo, sácame de aquí."`, 3.5);
}
function joinZone(s) {
  api.reward?.('rescue');
  s.state = 'home'; s.task = null; C.pending = null; C.next++; C.lastRescue = api.minutes(); C.arrivalAt = arrivalTime(C.next);
  if (!s.def.child) { const used = new Set(S.map(o => o.tent)); for (let i = 0; i < SZ.tents.length; i++) if (!used.has(i)) { s.tent = i; break; } }
  api.toast(s.def.join, 5);
  if (s.def.id === 'raul') setTimeout(() => { api.toast('Raúl: "Toma mi rifle de repuesto. Con esa pistola no vas a llegar lejos."', 4); setTimeout(() => api.giveWeapon?.('rifle'), 4200); }, 5300);
  if (!C.fire) setTimeout(() => api.toast(`${s.def.name}: "Esta plaza todavía no es segura… necesitamos la fogata encendida."`, 4), 5200);
  syncWorld();
}
let speakT = 0;
function shout(s, dist) {
  if (!('speechSynthesis' in window) || !A.soundOn()) return;
  try { const u = new SpeechSynthesisUtterance(s.def.child ? '¡Aquí! ¡Ayuda, por favor!' : '¡Aquí! ¡Ayúdenme!'); u.lang = 'es-MX'; u.pitch = s.def.child ? 1.7 : s.def.kind === 'mich' ? 1.2 : .8; u.rate = 1.05; u.volume = clamp(1 - dist / 50, .15, 1); speechSynthesis.speak(u); } catch (e) { }
}

// movimiento con colisiones; devuelve true al llegar
function moveTo(s, tx, tz, speed, dt, stop = .5) {
  const p = s.obj.position; const dx = tx - p.x, dz = tz - p.z, d = Math.hypot(dx, dz);
  if (d < stop) { s.sp = 0; return true; }
  let want = Math.atan2(dx, dz); if (s.avoid > 0) { s.avoid -= dt; want += s.avoidDir; }
  let dr = ((want - s.ry + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI; s.ry += dr * Math.min(1, dt * 6);
  const v = Math.min(speed, d * 2); p.x += Math.sin(s.ry) * v * dt; p.z += Math.cos(s.ry) * v * dt;
  const py = p.y; collide(p, .35); p.y = py;
  s.sp = v;
  s.stuck += dt; if (s.stuck > 1) { if (p.distanceTo(s.last) < .3 * speed) { s.avoid = 1.6; s.avoidDir = (s.avoidDir > 0 ? -1 : 1) * 1.45; } s.stuck = 0; s.last.copy(p); }
  return false;
}
function faceTo(s, x, z, dt) { const want = Math.atan2(x - s.obj.position.x, z - s.obj.position.z); let dr = ((want - s.ry + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI; s.ry += dr * Math.min(1, dt * 3); }
const freeSeat = s => SZ.seats.find(q => !q.used || q.used === s);
const home = () => S.filter(s => s.state === 'home');

// elige qué hace cada quien en la zona segura
function think(s, hr) {
  const adult = !s.def.child; const night = adult ? (hr >= 22 || hr < 6) : (hr >= 21 || hr < 7.5);
  for (const q of SZ.seats) if (q.used === s) q.used = null;
  if (C.hordeOn && s.def.job === 'guard') { const g = SZ.fence[Math.floor(rnd() * 4)]; return { type: 'guard', x: g.gate.x - g.out.x * 3 + R(-4, 4), z: g.gate.z - g.out.z * 3 + R(-4, 4), dur: R(20, 40), look: g.out }; }
  if ((s.hurtUntil || 0) > api.minutes()) { const q = freeSeat(s); if (q) { q.used = s; return { type: 'sit', x: q.wx, z: q.wz, ry: q.ry, q, dur: R(40, 80) }; } }
  if ((night || C.hordeOn) && s.def.job !== 'guard') {
    let tent = s.tent >= 0 && SZ.tents[s.tent].on ? SZ.tents[s.tent] : null;
    if (!tent && s.def.child) tent = SZ.tents.find(t => t.on) || null; // los niños duermen con algún adulto
    if (tent) return { type: 'sleep', x: tent.door.x, z: tent.door.z, tent, horde: C.hordeOn };
    const q = freeSeat(s); if (q) { q.used = s; return { type: 'sit', x: q.wx, z: q.wz, ry: q.ry, q, dur: 9999 }; }
  }
  if (adult && C.fire && C.fuel < 180 && C.pile > 0 && !S.some(o => o.task?.type === 'feed')) return { type: 'feed', x: SZ.fireSpot.x + 1.4, z: SZ.fireSpot.z - .6, dur: 4 };
  if (adult && s.tent >= 0 && !SZ.tents[s.tent].on && C.pile >= 2 && !S.some(o => o.task?.type === 'tent')) { const t = SZ.tents[s.tent]; return { type: 'tent', x: t.door.x, z: t.door.z, dur: 18, tent: t }; }
  const job = s.def.job;
  if (job === 'wood' && C.pile < 12 && !night) {
    const okT = tr => !tr.down && !S.some(o => o.task?.tree === tr) && Math.hypot(tr.x - SAFE.x, tr.z - SAFE.z) < 120;
    const t = nearestTree(s.obj.position.x, s.obj.position.z, 50, okT) || nearestTree(SAFE.x, SAFE.z, 120, okT);
    if (t) { const a = Math.atan2(SAFE.x - t.x, SAFE.z - t.z); return { type: 'chop', x: t.x + Math.sin(a) * 1.1, z: t.z + Math.cos(a) * 1.1, tree: t, dur: 22 }; }
  }
  if (job === 'guard') { const g = SZ.fence[Math.floor(rnd() * 4)]; return { type: 'guard', x: g.gate.x + R(-3, 3), z: g.gate.z + R(-3, 3), dur: R(15, 30), look: g.out }; }
  if (job === 'cook' && rnd() < .6) { if (SZ.groups.garden.visible && rnd() < .5) return { type: 'tend', x: SZ.garden.x, z: SZ.garden.z + R(-2, 2), dur: R(20, 35) }; return { type: 'tend', x: SZ.fireSpot.x - 1.5, z: SZ.fireSpot.z + 1.2, dur: R(15, 25) }; }
  if (job === 'medic' && rnd() < .5) return { type: 'stand', x: SZ.table.x + R(-1, 1), z: SZ.table.z + R(-.5, .5), dur: R(20, 40) };
  if (job === 'child') {
    if (rnd() < .55) { const a = rnd() * 6.28, d = 3 + rnd() * 6; return { type: 'play', x: SZ.fireSpot.x + Math.sin(a) * d, z: SZ.fireSpot.z + Math.cos(a) * d, dur: R(4, 9) }; }
  }
  const q = freeSeat(s); if (q && C.lit) { q.used = s; return { type: 'sit', x: q.wx, z: q.wz, ry: q.ry, q, dur: R(25, 60) }; }
  const a = rnd() * 6.28; return { type: 'stand', x: SZ.fireSpot.x + Math.sin(a) * 6, z: SZ.fireSpot.z + Math.cos(a) * 6, dur: R(10, 20) };
}

function updateSurvivor(s, dt, ctx) {
  const p = s.obj.position, pp = ctx.player.pos; s.t += dt;
  const dP = Math.hypot(pp.x - p.x, pp.z - p.z);
  const kid = !!s.def.child, walkV = kid ? 1.15 : 1.4, runV = kid ? 3.4 : 4.1;
  let mode = 'idle', speed = 0;
  if (s.state === 'pending') {
    s.sp = 0;
    if (dP < 50) { faceTo(s, pp.x, pp.z, dt); mode = 'wave'; speakT -= dt; if (speakT <= 0 && dP > 6) { speakT = R(7, 11); shout(s, dP); } }
    if (!s.spawnedZ && dP < 90) { s.spawnedZ = true; for (let k = 0, n = 0; k < 30 && n < 3; k++) { const a = rnd() * 6.28, d = R(9, 16); const x = p.x + Math.sin(a) * d, z = p.z + Math.cos(a) * d; if (validSpawn(x, z)) { spawnZombie(x, z); n++; } } }
  } else if (s.state === 'follow') {
    if (dP > 45) { // se quedó muy atrás: aparece detrás de ti
      const bx = pp.x - Math.sin(ctx.heading) * 4, bz = pp.z - Math.cos(ctx.heading) * 4;
      if (!pointBlocked(bx, T.walkHeight(bx, bz) + 1, bz)) p.set(bx, T.walkHeight(bx, bz), bz);
    }
    if (dP > 2.8) { speed = dP > 7 ? runV : walkV; moveTo(s, pp.x, pp.z, speed, dt, 2.6); } else { s.sp = 0; faceTo(s, pp.x, pp.z, dt); }
    if (inPlaza(p.x, p.z, -3)) joinZone(s);
  } else if (s.state === 'away') {
    const g = s.away;
    if (g.out) { if (moveTo(s, g.gx + (g.gx - SAFE.x) * .4, g.gz + (g.gz - SAFE.z) * .4, walkV * 1.3, dt, .8) || (g.walkT = (g.walkT || 0) + dt) > 40) { g.out = false; s.hidden = true; s.obj.visible = false; } }
    else if (ctx.minutes >= g.until) comeBack(s);
  } else if (s.state === 'home' && s.isolated) {
    s.sp = 0; if (!s.hidden) { s.hidden = true; s.obj.visible = false; } s.task = null;
  } else if (s.state === 'home') {
    if (s.def.job === 'guard' && !s.hidden && guardShoot(s, dt)) { s.sp = 0; const z = s.aimAt; if (z) { faceTo(s, z.obj.position.x, z.obj.position.z, dt * 3); mode = 'aim'; } }
    else {
    // al caer la noche (o al amanecer) dejan lo que hacían, salvo cuidar el fuego o armar su tienda
    const nightNow = s.def.child ? (ctx.hour >= 21 || ctx.hour < 7.5) : (ctx.hour >= 22 || ctx.hour < 6);
    if (s.wasNight !== undefined && nightNow !== s.wasNight && s.task && s.task.type !== 'feed' && s.task.type !== 'tent' && s.task.type !== 'carry') s.task.done = true;
    s.wasNight = nightNow;
    if (!s.task || s.task.done) { s.task = think(s, ctx.hour); s.task.t = 0; s.task.at = false; }
    const k = s.task;
    if (s.hidden && k.type !== 'sleep') { s.hidden = false; s.obj.visible = true; }
    if (!k.at) {
      const far = Math.hypot(k.x - p.x, k.z - p.z) > 25; speed = far && k.type !== 'play' ? runV * .7 : walkV;
      if (moveTo(s, k.x, k.z, speed, dt, k.type === 'chop' ? .25 : .45)) k.at = true;
      k.walkT = (k.walkT || 0) + dt; if (k.walkT > 60) k.done = true; // no pudo llegar
    } else {
      k.t += dt; s.sp = 0;
      switch (k.type) {
        case 'sleep': { if (!s.hidden) { s.hidden = true; s.obj.visible = false; } const hr = ctx.hour; if (k.horde ? !C.hordeOn : hr >= 6.5 && hr < 21) k.done = true; break; }
        case 'sit': mode = 'sit'; faceToAngle(s, k.ry, dt); p.x = damp(p.x, k.q.x, 6, dt); p.z = damp(p.z, k.q.z, 6, dt); if (k.t > k.dur || (k.dur > 9000 && ctx.hour >= 6 && ctx.hour < 21)) k.done = true; break;
        case 'feed': mode = 'fire'; faceTo(s, SZ.fireSpot.x, SZ.fireSpot.z, dt); if (k.t > k.dur) { k.done = true; if (C.pile > 0) { C.pile--; C.fuel += LOG_FUEL; SZ.setWood(C.pile); } } break;
        case 'tent': mode = 'build'; faceTo(s, k.tent.x, k.tent.z, dt); if (Math.floor(k.t * 1.43) !== Math.floor((k.t - dt) * 1.43) && dP < 60) A.hammer(p); if (k.t > k.dur) { k.done = true; if (C.pile >= 2 && !k.tent.on) { C.pile -= 2; SZ.setWood(C.pile); SZ.setTent(SZ.tents.indexOf(k.tent), true); if (dP < 60) api.toast(`${s.def.name} armó su tienda de campaña`); } } break;
        case 'chop': mode = 'chop'; if (k.tree.down) { k.done = true; break; } faceTo(s, k.tree.x, k.tree.z, dt); { const ph = (s.t * .75) % 1, ph0 = ((s.t - dt) * .75) % 1; if (ph0 < .96 && ph >= .96 && dP < 70) A.chop(new THREE.Vector3(k.tree.x, 1.2, k.tree.z)); }
          if (k.t > k.dur) { fellTree(k.tree, p.x, p.z); s.carry = 3; s.task = { type: 'carry', x: SZ.woodpile.x - 1.15, z: SZ.woodpile.z - .5, dur: 1, t: 0 }; } break;
        case 'carry': if (k.t > k.dur) { k.done = true; C.pile += s.carry || 0; s.carry = 0; SZ.setWood(C.pile); } break;
        case 'guard': if (k.look) faceToAngle(s, Math.atan2(k.look.x, k.look.z), dt); if (k.t > k.dur) k.done = true; break;
        case 'tend': mode = 'tend'; if (k.t > k.dur) k.done = true; break;
        default: if (dP < 5) faceTo(s, pp.x, pp.z, dt); if (k.t > (k.dur || 10)) k.done = true;
      }
    }
    }
  }
  // animación: caminar/correr según velocidad, y la pose de trabajo encima
  const v = s.sp; const wRun = clamp((v - 2.4) / 1.4, 0, 1), wWalk = clamp(v / 1.1, 0, 1) * (1 - wRun);
  s.acts.Idle.setEffectiveWeight(1 - wWalk - wRun); s.acts.Walk.setEffectiveWeight(wWalk); s.acts.Run.setEffectiveWeight(wRun);
  s.acts.Walk.timeScale = Math.max(.6, v / (kid ? 1.0 : 1.45)); s.acts.Run.timeScale = Math.max(.7, v / (kid ? 3.6 : 5));
  s.animAcc = (s.animAcc || 0) + dt;
  if (s.obj.visible) { const cd = ctx.camDist(p); if (cd < 90 || s.animAcc >= (cd < 160 ? .1 : .25)) { s.mixer.update(s.animAcc); s.animAcc = 0; } }
  s.obj.rotation.y = s.ry;
  let g = T.walkHeight(p.x, p.z); g += floorOff(p.x, p.z, g); p.y = g;
  s.mode = v > .2 ? 'walk' : mode;
  s.model.position.y = 0;
  if (s.obj.visible && s.mode !== 'walk' && s.mode !== 'idle' && ctx.camDist(p) < 60) {
    if (s.mode === 'sit') { s.obj.updateMatrixWorld(true); applyPose(s.bones, 'sit', s.t, s.ry, s.obj); s.obj.updateMatrixWorld(true); const hy = wp(s.bones.hips).y - g; s.model.position.y = .5 - hy; }
    else s.model.position.y = applyPose(s.bones, s.mode, s.t, s.ry, s.obj);
  }
  if (s.obj.visible) { s.obj.updateMatrixWorld(true); holdTool(s.tool, s.bones, s.def.job === 'guard' ? s.mode === 'aim' : s.mode === 'chop' || s.mode === 'build'); if (s.cu) aldeano(s, dt); } else s.tool.visible = false;
}
function faceToAngle(s, want, dt) { let dr = ((want - s.ry + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI; s.ry += dr * Math.min(1, dt * 3); }

// ---------------------------------------------------------------- cada cuadro
export function updateColony(dt, ctx) {
  const m = ctx.minutes;
  updateFalling(dt);
  // fogata: consume leña
  if (C.fire) { C.fuel -= (ctx.gm ?? dt) * (home().some(o => o.def.id === 'sofia') ? .75 : 1); if (C.fuel <= 0) { C.fuel = 0; C.fire = false; syncWorld(); api.toast('La fogata se apagó. La zona ya no es segura hasta que la vuelvas a encender.', 5); } }
  if (C.stage === 0 && Math.floor(m) % 2 === 0) checkStage();
  // llegada del siguiente sobreviviente (por radio)
  if (!C.pending && C.arrivalAt !== null && m >= C.arrivalAt && C.next < ROSTER.length) startPending();
  updateHorde(dt, m, ctx.player.pos);
  const h = Math.floor(m / 60); if (C.lastHr !== h) { if (C.lastHr !== undefined) hourly(m); C.lastHr = h; }
  resolveTurn(m); maybeEvent(m, ctx);
  for (const s of [...S]) updateSurvivor(s, dt, ctx);
  // no se atraviesan con el jugador
  const pp = ctx.player.pos;
  for (const s of S) { if (s.hidden) continue; const dx = pp.x - s.obj.position.x, dz = pp.z - s.obj.position.z, d = Math.hypot(dx, dz); if (d < .7 && d > 0) { pp.x = s.obj.position.x + dx / d * .7; pp.z = s.obj.position.z + dz / d * .7; } }
}

// ---------------------------------------------------------------- guardar / cargar
export function serialize() {
  return { C: { stage: C.stage, wood: C.wood, pile: C.pile, fuel: C.fuel, fire: C.fire, lit: C.lit, fence: C.fence, next: C.next, lastRescue: C.lastRescue, arrivalAt: C.arrivalAt, talkNext: C.talkNext, fhp: C.fhp.map(v => Math.round(v)), hordeAt: C.hordeAt, stash: C.stash, eventAt: C.eventAt, turn: C.turn, lost: C.lost, cookAt: C.cookAt },
    debris: SZ.debris.map(d => d.removed), tents: SZ.tents.map(t => t.on), chopped: [...TREES.chopped],
    S: S.map(s => ({ id: s.def.id, state: s.state, x: +s.obj.position.x.toFixed(1), z: +s.obj.position.z.toFixed(1), tent: s.tent, away: s.away ? Math.round(s.away.until) : 0, hurt: Math.round(s.hurtUntil || 0), mood: Math.round(moodOf(s)), story: s.story | 0, iso: !!s.isolated })) };
}
export function load(d, findTreeByKey) {
  Object.assign(C, d.C); C.pending = null; C.hordeOn = false; C.lost = Array.isArray(C.lost) ? C.lost.filter(x => typeof x === 'string') : [];
  if (C.turn && (typeof C.turn !== 'object' || typeof C.turn.at !== 'number')) C.turn = null; if (typeof C.eventAt !== 'number') C.eventAt = null; C.cookAt = +C.cookAt || 0; C.lastHr = undefined;
  if (!Array.isArray(C.fhp) || C.fhp.length !== 4) C.fhp = [100, 100, 100, 100]; C.fhp = C.fhp.map(v => clamp(+v || 0, 0, 100));
  const st = C.stash || {}; C.stash = { can: clamp(st.can | 0, 0, 99), water: clamp(st.water | 0, 0, 99), ammo: clamp(st.ammo | 0, 0, 999), med: clamp(st.med | 0, 0, 99) };
  d.debris.forEach((r, i) => r && SZ.removeDebris(i, true));
  d.tents.forEach((on, i) => SZ.setTent(i, on));
  // árboles talados: los de la ciudad se quitan ya; los del bosque no se vuelven a crear al cargar su zona
  for (const k of d.chopped) TREES.chopped.add(k);
  for (const l of TREES.cells.values()) for (const t of [...l]) if (TREES.chopped.has(t.key) && !t.down) { t.down = true; t.hide(); addStump(t.x, t.y - .05, t.z, t.s); }
  for (const o of d.S) {
    const def = ROSTER.find(r => r.id === o.id); if (!def) continue;
    const s = makeSurvivor(def, o.x, o.z); s.state = o.state; s.tent = o.tent; s.hurtUntil = +o.hurt || 0; s.mood = clamp(Number.isFinite(+o.mood) && o.mood !== null ? +o.mood : 70, 0, 100); s.story = clamp(o.story | 0, 0, 9); s.isolated = !!o.iso;
    if (o.state === 'away') { const f = SZ.fence[0]; s.away = { until: +o.away || 0, gx: f.gate.x, gz: f.gate.z, out: false }; s.hidden = true; s.obj.visible = false; continue; }
    if (o.state !== 'home') { C.pending = s; s.spawnedZ = o.state === 'follow'; if (o.state === 'follow') { const pp = api.player.pos; s.obj.position.set(pp.x + 2, T.walkHeight(pp.x + 2, pp.z + 2), pp.z + 2); } }
  }
  syncWorld();
}
// para las fotos y pruebas
export function _debug() { return { C, S, ROSTER, startPending, joinZone, syncWorld, makeSurvivor, rescue }; }
