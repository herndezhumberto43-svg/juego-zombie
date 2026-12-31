// Construir el refugio con los materiales que encuentras: mesa de trabajo, torre de vigilancia,
// generador con luces, tinaco, catres y lámina para la cerca. En la mesa también se fabrica
// munición y botiquines, y se arma la radio (el final del juego).
import * as THREE from 'three';
import * as CA from './campo.js';
import { SAFE, SZ } from './world.js';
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
  kit: { name: 'Hacer un kit de reparación', cost: { metal: 2, tornillos: 3, cinta: 1 }, what: 'Deja un arma como nueva.' },
  bag: { name: 'Coser una mochila mediana', cost: { tela: 6, cinta: 2, alambre: 2, piel: 1 }, what: 'Cargas 55 en vez de 30.', once: true },
  med: { name: 'Hacer un botiquín', cost: { tela: 2, cinta: 1 }, what: 'Vendas con lo que tienes.' },
};
// la radio de onda corta: con ella pides que te rescaten
export const RADIO = { cost: { cobre: 6, electro: 4, bateria: 2, alambre: 3, cinta: 2, herram: 1 } };

const st = { built: {}, water: 0, radio: 0, food: 0, ex: {} }; // ex: cosas de la tienda (huerto, tinaco grande, adornos) // radio: 0 descompuesta, 1 armada, 2 ya llamaste
export const state = st;
let scene, api, grp = {}, lightsOn = false, gunT = 0;
const P = (x, z) => [SAFE.x + x, SAFE.z + z];
export const BENCH = { x: SAFE.x - 9, z: SAFE.z - 7 };

const std = (c, r = .85, m = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
const wood = std(0x7a5a3a), woodD = std(0x4e3a26), metal = std(0x8a8e90, .5, .6), dark = std(0x2a2c2e, .6, .3), yellow = std(0xc8a020, .55, .3), tarp = std(0x2d5f8a, .8), canvas = std(0x7c7660, .95), black = std(0x1a1a1a, .7);
let nb = false; // la pieza ya tiene su modelo
function box(g, w, h, d, m, x, y, z, ry = 0) { const me = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); me.position.set(x, y, z); me.rotation.y = ry; me.castShadow = me.receiveShadow = true; if (!nb) g.add(me); return me; }
function cyl(g, r0, r1, h, m, x, y, z, seg = 10) { const me = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, seg), m); me.position.set(x, y, z); me.castShadow = me.receiveShadow = true; if (!nb) g.add(me); return me; }
const solid = (x0, x1, z0, z1, h) => addBoxDyn(x0, x1, z0, z1, h, -1);

