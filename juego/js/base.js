// Construir el refugio con los materiales que encuentras: mesa de trabajo, torre de vigilancia,
// generador con luces, tinaco, catres y lámina para la cerca. En la mesa también se fabrica
// munición y botiquines, y se arma la radio (el final del juego).
import * as THREE from 'three';
import { SAFE } from './world.js';
import { addBoxDyn, removeBox } from './util.js';
import { MAT } from './search.js';

export const BUILD = {
  tower: { name: 'Torre de vigilancia', cost: { metal: 6, tornillos: 4, herram: 1 }, what: 'Un sobreviviente vigila desde arriba y dispara a los zombies que se acercan a la plaza.', at: [-37, 37] },
  lights: { name: 'Generador y luces', cost: { bateria: 2, cobre: 3, electro: 2, gasolina: 2 }, what: 'La plaza queda iluminada de noche.', at: [36, -37] },
  tank: { name: 'Tinaco para juntar lluvia', cost: { metal: 3, cinta: 2, tela: 2 }, what: 'Junta agua limpia: una botella cada 6 horas (más rápido cuando llueve).', at: [0, -39] },
  beds: { name: 'Catres bajo una lona', cost: { tela: 4, tornillos: 2, metal: 2 }, what: 'Puedes dormir hasta la mañana y recuperar toda la energía.', at: [-20, 28] },
  armor: { name: 'Lámina para reforzar la cerca', cost: { metal: 8, alambre: 4, tornillos: 4 }, what: 'La cerca aguanta el doble de golpes.' },
};
export const CRAFT = {
  ammo: { name: 'Fabricar munición', cost: { metal: 2, tornillos: 1 }, what: 'Balas para tus armas de fuego.' },
  med: { name: 'Hacer un botiquín', cost: { tela: 2, cinta: 1 }, what: 'Vendas con lo que tienes.' },
};
// la radio de onda corta: con ella pides que te rescaten
export const RADIO = { cost: { cobre: 6, electro: 4, bateria: 2, alambre: 3, cinta: 2, herram: 1 } };

const st = { built: {}, water: 0, radio: 0 }; // radio: 0 descompuesta, 1 armada, 2 ya llamaste
export const state = st;
let scene, api, grp = {}, lightsOn = false, gunT = 0;
const P = (x, z) => [SAFE.x + x, SAFE.z + z];
export const BENCH = { x: SAFE.x - 9, z: SAFE.z - 7 };

const std = (c, r = .85, m = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
const wood = std(0x7a5a3a), woodD = std(0x4e3a26), metal = std(0x8a8e90, .5, .6), dark = std(0x2a2c2e, .6, .3), yellow = std(0xc8a020, .55, .3), tarp = std(0x2d5f8a, .8), canvas = std(0x7c7660, .95), black = std(0x1a1a1a, .7);
function box(g, w, h, d, m, x, y, z, ry = 0) { const me = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); me.position.set(x, y, z); me.rotation.y = ry; me.castShadow = me.receiveShadow = true; g.add(me); return me; }
function cyl(g, r0, r1, h, m, x, y, z, seg = 10) { const me = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, seg), m); me.position.set(x, y, z); me.castShadow = me.receiveShadow = true; g.add(me); return me; }
const solid = (x0, x1, z0, z1, h) => addBoxDyn(x0, x1, z0, z1, h, -1);

