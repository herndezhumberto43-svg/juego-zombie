import './al-dia.js'; // página y código de la misma versión
import './guard.js'; // primero: el juego solo arranca en su sitio oficial
import './lang.js'; // idioma: antes que todo lo que dibuja textos
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { R, clamp, damp, collide, buildGrid, rayBoxes, rayHit, setSeed, groundAt } from './util.js';
import { buildWorld, updateWorld, interiors, itemSpots, SAFE, PARK, roadPoint, HALF, GRID, ROAD, blocks, fires, decalGeo, decalMat, addFire, SZ, updateSafeZone, checkpoints, rampAt, buildingUsable, setBuildingHooks, updateBuildings, setWorldAge, cars, BLD, curbAt } from './world.js';
import * as T from './terrain.js';
import { initFloor, floorOff } from './floor.js';
import { initZombies, spawnZombie, spawnCorpse, updateZombies, rayZombies, damage, noise, zombies, validSpawn, ZMOD, setNav } from './zombies.js';
import * as A from './audio.js';
import * as C from './colony.js';
import * as CZ from './citizens.js';
import * as SW from './sewer.js';
import * as RA from './raiders.js';
import * as ACCT from './account.js';
import * as UIX from './ui.js';
import * as SKL from './skills.js';
import * as VER from './version.js';
import * as SR from './search.js';
import * as D from './drive.js';
import * as BS from './base.js';
import * as RS from './rescue.js';
import * as CN from './cine.js';
import * as MS from './missions.js';
import { buildHuman, makeAnim, gameBones, CAST, pose, disposeHuman } from './human.js';
import * as SHOP from './shop.js';
import * as DOG from './dog.js';
import * as AP from './actpose.js';
import { SPECIES } from './fauna.js';
import * as GE from './gente.js';
import * as RE from './real.js';
import * as MU from './mundo.js';
import * as CI from './cielo.js';
import * as PI from './piel.js';
import * as SU from './suelo.js';
import * as AN from './animales.js';
import { ponJugador } from './jugador.js';
import * as DES from './descarga.js';
import * as RO from './ropa.js';
import * as INV from './inventario.js';
import { IC, ICA, ponIconos } from './iconos.js';
import { isEN } from './lang.js';

const $ = id => document.getElementById(id);
const isTouch = matchMedia('(pointer: coarse)').matches;
// la sesión se abre mientras carga el mundo
const accP = ACCT.initAccount();
let PREFS = { ...ACCT.PREFS_DEF };

// ---------------------------------------------------------------- render
const canvas = $('game');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.toneMapping = THREE.CustomToneMapping; renderer.toneMappingExposure = 1;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = matchMedia('(pointer: coarse)').matches ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap; // en cel/tablet: sombras más baratas
const scene = new THREE.Scene();
const FOG = new THREE.Color(0xb3b8b8);
scene.fog = new THREE.FogExp2(FOG, .0075); scene.background = FOG.clone();
const camera = new THREE.PerspectiveCamera(62, 1, .1, 1700);
function resize() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
addEventListener('resize', resize);

const sky = CI.cupula(); scene.add(sky);
const sun = new THREE.DirectionalLight(0xfff0dc, 2.6); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048); const sc = sun.shadow.camera; sc.left = -38; sc.right = 38; sc.top = 38; sc.bottom = -38; sc.near = 1; sc.far = 220; sun.shadow.bias = -.0004; sun.shadow.normalBias = .03;
scene.add(sun, sun.target);
const hemi = new THREE.HemisphereLight(0xcfd8e0, 0x4a4236, .55); scene.add(hemi);
const roomLight = new THREE.PointLight(0xfff0d8, 0, 16, 1.4); scene.add(roomLight);
const flash = new THREE.SpotLight(0xfff4e0, 0, 38, .42, .5, 1.3); scene.add(flash, flash.target);
const muzzleLight = new THREE.PointLight(0xffc070, 0, 14, 2); scene.add(muzzleLight);

// ---------------------------------------------------------------- carga
const manager = new THREE.LoadingManager();
const BAJADA = DES.pide().catch(e => { console.warn('descarga', e); return false; });
const GL = new GLTFLoader(manager);
setSeed(20261219);
let gSoldier, gMich, gRpm, hdr, gAnimals = {};
// en claude.ai los modelos van como texto base64 (.b64.txt); en local, el .glb directo
// en GitHub Pages también están los .glb: se cargan directo (más rápido)
const LOCAL = (/^(localhost|127\.|192\.168\.)/.test(location.hostname) || location.hostname.endsWith('github.io') || !!window.PORTAL) && !location.search.includes('b64');
let loadedN = 0;
async function model(n) {
  let g;
  if (LOCAL) g = await GL.loadAsync('./assets/' + n);
  else {
    const r = await fetch('./assets/' + n + '.b64.txt'); if (!r.ok) throw new Error(n + ' (' + r.status + ')');
    const bin = atob((await r.text()).trim()); const u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    g = await GL.parseAsync(u.buffer, './assets/');
  }
  DES.barra(++loadedN / 8 * .12); return g;
}
try {
  [gSoldier, gMich, gRpm, hdr] = await Promise.all([model('Soldier.glb'), model('Michelle.glb'), model('rpm.glb'), new THREE.TextureLoader(manager).loadAsync('./fotos/ambiente.jpg')]);
  hdr.mapping = THREE.EquirectangularReflectionMapping; hdr.colorSpace = THREE.SRGBColorSpace;
  // animales (si alguno falla, el juego sigue sin él)
  const an = ['Horse', 'Fox', 'Stork', 'Parrot', 'Flamingo']; const ag = await Promise.allSettled(an.map(n => model(n + '.glb')));
  ag.forEach((r, i) => { if (r.status === 'fulfilled') gAnimals[an[i]] = r.value; else console.warn('animal', an[i], r.reason); });
} catch (e) { $('loadTxt').textContent = 'No se pudo cargar: ' + e.message; throw e; }
$('loadTxt').textContent = 'Preparando los modelos realistas…'; await BAJADA; try { await GE.prepara(renderer, undefined, undefined, k => DES.barra(.12 + .2 * k)); GE.SUELO.h = (x, z) => T.walkHeight(x, z); } catch (e) { console.warn('realista', e); }
try { await PI.prepara(renderer); } catch (e) { console.warn('superficies', e); }
try { await AN.prepara(renderer); DES.barra(.36); await RE.prepara(renderer, scene, MU.IDS, (n, t) => DES.barra(.36 + .52 * n / t)); } catch (e) { console.warn('realista', e); }
$('loadTxt').textContent = 'Construyendo la ciudad…'; DES.barra(.92);
await new Promise(r => setTimeout(r, 30));
const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromEquirectangular(hdr).texture; scene.environmentIntensity = .55; hdr.dispose(); pm.dispose();
const preWorld = new Set(scene.children);
buildWorld(scene); buildGrid(); setNav(interiors);
const cityObjs = scene.children.filter(o => !preWorld.has(o)); if (MU.listo()) SU.prepara({ scene, alto: T.heightAt, blocks, SAFE, PARK, HALF, GRID, ROAD, WALK: 4 }); let cityShown = true;
$('loadTxt').textContent = 'Construyendo el campo, el bosque y la sierra…'; DES.barra(.97);
await new Promise(r => setTimeout(r, 30));
initZombies(scene, gSoldier, gMich, gRpm);

// ---------------------------------------------------------------- jugador
const player = { pos: new THREE.Vector3(SAFE.x + 3, 0, SAFE.z + 8), heading: Math.PI, vel: new THREE.Vector3(), running: false, crouch: false, prone: false, stance: 0, vy: 0, ground: 0,
  hp: 100, food: 100, water: 100, energy: 100, inv: { can: 1, water: 1, med: 0, meat: 0, cooked: 0, kit: 0 }, mat: SR.freshMat(), kills: 0, alive: true,
  weapon: 'pistol', guarda: {}, owned: { pistol: true, machete: true, rifle: false, shotgun: false, crossbow: false, revolver: false, sniper: false, bow: false, axe: false, bat: false }, mags: { pistol: 12, rifle: 24, shotgun: 6, crossbow: 1, revolver: 6, sniper: 5, bow: 1 }, ammo: { pistol: 36, rifle: 0, shells: 0, bolts: 0 }, dur: {}, pack: {}, sk: SKL.fresh(), seenMul: 1 };
const lv = k => SKL.level(player.sk[k]);
function xp(k, n) { if (gameMin < SHOP.SHOP.xp2) n *= 2; SKL.addXP(player.sk, k, n, (key, l) => { A.pickup(); toast(`${SKL.SK[key].name} subió a nivel ${l}. ${SKL.SK[key].up}.`, 4); }); }
// armas: daño por tiro (la cabeza multiplica x3 en zombies.js), cadencia, dispersión, ruido
const WPN = {
  pistol: { id: 'pistol', name: 'PISTOLA', mag: 12, ammo: 'pistol', dmg: [30, 38], cd: .26, spread: [.007, .03], pellets: 1, range: 110, noise: 55, kick: .04, reload: 1.3, snd: 'pistol', ammoName: 'balas de pistola' },
  rifle: { id: 'rifle', name: 'RIFLE', mag: 24, ammo: 'rifle', dmg: [30, 40], cd: .12, spread: [.006, .025], pellets: 1, range: 160, noise: 70, kick: .05, reload: 1.9, snd: 'rifle', ammoName: 'balas de rifle' },
  shotgun: { id: 'shotgun', name: 'ESCOPETA', mag: 6, ammo: 'shells', dmg: [13, 19], cd: .85, spread: [.045, .065], pellets: 8, range: 38, noise: 90, kick: .13, reload: 2.6, snd: 'shotgun', ammoName: 'cartuchos' },
  // ballesta (tienda): casi sin ruido, un virote a la vez; a la cabeza tumba a cualquiera
  crossbow: { id: 'crossbow', name: 'BALLESTA', mag: 1, ammo: 'bolts', dmg: [85, 100], cd: .9, spread: [.003, .015], pellets: 1, range: 90, noise: 6, kick: .03, reload: 1.5, snd: 'crossbow', ammoName: 'flechas', silent: true, wear: .25 },
  revolver: { id: 'revolver', name: 'REVÓLVER', mag: 6, ammo: 'pistol', dmg: [55, 68], cd: .5, spread: [.005, .026], pellets: 1, range: 120, noise: 65, kick: .09, reload: 2.2, snd: 'pistol', ammoName: 'balas de pistola', wear: .3 },
  sniper: { id: 'sniper', name: 'FRANCOTIRADOR', mag: 5, ammo: 'rifle', dmg: [95, 120], cd: 1.25, spread: [.0008, .04], pellets: 1, range: 260, noise: 95, kick: .16, reload: 2.6, snd: 'rifle', ammoName: 'balas de rifle', scope: true, wear: .35 },
  bow: { id: 'bow', name: 'ARCO', mag: 1, ammo: 'bolts', dmg: [60, 75], cd: .6, spread: [.004, .02], pellets: 1, range: 70, noise: 3, kick: .02, reload: .8, snd: 'crossbow', ammoName: 'flechas', silent: true, wear: .2 },
  machete: { id: 'machete', name: 'MACHETE', melee: true, dmg: [55, 70], cd: .62, wear: .8 },
  axe: { id: 'axe', name: 'HACHA', melee: true, dmg: [65, 82], cd: .78, wear: .6 },
  bat: { id: 'bat', name: 'BATE', melee: true, dmg: [42, 55], cd: .45, wear: 1 },
  mano: { id: 'mano', name: 'MANO', melee: true, dmg: [18, 26], cd: .5 }, // manos libres: no carga arma; pega con el puño
};
for (const [k, v] of [['pistol', .2], ['rifle', .12], ['shotgun', .5]]) WPN[k].wear = v;
const ORDER = ['pistol', 'revolver', 'rifle', 'sniper', 'shotgun', 'crossbow', 'bow', 'machete', 'axe', 'bat'];
const LONG = new Set(['rifle', 'sniper', 'shotgun', 'crossbow', 'bow', 'axe', 'bat']); // se cargan en la espalda
const dur = k => player.dur[k] ?? 100;
// armas que llevas encima: 2 largas, 1 corta y 1 de golpe. Las demás se quedan en la bodega (player.guarda) o en el suelo.
const CLASE = k => k === 'pistol' || k === 'revolver' ? 'corta' : WPN[k].melee ? 'cuerpo' : 'larga', CUPO = { larga: 2, corta: 1, cuerpo: 1 };
const lleva = c => ORDER.filter(k => player.owned[k] && CLASE(k) === c);
const conmigo = () => [...lleva('larga'), ...lleva('corta'), ...lleva('cuerpo'), 'mano'];
const esMia = k => !!(player.owned[k] || player.guarda[k]);
const sale = k => { const c = CLASE(k), l = lleva(c); return l.length < CUPO[c] ? null : l.includes(player.weapon) ? player.weapon : l[l.length - 1]; }; // la que dejarías para tomar otra de la misma clase
// mejoras de la tienda: mira (rifle y francotirador) y silenciador (pistola)
function wstat(w) {
  if (w.id === 'pistol' && SHOP.has('silencer')) return { ...w, noise: 12, silent: true };
  if ((w.id === 'rifle' || w.id === 'sniper') && SHOP.has('scope')) return { ...w, spread: [w.spread[0] * .45, w.spread[1]], scope: true };
  return w;
}
// munición que sale al buscar: los virotes vienen en pocas piezas
const lootN = (g, n) => WPN[g].ammo === 'bolts' ? Math.max(1, Math.round(n / 4)) : g === 'sniper' ? Math.max(1, Math.round(n / 3)) : n;
// mag y reserve siguen existiendo (los usan la colonia y el guardado viejo): apuntan al arma en la mano
Object.defineProperty(player, 'mag', { get() { return player.mags[player.weapon] ?? 0; }, set(v) { if (player.mags[player.weapon] !== undefined) player.mags[player.weapon] = v; } });
Object.defineProperty(player, 'reserve', { get() { return player.ammo[WPN[player.weapon].ammo || 'pistol']; }, set(v) { player.ammo[WPN[player.weapon].ammo || 'pistol'] = Math.max(0, v | 0); } });
const pg = new THREE.Group(); scene.add(pg);
// el jugador: persona hecha con código (cuerpo, cara, ropa) con esqueleto; mismas posturas que la gente del refugio
const pHuman = buildHuman(CAST.mateo); const mateo = pHuman.root; pg.add(mateo);
const pmix = makeAnim(pHuman, { Air: 'air', Squat: 'squat' }); const PA = pmix.acts;
const PB = gameBones(pHuman);
// ropa de la tienda: se arma otra persona con la misma estatura y se le pasa su malla (mismo esqueleto)
const OUTFIT = {
  mateo: {},
  lenador: { top: 0x8a2a22, topStyle: 'flannel', shirt: 0x2a2a2a, pants: 0x34425e, extras: ['backpack', 'cap', 'gloves'], capColor: 0x3a3a30, packColor: 0x5a3a22 },
  moto: { top: 0x161618, topStyle: 'jacket', shirt: 0x2a2a2c, pants: 0x1e1e22, shoes: 0x141414, extras: ['glasses', 'gloves'] },
  policia: { top: 0x1c2a44, topStyle: 'jacket', shirt: 0x2a3a5a, pants: 0x1a2236, shoes: 0x141414, extras: ['vest', 'cap', 'gloves'], vestColor: 0x1a1a1e, capColor: 0x14182a },
  bombero: { top: 0xb09a52, topStyle: 'jacket', shirt: 0x3a3a3a, pants: 0xa08a48, shoes: 0x1a1a1a, extras: ['helmet', 'gloves', 'cargo'], helmetColor: 0xb02a1e },
  granjero: { top: 0x3a6a3a, topStyle: 'flannel', shirt: 0xd8d4c8, pants: 0x5a4a30, shoes: 0x4a3524, extras: ['cap', 'gloves'], capColor: 0x6a5a3a },
  harapos: { top: 0x6a5e4a, topStyle: 'tshirt', shirt: 0x6a5e4a, pants: 0x4a4234, shoes: 0x3a3028, extras: ['backpack'], packColor: 0x4a4436 },
  deportivo: { top: 0xa8302a, topStyle: 'hoodie', shirt: 0xe8e8e4, pants: 0x1e1e22, shoes: 0xe8e8e4, shoeStyle: 'sneaker', extras: [] },
  estudiante: { top: 0x2a3a7a, topStyle: 'hoodie', shirt: 0xd8d4c8, pants: 0x2e3a52, shoes: 0x1a1a1a, shoeStyle: 'sneaker', extras: ['backpack'], packColor: 0x8a2a22 },
  mecanico: { top: 0x2a4a7a, topStyle: 'jacket', shirt: 0x2a4a7a, pants: 0x2a4a7a, shoes: 0x1a1a1a, extras: ['cap', 'gloves', 'cargo'], capColor: 0x1a2a4a },
  vaquero: { top: 0x5a7aa8, topStyle: 'flannel', shirt: 0xd8d4c8, pants: 0x2e3a52, shoes: 0x6a4424, extras: ['cap'], capColor: 0x6a4a2a },
  doctor: { top: 0xeeeeea, topStyle: 'jacket', shirt: 0x6a9ac8, pants: 0x4a7aa8, shoes: 0xe8e8e4, shoeStyle: 'sneaker', extras: ['glasses'] },
  quimico: { top: 0xd8c030, topStyle: 'hoodie', shirt: 0xd8c030, pants: 0xd8c030, shoes: 0x1a1a1a, extras: ['helmet', 'glasses', 'gloves'], helmetColor: 0xe8e8e4 },
  militar: { top: 0x4b5236, topStyle: 'jacket', shirt: 0x3a3e2c, pants: 0x4a4e36, shoes: 0x2a2418, extras: ['vest', 'helmet', 'gloves', 'cargo', 'backpack'], vestColor: 0x3a3e2c, helmetColor: 0x3c4230, packColor: 0x3e4230 },
};
// accesorios: se suman a la ropa que lleves (el casco quita la gorra)
const ACCX = { acc_cap: 'cap', acc_glasses: 'glasses', acc_helmet: 'helmet', acc_vest: 'vest' };
function lookDef(id, acc = []) {
  const d = { ...CAST.mateo, ...(OUTFIT[id] || {}) }; const ex = new Set(d.extras || []);
  for (const a of acc) if (ACCX[a]) ex.add(ACCX[a]);
  if (ex.has('helmet')) ex.delete('cap');
  d.extras = [...ex]; if (acc.includes('acc_vest') && !(OUTFIT[id] || {}).vestColor) d.vestColor = 0x3a3e2c; if (acc.includes('acc_helmet') && !(OUTFIT[id] || {}).helmetColor) d.helmetColor = 0x3c4230;
  return d;
}
let outfitNow = 'mateo';
function setOutfit(id) {
  const key = id + '|' + [...SHOP.SHOP.acc].sort().join(',');
  if (!OUTFIT[id] || key === outfitNow) return; outfitNow = key; PJ?.viste(id, [...SHOP.SHOP.acc]);
  const h = buildHuman(lookDef(id, [...SHOP.SHOP.acc])), old = pHuman.mesh.geometry;
  pHuman.mesh.geometry = h.mesh.geometry; old.dispose(); h.mesh.material.dispose(); h.mesh.skeleton.dispose();
}
const BREEDS = ['criollo', 'pastor', 'husky', 'xolo'];
let THUMB_GUN = {}; // se llena cuando existen los modelos
// imágenes de la tienda: se dibujan una vez con el mismo motor, fuera de la pantalla
const thumbs = {};
function shopThumb(id) { return thumbs[id] ||= new Promise(res => requestAnimationFrame(() => { try { res(renderThumb(id)); } catch (e) { console.warn('miniatura', e); res(null); } })); }
function renderThumb(id) {
  const W = 400, Hh = 300, sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, W / Hh, .05, 50);
  sc.add(new THREE.HemisphereLight(0xe8eef6, 0x4a3e30, 1.5)); const dl = new THREE.DirectionalLight(0xffe6c8, 2.4); dl.position.set(2, 4, 3); sc.add(dl); const bl = new THREE.DirectionalLight(0x9ab8ff, .8); bl.position.set(-3, 2, -2); sc.add(bl);
  let done = () => {};
  if ((OUTFIT[id] || ACCX[id]) && GE.GE.listo) { const h = RO.cuerpo(GE.GE.sexo, ACCX[id] ? 'mateo' : id, ACCX[id] ? [id] : []); h.setLod(0); h.base({ [h.set + '.idle']: 1 }, .1); h.avanza(.1); h.pose(); h.root.rotation.y = -.55; sc.add(h.root); cam.position.set(.35, 1.2, 3.6); cam.lookAt(0, .93, 0); done = () => h.dispose(); }
  else if (OUTFIT[id] || ACCX[id]) { const h = buildHuman(ACCX[id] ? lookDef('mateo', [id]) : lookDef(id)); pose(h, 'idle', 1.2); h.root.rotation.y = -.55; sc.add(h.root); cam.position.set(.35, 1.2, 3.6); cam.lookAt(0, .93, 0); done = () => disposeHuman(h); }
  else if (id === 'dog' || BREEDS.includes(id)) { const b = SPECIES.dog.make({ breed: id === 'dog' ? 'criollo' : id }); const m = b.rig.mesh; const g = new THREE.Group(); g.add(m); g.rotation.y = -2.2; sc.add(g); cam.position.set(.2, .75, 2.2); cam.lookAt(0, .35, 0); done = () => { m.geometry.dispose(); m.skeleton?.dispose?.(); }; }
  else if (THUMB_GUN[id] || id === 'crossbow') { // se encuadra solo: lo largo del arma queda de lado a lado
    const g = (THUMB_GUN[id]?.[0] || gunMesh.crossbow).clone(true); g.visible = true; g.position.set(0, 0, 0); g.rotation.set(0, 0, 0); sc.add(g);
    let bx = new THREE.Box3().setFromObject(g), sz = bx.getSize(new THREE.Vector3()); if (sz.z > sz.x) g.rotation.y = Math.PI / 2;
    g.rotation.x = .18; g.rotation.z = id === 'bow' ? 0 : .12; bx = new THREE.Box3().setFromObject(g); sz = bx.getSize(new THREE.Vector3()); const c = bx.getCenter(new THREE.Vector3());
    const d = Math.max(sz.x / cam.aspect, sz.y) / 2 / Math.tan(15 * Math.PI / 180) * 1.18 + sz.z / 2; cam.position.set(c.x, c.y + d * .12, c.z + d); cam.lookAt(c); }
  else return null;
  const rt = new THREE.WebGLRenderTarget(W, Hh), cc = renderer.getClearColor(new THREE.Color()), ca = renderer.getClearAlpha();
  renderer.setRenderTarget(rt); renderer.setClearColor(0, 0); renderer.clear(); renderer.render(sc, cam);
  const px = new Uint8Array(W * Hh * 4); renderer.readRenderTargetPixels(rt, 0, 0, W, Hh, px);
  renderer.setRenderTarget(null); renderer.setClearColor(cc, ca); rt.dispose(); done();
  // el destino guarda luz lineal: se pasa a sRGB (con un tope suave) y se voltea
  const cv = document.createElement('canvas'); cv.width = W; cv.height = Hh; const cx = cv.getContext('2d'), im = cx.createImageData(W, Hh), lut = new Uint8ClampedArray(256);
  for (let i = 0; i < 256; i++) { const l = i / 255, t = l / (1 + l * .35) * 1.2; lut[i] = Math.round(255 * (t <= .0031308 ? 12.92 * t : 1.055 * Math.pow(t, 1 / 2.4) - .055)); }
  for (let y = 0; y < Hh; y++) for (let x = 0; x < W; x++) { const s = ((Hh - 1 - y) * W + x) * 4, d = (y * W + x) * 4; im.data[d] = lut[px[s]]; im.data[d + 1] = lut[px[s + 1]]; im.data[d + 2] = lut[px[s + 2]]; im.data[d + 3] = px[s + 3]; }
  cx.putImageData(im, 0, 0); return cv.toDataURL('image/png');
}

// rifle hecho con piezas
const rifle = new THREE.Group();
{
  const dark = new THREE.MeshStandardMaterial({ color: 0x1b1c1e, roughness: .45, metalness: .7 }), wood = new THREE.MeshStandardMaterial({ color: 0x4a3322, roughness: .7 });
  const add = (g, m, x, y, z) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = true; rifle.add(o); return o; };
  add(new THREE.BoxGeometry(.06, .09, .5), dark, 0, 0, .08);              // cajón de mecanismos
  add(new THREE.CylinderGeometry(.014, .014, .42, 8).rotateX(Math.PI / 2), dark, 0, .015, .54); // cañón
  add(new THREE.BoxGeometry(.065, .07, .26), wood, 0, -.005, .4);          // guardamanos
  add(new THREE.BoxGeometry(.05, .12, .26), wood, 0, -.03, -.27).rotation.x = .12; // culata
  add(new THREE.BoxGeometry(.04, .16, .07), dark, 0, -.11, .14).rotation.x = .25;  // cargador
  add(new THREE.BoxGeometry(.035, .1, .05), wood, 0, -.08, -.04).rotation.x = -.3; // empuñadura
  add(new THREE.BoxGeometry(.03, .04, .12), dark, 0, .07, .05);            // mira
}
scene.add(rifle);
rifle.userData.tip = new THREE.Object3D(); rifle.userData.tip.position.set(0, .015, .76); rifle.add(rifle.userData.tip);
const gunParts = (list, tipZ) => { const g = new THREE.Group(); for (const [geo, m, x, y, z, rx] of list) { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); if (rx) o.rotation.x = rx; o.castShadow = true; g.add(o); } g.userData.tip = new THREE.Object3D(); g.userData.tip.position.set(0, .02, tipZ); g.add(g.userData.tip); g.visible = false; scene.add(g); return g; };
const steelD = new THREE.MeshStandardMaterial({ color: 0x1b1c1e, roughness: .45, metalness: .7 }), woodD = new THREE.MeshStandardMaterial({ color: 0x5a3a22, roughness: .7 }), polyD = new THREE.MeshStandardMaterial({ color: 0x2a2b2d, roughness: .8 });
const pistolM = gunParts([[new THREE.BoxGeometry(.035, .045, .2), steelD, 0, .02, .07], [new THREE.BoxGeometry(.032, .1, .045), polyD, 0, -.04, -.005, .25], [new THREE.BoxGeometry(.01, .03, .04), steelD, 0, -.015, .045]], .18);
const shotgunM = gunParts([[new THREE.CylinderGeometry(.017, .017, .62, 8).rotateX(Math.PI / 2), steelD, 0, .02, .45], [new THREE.CylinderGeometry(.014, .014, .5, 8).rotateX(Math.PI / 2), steelD, 0, -.015, .4], [new THREE.BoxGeometry(.055, .075, .26), steelD, 0, 0, .04],
  [new THREE.BoxGeometry(.05, .05, .2), woodD, 0, -.02, .36], [new THREE.BoxGeometry(.048, .11, .3), woodD, 0, -.035, -.24, .12]], .78);
const macheteM = gunParts([[new THREE.BoxGeometry(.03, .035, .13), new THREE.MeshStandardMaterial({ color: 0x18120e, roughness: .9 }), 0, 0, -.02], [new THREE.BoxGeometry(.006, .055, .46), new THREE.MeshStandardMaterial({ color: 0x9a9ea2, roughness: .3, metalness: .85 }), 0, .008, .27]], .5);
const limbM = new THREE.MeshStandardMaterial({ color: 0x23262a, roughness: .5, metalness: .4 }), strM = new THREE.MeshBasicMaterial({ color: 0xd8d2c0 });
const crossbowM = gunParts([[new THREE.BoxGeometry(.05, .06, .5), woodD, 0, -.01, .12], [new THREE.BoxGeometry(.045, .11, .22), woodD, 0, -.04, -.22, .1], [new THREE.BoxGeometry(.07, .06, .06), steelD, 0, .015, .37],
  [new THREE.CylinderGeometry(.006, .006, .42, 6).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x8a6a3a, roughness: .8 }), 0, .045, .25], [new THREE.BoxGeometry(.03, .04, .09), steelD, 0, .06, .02],
  [new THREE.BoxGeometry(.012, .07, .025), steelD, 0, -.07, .02, .3]], .5);
// brazos del arco, abiertos hacia atrás, y la cuerda tensa hasta la nuez
for (const sd of [1, -1]) {
  const limb = new THREE.Mesh(new THREE.BoxGeometry(.3, .03, .035), limbM); limb.position.set(sd * .17, .02, .33); limb.rotation.y = sd * .42; limb.castShadow = true; crossbowM.add(limb);
  const tip = new THREE.Vector3(sd * .305, .025, .265), nut = new THREE.Vector3(0, .025, .1), str = new THREE.Mesh(new THREE.BoxGeometry(.005, .005, tip.distanceTo(nut)), strM);
  str.position.copy(tip).add(nut).multiplyScalar(.5); str.lookAt(crossbowM.localToWorld(nut.clone())); crossbowM.add(str);
}
const revolverM = gunParts([[new THREE.CylinderGeometry(.011, .011, .17, 8).rotateX(Math.PI / 2), steelD, 0, .03, .12], [new THREE.CylinderGeometry(.024, .024, .05, 8).rotateX(Math.PI / 2), steelD, 0, .02, .03], [new THREE.BoxGeometry(.03, .03, .08), steelD, 0, .03, -.01],
  [new THREE.BoxGeometry(.03, .1, .045), woodD, 0, -.04, -.03, .35]], .21);
const sniperM = gunParts([[new THREE.BoxGeometry(.06, .08, .42), steelD, 0, 0, .06], [new THREE.CylinderGeometry(.012, .012, .6, 8).rotateX(Math.PI / 2), steelD, 0, .015, .55], [new THREE.BoxGeometry(.06, .1, .34), woodD, 0, -.03, -.3, .1],
  [new THREE.CylinderGeometry(.022, .022, .26, 10).rotateX(Math.PI / 2), polyD, 0, .085, .08], [new THREE.BoxGeometry(.035, .1, .05), steelD, 0, -.08, .1, .2]], .86);
const bowM = gunParts([[new THREE.BoxGeometry(.03, .1, .03), woodD, 0, 0, 0]], .3);
{ const bowW = new THREE.MeshStandardMaterial({ color: 0x6a4424, roughness: .7 }); // el arco: una curva de madera y la cuerda
  const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, .62, -.05), new THREE.Vector3(0, 0, .24), new THREE.Vector3(0, -.62, -.05));
  const limb = new THREE.Mesh(new THREE.TubeGeometry(curve, 16, .012, 6), bowW); limb.castShadow = true; bowM.add(limb);
  const str = new THREE.Mesh(new THREE.BoxGeometry(.004, 1.22, .004), strM); str.position.set(0, 0, -.05); bowM.add(str); bowM.rotation.order = 'YXZ'; }
