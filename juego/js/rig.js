// Cuerpos hechos con código: piezas sencillas (esferas, cilindros, cajas) pegadas a huesos.
// Todo el cuerpo es UNA malla con esqueleto (un solo dibujo por personaje o animal) y se anima
// girando los huesos desde el código: caminar, correr, pastar, sentarse, brincar…
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const _c = new THREE.Color(), _c2 = new THREE.Color();
// ruido suave 3D para manchas (vacas, perros pintos…)
export function blot(seed, sc = 6) { const a = seed * 12.9898, b = seed * 78.233; return (x, y, z) => Math.sin(x * sc + a) * Math.sin(y * sc * 1.3 + b) * Math.sin(z * sc * .9 + a * .5) + .35 * Math.sin((x + z) * sc * 2.1 + b); }
// piezas básicas (centradas en el origen; luego se colocan con at())
export const P = {
  ball: (rx, ry = rx, rz = rx, w = 10, h = 7) => new THREE.SphereGeometry(1, w, h).scale(rx, ry, rz),
  // cilindro de a hasta b (puntos [x,y,z]) con radio inicial r0 y final r1
  limb: (a, b, r0, r1 = r0, seg = 7) => {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), len = A.distanceTo(B) || .001;
    const g = new THREE.CylinderGeometry(r1, r0, len, seg, 1); g.translate(0, len / 2, 0);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize());
    return g.applyQuaternion(q).translate(A.x, A.y, A.z);
  },
  box: (w, h, d) => new THREE.BoxGeometry(w, h, d),
  cone: (r, h, seg = 6) => new THREE.ConeGeometry(r, h, seg),
  cap: (r, len, seg = 8) => new THREE.CapsuleGeometry(r, len, 3, seg),
};
// coloca una pieza: posición, giro (x,y,z) y escala
export function at(g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s) {
  if (s) g.scale(...(Array.isArray(s) ? s : [s, s, s]));
  if (rx || ry || rz) g.applyQuaternion(new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')));
  return g.translate(x, y, z);
}

// bones: [{ n: nombre, p: padre (o null), at: [x,y,z] posición en el mundo al armarlo }]
// parts: [{ b: nombre del hueso, g: geometría (en el mundo), c: color, r: aspereza opcional }]
export function buildRig(bones, parts, opt = {}) {
  const map = {}, list = [];
  for (const d of bones) {
    const b = new THREE.Bone(); b.name = d.n; const par = d.p ? map[d.p] : null;
    const w = new THREE.Vector3(...d.at); b.userData.w = w;
    if (par) { b.position.copy(w).sub(par.userData.w); par.add(b); } else b.position.copy(w);
    map[d.n] = b; list.push(b);
  }
  const idx = Object.fromEntries(list.map((b, i) => [b.name, i]));
  const geos = parts.map(pt => {
    let g = pt.g.index ? pt.g.toNonIndexed() : pt.g.clone();
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
    const n = g.attributes.position.count, col = new Float32Array(n * 3), si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
    _c.set(pt.c ?? 0xffffff); const bi = idx[pt.b] ?? 0;
    // un poco de sombra hacia abajo para que no se vea plano
    const pos = g.attributes.position; let y0 = Infinity, y1 = -Infinity; for (let i = 0; i < n; i++) { const y = pos.getY(i); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    for (let i = 0; i < n; i++) {
      const k = pt.flat ? 1 : .82 + .18 * ((pos.getY(i) - y0) / Math.max(.001, y1 - y0));
      let cc = _c; if (pt.pat) { const v = pt.pat(pos.getX(i), pos.getY(i), pos.getZ(i)); if (v !== null && v !== undefined) cc = _c2.set(v); }
      col[i * 3] = cc.r * k; col[i * 3 + 1] = cc.g * k; col[i * 3 + 2] = cc.b * k; si[i * 4] = bi; sw[i * 4] = 1;
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
    return g;
  });
  const geo = mergeGeometries(geos, false); geo.computeBoundingSphere(); geo.boundingSphere.radius *= 1.6;
  const mat = opt.mat || new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85, metalness: 0 });
  const mesh = new THREE.SkinnedMesh(geo, mat); mesh.castShadow = true; mesh.receiveShadow = true;
  const root = list[0]; mesh.add(root); mesh.bind(new THREE.Skeleton(list));
  // pose de reposo, para volver a ella cada cuadro
  for (const b of list) b.userData.q0 = b.quaternion.clone(), b.userData.p0 = b.position.clone();
  return { mesh, bones: map, list };
}
// vuelve todos los huesos a la pose de reposo (antes de aplicar la del cuadro)
export function rest(rig) { for (const b of rig.list) { b.quaternion.copy(b.userData.q0); b.position.copy(b.userData.p0); } }
// gira un hueso sobre sus ejes locales (en radianes)
const _q = new THREE.Quaternion(), _e = new THREE.Euler();
export function rot(b, x = 0, y = 0, z = 0) { if (!b) return; _q.setFromEuler(_e.set(x, y, z, 'YXZ')); b.quaternion.multiply(_q); }
