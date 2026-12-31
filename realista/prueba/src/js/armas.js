// Armas realistas: cada una es un grupo con sus piezas (cuerpo y, si tiene, cerrojo / cargador / bomba) y tres niveles de detalle.
import * as THREE from 'three';
import { gltf } from './modelos.js';
export const ARMAS = ['pistola', 'revolver', 'rifle', 'ak', 'carabina', 'subfusil', 'franco', 'escopeta', 'recortada', 'ballesta', 'arco', 'machete', 'hacha', 'bate', 'barreta', 'martillo', 'llave', 'granada'];
const punta = (g) => { const b = new THREE.Box3().setFromObject(g); return new THREE.Vector3((b.min.x + b.max.x) / 2, (b.min.y + b.max.y) / 2, b.max.z); };
export async function arma(n) {
  const G = await gltf('w_' + n), sc = G.scene, x = sc.userData.off ? sc.userData : G.userData, cen = x.cen || [0, 0, 0], off = x.off || [[0, 0, 0]]; const g = new THREE.Group(), P = []; g.name = 'arma-' + n; sc.updateMatrixWorld(true);
  const pieza = k => P[k] ||= (() => { const o = new THREE.Group(), f = off[k] || [0, 0, 0]; o.userData.p0 = new THREE.Vector3(f[0] + cen[0], f[1] + cen[1], f[2] + cen[2]); o.position.copy(o.userData.p0); g.add(o); return o; })();
  sc.traverse(o => { if (!o.isMesh) return; let q = o; while (q && !/^[SCG]\d_\d/.test(q.name)) q = q.parent; const m = /^([SCG])(\d)_(\d+)/.exec(q?.name || 'S0_0'), k = pieza(+m[3]), e = new THREE.Mesh(o.geometry, o.material); e.matrixAutoUpdate = false; e.matrix.copy(o.matrixWorld); e.castShadow = e.receiveShadow = m[1] !== 'G'; e.userData.lod = +m[2]; e.visible = m[2] === '0'; k.add(e); });
  g.userData = { nombre: n, piezas: P, lod: 0 }; const t = new THREE.Object3D(); t.position.copy(punta(g)); g.add(t); g.userData.tip = t; return g;
}
export function lodArma(g, l) { if (g.userData.lod === l) return; g.userData.lod = l; for (const p of g.userData.piezas) if (p) for (const e of p.children) e.visible = e.userData.lod === l; }
// copia con las mismas mallas (para armas tiradas o de otros personajes)
export function copiaArma(g) { const c = new THREE.Group(), P = []; for (const p of g.userData.piezas) { if (!p) { P.push(null); continue; } const o = new THREE.Group(); o.position.copy(p.userData.p0); o.userData.p0 = p.userData.p0; for (const e of p.children) { const m = new THREE.Mesh(e.geometry, e.material); m.matrixAutoUpdate = false; m.matrix.copy(e.matrix); m.castShadow = e.castShadow; m.receiveShadow = e.receiveShadow; m.userData.lod = e.userData.lod; m.visible = e.userData.lod === 0; o.add(m); } c.add(o); P.push(o); } const t = new THREE.Object3D(); t.position.copy(g.userData.tip.position); c.add(t); c.userData = { nombre: g.userData.nombre, piezas: P, lod: 0, tip: t }; return c; }