const axeM = gunParts([[new THREE.CylinderGeometry(.016, .018, .62, 8).rotateX(Math.PI / 2), woodD, 0, 0, .2], [new THREE.BoxGeometry(.02, .14, .11), new THREE.MeshStandardMaterial({ color: 0x8a8e92, roughness: .35, metalness: .8 }), 0, .05, .48]], .5);
const batM = gunParts([[new THREE.CylinderGeometry(.034, .016, .72, 10).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x9a7a52, roughness: .75 }), 0, 0, .3]], .6);
for (let i = 0; i < 8; i++) { const n = new THREE.Mesh(new THREE.CylinderGeometry(.004, .004, .09, 4), steelD); n.position.set(Math.cos(i) * .03, Math.sin(i) * .03, .5 + (i % 4) * .045); n.rotation.z = i; n.rotation.x = Math.PI / 2 * (i % 2); batM.add(n); }
const gunMesh = GE.armasJugador({ rifle, pistol: pistolM, shotgun: shotgunM, crossbow: crossbowM, machete: macheteM, revolver: revolverM, sniper: sniperM, bow: bowM, axe: axeM, bat: batM }, scene);
const PJ = ponJugador(pg, pHuman, gunMesh);
THUMB_GUN = { revolver: [gunMesh.revolver, -1.3, [0, .1, .42], [0, 0, .07]], sniper: [gunMesh.sniper, -1.25, [0, .4, 1.55], [0, 0, .15]], bow: [gunMesh.bow, -1.4, [0, .1, 1.7], [0, 0, 0]], axe: [gunMesh.axe, -1.35, [0, .15, .9], [0, 0, .28]], bat: [gunMesh.bat, -1.35, [0, .15, .95], [0, 0, .3]] };
// pinturas de armas (tienda): cambian el metal y la madera de todas
const gunMats = { metal: new Set(), wood: new Set() };
for (const g of Object.values(gunMesh)) g.traverse(o => { if (!o.isMesh || o.material === strM) return; const m = o.material; if (m.metalness > .3 || m === polyD) gunMats.metal.add(m); else gunMats.wood.add(m); });
for (const m of [...gunMats.metal, ...gunMats.wood]) m.userData.c0 = { c: m.color.getHex(), r: m.roughness, me: m.metalness };
const SKINS = { skin1: [0x3e4a2e, 0x5a5a3a], skin2: [0x121214, 0x1d1d1f], skin3: [0xb09a6a, 0x8a7450], skin4: [0xc8ccd0, 0x7a7e82] };
function setSkin(id) {
  if (GE.GE.listo) { RO.pintaArmas(gunMesh, id); return; }
  const sk = SKINS[id];
  for (const m of gunMats.metal) { const o = m.userData.c0; m.color.setHex(sk ? sk[0] : o.c); m.metalness = id === 'skin4' ? .95 : o.me; m.roughness = id === 'skin4' ? .18 : o.r; }
  for (const m of gunMats.wood) { const o = m.userData.c0; m.color.setHex(sk ? sk[1] : o.c); }
}
let muzzleTip = gunMesh.pistol.userData.tip;
const fireTex = new THREE.CanvasTexture((() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,250,220,1)'); gr.addColorStop(.35, 'rgba(255,180,60,.9)'); gr.addColorStop(1, 'rgba(255,90,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return c; })());
const flashSpr = new THREE.Sprite(new THREE.SpriteMaterial({ map: fireTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); flashSpr.scale.setScalar(.5); flashSpr.visible = false; scene.add(flashSpr);


// objetos para recoger
const ITEM = {
  can: { name: 'lata de comida', col: 0xb8322a }, water: { name: 'botella de agua', col: 0x3a7ad8 },
  med: { name: 'botiquín', col: 0xeeeeee }, ammo: { name: 'caja de munición', col: 0x5a6a3a }, meat: { name: 'carne', col: 0x7a2a22 },
  shotgun: { name: 'escopeta', col: 0x333333 }, rifle: { name: 'rifle', col: 0x333333 },
};
const itemGeo = {
  can: new THREE.CylinderGeometry(.06, .06, .14, 12).translate(0, .07, 0), water: new THREE.CylinderGeometry(.05, .05, .26, 10).translate(0, .13, 0),
  med: new THREE.BoxGeometry(.26, .14, .18).translate(0, .07, 0), ammo: new THREE.BoxGeometry(.24, .12, .14).translate(0, .06, 0),
  meat: new THREE.SphereGeometry(.16, 10, 6).scale(1.4, .5, 1).translate(0, .07, 0),
};
const crossMat = new THREE.MeshBasicMaterial({ color: 0xcc2020 });
function makeItem(s) {
  if (s.kind === 'shotgun' || s.kind === 'rifle') { // el arma tirada en el piso
    const m = (s.kind === 'rifle' ? gunMesh.rifle : gunMesh.shotgun).clone(); m.visible = true; m.rotation.set(0, R(0, 6), Math.PI / 2); m.position.set(s.x, s.y + .05, s.z); scene.add(m);
    return { ...s, mesh: m, taken: false };
  }
  { const re = MU.articulo(s, R(0, 6)); if (re) { scene.add(re); return { ...s, mesh: re, taken: false }; } }
  const m = new THREE.Mesh(itemGeo[s.kind], new THREE.MeshStandardMaterial({ color: ITEM[s.kind].col, roughness: s.kind === 'water' ? .1 : .5, metalness: s.kind === 'can' ? .5 : 0, transparent: s.kind === 'water', opacity: s.kind === 'water' ? .8 : 1 }));
  if (s.kind === 'med') { const c1 = new THREE.Mesh(new THREE.BoxGeometry(.1, .03, .002), crossMat); c1.position.set(0, .08, .091); const c2 = c1.clone(); c2.scale.set(.3, 3.3, 1); m.add(c1, c2); }
  m.position.set(s.x, s.y, s.z); m.rotation.y = R(0, 6); m.castShadow = true; scene.add(m);
  return { ...s, mesh: m, taken: false };
}
const items = itemSpots.map(s => ({ ...makeItem(s), city: true }));
// solo se dibujan los objetos cercanos (cientos de latas y botiquines por la ciudad)
function cullItems() { const p = player.pos; for (const it of items) if (!it.taken) it.mesh.visible = (!it.city || cityShown) && Math.abs(it.x - p.x) < 80 && Math.abs(it.z - p.z) < 80; }
// escopetas en algunos retenes de policía (si ya tienes una, te dan cartuchos)
checkpoints.slice(0, 4).forEach(c => items.push(makeItem({ kind: 'shotgun', x: c.x + 1.2, y: .02, z: c.z - 1 })));

// ---------------------------------------------------------------- calidad
let quality = 1, maxZ = 18;
// resolución dinámica: si el juego va lento baja un poco la resolución (hasta 70 %) y la sube cuando sobra
const DRS = { base: 1, s: 1, acc: 0, n: 0, wait: 3 };
function drsTick(dt) {
  DRS.acc += dt; DRS.n++; if (DRS.acc < 1.5) return; const fps = DRS.n / DRS.acc; DRS.acc = DRS.n = 0; if ((DRS.wait -= 1.5) > 0) return;
  let s = DRS.s; if (fps < 42 && s > .7) s = Math.max(.7, s - .1); else if (fps > 56 && s < 1) s = Math.min(1, s + .05);
  if (s !== DRS.s) { DRS.s = s; renderer.setPixelRatio(DRS.base * s); resize(); DRS.wait = 1.5; }
}
// lo que está más allá de la niebla no se dibuja (la cámara corta donde ya no se ve nada)
let farNow = 1700;
function fitFar() { const far = Math.round(Math.min(1700, Math.max(320, 2.5 / scene.fog.density)) / 20) * 20; if (far === farNow) return; farNow = far; camera.far = far; camera.updateProjectionMatrix(); }
function applyQuality(q) {
  quality = q; const dpr = devicePixelRatio || 1;
  DRS.base = Math.min(dpr, [0.75, 1, 1.5][q]); renderer.setPixelRatio(DRS.base * DRS.s);
  sun.shadow.mapSize.set(...[[1024, 1024], [1536, 1536], [2048, 2048]][q]); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; }
  maxZ = [12, 18, 26][q]; resize(); T.setTerrainQuality?.(q); DES.calidad(q, { GE: GE.GE, RE: RE.RE, AN: AN.AN });
}
const smallScreen = Math.min(innerWidth, innerHeight) < 500;
const q0 = isTouch ? (smallScreen ? 0 : 1) : 2; applyQuality(q0);
// ---------------------------------------------------------------- mundo grande (se carga por partes)
const dormant = [];
const onStreet = (x, z) => { if (Math.abs(x) > HALF + ROAD / 2 || Math.abs(z) > HALF + ROAD / 2) return false; const m = v => { const r = ((v + HALF) % GRID + GRID) % GRID; return Math.min(r, GRID - r) < ROAD / 2 - 1.5; }; return m(x) || m(z); };
let floorLift = 0;
let started = false, paused = false, loaded = { save: null, backup: null, guest: null };
initFloor(scene);
D.init({ scene, walkHeight: T.walkHeight, inWater: T.inWater, waterY: T.WATER_Y, worldEdge: T.WORLD - 15, zombies, animals: T.animals, damage, hurtAnimal: (a, d) => T.hurtAnimal(a, d), noise, toast: (m, s) => toast(m, s),
  sound: (k, v, imp) => A.vehicle(k, v.grp.position, imp), engine: l => A.engine(l), shake: r => { recoil += r; }, hurt: d => hitPlayer(d, 'crash'), splat: p => { groundSplat.add(new THREE.Vector3(p.x, p.y + .05, p.z), UPV, R(.6, 1)); A.splat?.(p); } });
// vehículo en un lugar libre (prueba unos metros alrededor si el lugar exacto está ocupado)
function placeVehicle(key, t, x, z, ry, o) { if (D.hasKey(key)) return; for (const [dx, dz] of [[0, 0], [4, 0], [-4, 0], [0, 4], [0, -4], [7, 3], [-7, -3], [3, -7], [-3, 7], [10, 0], [0, 10]]) if (D.free(t, x + dx, z + dz, ry)) { D.spawn(key, t, x + dx, z + dz, ry, o); return; } }
placeVehicle('safe', 'pickup', SAFE.x - 34, SAFE.z - 8, Math.PI / 2, { fuel: .3 });
{ // carros con algo de gasolina en las calles de la ciudad
  const types = ['sedan', 'hatch', 'suv', 'pickup', 'taxi', 'police', 'van', 'sedan', 'hatch', 'suv', 'amb', 'pickup'];
  const near = v => { const r = ((v + HALF) % GRID + GRID) % GRID; return Math.min(r, GRID - r) < ROAD / 2; };
  for (let i = 0, n = 0; i < 80 && n < 12; i++) { const p = roadPoint(); const alongX = near(p.z); const ry = (alongX ? 0 : Math.PI / 2) + (Math.random() < .5 ? Math.PI : 0) + R(-.15, .15);
    if (Math.hypot(p.x - SAFE.x, p.z - SAFE.z) < SAFE.r + 8) continue; if (D.free(types[n], p.x, p.z, ry)) { D.spawn('city' + n, types[n], p.x, p.z, ry, { fuel: Math.random() < .3 ? 0 : R(.08, .4) }); n++; } }
}
T.setCurb(curbAt);
T.initTerrain(scene, { quality: q0, models: gAnimals, hooks: {
  player: () => ({ pos: player.pos, crouch: player.stance > 0, alive: player.alive && started }), onStreet,
  bite: (d) => { if (started && !paused) hitPlayer(d, 'dog'); }, sound: (k, p) => A.animal(k, p),
  item: (kind, x, y, z) => items.push(makeItem({ kind, x, y, z })), vehicle: placeVehicle,
  fire: (x, z, y, s) => addFire(x, z, y, s),
  corpse: (x, z) => { if (window.__started && Math.hypot(x - player.pos.x, z - player.pos.z) < 130 && validSpawn(x, z)) spawnCorpse(x, z); },
  // interiores del campo (aeropuerto, base): se puede entrar, tienen luz y los zombies saben usar la puerta
  room: r => interiors.push(r), unroom: r => { const i = interiors.indexOf(r); if (i >= 0) interiors.splice(i, 1); },
  // infectados que esperan dentro de un edificio: aparecen cuando te acercas
  spawn: (x, z, mil) => { if (!dormant.some(d => Math.abs(d.x - x) < 1 && Math.abs(d.z - z) < 1)) dormant.push({ x, z, mil }); },
} });
// edificios del centro: infectados encerrados y la escotilla de la azotea
const teleportTo = (x, y, z, msg) => { player.pos.set(x, y, z); player.vy = 0; fallTop = null; player.vel.set(0, 0, 0); A.step(false, true); if (msg) toast(msg, 3.5); };
setBuildingHooks({
  spawn: (x, z) => { if (!dormant.some(d => Math.abs(d.x - x) < 1 && Math.abs(d.z - z) < 1)) dormant.push({ x, z }); },
  teleport: teleportTo,
});
T.buildCitySilhouette(blocks);
const worldMap = T.worldMapCanvas(isTouch ? 256 : 320); // mapa rápido para arrancar
// mapa nítido: uno grande de todo el mundo y uno de detalle alrededor del jugador, pintados poco a poco
const mapHi = T.mapPainter(isTouch ? 640 : 900, -T.WORLD, -T.WORLD, 2 * T.WORLD);
let mapLoc = null, mapLocNext = null, mapView = null, mapViewNext = null; const LOC_SPAN = 700, LOC_N = isTouch ? 320 : 420;
function stepFor(pt, ms) { const t0 = performance.now(); let done = false; do done = pt.step(4); while (!done && performance.now() - t0 < ms); return done; } // pinta filas hasta gastar ms milisegundos
function mapTick() {
  const px = player.pos.x, pz = player.pos.z;
  if (!mapLocNext && (!mapLoc || Math.abs(px - (mapLoc.x0 + LOC_SPAN / 2)) > LOC_SPAN * .28 || Math.abs(pz - (mapLoc.z0 + LOC_SPAN / 2)) > LOC_SPAN * .28)) mapLocNext = T.mapPainter(LOC_N, Math.round(px - LOC_SPAN / 2), Math.round(pz - LOC_SPAN / 2), LOC_SPAN);
  if (mapOpen) { // al acercar el mapa grande, pinta en detalle lo que estás viendo
    const G = mapGeom(), span = Math.max(G.w, G.h) * G.dpr / G.k * 1.3, need = Math.max(.7, span / (isTouch ? 420 : 560));
    const ok = t => t && t.span / t.canvas.width <= need * 1.6 && Math.abs(G.v.cx - (t.x0 + t.span / 2)) < t.span * .2 && Math.abs(G.v.cz - (t.z0 + t.span / 2)) < t.span * .2;
    if (2 * T.WORLD / mapHi.canvas.width > need * 1.6 && !ok(mapView) && !ok(mapLoc) && !(mapViewNext && ok(mapViewNext))) mapViewNext = T.mapPainter(isTouch ? 420 : 560, Math.round(G.v.cx - span / 2), Math.round(G.v.cz - span / 2), Math.round(span));
    if (mapViewNext) { if (stepFor(mapViewNext, 14)) { mapView = mapViewNext; mapViewNext = null; mapRedraw(); } return; }
  }
  if (mapLocNext) { if (stepFor(mapLocNext, mapOpen || !mapLoc ? 14 : 5)) { mapLoc = mapLocNext; mapLocNext = null; mapRedraw(); } }
  else if (!mapHi.done && stepFor(mapHi, mapOpen ? 10 : 2.5)) mapRedraw();
}
window.__mapFlush = () => { for (let i = 0; i < 2; i++) { mapTick(); if (mapLocNext) { mapLocNext.step(1e9); mapLoc = mapLocNext; mapLocNext = null; } } mapHi.step(1e9); }; // solo pruebas
function mapBase(g) {
  g.drawImage(mapHi.done ? mapHi.canvas : worldMap, -T.WORLD, -T.WORLD, 2 * T.WORLD, 2 * T.WORLD);
  const tiles = [mapLoc, mapView].filter(Boolean).sort((a, b) => b.span / b.canvas.width - a.span / a.canvas.width); // el más detallado encima
  for (const q of tiles) g.drawImage(q.canvas, q.x0, q.z0, q.span, q.span);
}
T.updateTerrain(new THREE.Vector3(SAFE.x, 0, SAFE.z), 0, 0, true);
let zoneNow = null;
// colonia: misión de la zona segura y sobrevivientes
C.initColony(scene, { toast: (m, s) => toast(m, s), minutes: () => gameMin, player, giveWeapon: k => giveWeapon(k), reward: k => SHOP.reward(k),
  // conversación: el juego se detiene mientras el menú está abierto
  talk: menu => { paused = true; UIX.openTalk(menu, () => { paused = false; clock.getDelta(); updateHUD(); }); },
  // decisiones difíciles: el juego se detiene hasta que eliges
  decide: async o => { paused = true; const r = await UIX.confirmDlg({ ...o, danger: false, lock: true }); paused = false; clock.getDelta(); updateHUD(); return r; },
  busy: () => paused || !started || mapOpen || !!work || UIX.talkOpen() || !$('dlg').classList.contains('hide') });
SW.initSewer({ scene, player, teleport: teleportTo, room: r => interiors.push(r) });
CZ.initCitizens({ player, minutes: () => gameMin, reward: k => SHOP.reward(k), hud: () => updateHUD(), sound: k => k === 'bandage' ? A.bandage() : k === 'eat' ? A.eat() : null,
  talk: menu => { paused = true; UIX.openTalk(menu, () => { paused = false; clock.getDelta(); updateHUD(); }); } });
// la base: construir y fabricar con materiales
BS.initBase(scene, { mat: () => player.mat, talk: menu => { paused = true; UIX.openTalk(menu, () => { paused = false; clock.getDelta(); updateHUD(); }); },
  sound: k => { if (k === 'build') A.hammer(player.pos); }, setFenceMul: m => { C.MOD.fence = m; },
  crafted: k => k === 'bag' && (SHOP.has('bag1') || SHOP.has('bag2')),
  giveFood: n => { player.inv.can += n; A.pickup(); toast(`Cosechaste ${n} ${n === 1 ? 'comida' : 'comidas'} del huerto.`); updateHUD(); },
  craft: k => { if (k === 'med') { player.inv.med++; updateHUD(); return 'Hiciste un botiquín.'; }
    if (k === 'kit') { player.inv.kit++; updateHUD(); return 'Hiciste un kit de reparación. Úsalo desde tu mochila.'; }
    if (k === 'bag') { SHOP.SHOP.own.add('bag1'); updateHUD(); return 'Cosiste una mochila mediana: ahora cargas 55.'; }
    const guns = ORDER.filter(g => player.owned[g] && !WPN[g].melee), g = guns[Math.floor(Math.random() * guns.length)] || 'pistol', w = WPN[g], n = lootN(g, Math.round(g === 'shotgun' ? R(5, 8) : g === 'pistol' ? R(10, 16) : R(14, 22)));
    player.ammo[w.ammo] += n; updateHUD(); return `Fabricaste ${n} ${w.ammoName}.`; },
  giveWater: n => { player.inv.water += n; A.drink(); toast(`Tomaste ${n} ${n === 1 ? 'botella' : 'botellas'} de agua del tinaco.`); updateHUD(); },
  canSleep: () => { const h = (gameMin / 60) % 24; return (h >= 20 || h < 5) && !zombies.some(z => z.alive && z.obj.position.distanceTo(player.pos) < 30); },
  sleep: () => sleepTillMorning(), radio: () => RS.radioUsable() });
// el final: la radio, la cita en el aeropuerto y el helicóptero
RS.initRescue(scene, { talk: menu => { paused = true; UIX.openTalk(menu, () => { paused = false; clock.getDelta(); updateHUD(); drawObjective(); }); }, minutes: () => gameMin, toast: (m, s) => toast(m, s),
  save: () => writeSave(true), heightAt: (x, z) => T.walkHeight(x, z), sound: k => { if (k === 'flare') A.fireStart(); }, ending: () => startEnding(), music: (k, o) => A.playMusic(k, o || 0), preload: k => A.loadMusic(k) });
MS.initMissions(scene, { heightAt: (x, z) => T.walkHeight(x, z), toast: (m, s) => toast(m, s), hud: () => updateHUD(), save: () => writeSave(true), noise: (p, r) => noise(new THREE.Vector3(p.x, 0, p.z), r),
  spawn: (x, z, o = {}) => { if (!validSpawn(x, z)) return null; const zz = spawnZombie(x, z, o.run ? 'mich' : undefined, { mil: !!o.mil }); if (zz) { zz.state = 'chase'; zz.lastSeen = 0; } return zz; },
  viales: (n, why) => SHOP.give(n, why), giveWeapon: k => giveWeapon(k), weaponName: k => (WPN[k]?.name || k).toLowerCase(), matName: k => SR.MAT[k]?.name || k,
  rain: on => setRain(on), callNext: () => C.callNext(), banner: o => missionBanner(o), ctx: () => msCtx() });
CN.initCine({ scene, camera, heightAt: (x, z) => T.walkHeight(x, z), spawnZombie, zombies, validSpawn, A, $ });
RA.initRaiders(scene, { toast: (m, s) => toast(m, s), item: (kind, x, y, z) => items.push(makeItem({ kind, x, y, z })) });
let shotAt = null;
const pAxe = C.makeTool('axe'), pHammer = C.makeTool('hammer'); if (PJ) for (const x of [pAxe, pHammer]) x.children.forEach(m => m.visible = false);

// ---------------------------------------------------------------- lluvia
// de vez en cuando llueve: a veces los infectados se alteran (rondan, gritan, te buscan) y otras se quedan quietos
const W = { rain: 0, target: 0, mode: null, t: R(180, 360), boltT: 20, bolt: 0 };
const RAIN_N = [1400, 2600, 4200][Math.max(0, quality)];
const rainGeo = new THREE.BufferGeometry(); const rainPos = new Float32Array(RAIN_N * 6); const rainSeed = new Float32Array(RAIN_N * 3);
for (let i = 0; i < RAIN_N; i++) { rainSeed[i * 3] = R(-30, 30); rainSeed[i * 3 + 1] = R(0, 24); rainSeed[i * 3 + 2] = R(-30, 30); }
rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
const rainMat = new THREE.LineBasicMaterial({ color: 0xb8c4d0, transparent: true, opacity: 0, depthWrite: false, fog: false });
const rainMesh = new THREE.LineSegments(rainGeo, rainMat); rainMesh.frustumCulled = false; rainMesh.visible = false; scene.add(rainMesh);
function setRain(on, mode) {
  if (on) { W.target = R(.65, 1); W.mode = mode || (Math.random() < .55 ? 'agit' : 'still'); W.t = R(45, 120); if (started) toast(W.mode === 'agit' ? 'Empezó a llover. Los infectados se oyen alterados…' : 'Empezó a llover. Los infectados se quedaron inmóviles… muévete sin hacer ruido.', 5); }
  else { W.target = 0; W.t = R(300, 900); if (started && W.rain > .2) toast('Dejó de llover', 2.5); }
}
function updateRain(dt, camPos, indoor) {
  W.t -= dt; if (W.t <= 0) setRain(W.target === 0);
  W.rain = damp(W.rain, W.target, .35, dt); const r = W.rain;
  ZMOD.agit = W.mode === 'agit' ? clamp(r * 1.5 - .3, 0, 1) : 0; ZMOD.still = W.mode === 'still' ? clamp(r * 1.5 - .3, 0, 1) : 0;
  rainMesh.visible = r > .02 && !indoor;
  if (rainMesh.visible) {
    rainMat.opacity = .38 * r; const n = Math.floor(RAIN_N * Math.min(1, r * 1.2)); rainGeo.setDrawRange(0, n * 2);
    const fall = t * 22, wx = .9, len = .7;
    for (let i = 0; i < n; i++) {
      const sx = rainSeed[i * 3], sy = rainSeed[i * 3 + 1], sz = rainSeed[i * 3 + 2];
      const y = 24 - ((sy + fall) % 24);
      const x = camPos.x + (((sx + camPos.x * 0) % 60) + 60) % 60 - 30 + (24 - y) * .05, z = camPos.z + sz;
      const k = i * 6; rainPos[k] = x; rainPos[k + 1] = camPos.y - 8 + y; rainPos[k + 2] = z; rainPos[k + 3] = x - wx * .05; rainPos[k + 4] = camPos.y - 8 + y + len; rainPos[k + 5] = z;
    }
    rainGeo.attributes.position.needsUpdate = true;
  }
  // relámpagos y truenos
  W.bolt = Math.max(0, W.bolt - dt * 4);
  if (r > .55) { W.boltT -= dt; if (W.boltT <= 0) { W.boltT = R(18, 55); const near = Math.random() < .35; if (near) W.bolt = 1; A.thunder(near); } }
  A.setRain(r, !!indoor);
  $('clock').dataset.w = r > .25 ? (W.mode === 'agit' ? 'LLUVIA · ALTERADOS' : 'LLUVIA · QUIETOS') : '';
}

// ---------------------------------------------------------------- HUD
const ICONS = IC; ponIconos();
const STATS = [['hp', 'SALUD', '#e8584a'], ['food', 'HAMBRE', '#e0a24a'], ['water', 'SED', '#4aa3e0'], ['energy', 'ENERGÍA', '#9ad66a']];
$('stats').innerHTML = STATS.map(([k, n, c]) => `<div class="st" id="st-${k}"><span>${n}</span><div class="t"><i style="background:${c}"></i></div></div>`).join('');
const statEls = STATS.map(([k]) => [k, $('st-' + k), $('st-' + k).querySelector('i')]);
$('stats').insertAdjacentHTML('beforeend', '<div class="st pk" id="st-pack"><span>MOCHILA</span><div class="t"><i style="background:#c9a26a"></i></div><em id="packN"></em></div>');
// ---------------------------------------------------------------- mochila (lo que traes encima) y bodega (lo que dejaste en el refugio)
// Lo que juntas afuera va a la mochila, que tiene espacio limitado. Al llegar a la plaza se guarda solo en la bodega.
// Si mueres, lo que traías en la mochila se queda tirado donde caíste.
const WGT = { can: 1, water: 1, med: 1, meat: 1, cooked: 1, kit: 1, metal: 1, cobre: .5, tornillos: .1, cinta: .5, alambre: .5, bateria: .5, electro: .5, gasolina: 2, herram: 1, tela: .5, piel: 1 };
const packW = () => { let w = 0; for (const [k, n] of Object.entries(player.pack)) w += (WGT[k] || 1) * n; return Math.round(w * 10) / 10; };
const packCap = () => (SHOP.has('bag2') ? 85 : SHOP.has('bag1') ? 55 : 30) + (SHOP.SHOP.dog && SHOP.has('d_bags') ? 20 : 0);
const atRefuge = () => Math.abs(player.pos.x - SAFE.x) < SAFE.r && Math.abs(player.pos.z - SAFE.z) < SAFE.r;
const store = k => player.inv[k] !== undefined ? player.inv : player.mat;
// player.inv y player.mat son el total que tienes; player.pack es la parte que traes encima. Lo demás está en la bodega.
// Afuera solo puedes usar lo que traes; en el refugio, todo.
const PROVISION = new Set(['can', 'water', 'med', 'cooked', 'kit', 'gasolina', 'herram']); // esto no se guarda solo al llegar al refugio
const BASICO = { can: 5, water: 5, med: 3, cooked: 4, kit: 1 };
const encima = k => player.pack[k] | 0, enBodega = k => Math.max(0, (store(k)[k] | 0) - encima(k)), tengo = k => atRefuge() ? store(k)[k] | 0 : Math.min(encima(k), store(k)[k] | 0);
const cabe = k => Math.max(0, Math.floor((packCap() - packW()) / (WGT[k] || 1) + 1e-6));
const pon = (k, n) => { n = (player.pack[k] || 0) + n; if (n > 0) player.pack[k] = n; else delete player.pack[k]; };
// otras partes del juego (misiones, trueques, talleres) cambian los totales directamente: aquí se decide si eso va a la mochila o a la bodega
let antes = null; const sabe = k => { if (antes) antes[k] = store(k)[k] | 0; };
function concilia() {
  const ref = atRefuge(), ya = {};
  for (const k of [...Object.keys(player.inv), ...Object.keys(player.mat)]) {
    const n = ya[k] = store(k)[k] | 0, d = antes ? n - (antes[k] | 0) : 0;
    if (d > 0) { const t = Math.min(d, cabe(k), ref ? Math.max(0, (BASICO[k] || 0) - encima(k)) : d); if (t > 0) pon(k, t); }
    else if (d < 0 && !ref) pon(k, Math.max(d, -encima(k)));
    if (encima(k) > n) pon(k, n - encima(k));
  }
  antes = ya;
}
// gastar: afuera sale de la mochila; en el refugio, primero de la bodega
function gasta(k, n = 1) { concilia(); const b = store(k), t = Math.min(n, b[k] | 0), p = atRefuge() ? Math.max(0, t - enBodega(k)) : Math.min(t, encima(k)); if (p) pon(k, -p); b[k] -= t; sabe(k); return t; }
function cargaBasico() { concilia(); let n = 0; for (const k in BASICO) { const t = Math.min(enBodega(k), BASICO[k] - encima(k), cabe(k)); if (t > 0) { pon(k, t); n += t; } } return n; }
// guardar algo que encontraste: devuelve cuántos cupieron
function take(k, n) {
  if (n <= 0) return 0; const box = store(k); if (box[k] === undefined) return 0; concilia();
  if (atRefuge()) { box[k] += n; concilia(); return n; }
  const room = Math.floor((packCap() - packW()) / (WGT[k] || 1) + 1e-6), t = Math.max(0, Math.min(n, room));
  if (t) { box[k] += t; pon(k, t); sabe(k); }
  return t;
}
// ---- lo que dejas en el suelo: montones que se quedan ahí (y se guardan con tu partida) hasta que los tomes
let suelo = []; const MONTONES = 24;
// mochila de lona recostada: marca un montón de cosas en el suelo (y la que dejas al morir)
let bultoG = null;
function bulto() {
  if (!bultoG) {
    const blando = (w, h, d, e) => { const g = new THREE.SphereGeometry(1, 22, 16), p = g.attributes.position, f = (v, r) => Math.sign(v) * Math.abs(v) ** e * r; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + .035 * Math.sin(x * 9 + y * 7) * Math.sin(z * 8 + y * 5); p.setXYZ(i, f(x, w) * k, f(y, h) * k, f(z, d) * k); } g.computeVertexNormals(); return g; };
    const lona = new THREE.MeshStandardMaterial({ color: 0x4c4a36, roughness: .95 }), osc = new THREE.MeshStandardMaterial({ color: 0x2b281f, roughness: .9 }), met = new THREE.MeshStandardMaterial({ color: 0x8a8470, roughness: .45, metalness: .8 });
    bultoG = new THREE.Group(); const m = (g, t, x, y, z, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(g, t); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = o.receiveShadow = true; bultoG.add(o); };
    m(blando(.19, .25, .115, .55), lona, 0, .115, 0, -Math.PI / 2 + .06); m(blando(.195, .1, .125, .6), osc, 0, .13, -.17, -Math.PI / 2 + .06); m(blando(.14, .11, .05, .55), lona, 0, .225, .08, -Math.PI / 2 + .06);
    for (const s of [-1, 1]) { m(new THREE.BoxGeometry(.026, .3, .012), osc, s * .085, .247, -.02, -Math.PI / 2 + .04); m(new THREE.BoxGeometry(.036, .03, .016), met, s * .085, .253, -.04, -Math.PI / 2 + .04); m(new THREE.TorusGeometry(.13, .016, 6, 14, Math.PI), osc, s * .19, .03, 0, -Math.PI / 2, 0, -s * Math.PI / 2); }
  }
  return bultoG.clone();
}
const sueloCerca = (r = 2.3) => { let b = null, bd = r; for (const s of suelo) { const d = Math.hypot(s.x - player.pos.x, s.z - player.pos.z); if (d < bd && Math.abs(s.y - player.pos.y) < 1.6) { bd = d; b = s; } } return b; };
function quitaSuelo(b) { if (b.mesh) { scene.remove(b.mesh); b.mesh = null; } suelo = suelo.filter(x => x !== b); }
function tira(it, w = []) {
  let b = sueloCerca();
  if (!b) {
    const p = player.pos, o = new THREE.Vector3(p.x, p.y + .9, p.z); let x = p.x, z = p.z;
    for (const a of [0, .9, -.9, 1.8, -1.8, Math.PI]) { const dx = Math.sin(player.heading + a), dz = Math.cos(player.heading + a); if (rayBoxes(o, new THREE.Vector3(dx, 0, dz), 1.1) >= 1.1) { x += dx * .75; z += dz * .75; break; } }
    b = { x, y: Math.max(T.walkHeight(x, z), groundAt(x, z, p.y + .5)), z, it: {}, w: [] }; suelo.push(b);
    if (suelo.length > MONTONES) { const v = suelo[0]; for (const a of v.w) if (!esMia(a.k)) { player.guarda[a.k] = true; player.dur[a.k] = a.d; } quitaSuelo(v); } // el montón más viejo se lo llevan; las armas vuelven a la bodega
  }
  for (const k in it) if (it[k] > 0) b.it[k] = (b.it[k] || 0) + it[k];
  b.w.push(...w); pintaSuelo(b); return b;
}
function pintaSuelo(b) {
  if (b.mesh) { scene.remove(b.mesh); b.mesh = null; } const ks = Object.keys(b.it).filter(k => b.it[k] > 0); if (!ks.length && !b.w.length) return quitaSuelo(b);
  const g = new THREE.Group(); g.position.set(b.x, b.y, b.z); let i = 0; const sitio = r => { const a = i++ * 2.4 + b.x; return [Math.sin(a) * r, Math.cos(a) * r]; };
  if (ks.some(k => !['can', 'water', 'med'].includes(k))) g.add(bulto());
  for (const k of ['can', 'water', 'med']) for (let n = Math.min(2, b.it[k] | 0); n > 0; n--) { const [x, z] = sitio(.42), m = MU.articulo({ kind: k, x, y: 0, z }, i) || new THREE.Mesh(itemGeo[k], new THREE.MeshStandardMaterial({ color: ITEM[k].col, roughness: .5 })); m.position.set(x, 0, z); g.add(m); }
  for (const a of b.w) { const m = gunMesh[a.k].clone(); m.visible = true; m.position.set(0, 0, 0); m.rotation.set(0, i++ * 1.3 + b.z, Math.PI / 2); const c = new THREE.Box3().setFromObject(m), v = c.getCenter(new THREE.Vector3()), n = b.w.indexOf(a), an = n * 2.4 + b.z; m.position.set(-v.x + Math.sin(an) * .16 * n, .012 - c.min.y + (ks.some(k => !['can', 'water', 'med'].includes(k)) && !n ? .24 : 0), -v.z + Math.cos(an) * .16 * n); g.add(m); } // el arma queda sobre la mochila o acostada en el piso
  scene.add(g); b.mesh = g;
}
function cargaSuelo(l) {
  for (const b of suelo) if (b.mesh) scene.remove(b.mesh); suelo = [];
  for (const d of Array.isArray(l) ? l.slice(0, MONTONES) : []) { const b = { x: d.x, y: Math.max(d.y, T.walkHeight(d.x, d.z)), z: d.z, it: {}, w: [] }; for (const k in d.it || {}) if (store(k)[k] !== undefined && d.it[k] > 0) b.it[k] = d.it[k] | 0; for (const a of d.w || []) if (gunMesh[a.k] && !esMia(a.k)) b.w.push({ k: a.k, d: a.d }); suelo.push(b); pintaSuelo(b); }
}
// mover cosas desde el inventario
function deja(k, n) { concilia(); n = Math.min(n, encima(k)); if (n <= 0) return 0; pon(k, -n); if (!atRefuge()) { store(k)[k] -= n; sabe(k); tira({ [k]: n }); } return n; } // en el refugio va a la bodega
function llevaDeBodega(k, n) { concilia(); n = Math.min(n, enBodega(k), cabe(k)); if (n > 0) pon(k, n); return Math.max(0, n); }
function llevaDelSuelo(b, k, n) { concilia(); n = Math.min(n, b.it[k] | 0, cabe(k)); if (n <= 0) return 0; b.it[k] -= n; if (!b.it[k]) delete b.it[k]; store(k)[k] += n; pon(k, n); sabe(k); pintaSuelo(b); return n; }
const SLOTK = { can: ['1', '←'], water: ['2', '→'], med: ['3', '↑'] }; // tecla y botón de la cruz del control
$('slots').innerHTML = ['can', 'water', 'med'].map(k => `<div class="slot glass" data-slot="${k}" data-k="${SLOTK[k][0]}" data-p="${SLOTK[k][1]}" role="button" aria-label="${ITEM[k].name}">${ICONS[k]}<em></em></div>`).join('');
document.querySelectorAll('[data-slot]').forEach(el => el.addEventListener('pointerdown', e => { e.preventDefault(); useItem(el.dataset.slot); }));
let toastT = 0, objHTML = '';
function drawObjective() {
  const o = C.objective(), r = RS.objective(gameMin), ms = MS.objective(msCtx()); if (r) { o.title = r.title; o.lines = r.lines; }
  else if (ms) { const warn = o.lines.filter(l => l.startsWith('⚠') || l.startsWith('➜')); o.title = ms.title; o.lines = [...ms.lines, ...warn]; }
  const h = `<b>${o.title}</b>${o.lines.map(l => `<div>${l}</div>`).join('')}<div class="w"><span>LEÑA ${o.wood}/${C.WOOD_MAX}</span>${C.state.lit ? `<span>PILA ${o.pile}</span>` : ''}${o.fuelH ? `<span>🔥 ${o.fuelH} h</span>` : ''}</div>`;
  if (h !== objHTML) { objHTML = h; $('obj').innerHTML = h; }
}
function toast(msg, s = 2.4) { const t = $('toast'); t.textContent = msg; t.classList.add('show'); toastT = s; }
let fireIc = null;
function updateHUD() {
  for (const [k, row, bar] of statEls) { const v = clamp(player[k], 0, 100); bar.style.width = v + '%'; row.classList.toggle('low', v < 25); }
  { concilia(); const w = packW(), c = packCap(); $('st-pack').querySelector('i').style.width = Math.min(100, w / c * 100) + '%'; $('st-pack').classList.toggle('low', w >= c * .9); $('packN').textContent = `${Math.floor(w)}/${c}`; $('bInv').classList.toggle('lleno', w >= c * .9); }
  document.querySelectorAll('[data-slot]').forEach(el => { const n = tengo(el.dataset.slot) + (el.dataset.slot === 'can' ? tengo('cooked') : 0); el.querySelector('em').textContent = n; el.classList.toggle('empty', !n); });
  { const w = WPN[player.weapon], n = conmigo().length; $('ammo').innerHTML = (w.melee ? `<b class="mel">∞</b>` : `${player.mag}<small> / ${player.reserve}</small>`) + `<em>${reloading > 0 ? 'RECARGANDO…' : w.name}${n > 1 ? ' <i>⇄</i>' : ''}</em>`; }
  if (fireIc !== player.weapon) { fireIc = player.weapon; const m = WPN[fireIc].melee, b = document.querySelector('[data-b=fire]'); b.querySelector('.ic').outerHTML = m ? ICA[fireIc] : IC.bala; b.lastChild.textContent = m ? 'GOLPEAR' : 'DISPARAR'; document.querySelector('[data-b=reload]').classList.toggle('na', !!m); }
  $('kills').textContent = 'ELIMINADOS ' + player.kills; pintaArmas();
}
function useItem(k, solo) { // solo: justo esa cosa (desde el inventario)
  if (!player.alive || paused || CN.active() || D.cur) return;
  if (work) return; // ya estás haciendo algo
  if (!tengo(k) && !(k === 'can' && tengo('cooked'))) { const b = enBodega(k) + (k === 'can' ? enBodega('cooked') : 0); toast((k === 'can' ? 'No traes comida' : 'No traes ' + ITEM[k].name) + (b && !atRefuge() ? `. Tienes ${b} en la bodega del refugio.` : ''), b ? 3.2 : 2.4); return; }
  // comer, beber y curarse llevan su tiempo: se ve la acción y puedes caminar despacio (correr, disparar o apuntar lo interrumpe)
  const go = (kind, dur, label, done, snd) => { work = { kind, eat: true, dur, t: 0, label, x: null, snd: 0, sounds: snd, done }; };
  if (k === 'can' && tengo('cooked') && !(solo && tengo('can'))) { if (player.food > 95) return toast('No tienes hambre');
    return go('meat', 2.1, 'Comiendo carne asada', () => { player.food = Math.min(100, player.food + 50); gasta('cooked'); toast('Comiste carne asada  +50 hambre'); updateHUD(); }, [[.45, 'eat'], [1.25, 'eat']]); }
  if (k === 'can') { if (player.food > 95) return toast('No tienes hambre');
    return go('eat', 2.1, 'Comiendo', () => { player.food = Math.min(100, player.food + 40); gasta('can'); toast('Comiste una lata  +40 hambre'); updateHUD(); }, [[.45, 'eat'], [1.25, 'eat']]); }
  if (k === 'water') { if (player.water > 95) return toast('No tienes sed');
    return go('drink', 1.9, 'Tomando agua', () => { player.water = Math.min(100, player.water + 45); gasta('water'); toast('Bebiste agua  +45 sed'); updateHUD(); }, [[.6, 'drink']]); }
  if (k === 'med') { if (player.hp > 95) return toast('Estás sano');
    return go('heal', 3, 'Vendándote', () => { player.hp = Math.min(100, player.hp + 50); gasta('med'); toast('Te vendaste  +50 salud'); updateHUD(); }, [[.3, 'bandage'], [1.5, 'bandage']]); }
}