export function initBase(sc, a) {
  scene = sc; api = a;
  // mesa de trabajo (siempre está)
  { const g = new THREE.Group(); g.position.set(BENCH.x, 0, BENCH.z);
    box(g, 2.2, .1, 1, wood, 0, .9, 0); for (const [x, z] of [[-1, -.4], [1, -.4], [-1, .4], [1, .4]]) box(g, .1, .9, .1, woodD, x, .45, z);
    box(g, 2, .06, .8, woodD, 0, .3, 0); // repisa
    box(g, .25, .18, .2, dark, -.85, 1.04, -.25); box(g, .1, .1, .28, metal, -.85, 1.04, -.05); // tornillo de banco
    box(g, .5, .22, .26, std(0xa82a20, .6, .2), .6, 1.06, .2); box(g, .3, .03, .03, metal, .1, .96, -.2, .4); box(g, .06, .04, .25, woodD, -.3, .97, .15, -.6); // caja, desarmador, martillo
    box(g, .4, .3, .3, std(0x6b6050, .9), .5, .45, 0); box(g, .5, .2, .4, std(0x5a5040, .9), -.5, .42, .05); // cajas abajo
    const radio = new THREE.Group(); radio.position.set(-.15, .95, -.15); box(radio, .55, .3, .3, std(0x3c3f38, .7, .2), 0, .15, 0); box(radio, .4, .12, .02, std(0x1d2a20, .3), 0, .2, .16); cyl(radio, .006, .006, 1.1, metal, .22, .85, -.1, 4); for (const x of [-.18, -.08]) cyl(radio, .03, .03, .03, black, x, .08, .16, 8).rotation.x = Math.PI / 2;
    radio.visible = false; g.add(radio); grp.radio = radio;
    scene.add(g); solid(BENCH.x - 1.15, BENCH.x + 1.15, BENCH.z - .55, BENCH.z + .55, 1); }
  // torre de vigilancia
  { const [x, z] = P(...BUILD.tower.at), g = new THREE.Group(); g.position.set(x, 0, z);
    for (const [a, b] of [[-1.4, -1.4], [1.4, -1.4], [-1.4, 1.4], [1.4, 1.4]]) box(g, .22, 6.5, .22, woodD, a, 3.25, b);
    for (const y of [1.6, 3.4]) for (const [w, d, a, b] of [[3, .1, 0, -1.4], [3, .1, 0, 1.4], [.1, 3, -1.4, 0], [.1, 3, 1.4, 0]]) box(g, w, .12, d, wood, a, y, b);
    box(g, 3.4, .16, 3.4, wood, 0, 5, 0); for (const [w, d, a, b] of [[3.4, .08, 0, -1.65], [3.4, .08, 0, 1.65], [.08, 3.4, -1.65, 0], [.08, 3.4, 1.65, 0]]) box(g, w, .9, d, wood, a, 5.55, b);
    box(g, 3.8, .12, 3.8, std(0x5a5a52, .7, .4), 0, 7.2, 0); for (const [a, b] of [[-1.6, -1.6], [1.6, -1.6], [-1.6, 1.6], [1.6, 1.6]]) box(g, .1, 1.7, .1, woodD, a, 6.3, b);
    for (let y = .3; y < 5; y += .4) box(g, .7, .06, .06, wood, 0, y, 1.75); box(g, .06, 5, .06, woodD, -.35, 2.5, 1.75); box(g, .06, 5, .06, woodD, .35, 2.5, 1.75);
    box(g, .7, .5, .5, std(0x4a5236, .9), .9, 5.35, -.9); // costales
    g.visible = false; scene.add(g); grp.tower = g; }
  // generador y luces
  { const [x, z] = P(...BUILD.lights.at), g = new THREE.Group(); g.position.set(x, 0, z);
    box(g, 1.4, .8, .8, yellow, 0, .55, 0); box(g, 1.5, .1, .9, dark, 0, .12, 0); box(g, .5, .4, .02, dark, -.3, .6, .41); cyl(g, .12, .12, .3, dark, .45, 1.05, 0, 8); box(g, .2, .2, .2, black, .45, .55, .41);
    const cables = new THREE.Mesh(new THREE.TorusGeometry(.3, .03, 6, 16), black); cables.rotation.x = Math.PI / 2; cables.position.set(-.9, .05, .2); g.add(cables);
    g.visible = false; scene.add(g); grp.gen = g;
    const L = new THREE.Group(), bulbM = new THREE.MeshStandardMaterial({ color: 0x333333, emissive: 0xffd9a0, emissiveIntensity: 0 });
    for (const [lx, lz] of [[-20, -20], [20, -20], [-20, 20], [20, 20], [0, 0]]) { const [px, pz] = P(lx, lz); if (lx || lz) { cyl(L, .06, .08, 5, dark, px, 2.5, pz, 6); box(L, .9, .05, .05, dark, px + .4, 4.9, pz); } const b = new THREE.Mesh(new THREE.SphereGeometry(.14, 10, 8), bulbM); b.position.set(lx || lz ? px + .8 : px, lx || lz ? 4.75 : 4.2, pz); L.add(b); }
    for (const [lx, lz] of [[-14, -14], [14, 14]]) { const pl = new THREE.PointLight(0xffd2a0, 0, 46, 1.6); const [px, pz] = P(lx, lz); pl.position.set(px, 5, pz); L.add(pl); }
    L.visible = false; scene.add(L); grp.lights = L; grp.bulbM = bulbM; }
  // tinaco
  { const [x, z] = P(...BUILD.tank.at), g = new THREE.Group(); g.position.set(x, 0, z);
    for (const [a, b] of [[-.8, -.8], [.8, -.8], [-.8, .8], [.8, .8]]) box(g, .1, 1.6, .1, metal, a, .8, b); box(g, 1.9, .1, 1.9, metal, 0, 1.6, 0);
    cyl(g, .85, .8, 1.5, black, 0, 2.4, 0, 18); cyl(g, .55, .85, .25, black, 0, 3.25, 0, 18);
    const fun = new THREE.Mesh(new THREE.ConeGeometry(1.3, .6, 4, 1, true), tarp); fun.rotation.x = Math.PI; fun.rotation.y = Math.PI / 4; fun.position.set(0, 3.75, 0); fun.material.side = THREE.DoubleSide; g.add(fun);
    box(g, .08, .08, .3, metal, .6, 1.95, .75); cyl(g, .03, .03, .2, std(0x2266aa, .5), .6, 1.82, .9, 6);
    g.visible = false; scene.add(g); grp.tank = g; }
  // catres
  { const [x, z] = P(...BUILD.beds.at), g = new THREE.Group(); g.position.set(x, 0, z);
    for (let i = 0; i < 3; i++) { const cx = -2.2 + i * 2.2; box(g, .8, .06, 2, canvas, cx, .5, 0); for (const [a, b] of [[-.38, -.95], [.38, -.95], [-.38, .95], [.38, .95]]) box(g, .05, .5, .05, metal, cx + a, .25, b); box(g, .5, .12, .3, std(0xd8d0c0, .9), cx, .58, -.75); box(g, .78, .05, 1, std([0x6a3a2a, 0x3a4a5a, 0x5a5a3a][i], .95), cx, .55, .35); }
    for (const [a, b] of [[-3.6, -1.6], [3.6, -1.6], [-3.6, 1.6], [3.6, 1.6]]) box(g, .1, 2.6, .1, woodD, a, 1.3, b);
    const roof = box(g, 7.6, .04, 3.8, tarp, 0, 2.65, 0); roof.rotation.z = .04;
    g.visible = false; scene.add(g); grp.beds = g; }
  sync();
}
const boxes = {};
function sync() {
  const b = st.built;
  grp.tower.visible = !!b.tower; grp.gen.visible = grp.lights.visible = !!b.lights; grp.tank.visible = !!b.tank; grp.beds.visible = !!b.beds; grp.radio.visible = st.radio > 0;
  api.setFenceMul?.(b.armor ? .5 : 1);
  const add = (k, x0, x1, z0, z1, h) => { if (b[k] && boxes[k] === undefined) { const [cx, cz] = P(...BUILD[k].at); boxes[k] = solid(cx + x0, cx + x1, cz + z0, cz + z1, h); } };
  add('tower', -1.6, 1.6, -1.6, 1.4, 7.3); add('lights', -.8, .8, -.5, .5, 1.2); add('tank', -1, 1, -1, 1, 3.4);
}

