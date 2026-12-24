// La alcantarilla de Nueva Aurora: colectores que corren bajo las avenidas 2, 5 y 8 y las calles 5, 15 y 25.
// Se baja por las coladeras de esas esquinas. (Los túneles están fuera de la vista; dentro todo es oscuro y estrecho.)
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import * as MT from './metro.js';
import * as T from './terrain.js';
import * as TX from './tex.js';
import * as SR from './search.js';
import { addBoxDyn, canvasTex } from './util.js';
import { spawnZombie } from './zombies.js';

export const SY = 520; // piso de los túneles
const W = 4.4, H = 3.6, TH = .4;
const VR = [1, 4, 7].map(i => ({ v: true, c: MT.AVE[i], a: MT.STR[2], b: MT.STR[28] }));
const HR = [5, 15, 25].map(j => ({ v: false, c: MT.STR[j], a: MT.AVE[1], b: MT.AVE[7] }));
const RUNS = [...VR, ...HR];
let api = null, grp = null, built = false, below = false, spawned = 0;
const LAD = []; // escaleras: { mx, mz (coladera), x, z (abajo) }
for (const [i, j] of (() => { const o = []; for (const i of [1, 4, 7]) for (let j = 2; j <= 28; j++) o.push([i, j]); for (const j of [5, 15, 25]) for (let i = 1; i <= 7; i++) if (![1, 4, 7].includes(i)) o.push([i, j]); return o; })()) {
  const x = MT.AVE[i], z = MT.STR[j]; if (MT.inPark(x, z, -2)) continue; if (j % 3 && ![5, 15, 25].includes(j)) continue; // no todas: una de cada tres esquinas
  const mx = x + 4.5, mz = z + (hashF(x, z) < .5 ? -2.5 : 2.5), onV = [1, 4, 7].includes(i);
  LAD.push({ mx, mz, x: onV ? x + 1.4 : mx, z: onV ? mz : z + 1.4 });
}
function hashF(x, z) { const s = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453; return s - Math.floor(s); }
export function initSewer(a) { api = a; }
function build() {
  built = true; grp = new THREE.Group(); api.scene.add(grp);
  const wall = new THREE.MeshLambertMaterial({ map: TX.wallTex().map, color: 0x8a9086, emissive: 0x1a1e18 }), floor = new THREE.MeshLambertMaterial({ map: TX.sidewalkTex().map, color: 0x8a8a80, emissive: 0x141410 });
  const water = new THREE.MeshLambertMaterial({ color: 0x2a3a2a, emissive: 0x0a140a, transparent: true, opacity: .85 }), lampM = new THREE.MeshLambertMaterial({ color: 0xffe8b0, emissive: 0xffd890 }), pipe = new THREE.MeshLambertMaterial({ color: 0x4a3a2e });
  const shaft = new THREE.MeshBasicMaterial({ color: 0xd8e0e8 }), rung = new THREE.MeshLambertMaterial({ color: 0x3a3a3a });
  for (const m of [wall.map, floor.map]) { m.wrapS = m.wrapT = THREE.RepeatWrapping; }
  const box = (w, h, d, mat, x, y, z, col = true) => { const g = new THREE.BoxGeometry(w, h, d); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * Math.max(w, d) / 3, uv.getY(i) * h / 3); const m = new THREE.Mesh(g, mat); m.position.set(x, y, z); grp.add(m); if (col) addBoxDyn(x - w / 2, x + w / 2, z - d / 2, z + d / 2, y + h / 2, y - h / 2); return m; };
  const cross = r => RUNS.filter(o => o.v !== r.v && o.c >= r.a - 1 && o.c <= r.b + 1 && r.c >= o.a - 1 && r.c <= o.b + 1).map(o => o.c).sort((a, b) => a - b);
  for (const r of RUNS) {
    const L = r.b - r.a, mid = (r.a + r.b) / 2, P = (along, side) => r.v ? [r.c + side, mid + along] : [mid + along, r.c + side];
    const at = (w, h, d, mat, along, y, side, col) => { const [x, z] = P(along, side); return r.v ? box(d, h, w, mat, x, y, z, col) : box(w, h, d, mat, x, y, z, col); };
    at(L + W, .5, W, floor, 0, SY - .25, 0, true); at(L + W, .3, W + 2 * TH, wall, 0, SY + H + .15, 0, false); // piso y techo
    at(L, .04, 1.4, water, 0, SY + .03, 0, false);
    // muros con huecos donde cruza otro colector
    const cs = cross(r).map(c => c - mid); let s = -L / 2 - W / 2;
    for (const c of [...cs, L / 2 + W / 2 + 10]) { const e = Math.min(c - W / 2, L / 2 + W / 2); if (e - s > .2) for (const sd of [-1, 1]) at(e - s, H, TH, wall, (s + e) / 2, SY + H / 2, sd * (W / 2 + TH / 2), true); s = c + W / 2; }
    for (const e of [-1, 1]) at(TH, H, W, wall, e * (L / 2 + W / 2 + TH / 2), SY + H / 2, 0, true); // tapas
    for (let t = -L / 2 + 12; t < L / 2; t += 24) at(.8, .12, .3, lampM, t, SY + H - .08, 0, false); // focos
    at(L, .35, .35, pipe, 0, SY + H - .5, W / 2 - .3, false); // tubo
    const [cx, cz] = P(0, 0), hw = (r.v ? W : L + W) / 2, hd = (r.v ? L + W : W) / 2;
    api.room({ kind: 'sewer', x0: cx - hw, x1: cx + hw, z0: cz - hd, z1: cz + hd, cx, cz, y: SY, y0: SY, h: SY + H, light: 8, dist: 10 });
  }
  for (const l of LAD) { for (let k = 0; k < 8; k++) box(.6, .06, .06, rung, l.x, SY + .4 + k * .42, l.z, false); box(.7, .05, .7, shaft, l.x, SY + H - .01, l.z, false); }
  // cosas que la gente dejó abajo
  const kinds = ['boxes', 'body', 'barrel', 'toolbox', 'crate', 'suitcase', 'body', 'boxes'];
  let k = 0; for (const r of RUNS) for (let t = r.a + 40; t < r.b - 20; t += 95) { const x = r.v ? r.c + 1.6 : t, z = r.v ? t : r.c + 1.6, kind = kinds[k++ % kinds.length];
    box(1, .8, 1, kind === 'barrel' ? pipe : rung, x, SY + .4, z, true); SR.addSpot(kind, r.v ? x - .9 : x, SY, r.v ? z : z - .9, 1.5); }
  // todo junto: una malla por material
  const by = new Map(); for (const m of grp.children) { m.updateMatrix(); const g = m.geometry.clone().applyMatrix4(m.matrix); if (!by.has(m.material)) by.set(m.material, []); by.get(m.material).push(g); m.geometry.dispose(); }
  grp.clear(); for (const [mat, list] of by) { const m = new THREE.Mesh(mergeGeometries(list), mat); m.receiveShadow = true; m.castShadow = mat === wall; m.frustumCulled = false; grp.add(m); list.forEach(g => g.dispose()); }
}
const nearRun = (x, z) => { for (const r of RUNS) { const a = r.v ? z : x, d = Math.abs((r.v ? x : z) - r.c); if (d < W / 2 + .5 && a > r.a - W && a < r.b + W) return r; } return null; };
export const inSewer = p => p.y > SY - 2 && p.y < SY + H + 1 && !!nearRun(p.x, p.z);
export function usable(p) {
  if (!api) return null;
  if (p.y < 100) { for (const l of LAD) if (Math.hypot(p.x - l.mx, p.z - l.mz) < 1.6) return { label: 'Bajar a la alcantarilla', work: { kind: 'climb', dur: 1.8, done: () => down(l) } }; return null; }
  for (const l of LAD) if (Math.hypot(p.x - l.x, p.z - l.z) < 1.8) return { label: 'Subir a la calle', work: { kind: 'climb', dur: 1.8, done: () => up(l) } };
  return null;
}
function down(l) {
  if (!built) build(); below = true;
  api.teleport(l.x, SY + .1, l.z, 'Bajaste a la alcantarilla. Huele a muerte… no hagas ruido.');
  if (spawned < 10) for (let k = 0; k < 3; k++) { const r = RUNS[Math.floor(Math.random() * RUNS.length)], t = r.a + Math.random() * (r.b - r.a), x = r.v ? r.c : t, z = r.v ? t : r.c;
    if (Math.hypot(x - l.x, z - l.z) < 30) continue; const zz = spawnZombie(x, z); if (zz) { zz.obj.position.y = SY + .05; spawned++; } }
}
function up(l) { below = false; api.teleport(l.mx, T.walkHeight(l.mx, l.mz) + .1, l.mz, 'Saliste por una coladera.'); }
export function updateSewer() { if (grp) grp.visible = below || (api && api.player.pos.y > 100); if (api && below && api.player.pos.y < 100) below = false; }
export function _debug() { return { RUNS, LAD, SY }; }