// ---------------------------------------------------------------- controles
const input = { mx: 0, my: 0, fire: false, aim: false, run: false, lookX: 0, lookY: 0 };
let yaw = Math.PI, pitch = -.12;
const joyEl = $('joy'), joyIn = joyEl.querySelector('i');
let UI = 1; // escala del HUD (la fija el CSS con --s)
function setUI() { UI = clamp(Math.min(innerWidth, innerHeight) / 800, .6, 1.15); document.documentElement.style.setProperty('--s', UI.toFixed(3)); }
setUI(); addEventListener('resize', setUI);
// sangre en la pantalla cuando te muerden
{ const c = document.createElement('canvas'); c.width = 512; c.height = 320; const g = c.getContext('2d');
  for (let i = 0; i < 70; i++) { const edge = Math.random() < .5; const x = edge ? (Math.random() < .5 ? R(0, 90) : R(422, 512)) : R(0, 512), y = edge ? R(0, 320) : (Math.random() < .5 ? R(0, 60) : R(260, 320));
    g.fillStyle = `rgba(${90 + Math.random() * 50 | 0},4,2,${R(.35, .8)})`; g.beginPath(); g.ellipse(x, y, R(4, 34), R(3, 22), R(0, 3), 0, 7); g.fill();
    if (Math.random() < .3) { g.fillRect(x - 1.5, y, 3, R(10, 60)); } }
  $('bloodov').style.backgroundImage = `url(${c.toDataURL()})`; }
const joyRest = () => { joyEl.style.left = (Math.max(90 * UI, innerWidth * .11) / UI) + 'px'; joyEl.style.top = ((innerHeight - 150 * UI) / UI) + 'px'; };
joyRest(); addEventListener('resize', joyRest);
let joyId = null, joy0 = { x: 0, y: 0 };
$('joyzone').addEventListener('pointerdown', e => { if (joyId !== null) return; joyId = e.pointerId; joy0 = { x: e.clientX, y: e.clientY }; joyEl.style.left = e.clientX / UI + 'px'; joyEl.style.top = e.clientY / UI + 'px'; joyEl.classList.add('act'); e.target.setPointerCapture(e.pointerId); });
$('joyzone').addEventListener('pointermove', e => { if (e.pointerId !== joyId) return; let dx = e.clientX - joy0.x, dy = e.clientY - joy0.y; const d = Math.hypot(dx, dy), m = 62 * UI; if (d > m) { dx *= m / d; dy *= m / d; } input.mx = dx / m; input.my = dy / m; joyIn.style.transform = `translate(${dx / UI}px,${dy / UI}px)`; });
const joyEnd = e => { if (e.pointerId !== joyId) return; joyId = null; input.mx = input.my = 0; joyIn.style.transform = ''; joyEl.classList.remove('act'); joyRest(); };
$('joyzone').addEventListener('pointerup', joyEnd); $('joyzone').addEventListener('pointercancel', joyEnd);
// mirar: arrastre en la mitad derecha
const looks = new Map();
$('lookzone').addEventListener('pointerdown', e => { looks.set(e.pointerId, { x: e.clientX, y: e.clientY }); e.target.setPointerCapture(e.pointerId); });
$('lookzone').addEventListener('pointermove', e => { const l = looks.get(e.pointerId); if (!l) return; input.lookX += e.clientX - l.x; input.lookY += e.clientY - l.y; l.x = e.clientX; l.y = e.clientY; });
const lookEnd = e => looks.delete(e.pointerId);
$('lookzone').addEventListener('pointerup', lookEnd); $('lookzone').addEventListener('pointercancel', lookEnd);
// botones (los botones también dejan girar la cámara si arrastras desde ellos)
document.querySelectorAll('[data-b]').forEach(el => {
  const b = el.dataset.b; let last = null;
  el.addEventListener('pointerdown', e => {
    e.preventDefault(); el.setPointerCapture(e.pointerId); el.classList.add('down'); last = { x: e.clientX, y: e.clientY };
    if (b === 'fire') input.fire = true;
    if (b === 'aim') { input.aim = !input.aim; el.classList.toggle('on', input.aim); }
    if (b === 'run') { input.run = !input.run; el.classList.toggle('on', input.run); }
    if (b === 'reload') reload();
    if (b === 'weapon') switchWeapon();
    if (b === 'use') use();
    if (b === 'jump') jump();
    if (b === 'crouch') setStance(player.stance === 1 ? 0 : 1);
    if (b === 'prone') setStance(player.stance === 2 ? 0 : 2);
  });
  el.addEventListener('pointermove', e => { if (!last || b !== 'fire') return; input.lookX += e.clientX - last.x; input.lookY += e.clientY - last.y; last = { x: e.clientX, y: e.clientY }; });
  const up = () => { el.classList.remove('down'); last = null; if (b === 'fire') input.fire = false; };
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
});
// teclado y ratón (computadora)
const keys = {};
addEventListener('keydown', e => {
  keys[e.code] = true;
  if (e.repeat) return;
  if (e.code === 'KeyQ') switchWeapon(); if (e.code === 'KeyR') reload(); if (e.code === 'KeyE') use();
  if (e.code === 'Space') { e.preventDefault(); jump(); } if (e.code === 'KeyC') setStance(player.stance === 1 ? 0 : 1); if (e.code === 'KeyZ') setStance(player.stance === 2 ? 0 : 2);
  if (e.code === 'KeyM' && started && !invOpen) setMap(!mapOpen); if ((e.code === 'KeyI' || e.code === 'Tab') && started) { e.preventDefault(); setInv(!invOpen); } if (e.code === 'KeyX') switchWeapon('mano');
  if (e.code === 'Digit1') useItem('can'); if (e.code === 'Digit2') useItem('water'); if (e.code === 'Digit3') useItem('med');
  if (e.code === 'Escape' && started) { if (invOpen) setInv(false); else if (mapOpen) setMap(false); else setPause(!paused); }
});
addEventListener('keyup', e => { keys[e.code] = false; });
canvas.addEventListener('contextmenu', e => e.preventDefault());
addEventListener('contextmenu', e => { if (started) e.preventDefault(); });

// ---------------------------------------------------------------- el juego se adapta solo a cómo juegas
// 'touch' (celular/tablet: botones en pantalla), 'kb' (teclado y mouse: sin botones, mouse para mirar) o 'pad' (control de Xbox/PlayStation)
let inMode = isTouch ? 'touch' : 'kb';
const PROMPT_KEY = { touch: 'USAR · ', kb: 'E · ', pad: 'X · ' };
function setInMode(m) {
  if (m === inMode) return; inMode = m; document.body.dataset.inp = m;
  if (m !== 'touch') { input.mx = input.my = 0; input.fire = false; joyId = null; joyEl.classList.remove('act'); joyRest(); }
  if (m !== 'kb' && document.pointerLockElement) document.exitPointerLock?.();
  paintHelp();
}
document.body.dataset.inp = inMode;
addEventListener('pointerdown', e => { if (e.pointerType === 'touch' || e.pointerType === 'pen') setInMode('touch'); else if (e.pointerType === 'mouse' && inMode === 'pad') setInMode('kb'); }, true);
addEventListener('pointermove', e => { if (e.pointerType === 'mouse' && inMode !== 'kb' && (Math.abs(e.movementX) + Math.abs(e.movementY) > 6)) setInMode('kb'); }, true);
addEventListener('keydown', e => { if (!e.repeat && inMode !== 'kb') setInMode('kb'); }, true);

// ---- mouse (computadora): clic para tomar el mouse; mover = mirar, clic izquierdo = disparar/golpear, clic derecho = apuntar, rueda = cambiar de arma
const overlayOpen = () => paused || mapOpen || !player.alive || UIX.talkOpen() || SHOP.isOpen() || !$('dlg').classList.contains('hide') || !$('sSet').classList.contains('hide') || !$('sEnd').classList.contains('hide');
const wantLock = () => started && inMode === 'kb' && !overlayOpen();
const lockMouse = () => { if (!document.pointerLockElement) { try { const r = canvas.requestPointerLock?.(); r?.catch?.(() => {}); } catch (e) { } } };
let lockLost = 0;
document.addEventListener('pointerlockchange', () => {
  const on = document.pointerLockElement === canvas; document.body.classList.toggle('locked', on);
  if (!on) { input.fire = false; if (aimByMouse) { input.aim = false; aimByMouse = false; } if (wantLock()) { lockLost = performance.now(); setPause(true); } } // Esc suelta el mouse: pausa
});
let aimByMouse = false;
addEventListener('mousedown', e => {
  if (inMode !== 'kb' || !started) return;
  if (!document.pointerLockElement) { if (wantLock() && (e.target === canvas || e.target.closest?.('#hud')) && !e.target.closest?.('.ib,.ammo,.slot,.mini')) { e.preventDefault(); lockMouse(); } return; }
  if (e.button === 0) input.fire = true;
  if (e.button === 2) { input.aim = true; aimByMouse = true; }
});
addEventListener('mouseup', e => { if (e.button === 0) input.fire = false; if (e.button === 2 && aimByMouse) { input.aim = false; aimByMouse = false; } });
addEventListener('mousemove', e => { if (document.pointerLockElement !== canvas) return; input.lookX += e.movementX * .6; input.lookY += e.movementY * .6; });
let wheelT = 0;
addEventListener('wheel', e => { if (document.pointerLockElement !== canvas) return; const n = performance.now(); if (n - wheelT < 180) return; wheelT = n; switchWeapon(); }, { passive: true });

// ---- control de mando (Xbox, PlayStation y genéricos, en computadora, celular o consola)
// Xbox (Edge): que el control llegue como control y no como cursor
try { if ('gamepadInputEmulation' in navigator) navigator.gamepadInputEmulation = 'gamepad'; } catch (e) { }
const PAD = { prev: [], move: [0, 0], look: [0, 0], rt: 0, lt: 0, navT: 0, has: false };
const dz = (v, d = .18) => Math.abs(v) < d ? 0 : (v - Math.sign(v) * d) / (1 - d);
function padButtons(gp) { return gp.buttons.map(b => typeof b === 'object' ? b.value > .5 || b.pressed : b > .5); }
// navegar menús con el control: cruz/stick mueven, A acepta, B regresa
function menuRoot() {
  for (const id of ['dlg', 'sSet', 'sShop', 'talk', 'sInv', 'bigmap']) { const el = $(id); if (el && !el.classList.contains('hide')) return el; }
  for (const el of document.querySelectorAll('.screen:not(.hide)')) return el;
  return null;
}
function menuItems(root) { return [...root.querySelectorAll('button, [role=button], input[type=checkbox], input[type=range], input[type=text], input[type=email], input[type=password], a[href]')].filter(el => el.offsetParent !== null && !el.disabled && !el.classList.contains('hide2')); }
function menuMove(dx, dy) {
  const root = menuRoot(); if (!root) return; const items = menuItems(root); if (!items.length) return;
  const cur = items.includes(document.activeElement) ? document.activeElement : null;
  if (!cur) { const pri = items.find(el => el.matches('#dlgYes, #bPlay, #bResume, #bWake, .bigbtn:not(.sec)')) || items[0]; pri.focus(); return; }
  if (cur.type === 'range' && dx) { cur.value = +cur.value + Math.sign(dx) * (+cur.step || 1) * 5; cur.dispatchEvent(new Event('input', { bubbles: true })); cur.dispatchEvent(new Event('change', { bubbles: true })); return; }
  const r0 = cur.getBoundingClientRect(), c0 = [r0.left + r0.width / 2, r0.top + r0.height / 2]; let best = null, bs = 1e9;
  for (const el of items) { if (el === cur) continue; const r = el.getBoundingClientRect(), c = [r.left + r.width / 2, r.top + r.height / 2], vx = c[0] - c0[0], vy = c[1] - c0[1];
    const along = dx ? vx * dx : vy * dy; if (along <= 4) continue; const side = Math.abs(dx ? vy : vx); const sc = along + side * 2.2; if (sc < bs) { bs = sc; best = el; } }
  if (!best) { const i = items.indexOf(cur); best = items[(i + (dx || dy) + items.length) % items.length]; }
  best.focus(); best.scrollIntoView?.({ block: 'nearest' });
}
function menuOk() { const root = menuRoot(); if (!root) return; const el = menuItems(root).includes(document.activeElement) ? document.activeElement : null; if (el) { if (el.matches('input[type=text],input[type=email],input[type=password]')) el.focus(); else el.click(); } else menuMove(0, 1); }
function menuBack() {
  if (!$('dlg').classList.contains('hide')) { const no = $('dlgNo'); if (no && no.offsetParent !== null) no.click(); return; }
  if (invOpen) return setInv(false); if (mapOpen) return setMap(false);
  if (SHOP.isOpen()) return SHOP.closeShop();
  if (!$('sSet').classList.contains('hide')) { $('bSetClose')?.click(); return; }
  if (paused) setPause(false);
}
function pollPad(dt) {
  const gps = navigator.getGamepads ? [...navigator.getGamepads()].filter(Boolean) : []; const gp = gps.find(g => g.connected) || null;
  PAD.has = !!gp; if (!gp) { PAD.move = [0, 0]; PAD.look = [0, 0]; PAD.rt = PAD.lt = 0; return; }
  const b = padButtons(gp), pv = PAD.prev, hit = i => b[i] && !pv[i]; PAD.prev = b;
  const ax = gp.axes, lx = dz(ax[0] || 0), ly = dz(ax[1] || 0), rx = dz(ax[2] || 0, .15), ry = dz(ax[3] || 0, .15);
  const val = i => { const x = gp.buttons[i]; return x ? (typeof x === 'object' ? x.value : x) : 0; };
  const active = b.some(Boolean) || Math.abs(lx) + Math.abs(ly) + Math.abs(rx) + Math.abs(ry) > 0;
  if (active && inMode !== 'pad') setInMode('pad');
  if (inMode !== 'pad') return;
  const menu = !started || overlayOpen();
  if (menu) {
    PAD.move = [0, 0]; PAD.look = [0, 0]; input.fire = false;
    // al abrir un menú con el control, el botón principal queda seleccionado
    const root = menuRoot(); if (root && root !== PAD.root) { PAD.root = root; const it = menuItems(root); if (!it.includes(document.activeElement)) { const pri = it.find(el => el.matches('#dlgYes, #bPlay, #bResume, #bWake, .bigbtn:not(.sec)')); pri?.focus(); } }
    PAD.navT -= dt; const nx = b[14] ? -1 : b[15] ? 1 : Math.abs(lx) > .5 ? Math.sign(lx) : 0, ny = b[12] ? -1 : b[13] ? 1 : Math.abs(ly) > .5 ? Math.sign(ly) : 0;
    if ((nx || ny) && PAD.navT <= 0) { menuMove(nx, nx ? 0 : ny); PAD.navT = .22; } else if (!nx && !ny) PAD.navT = 0;
    if (hit(0)) menuOk(); if (hit(1)) menuBack();
    if (hit(9) && started && player.alive) { if (invOpen) setInv(false); else if (mapOpen) setMap(false); else setPause(!paused); }
    if (mapOpen && hit(8)) setMap(false);
    if (mapOpen && (rx || ry || val(7) > .1 || val(6) > .1)) { if (rx || ry) mapPan(-rx * dt * 700, -ry * dt * 700); const zf = val(7) - val(6); if (Math.abs(zf) > .1) { const G = mapGeom(); mapZoomAt(Math.exp(zf * dt * 2.2), G.w / 2, G.h / 2); } }
    return;
  }
  // jugando
  PAD.root = null; PAD.move = [lx, ly]; PAD.look = [rx, ry]; PAD.rt = val(7); PAD.lt = val(6);
  if (D.cur) { PAD.move = [lx, Math.max(-1, Math.min(1, -PAD.rt + PAD.lt)) || ly]; } // manejando: RT acelera, LT frena/reversa
  input.fire = !D.cur && PAD.rt > .35;
  if (!aimByMouse) input.aim = !D.cur && PAD.lt > .35;
  if (hit(0)) jump();                                   // A: brincar (claxon en el carro)
  if (hit(1)) setStance(player.stance === 1 ? 0 : 1);  // B: agacharte
  if (hit(2)) use();                                    // X: usar / recoger / subir y bajar del carro
  if (hit(3)) switchWeapon();                           // Y: cambiar de arma
  if (hit(5)) reload();                                 // RB: recargar
  if (hit(4) || hit(10)) { input.run = !input.run; document.querySelector('[data-b=run]')?.classList.toggle('on', input.run); } // LB o L3: correr
  if (hit(11)) setStance(player.stance === 2 ? 0 : 2);  // R3: acostarte
  if (hit(12)) useItem('med'); if (hit(14)) useItem('can'); if (hit(15)) useItem('water'); // cruz: botiquín, comida, agua
  if (hit(13)) setInv(true);                            // cruz abajo: mochila
  if (hit(8)) setMap(!mapOpen);                         // Vista/Select: mapa
  if (hit(9)) setPause(true);                           // Menú/Start: pausa
  if (input.run && Math.hypot(lx, ly) < .15) { input.run = false; document.querySelector('[data-b=run]')?.classList.remove('on'); } // al soltar el stick deja de correr
}

// ---- ayuda de controles en la pausa (según cómo juegas)
const HELP = {
  touch: '',
  kb: 'WASD moverte · Mouse mirar · Clic izq. disparar/golpear · Clic der. apuntar · Rueda o Q cambiar de arma · Shift correr · Espacio brincar · C agacharte · Z acostarte · E usar · R recargar · M mapa · I mochila · X manos libres · 1 2 3 comer, beber, curarte · Esc pausa',
  pad: 'Stick izq. moverte · Stick der. mirar · RT disparar · LT apuntar · A brincar · B agacharte · X usar · Y cambiar de arma · RB recargar · LB/L3 correr · R3 acostarte · Cruz: ↑ botiquín ← comida → agua ↓ mochila · Vista mapa · Menú pausa · En el carro: RT acelera, LT frena',
};
function paintHelp() { const el = $('ctlHelp'); if (el) { el.textContent = HELP[inMode]; el.style.display = HELP[inMode] ? '' : 'none'; } }

// ---------------------------------------------------------------- posturas: de pie, agachado, acostado y salto
function setStance(st) {
  if (D.cur) return;
  if (!player.alive || player.pos.y > player.ground + .05) return;
  if (st === 0 && player.stance > 0 && player.pos.y < 2.5 && rayBoxes(new THREE.Vector3(player.pos.x, player.pos.y + .3, player.pos.z), new THREE.Vector3(0, 1, 0), 1.6) < 1.5) { toast('No hay espacio para levantarte'); return; }
  player.stance = st; player.crouch = st > 0; player.prone = st === 2;
  if (st) { input.run = false; document.querySelector('[data-b=run]')?.classList.remove('on'); }
  document.querySelector('[data-b=crouch]')?.classList.toggle('on', st === 1); document.querySelector('[data-b=prone]')?.classList.toggle('on', st === 2);
}
function jump() {
  if (!player.alive || paused || CN.active()) return;
  if (D.cur) { D.horn(); return; }
  if (player.stance > 0) { setStance(0); return; }
  // si estás en el aire (o acabas de salir de una orilla) el salto queda guardado un instante y sale al tocar el suelo
  if (player.pos.y > player.ground + .05 && coyote <= 0) { jumpBuf = .16; return; }
  if (jst.prep >= 0) return;
  // parado o caminando despacio: se agacha un instante para tomar impulso; corriendo despega de inmediato con la zancada
  if (Math.hypot(player.vel.x, player.vel.z) < 1.5 && player.pos.y <= player.ground + .05) { jst.prep = 0; return; }
  doJump();
}
let coyote = 0, jumpBuf = 0, fallTop = null;
// salto por fases: prep (impulso) → air (en el aire, el paso congelado) → land (amortigua según la caída)
const jst = { prep: -1, air: false, run: 0, side: 1, land: 0, landT: 9, airW: 0 };
// pierna que va al frente al despegar: la que no está pisando en ese instante del paso
const leadSide = () => ((pmix.ph / 6.2832) % 1 + 1) % 1 < .5 ? -1 : 1;
function doJump() {
  const hs = Math.hypot(player.vel.x, player.vel.z);
  jst.prep = -1; jst.air = true; jst.run = clamp((hs - 1.2) / 3.4, 0, 1); jst.side = leadSide();
  player.vy = 5.2 - .25 * jst.run; // corriendo el salto es más largo que alto
  if (hs > 1) { const k = 1 + .1 * jst.run; player.vel.x *= k; player.vel.z *= k; } // el impulso de la carrera
  coyote = 0; jumpBuf = 0; fallTop = player.pos.y; A.step(false, !!indoorNow);
}

