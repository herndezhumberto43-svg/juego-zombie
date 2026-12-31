// Animales del catálogo con el mismo esqueleto que usa fauna.js: la conducta y los pasos del juego siguen igual, solo cambia el cuerpo.
import * as THREE from 'three';
import { gltf, preparaCargador, aliviaTodo, sube, CAL } from './modelos.js';
import { SPECIES as SP } from './fauna.js';
import { az } from './mundo.js';
export const AN = { listo: false, det: 1 };
const IDS = ['dog', 'deer', 'cow', 'bull', 'pig', 'horse', 'goat', 'rooster', 'chicken', 'wolf', 'rabbit', 'rat', 'crow', 'bear', 'fox'], MOD = new Map(), PI = Math.PI;
const R = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)];
// tonos por especie (multiplican la textura) y tamaño
const TONO = { dog: [[1, 1, 1], [.55, .5, .47], [1.12, 1, .85], [.78, .66, .55]], wolf: [[1, 1, 1], [.75, .74, .74]], cow: [[1, 1, 1], [.82, .68, .56], [1.05, 1.02, .96]], pig: [[1, 1, 1], [.92, .84, .82]], deer: [[1, 1, 1], [.9, .84, .76]], horse: [[1, 1, 1], [.62, .56, .52], [1.15, 1.05, .92]], rabbit: [[1, 1, 1], [.8, .74, .66], [1.15, 1.1, 1]], chicken: [[1, 1, 1], [.72, .55, .42], [.5, .47, .46]], goat: [[1, 1, 1], [.75, .66, .58]] };
// ajustes de la pose de reposo: patas que venían muy abiertas y cola tiesa
const POSE = { wolf: { uFL: [0, 0, -.27], uFR: [0, 0, .27], uBL: [0, 0, -.2], uBR: [0, 0, .2] }, horse: { tail: [-1.05, 0, 0] } }, _e = new THREE.Euler(), _q = new THREE.Quaternion();
// alas plegadas contra el cuerpo (el cuervo viene con las alas abiertas)
const PLG = (() => { const x = new THREE.Vector3(.08, -.2, -.97).normalize(), z = new THREE.Vector3(.72, -.7, 0), y = z.clone().cross(x).normalize(); z.crossVectors(x, y); const l = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)); return { L: l, R: new THREE.Quaternion(l.x, -l.y, -l.z, l.w), s: new THREE.Vector3(.68, 1, .42), u: new THREE.Vector3(1, 1, 1) }; })();
const RAZA = { pastor: ['dog', [.66, .5, .38], 1.08], husky: ['wolf', [1.25, 1.28, 1.32], .78], xolo: ['dog', [.3, .28, .28], .94] };

