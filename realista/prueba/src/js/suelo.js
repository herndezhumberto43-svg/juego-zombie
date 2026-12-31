// Hojas secas, papeles y pasto seco en el suelo de la ciudad, solo alrededor de quien juega. Pocas llamadas de dibujo.
// Cada lugar sale de su posición (az): al regresar a una calle todo sigue donde estaba. No estorba ni choca.
import * as THREE from 'three';
import * as RE from './real.js';
import { az, huellasEn, lejos } from './mundo.js';
import { CAL } from './modelos.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
const R = [15, 21, 28][CAL], RP = [13, 19, 27][CAL], PASO = 1.5, S = { ok: false, hojas: null, pasto: [], x: 1e9, z: 1e9 };
const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3(), c = new THREE.Color();
const SECAS = [0x7a4a1e, 0x8f5f2a, 0x5e3a1c, 0xa07434, 0x6b5a34, 0x4a3018].map(h => new THREE.Color(h));
function dibujo() { // tres hojas y un papel arrugado en una sola imagen
  const k = document.createElement('canvas'); k.width = 256; k.height = 64; const g = k.getContext('2d');
  for (let i = 0; i < 3; i++) { g.save(); g.translate(32 + i * 64, 32); g.rotate(.5 + i); const lb = [5, 7, 3][i]; g.fillStyle = '#e8e8e8'; g.beginPath(); for (let a = 0; a <= 64; a++) { const t = a / 64 * Math.PI * 2, r = 24 * (.62 + .38 * Math.pow(Math.abs(Math.cos(t * lb / 2)), .7)) * (1 - .25 * Math.sin(t)); g.lineTo(Math.cos(t) * r, Math.sin(t) * r * [.95, .8, .5][i]); } g.fill(); g.strokeStyle = 'rgba(90,90,90,.8)'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(-22, 0); g.lineTo(26, 0); for (const b of [-10, 0, 10]) { g.moveTo(b, 0); g.lineTo(b + 8, -9); g.moveTo(b, 0); g.lineTo(b + 8, 9); } g.stroke(); g.restore(); }
  g.fillStyle = '#f4f1e8'; g.beginPath(); g.moveTo(198, 10); g.lineTo(247, 7); g.lineTo(250, 50); g.lineTo(203, 56); g.fill(); g.strokeStyle = 'rgba(60,60,70,.55)'; g.lineWidth = 1.5; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(206, 17 + i * 6); g.lineTo(236 - (i * 13) % 17, 16 + i * 6); g.stroke(); }
  const t = new THREE.CanvasTexture(k); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 2; return t;
}
const cuadro = i => { const g = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), u = g.attributes.uv, P = g.attributes.position; for (let v = 0; v < 4; v++) { u.setX(v, (i + u.getX(v)) / 4); P.setY(v, v % 3 ? .13 : -.02); } return g; };
// mata de pasto seco: tres láminas cruzadas con la foto; la luz le llega como al suelo
function mata() { const L = [0, 1, 0].map((f, i) => { const g = new THREE.PlaneGeometry(.95, .33, 1, 1).translate((i - 1) * .05, .155, 0).rotateY(i * Math.PI / 3 + .2), u = g.attributes.uv, n = g.attributes.normal; for (let v = 0; v < 4; v++) { u.setY(v, u.getY(v) * .49 + (f ? 0 : .505)); n.setXYZ(v, 0, 1, 0); } return g; }); return mergeGeometries(L); }
function matSeco() { const t = new THREE.TextureLoader().load('./fotos/pasto.webp'); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 2; const k = new THREE.MeshStandardMaterial({ map: t, alphaTest: .5, side: THREE.DoubleSide, roughness: 1, envMapIntensity: .95 });
  k.onBeforeCompile = h => { h.fragmentShader = h.fragmentShader.replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0')); }; return k; }
// M: { scene, alto(x,z), curbAt, blocks, SAFE, HALF, GRID, ROAD, WALK }
export function prepara(M) {
  S.M = M; const t = dibujo(), mat = new THREE.MeshStandardMaterial({ map: t, alphaTest: .5, side: THREE.DoubleSide, roughness: .95, envMapIntensity: .9 });
  S.hojas = [0, 1, 2, 3].map(i => { const im = new THREE.InstancedMesh(cuadro(i), mat, i === 3 ? 70 : 420); im.setColorAt(0, c.setRGB(1, 1, 1)); im.count = 0; im.frustumCulled = false; im.receiveShadow = true; im.name = 'hojas'; M.scene.add(im); return im; });
  const una = (geo, ma, n, N) => { const im = new THREE.InstancedMesh(geo, ma, n); im.setColorAt(0, c.setRGB(1, 1, 1)); im.count = 0; im.frustumCulled = false; im.receiveShadow = true; im.name = 'pasto'; if (N) im.userData.N = N; M.scene.add(im); return im; };
  S.seco = una(mata(), matSeco(), [420, 900, 1700][CAL]); S.pasto = [['n07', 0], ['n08', 1], ['n08', 2]].map(([id, k]) => { const z = RE.cruda(id, k); return z && una(z.geo, z.mat, 40, z.N); }).filter(Boolean); S.pasto.push(S.seco); S.ok = true;
}
const pon = (im, x, y, z, ry, rx, a, b, d, col) => { if (im.count >= im.instanceMatrix.count) return; m.compose(p.set(x, y, z), q.setFromEuler(e.set(rx, ry, 0, 'YXZ')), s.set(a, b, d)); if (im.userData.N) m.multiply(im.userData.N); im.setMatrixAt(im.count, m); im.setColorAt(im.count++, col); };
export function actualiza(P) {
  if (!S.ok) return; const { M } = S, todo = [...S.hojas, ...S.pasto], E = M.HALF + M.ROAD / 2 + M.WALK, fuera = Math.max(Math.abs(P.x), Math.abs(P.z)) > E + R; if (fuera) { for (const i of todo) i.visible = false; S.x = 1e9; return; }
  if (Math.abs(P.x - S.x) < 3 && Math.abs(P.z - S.z) < 3) return; S.x = P.x; S.z = P.z; for (const i of todo) { i.count = 0; i.visible = true; }
  const B = M.blocks.filter(b => Math.abs(b.x - P.x) < R + b.w / 2 + 2 && Math.abs(b.z - P.z) < R + b.d / 2 + 2), H = [...B.map(b => ({ x: b.x, z: b.z, c: 1, s: 0, hw: b.w / 2, hd: b.d / 2 })), ...huellasEn(P.x - R - 2, P.x + R + 2, P.z - R - 2, P.z + R + 2)], n = Math.ceil(R / PASO), i0 = Math.round(P.x / PASO), j0 = Math.round(P.z / PASO);
  for (let j = j0 - n; j <= j0 + n; j++) for (let i = i0 - n; i <= i0 + n; i++) {
    const cx = i * PASO, cz = j * PASO, d = Math.hypot(cx - P.x, cz - P.z); if (d > R) continue; const h = az(cx, cz, 201), x = cx + (h - .5) * 1.3, z = cz + (az(cx, cz, 202) - .5) * 1.3; if (Math.abs(x) > E + 6 || Math.abs(z) > E + 6) continue;
    let muro = 9; if (Math.abs(x - M.PARK.x) < 48 && Math.abs(z - M.PARK.z) < 48 && Math.min(Math.abs(x - M.PARK.x), Math.abs(z - M.PARK.z)) < 2.4) muro = 0; muro = Math.min(muro, lejos(H, x, z)); if (muro < .28) continue; // cada mata se vuelve a medir donde queda: ninguna pisa una casa
    const G = M.GRID, dx = Math.abs(((x + M.HALF) % G + G * 1.5) % G - G / 2), dz = Math.abs(((z + M.HALF) % G + G * 1.5) % G - G / 2), dm = Math.min(dx, dz), calle = dm < M.ROAD / 2, acera = !calle && dm < M.ROAD / 2 + M.WALK, plaza = Math.max(Math.abs(x - M.SAFE.x), Math.abs(z - M.SAFE.z)) < M.SAFE.r + 3;
    const y = calle ? .035 : acera ? .195 : plaza ? .035 : M.alto(x, z) + .02, orilla = calle ? Math.max(0, 1 - (M.ROAD / 2 - dm) / 2.6) : acera ? .35 : .5, k = az(cx, cz, 203);
    if (k < .10 + orilla * .5 + (muro < 1.4 ? .3 : 0)) { const cu = 1 + Math.floor(az(cx, cz, 204) * (2 + orilla * 5)); for (let u = 0; u < cu; u++) { const a = az(cx, cz, 210 + u), b = az(cx, cz, 220 + u), t = .07 + a * .085; if (muro < 1 && lejos(H, x + (a - .5) * 1.1, z + (b - .5) * 1.1) < .08) continue; pon(S.hojas[Math.floor(b * 2.999)], x + (a - .5) * 1.1, y + b * .012, z + (b - .5) * 1.1, a * 40, (b - .5) * .5, t * 1.2, t, t, SECAS[Math.floor(az(cx, cz, 230 + u) * 5.999)]); } }
    if (k > .972 && (calle || acera || plaza)) { const g = .55 + h * .3; pon(S.hojas[3], x, y + .006, z, h * 50, 0, .24, .1, .31, c.setRGB(g, g * .97, g * .88)); }
    if (!calle && !plaza) { const tierra = !acera, w = az(cx, cz, 205), g = .8 + h * .45, t = Math.min(1, (R - d) / 5), grieta = acera && (dm > M.ROAD / 2 + M.WALK - .45 || muro < .8);
      if (tierra) { const man = Math.sin(x * .21 + 1.3) * Math.cos(z * .17) + Math.sin((x + z) * .083), nu = w < .62 + man * .3 ? 1 + Math.floor(h * 2.6) : 0; for (let u = 0; u < nu; u++) { const a = az(cx, cz, 240 + u), b = az(cx, cz, 250 + u), px = x + (a - .5) * 1.4, pz = z + (b - .5) * 1.4, e2 = Math.min((.8 + b * .85) * t, muro > 1.8 ? 9 : (lejos(H, px, pz) - .04) / .48); if (e2 < .3 * t) continue; c.setRGB(1.25 * g, 1.16 * g, .98 * g); pon(S.seco, px, M.alto(px, pz) + .01, pz, a * 6.3, 0, e2, e2 * (.8 + a * .7), e2, c); } }
      else if (grieta && w < .42) { c.setRGB(1.1 * g, 1.1 * g, .9 * g); pon(S.seco, x, y - .01, z, h * 6.3, 0, .55 * t, .75 * t, .5 * t, c); }
      if (d < RP && (tierra ? w > .93 : grieta && w > .9)) { c.setRGB(1.25 * g, 1.0 * g, .72 * g); const k2 = Math.floor(az(cx, cz, 206) * (S.pasto.length - 1)); if (muro > (k2 ? .4 : .62)) pon(S.pasto[k2], x, y - .01, z, h * 6.3, 0, k2 ? .8 : .5, k2 ? 1 : .85, k2 ? .8 : .7, c); } }
  }
  for (const i of todo) { i.instanceMatrix.needsUpdate = true; i.instanceColor.needsUpdate = true; }
}