// ---------------------------------------------------------------- arma
let reloading = 0, fireCD = 0, aimBlend = 0, recoil = 0, fireHold = 0, hitmT = 0;
function reload() {
  const w = WPN[player.weapon]; if (w.melee || !player.alive || reloading > 0 || player.mag >= w.mag) return;
  if (player.reserve <= 0) { toast(`Sin ${w.ammoName}`); A.emptyClick(); return; }
  reloading = w.reload; A.reloadSound(); PJ?.recarga(w.id, w.reload); updateHUD();
}
const tracers = [];
const tracerMat = new THREE.LineBasicMaterial({ color: 0xffe0a0, transparent: true, opacity: .9 });
const puffs = [];
const puffTex = new THREE.CanvasTexture((() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return c; })());
function puff(p, color, n, size, spread, grav) {
  for (let i = 0; i < n; i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffTex, color, transparent: true, depthWrite: false, opacity: .9 }));
    s.position.copy(p); s.scale.setScalar(size); scene.add(s);
    puffs.push({ s, v: new THREE.Vector3(R(-1, 1), R(.2, 1.4), R(-1, 1)).multiplyScalar(spread), life: R(.35, .7), age: 0, grav, size });
  }
}
// manchas de sangre en el suelo
const bloodTex = new THREE.CanvasTexture((() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); for (let i = 0; i < 14; i++) { g.fillStyle = `rgba(${70 + Math.random() * 40 | 0},5,3,${.5 + Math.random() * .4})`; g.beginPath(); g.ellipse(64 + R(-30, 30), 64 + R(-30, 30), R(3, 20), R(3, 14), R(0, 3), 0, 7); g.fill(); } return c; })());
bloodTex.colorSpace = THREE.SRGBColorSpace;
// calcomanías en tiempo real: balazos en paredes, sangre en paredes y charcos que crecen
class DecalPool {
  constructor(cell, size, n) { this.im = new THREE.InstancedMesh(decalGeo(cell, 1, 1), decalMat, n); this.im.count = 0; this.i = 0; this.n = n; this.im.frustumCulled = false; this.im.renderOrder = 1; this.im.receiveShadow = true; scene.add(this.im); this.size = size; }
  add(p, n, s = 1, rot = R(0, 6.28)) {
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), n).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), rot));
    const m = new THREE.Matrix4().compose(p.clone().addScaledVector(n, .012), q, new THREE.Vector3(this.size * s, this.size * s, 1));
    const k = this.i; this.im.setMatrixAt(k, m); this.i = (this.i + 1) % this.n; this.im.count = Math.min(this.n, this.im.count + 1); this.im.instanceMatrix.needsUpdate = true; return { k, p: p.clone(), n: n.clone(), q };
  }
  scale(e, s) { this.im.setMatrixAt(e.k, new THREE.Matrix4().compose(e.p.clone().addScaledVector(e.n, .012), e.q, new THREE.Vector3(this.size * s, this.size * s, 1))); this.im.instanceMatrix.needsUpdate = true; }
}
const holes = new DecalPool(15, .16, 120), wallBlood = new DecalPool(0, 1.3, 40), drips = new DecalPool(2, 1.1, 20), pools = new DecalPool(14, 2.2, 24), groundSplat = new DecalPool(0, .9, 40);
const UPV = new THREE.Vector3(0, 1, 0), growing = [];
function bloodDecal(x, z) { const e = pools.add(new THREE.Vector3(x, Math.max(0, T.heightAt(x, z)) + .05, z), UPV, .05); growing.push({ e, t: 0, max: R(.8, 1.25) }); }
const _o = new THREE.Vector3(), _d = new THREE.Vector3(), _mz = new THREE.Vector3();
const rnd2 = Math.random;
// rayo contra el terreno (cerros): distancia al primer punto bajo el suelo
function terrainRay(o, d, maxD) {
  let prev = 0, step = 1.5;
  for (let t = step; t <= maxD; t += step) {
    const x = o.x + d.x * t, y = o.y + d.y * t, z = o.z + d.z * t;
    if (y < T.heightAt(x, z)) { let a = prev, b = t; for (let i = 0; i < 6; i++) { const m = (a + b) / 2; if (o.y + d.y * m < T.heightAt(o.x + d.x * m, o.z + d.z * m)) b = m; else a = m; } return b; }
    prev = t; if (t > 20) step = 3;
  }
  return Infinity;
}
const _d0 = new THREE.Vector3();
function shoot() {
  const w = wstat(WPN[player.weapon]);
  if (dur(w.id) <= 0) { fireCD = .6; A.emptyClick(); toast(`Tu ${w.name.toLowerCase()} está rota. Repárala con un kit de reparación (en la pausa).`, 3.2); return; }
  if (w.melee) return swing();
  if (reloading > 0) return;
  if (player.mag <= 0) { A.emptyClick(); fireCD = .3; if (player.reserve > 0) reload(); return; }
  player.mag--; fireCD = w.cd; wearOut(w.id); recoil = Math.min(recoil + w.kick * SKL.fx.kick(lv('pun')), .22); shotHit = false; fireHold = .6;
  A.gunshot(w.snd); PJ?.tiro(w.id); noise(player.pos, w.noise); if (!w.silent) { shotAt = player.pos.clone(); T.scare(player.pos, 90); }
  // rayo desde la cámara al centro de la mira (la escopeta lanza varios perdigones)
  camera.getWorldPosition(_o); camera.getWorldDirection(_d0); muzzleTip.getWorldPosition(_mz);
  const spread = (aimBlend > .5 ? w.spread[0] : w.spread[1]) * SKL.fx.spread(lv('pun'));
  for (let k = 0; k < w.pellets; k++) { _d.copy(_d0); _d.x += R(-spread, spread); _d.y += R(-spread, spread); _d.z += R(-spread, spread); _d.normalize(); ray(w, k < 3); }
  if (!w.silent) { muzzleLight.position.copy(_mz); muzzleLight.intensity = w.pellets > 1 ? 45 : 30; flashSpr.position.copy(_mz); flashSpr.visible = true; flashSpr.material.rotation = R(0, 6); flashSpr.scale.setScalar(R(.35, .55) * (w.pellets > 1 ? 1.5 : player.weapon === 'pistol' ? .7 : 1)); }
  if (shotHit) xp('pun', shotHit === 'head' ? 6 : 3);
  if (w.mag === 1 && player.reserve > 0) setTimeout(() => { if (player.weapon === w.id && player.mag === 0) reload(); }, 350); // la ballesta se recarga sola
  updateHUD();
}
let shotHit = false;
function ray(w, trace) {
  const MX = w.range, dmg = () => R(w.dmg[0], w.dmg[1]) * (dur(w.id) < 25 ? .75 : 1);
  const skip = _o.distanceTo(player.pos.clone().setY(player.pos.y + 1.5)) * .9;
  const wallB = rayBoxes(_o, _d, MX); const bN = { ...rayHit.n }; const gT = terrainRay(_o, _d, Math.min(wallB, MX));
  const wall = Math.min(wallB, gT);
  let hit = rayZombies(_o, _d, Math.min(wall, MX), isTouch ? 1.3 : 1.1);
  // saqueadores: si hay uno antes que cualquier zombie, recibe el tiro
  const rh = RA.rayRaiders(_o, _d, Math.min(wall, hit.z ? hit.t : MX), isTouch ? 1.25 : 1.05);
  if (rh.r && rh.t > skip) {
    puff(rh.p, 0x7a0a06, rh.head ? 12 : 7, .2, 1.8, 6); A.splat(rh.p); hitmT = .25; $('hitm').classList.add('show');
    groundSplat.add(new THREE.Vector3(rh.p.x + _d.x, T.heightAt(rh.p.x + _d.x, rh.p.z + _d.z) + .05, rh.p.z + _d.z), UPV, R(.5, 1));
    if (shotHit !== 'head') shotHit = rh.head ? 'head' : true;
    if (RA.hurtRaider(rh.r, dmg(), rh.head, _d)) { addKill(); updateHUD(); }
    if (trace) { const g = new THREE.BufferGeometry().setFromPoints([_mz.clone(), rh.p]); const l = new THREE.Line(g, tracerMat.clone()); scene.add(l); tracers.push({ l, t: .06 }); }
    return;
  }
  if (!hit.z && (isTouch || inMode === 'pad') && aimBlend > .5 && w.pellets === 1) { const h2 = rayZombies(_o, _d, Math.min(wall, 35), 2.0); if (h2.z) hit = { ...h2, head: false }; } // ayuda de puntería táctil
  let end;
  const ah = T.rayAnimals(_o, _d, Math.min(wall, hit.z ? hit.t : MX));
  if (ah && ah.t > skip) {
    end = ah.p; puff(ah.p, 0x7a0a06, 7, .2, 1.8, 6); A.splat(ah.p); hitmT = .25; $('hitm').classList.add('show');
    groundSplat.add(new THREE.Vector3(ah.p.x + _d.x, T.heightAt(ah.p.x + _d.x, ah.p.z + _d.z) + .05, ah.p.z + _d.z), UPV, R(.5, .9));
    if (T.hurtAnimal(ah.a, dmg())) toast(`Cazaste ${ah.a.proc ? 'un ' + ah.a.label : ah.a.name === 'Horse' ? 'un caballo' : 'un zorro'}${ah.a.proc && !ah.a.S.meat ? '' : ': acércate y destázalo con USAR'}`, 3);
  } else if (hit.z && hit.t > skip) {
    end = hit.p; const killed = damage(hit.z, dmg(), hit.head, _d); if (shotHit !== 'head') shotHit = hit.head ? 'head' : true;
    puff(hit.p, 0x7a0a06, hit.head ? 12 : 7, .2, 1.8, 6); puff(hit.p.clone().addScaledVector(_d, .3), 0x5a0604, 4, .12, 2.6, 9); hitmT = .25; $('hitm').classList.add('show'); A.splat(hit.p);
    // la sangre sale por detrás: mancha la pared cercana o el piso
    const wb = rayBoxes(hit.p, _d, 3.2);
    if (wb < 3.2) { const wp2 = hit.p.clone().addScaledVector(_d, wb); const n = new THREE.Vector3(rayHit.n.x, rayHit.n.y, rayHit.n.z); wallBlood.add(wp2, n, R(.7, 1.3)); if (rnd2() < .5 && wp2.y > .9) drips.add(wp2.clone().add(new THREE.Vector3(0, -.45, 0)), n, R(.8, 1.1), 0); }
    else { const gx = hit.p.x + _d.x * R(.6, 1.8), gz = hit.p.z + _d.z * R(.6, 1.8); groundSplat.add(new THREE.Vector3(gx, Math.max(0, T.heightAt(gx, gz)) + .05, gz), UPV, R(.6, 1.2)); }
    if (killed) { addKill(hit.z, { head: hit.head }); bloodDecal(hit.z.obj.position.x + _d.x * .8, hit.z.obj.position.z + _d.z * .8); updateHUD(); }
  } else {
    const dist = Math.min(wall, MX);
    end = _o.clone().addScaledVector(_d, dist);
    if (dist < MX) {
      const n = dist === wallB ? new THREE.Vector3(bN.x, bN.y, bN.z) : UPV;
      if (dist === gT) end.y = T.heightAt(end.x, end.z) + .03;
      holes.add(end, n, R(.8, 1.3)); puff(end, 0xb8b0a0, 5, .22, .9, 2.5);
      if (dist < 60 && rnd2() < .35) A.ricochet(end);
    }
  }
  if (trace) { const g = new THREE.BufferGeometry().setFromPoints([_mz.clone(), end]); const l = new THREE.Line(g, tracerMat.clone()); scene.add(l); tracers.push({ l, t: .06 }); }
}
// machete: golpe al frente (zombies y saqueadores a menos de 2.3 m, en un arco de ~70°)
let swingT = -1, poseHold = false, bladeDir = null, gaitHold = null; // poseHold: solo para pruebas (congela el golpe en un instante)
function wearOut(k) {
  const w = WPN[k]; if (!w.wear) return; const before = dur(k); player.dur[k] = Math.max(0, before - w.wear);
  if (before >= 25 && player.dur[k] < 25) toast(`Tu ${w.name.toLowerCase()} está muy gastada. Repárala pronto con un kit.`, 3);
  if (player.dur[k] <= 0 && before > 0) toast(`¡Se rompió tu ${w.name.toLowerCase()}!`, 3);
}
// busca a quién pegarle: lo más cerca y más al frente de la cámara/personaje, al mismo nivel y sin pared de por medio
const _mo = new THREE.Vector3(), _md = new THREE.Vector3();
function meleeTarget(dirX, dirZ, range, cosMin) {
  let best = null, bs = 1e9, raider = false;
  const test = (p, r, isR) => {
    const dx = p.x - player.pos.x, dz = p.z - player.pos.z, d = Math.hypot(dx, dz); if (d > range || Math.abs(p.y - player.pos.y) > 1.6) return;
    const c = d < .5 ? 1 : (dx * dirX + dz * dirZ) / d; if (c < cosMin) return;
    const sc = d * (1.6 - c); if (sc >= bs) return;
    if (d > .6) { _mo.set(player.pos.x, player.pos.y + 1.15, player.pos.z); _md.set(dx / d, 0, dz / d); if (rayBoxes(_mo, _md, d) < d - .45) return; } // pared en medio
    bs = sc; best = r; raider = isR;
  };
  for (const z of zombies) if (z.alive) test(z.obj.position, z, false);
  for (const r of RA.raiders) if (r.alive) test(r.obj.position, r, true);
  return best ? { t: best, raider } : null;
}
let swingTgt = null, swingDone = true;
function swing() {
  const w = WPN[player.weapon]; fireCD = w.cd; swingT = 0; swingDone = false; A.swish();
  // ayuda al apuntar: si hay alguien cerca al frente de la cámara (o del personaje), el golpe gira hacia él
  const cx = Math.sin(yaw), cz = Math.cos(yaw), hx = Math.sin(player.heading), hz = Math.cos(player.heading);
  const al = player.weapon === 'mano' ? .7 : 1; // con el puño hay que estar más cerca
  swingTgt = meleeTarget(cx, cz, 2.9 * al, .2) || meleeTarget(hx, hz, 2.6 * al, .35);
  if (swingTgt) { const p = swingTgt.t.obj.position; player.heading = Math.atan2(p.x - player.pos.x, p.z - player.pos.z); }
}
// el golpe conecta a los 0.17 s del movimiento (en tiempo de juego: no pega con el juego en pausa)
function swingHit() {
  swingDone = true; if (!player.alive) return;
  const w = WPN[player.weapon]; if (!w.melee) return;
  const f = new THREE.Vector3(Math.sin(player.heading), 0, Math.cos(player.heading));
  let tg = swingTgt && swingTgt.t.alive ? swingTgt : null;
  if (tg) { const p = tg.t.obj.position, d = Math.hypot(p.x - player.pos.x, p.z - player.pos.z); if (d > (w.id === 'mano' ? 2.2 : 3.1)) tg = null; } // se alejó demasiado
  if (!tg) tg = meleeTarget(f.x, f.z, w.id === 'mano' ? 1.8 : 2.4, .5);
  swingTgt = null; if (!tg) return;
  const best = tg.t, raider = tg.raider;
  const head = Math.random() < (player.stance ? .2 : .35), p = best.obj.position.clone().setY(best.obj.position.y + (head ? 1.6 : 1.2));
  A.slash(p); puff(p, 0x7a0a06, w.id === 'mano' ? 3 : head ? 12 : 8, .2, 1.8, 6); hitmT = .25; $('hitm').classList.add('show'); noise(player.pos, 8);
  if (w.id !== 'mano') groundSplat.add(new THREE.Vector3(p.x + f.x * .6, T.heightAt(p.x, p.z) + .05, p.z + f.z * .6), UPV, R(.5, 1));
  const md = R(w.dmg[0], w.dmg[1]) * SKL.fx.melee(lv('fue')) * (dur(w.id) < 25 ? .75 : 1); xp('fue', 4); wearOut(w.id);
  const killed = raider ? RA.hurtRaider(best, md, head, f) : damage(best, md, head, f);
  if (killed) { addKill(raider ? null : best, { melee: true, head }); if (!raider) bloodDecal(best.obj.position.x + f.x * .8, best.obj.position.z + f.z * .8); }
  updateHUD();
}
function addKill(z, how = {}) { player.kills++; SHOP.kills(player.kills); const p = z?.obj?.position || player.pos; MS.ev('kill', { x: p.x, z: p.z, mil: !!z?.mil, melee: !!how.melee, head: !!how.head, w: player.weapon }); }
// cambiar de arma: solo entre las que llevas encima y la mano
function equipa(k) { player.weapon = k; reloading = 0; muzzleTip = gunMesh[k]?.userData.tip || null; A.weaponSwap(); fireCD = .35; updateHUD(); }
function switchWeapon(to) {
  if (!player.alive || work) return;
  const l = conmigo(); if (l.length < 2) return toast('No llevas armas. Búscalas en el mundo o en la bodega del refugio.');
  const next = to && l.includes(to) ? to : l[(l.indexOf(player.weapon) + 1) % l.length]; if (next !== player.weapon) equipa(next);
}
// recoger un arma nueva. Si ya la tienes, te quedas con su munición. Si no cabe, cambias la que llevas de esa clase:
// del suelo → la tuya queda en el suelo (en el refugio, en la bodega); regalada o comprada → la tuya se va a la bodega
function giveWeapon(k, quiet, suelo) {
  const w = WPN[k]; if (!w) return;
  if (esMia(k)) { if (w.melee) { player.dur[k] = 100; if (!quiet) toast(`Ya tenías ${w.name.toLowerCase()}: quedó como nueva.`); return; } const n = k === 'shotgun' ? 6 : w.ammo === 'bolts' ? 5 : k === 'sniper' ? 5 : 15; player.ammo[w.ammo] += n; if (!quiet) toast(`Ya tenías ${w.name.toLowerCase()}: +${n} ${w.ammoName}`); return; }
  const s = sale(k); if (s) sueltaArma(s, suelo && !atRefuge() ? 'suelo' : 'bodega');
  player.owned[k] = true; player.dur[k] = 100; if (!w.melee) player.ammo[w.ammo] += k === 'shotgun' ? 8 : w.ammo === 'bolts' ? 10 : k === 'sniper' ? 10 : k === 'revolver' ? 18 : 30;
  if (!quiet) toast(s ? `¡${w.name[0] + w.name.slice(1).toLowerCase()}! ${suelo && !atRefuge() ? `Dejaste tu ${WPN[s].name.toLowerCase()} en el suelo.` : `Tu ${WPN[s].name.toLowerCase()} quedó en la bodega.`}` : `¡${w.name[0] + w.name.slice(1).toLowerCase()}! Toca tus armas, arriba a la derecha, para cambiar.`, 4.5);
  work ? player.weapon = k : equipa(k); if (work) muzzleTip = gunMesh[k].userData.tip;
}
function sueltaArma(k, donde) {
  if (!player.owned[k]) return; player.owned[k] = false;
  if (donde === 'bodega') player.guarda[k] = true; else tira({}, [{ k, d: Math.round(dur(k)) }]);
  if (player.weapon === k) equipa('mano');
}
// tomar un arma de la bodega o de lo que hay en el suelo
function tomaArma(k, b) {
  if (b) { const i = b.w.findIndex(x => x.k === k); if (i < 0) return; const x = b.w.splice(i, 1)[0]; if (esMia(k)) { giveWeapon(k); return pintaSuelo(b); }
    const s = sale(k); if (s) sueltaArma(s, atRefuge() ? 'bodega' : 'suelo'); player.owned[k] = true; player.dur[k] = x.d; pintaSuelo(b); }
  else { if (!player.guarda[k]) return; const s = sale(k); if (s) sueltaArma(s, 'bodega'); delete player.guarda[k]; player.owned[k] = true; }
  equipa(k);
}

// ---------------------------------------------------------------- usar (recoger, hablar, puertas)
let nearest = null, work = null; // work: acción con tiempo (talar, retirar escombros, construir)
function findUsable() {
  if (D.cur) return { type: 'vexit', label: 'Bajarte' };
  if (drop && Math.hypot(drop.x - player.pos.x, drop.z - player.pos.z) < 2.2 && Math.abs(drop.y - player.pos.y) < 2) return { type: 'drop', label: 'Recoger tu mochila' };
  let best = null, bd = 2.0;
  { const c = MS.usable(player.pos); if (c) return { type: 'colony', c, label: c.label }; }
  for (const it of items) { if (it.taken) continue; const d = Math.hypot(it.x - player.pos.x, it.z - player.pos.z); if (d < bd && Math.abs(it.y - player.pos.y - 1) < 1.3) { bd = d; best = { type: 'item', it, label: WPN[it.kind] && !esMia(it.kind) && sale(it.kind) ? `Cambiar tu ${WPN[sale(it.kind)].name.toLowerCase()} por ${WPN[it.kind].name.toLowerCase()}` : 'Recoger ' + ITEM[it.kind].name }; } }
  if (!best) { const b = sueloCerca(2); if (b) { const a = b.w.length === 1 && !Object.keys(b.it).length ? b.w[0].k : null, s = a && !esMia(a) && sale(a); best = { type: 'suelo', b, a, label: a ? (s ? `Cambiar tu ${WPN[s].name.toLowerCase()} por ${WPN[a].name.toLowerCase()}` : 'Recoger ' + WPN[a].name.toLowerCase()) : 'Ver lo que hay en el suelo' }; } }
  if (!best) { const v = D.near(player.pos); if (v) { const pct = Math.round(v.fuel * 100), nm = D.NAME[v.t];
    // a los lados (puertas) siempre te puedes subir; atrás (cajuela) echas gasolina; adelante (cofre) reparas el motor
    const aNm = nm.startsWith('el ') ? 'al ' + nm.slice(3) : 'a ' + nm, zn = D.zone(v, player.pos), canFix = v.hp <= 0 && tengo('herram') > 0 && tengo('metal') >= 2, canFuel = v.fuel < .97 && tengo('gasolina') > 0;
    if (zn === 'front' && canFix) best = { type: 'vrepair', v, label: `Reparar el motor de ${nm} (1 herramienta, 2 de chatarra)` };
    else if (zn === 'back' && canFuel) best = { type: 'vfuel', v, label: `Echar gasolina ${aNm} (tiene ${pct}%, traes ${tengo('gasolina')})` };
    else { const tip = canFuel && canFix ? ' · gasolina: atrás · reparar: adelante' : canFuel ? ' · para echar gasolina ve atrás' : canFix ? ' · para reparar ve al cofre' : v.hp <= 0 ? ' · trae 1 herramienta y 2 chatarras para repararlo' : '';
      best = { type: 'vdrive', v, label: `Subir ${aNm} · gasolina ${pct}%${v.hp <= 0 ? ' · descompuesto' : v.hp < 40 ? ' · dañado' : ''}${tip}` }; } } }
  if (!best) for (const z of zombies) { if (z.alive || z.searched || z.dead < .6) continue; const d = Math.hypot(z.obj.position.x - player.pos.x, z.obj.position.z - player.pos.z); if (d < 1.7 && d < bd + .5) { const k = z.mil || z.kind === 'soldier' ? 'soldier' : 'body'; best = { type: 'search', z, kind: k, x: z.obj.position.x, z0: z.obj.position.z, label: SR.KIND[k].label }; break; } }
  if (!best) for (const a of T.animals) { if (a.alive || a.butchered || a.dead < .4) continue; const pa = a.obj.position, d = Math.hypot(pa.x - player.pos.x, pa.z - player.pos.z); const meat = a.proc ? a.S.meat : a.name === 'Horse' ? 6 : 1; if (d < 1.4 + a.r && (meat || a.S?.hide)) { best = { type: 'butcher', a, label: `Destazar ${a.proc ? (['vaca', 'gallina'].includes(a.label) ? 'la ' : 'el ') + a.label : a.name === 'Horse' ? 'el caballo' : 'el zorro'}` }; break; } }
  if (!best && tengo('meat')) { const f = nearFire(); if (f) best = { type: 'cook', label: `Asar carne (${tengo('meat')} cruda)` }; }
  if (!best) { const s = SR.nearSpot(player.pos); if (s) best = { type: 'search', spot: s, kind: s.kind, x: s.x, z0: s.z, label: SR.KIND[s.kind].label }; }
  if (!best) { const c = buildingUsable(player.pos) || T.towerUsable(player.pos, teleportTo); if (c) best = { type: 'colony', c, label: c.label }; }
  if (!best) { const c = RS.usable(player.pos); if (c) best = { type: 'colony', c, label: c.label }; }
  if (!best) { const c = BS.usable(player.pos); if (c) best = { type: 'colony', c, label: c.label }; }
  if (!best) { const c = C.usable(player.pos) || CZ.usable(player.pos) || SW.usable(player.pos); if (c) best = { type: 'colony', c, label: c.label }; }
  if (!best) for (const w of T.wells) if (Math.hypot(w.x - player.pos.x, w.z - player.pos.z) < 2.2) best = { type: 'drink', label: 'Sacar agua del pozo y beber' };
  if (!best && T.inWater(player.pos.x, player.pos.z)) best = { type: 'drink', label: 'Beber agua' };
  return best;
}
function use() {
  if (!player.alive || paused || CN.active()) return;
  if (!nearest) return;
  if (nearest.type === 'item') {
    const it = nearest.it, kk = it.kind === 'meat' ? 'can' : it.kind;
    if (!WPN[it.kind] && it.kind !== 'ammo' && take(kk, 1) === 0) { toast('Tu mochila está llena. Ábrela y deja algo para hacer espacio.', 3.4); return; }
    it.taken = true; scene.remove(it.mesh); A.pickup();
    if (it.kind === 'ammo') {
      // la caja trae munición de alguna de tus armas de fuego
      const guns = ORDER.filter(k => player.owned[k] && !WPN[k].melee), k = guns[Math.floor(Math.random() * guns.length)] || 'pistol', w = WPN[k];
      const n = lootN(k, Math.round(k === 'shotgun' ? R(4, 9) : k === 'pistol' ? R(8, 18) : R(12, 30))); player.ammo[w.ammo] += n; toast(`+${n} ${w.ammoName}`);
    }
    else if (WPN[it.kind]) giveWeapon(it.kind, false, true);
    else if (it.kind === 'meat') toast('Recogiste carne (cuenta como comida)');
    else toast('Recogiste ' + ITEM[it.kind].name);
    updateHUD();
  } else if (nearest.type === 'suelo') {
    if (nearest.a) { const n = WPN[nearest.a].name; tomaArma(nearest.a, nearest.b); toast('Recogiste ' + n.toLowerCase()); updateHUD(); } else setInv(true);
  } else if (nearest.type === 'drop') {
    concilia(); const here = atRefuge(); for (const [k, n] of Object.entries(drop.it)) { const b = store(k); if (b[k] === undefined) continue; b[k] += n; if (!here) { pon(k, n); sabe(k); } }
    A.pickup(); setDrop(null); toast('Recuperaste tu mochila con todo lo que traías.', 3); updateHUD();
  } else if (nearest.type === 'vdrive') {
    if (work) return; if (player.stance) setStance(0); D.enter(nearest.v); lastCar = nearest.v; pg.visible = false; lookIdle = 9;
    if (!player._drove) { player._drove = true; toast('Joystick: arriba acelera, abajo frena o reversa, a los lados giras. SALTAR toca el claxon (atrae zombies). USAR para bajarte. El motor hace ruido.', 6); }
  } else if (nearest.type === 'vexit') {
    const o = D.exit(); if (!o) { toast('No hay por dónde bajarte'); return; }
    player.pos.set(o.x, Math.max(T.walkHeight(o.x, o.z), groundAt(o.x, o.z, player.pos.y + .5)), o.z); player.vy = 0; fallTop = null; pg.visible = true; A.engine(-1);
  } else if (nearest.type === 'vfuel') {
    if (work) return; const v = nearest.v; if (player.stance) setStance(0);
    work = { kind: 'tend', dur: 2.5, t: 0, label: 'Echando gasolina', x: v.x, z: v.z, snd: 0, done: () => { const n = gasta('gasolina', Math.min(tengo('gasolina'), Math.ceil((1 - v.fuel) / .25 - .01))); D.refuel(v, n); toast(`Le echaste ${n} ${n === 1 ? 'bidón' : 'bidones'} de gasolina: ahora tiene ${Math.round(v.fuel * 100)}%.`, 3); } };
  } else if (nearest.type === 'vrepair') {
    if (work) return; const v = nearest.v; if (player.stance) setStance(0);
    work = { kind: 'build', dur: 6, t: 0, label: 'Reparando el motor', x: v.x, z: v.z, snd: 0, done: () => { gasta('herram'); gasta('metal', 2); D.repair(v); toast('Reparaste el motor. Ya prende.', 3); } };
  } else if (nearest.type === 'butcher') {
    if (work) return; const a = nearest.a; if (player.stance) setStance(0);
    work = { kind: 'tend', dur: a.proc ? Math.min(5, 2 + a.S.meat * .4) : 4, t: 0, label: nearest.label, x: a.obj.position.x, z: a.obj.position.z, snd: 0, done: () => {
      a.butchered = true; MS.ev('butcher', { kind: a.proc ? a.S.label : a.name }); const meat = a.proc ? a.S.meat : a.name === 'Horse' ? 6 : 1, hide = a.proc ? a.S.hide : 1;
      const gotM = take('meat', meat), gotH = take('piel', hide); if (gotM < meat || gotH < hide) { tira({ meat: meat - gotM, piel: hide - gotH }); setTimeout(() => toast('No cupo todo en la mochila: lo demás quedó en el suelo.', 3), 4200); } a.obj.visible = false; groundSplat.add(new THREE.Vector3(a.obj.position.x, a.obj.position.y + .05, a.obj.position.z), UPV, R(.8, 1.3));
      A.splat?.(a.obj.position); toast(`Obtuviste ${gotM} ${gotM === 1 ? 'pieza' : 'piezas'} de carne cruda${gotH ? ` y ${gotH} ${gotH === 1 ? 'piel' : 'pieles'}` : ''}. Ásala en una fogata antes de comerla.`, 4); } };
  } else if (nearest.type === 'cook') {
    if (work) return; if (player.stance) setStance(0); const f = nearFire();
    work = { kind: 'fire', dur: 4, t: 0, label: 'Asando carne', x: f.x, z: f.z, snd: 0, done: () => { MS.ev('cook'); const n = gasta('meat', Math.min(4, tengo('meat'))); player.inv.cooked += n; if (!atRefuge()) { pon('cooked', n); sabe('cooked'); } else concilia(); A.fireStart?.(); toast(`Asaste ${n} ${n === 1 ? 'pieza' : 'piezas'} de carne. Se come con el botón de comida.`, 3.5); } };
  } else if (nearest.type === 'search') {
    if (work) return; const n = nearest, d = SR.KIND[n.kind]; if (player.stance) setStance(0);
    work = { kind: d.low ? 'tend' : 'search', dur: d.dur, t: 0, label: d.label, x: n.x, z: n.z0, snd: 0, done: () => finishSearch(n) };
  } else if (nearest.type === 'drink') {
    if (player.water > 97) return toast('No tienes sed'); if (work) return; if (player.stance) setStance(0);
    work = { kind: 'sip', eat: true, dur: 1.9, t: 0, label: 'Tomando agua', x: null, snd: 0, sounds: [[.6, 'drink']], done: () => { player.water = Math.min(100, player.water + 35); toast('Bebiste agua  +35 sed'); updateHUD(); } };
  } else if (nearest.type === 'colony') {
    const c = nearest.c; MS.ev('use', { label: c.label });
    if (c.now) { c.now(); updateHUD(); }
    else if (c.info) toast(c.info, 3);
    else if (c.work && !work) { if (player.stance) setStance(0); work = { ...c.work, dur: c.work.dur * (c.work.kind === 'chop' || c.work.kind === 'build' || c.work.kind === 'dig' ? SKL.fx.work(lv('fue')) : 1) * (c.work.kind === 'chop' && (player.owned.axe || player.guarda.axe && atRefuge()) ? .5 : 1), t: 0, label: c.label, x: c.work.tree ? c.work.tree.x : null, z: c.work.tree ? c.work.tree.z : null, snd: 0 }; }
  }
}