export function initBase(sc, a) {
  scene = sc; api = a;
  // mesa de trabajo (siempre está)
  { const g = new THREE.Group(); g.position.set(BENCH.x, 0, BENCH.z); nb = CA.base('mesa', g);
    box(g, 2.2, .1, 1, wood, 0, .9, 0); for (const [x, z] of [[-1, -.4], [1, -.4], [-1, .4], [1, .4]]) box(g, .1, .9, .1, woodD, x, .45, z);
    box(g, 2, .06, .8, woodD, 0, .3, 0); // repisa
    box(g, .25, .18, .2, dark, -.85, 1.04, -.25); box(g, .1, .1, .28, metal, -.85, 1.04, -.05); // tornillo de banco
    box(g, .5, .22, .26, std(0xa82a20, .6, .2), .6, 1.06, .2); box(g, .3, .03, .03, metal, .1, .96, -.2, .4); box(g, .06, .04, .25, woodD, -.3, .97, .15, -.6); // caja, desarmador, martillo
    box(g, .4, .3, .3, std(0x6b6050, .9), .5, .45, 0); box(g, .5, .2, .4, std(0x5a5040, .9), -.5, .42, .05); // cajas abajo
    const radio = new THREE.Group(); radio.position.set(-.15, .95, -.15); CA.base('radio', radio); box(radio, .55, .3, .3, std(0x3c3f38, .7, .2), 0, .15, 0); box(radio, .4, .12, .02, std(0x1d2a20, .3), 0, .2, .16); cyl(radio, .006, .006, 1.1, metal, .22, .85, -.1, 4); for (const x of [-.18, -.08]) cyl(radio, .03, .03, .03, black, x, .08, .16, 8).rotation.x = Math.PI / 2;
    radio.visible = false; g.add(radio); grp.radio = radio;
    nb = false; scene.add(g); solid(BENCH.x - 1.15, BENCH.x + 1.15, BENCH.z - .55, BENCH.z + .55, 1); }
  // torre de vigilancia
  { const [x, z] = P(...BUILD.tower.at), g = new THREE.Group(); g.position.set(x, 0, z); nb = CA.base('torre', g);
    for (const [a, b] of [[-1.4, -1.4], [1.4, -1.4], [-1.4, 1.4], [1.4, 1.4]]) box(g, .22, 6.5, .22, woodD, a, 3.25, b);
    for (const y of [1.6, 3.4]) for (const [w, d, a, b] of [[3, .1, 0, -1.4], [3, .1, 0, 1.4], [.1, 3, -1.4, 0], [.1, 3, 1.4, 0]]) box(g, w, .12, d, wood, a, y, b);
    box(g, 3.4, .16, 3.4, wood, 0, 5, 0); for (const [w, d, a, b] of [[3.4, .08, 0, -1.65], [3.4, .08, 0, 1.65], [.08, 3.4, -1.65, 0], [.08, 3.4, 1.65, 0]]) box(g, w, .9, d, wood, a, 5.55, b);
    box(g, 3.8, .12, 3.8, std(0x5a5a52, .7, .4), 0, 7.2, 0); for (const [a, b] of [[-1.6, -1.6], [1.6, -1.6], [-1.6, 1.6], [1.6, 1.6]]) box(g, .1, 1.7, .1, woodD, a, 6.3, b);
    for (let y = .3; y < 5; y += .4) box(g, .7, .06, .06, wood, 0, y, 1.75); box(g, .06, 5, .06, woodD, -.35, 2.5, 1.75); box(g, .06, 5, .06, woodD, .35, 2.5, 1.75);
    box(g, .7, .5, .5, std(0x4a5236, .9), .9, 5.35, -.9); // costales
    nb = false; g.visible = false; scene.add(g); grp.tower = g; }
  // generador y luces
  { const [x, z] = P(...BUILD.lights.at), g = new THREE.Group(); g.position.set(x, 0, z); nb = CA.base('planta', g);
    box(g, 1.4, .8, .8, yellow, 0, .55, 0); box(g, 1.5, .1, .9, dark, 0, .12, 0); box(g, .5, .4, .02, dark, -.3, .6, .41); cyl(g, .12, .12, .3, dark, .45, 1.05, 0, 8); box(g, .2, .2, .2, black, .45, .55, .41);
    const cables = new THREE.Mesh(new THREE.TorusGeometry(.3, .03, 6, 16), black); cables.rotation.x = Math.PI / 2; cables.position.set(-.9, .05, .2); g.add(cables);
    nb = false; g.visible = false; scene.add(g); grp.gen = g;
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
    for (let i = 0; i < 3; i++) { const cx = -2.2 + i * 2.2; nb = CA.base('catre', g, cx); box(g, .8, .06, 2, canvas, cx, .5, 0); for (const [a, b] of [[-.38, -.95], [.38, -.95], [-.38, .95], [.38, .95]]) box(g, .05, .5, .05, metal, cx + a, .25, b); box(g, .5, .12, .3, std(0xd8d0c0, .9), cx, .58, -.75); box(g, .78, .05, 1, std([0x6a3a2a, 0x3a4a5a, 0x5a5a3a][i], .95), cx, .55, .35); }
    nb = false; for (const [a, b] of [[-3.6, -1.6], [3.6, -1.6], [-3.6, 1.6], [3.6, 1.6]]) box(g, .1, 2.6, .1, woodD, a, 1.3, b);
    const roof = box(g, 7.6, .04, 3.8, tarp, 0, 2.65, 0); roof.rotation.z = .04;
    g.visible = false; scene.add(g); grp.beds = g; }
  buildExtras();
  sync();
}
// ---- cosas de la tienda
const GARDEN = [10, -31];
function buildExtras() {
  const fx = SZ.fireSpot?.x ?? SAFE.x, fz = SZ.fireSpot?.z ?? SAFE.z;
  { const [x, z] = P(...GARDEN), g = new THREE.Group(); g.position.set(x, 0, z); const soil = std(0x4a3424, 1), leaf = std(0x4f7a2e, .9), leaf2 = std(0x6a9a3a, .9), tom = std(0xb8321e, .6);
    for (let r = 0; r < 3; r++) { box(g, 6, .18, .9, soil, 0, .09, -1.6 + r * 1.6); for (let i = 0; i < 6; i++) { const px = -2.5 + i, pz = -1.6 + r * 1.6; const l = new THREE.Mesh(new THREE.IcosahedronGeometry(.24 + (i + r) % 3 * .05, 0), (i + r) % 2 ? leaf : leaf2); l.position.set(px, .38, pz); l.scale.y = .8; l.castShadow = true; g.add(l); if (r === 1 && i % 2) { const t = new THREE.Mesh(new THREE.SphereGeometry(.06, 6, 5), tom); t.position.set(px + .12, .42, pz + .14); g.add(t); } } }
    for (const [a, b] of [[-3.2, -2.3], [3.2, -2.3], [-3.2, 2.3], [3.2, 2.3]]) box(g, .08, .7, .08, woodD, a, .35, b);
    for (const b of [-2.3, 2.3]) box(g, 6.4, .05, .04, woodD, 0, .6, b); for (const a of [-3.2, 3.2]) box(g, .04, .05, 4.6, woodD, a, .6, 0);
    g.visible = false; scene.add(g); grp.garden = g; }
  { const g = new THREE.Group(); g.position.set(fx, 0, fz - 4.8); const fab = std(0x6a3a2a, .95), fab2 = std(0x3a4a5a, .95);
    const sofa = (x, ry, m) => { if (CA.base('sofa', g, x, ry)) return; const s2 = new THREE.Group(); s2.position.set(x, 0, 0); s2.rotation.y = ry; box(s2, 1.8, .4, .8, m, 0, .3, 0); box(s2, 1.8, .5, .2, m, 0, .65, -.35); box(s2, .2, .3, .8, m, -.85, .55, 0); box(s2, .2, .3, .8, m, .85, .55, 0); g.add(s2); };
    sofa(-1.3, .35, fab); sofa(1.3, -.35, fab2); box(g, 1, .06, .6, wood, 0, .42, .6); for (const [a, b] of [[-.42, .35], [.42, .35], [-.42, .85], [.42, .85]]) box(g, .05, .4, .05, woodD, a, .2, b);
    g.rotation.y = 0; g.visible = false; scene.add(g); grp.sofas = g; }
  { const g = new THREE.Group(), cols = [0xc0392b, 0x2e86c1, 0xf1c40f, 0x27ae60];
    [[-30, -41], [30, -41], [-30, 41], [30, 41], [-41, -12], [41, -12], [-41, 14], [41, 14]].forEach(([a, b], i) => { const [x, z] = P(a, b); cyl(g, .04, .05, 4.5, dark, x, 2.25, z, 6); const f = new THREE.Mesh(new THREE.PlaneGeometry(1.1, .7), new THREE.MeshStandardMaterial({ color: cols[i % 4], side: THREE.DoubleSide, roughness: .9 })); f.position.set(x + .56, 4.05, z); f.rotation.y = i * .7; f.userData.ph = i; g.add(f); });
    g.visible = false; scene.add(g); grp.flags = g; }
  { const g = new THREE.Group(), pts = [[-12, -12], [12, -12], [12, 12], [-12, 12]].map(([a, b]) => P(a, b)), bulbs = [];
    const mats = [0xff5a4a, 0x4ad0ff, 0xffd34a, 0x7dff6a, 0xff7ad9].map(c => new THREE.MeshStandardMaterial({ color: 0x222222, emissive: c, emissiveIntensity: 0 }));
    for (const [x, z] of pts) cyl(g, .05, .06, 3.6, woodD, x, 1.8, z, 6);
    for (let i = 0; i < 4; i++) { const [ax, az] = pts[i], [bx, bz] = pts[(i + 1) % 4]; for (let k = 1; k < 16; k++) { const t = k / 16, b = new THREE.Mesh(new THREE.SphereGeometry(.07, 6, 5), mats[k % 5]); b.position.set(ax + (bx - ax) * t, 3.5 - Math.sin(t * Math.PI) * .9, az + (bz - az) * t); g.add(b); bulbs.push(b); } }
    g.userData.mats = mats; g.visible = false; scene.add(g); grp.strings = g; }
}
export function setExtras(owned) { st.ex = {}; for (const k of ['garden', 'bigtank', 'flags', 'sofas', 'strings']) st.ex[k] = owned.has(k); if (st.ex.bigtank) st.built.tank = true; sync(); }
const boxes = {};
function sync() {
  const b = st.built;
  if (grp.garden) { grp.garden.visible = !!st.ex.garden; grp.sofas.visible = !!st.ex.sofas; grp.flags.visible = !!st.ex.flags; grp.strings.visible = !!st.ex.strings; }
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
  for (const [k, d] of Object.entries(CRAFT)) { if (d.once && api.crafted?.(k)) { opts.push({ label: `${d.name} ✓`, sub: 'Ya la tienes', disabled: true }); continue; } const ok = has(d.cost, mat); opts.push({ label: d.name, sub: `${d.what} · ${costTxt(d.cost, mat)}`, disabled: !ok, act: () => { pay(d.cost, mat); return api.craft(k); } }); }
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
  if (st.ex.garden) { const [x, z] = P(...GARDEN); if (d(x, z) < 4.2) { const n = Math.floor(st.food); return n > 0 ? { label: `Cosechar el huerto (${n} ${n === 1 ? 'comida' : 'comidas'})`, now: () => { st.food -= n; api.giveFood?.(n); } } : { label: 'Huerto', info: 'Todavía no hay nada que cosechar: da una comida cada 8 horas.' }; } }
  if (st.built.beds) { const [x, z] = P(...BUILD.beds.at); if (d(x, z) < 4) return api.canSleep() ? { label: 'Dormir hasta la mañana', now: () => api.sleep() } : { label: 'Catres', info: 'Solo puedes dormir de noche (de 8 de la noche a 5 de la mañana) y sin zombies cerca.' }; }
  return null;
}