export async function prepara(renderer) {
  preparaCargador(renderer); await Promise.all(IDS.map(async id => { try {
    const g = await gltf('d_' + id); aliviaTodo(g.scene, [512, 1024, 1024][CAL]); const e = g.scene.userData.at ? g.scene.userData : g.scenes[0].userData, M = { id, e, L: [[], [], []], mats: new Map() }; g.scene.updateMatrixWorld(true);
    g.scene.traverse(o => { if (!o.isMesh) return; let q = o, k = null; while (q && !(k = /^([SC])(\d)$/.exec(q.name))) q = q.parent; if (!k) return; const b = o.geometry; if (!b.boundingSphere) b.computeBoundingSphere(); const s = b.boundingSphere.clone().applyMatrix4(o.matrixWorld); s.radius *= 1.5; M.N = o.matrixWorld.clone(); M.s ||= s; for (const t of ['map', 'normalMap']) if (o.material[t]) { o.material[t].anisotropy = 2; renderer.initTexture(o.material[t]); } M.L[+k[2]].push({ g: b, m: o.material, c: k[1] }); });
    if (M.L[0].length) MOD.set(id, M); } catch (x) { console.warn('animal', id, x?.message || x); } }));
  await sube(renderer); AN.listo = MOD.size > 0; if (AN.listo) especies();
}
const matDe = (M, m, t) => { if (!t || t.every(v => v === 1)) return m; const k = m.uuid + t.join(); let c = M.mats.get(k); if (!c) { c = m.clone(); c.color.setRGB(...t); M.mats.set(k, c); } return c; };
// arma el cuerpo: huesos con los nombres del juego y una malla por nivel de detalle
export function hace(id, tono, esc = 1) {
  const M = MOD.get(id); if (!M) return null; const { bones, par, at } = M.e, list = [], map = {};
  bones.forEach((n, i) => { const b = new THREE.Bone(), w = new THREE.Vector3(...at[i]), p = par[i] < 0 ? null : list[par[i]]; b.name = n; b.userData.w = w; if (p) { b.position.copy(w).sub(p.userData.w); p.add(b); } else b.position.copy(w); map[n] = b; list.push(b); });
  const raiz = new THREE.Group(), sk = new THREE.Skeleton(list, at.map(a => new THREE.Matrix4().makeTranslation(-a[0], -a[1], -a[2]))); raiz.add(list[0]); raiz.scale.setScalar(esc); const niv = M.L.map(L => L.map(x => { const m = new THREE.SkinnedMesh(x.g, matDe(M, x.m, tono)); m.bind(sk, M.N); m.boundingSphere = M.s.clone(); m.castShadow = x.c === 'S'; m.receiveShadow = true; raiz.add(m); return m; }));
  for (const b of list) { b.userData.q0 = b.quaternion.clone(); b.userData.p0 = b.position.clone(); }
  for (const [n, r] of Object.entries(POSE[id] || {})) if (map[n]) { map[n].quaternion.setFromEuler(_e.set(...r)); map[n].userData.q0.copy(map[n].quaternion); }
  let kp = 1; const pliega = id === 'crow' ? (abre, dt) => { kp += ((abre ? 0 : 1) - kp) * Math.min(1, dt * 9); for (const l of 'LR') { const b = map['w' + l]; b.quaternion.slerp(PLG[l], kp); b.scale.lerpVectors(PLG.u, PLG.s, kp); b.position.x += (l === 'L' ? .032 : -.032) * kp; b.position.y -= .012 * kp; } } : null;
  let act = -1; const lod = d => { const k = d < 16 * AN.det * Math.max(1, M.s.radius) ? 0 : d < 60 * AN.det ? 1 : 2, u = niv[k].length ? k : 1; if (u === act) return; act = u; niv.forEach((L, i) => L.forEach(m => { m.visible = i === u; })); }; lod(0);
  const by = at[bones.indexOf('body')][1], hd = at[bones.indexOf('head')]; return { rig: { mesh: raiz, bones: map, list, real: true, lod, pliega, sk }, by: by * esc, hd, id };
}
// la conducta de cada especie es la del juego; aquí solo se elige el cuerpo
function especies() {
  const viejo = {}; for (const k of Object.keys(SP)) viejo[k] = SP[k].make; const t = k => TONO[k] ? pick(TONO[k]) : null, pon = (k, f) => { const o = viejo[k]; SP[k].make = a => f(a || {}) || o?.(a); };
  pon('deer', () => hace('deer', t('deer'), R(.9, 1.06))); pon('pig', () => hace('pig', t('pig'), R(.88, 1.08))); pon('rabbit', () => hace('rabbit', t('rabbit'), R(.9, 1.1))); pon('crow', () => hace('crow', null, R(.92, 1.08)));
  pon('cow', () => Math.random() < .16 ? con(hace('bull', null, 1), 'toro') : hace('cow', t('cow'), R(.92, 1.05))); pon('chicken', () => Math.random() < .2 ? con(hace('rooster', null, 1.05), 'gallo') : hace('chicken', t('chicken'), R(.9, 1.08)));
  pon('dog', o => { const r = RAZA[o.breed]; if (r) return hace(...r); if (o.breed) return hace('dog', [1, 1, 1], 1); return o.pack?.hungry && !o.city ? con(hace('wolf', t('wolf'), R(.94, 1.06)), 'lobo') : hace('dog', t('dog'), R(.86, 1.06)); });
  const n = (k, d, f) => { SP[k] = d; SP[k].make = f; }; // especies que antes no había o eran modelos aparte
  n('horse', { label: 'caballo', hp: 90, meat: 6, hide: 1, r: .9, hgt: 1.2, see: 14, speed: [1.3, 9], gait: .8 }, () => hace('horse', t('horse'), R(.95, 1.05)));
  n('fox', { label: 'zorro', hp: 35, meat: 1, hide: 1, r: .4, hgt: .35, see: 18, speed: [1.1, 6.5] }, () => hace('fox', null, R(.92, 1.06)));
  n('goat', { label: 'chivo', hp: 45, meat: 3, hide: 1, r: .5, hgt: .6, see: 6, speed: [.8, 5] }, () => hace('goat', t('goat'), R(.88, 1.08)));
  n('rat', { label: 'rata', hp: 4, meat: 0, hide: 0, r: .2, hgt: .08, see: 6, speed: [.9, 4.5] }, () => hace('rat', null, R(.9, 1.15)));
  n('bear', { label: 'oso', hp: 260, meat: 9, hide: 3, r: 1, hgt: .9, see: 9, speed: [1, 7], dog: true }, () => hace('bear', null, R(.95, 1.08)));
}
const con = (o, l) => { if (o) o.label = l; return o; };

// animales de más, elegidos por posición (no gastan el azar del mapa)
export function extra(ch, T, beast) {
  if (!AN.listo) return; const cx = (ch.cx + .5) * T.CH, cz = (ch.cz + .5) * T.CH, h = s => az(cx, cz, s), sit = (s, r) => [cx + (h(s) - .5) * r, cz + (h(s + 1) - .5) * r];
  if (T.inCity(cx, cz, -30) && h(101) < .3) { const [x, z] = sit(102, 100); for (let i = 0; i < 3; i++) if (T.hooks.onStreet?.(x + i, z)) beast(ch, 'rat', x + i, z, { home: [x, z, 14], city: true }); return; }
  if (T.inCity(cx, cz, 260)) return; const f = T.forestDensity(cx, cz);
  if (f > .55 && cz < -700 && h(104) < .16) { const [x, z] = sit(105, 110); if (!T.POIS.some(p => Math.hypot(p.x - x, p.z - z) < 90)) beast(ch, 'bear', x, z, { home: [x, z, 45], pack: { hungry: true } }); }
  for (const p of T.POIS) if ((p.type === 'ranch' || p.type === 'farm') && Math.abs(p.x - cx) <= T.CH / 2 && Math.abs(p.z - cz) <= T.CH / 2) for (let i = 0; i < 3 + Math.floor(h(108) * 3); i++) beast(ch, 'goat', p.x + 6 + i * 2, p.z - 20 - (i % 2) * 3, { home: [p.x + 8, p.z - 22, 14] });
}