// fogata cercana para asar: la de la zona segura, fogatas del campo y tambos encendidos
function nearFire() {
  if (C.state.fire && SZ.fireSpot && Math.hypot(SZ.fireSpot.x - player.pos.x, SZ.fireSpot.z - player.pos.z) < 3) return SZ.fireSpot;
  for (const f of fires) if (Math.hypot(f.x - player.pos.x, f.z - player.pos.z) < 2.6 + f.s && Math.abs(f.y - player.pos.y) < 2) return f;
  return null;
}
// revisar un lugar: lo que sale va al inventario o a la mochila
const itemName = (k, n) => k === 'can' ? (n > 1 ? `${n} latas` : 'una lata') : k === 'water' ? (n > 1 ? `${n} botellas de agua` : 'agua') : k === 'med' ? (n > 1 ? `${n} botiquines` : 'un botiquín') : k === 'ammo' ? 'munición' : k;
function regenWorld() {
  const px = player.pos.x, pz = player.pos.z; let n = SR.regen(px, pz, .08, 150);
  for (let i = 0; i < NCITY; i++) { const it = items[i]; if (it.taken && Math.random() < .08 && Math.hypot(it.mesh.position.x - px, it.mesh.position.z - pz) > 150) { it.taken = false; scene.add(it.mesh); n++; } }
  return n;
}
function finishSearch(n) {
  MS.ev('search', { kind: n.kind });
  if (n.spot) SR.searched.add(n.spot.key); if (n.z) n.z.searched = true;
  const found = SR.roll(n.kind), shown = {}, left = {};
  for (const [k, v] of Object.entries(found)) {
    if (k === 'ammo') { const guns = ORDER.filter(g => player.owned[g] && !WPN[g].melee), g = guns[Math.floor(Math.random() * guns.length)] || 'pistol', w = WPN[g]; const b = lootN(g, Math.round(g === 'shotgun' ? R(3, 7) : g === 'pistol' ? R(6, 14) : R(10, 24)) * v); player.ammo[w.ammo] += b; shown[`${b} ${w.ammoName}`] = 0; }
    else if (player.inv[k] !== undefined || SR.MAT[k]) { const t = take(k, v); if (t) shown[k] = t; if (t < v) left[k] = v - t; }
  }
  const txt = SR.describe(shown, (k, v) => v === 0 ? k : itemName(k, v)), lt = SR.describe(left, itemName);
  if (lt) { A.pickup(); toast((txt ? 'Encontraste: ' + txt + '. ' : '') + 'No cupo en la mochila: ' + lt + '. Quedó en el suelo.', 4.5); tira(left); }
  else if (txt) { A.pickup(); toast('Encontraste: ' + txt, 3.4); } else toast('No había nada útil.', 2.2);
  if (n.spot?.cache) { SHOP.SHOP.tm = null; SR.removeSpot(n.spot); cacheSpot = null; if (cacheMesh) { scene.remove(cacheMesh); cacheMesh = null; } }
  updateHUD();
}
// ---------------------------------------------------------------- inventario (pantalla) y armas arriba a la derecha
const armaInfo = k => { const w = WPN[k]; return { k, n: w.name, melee: !!w.melee, mag: w.melee ? 0 : player.mags[k] | 0, res: w.melee ? 0 : player.ammo[w.ammo] | 0, dur: k === 'mano' ? 100 : Math.round(dur(k)), en: player.weapon === k, clase: k === 'mano' ? 'mano' : CLASE(k) }; };
const pintaArmas = INV.armas($('arsenal'), { lista: () => { const L = lleva('larga'); return [L[0], L[1], lleva('corta')[0], lleva('cuerpo')[0], 'mano'].map(k => k ? armaInfo(k) : null); }, toca: k => k ? switchWeapon(k) : setInv(true) });
const NOM = { can: 'Lata de comida', water: 'Botella de agua', med: 'Botiquín', kit: 'Kit de reparación', meat: 'Carne cruda', cooked: 'Carne asada' }, mayus = s => s[0].toUpperCase() + s.slice(1);
const cosa = (k, n) => ({ k, n, nom: NOM[k] || mayus(SR.MAT[k]?.name || k), peso: WGT[k] || 1 });
const USA = { can: 'Comer', cooked: 'Comer', water: 'Beber', med: 'Curarme' };
let invOpen = false;
const inv = INV.pantalla($('sInv'), {
  estado() {
    concilia(); const ref = atRefuge(), b = ref ? null : sueloCerca(2.6), ks = [...Object.keys(player.inv), ...Object.keys(SR.MAT)];
    return { ref, peso: packW(), cap: packCap(), kit: tengo('kit'), lena: C.state.wood | 0, lenaMax: C.WOOD_MAX, balas: [['pistol', 'balas de pistola'], ['rifle', 'balas de rifle'], ['shells', 'cartuchos'], ['bolts', 'flechas']].map(([k, n]) => [n, player.ammo[k] | 0]).filter(x => x[1]),
      armas: conmigo().filter(k => k !== 'mano').map(armaInfo), mano: player.weapon === 'mano', cosas: ks.filter(encima).map(k => cosa(k, encima(k))),
      otras: ref ? { armas: ORDER.filter(k => player.guarda[k]).map(armaInfo), cosas: ks.filter(enBodega).map(k => cosa(k, enBodega(k))) } : b ? { armas: b.w.map(a => ({ ...armaInfo(a.k), dur: a.d })), cosas: Object.keys(b.it).map(k => cosa(k, b.it[k])) } : { armas: [], cosas: [] } };
  },
  cabe, sale: k => { const s = !esMia(k) || player.guarda[k] ? sale(k) : null; return s && WPN[s].name; }, usa: k => USA[k],
  usar(k) { inv.dePausa = false; setInv(false); useItem(k === 'cooked' ? 'can' : k, k === 'can'); },
  dejar: deja, llevar: (k, n) => { if (atRefuge()) return llevaDeBodega(k, n); const b = sueloCerca(2.6); return b ? llevaDelSuelo(b, k, n) : 0; },
  dejarArma: k => sueltaArma(k, atRefuge() ? 'bodega' : 'suelo'), llevarArma: k => { if (atRefuge()) return tomaArma(k); const b = sueloCerca(2.6); if (b) tomaArma(k, b); }, empunar: k => switchWeapon(k),
  reparar: k => { if (!tengo('kit')) return; gasta('kit'); player.dur[k] = 100; A.pickup(); }, basico: cargaBasico, guardaTodo: () => { player.pack = {}; }, suena: () => A.pickup(), cerrar: () => setInv(false),
});
function setInv(o) {
  if (o === invOpen || (o && (!started || !player.alive || mapOpen || CN.active() || UIX.talkOpen() || (paused && $('sPause').classList.contains('hide'))))) return;
  if (o && !$('sPause').classList.contains('hide')) { $('sPause').classList.add('hide'); inv.dePausa = true; }
  invOpen = o; paused = o; input.fire = false; $('sInv').classList.toggle('hide', !o);
  if (o) { inv.pinta(true); A.suspend(true); portalPlay(false); } else { updateHUD(); clock.getDelta(); if (inv.dePausa) { inv.dePausa = false; paused = true; setPause(true); } else { A.suspend(false); portalPlay(true); writeSave(true); if (inMode === 'kb' && player.alive) lockMouse(); } }
}
$('bInv').addEventListener('click', () => setInv(true)); $('bBag').addEventListener('click', () => setInv(true));
// ---------------------------------------------------------------- daño al jugador
let dmgFlash = 0, bloodOv = 0;
function hitPlayer(amount, src) {
  if (!player.alive || invulT > 0) return;
  if (D.cur && src !== 'crash') { if (Math.abs(D.cur.speed) > 2.5) return; amount = Math.ceil(amount * .5); } // adentro del carro te alcanzan menos
  if (PREFS.vib && isTouch) navigator.vibrate?.(amount > 12 ? 70 : 40);
  player.hp -= amount; dmgFlash = 1; A.hurt(); PJ?.golpe(); recoil += .03; bloodOv = Math.min(1, bloodOv + .55); groundSplat.add(new THREE.Vector3(player.pos.x + R(-.5, .5), player.pos.y + .05, player.pos.z + R(-.5, .5)), UPV, R(.4, .7));
  if (player.hp <= 0) die(src === 'raider' ? 'Te mataron unos saqueadores.' : src === 'fall' ? 'Caíste desde muy alto.' : src === 'dog' ? 'Te despedazó una jauría de perros.' : 'Te alcanzaron los infectados.');
}
// dormir en los catres: pasa la noche, recuperas energía y algo de salud; da hambre y sed
function sleepTillMorning() {
  const h = (gameMin / 60) % 24, add = ((7 - h) + 24) % 24 * 60; gameMin += add;
  player.energy = 100; player.hp = Math.min(100, player.hp + 25); player.food = Math.max(5, player.food - add / 60 * 1.6); player.water = Math.max(5, player.water - add / 60 * 2.2);
  const f = $('sleepFade'); f.classList.add('on'); setTimeout(() => f.classList.remove('on'), 1400);
  toast('Dormiste hasta las 7 de la mañana. Recuperaste tu energía.', 4); updateHUD(); writeSave(true);
}
// final del juego: te rescatan
// ---- misiones: lo que necesitan saber del juego, y el letrero de inicio/fin
function msCtx() {
  const pp = player.pos;
  return { player, pos: pp, alive: player.alive, cine: CN.active(), hour: (gameMin / 60) % 24, stage: C.state.stage, built: k => !!BS.state.built[k], away: C.survivors.filter(s => s.state === 'away').length,
    driving: !!D.cur, hasDog: DOG.has(), hp: player.hp, zone: T.zoneName(pp.x, pp.z), minutes: gameMin, light: flash.intensity > 1, sideDone: names => names.every(n => MS.sideList().some(m => m.name === n && m.state === 'done')), carHp: D.cur ? D.cur.hp : 100, radio: BS.state.radio | 0, rescue: RS.state.phase, home: C.homeCount(), pendingNow: !!C.state.pending, water: player.water, zlist: zombies,
    seen: zombies.some(z => z.alive && z.state === 'chase' && z.obj.position.distanceTo(pp) < 40),
    zombiesNear: (p, r) => zombies.some(z => z.alive && Math.hypot(z.obj.position.x - p.x, z.obj.position.z - p.z) < r) };
}
let banT = 0, banQ = [], banOn = false;
function missionBanner(o) {
  if (banOn) { banQ.push(o); return; } banOn = true;
  const b = $('mban'); b.querySelector('small').textContent = o.kick; b.querySelector('b').textContent = o.title; b.querySelector('span').textContent = o.sub || '';
  b.classList.toggle('good', !!o.good); b.classList.toggle('bad', !!o.bad); b.classList.remove('on'); void b.offsetWidth; b.classList.add('on');
  clearTimeout(banT); banT = setTimeout(() => { b.classList.remove('on'); setTimeout(() => { banOn = false; const n = banQ.shift(); if (n) missionBanner(n); }, 350); }, o.good || o.bad ? 4200 : 5600); if (o.good) A.pickup?.(); objHTML = '';
}
// la escena de película al subir al helicóptero; al terminar, la pantalla de fin
let cineBack = null, cineMin0 = 0, cineBld = 0;
function startEnding() {
  const hp = RS.heliParts(); if (!hp) { showEnding(); return; }
  if (D.cur) { D.forceExit(); A.engine(-1); }
  cineBack = player.pos.clone(); cineMin0 = gameMin; pg.visible = false; work = null; fireHold = 0;
  $('hud').classList.remove('on'); $('prompt').classList.remove('show', 'work'); $('toast').classList.remove('show'); A.duck(.3);
  CN.startCine({ ...hp, onEnd: () => {
    A.duck(1); player.pos.copy(cineBack); player.vy = 0; pg.position.copy(player.pos); pg.visible = true; invulT = 8;
    T.updateTerrain(player.pos, 0, 0, true); updateBuildings(player.pos); showEnding();
  } });
}
function cineFrame(dt) {
  const fp = CN.tickCine(dt); if (!fp) return;
  // la tarde cae durante el vuelo: llegan al mar con el sol bajo
  { const d0 = Math.floor(cineMin0 / 1440) * 1440, to = Math.max(cineMin0, d0 + 16.4 * 60), k = clamp((CN.time() - 10) / 75, 0, 1); gameMin = cineMin0 + (to - cineMin0) * k * k * (3 - 2 * k); }
  player.pos.copy(fp); invulT = 1;
  updateZombies(dt, player, t, () => {});
  dayLight(dt, fp); flash.intensity = 0;
  camera.getWorldDirection(tmpV); A.setListener(camera.position, tmpV);
  updateWorld(t, fp); T.updateTerrain(fp, dt, t); sky.position.copy(camera.position); fitFar();
  updateRain(dt, camera.position, false);
  const showCity = !T.cityHidden(fp); if (showCity !== cityShown) { cityShown = showCity; for (const o of cityObjs) o.visible = showCity; cullItems(); }
  if ((cineBld -= dt) <= 0) { cineBld = .3; updateBuildings(fp); cullItems(); }
  camera.updateMatrixWorld(); _pv.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); _fr.setFromProjectionMatrix(_pv);
  for (const z of zombies) { _sph.center.set(z.obj.position.x, z.obj.position.y + .9, z.obj.position.z); _sph.radius = 4; z.obj.visible = _fr.intersectsSphere(_sph); }
  drsTick(dt); RE.cuadro(camera, dt); renderer.render(scene, camera);
}
function showEnding() {
  paused = true; A.heli(-1, 0); if (D.cur) { D.forceExit(); pg.visible = true; A.engine(-1); }
  const days = Math.floor(gameMin / 1440) + 1, n = C.homeCount();
  $('endTxt').textContent = `Sobreviviste ${days} ${days === 1 ? 'día' : 'días'} y eliminaste ${player.kills} ${player.kills === 1 ? 'zombie' : 'zombies'}. ` + (n ? `El helicóptero pasó por la plaza y recogió a ${n === 1 ? 'la persona' : `las ${n} personas`} de tu refugio. Nadie se quedó atrás.` : 'Te fuiste solo. La plaza queda vacía, con la fogata apagada.') + ' En Base Norte hay muros, agua y gente. Por primera vez en mucho tiempo, duermes sin miedo.';
  $('sEnd').classList.remove('hide'); $('hud').classList.remove('on'); writeSave(true);
}
$('bEndGo').addEventListener('click', () => { $('sEnd').classList.add('hide'); $('hud').classList.add('on'); RS.cleanup(); paused = false; clock.getDelta(); toast('Puedes seguir explorando el mundo.', 4); });
$('bEndMenu').addEventListener('click', async () => { await writeSave('exit'); location.hash = ''; location.reload(); });
function die(why) {
  if (D.cur) { D.forceExit(); pg.visible = true; A.engine(-1); }
  player.alive = false; player.hp = 0; work = null; updateHUD(); deathAt = player.pos.clone(); A.stopMusic(2.5);
  const days = Math.floor(gameMin / 1440) + 1, h = Math.floor(gameMin % 1440 / 60);
  $('deadTxt').textContent = `${why} Llegaste al día ${days}, ${String(h).padStart(2, '0')}:00, y eliminaste ${player.kills} ${player.kills === 1 ? 'zombie' : 'zombies'}.`;
  const w = packW(); $('deadPack').textContent = w > 0 ? 'Si despiertas en el refugio, lo que traías en la mochila se queda tirado aquí. Puedes volver por ello.' : 'Tu mochila estaba vacía: no pierdes nada.';
  const rb = $('bRevive'), canBuy = SHOP.SHOP.v >= 300; rb.classList.toggle('hide2', !SHOP.SHOP.rev && !canBuy);
  rb.innerHTML = SHOP.SHOP.rev ? `SEGUNDA OPORTUNIDAD <small>(te quedan ${SHOP.SHOP.rev})</small>` : `SEGUNDA OPORTUNIDAD <small>· 300 Viales</small>`;
  setTimeout(() => { $('sDead').classList.remove('hide'); $('hud').classList.remove('on'); }, 1800); portalPlay(false);
}
// ---- después de morir
let deathAt = null, invulT = 0, dropMesh = null, drop = null;
function revive() {
  if (SHOP.SHOP.rev > 0) SHOP.SHOP.rev--; else if (SHOP.SHOP.v >= 300) SHOP.SHOP.v -= 300; else return;
  player.alive = true; player.hp = 100; invulT = 6; $('sDead').classList.add('hide'); $('hud').classList.add('on');
  for (const z of zombies) if (z.alive && z.obj.position.distanceTo(player.pos) < 4) { const d = z.obj.position.clone().sub(player.pos).setY(0).normalize(); z.obj.position.addScaledVector(d, 3); z.flinch = .6; z.flinchDir = d; }
  clock.getDelta(); toast('Te levantaste. Tienes unos segundos para escapar.', 4); updateHUD(); writeSave(true); portalPlay(true);
}
function wakeAtRefuge() {
  // lo de la mochila se queda donde caíste
  concilia(); const lost = { ...player.pack };
  for (const [k, n] of Object.entries(lost)) { const b = store(k); if (b[k] !== undefined) b[k] = Math.max(0, b[k] - n); }
  player.pack = {}; antes = null;
  if (Object.keys(lost).length && deathAt) setDrop({ x: deathAt.x, y: deathAt.y, z: deathAt.z, it: lost }); 
  gameMin += 6 * 60; player.alive = true; player.hp = 60; player.food = Math.max(player.food, 40); player.water = Math.max(player.water, 40); player.energy = Math.max(player.energy, 50); invulT = 5;
  player.pos.set(SAFE.x + 3, 0, SAFE.z + 8); player.pos.y = T.walkHeight(player.pos.x, player.pos.z); player.vy = 0; fallTop = null; T.updateTerrain(player.pos, 0, 0, true); updateBuildings(player.pos);
  for (const z of zombies) if (z.alive && z.obj.position.distanceTo(player.pos) < 30) { z.alive = false; z.obj.visible = false; }
  $('sDead').classList.add('hide'); $('hud').classList.add('on'); clock.getDelta();
  cargaBasico(); toast(Object.keys(lost).length ? 'Otros sobrevivientes te trajeron al refugio. Tu mochila quedó donde caíste: está marcada en el mapa.' : 'Otros sobrevivientes te trajeron al refugio.', 5);
  updateHUD(); writeSave(true);
}
function setDrop(d) {
  if (dropMesh) { scene.remove(dropMesh); dropMesh = null; } drop = d; if (!d) return;
  const g = new THREE.Group(), b = bulto(); b.scale.setScalar(1.15); b.rotation.y = .6; g.add(b);
  g.position.set(d.x, Math.max(T.walkHeight(d.x, d.z), d.y), d.z); scene.add(g); dropMesh = g;
}
$('bRevive').addEventListener('click', revive);
// portales de juegos (versión para CrazyGames): avisos de "jugando/en pausa" y un anuncio al despertar. En el sitio oficial no hace nada.
const PORTAL = () => window.PORTAL_API || null;
function portalPlay(on) { try { PORTAL()?.gameplay(on); } catch (e) { } }
$('bWake').addEventListener('click', () => { const P = PORTAL(); if (!P) return wakeAtRefuge(); P.ad(() => { wakeAtRefuge(); portalPlay(true); }, () => A.suspend(true), () => A.suspend(false)); });

// ---------------------------------------------------------------- pantallas, cuenta y guardado
let devAge = null; // menú de pruebas: ver el mundo en otro día
const NCITY = itemSpots.length; // objetos de la ciudad (siempre en el mismo orden): se guarda cuáles ya tomaste
function saveBody() {
  const P = player;
  return { gameMin: Math.round(gameMin * 10) / 10, p: { x: +P.pos.x.toFixed(2), y: +P.pos.y.toFixed(2), z: +P.pos.z.toFixed(2), hp: Math.round(P.hp), food: Math.round(P.food), water: Math.round(P.water), energy: Math.round(P.energy), mag: P.mag, reserve: P.reserve, inv: { ...P.inv }, mat: { ...P.mat }, kills: P.kills, weapon: P.weapon, owned: { ...P.owned }, mags: { ...P.mags }, ammo: { ...P.ammo }, sk: { ...P.sk }, dur: { ...P.dur }, pack: { ...P.pack }, guarda: ORDER.filter(k => P.guarda[k]) }, drop, suelo: suelo.map(b => ({ x: +b.x.toFixed(2), y: +b.y.toFixed(2), z: +b.z.toFixed(2), it: { ...b.it }, w: b.w.map(a => ({ k: a.k, d: a.d })) })),
    col: C.serialize(), taken: items.slice(0, NCITY).map((it, i) => it.taken ? i : -1).filter(i => i >= 0), srch: SR.serialize(), veh: D.serialize(), base: BS.serialize(), rescue: RS.serialize(), ms: MS.serialize(), shop: SHOP.serialize() };
}
async function writeSave(force = false) {
  if (!started || !player.alive) return false;
  const ok = await ACCT.saveGame(saveBody(), force); if (force || ok) UIX.savedFlash(); return ok;
}
addEventListener('pagehide', () => writeSave('exit'));
DES.vigila(renderer, () => writeSave('exit'));
document.addEventListener('visibilitychange', () => { if (document.hidden) writeSave('exit'); });
function applyPrefs() {
  A.setVolume(PREFS.vol);
  const q = PREFS.quality >= 0 ? PREFS.quality : q0; if (q !== quality) applyQuality(q);
}
// cel/tablet: el juego es horizontal. Al jugar pide pantalla completa y gira a horizontal;
// si el aparato sigue vertical, aparece un aviso (con opción de jugar en vertical, que se recuerda)
function goLandscape() {
  if (!isTouch) return;
  const lock = () => screen.orientation?.lock?.('landscape').catch(() => {});
  const de = document.documentElement;
  if (de.requestFullscreen && !document.fullscreenElement) de.requestFullscreen().then(lock, lock); else lock();
}
const portraitMQ = matchMedia('(orientation: portrait)');
function rotCheck() {
  let vok = false; try { vok = localStorage.getItem('ur:vert') === '1'; } catch (e) { }
  const show = isTouch && started && portraitMQ.matches && !vok;
  $('rot').classList.toggle('hide', !show);
  if (show && !paused && player.alive) setPause(true);
}
portraitMQ.addEventListener?.('change', rotCheck);
$('rotGo').addEventListener('click', () => { goLandscape(); setTimeout(rotCheck, 400); });
$('rotVert').addEventListener('click', () => { try { localStorage.setItem('ur:vert', '1'); } catch (e) { } rotCheck(); });
function startGame(msg) {
  A.initAudio(); A.setVolume(PREFS.vol); started = true; portalPlay(true); window.__started = true; $('sStart').classList.add('hide'); $('hud').classList.add('on');
  toast(msg, 6); drawObjective(); updateHUD();
  goLandscape(); setTimeout(rotCheck, 700);
  setTimeout(() => writeSave(true), 4000);
  regenDay = Math.floor(gameMin / 1440);
  setTimeout(() => { if (player.alive) SHOP.daily(); }, 6500);
}
function newGame() { SHOP.load(loaded.save?.body.shop || loaded.backup?.body.shop || null, 0); BS.load(null); applyShop(); setDrop(null); RS.load(null); C.newGame(); MS.load({ c: 0, d: [] }); player.mat = SR.freshMat(); player.pack = {}; player.guarda = {}; antes = null; cargaSuelo([]); SR.load([]); D.reset(); pg.visible = true; startGame('Esta plaza puede ser tu refugio. Despéjala: elimina a los zombies y retira los escombros.'); }
function continueGame(sv) {
  const d = sv.body; gameMin = d.gameMin; Object.assign(player, { hp: d.p.hp, food: d.p.food, water: d.p.water, energy: d.p.energy, inv: d.p.inv, kills: d.p.kills, sk: SKL.clean(d.p.sk) });
  if (d.p.owned) { Object.assign(player.owned, d.p.owned); Object.assign(player.mags, d.p.mags); Object.assign(player.ammo, d.p.ammo); player.weapon = d.p.weapon === 'mano' || player.owned[d.p.weapon] ? d.p.weapon : 'mano'; }
  else { player.owned.rifle = true; player.weapon = 'rifle'; player.mags.rifle = d.p.mag; player.ammo.rifle = d.p.reserve; } // partida de antes de las armas nuevas
  // partidas de antes del inventario: llevabas todas las armas encima. Se quedan contigo la que traías en la mano y las mejores; las demás, en la bodega
  player.guarda = {}; const viejo = !Array.isArray(d.p.guarda); for (const k of d.p.guarda || []) if (WPN[k] && !player.owned[k]) player.guarda[k] = true;
  const val = ['rifle', 'shotgun', 'axe', 'revolver'], or = k => k === player.weapon ? -1 : val.includes(k) ? 0 : 1; for (const c in CUPO) { const l = lleva(c).sort((a, b) => or(a) - or(b)); for (const k of l.slice(CUPO[c])) { player.owned[k] = false; player.guarda[k] = true; } }
  muzzleTip = gunMesh[player.weapon]?.userData.tip || null;
  player.pos.set(d.p.x, Math.max(T.walkHeight(d.p.x, d.p.z), d.p.y || 0), d.p.z); player.vy = 0; fallTop = null; T.updateTerrain(player.pos, 0, 0, true); updateBuildings(player.pos);
  player.mat = SR.cleanMat(d.p.mat); SR.load(d.srch); D.load(d.veh); BS.load(d.base); RS.load(d.rescue); pg.visible = true; player.inv = { meat: 0, cooked: 0, ...player.inv };
  for (const i of d.taken) { const it = items[i]; if (it && i < NCITY && !it.taken) { it.taken = true; scene.remove(it.mesh); } }
  player.dur = { ...(d.p.dur || {}) }; player.pack = { ...(d.p.pack || {}) }; player.inv = { kit: 0, ...player.inv }; antes = null;
  SHOP.load(d.shop, player.kills); applyShop(); setDrop(d.drop || null); cargaSuelo(d.suelo); if (viejo) cargaBasico();
  try { C.load(d.col); } catch (e) { console.warn('colonia', e); C.newGame(); }
  try { MS.load(d.ms, msCtx()); } catch (e) { console.warn('misiones', e); }
  updateHUD(); startGame(`Día ${Math.floor(gameMin / 1440) + 1}. Continúas donde te quedaste.`);
}
function paintMenu() {
  UIX.paintChip();
  const sv = loaded.save;
  $('bContinue').classList.toggle('hide', !sv); $('bPlay').classList.toggle('hide', !!sv);
  if (sv) $('bContinue').textContent = `CONTINUAR · DÍA ${Math.floor(sv.body.gameMin / 1440) + 1}`;
  $('saveNote').textContent = ACCT.ACC.mode === 'cloud' ? 'Tu partida se guarda sola en tu cuenta: aunque borres la app o cambies de dispositivo, sigue intacta.' : 'Sin sesión: la partida solo se guarda en este dispositivo.';
}
const curFacts = () => UIX.factsOf(started ? saveBody() : loaded.save?.body);
function paintSkills() {
  $('skills').innerHTML = Object.entries(SKL.SK).map(([k, d]) => { const l = lv(k); return `<div class="sk"><div><b>${d.name}</b><span>${l >= SKL.MAXL ? 'NIVEL MÁX.' : 'NIVEL ' + l}</span></div><i style="--p:${(SKL.progress(player.sk[k]) * 100).toFixed(0)}%"></i><small>${d.how}</small></div>`; }).join('');
}
function setPause(p) { if ((mapOpen || invOpen) && !p) return; if (invOpen) return; if (UIX.talkOpen()) return; if (!p && SHOP.isOpen()) SHOP.closeShop(); paused = p; if (p) { paintSkills(); $('bShopN').textContent = SHOP.SHOP.v.toLocaleString('es-MX'); } $('sPause').classList.toggle('hide', !p); A.suspend(p); portalPlay(!p); if (p) { writeSave(true); $('pauseNote').textContent = UIX.syncText(); paintHelp(); } else if (inMode === 'kb' && started && player.alive) lockMouse(); }
// ---------------------------------------------------------------- tienda, perro y recursos que vuelven
let regenDay = 0, vgainT = 0, enRef = null;
function applyShop() {
  setOutfit(SHOP.SHOP.fit); setSkin(SHOP.SHOP.skin); BS.setExtras(SHOP.SHOP.own);
  if (SHOP.SHOP.dog) DOG.spawn(SHOP.SHOP.breed); else if (DOG.has()) DOG.remove();
  if (cacheMesh) { scene.remove(cacheMesh); cacheMesh = null; } if (cacheSpot) { SR.removeSpot(cacheSpot); cacheSpot = null; }
  const tm = SHOP.SHOP.tm; if (tm) placeCache(tm);
}
let lastCar = null, cacheMesh = null, cacheSpot = null;
const PAINT = { p_red: 0x8a1a14, p_black: 0x141416, p_army: 0x4b5236, p_blue: 0x1f3a66 };
function shopApply(it, wearOnly) {
  const id = it.id, guns = ORDER.filter(k => player.owned[k] && !WPN[k].melee), car = D.cur || lastCar;
  if (it.sel === 'fit' || it.acc) { setOutfit(SHOP.SHOP.fit); return wearOnly ? '' : `Compraste: ${it.name.toLowerCase()}.`; }
  if (it.sel === 'skin') { setSkin(id); return wearOnly ? '' : `Tus armas ahora tienen ${it.name.toLowerCase()}.`; }
  if (it.sel === 'breed') { DOG.spawn(id); return wearOnly ? '' : `Tu perro ahora es ${it.name.replace('Raza: ', '')}.`; }
  if (WPN[id]) { giveWeapon(id, true); return `¡${it.name}! Ya está en tus manos.`; }
  if (id === 'bolts') { player.ammo.bolts += 10; updateHUD(); return '+10 flechas'; }
  if (id === 'scope') return 'Mira puesta: apunta con el rifle o el francotirador para ver más de cerca.';
  if (id === 'silencer') return 'Silenciador puesto en la pistola: casi no hace ruido.';
  if (id === 'dog') { SHOP.SHOP.dog = { hp: 100 }; DOG.spawn(SHOP.SHOP.breed); return 'Tu perro ya está contigo: te sigue y te avisa cuando hay infectados cerca.'; }
  if (id === 'd_vest') return 'Tu perro trae chaleco: muerde más fuerte.';
  if (id === 'd_nose') return 'Tu perro olfatea: los puntos verdes del minimapa son lugares sin revisar.';
  if (id === 'd_bags') { updateHUD(); return 'Tu perro carga alforjas: +20 de espacio.'; }
  if (['garden', 'bigtank', 'flags', 'sofas', 'strings'].includes(id)) { BS.setExtras(SHOP.SHOP.own); return `Listo: ${it.name.toLowerCase()} en la plaza.`; }
  if (PAINT[id] || id === 'fuel' || id === 'engine') {
    if (!car) { SHOP.SHOP.v += it.price; return 'Primero maneja un carro: esto es para el carro en el que vas o el último que manejaste. No se te cobró.'; }
    if (PAINT[id]) { D.paint(car, PAINT[id]); return `Pintaste ${D.NAME[car.t]}.`; }
    if (id === 'fuel') { D.refuel(car, 2); return `Le echaste gasolina a ${D.NAME[car.t]}: ahora tiene ${Math.round(car.fuel * 100)}%.`; }
    D.repair(car); return `El motor de ${D.NAME[car.t]} quedó como nuevo.`;
  }
  if (id === 'bag1' || id === 'bag2') { updateHUD(); return `Mochila nueva: ahora cargas ${packCap()}.`; }
  if (id === 'revive') { SHOP.SHOP.rev++; return `Tienes ${SHOP.SHOP.rev} ${SHOP.SHOP.rev === 1 ? 'segunda oportunidad' : 'segundas oportunidades'}. Si mueres, tócala para levantarte ahí mismo.`; }
  if (id === 'kit') { player.inv.kit++; updateHUD(); return 'Kit de reparación: abre tu mochila, toca un arma y repárala.'; }
  if (id === 'lamp') return 'Linterna potente: de noche alumbra el doble de lejos.';
  if (id === 'xp2') { SHOP.SHOP.xp2 = Math.max(SHOP.SHOP.xp2, gameMin) + 1440; return 'Doble experiencia durante un día del juego.'; }
  if (id === 'treasure') { const ok = placeCache(); if (!ok) { SHOP.SHOP.v += it.price; return 'No encontré dónde esconderlo. No se te cobró.'; } return 'Mapa del tesoro: el escondite está marcado con una X en el minimapa y en el mapa.'; }
  if (id === 'ammo') { const add = { pistol: 24, revolver: 12, rifle: 40, sniper: 8, shotgun: 12, crossbow: 6, bow: 6 }; for (const g of guns) player.ammo[WPN[g].ammo] += add[g] || 10; updateHUD(); return 'Caja de munición: balas para ' + guns.map(g => WPN[g].name.toLowerCase()).join(', ') + '.'; }
  if (id === 'meds') { player.inv.med += 3; updateHUD(); return '+3 botiquines: en tu mochila si caben; si no, en la bodega.'; }
  if (id === 'food') { player.inv.can += 5; player.inv.water += 5; updateHUD(); return '+5 latas y +5 botellas de agua'; }
  if (id === 'mats') { const m = { metal: 6, tornillos: 12, cinta: 2, alambre: 4, cobre: 3, tela: 4 }; for (const k in m) if (player.mat[k] !== undefined) player.mat[k] += m[k]; return 'Materiales: chatarra, tornillos, cinta, alambre, cobre y tela.'; }
}
// mapa del tesoro: un escondite con buen botín, lejos de ti
function placeCache(at) {
  let p = at;
  if (!p) { const far = SR.allSpots().filter(s => !s.cache && Math.hypot(s.x - player.pos.x, s.z - player.pos.z) > 260); if (!far.length) return false; const s = far[Math.floor(Math.random() * far.length)]; p = { x: s.x + .8, y: s.y, z: s.z + .8 }; }
  if (cacheSpot) SR.removeSpot(cacheSpot); const sp = SR.addSpot('cache', p.x, p.y, p.z, 1.8); if (!sp) return false; cacheSpot = sp; sp.cache = true; SR.searched.delete(sp.key); SHOP.SHOP.tm = { x: p.x, y: p.y, z: p.z };
  if (cacheMesh) scene.remove(cacheMesh);
  const g = new THREE.Group(), w = new THREE.MeshStandardMaterial({ color: 0x5a4a2a, roughness: .85 }), mt = new THREE.MeshStandardMaterial({ color: 0x3a3c3e, roughness: .5, metalness: .6 });
  const b = new THREE.Mesh(new THREE.BoxGeometry(.9, .5, .55), w); b.position.y = .25; b.castShadow = true; g.add(b);
  for (const x of [-.3, .3]) { const s2 = new THREE.Mesh(new THREE.BoxGeometry(.06, .52, .57), mt); s2.position.set(x, .25, 0); g.add(s2); }
  g.position.set(p.x, Math.max(T.walkHeight(p.x, p.z), p.y), p.z); scene.add(g); cacheMesh = g; return true;
}
SHOP.initShop({
  apply: shopApply, toast: (m, s) => toast(m, s), thumb: shopThumb, save: () => writeSave(true),
  gain: (n, why) => { const el = $('vgain'); el.innerHTML = `${SHOP.VIAL}<b>+${n}</b><span>${why}</span>`; el.classList.add('show'); vgainT = 4; },
  closed: () => { if (paused) updateHUD(); },
});
DOG.init({ player: () => player, zombies, inCar: () => !!D.cur, sound: (k, p) => A.animal(k, p),
  ground: (x, z, y) => { const g = Math.max(T.walkHeight(x, z), groundAt(x, z, y)); return g + floorOff(x, z, g); },
  damage: (z, n, head, dir) => damage(z, n, head, dir), kill: () => { addKill(); updateHUD(); }, vest: () => SHOP.has('d_vest') });
$('bShop').addEventListener('click', () => SHOP.openShop());
UIX.initUI({
  prefs: () => PREFS, quality: () => quality, inGame: () => started && player.alive,
  setPrefs: p => { PREFS = p; ACCT.savePrefs(p); applyPrefs(); try { localStorage.setItem('ultimo-refugio:texq', String(p.quality)); } catch (e) { } },
  version: () => VER.VERSION, devActions: () => devActions(),
  saveNow: () => writeSave(true), backup: () => loaded.backup,
  askNewGame: async () => {
    if (!started && !loaded.save) { $('sSet').classList.add('hide'); newGame(); return; }
    const ok = await UIX.confirmDlg({ title: '¿Empezar una partida nueva?', body: started ? 'Se cerrará la partida que tienes abierta y empezarás otra vez desde el día 1, solo en la plaza.' : 'Tu partida guardada se cerrará y empezarás otra vez desde el día 1, solo en la plaza.',
      facts: curFacts(), note: 'Guardaremos una copia de respaldo de esta partida: podrás recuperarla en Ajustes › Partida.', yes: 'EMPEZAR DE NUEVO',
      work: () => ACCT.newGameReset(started && player.alive ? saveBody() : null) });
    if (ok) { location.hash = 'nueva'; location.reload(); }
  },
  askRestore: async () => {
    const b = loaded.backup; if (!b) return;
    const ok = await UIX.confirmDlg({ title: '¿Recuperar la copia de respaldo?', body: 'La partida actual se reemplazará por la copia de respaldo.', facts: UIX.factsOf(b.body), yes: 'RECUPERAR', danger: false, work: () => ACCT.restoreBackup(b) });
    if (ok) { location.hash = ''; location.reload(); }
  },
  askLogin: async () => {
    const ok = await UIX.confirmDlg({ title: 'Crear cuenta o entrar', body: 'Guardaremos tu partida y se abrirá la pantalla de cuenta. Si tu cuenta no tiene partida, podrás pasarle la de este dispositivo.', yes: 'CONTINUAR', danger: false, work: () => writeSave(true) });
    if (ok) { location.hash = 'cuenta'; location.reload(); }
  },
  askLogout: async () => {
    const ok = await UIX.confirmDlg({ title: '¿Cerrar sesión?', body: `Tu partida queda guardada en la cuenta de ${ACCT.ACC.name || 'este jugador'}. En este dispositivo se cerrará la sesión y podrá entrar otra persona.`, facts: curFacts(), yes: 'CERRAR SESIÓN',
      work: async () => { await writeSave('exit'); await ACCT.logout(); } });
    if (ok) { location.hash = 'cuenta'; location.reload(); }
  },
  askDelAcc: async () => {
    let msg = '';
    const ok = await UIX.confirmDlg({ title: '¿Borrar tu cuenta por completo?', body: 'Se borrarán tu cuenta, tu nombre de jugador, tus partidas y tus ajustes, en el servidor y en este dispositivo. No se puede deshacer.', yes: 'BORRAR MI CUENTA',
      work: async () => { try { await ACCT.deleteAccount(); } catch (e) { msg = ACCT.errText(e); } } });
    if (!ok) return;
    if (msg) { await UIX.confirmDlg({ title: 'No se pudo borrar la cuenta', body: msg, yes: 'ENTENDIDO', no: 'CERRAR', danger: false }); return; }
    location.hash = 'cuenta'; location.reload();
  },
  askDelete: async () => {
    const ok = await UIX.confirmDlg({ title: '¿Borrar todos tus datos del juego?', body: 'Se borrarán tu partida, la copia de respaldo y tus ajustes, en tu cuenta y en este dispositivo. No se puede deshacer.', yes: 'BORRAR TODO', work: () => ACCT.deleteAll() });
    if (ok) { location.hash = ''; location.reload(); }
  },
});
$('bPlay').addEventListener('click', () => { if (!loaded.save) newGame(); });
$('bContinue').addEventListener('click', () => { if (loaded.save) continueGame(loaded.save); });
$('bSettings').addEventListener('click', UIX.openSettings);
$('bPauseSet').addEventListener('click', UIX.openSettings);
// lista de misiones (desde la pausa)
let misTab = 'h';
const escH = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
function paintMis() {
  $('tabHist').classList.toggle('on', misTab === 'h'); $('tabSide').classList.toggle('on', misTab === 's');
  $('tabHist').setAttribute('aria-selected', misTab === 'h'); $('tabSide').setAttribute('aria-selected', misTab === 's');
  let h = '';
  if (misTab === 'h') {
    const L = MS.list(), done = L.filter(m => m.state === 'done').length; let ch = 0;
    $('misSum').textContent = `Historia: ${done} de ${L.length} misiones completadas`;
    for (const m of L) { if (m.ch !== ch) { ch = m.ch; h += `<h3>CAPÍTULO ${ch} · ${MS.CHAPTERS[ch].toUpperCase()}</h3>`; }
      const shown = m.state !== 'locked' || L[m.i - 1]?.state === 'cur';
      h += `<div class="misrow ${m.state}"><i>${m.state === 'done' ? '✓' : m.state === 'cur' ? '➜' : '·'}</i><span>${m.i + 1}. ${shown ? escH(m.name) : '???'}</span><em>${'★'.repeat(m.stars)}</em>${m.state === 'cur' ? `<p>${escH(m.desc)}</p>` : ''}</div>`; }
  } else {
    const L0 = MS.sideList(), done = L0.filter(m => m.state === 'done').length; let cat = '';
    const reqOf = c => Math.min(...L0.filter(m => m.cat === c).map(m => m.req || 1)), L = [...L0].sort((a, b) => reqOf(a.cat) - reqOf(b.cat) || a.i - b.i);
    $('misSum').textContent = `Secundarias: ${done} de ${L.length} · juega una a la vez, junto con la historia`;
    for (const m of L) { if (m.cat !== cat) { cat = m.cat; h += `<h3>${MS.CATS[cat].toUpperCase()}</h3>`; }
      const btn = m.state === 'open' ? `<button class="go" data-s="${m.i}">JUGAR</button>` : m.state === 'cur' ? `<button class="go drop" data-d="1">DEJAR</button>` : '';
      h += `<div class="misrow ${m.state} sd"><i>${m.state === 'done' ? '✓' : m.state === 'cur' ? '➜' : m.state === 'open' ? '◆' : '·'}</i><span>${m.state === 'locked' ? (m.why === 'cap' ? `${escH(m.name)} · se abre en el capítulo ${m.req}` : `${escH(m.name)} · después de «${escH(m.prevName)}»`) : escH(m.name)}</span><em>${'★'.repeat(m.stars)}</em>${btn}${m.state === 'cur' || m.state === 'open' ? `<p>${escH(m.desc)}</p>` : ''}</div>`; }
  }
  $('misList').innerHTML = h;
}
$('misList').addEventListener('click', e => { const b = e.target.closest('.go'); if (!b) return;
  if (b.dataset.d) { MS.dropSide(); toast('Dejaste la misión secundaria'); } else if (MS.startSide(+b.dataset.s)) { $('sMis').classList.add('hide'); setPause(false); return; }
  paintMis(); });