const has = (c, mat) => Object.entries(c).every(([k, n]) => (mat[k] || 0) >= n);
const MASS = ['metal', 'cobre', 'cinta', 'alambre', 'tela'];
const costTxt = (c, mat) => Object.entries(c).map(([k, n]) => `${n} ${MASS.includes(k) ? 'de ' + MAT[k].name : n === 1 ? MAT[k].one : MAT[k].name}${(mat[k] || 0) < n ? ` (tienes ${mat[k] || 0})` : ''}`).join(', ');
const pay = (c, mat) => { for (const [k, n] of Object.entries(c)) mat[k] -= n; };

// menú de la mesa de trabajo
function menu() {
  const mat = api.mat(), opts = [];
  for (const [k, d] of Object.entries(BUILD)) {
    if (st.built[k]) { opts.push({ label: `${d.name} ✓`, sub: 'Ya está construido', disabled: true }); continue; }
    const ok = has(d.cost, mat);
    opts.push({ label: `Construir: ${d.name}`, sub: `${d.what} · ${costTxt(d.cost, mat)}`, disabled: !ok, act: () => { pay(d.cost, mat); st.built[k] = true; sync(); api.sound?.('build'); return `Construiste: ${d.name}. ${d.what}`; } });
  }
  for (const [k, d] of Object.entries(CRAFT)) { const ok = has(d.cost, mat); opts.push({ label: d.name, sub: `${d.what} · ${costTxt(d.cost, mat)}`, disabled: !ok, act: () => { pay(d.cost, mat); return api.craft(k); } }); }
  if (st.radio === 0) { const ok = has(RADIO.cost, mat); opts.push({ label: 'Armar la radio de onda corta', sub: `Con ella puedes pedir ayuda · ${costTxt(RADIO.cost, mat)}`, disabled: !ok, act: () => { pay(RADIO.cost, mat); st.radio = 1; sync(); api.sound?.('build'); return 'Armaste la radio. Úsala en la mesa para llamar a quien esté escuchando.'; } }); }
  return { name: 'Mesa de trabajo', role: 'Construir y fabricar', line: 'Aquí usas los materiales que juntas revisando cosas. Lo que construyas aparece en la plaza.', opts, bye: 'Cerrar' };
}