const _a = new THREE.Vector3(), _b = new THREE.Vector3();
export function update(dt, gm, ctx) {
  // agua: una botella cada 6 horas del juego (el doble con lluvia), máximo 4
  if (st.built.tank) st.water = Math.min(st.ex.bigtank ? 10 : 4, st.water + gm / 360 * (ctx.rain > .3 ? 2 : 1) * (st.ex.bigtank ? 2 : 1));
  if (st.ex.garden) st.food = Math.min(4, st.food + gm / 480);
  if (st.ex.flags && grp.flags.visible) for (const f of grp.flags.children) if (f.userData.ph !== undefined) f.rotation.y += Math.sin(performance.now() / 600 + f.userData.ph) * dt * .4;
  // luces de noche
  const night = ctx.hour < 6.2 || ctx.hour >= 19.5, on = !!st.built.lights && night;
  if (grp.strings) { const sOn = night && st.ex.strings; if (grp.strings.userData.on !== sOn) { grp.strings.userData.on = sOn; for (const m of grp.strings.userData.mats) m.emissiveIntensity = sOn ? 2.5 : 0; } }
  if (on !== lightsOn) { lightsOn = on; grp.bulbM.emissiveIntensity = on ? 3 : 0; for (const o of grp.lights.children) if (o.isPointLight) o.intensity = on ? 900 : 0; }
  // el vigía de la torre
  if (st.built.tower && ctx.guards > 0 && (gunT -= dt) <= 0) {
    gunT = 2.2; const [tx, tz] = P(...BUILD.tower.at); _a.set(tx, 6.2, tz);
    let best = null, bd = 58; for (const z of ctx.zombies) { if (!z.alive) continue; const zp = z.obj.position, dd = Math.hypot(zp.x - SAFE.x, zp.z - SAFE.z); if (dd < bd) { bd = dd; best = z; } }
    if (best) { const zp = best.obj.position; _b.set(zp.x - tx, 0, zp.z - tz).normalize(); ctx.sound?.('shot', _a); if (Math.random() < .7) ctx.damage(best, Math.random() < .35 ? 60 : 40, Math.random() < .35, _b); }
  }
}
export function serialize() { return { b: Object.keys(st.built).filter(k => st.built[k]), w: +st.water.toFixed(2), r: st.radio, f: +st.food.toFixed(2) }; }
export function load(d) { st.built = {}; st.water = 0; st.radio = 0; st.food = 0; if (d) { for (const k of d.b || []) if (BUILD[k]) st.built[k] = true; st.water = d.w || 0; st.radio = d.r || 0; st.food = d.f || 0; } for (const k of Object.keys(boxes)) if (!st.built[k]) { removeBox(boxes[k]); delete boxes[k]; } sync(); }
export const lit = () => lightsOn;