$('tabHist').addEventListener('click', () => { misTab = 'h'; paintMis(); $('misList').scrollTop = 0; });
$('tabSide').addEventListener('click', () => { misTab = 's'; paintMis(); $('misList').scrollTop = 0; });
$('bMis').addEventListener('click', () => {
  paintMis(); $('sMis').classList.remove('hide');
  requestAnimationFrame(() => $('misList').querySelector('.cur')?.scrollIntoView({ block: 'center' }));
});
$('bMisBack').addEventListener('click', () => $('sMis').classList.add('hide'));
$('bQuit').addEventListener('click', async () => { $('bQuit').disabled = true; $('bQuit').textContent = 'GUARDANDO…'; await writeSave(true); location.hash = ''; location.reload(); });
// arranque: sesión → partida de esa cuenta → menú
DES.barra(1); DES.ajuste(PJ); CI.ajuste(); $('sLoad').classList.add('hide');
(async () => {
  const wantAcc = location.hash === '#cuenta'; if (wantAcc) history.replaceState(null, '', location.pathname + location.search);
  PREFS = await UIX.signIn(accP, wantAcc); applyPrefs();
  loaded = await ACCT.loadGame();
  if (loaded.guest) {
    const ok = await UIX.confirmDlg({ title: 'Hay una partida sin cuenta en este dispositivo', body: '¿Quieres pasarla a tu cuenta? Así quedará guardada aunque borres la app.', facts: UIX.factsOf(loaded.guest.body), yes: 'PASARLA A MI CUENTA', no: 'NO, GRACIAS', danger: false });
    if (ok) loaded.save = ACCT.adoptGuest(loaded.guest);
  }
  paintMenu();
  await showNews();
  if (location.hash === '#nueva') { history.replaceState(null, '', location.pathname + location.search); newGame(); return; }
  $('sStart').classList.remove('hide'); try { window.PORTAL_API?.loaded(); } catch (e) { }
})();
// novedades de la versión (una vez por versión) y aviso si la app de Android es vieja
async function showNews() {
  const KEY = 'ultimo-refugio:version', seen = localStorage.getItem(KEY);
  const appV = +(navigator.userAgent.match(/UltimoRefugioApp\/(\d+)/) || [])[1] || 0;
  if (appV && appV < VER.APK_MIN) {
    const ok = await UIX.confirmDlg({ title: 'Hay una app nueva', body: 'La app cambió su firma de seguridad. Descarga la nueva, desinstala esta y luego instala la nueva. Tu partida está guardada en tu cuenta: al entrar con tu correo vuelve sola.', yes: 'DESCARGAR', no: 'MÁS TARDE', danger: false });
    if (ok) { location.href = VER.APK_URL; return; }
  }
  if (seen === VER.VERSION) return;
  try { localStorage.setItem(KEY, VER.VERSION); } catch (e) { }
  if (!seen && !loaded.save) return; // jugador nuevo: no hay nada "nuevo" que contarle
  await UIX.confirmDlg({ title: `Novedades · versión ${VER.VERSION}`, body: 'Esto cambió en el juego:', facts: VER.NOTES, yes: '¡A JUGAR!', no: null, danger: false });
}
// el juego se guarda en el teléfono y se actualiza solo (solo en la página oficial y en pruebas locales)
if ('serviceWorker' in navigator && (location.hostname.endsWith('github.io') || location.hostname === 'localhost') && !location.search.includes('nosw')) {
  setTimeout(() => navigator.serviceWorker.register('sw.js').catch(() => {}), 4000);
}
// mapa completo: tocar el minimapa
let mapOpen = false;
function setMap(o) {
  if (!player.alive || invOpen || (o && paused)) return; mapOpen = o; paused = o; cancelAnimationFrame(mapAnim);
  if (o) { MAPV.cx = player.pos.x; MAPV.cz = player.pos.z; MAPV.z = T.WORLD / (T.inCity(player.pos.x, player.pos.z, 20) ? 300 : 900); mapClamp(); }
  $('bigmap').classList.toggle('hide', !o); if (o) { drawBigMap(); requestAnimationFrame(drawBigMap); }
}
$('mmBtn').addEventListener('click', () => started && setMap(true));
$('bMapClose').addEventListener('click', () => setMap(false));
$('bigmap').addEventListener('click', e => { if (e.target.id === 'bigmap') setMap(false); });
$('bPause').addEventListener('click', () => setPause(true));
$('bResume').addEventListener('click', () => setPause(false));
$('bAgain').addEventListener('click', () => { location.hash = ''; location.reload(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && started && player.alive && !mapOpen && !invOpen) setPause(true); });

// ---------------------------------------------------------------- minimapa
const mm = $('mm'), mg = mm.getContext('2d');
function drawMinimap() {
  const W = 300, s = 1.6; mg.save(); mg.fillStyle = '#2a2f2a'; mg.fillRect(0, 0, W, W);
  mg.translate(W / 2, W / 2); mg.rotate(yaw - Math.PI); mg.scale(s, s); mg.translate(-player.pos.x, -player.pos.z);
  mg.imageSmoothingEnabled = true; mapBase(mg); T.drawMapVectors(mg, 1 / s);
  mg.fillStyle = '#5c5e5c';
  for (let i = -HALF; i <= HALF; i += GRID) { mg.fillRect(-HALF - 9, i - ROAD / 2, 2 * HALF + 18, ROAD); mg.fillRect(i - ROAD / 2, -HALF - 9, ROAD, 2 * HALF + 18); }
  mg.fillStyle = SAFE.active ? 'rgba(120,200,110,.55)' : 'rgba(255,190,90,.28)'; mg.fillRect(SAFE.x - SAFE.r, SAFE.z - SAFE.r, SAFE.r * 2, SAFE.r * 2);
  mg.fillStyle = '#8a8478'; for (const r of interiors) if (r.kind !== 'sewer') mg.fillRect(r.x0, r.z0, r.x1 - r.x0, r.z1 - r.z0);
  mg.fillStyle = '#ffd36a'; for (const it of items) if (!it.taken && Math.abs(it.x - player.pos.x) < 100 && Math.abs(it.z - player.pos.z) < 100) mg.fillRect(it.x - 1.2, it.z - 1.2, 2.4, 2.4);
  mg.fillStyle = '#ff4a3a'; for (const z of zombies) if (z.alive) { mg.beginPath(); mg.arc(z.obj.position.x, z.obj.position.z, 1.8, 0, 7); mg.fill(); }
  for (const s of C.survivors) if (!s.hidden) { mg.fillStyle = s.state === 'pending' ? '#ffd23a' : '#9ae08a'; mg.beginPath(); mg.arc(s.obj.position.x, s.obj.position.z, s.state === 'pending' ? 3.2 + Math.sin(t * 6) : 2, 0, 7); mg.fill(); }
  for (const m of shopMarks()) { mg.fillStyle = m.c; if (m.k === 'nose') mg.fillRect(m.x - 1.4, m.z - 1.4, 2.8, 2.8); else markX(mg, m, 3.2, 1.2); }
  mg.restore();
  for (const m of shopMarks()) if (m.k !== 'nose') { const hx = m.x - player.pos.x, hz = m.z - player.pos.z; if (Math.hypot(hx, hz) * 1.6 > 104) { const a = Math.atan2(hx, hz) - yaw, cx = W / 2 - Math.sin(a) * 106, cy = W / 2 - Math.cos(a) * 106; mg.fillStyle = m.c; mg.beginPath(); mg.arc(cx, cy, 7, 0, 7); mg.fill(); } }
  aroRumbo(W);
  mg.fillStyle = '#fff'; mg.beginPath(); mg.moveTo(W / 2, W / 2 - 9); mg.lineTo(W / 2 - 6, W / 2 + 6); mg.lineTo(W / 2 + 6, W / 2 + 6); mg.fill();
  // flecha a la zona segura
  const sx = SAFE.x - player.pos.x, sz = SAFE.z - player.pos.z; const sd = Math.hypot(sx, sz);
  if (sd > 65) { const a = Math.atan2(sx, sz) - yaw; const r = 106; mg.fillStyle = SAFE.active ? '#9ae08a' : '#ffbe5a'; mg.beginPath(); mg.arc(W / 2 - Math.sin(a) * r, W / 2 - Math.cos(a) * r, 7, 0, 7); mg.fill(); }
  // flecha amarilla hacia quien pide ayuda
  for (const m of [...C.markers(), ...RS.markers(), ...MS.markers()]) if (m.kind === 'help') { const hx = m.x - player.pos.x, hz = m.z - player.pos.z; if (Math.hypot(hx, hz) * 1.6 > 104) { const a = Math.atan2(hx, hz) - yaw; const r = 106; const cx = W / 2 - Math.sin(a) * r, cy = W / 2 - Math.cos(a) * r; mg.fillStyle = '#ffd23a'; mg.beginPath(); mg.arc(cx, cy, 9, 0, 7); mg.fill(); mg.fillStyle = '#1a1208'; mg.font = '900 13px system-ui'; mg.textAlign = 'center'; mg.fillText('!', cx, cy + 5); } }
}