// lo que se puede hacer junto a cada cosa
export function usable(p) {
  const d = (x, z) => Math.hypot(p.x - x, p.z - z);
  if (d(BENCH.x, BENCH.z) < 2.3) {
    if (st.radio >= 1 && api.radio) { const r = api.radio(); if (r) return r; }
    return { label: 'Usar la mesa de trabajo (construir y fabricar)', now: () => api.talk(menu) };
  }
  if (st.built.tank) { const [x, z] = P(...BUILD.tank.at); if (d(x, z) < 2.2) { const n = Math.floor(st.water); return n > 0 ? { label: `Tomar agua del tinaco (${n} ${n === 1 ? 'botella' : 'botellas'})`, now: () => { st.water -= n; api.giveWater(n); } } : { label: 'El tinaco está juntando agua', info: 'Todavía no hay agua. Junta una botella cada 6 horas (más rápido si llueve).' }; } }
  if (st.built.beds) { const [x, z] = P(...BUILD.beds.at); if (d(x, z) < 4) return api.canSleep() ? { label: 'Dormir hasta la mañana', now: () => api.sleep() } : { label: 'Catres', info: 'Solo puedes dormir de noche (de 8 de la noche a 5 de la mañana) y sin zombies cerca.' }; }
  return null;
}

const _a = new THREE.Vector3(), _b = new THREE.Vector3();
export function update(dt, gm, ctx) {
  // agua: una botella cada 6 horas del juego (el doble con lluvia), máximo 4
  if (st.built.tank) st.water = Math.min(4, st.water + gm / 360 * (ctx.rain > .3 ? 2 : 1));
  // luces de noche
  const night = ctx.hour < 6.2 || ctx.hour >= 19.5, on = !!st.built.lights && night;
  if (on !== lightsOn) { lightsOn = on; grp.bulbM.emissiveIntensity = on ? 3 : 0; for (const o of grp.lights.children) if (o.isPointLight) o.intensity = on ? 900 : 0; }
  // el vigía de la torre
  if (st.built.tower && ctx.guards > 0 && (gunT -= dt) <= 0) {
    gunT = 2.2; const [tx, tz] = P(...BUILD.tower.at); _a.set(tx, 6.2, tz);
    let best = null, bd = 58; for (const z of ctx.zombies) { if (!z.alive) continue; const zp = z.obj.position, dd = Math.hypot(zp.x - SAFE.x, zp.z - SAFE.z); if (dd < bd) { bd = dd; best = z; } }
    if (best) { const zp = best.obj.position; _b.set(zp.x - tx, 0, zp.z - tz).normalize(); ctx.sound?.('shot', _a); if (Math.random() < .7) ctx.damage(best, Math.random() < .35 ? 60 : 40, Math.random() < .35, _b); }
  }
}
export function serialize() { return { b: Object.keys(st.built).filter(k => st.built[k]), w: +st.water.toFixed(2), r: st.radio }; }
export function load(d) { st.built = {}; st.water = 0; st.radio = 0; if (d) { for (const k of d.b || []) if (BUILD[k]) st.built[k] = true; st.water = d.w || 0; st.radio = d.r || 0; } for (const k of Object.keys(boxes)) if (!st.built[k]) { removeBox(boxes[k]); delete boxes[k]; } sync(); }
export const lit = () => lightsOn;