// marcas de la tienda: tu mochila tirada, el escondite del tesoro y lo que huele tu perro
let noseT = 0, noseL = [];
function shopMarks() {
  const o = [];
  if (drop) o.push({ k: 'drop', x: drop.x, z: drop.z, c: '#7ad0ff' });
  if (SHOP.SHOP.tm) o.push({ k: 'cache', x: SHOP.SHOP.tm.x, z: SHOP.SHOP.tm.z, c: '#ff9a3a' });
  if (SHOP.SHOP.dog && SHOP.has('d_nose')) { if (t - noseT > 1.5) { noseT = t; noseL = SR.allSpots().filter(s => !SR.searched.has(s.key) && Math.abs(s.x - player.pos.x) < 50 && Math.abs(s.z - player.pos.z) < 50).map(s => ({ k: 'nose', x: s.x, z: s.z, c: '#7ee08a' })); } o.push(...noseL); }
  return o;
}
function markX(g, m, r, w) { g.strokeStyle = m.c; g.lineWidth = w; g.beginPath(); g.moveTo(m.x - r, m.z - r); g.lineTo(m.x + r, m.z + r); g.moveTo(m.x + r, m.z - r); g.lineTo(m.x - r, m.z + r); g.stroke(); }
const bm = $('bm'), bg = bm.getContext('2d');
// el mapa grande es uno solo: centro (cx,cz) y acercamiento z (1 = todo el mundo). Se mueve con el dedo, se acerca con dos dedos, rueda o botones
const MAPV = { cx: 0, cz: 0, z: 1, zmax: 45 }; let mapAnim = 0;
let mapDraw = 0, mapFling = null;
function mapGeom() {
  const box = bm.parentElement.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1), w = Math.max(50, Math.floor(box.width)), h = Math.max(50, Math.floor(box.height));
  const v = MAPV, E = T.WORLD, k0 = Math.min(w, h) * dpr / (2 * E); return { w, h, dpr, v, E, k: k0 * v.z, k0 };
}
function mapClamp() { const v = MAPV, E = T.WORLD; v.z = clamp(v.z, 1, v.zmax); v.cx = clamp(v.cx, -E, E); v.cz = clamp(v.cz, -E, E); }
function mapRedraw() { if (!mapOpen || mapDraw) return; mapDraw = requestAnimationFrame(() => { mapDraw = 0; drawBigMap(); }); }
// acercar o alejar dejando fijo el punto bajo (sx,sy) (pixeles CSS dentro del canvas)
function mapZoomAt(f, sx, sy) {
  const G = mapGeom(), v = G.v, wx = v.cx + (sx - G.w / 2) * G.dpr / G.k, wz = v.cz + (sy - G.h / 2) * G.dpr / G.k;
  v.z = clamp(v.z * f, 1, v.zmax); const k = G.k0 * v.z; v.cx = wx - (sx - G.w / 2) * G.dpr / k; v.cz = wz - (sy - G.h / 2) * G.dpr / k; mapClamp(); mapRedraw();
}
function mapPan(dx, dy) { const G = mapGeom(); G.v.cx -= dx * G.dpr / G.k; G.v.cz -= dy * G.dpr / G.k; mapClamp(); mapRedraw(); }
// con los botones el acercamiento es suave (y se puede tocar varias veces seguidas)
let mapMeta = null;
function mapVa(z, cx, cz) {
  cancelAnimationFrame(mapAnim); if (mapFling) { cancelAnimationFrame(mapFling); mapFling = null; } const v = MAPV, a = { z: v.z, cx: v.cx, cz: v.cz }, T0 = performance.now(), M = mapMeta = clamp(z, 1, v.zmax);
  const go = now => { if (mapMeta !== M) return; const q = matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : Math.min(1, Math.max(0, now - T0) / 220), e = 1 - (1 - q) ** 3; v.z = a.z * (M / a.z) ** e; if (cx != null) { v.cx = a.cx + (cx - a.cx) * e; v.cz = a.cz + (cz - a.cz) * e; } mapClamp(); mapRedraw(); if (q < 1) mapAnim = requestAnimationFrame(go); else mapMeta = null; }; mapAnim = requestAnimationFrame(go);
}
function mapCenter() { mapVa(Math.max(MAPV.z, T.WORLD / 420), player.pos.x, player.pos.z); }
{ // gestos: 1 dedo mueve (1:1, con inercia al soltar), 2 dedos acercan, doble toque acerca
  const pts = new Map(); let last = null, vel = [0, 0], lastT = 0, tapT = 0;
  const rel = e => { const r = bm.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  const pair = () => { const [a, b] = [...pts.values()]; return { m: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], d: Math.hypot(a[0] - b[0], a[1] - b[1]) || 1 }; };
  bm.addEventListener('pointerdown', e => {
    e.preventDefault(); bm.setPointerCapture?.(e.pointerId); if (mapFling) { cancelAnimationFrame(mapFling); mapFling = null; } cancelAnimationFrame(mapAnim); mapMeta = null;
    pts.set(e.pointerId, rel(e)); vel = [0, 0]; lastT = performance.now();
    if (pts.size === 1) { const now = performance.now(); if (now - tapT < 300) { const [x, y] = rel(e); mapZoomAt(2, x, y); tapT = 0; } else tapT = now; last = rel(e); }
    else if (pts.size === 2) last = pair();
  });
  bm.addEventListener('pointermove', e => {
    if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, rel(e)); const now = performance.now(), dt = Math.max(1, now - lastT); lastT = now;
    if (pts.size === 1 && last && !last.m) { const p = rel(e), dx = p[0] - last[0], dy = p[1] - last[1]; if (Math.abs(dx) + Math.abs(dy) > 3) tapT = 0; mapPan(dx, dy); vel = [dx / dt * .6 + vel[0] * .4, dy / dt * .6 + vel[1] * .4]; last = p; }
    else if (pts.size >= 2 && last && last.m) { const q = pair(); mapPan(q.m[0] - last.m[0], q.m[1] - last.m[1]); mapZoomAt(q.d / last.d, q.m[0], q.m[1]); last = q; vel = [0, 0]; }
  });
  const up = e => {
    if (!pts.has(e.pointerId)) return; pts.delete(e.pointerId);
    if (pts.size === 1) { last = [...pts.values()][0]; vel = [0, 0]; return; }
    if (pts.size) return; last = null;
    if (performance.now() - lastT > 80 || Math.hypot(vel[0], vel[1]) < .15 || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let pt = performance.now(); const go = now => { const d = Math.min(40, now - pt); pt = now; vel = vel.map(x => x * Math.exp(-d / 220)); mapPan(vel[0] * d, vel[1] * d); mapFling = Math.hypot(vel[0], vel[1]) > .02 ? requestAnimationFrame(go) : null; };
    mapFling = requestAnimationFrame(go);
  };
  bm.addEventListener('pointerup', up); bm.addEventListener('pointercancel', up);
  bm.addEventListener('wheel', e => { e.preventDefault(); const [x, y] = rel(e); mapZoomAt(Math.exp(-e.deltaY * (e.deltaMode ? .05 : .0016)), x, y); }, { passive: false });
  $('bMapIn').addEventListener('click', () => mapVa((mapMeta || MAPV.z) * 1.8));
  $('bMapOut').addEventListener('click', () => mapVa((mapMeta || MAPV.z) / 1.8));
  $('bMapMe').addEventListener('click', mapCenter);
  addEventListener('resize', mapRedraw);
}
function drawBigMap() {
  const G = mapGeom(), { w, h, dpr, v, k } = G, CW = w * dpr, CH = h * dpr;
  if (bm.width !== CW || bm.height !== CH) { bm.width = CW; bm.height = CH; bm.style.width = w + 'px'; bm.style.height = h + 'px'; }
  const ox = CW / 2 - v.cx * k, oz = CH / 2 - v.cz * k, P = (x, z) => [x * k + ox, z * k + oz], u = dpr / k; // u: unidades del mundo por pixel CSS
  bg.setTransform(1, 0, 0, 1, 0, 0); bg.fillStyle = '#1d211c'; bg.fillRect(0, 0, CW, CH);
  bg.setTransform(k, 0, 0, k, ox, oz); bg.imageSmoothingEnabled = true; bg.imageSmoothingQuality = 'high';
  mapBase(bg); T.drawMapVectors(bg, u);
  // la ciudad: calles y manzanas (se ven al acercar)
  bg.fillStyle = '#5a5c5a'; for (let i = -HALF; i <= HALF; i += GRID) { bg.fillRect(-HALF - 9, i - ROAD / 2, 2 * HALF + 18, Math.max(ROAD, u)); bg.fillRect(i - ROAD / 2, -HALF - 9, Math.max(ROAD, u), 2 * HALF + 18); }
  if (k > .3 * dpr) {
    bg.fillStyle = '#6a8a4a'; bg.fillRect(PARK.x - 46, PARK.z - 46, 92, 92);
    const colB = { b: '#86817a', o: '#c9b37a', h: '#a8906e', s: '#c98a5a' }; for (const b of blocks) { bg.fillStyle = colB[b.t]; bg.fillRect(b.x - b.w / 2, b.z - b.d / 2, b.w, b.d); }
  }
  bg.fillStyle = SAFE.active ? 'rgba(120,210,110,.55)' : 'rgba(255,190,90,.35)'; bg.fillRect(SAFE.x - SAFE.r, SAFE.z - SAFE.r, SAFE.r * 2, SAFE.r * 2);
  bg.strokeStyle = SAFE.active ? '#9ae08a' : '#ffbe5a'; bg.lineWidth = 2 * u; if (!SAFE.fenced) bg.setLineDash([6 * u, 5 * u]); bg.strokeRect(SAFE.x - SAFE.r, SAFE.z - SAFE.r, SAFE.r * 2, SAFE.r * 2); bg.setLineDash([]);
  { bg.strokeStyle = 'rgba(224,80,64,.9)'; bg.lineWidth = 2 * u; bg.beginPath(); bg.arc(T.BASE.x, T.BASE.z, 200, 0, 7); bg.stroke(); }
  // marcas: siempre del mismo tamaño en pantalla
  bg.setTransform(1, 0, 0, 1, 0, 0); const r = q => q * dpr, dot = (x, z, rad, c) => { const [a, b] = P(x, z); if (a < -20 || b < -20 || a > CW + 20 || b > CH + 20) return; bg.fillStyle = c; bg.beginPath(); bg.arc(a, b, r(rad), 0, 7); bg.fill(); };
  if (k > .9 * dpr) for (const it of items) if (!it.taken && Math.hypot(it.x - player.pos.x, it.z - player.pos.z) < 90) dot(it.x, it.z, 2, '#ffd36a');
  if (k > .25 * dpr) for (const f of fires) dot(f.x, f.z, 3, '#ff9a3a');
  if (k > .12 * dpr) for (const z of zombies) if (z.alive) dot(z.obj.position.x, z.obj.position.z, 2.2, '#ff4a3a');
  for (const s of C.survivors) if (!s.hidden && s.state !== 'pending') dot(s.obj.position.x, s.obj.position.z, 3, '#9ae08a');
  const help = [...C.markers(), ...RS.markers(), ...MS.markers()].filter(m => m.kind === 'help'); for (const s of C.survivors) if (!s.hidden && s.state === 'pending' && !help.some(m => Math.hypot(m.x - s.obj.position.x, m.z - s.obj.position.z) < 4)) help.push({ x: s.obj.position.x, z: s.obj.position.z });
  for (const m of help) { dot(m.x, m.z, 7, '#ffd23a'); const [a, b] = P(m.x, m.z); bg.fillStyle = '#1a1208'; bg.font = `900 ${r(10)}px system-ui`; bg.textAlign = 'center'; bg.fillText('!', a, b + r(3.5)); }
  for (const m of shopMarks()) { const [a, b] = P(m.x, m.z); if (m.k === 'nose') { if (k > .9 * dpr) { bg.fillStyle = m.c; bg.fillRect(a - r(2), b - r(2), r(4), r(4)); } } else markX(bg, { x: a, z: b, c: m.c }, r(6), r(2.4)); }
  // nombres
  bg.textAlign = 'center'; bg.lineWidth = r(3); bg.strokeStyle = 'rgba(0,0,0,.7)'; bg.lineJoin = 'round';
  {
    bg.font = `800 ${r(12)}px system-ui,sans-serif`; bg.fillStyle = '#f3efe6';
    for (const [n, x, z] of T.LABELS) { const [a, b] = P(x, z); bg.strokeText(n.toUpperCase(), a, b); bg.fillText(n.toUpperCase(), a, b); }
    bg.font = `700 ${r(10)}px system-ui,sans-serif`;
    for (const p of T.POIS) if (p.type !== 'field' && p.type !== 'farm' && p.type !== 'base' && p.type !== 'air' && p.type !== 'town') { const [a, b] = P(p.x, p.z); if (a < -60 || b < -20 || a > CW + 60 || b > CH + 20) continue; bg.fillStyle = '#e8dcc0'; bg.beginPath(); bg.arc(a, b, r(2.8), 0, 7); bg.fill(); if (v.z >= 2.4 || p.type === 'gas' || p.type === 'camp') { bg.strokeText(p.name, a, b - r(7)); bg.fillText(p.name, a, b - r(7)); } }
  }
  // jugador: flecha hacia donde mira la cámara
  const [px, pz] = P(player.pos.x, player.pos.z); bg.save(); bg.translate(px, pz); bg.rotate(Math.PI - yaw); bg.scale(dpr * 1.2, dpr * 1.2); bg.fillStyle = '#fff'; bg.strokeStyle = '#000'; bg.lineWidth = 1.5;
  bg.beginPath(); bg.moveTo(0, -11); bg.lineTo(-7, 8); bg.lineTo(0, 4); bg.lineTo(7, 8); bg.closePath(); bg.fill(); bg.stroke(); bg.restore();
  rosa(bg, CW - r(58), r(58), r(38));
}
// rosa de los vientos: el norte siempre es arriba en el mapa grande; en el minimapa gira contigo
const RUMBO = ['N', 'E', 'S', isEN ? 'W' : 'O'];
function rosa(g, x, y, R) {
  g.save(); g.translate(x, y); g.fillStyle = 'rgba(12,14,14,.72)'; g.beginPath(); g.arc(0, 0, R * 1.34, 0, 7); g.fill(); g.strokeStyle = 'rgba(243,239,230,.35)'; g.lineWidth = R * .035; g.beginPath(); g.arc(0, 0, R * .62, 0, 7); g.stroke();
  const pico = (a, l, w, c1, c2) => { g.save(); g.rotate(a); g.fillStyle = c1; g.beginPath(); g.moveTo(0, -l); g.lineTo(-w, -w); g.lineTo(0, 0); g.fill(); g.fillStyle = c2; g.beginPath(); g.moveTo(0, -l); g.lineTo(w, -w); g.lineTo(0, 0); g.fill(); g.restore(); };
  for (let i = 0; i < 4; i++) pico(Math.PI / 4 + i * Math.PI / 2, R * .56, R * .12, '#8d8878', '#5d594e');
  for (let i = 3; i >= 0; i--) pico(i * Math.PI / 2, R * .84, R * .17, i ? '#f3efe6' : '#ff6a58', i ? '#a9a391' : '#b93424');
  g.font = `800 ${R * .36}px system-ui,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; RUMBO.forEach((t, i) => { const a = i * Math.PI / 2; g.fillStyle = i ? '#f3efe6' : '#ff8a7a'; g.fillText(t, Math.sin(a) * R * 1.08, -Math.cos(a) * R * 1.08 + R * .02); });
  g.restore();
}
function aroRumbo(W) {
  const c = W / 2, r0 = c - 15; mg.lineWidth = 30; mg.strokeStyle = 'rgba(12,14,14,.66)'; mg.beginPath(); mg.arc(c, c, r0, 0, 7); mg.stroke();
  mg.save(); mg.translate(c, c); mg.rotate(yaw - Math.PI); mg.strokeStyle = 'rgba(243,239,230,.6)'; mg.lineWidth = 2;
  for (let i = 0; i < 24; i++) { if (i % 6 === 0) continue; const a = i * Math.PI / 12, l = i % 3 ? 6 : 13; mg.beginPath(); mg.moveTo(Math.sin(a) * (c - 5), -Math.cos(a) * (c - 5)); mg.lineTo(Math.sin(a) * (c - 5 - l), -Math.cos(a) * (c - 5 - l)); mg.stroke(); }
  mg.fillStyle = '#ff6a58'; mg.beginPath(); mg.moveTo(0, -(c - 28) - 1); mg.lineTo(-9, -(c - 42)); mg.lineTo(9, -(c - 42)); mg.fill(); // punta del norte
  mg.restore(); mg.font = '800 25px system-ui,sans-serif'; mg.textAlign = 'center'; mg.textBaseline = 'middle';
  RUMBO.forEach((t, i) => { const a = i * Math.PI / 2 + yaw - Math.PI; mg.fillStyle = i ? '#f3efe6' : '#ff8a7a'; mg.fillText(t, c + Math.sin(a) * (r0 - 1), c - Math.cos(a) * (r0 - 1) + 1); }); mg.textBaseline = 'alphabetic';
}

// ---------------------------------------------------------------- bucle
const clock = new THREE.Clock();
const stanceK = [0, 0, 0]; let crawlPh = 0; const cl0 = () => new THREE.Vector3(Math.cos(player.heading), 0, -Math.sin(player.heading));
let weakK = 0; const warned = { food: 0, water: 0 };
function needWarn(k, a, b, c) { const v = player[k], lvl = v <= 0 ? 3 : v < 12 ? 2 : v < 30 ? 1 : 0; if (lvl > warned[k]) { toast([, a, b, c][lvl], 3.5); } warned[k] = lvl; }
let vhudT = 0, lookIdle = 0, ambT = 0, bldT = 0, saveT = 45, gameMin = 8 * 60, t = 0, stepT = 0, spawnT = 0, hudT = 0, mmT = 0, indoorNow = null, prevIndoor = null;
const camPos = new THREE.Vector3(), camLook = new THREE.Vector3(); let camDist = 3.2;
const tmpV = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
// inicial: zombies alrededor de la ciudad
for (let i = 0; i < 10; i++) { for (let k = 0; k < 20; k++) { const p = roadPoint(); const d = Math.hypot(p.x - player.pos.x, p.z - player.pos.z); if (d > 55 && d < 120 && validSpawn(p.x, p.z)) { spawnZombie(p.x, p.z); break; } } }
const corpses = [];
function placeCorpse() {
  for (let k = 0; k < 20; k++) { const a = R(0, 6.28), d = R(25, 95); const x = player.pos.x + Math.sin(a) * d, z = player.pos.z + Math.cos(a) * d; if (validSpawn(x, z)) { const c = spawnCorpse(x, z); corpses.push(c); bloodDecal(x + R(-.4, .4), z + R(-.4, .4)); growing.at(-1).t = 99; pools.scale(growing.at(-1).e, growing.at(-1).max); return; } }
}
for (let i = 0; i < 6; i++) placeCorpse();
let screamT = R(18, 35), shotsT = R(35, 70);
updateHUD();

function wp(o) { return o.getWorldPosition(new THREE.Vector3()); }
// objetos en la mano al comer, beber o curarse
const EAT = (() => {
  const g = {}, m = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: .55, ...o });
  const can = new THREE.Group(); { const b = new THREE.Mesh(new THREE.CylinderGeometry(.034, .034, .1, 14), m(0xb8bcc0, { metalness: .7, roughness: .35 })); can.add(b); const l = new THREE.Mesh(new THREE.CylinderGeometry(.0345, .0345, .06, 14, 1, true), m(0xb0412e)); can.add(l); }
  const bottle = new THREE.Group(); { const b = new THREE.Mesh(new THREE.CylinderGeometry(.03, .032, .17, 12), m(0x9fd3ea, { transparent: true, opacity: .6, roughness: .1 })); bottle.add(b); const n = new THREE.Mesh(new THREE.CylinderGeometry(.012, .026, .05, 10), m(0x9fd3ea, { transparent: true, opacity: .6, roughness: .1 })); n.position.y = .11; bottle.add(n); const c = new THREE.Mesh(new THREE.CylinderGeometry(.013, .013, .016, 10), m(0x2a6fd6)); c.position.y = .142; bottle.add(c); const lb = new THREE.Mesh(new THREE.CylinderGeometry(.0315, .0315, .05, 12, 1, true), m(0x2a6fd6)); lb.position.y = -.01; bottle.add(lb); }
  const meat = new THREE.Mesh(new THREE.BoxGeometry(.05, .045, .14), m(0x6b3418, { roughness: .8 }));
  const roll = new THREE.Mesh(new THREE.CylinderGeometry(.028, .028, .07, 12), m(0xf2f0ea, { roughness: .9 }));
  const wrap = new THREE.Mesh(new THREE.CylinderGeometry(.047, .047, 1, 12, 1, true), m(0xf2f0ea, { roughness: .9, side: THREE.DoubleSide }));
  for (const [k, o] of Object.entries({ eat: can, drink: bottle, meat, heal: roll, wrap })) { o.visible = false; o.traverse(c => { if (c.isMesh) c.castShadow = true; }); scene.add(o); g[k] = o; }
  return g;
})();
function eatProp(p, kind) {
  for (const k in EAT) EAT[k].visible = false;
  if (!p || !EAT[kind]) return;
  const o = EAT[kind]; o.visible = p.w > .5; o.position.copy(p.hand); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), p.up.clone().normalize());
  if (kind === 'meat') o.lookAt(o.position.clone().add(p.up));
  if (kind === 'heal' && p.wrapA) { // la venda se va enrollando en el antebrazo
    const k = Math.min(1, work.t / work.dur), len = .03 + .15 * k, c = p.wrapA.clone().lerp(p.wrapB, .55);
    EAT.wrap.visible = true; EAT.wrap.position.copy(c); EAT.wrap.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), p.up.clone().normalize()); EAT.wrap.scale.set(1, len, 1);
  }
}
function rotWorld(bone, axis, ang) {
  const q = bone.getWorldQuaternion(new THREE.Quaternion()), pq = bone.parent.getWorldQuaternion(new THREE.Quaternion());
  bone.quaternion.copy(pq.invert().multiply(new THREE.Quaternion().setFromAxisAngle(axis, ang).multiply(q))); bone.updateMatrixWorld(true);
}
function aimBone(bone, child, dir, w) {
  if (!bone || !child || w <= 0) return;
  bone.updateMatrixWorld(true);
  const cur = wp(child).sub(wp(bone)).normalize();
  const dq = new THREE.Quaternion().setFromUnitVectors(cur, dir.clone().normalize());
  if (w < 1) dq.slerp(new THREE.Quaternion(), 1 - w);
  const q = bone.getWorldQuaternion(new THREE.Quaternion()), pq = bone.parent.getWorldQuaternion(new THREE.Quaternion());
  bone.quaternion.copy(pq.invert().multiply(dq.multiply(q))); bone.updateMatrixWorld(true);
}

// medidor de rendimiento (menú de pruebas): cuadros por segundo, el peor momento, lo que se dibuja y la memoria
const PERF = { on: localStorage.getItem('ur:perf') === '1', n: 0, acc: 0, worst: 0, worstT: 0, last: performance.now(), el: null };
function perfShow(on) { PERF.on = on; try { localStorage.setItem('ur:perf', on ? '1' : '0'); } catch (e) { } if (!PERF.el) { PERF.el = document.createElement('div'); PERF.el.id = 'perf'; document.body.appendChild(PERF.el); } PERF.el.classList.toggle('hide', !on); }
function perfTick() {
  const now = performance.now(), ms = now - PERF.last; PERF.last = now; if (!PERF.on) return;
  PERF.n++; PERF.acc += ms; if (ms > PERF.worst) PERF.worst = ms;
  if (PERF.acc < 500) return;
  const fps = Math.round(PERF.n * 1000 / PERF.acc), low = Math.round(1000 / PERF.worst); PERF.n = PERF.acc = 0; if (now - PERF.worstT > 4000) { PERF.worstT = now; PERF.worst = 0; }
  const I = renderer.info, mem = performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) + ' MB' : '—';
  const est = Math.round((I.memory.geometries * .09 + I.memory.textures * 1.1)); // estimado de memoria de video (MB)
  const col = fps >= 50 ? '#9ae08a' : fps >= 30 ? '#ffd23a' : '#ff6a5a';
  PERF.el.innerHTML = `<b style="color:${col}">${fps} FPS</b> <small>peor ${low}</small><br>Dibujos ${I.render.calls} · Triáng. ${(I.render.triangles / 1000).toFixed(0)}k<br>Geo ${I.memory.geometries} · Text ${I.memory.textures}<br>Memoria JS ${mem} · Video ~${est} MB<br><small>${Math.round(player.pos.x)}, ${Math.round(player.pos.z)} · calidad ${['baja', 'media', 'alta'][quality] || quality}</small>`;
}
if (PERF.on) perfShow(true);

const _fr = new THREE.Frustum(), _pv = new THREE.Matrix4(), _sph = new THREE.Sphere();

// luz del sol, cielo, nubes y niebla según la hora (c: alrededor de dónde se calculan las sombras)
function dayLight(dt, c) {
  const hr = (gameMin / 60) % 24; const dayK = clamp(Math.sin((hr - 6) / 12 * Math.PI) * 1.6, 0, 1); // 0 noche, 1 día
  const elev = (hr - 6) / 12 * Math.PI; const sunDir = new THREE.Vector3(Math.cos(elev) * .7, Math.max(.08, Math.sin(elev)), .55).normalize();
  sun.position.copy(c).addScaledVector(sunDir, 120); sun.target.position.copy(c); T.waterTick(dt, scene.environment, dayK);
  CI.luz({ dt, dia: dayK, dir: sunDir, lluvia: W.rain, rayo: W.bolt, sun, hemi, scene, renderer });
  return dayK;
}
function frame() {
  requestAnimationFrame(frame);
  let dt = Math.min(clock.getDelta(), .05); perfTick(); GE.camara(camera);
  pollPad(dt); if (started) mapTick(); if (document.pointerLockElement && !wantLock()) document.exitPointerLock?.(); // control de mando (también en menús) y soltar el mouse en menús
  if (!started || paused) { if (!started) { t += dt; const a = t * .05; camera.position.set(SAFE.x + Math.sin(a) * 40, 22, SAFE.z + Math.cos(a) * 40); camera.lookAt(SAFE.x, 2, SAFE.z); RE.cuadro(camera, dt); updateWorld(t, camera.position); T.updateTerrain(camera.position, dt, t); sky.position.copy(camera.position); renderer.render(scene, camera); } return; }
  t += dt;
  if (CN.active()) { cineFrame(dt); return; }
  const alive = player.alive;
  // reloj: de día una hora del juego dura 2 minutos reales; de noche, 1 minuto y medio
  const hr0 = (gameMin / 60) % 24; const gm = dt * (hr0 < 6 || hr0 >= 20 ? 60 / 90 : 60 / 120); gameMin += gm;

  // ---- entrada
  let mx = input.mx, my = input.my;
  if (inMode === 'pad') { mx = PAD.move[0]; my = PAD.move[1]; const k = (input.aim ? 520 : 900) * dt; input.lookX += PAD.look[0] * Math.abs(PAD.look[0]) * k * 1.4; input.lookY += PAD.look[1] * Math.abs(PAD.look[1]) * k; }
  if (keys.KeyW) my = -1; if (keys.KeyS) my = 1; if (keys.KeyA) mx = -1; if (keys.KeyD) mx = 1;
  const kRun = keys.ShiftLeft || keys.ShiftRight, kFire = keys.KeyF;
  const sens = (inMode === 'touch' ? .0055 : .004) * PREFS.sens;
  lookIdle = input.lookX || input.lookY ? 0 : lookIdle + dt;
  yaw -= input.lookX * sens * (input.aim ? .55 : 1); pitch = clamp(pitch - input.lookY * sens * (input.aim ? .55 : 1), -1.0, .7); input.lookX = input.lookY = 0;
  const mag = Math.min(1, Math.hypot(mx, my));
  if (work && ((!work.eat && mag > .35) || input.fire || input.aim || (work.eat && (input.run || kRun) && mag > .2) || !alive)) { work = null; toast('Dejaste lo que estabas haciendo'); }
  const aiming = alive && !D.cur && (input.aim || fireHold > 0 || ((input.fire || kFire) && !WPN[player.weapon].melee));
  if ((input.run || kRun) && player.stance > 0 && mag > .2) setStance(0);
  player.running = alive && !D.cur && (input.run || kRun) && mag > .2 && player.energy > 1 && !aiming && player.stance === 0 && !T.inWater(player.pos.x, player.pos.z);
  if (player.energy <= 1 && (input.run || kRun) && mag > .2 && !player._tiredMsg) { toast('Estás agotado'); player._tiredMsg = true; }
  if (player.energy > 20) player._tiredMsg = false;

  // ---- movimiento
  const fwd = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw)), right = new THREE.Vector3(-Math.cos(yaw), 0, Math.sin(yaw));
  const wish = new THREE.Vector3().addScaledVector(fwd, -my).addScaledVector(right, mx);
  if (wish.lengthSq() > 1) wish.normalize();
  const wet = T.inWater(player.pos.x, player.pos.z); const stMul = [1, .55, .28][player.stance] * (wet ? .55 : 1) * (work && work.eat ? .5 : 1);
  const speed = !alive || D.cur ? 0 : (PJ && player.hp < 25 ? .86 : 1) * (player.running ? 5.4 : (aiming ? 2.0 : 2.6) * stMul * (mag > .1 ? .45 + .55 * mag : 0));
  const tv = wish.clone().multiplyScalar(speed * (mag > .1 ? 1 : 0));
  // en el aire casi no se puede cambiar de dirección: se conserva el impulso del salto (como una persona)
  const ctl = player.pos.y > player.ground + .05 && !D.cur ? 1.4 : 10;
  player.vel.x = damp(player.vel.x, tv.x, ctl, dt); player.vel.z = damp(player.vel.z, tv.z, ctl, dt);
  player.pos.x += player.vel.x * dt; player.pos.z += player.vel.z * dt;
  const stepH = player.vy === 0 && !D.cur ? .45 : .05; // escalones y banquetas se suben caminando
  collide(player.pos, .38, stepH);
  const WL = T.WORLD - 15; if (Math.abs(player.pos.x) > WL || Math.abs(player.pos.z) > WL) { player.pos.x = clamp(player.pos.x, -WL, WL); player.pos.z = clamp(player.pos.z, -WL, WL); if (!player._edgeMsg) { toast('No puedes ir más lejos: aquí termina el mapa', 2.5); player._edgeMsg = true; } } else player._edgeMsg = false;
  // impulso: tras agacharse un instante, despega
  if (jst.prep >= 0) { jst.prep += dt; if (!alive || D.cur || player.stance > 0) jst.prep = -1; else if (jst.prep >= .12) doJump(); }
  // salto y gravedad; terreno, puente y cosas bajas (bancas, cajas, barreras)
  player.ground = Math.max(groundAt(player.pos.x, player.pos.z, player.pos.y + stepH - .05), T.walkHeight(player.pos.x, player.pos.z), rampAt(player.pos.x, player.pos.z, player.pos.y));
  if (player.vy === 0 && player.pos.y > player.ground && player.pos.y - player.ground < .45) player.pos.y = player.ground; // bajando una pendiente
  // gravedad firme: sube rápido y cae más rápido (salto de la misma altura que antes, ~0.9 m, pero menos 'flotado')
  if (player.vy !== 0 || player.pos.y > player.ground) {
    if (fallTop === null || player.pos.y > fallTop) fallTop = player.pos.y;
    player.vy -= (player.vy > 0 ? 15 : 21) * dt; if (player.vy < -30) player.vy = -30; player.pos.y += player.vy * dt;
    if (player.pos.y <= player.ground) {
      // golpe al caer según la altura de la caída (mismas alturas que antes: duele desde ~5.5 m)
      const h = Math.max(0, fallTop - player.ground), vEq = Math.sqrt(24 * h);
      if (vEq > 3) A.step(true, !!indoorNow); if (vEq > 11.5) hitPlayer(Math.round((vEq - 10.5) * 7), 'fall');
      player.pos.y = player.ground; player.vy = 0; fallTop = null; coyote = .12;
      // aterrizaje: dobla las rodillas según la caída; si fue fuerte, también frena
      jst.air = false; jst.land = clamp((vEq - 2) / 7, .3, 1); jst.landT = 0;
      if (vEq > 9) { player.vel.x *= .35; player.vel.z *= .35; }
      if (jumpBuf > 0 && alive && !D.cur && player.stance === 0) doJump();
    }
  }
  else { player.pos.y = player.ground; fallTop = null; coyote = .12; }
  coyote = Math.max(0, coyote - dt); jumpBuf = Math.max(0, jumpBuf - dt);
  // manejando: el carro se mueve con el joystick y el jugador va sentado adentro
  if (D.cur) { D.drive(dt, alive ? -my : 0, alive ? mx : 0); D.seat(player.pos); player.vel.set(0, 0, 0); player.vy = 0; player.ground = player.pos.y; fallTop = null; }
  D.update(player.pos.x, player.pos.z);
  if ((vhudT -= dt) <= 0) { vhudT = .15; const v = D.cur, hud = $('hud'); if (!!v !== hud.classList.contains('driving')) { hud.classList.toggle('driving', !!v); const jb = document.querySelector('[data-b=jump]'); if (jb) { jb.lastChild.textContent = v ? 'CLAXON' : 'BRINCAR'; jb.querySelector('.ic').outerHTML = v ? IC.claxon : IC.jump; } }
    if (v) { $('vSpd').textContent = Math.round(Math.abs(v.speed) * 3.6); const f = $('vFuel'); f.querySelector('i').style.setProperty('--f', Math.round(v.fuel * 100) + '%'); f.classList.toggle('low', v.fuel < .15); const e = $('vEng'); e.textContent = v.hp <= 0 ? 'DESCOMPUESTO' : 'MOTOR ' + Math.round(v.hp) + '%'; e.classList.toggle('bad', v.hp < 35); } }
  const airborne = player.pos.y > player.ground + .05;
  const hs = Math.hypot(player.vel.x, player.vel.z);
  // orientación del personaje
  let targetH = player.heading;
  if (aiming) targetH = yaw; else if (hs > .3) targetH = Math.atan2(player.vel.x, player.vel.z);
  if (swingT >= 0 && swingT < .3) targetH = player.heading; // durante el golpe mantiene la dirección del machetazo
  if (work && work.x !== null) targetH = Math.atan2(work.x - player.pos.x, work.z - player.pos.z);
  let dh = ((targetH - player.heading + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
  if (alive) player.heading += dh * Math.min(1, dt * (aiming ? 18 : 10));
  pg.position.copy(player.pos); pg.rotation.y = player.heading;
  // los pies sobre el piso que se ve (losas, banquetas), no sobre la altura del terreno de abajo
  floorLift = D.cur ? 0 : damp(floorLift, floorOff(player.pos.x, player.pos.z, player.ground), 14, dt); pg.position.y += floorLift;

  // ---- animación del jugador
  const wRun = player.running ? clamp((hs - 2.6) / 2, 0, 1) : 0, wWalk = clamp(hs / 1.2, 0, 1) * (1 - wRun), wIdle = 1 - wWalk - wRun;
  if (alive) {
    const pk = player.stance === 2 ? 1 : 0; // acostado: sin caminata de fondo, el arrastre lo hacen los huesos
    PA.Idle?.setEffectiveWeight(pk ? 1 : wIdle); PA.Walk?.setEffectiveWeight(pk ? 0 : wWalk); PA.Run?.setEffectiveWeight(pk ? 0 : wRun);
    if (PA.Walk) PA.Walk.timeScale = Math.max(.6, hs / 1.45); if (PA.Run) PA.Run.timeScale = Math.max(.7, hs / 5.0);
    // retrocediendo mientras apunta: la caminata va en reversa
    if (aiming && PA.Walk) { const back = player.vel.x * fwd.x + player.vel.z * fwd.z < -.4; PA.Walk.timeScale *= back ? -1 : 1; }
    // salto: en el aire la caminata se apaga y su fase se congela (no da pasos en el aire); impulso y caída doblan las rodillas
    const inAir = airborne && !D.cur && !pk && (jst.air || player.vy < -2.5);
    if (inAir && !jst.air && jst.airW < .05) { jst.run = clamp((hs - 1.2) / 3.4, 0, 1); jst.side = leadSide(); } // caer de una orilla
    jst.airW = damp(jst.airW, inAir ? 1 : 0, inAir ? 22 : 30, dt);
    jst.landT += dt;
    const landW = jst.land * Math.max(0, 1 - jst.landT / (.16 + .22 * jst.land)), prepW = jst.prep >= 0 ? clamp(jst.prep / .09, 0, 1) : 0;
    pHuman.jp = { u: clamp(.5 - player.vy / 10.4, 0, 1), run: jst.run, side: jst.side };
    const ga = 1 - jst.airW, sq = pk ? 0 : Math.max(landW, prepW) * ga, gs = ga * (1 - .75 * sq);
    PA.Idle.w *= gs; PA.Walk.w *= gs; PA.Run.w *= gs;
    PA.Air.setEffectiveWeight(pk ? 0 : jst.airW); PA.Squat.setEffectiveWeight(sq);
    if (jst.airW > .3) { PA.Walk.timeScale = 0; PA.Run.timeScale = 0; }
    if (gaitHold) { PA.Idle.w = 0; PA.Walk.w = gaitHold[0]; PA.Run.w = gaitHold[1]; PA.Walk.timeScale = gaitHold[3] || 1; pmix.ph = gaitHold[2]; pmix.update(0); } else
    pmix.update(dt);
  }
  aimBlend = damp(aimBlend, aiming ? 1 : 0, 14, dt);
  // postura: agachado (piernas dobladas) o acostado (boca abajo)
  stanceK[1] = damp(stanceK[1], player.stance === 1 ? 1 : 0, 10, dt); stanceK[2] = damp(stanceK[2], player.stance === 2 ? 1 : 0, 8, dt);
  // acostado: el cuerpo sigue la inclinación del suelo
  let slope = 0; if (stanceK[2] > .01) { const fx = Math.sin(player.heading), fz = Math.cos(player.heading); slope = Math.atan2(T.walkHeight(player.pos.x + fx * .9, player.pos.z + fz * .9) - T.walkHeight(player.pos.x - fx * .9, player.pos.z - fz * .9), 1.8); }
  mateo.position.set(0, .12 * stanceK[2], -.95 * stanceK[2]); mateo.rotation.x = stanceK[2] * (Math.PI / 2 - slope);
  if (alive && stanceK[2] > .01) {
    // arrastre pecho a tierra: brazo y pierna contrarios avanzan juntos, la rodilla sube de lado
    mateo.updateMatrixWorld(true);
    const w = stanceK[2], f = new THREE.Vector3(Math.sin(player.heading), 0, Math.cos(player.heading)), L = cl0(), dn = new THREE.Vector3(0, -1, 0);
    const moving = hs > .12; if (moving) crawlPh += dt * (2.2 + hs * 3.2);
    const sn = Math.sin(crawlPh);
    // la animación base deja el cuerpo ladeado: se nivelan cadera y hombros (pecho y vientre al suelo)
    const level = (bone, a, b2) => { if (!bone || !a || !b2) return; const pa = wp(a), pb2 = wp(b2), d = pb2.clone().sub(pa); const ang = Math.atan2(d.y, Math.hypot(d.x, d.z)); rotWorld(bone, f, ang * w); };
    level(PB.hips, PB.lu, PB.ru); level(PB.sp, PB.la, PB.ra);
    for (const [up, lo, ft, side, ph] of [[PB.lu, PB.ll, PB.lft, 1, sn], [PB.ru, PB.rl, PB.rft, -1, -sn]]) {
      const k = moving ? Math.max(0, ph) : 0; // cuánto sube esta rodilla
      aimBone(up, lo, f.clone().multiplyScalar(-1 + k * 1.05).addScaledVector(L, side * (.16 + k * .8)).addScaledVector(dn, .04), w);
      aimBone(lo, ft, f.clone().multiplyScalar(-1).addScaledVector(L, side * (.08 - k * .25)).addScaledVector(dn, .02 + k * .06), w);
    }
    const aw = w * (1 - aimBlend);
    for (const [ua, fa, hd, side, ph] of [[PB.la, PB.lf, PB.lh, 1, -sn], [PB.ra, PB.rf, PB.rh, -1, sn]]) {
      const reach = moving ? ph * .5 + .5 : .55; // 1 = brazo estirado al frente
      aimBone(ua, fa, f.clone().multiplyScalar(.2 + reach * .8).addScaledVector(L, side * (.75 - reach * .45)).addScaledVector(dn, .45), aw);
      aimBone(fa, hd, f.clone().multiplyScalar(.6 + reach * .4).addScaledVector(L, side * -(.55 - reach * .35)).addScaledVector(dn, .04), aw);
    }
    if (PB.sp) { PB.sp.rotateZ(Math.sin(crawlPh) * .12 * w * (moving ? 1 : 0)); PB.sp.updateMatrixWorld(true); }
    if (PB.head) { PB.head.rotateX(-1.15 * w); PB.head.updateMatrixWorld(true); }
  }
  if (alive && stanceK[1] > .01) {
    // agachado como persona (cadera abajo y atrás, rodillas al frente, torso adelante, la cabeza mira al frente)
    const moving = hs > .2; if (moving) crawlPh += dt * (3.2 + hs * 2.2);
    AP.crouchPose(PB, player.heading, mateo, stanceK[1] * (1 - stanceK[2]), crawlPh, moving);
  }
  // trabajando: talar, levantar escombros, martillar, prender fuego
  if (alive && work) { mateo.updateMatrixWorld(true); mateo.position.y += C.applyPose(PB, work.kind, work.t, player.heading, mateo); mateo.updateMatrixWorld(true); }
  // machetazo: el brazo derecho sube y baja en diagonal
  bladeDir = null;
  if (alive && swingT >= 0 && !work) bladeDir = AP.meleePose(PB, swingT, player.heading, mateo, player.weapon !== 'machete' && player.weapon !== 'mano', stanceK[1] > .5);
  // brazos apuntando (sobre la animación)
  const aimDir = new THREE.Vector3(Math.sin(yaw) * Math.cos(pitch + .08), Math.sin(pitch + .08), Math.cos(yaw) * Math.cos(pitch + .08));
  const cl = new THREE.Vector3(Math.cos(player.heading), 0, -Math.sin(player.heading)); // izquierda del personaje
  if (alive) {
    mateo.updateMatrixWorld(true);
    if (PB.sp && aimBlend > .01 && player.stance !== 2) { PB.sp.rotateX(-pitch * .45 * aimBlend); PB.sp.updateMatrixWorld(true); }
    // agachado sin apuntar: rifle en las manos apuntando al frente y abajo (posición baja lista)
    const low = stanceK[1] * (1 - stanceK[2]) * (1 - aimBlend) * (work && work.eat ? 0 : 1), w = Math.min(1, aimBlend + low);
    if (low > .01) { const ld = new THREE.Vector3(Math.sin(player.heading) * .92, -.38, Math.cos(player.heading) * .92); aimDir.lerp(ld, low / Math.max(w, .001)).normalize(); }
    aimBone(PB.ra, PB.rf, aimDir.clone().multiplyScalar(.55).addScaledVector(cl, -.25).add(new THREE.Vector3(0, -.62, 0)), w);
    aimBone(PB.rf, PB.rh, aimDir.clone().multiplyScalar(.9).addScaledVector(cl, .5).add(new THREE.Vector3(0, .12, 0)), w);
    aimBone(PB.la, PB.lf, aimDir.clone().multiplyScalar(.85).addScaledVector(cl, -.5).add(new THREE.Vector3(0, -.35, 0)), w);
    aimBone(PB.lf, PB.lh, aimDir.clone().multiplyScalar(1).addScaledVector(cl, -.15).add(new THREE.Vector3(0, .05, 0)), w);
  }
  // comer, beber, curarse: la acción con las manos (y el objeto en la mano)
  eatProp(alive && work && work.eat ? AP.consumePose(PB, work.kind, work.t, work.dur, player.heading, mateo, stanceK[1] > .5) : null, work && work.kind);
  // acostado: que nada del cuerpo quede bajo el piso (tronco apoyado, brazos y piernas encima)
  if (alive && stanceK[2] > .01) {
    mateo.updateMatrixWorld(true);
    const gAt = p => Math.max(T.walkHeight(p.x, p.z), groundAt(p.x, p.z, player.pos.y + .3));
    let torso = -1e9, limbs = -1e9;
    for (const [b, r] of [[PB.hips, .15], [PB.sp, .16], [PB.sp2, .17]]) if (b) { const p = wp(b); torso = Math.max(torso, gAt(p) + r - p.y); }
    for (const [b, r] of [[PB.head, .13], [PB.lh, .03], [PB.rh, .03], [PB.lft, .07], [PB.rft, .07], [PB.ll, .08], [PB.rl, .08], [PB.lf, .05], [PB.rf, .05]]) if (b) { const p = wp(b); limbs = Math.max(limbs, gAt(p) + r - p.y); }
    mateo.position.y += Math.max(torso, limbs) * stanceK[2]; mateo.updateMatrixWorld(true);
  }
  // armas: la que está en la mano (al apuntar o agachado), las demás guardadas: largas a la espalda, pistola y machete a la cintura
  if (PB.rh && alive) {
    mateo.updateMatrixWorld(true);
    const hand = wp(PB.rh), fwd = new THREE.Vector3(Math.sin(player.heading), 0, Math.cos(player.heading)), dn = new THREE.Vector3(0, -1, 0);
    const ready = aimBlend + stanceK[1] * (1 - stanceK[2]) > .35;
    let backN = 0;
    for (const k of ORDER) {
      const g = gunMesh[k]; g.visible = !!player.owned[k]; if (!g.visible) continue;
      const inHand = k === player.weapon && (ready || WPN[k].melee) && !(work && work.eat);
      if (inHand) {
        g.position.copy(hand);
        if (WPN[k].melee) { const d = bladeDir || fwd.clone().multiplyScalar(.6).add(new THREE.Vector3(0, -.8, 0)); g.lookAt(tmpV.copy(hand).add(d)); }
        else { g.position.addScaledVector(aimDir, .04).add(new THREE.Vector3(0, .03, 0)); g.lookAt(tmpV.copy(g.position).add(aimDir)); }
      } else if (LONG.has(k)) {
        const n2 = backN++; const side = 1; const back = wp(PB.sp2).addScaledVector(fwd, -.2 - n2 * .07).addScaledVector(cl, n2 * .1);
        g.position.copy(back); const dir = new THREE.Vector3(0, 1, 0).addScaledVector(cl, .9 * side).normalize();
        g.lookAt(tmpV.copy(back).add(dir)); g.rotateZ(Math.PI / 2);
      } else {
        const hip = wp(PB.hips).addScaledVector(cl, k === 'pistol' ? -.19 : .19).addScaledVector(fwd, k === 'pistol' ? 0 : -.05);
        g.position.copy(hip); g.lookAt(tmpV.copy(hip).add(dn).addScaledVector(fwd, .15));
      }
    }
  } else if (!alive) for (const k of ORDER) gunMesh[k].visible = false;

  if (PJ && !D.cur) PJ.cuadro({ dt, hs, vivo: alive, aim: aiming ? 1 : 0, atras: aiming && player.vel.x * Math.sin(player.heading) + player.vel.z * Math.cos(player.heading) < -.4, pie: player.stance, pieK: stanceK[2], slope, corre: wRun, yaw: Math.atan2(Math.sin(yaw - player.heading), Math.cos(yaw - player.heading)), pitch: pitch + .035,
    aire: player.stance === 2 ? 0 : jst.airW, aireCorre: jst.run, cae: player.stance === 2 ? 0 : Math.max(jst.land * Math.max(0, 1 - jst.landT / (.16 + .22 * jst.land)), jst.prep >= 0 ? clamp(jst.prep / .09, 0, 1) : 0) * (1 - jst.airW), arma: player.weapon, tiene: player.owned, sw: work ? -1 : swingT, work: alive ? work : null, hp: player.hp, PB, EAT });
  // ---- cámara (sobre el hombro) con choque contra paredes
  indoorNow = null;
  for (const r of interiors) if (player.pos.x > r.x0 && player.pos.x < r.x1 && player.pos.z > r.z0 && player.pos.z < r.z1 && player.pos.y >= (r.y0 ?? -50) - .5 && player.pos.y < r.h) { indoorNow = r; break; }
  const tight = indoorNow && indoorNow.kind !== 'big';
  const wantDist = D.cur ? D.cur.L * .9 + 3.2 : tight ? (aimBlend > .5 ? 1.3 : 1.9) : (aimBlend > .5 ? 1.7 : 3.3);
  if (D.cur && lookIdle > 1.2) { // la cámara se acomoda sola detrás del carro
    const want = D.cur.ry + Math.PI / 2 + (D.cur.speed < -1 ? Math.PI : 0); const dy = ((want - yaw + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
    yaw += dy * Math.min(1, dt * 2.5); pitch = damp(pitch, -.22, 2, dt); }
  camDist = damp(camDist, wantDist, 6, dt);
  const shoulder = D.cur ? 0 : .45 + aimBlend * .15;
  const eye = D.cur ? D.cur.y + D.cur.H + .7 : player.pos.y + 1.62 - .55 * stanceK[1] - 1.1 * stanceK[2];
  const pivot = new THREE.Vector3(D.cur ? D.cur.x : player.pos.x, eye, D.cur ? D.cur.z : player.pos.z).addScaledVector(right, shoulder * Math.min(1, camDist / 1.6));
  const back = new THREE.Vector3(-Math.sin(yaw) * Math.cos(pitch), -Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch));
  let want = camDist + recoil * 2;
  const headPivot = D.cur ? pivot.clone() : new THREE.Vector3(player.pos.x, eye, player.pos.z);
  const toPivot = pivot.clone().sub(headPivot); const lp = toPivot.length();
  if (lp > .01) { const hitP = rayBoxes(headPivot, toPivot.clone().normalize(), lp + .2); if (hitP < lp + .2) pivot.copy(headPivot).addScaledVector(toPivot.normalize(), Math.max(0, hitP - .22)); }
  const hitD = rayBoxes(pivot, back, want + .3); if (hitD < want + .3) want = Math.max(.35, hitD - .3);
  camPos.copy(pivot).addScaledVector(back, want);
  if (indoorNow) camPos.y = clamp(camPos.y, (indoorNow.y0 || 0) + .35, indoorNow.h - .3);
  camPos.y = Math.max(camPos.y, .35, T.heightAt(camPos.x, camPos.z) + .45, T.WATER_Y + .3);
  camera.position.copy(camPos);
  camLook.copy(pivot).addScaledVector(back, -10); camera.lookAt(camLook);
  camera.rotateX(recoil * .6); recoil = damp(recoil, 0, 9, dt);
  const baseFov = camera.aspect < 1 ? 78 : 62; camera.fov = damp(camera.fov, aimBlend > .5 ? baseFov - (wstat(WPN[player.weapon]).scope ? 32 : 12) : baseFov, 10, dt); camera.updateProjectionMatrix();
  $('cross').classList.toggle('aim', aimBlend > .5);

  // ---- disparo
  fireCD -= dt; fireHold -= dt;
  if (alive && !D.cur && (input.fire || kFire) && fireCD <= 0 && (aimBlend > .55 || WPN[player.weapon].melee)) shoot();
  if (swingT >= 0 && !poseHold) { swingT += dt; if (!swingDone && swingT >= .17) swingHit(); if (swingT > AP.SWING_T) swingT = -1; }
  if (reloading > 0) { reloading -= dt; if (reloading <= 0) { const n = Math.min(WPN[player.weapon].mag - player.mag, player.reserve); player.mag += n; player.reserve -= n; updateHUD(); } }
  muzzleLight.intensity = damp(muzzleLight.intensity, 0, 40, dt); if (muzzleLight.intensity < 2) flashSpr.visible = false;
  for (let i = tracers.length - 1; i >= 0; i--) { const tr = tracers[i]; tr.t -= dt; tr.l.material.opacity = Math.max(0, tr.t / .06); if (tr.t <= 0) { scene.remove(tr.l); tr.l.geometry.dispose(); tr.l.material.dispose(); tracers.splice(i, 1); } }
  for (let i = puffs.length - 1; i >= 0; i--) { const p = puffs[i]; p.age += dt; p.v.y -= p.grav * dt; p.s.position.addScaledVector(p.v, dt); if (p.s.position.y < .05) { p.s.position.y = .05; p.v.set(0, 0, 0); } p.s.material.opacity = .9 * (1 - p.age / p.life); p.s.scale.setScalar(p.size * (1 + p.age)); if (p.age > p.life) { scene.remove(p.s); p.s.material.dispose(); puffs.splice(i, 1); } }
  if (hitmT > 0) { hitmT -= dt; if (hitmT <= 0) $('hitm').classList.remove('show'); }

  mateo.updateMatrixWorld(true); C.holdTool(pAxe, PB, alive && work?.kind === 'chop'); C.holdTool(pHammer, PB, alive && work?.kind === 'build');
  // ---- interiores: luz, puertas y sonido
  if (indoorNow !== prevIndoor) {
    if (indoorNow) { roomLight.position.set(indoorNow.cx, indoorNow.h - .5, indoorNow.cz); roomLight.distance = indoorNow.dist || (indoorNow.kind === 'shop' ? 22 : 15); if (prevIndoor === null) A.door(); }
    A.setIndoor(!!indoorNow); prevIndoor = indoorNow;
  }
  roomLight.intensity = damp(roomLight.intensity, indoorNow ? (indoorNow.light || (indoorNow.kind === 'shop' ? 20 : 12)) : 0, 5, dt);
  for (let i = dormant.length - 1; i >= 0; i--) { const d = dormant[i]; if (Math.hypot(d.x - player.pos.x, d.z - player.pos.z) < 105) { dormant.splice(i, 1); spawnZombie(d.x, d.z, d.mil ? 'soldier' : undefined, { mil: d.mil }); } }

  // ---- estadísticas
  const inPlaza = Math.abs(player.pos.x - SAFE.x) < SAFE.r && Math.abs(player.pos.z - SAFE.z) < SAFE.r, inSafe = inPlaza && SAFE.active;
  if (alive) {
    // hambre y sed van con el reloj del juego: la sed se vacía en ~1 día y el hambre en ~2
    player.food = Math.max(0, player.food - gm * 100 / 2880); player.water = Math.max(0, player.water - gm * 100 / 1600);
    const starving = player.food <= 0 || player.water <= 0;
    player.energy = clamp(player.energy + dt * (player.running ? -11 * SKL.fx.runDrain(lv('res')) : (hs > .5 ? 3 : 7) * SKL.fx.regen(lv('res'))), 0, 100);
    if (starving && player.energy > 40) player.energy = Math.max(40, player.energy - dt * 9); // sin fuerzas: no pasas del 40%
    // sin comida o sin agua no mueres de golpe: pierdes fuerzas y la vida baja despacio (~11 min)
    if (starving) { player.hp -= dt * .15; if (player.hp <= 0) die(player.water <= 0 ? 'Moriste de sed.' : 'Moriste de hambre.'); }
    needWarn('water', 'Tienes sed', 'Tienes mucha sed: bebe agua pronto', 'Estás deshidratado: pierdes fuerzas y salud');
    needWarn('food', 'Tienes hambre', 'Tienes mucha hambre: come algo pronto', 'Te estás muriendo de hambre: pierdes fuerzas y salud');
    weakK = damp(weakK, starving ? .75 : player.food < 15 || player.water < 15 ? .3 : 0, 1.5, dt); $('weak').style.opacity = weakK.toFixed(2);
    if (inSafe && !starving && player.food > 20 && player.water > 20) player.hp = Math.min(100, player.hp + dt * 1.2);
    // experiencia: correr y caminar (resistencia), moverse agachado cerca de zombies sin que te vean (sigilo)
    if (player.running) xp('res', dt); else if (hs > .8) xp('res', dt * .25);
    if (player.stance > 0 && hs > .3 && zombies.some(z => z.alive && z.state !== 'chase' && z.obj.position.distanceToSquared(player.pos) < 625)) xp('sig', dt * 1.2);
    player.seenMul = SKL.fx.seen(lv('sig'), player.stance > 0);
    if (player.hp < 30) A.heartbeat(t, player.hp < 15 ? .55 : .85);
  }
  $('zone').classList.toggle('show', inPlaza || !!(zoneNow && zoneNow !== 'Afueras')); $('zone').classList.toggle('region', !inSafe); { const zt = inSafe ? 'ZONA SEGURA' : inPlaza ? 'PLAZA ABANDONADA' : (zoneNow || '').toUpperCase(); if ($('zone').textContent !== zt) $('zone').textContent = zt; }
  dmgFlash = Math.max(0, dmgFlash - dt * 1.6);
  $('dmg').style.opacity = Math.max(dmgFlash, player.hp < 30 ? (30 - player.hp) / 45 : 0).toFixed(2);
  bloodOv = Math.max(player.hp < 25 ? .35 : 0, bloodOv - dt * .12); $('bloodov').style.opacity = bloodOv.toFixed(2);
  for (let i = growing.length - 1; i >= 0; i--) { const g = growing[i]; g.t += dt; const k = Math.min(1, g.t / 6); pools.scale(g.e, .15 + (g.max - .15) * (1 - (1 - k) * (1 - k))); if (k >= 1) growing.splice(i, 1); }
  // gritos lejanos y disparos a lo lejos (no muy seguido)
  screamT -= dt; if (screamT <= 0) { screamT = R(25, 60); const a = R(0, 6.28), d = R(30, 70); A.scream(new THREE.Vector3(player.pos.x + Math.sin(a) * d, 1.6, player.pos.z + Math.cos(a) * d)); }
  shotsT -= dt; if (shotsT <= 0) { shotsT = R(40, 90); const a = R(0, 6.28), d = R(120, 220); A.distantShots(new THREE.Vector3(player.pos.x + Math.sin(a) * d, 2, player.pos.z + Math.cos(a) * d)); }
  // cadáveres: siempre hay algunos cerca
  for (let i = corpses.length - 1; i >= 0; i--) if (!zombies.includes(corpses[i])) corpses.splice(i, 1);
  if (corpses.length < 6 && rnd2() < dt) placeCorpse();

  // ---- pasos
  if (alive && hs > .6) { stepT -= dt * hs / (player.running ? 2.6 : 1.5); if (stepT <= 0) { stepT = .5; A.step(player.running, !!indoorNow); } }

  // ---- zombies: aparecen alrededor conforme pasa el tiempo
  spawnT -= dt;
  const dz0 = T.dangerAt(player.pos.x, player.pos.z);
  const cap = Math.max(3, Math.round(Math.min(maxZ, 8 + Math.floor((gameMin - 480) / 60) * 2) * dz0.mult * (1 + .3 * ZMOD.agit)));
  if (spawnT <= 0 && zombies.filter(z => z.alive).length < cap) {
    spawnT = R(1.5, 3.5);
    for (let k = 0; k < 12; k++) {
      const a = R(0, Math.PI * 2), d = R(42, 78); const x = player.pos.x + Math.sin(a) * d, z = player.pos.z + Math.cos(a) * d;
      // preferir que no aparezcan justo frente a la cámara
      const dot = Math.sin(a) * Math.sin(yaw) + Math.cos(a) * Math.cos(yaw);
      if (dot > .7 && d < 60) continue;
      if (validSpawn(x, z)) { spawnZombie(x, z, dz0.kind && rnd2() < .8 ? dz0.kind : undefined, { mil: dz0.mil && rnd2() < .85 }); break; }
    }
  }
  updateZombies(dt, player, t, hitPlayer);
  DOG.update(dt);
  if (vgainT > 0 && (vgainT -= dt) <= 0) $('vgain').classList.remove('show');
  if (invulT > 0) invulT -= dt;
  { const r = atRefuge(); if (r !== enRef) { // al llegar al refugio los materiales se guardan solos; la comida, el agua y lo demás se quedan contigo
    if (r && enRef === false && alive) { let w = 0; concilia(); for (const k in player.pack) if (!PROVISION.has(k)) { w += (WGT[k] || 1) * player.pack[k]; delete player.pack[k]; } if (w > 0) { toast(`Guardaste los materiales que traías (${Math.max(1, Math.floor(w))}) en la bodega del refugio.`); updateHUD(); } }
    enRef = r; } }
  // cada día del juego, algunas cosas lejos de ti vuelven a aparecer (otros sobrevivientes dejan provisiones)
  { const day = Math.floor(gameMin / 1440); if (day > regenDay) { regenDay = day; regenWorld(); } }
  // sobrevivientes y misión de la zona segura
  RS.update(dt, { minutes: gameMin, player, noise, spawn: (x, z) => { const zz = spawnZombie(x, z); if (zz) { zz.state = 'chase'; zz.lastSeen = 0; } }, heliSound: (l, d) => A.heli(l, d) });
  MS.update(dt, msCtx());
  BS.update(dt, gm, { hour: (gameMin / 60) % 24, rain: W.rain, zombies, damage, guards: C.homeCount(), sound: (k, p) => A.npcShot(p) });
  CZ.updateCitizens(dt); SW.updateSewer(dt);
  C.updateColony(dt, { gm, player, minutes: gameMin, hour: (gameMin / 60) % 24, heading: player.heading, camDist: p => p.distanceTo(camera.position) });
  { const hr = (gameMin / 60) % 24; RA.updateRaiders(dt, { player, minutes: gameMin, night: hr < 6 || hr >= 20, rain: W.rain > .3, shotAt, hit: hitPlayer, camDist: p => p.distanceTo(camera.position) }); shotAt = null; }
  updateSafeZone(dt);

  // ---- usar
  nearest = alive && !work ? findUsable() : null;
  const pr = $('prompt');
  if (work) {
    if (!work.hold) work.t += dt; const k = Math.min(1, work.t / work.dur);
    if (work.sounds) for (const [at, s] of work.sounds) if (work.t - dt < at && work.t >= at) A[s]?.();
    // sonidos del trabajo
    if (work.kind === 'chop') { const ph = (work.t * .75) % 1, ph0 = ((work.t - dt) * .75) % 1; if (ph0 < .96 && ph >= .96) A.chop(); }
    if (work.kind === 'build' && Math.floor(work.t * 9 / Math.PI / 2 + .25) !== Math.floor((work.t - dt) * 9 / Math.PI / 2 + .25)) A.hammer();
    if ((work.kind === 'dig' || work.kind === 'tend' || work.kind === 'search') && Math.floor(work.t / 1.1) !== Math.floor((work.t - dt) / 1.1)) A.scrape();
    pr.textContent = work.label.replace(/ \(.*\)$/, '') + '…  ' + Math.round(k * 100) + '%'; pr.style.setProperty('--p', (k * 100).toFixed(1) + '%'); pr.classList.add('show', 'work');
    if (k >= 1) { const w = work; work = null; w.done(); if (w.kind === 'chop') { xp('fue', 12); MS.ev('chop'); } else if (w.kind === 'build' || w.kind === 'dig') xp('fue', 5); updateHUD(); }
  } else if (nearest) { pr.textContent = PROMPT_KEY[inMode] + nearest.label; pr.classList.add('show'); pr.classList.remove('work'); } else pr.classList.remove('show', 'work');
  document.querySelector('[data-b=use]').classList.toggle('on', !!nearest);

  // ---- día y noche
  const dayK = dayLight(dt, player.pos);
  // linterna de noche
  const night = dayK < .45 || (W.rain > .6 && dayK < .7);
  flash.intensity = damp(flash.intensity, night && alive ? (SHOP.has('lamp') ? 230 : 135) : 0, 4, dt); flash.distance = SHOP.has('lamp') ? 70 : 38;
  if (flash.intensity > .5) { flash.position.set(player.pos.x, player.pos.y + 1.55, player.pos.z).addScaledVector(right, .25); flash.target.position.copy(flash.position).add(aimDir); }

  // ---- audio y mundo
  camera.getWorldDirection(tmpV); A.setListener(camera.position, tmpV);
  const nearFire = updateWorld(t, player.pos);
  // mundo grande: cargar lo cercano, niebla según dónde estés, la ciudad solo cuando está cerca
  T.setPlayerStealth(player.stance > 0); T.updateTerrain(player.pos, dt, t); sky.position.copy(camera.position); SU.actualiza(player.pos);
  const outK = clamp((Math.max(Math.abs(player.pos.x), Math.abs(player.pos.z)) - 380) / 260, 0, 1);
  scene.fog.density = .0075 - .0042 * outK + .009 * W.rain; fitFar();
  updateRain(dt, camera.position, indoorNow);
  const showCity = !T.cityHidden(player.pos); if (showCity !== cityShown) { cityShown = showCity; for (const o of cityObjs) o.visible = showCity; cullItems(); }
  const zn = T.zoneName(player.pos.x, player.pos.z); if (zn !== zoneNow) zoneNow = zn;
  // ---- sonido ambiente: pájaros de día, grillos y búhos de noche, ciudad muerta, ranas cerca del agua
  if ((ambT -= dt) <= 0) {
    ambT = 1.5; const hr = (gameMin / 60) % 24, px = player.pos.x, pz = player.pos.z;
    const day = clamp(Math.min(hr - 5.5, 19.5 - hr) / 1.2, 0, 1), cheb = Math.max(Math.abs(px), Math.abs(pz));
    let water = 0; for (const [dx, dz] of [[0, 0], [25, 0], [-25, 0], [0, 25], [0, -25]]) if (T.inWater(px + dx, pz + dz)) water += .2;
    A.setAmbience({ day, night: 1 - day, rain: W.rain, indoor: !!indoorNow, rural: clamp((cheb - 380) / 250, 0, 1), forest: 0, water });
  }
  A.setFire(Math.max(C.state.fire ? clamp(1 - Math.hypot(player.pos.x - SAFE.x, player.pos.z - SAFE.z) / 18, 0, 1) : 0, clamp(1 - nearFire / 16, 0, 1)));

  // ---- HUD
  toastT -= dt; if (toastT <= 0) $('toast').classList.remove('show');
  hudT -= dt; if (hudT <= 0) { hudT = .5; setWorldAge(devAge ?? gameMin / 1440); updateHUD(); drawObjective(); saveT -= .5; if (saveT <= 0 && alive && !zombies.some(z => z.alive && z.state === 'chase' && z.obj.position.distanceTo(player.pos) < 20)) { saveT = 45; writeSave(); } const day = Math.floor(gameMin / 1440) + 1; const hh = Math.floor((gameMin / 60) % 24), mi = Math.floor(gameMin % 60); $('clock').innerHTML = `<b>DÍA ${day}</b>${String(hh).padStart(2, '0')}:${String(mi).padStart(2, '0')}${$('clock').dataset.w ? `<span class="weather">${$('clock').dataset.w}</span>` : ''}`; }
  mmT -= dt; if (mmT <= 0) { mmT = .1; drawMinimap(); }
  bldT -= dt; if (bldT <= 0) { bldT = .3; updateBuildings(player.pos); cullItems();
    for (const z of zombies) { const far = z.obj.position.distanceToSquared(player.pos) > 1100; if (z._shFar !== far) { z._shFar = far; z.obj.traverse(o => { if (o.isMesh) o.castShadow = !far; }); } } } // solo los cercanos hacen sombra

  if (window.__cam) { camera.position.copy(window.__cam.p); camera.lookAt(window.__cam.l); sky.position.copy(camera.position); } // cámara libre (solo pruebas y fotos)
  { camera.updateMatrixWorld(); _pv.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); _fr.setFromProjectionMatrix(_pv); // los zombies fuera de cuadro no se dibujan (sus mallas no se recortan solas)
    for (const z of zombies) { _sph.center.set(z.obj.position.x, z.obj.position.y + .9, z.obj.position.z); _sph.radius = z._shFar ? 1.6 : 4; z.obj.visible = _fr.intersectsSphere(_sph); } }
  drsTick(dt); RE.cuadro(camera, dt); renderer.render(scene, camera);
  window.STATS = { calls: renderer.info.render.calls, tris: renderer.info.render.triangles, z: zombies.length };
}
resize();
// ---------------------------------------------------------------- menú de pruebas (Ajustes: tocar 5 veces la versión)
function devGo(x, z, tx, tz, msg) {
  if (!started || !player.alive) { toast('Primero entra a tu partida y luego abre el menú de pruebas.', 3); return; }
  paused && setPause(false); if (D.cur) { D.forceExit(); pg.visible = true; A.engine(-1); }
  player.pos.set(x, T.walkHeight(x, z), z); player.vy = 0; fallTop = null; T.updateTerrain(player.pos, 0, 0, true); updateBuildings(player.pos);
  if (tx !== undefined) yaw = Math.atan2(tx - x, tz - z); pitch = -.08; if (msg) toast(msg, 4);
}
function devNear(c, d = 9, msg) { // aparece a unos metros de un carro, mirándolo
  if (!c) { toast('No encontré ese lugar en este mapa.', 3); return; } const a = Math.random() * 6.28; devGo(c.x + Math.cos(a) * d, c.z + Math.sin(a) * d, c.x, c.z, msg);
}
function devSpot(kinds, msg) { // te lleva al lugar más cercano que se puede revisar (de esos tipos)
  const l = SR.allSpots().filter(s => kinds.includes(s.kind) && !SR.searched.has(s.key) && Math.hypot(s.x - SAFE.x, s.z - SAFE.z) > 40).sort((a, b) => Math.hypot(a.x - player.pos.x, a.z - player.pos.z) - Math.hypot(b.x - player.pos.x, b.z - player.pos.z));
  if (!l.length) { toast('No encontré ese lugar cerca.', 3); return; } const s = l[0]; devGo(s.x, s.z, s.x + .01, s.z + 1, msg);
  if (s.y > 1) { player.pos.y = s.y + .05; player.vy = 0; }
}
function devAnimal(kind, msg) { // busca ese animal en el campo cargado, o te lleva a donde suele haber
  const near = () => T.animals.filter(a => a.proc && a.kind === kind && a.alive).sort((a, b) => a.obj.position.distanceTo(player.pos) - b.obj.position.distanceTo(player.pos))[0];
  let a = near(); if (!a || a.obj.position.distanceTo(player.pos) > 300) { const spots = { deer: [-1900, -600], dog: [900, 600], rabbit: [-700, 600], crow: [300, 1300] }; const [x, z] = spots[kind]; devGo(x, z, x + 10, z, ''); a = near(); if (!a || a.obj.position.distanceTo(player.pos) > 150) { T.devHerd(kind, x + 25, z); a = near(); } }
  if (!a) { toast('No encontré ese animal cerca: camina un poco por el campo.', 3); return; }
  const p = a.obj.position, ang = Math.random() * 6.28, d = kind === 'deer' ? 30 : kind === 'dog' ? 26 : 12; devGo(p.x + Math.cos(ang) * d, p.z + Math.sin(ang) * d, p.x, p.z, msg);
}
function devActions() {
  const far = c => Math.hypot(c.x - SAFE.x, c.z - SAFE.z) > 90, day = () => Math.floor(gameMin / 1440) * 1440;
  const crash = cars.find(c => c.flip && far(c)), pole = cars.find(c => c.pitch > 0 && far(c)), bar = cars.find(c => (c.t === 'bus' || c.t === 'army') && far(c) && !cars.some(o => o.t === 'police' && Math.hypot(o.x - c.x, o.z - c.z) < 12));
  const burnt = cars.find(c => c.burnt && far(c)), side = cars.find(c => c.y > .05 && !c.pitch && far(c)), cp = checkpoints[1] || checkpoints[0];
  const unpause = f => () => { if (started && player.alive && paused) setPause(false); f(); };
  return [
    ['TIENDA (VERSIÓN 2.5)', [
      ['Morir aquí (probar la mochila)', () => { if (started && player.alive) die('Prueba del menú.'); }],
      ['Darme 2 kits de reparación', () => { player.inv.kit += 2; updateHUD(); toast('+2 kits'); }],
      ['Gastar mi arma al 15%', () => { if (player.weapon === 'mano') return; player.dur[player.weapon] = 15; toast(`${WPN[player.weapon].name} al 15%`); }],
      ['Llenar la mochila de chatarra', () => { const n = take('metal', 99); updateHUD(); toast(`Te cupieron ${n} de chatarra`); }],
      ['Darme 3000 Viales', () => { SHOP.SHOP.v += 3000; toast('+3000 Viales para probar la tienda'); }],
      ['Abrir la tienda', () => { if (started && player.alive) { if (!paused) setPause(true); SHOP.openShop(); } else toast('Entra a tu partida primero'); }],
      ['Pasar un día (recursos que vuelven)', () => { gameMin += 1440; const n = regenWorld(); regenDay = Math.floor(gameMin / 1440); toast(`Pasó un día. Volvieron ${n} cosas lejos de ti.`, 4); }],
    ]],
    ['LUGARES NUEVOS (VERSIÓN 1.4)', [
      ['Embotellamiento en la salida', () => devGo(190, -12, 260, 0, 'La salida este: carros chuecos, atravesados, con puertas abiertas.')],
      ['Choque con carro volteado', () => devNear(crash, 9, 'Choque: vidrios en el piso y un carro volteado.')],
      ['Carro contra un poste', () => devNear(pole, 8, 'El poste quedó chueco y los cables cuelgan.')],
      ['Barricada (autobús o camión)', () => devNear(bar, 12, 'Barricada atravesada en la calle.')],
      ['Carro quemado', () => devNear(burnt, 8)],
      ['Carro subido a la banqueta', () => devNear(side, 8)],
      ['Retén con camión militar', () => cp ? devGo(cp.x + 12, cp.z + 12, cp.x, cp.z, 'Retén abandonado.') : toast('Sin retén', 2)],
      ['Carretera del campo', () => devGo(520, 9, 640, 0, 'Carretera al este: carros abandonados y choques en las orillas.')],
      ['Orilla de la ciudad (lomas y pasto)', () => devGo(430, 150, 560, 240, 'Saliendo de la ciudad: lomas, árboles sueltos y pasto alto.')],
      ['Camión de la zona segura', () => devGo(SAFE.x - 24, SAFE.z + 2, SAFE.x - 34, SAFE.z + 8, 'El camión militar con el modelo nuevo.')],
    ]],
    ['REVISAR COSAS (VERSIÓN 1.5)', [
      ['Casa: refri, cajones, buró, ropero, tele', () => devSpot(['fridge'], 'Estás junto al refri. Mantén USAR para revisar; prueba también cajones, buró, ropero, tele y botiquín.')],
      ['Ferretería (cobre, alambre, tornillos)', () => devSpot(['hardware'], 'Ferretería: revisa los estantes.')],
      ['Farmacia', () => devSpot(['pharmacy'], 'Farmacia: revisa los estantes.')],
      ['Oficina: escritorios y computadoras', () => devSpot(['computer'], 'Oficina: desarma computadoras (cobre y piezas electrónicas).')],
      ['Contenedor de basura', () => devSpot(['dumpster'], 'Contenedor de basura en un callejón.')],
      ['Cajuela de un carro', () => devSpot(['trunk'], 'Párate atrás del carro y mantén USAR.')],
      ['Patrulla', () => devSpot(['police'], 'Patrulla: suele traer munición.')],
      ['Cuerpo para revisar', () => { const a = yaw; const x = player.pos.x + Math.sin(a) * 1.4, z = player.pos.z + Math.cos(a) * 1.4; const c = spawnCorpse(x, z); if (c) corpses.push(c); toast('Un cuerpo enfrente: mantén USAR para revisarlo.', 3); }],
      ['Base militar: radios del puesto de mando', () => devGo(T.BASE.x + 32, T.BASE.z + 76, T.BASE.x + 45, T.BASE.z + 76, 'Entra por la puerta y desarma los radios (mucho cobre).')],
      ['Ver mi mochila', () => setTimeout(() => setInv(true), 50)],
    ]],
    ['FINAL (VERSIÓN 2.0)', [
      ['Armar la radio y hacer la cita (en 30 minutos del juego)', () => { BS.state.radio = Math.max(1, BS.state.radio); RS.state.phase = 'wait'; RS.state.at = Math.round(gameMin + 30); BS.load(BS.serialize()); toast('Cita en la pista del aeropuerto en 30 minutos del juego.'); }],
      ['Ir a la pista del aeropuerto', () => devGo(RS.LZ.x + 12, RS.LZ.z + 4, RS.LZ.x, RS.LZ.z, 'Aquí es la cita. Espera cerca de este punto.')],
      ['Que llegue ya el helicóptero (10 s)', () => { if (RS.state.phase !== 'hold') devGo(RS.LZ.x + 4, RS.LZ.z + 30, RS.LZ.x, RS.LZ.z, 'El helicóptero aterriza en 10 segundos junto a la bengala.'); else setPause(false); RS.devArrive(11); }],
    ]],
    ['CONSTRUIR (VERSIÓN 1.9)', [
      ['Ir a la mesa de trabajo', () => devGo(BS.BENCH.x + .4, BS.BENCH.z + 1.6, BS.BENCH.x, BS.BENCH.z, 'Presiona USAR junto a la mesa para construir y fabricar.')],
      ['Darme materiales de sobra', () => { for (const k of Object.keys(SR.MAT)) player.mat[k] += 12; toast('Te di 12 de cada material.'); }],
      ['Hacer de noche (para probar luces y catres)', () => { gameMin = day() + 22 * 60; }],
    ]],
    ['MANEJAR (VERSIÓN 1.8)', [
      ['Camioneta de la zona segura', () => { const v = D.list.find(v => v.key === 'safe'); if (!v) return toast('No está la camioneta'); const [x, z] = [v.x - Math.sin(v.ry) * (v.W / 2 + .9), v.z - Math.cos(v.ry) * (v.W / 2 + .9)]; devGo(x, z, v.x, v.z, 'Párate junto a la camioneta y presiona USAR para manejarla.'); }],
      ['Carro con gasolina en la ciudad', () => { const v = D.list.filter(v => v.key.startsWith('city') && v.fuel > 0).sort((a, b) => Math.hypot(a.x - player.pos.x, a.z - player.pos.z) - Math.hypot(b.x - player.pos.x, b.z - player.pos.z))[0]; if (!v) return toast('No hay'); devGo(v.x - Math.sin(v.ry) * (v.W / 2 + .9), v.z - Math.cos(v.ry) * (v.W / 2 + .9), v.x, v.z, `${D.NAME[v.t]} con ${Math.round(v.fuel * 100)}% de gasolina.`); }],
      ['Darme 4 gasolinas, 2 herramientas y 4 chatarras', () => { player.mat.gasolina += 4; player.mat.herram += 2; player.mat.metal += 4; toast('Listo: ahora puedes echar gasolina y reparar motores.'); }],
    ]],
    ['CAMPO Y ANIMALES (VERSIÓN 1.6)', [
      ['Rancho (vacas, gallinas, cerdos, casa)', () => { const q = T.RANCHES[0]; if (!q) return toast('Sin ranchos', 2); devGo(q.x + Math.sin(q.ry) * 45, q.z + Math.cos(q.ry) * 45, q.x, q.z, 'Rancho: entra a la casa, revisa todo, visita el corral y el gallinero. Llegaste por el camino de terracería.'); }],
      ['Venados en el bosque', () => devAnimal('deer', 'Venados: agáchate y acércate despacio. Si los asustas, huyen.')],
      ['Jauría de perros', () => devAnimal('dog', 'Jauría: algunas te atacan. Dispárales o aléjate.')],
      ['Conejos', () => devAnimal('rabbit', 'Conejos en el pastizal.')],
      ['Cuervos en un sembradío', () => devAnimal('crow', 'Cuervos: si te acercas, salen volando.')],
      ['Gasolinera en la carretera', () => { const GG = T.GAS.filter(q => q.type === 'gas'), g = GG[2] || GG[0]; const fx = Math.sin(g.ry), fz = Math.cos(g.ry); devGo(g.x + fx * 24, g.z + fz * 24, g.x, g.z, 'Gasolinera: bombas (gasolina), tienda para entrar a revisar y contenedor.'); }],
      ['Darme carne cruda y una fogata', () => { player.inv.meat += 3; const x = player.pos.x + Math.sin(yaw) * 2.2, z = player.pos.z + Math.cos(yaw) * 2.2; addFire(x, z, T.walkHeight(x, z), .7); toast('+3 carnes crudas y una fogata enfrente: acércate y usa "Asar carne".', 4); }],
    ]],
    ['CASAS DEL CAMPO (VERSIÓN 2.2)', [
      ['Cabaña (se puede entrar)', () => { const q = T.POIS.find(p => p.type === 'cabin'); const r = Math.round(q.ry / (Math.PI / 2)) * Math.PI / 2; devGo(q.x + Math.sin(r) * 13, q.z + Math.cos(r) * 13, q.x, q.z, 'Cabaña: sube los escalones del porche y entra. Revisa la cama, el ropero, la cocina y el estante.'); }],
      ['Granja (casa y granero)', () => { const q = T.POIS.find(p => p.type === 'farm'); const [x, z] = [q.x + Math.sin(q.ry) * 30 + Math.cos(q.ry) * 2, q.z + Math.cos(q.ry) * 30 - Math.sin(q.ry) * 2]; devGo(x, z, q.x, q.z, 'Granja: entra a la casa (porche) y al granero por el portón.'); }],
      ['Misión: saltar la actual', () => { MS.devSkip(); toast('Misión saltada'); }],
      ['Misión: pasar al siguiente paso', () => { MS.devStep(); toast('Siguiente paso'); }],
      ['Final: esperar el helicóptero', () => { devGo(RS.LZ.x + 4, RS.LZ.z + 30, RS.LZ.x, RS.LZ.z, 'Quédate junto a la marca: en unos segundos se prende la bengala, empieza la música y llega la horda.'); RS.devHold(); }],
      ['Final: escena del helicóptero', () => { devGo(RS.LZ.x + 4, RS.LZ.z + 12, RS.LZ.x + 8, RS.LZ.z + 6, 'Escena final'); RS.devLanded(); A.loadMusic('final').then(() => startEnding()); }],
      ['Campamento', () => { const q = T.POIS.find(p => p.type === 'camp'); devGo(q.x + 14, q.z + 4, q.x, q.z, 'Campamento: revisa las mochilas junto a las casas de campaña, la hielera y la mesa.'); }],
      ['Torre de vigilancia', () => { const t = T.TOWERS[0] || T.POIS.find(p => p.type === 'tower'); devGo(t.x, t.z + 6, t.x, t.z, 'Torre: párate al pie de la escalera y presiona USAR para subir.'); }],
    ]],
    ['OTROS LUGARES', [
      ['Zona segura', () => devGo(SAFE.x, SAFE.z + 30, SAFE.x, SAFE.z)],
      ['Edificio con escalera', () => { const B = BLD.slice().sort((a, b) => Math.hypot(a.x - player.pos.x, a.z - player.pos.z) - Math.hypot(b.x - player.pos.x, b.z - player.pos.z))[0]; const r = interiors.find(i => i.kind === 'bld' && i.bld === B && !i.below); r ? devGo(r.door.out.x, r.door.out.z, r.door.in.x, r.door.in.z, 'Entra por la puerta: escalera al primer piso y escotilla a la azotea.') : toast('Sin edificio', 2); }],
      ['Aeropuerto', () => devGo(T.AIR.x, T.AIR.z + 80, T.AIR.x, T.AIR.z)],
      ['Base militar', () => devGo(T.BASE.x - T.BASE.w / 2 - 20, T.BASE.z, T.BASE.x, T.BASE.z)],
    ]],
    ['PAQUETE 3 (VERSIÓN 2.9)', [
      ['Nueva Aurora (centro)', () => devGo(-2070, 2050, -2070, 2400, 'Avenida 6 rumbo al distrito financiero.')],
      ['Torre Aurora', () => devGo(-2131, 2074, -2131, 2041, 'La más alta de la ciudad.')],
      ['Parque Central', () => devGo(-2131, 1500, -2131, 1600, 'La Fuente de los Tres Ríos, El Jinete y el estanque.')],
      ['El Bastión (sobrevivientes)', () => devGo(-2375, 1360, -2375, 1394, 'Habla con Don Aurelio, la Dra. Inés, Bruno, Chava, la Abuela Carmen, Nico, Valeria y El Profe.')],
      ['Catedral', () => devGo(-2440, 1588, -2400, 1588, 'Entra por la puerta grande. Adentro los zombies no te siguen.')],
      ['Estación Central', () => devGo(-1903, 2140, -1903, 2170, 'El gran vestíbulo.')],
      ['Plaza Luminosa', () => devGo(-1790, 2420, -1826, 2380, 'Los anuncios gigantes de la Gran Vía.')],
      ['Plaza de la Aurora', () => devGo(-2131, 2780, -2131, 2835, 'La Dama de la Aurora.')],
      ['Coladera (alcantarilla)', () => { const l = SW._debug().LAD[0]; devGo(l.mx - 3, l.mz, l.mx, l.mz, 'Párate en la coladera y baja.'); }],
      ['Colonia Los Álamos', () => devGo(-2765, 1300, -2765, 1400, 'Casas alrededor de la ciudad.')],
      ['Motel El Descanso', () => devGo(1640, 2948, 1620, 2897, 'En el Periférico.')],
      ['Periférico (puente norte)', () => devGo(1060, -1084, 1133, -1080, 'La carretera que rodea todo el valle.')],
    ]],
    ['PAQUETE 2 (VERSIÓN 2.8)', [
      ['Plaza Las Fuentes', () => devGo(-40, 690, -87, 690, 'Súper, ropa, electrónica, farmacia y la fuente. El cine está al lado.')],
      ['Cine', () => devGo(-85, 616, -112, 622, 'Entra por la puerta: pantalla, butacas y dulcería.')],
      ['Bahía Serena (muelle)', () => devGo(T.coastX(1945) - 30, 1952, T.coastX(1945) + 20, 1945, 'El pueblo pesquero: muelle, lanchas y la palapa.')],
      ['Faro', () => devGo(T.coastX(1790) - 40, 1800, T.coastX(1790) - 14, 1790, 'El faro y la casa del farero.')],
      ['Tren detenido', () => devGo(2588, 545, 2600, 600, 'Locomotora y vagones. El de tanque trae gasolina.')],
      ['Estación del tren', () => devGo(2590, 1915, 2618, 1940, 'La estación de San Isidro con su andén.')],
      ['Retén militar', () => devGo(1716, -10, 1731, 40, 'Cuidado: soldados infectados.')],
      ['Helicóptero caído', () => devGo(1680, 1530, 1700, 1550, 'Cajas militares regadas en el desierto.')],
    ]],
    ['PAQUETE 1 (VERSIÓN 2.7)', [
      ['Pueblo San Isidro (plaza)', () => devGo(2302, 1835, 2340, 1865, 'La plaza con el kiosco, la iglesia al fondo y el tianguis.')],
      ['Iglesia', () => devGo(2362, 1865, 2388, 1865, 'Entra por la puerta grande: bancas, altar y campanarios.')],
      ['Farmacia y abarrotes', () => devGo(2300, 1850, 2283, 1840, 'Farmacia a la izquierda y la tienda de abarrotes a la derecha.')],
      ['Hospital General', () => devGo(2160, 1395, 2105, 1395, 'Ambulancias, carpas de triage y urgencias. Adentro hay muchos infectados.')],
      ['Caseta de cobro', () => devGo(1866, 448, 1879, 487, 'La caseta en la carretera del sureste.')],
      ['Tráiler volcado', () => devGo(1990, 850, 2000, 883, 'La caja quedó atravesada y la carga regada.')],
      ['Desierto', () => devGo(2500, 1300, 2560, 1350, 'Arena, sahuaros, nopales y magueyes.')],
    ]],
    ['RENDIMIENTO', [
      ['Mostrar / ocultar el medidor', () => { perfShow(!PERF.on); toast(PERF.on ? 'Medidor activado: arriba a la izquierda. Verde = fluido, amarillo = aceptable, rojo = trabado.' : 'Medidor oculto', 4); }],
    ]],
    ['HORA Y CLIMA', [
      ['Mañana (7:00)', () => { gameMin = day() + 7 * 60; }], ['Mediodía (12:00)', () => { gameMin = day() + 12 * 60; }],
      ['Atardecer (19:00)', () => { gameMin = day() + 19 * 60; }], ['Noche (23:30)', () => { gameMin = day() + 23.5 * 60; }],
      ['Que llueva', () => { setRain(true); W.rain = W.target; }], ['Quitar la lluvia', () => { setRain(false); W.rain = 0; }],
    ]],
    ['MUNDO Y RECURSOS', [
      ['Ver el mundo en el día 200', () => { devAge = 200; setWorldAge(200); toast('Así se verá en el día 200 (solo para ver: tu partida no cambia).', 4); }],
      ['Volver al día de mi partida', () => { devAge = null; setWorldAge(gameMin / 1440); }],
      ['Darme comida, agua y botiquines', () => { player.inv.can += 5; player.inv.water += 5; player.inv.med += 3; Object.assign(player, { hp: 100, food: 100, water: 100, energy: 100 }); toast('+5 latas, +5 aguas, +3 botiquines. Salud y energía al máximo.', 3); }],
      ['Darme balas', () => { for (const k in player.ammo) player.ammo[k] += 60; toast('+60 balas de cada arma', 2.5); }],
    ]],
  ].map(([t, l]) => [t, l.map(([n, f]) => [n, unpause(f)])]);
}
window.GAME = { inv, setInv, setPause, continueGame, tira, get suelo() { return suelo; }, conmigo, sueltaArma, tomaArma, deja, take, gasta, tengo, concilia, packW, saveBody, cargaBasico, PJ, GE, CZ, RE, MU, AN, CI, PI, gait: g => { gaitHold = g; }, clearWork: () => { work = null; }, consume: (k, tt) => { player.food = player.water = 50; player.hp = 50; player.inv[k] = Math.max(1, player.inv[k] | 0); work = null; useItem(k); if (work && tt != null) { work.t = tt; work.hold = true; } }, poseAt: (t) => { if (t == null) { poseHold = false; swingT = -1; } else { poseHold = true; swingT = t; swingDone = true; } }, setHeading: h => player.heading = h, MS, msCtx: () => msCtx(), cine: () => { RS.devLanded(); startEnding(); }, CN, zsim: (n, dt = .05) => { for (let i = 0; i < n; i++) updateZombies(dt, player, 0, () => { }); }, THREE, scene, renderer, D, RS, BS, SHOP, DOG, setOutfit, regenWorld, devActions, setAge: d => { devAge = d; setWorldAge(d); }, W, setRain, ZMOD, T, RA, WPN, switchWeapon, giveWeapon, swing, setPos: (x, z) => { player.pos.set(x, T.walkHeight(x, z), z); player.vy = 0; fallTop = null; T.updateTerrain(player.pos, 0, 0, true); }, dec: { holes, wallBlood, pools, groundSplat }, setStance, jump, setMap, fires, blocks, setTime: m => gameMin = m, spawnZombie, interiors, items, player, zombies, input, camera, setYaw: v => yaw = v, setPitch: v => pitch = v, start: () => $('bPlay').click(), keys, PB, C, SZ, setGameMin: m => gameMin = m, getWork: () => work, use, nearest: () => nearest, SR, writeSave, ACCT, UIX, saveBody, loaded: () => loaded, prefs: () => PREFS, v25: { die, take, packW, packCap, atRefuge, drop: () => drop, setDrop, placeCache, cache: () => cacheMesh, shopMarks, lastCar: c => lastCar = c, flash } };
window.READY = true;
frame();
