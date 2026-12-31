# ---------- mapa: vehículos, edificios, casas, muebles y cosas del catálogo
W = 'js/world.js'
tras(W, "import * as SR from './search.js';\n", "import * as MU from './mundo.js';\n")
cambia(W, "function push(mat, g) { ", "function push(mat, g) { if (MU.E.mudo) { g.dispose(); return; } ")
cambia(W, "function pl(mat, g) { ", "function pl(mat, g) { if (MU.E.mudo) { g.dispose(); return; } ")
cambia(W, "  constructor() { this.map = new Map(); }\n  add(key, geo, mat, matrix, color) { ", "  constructor() { this.map = new Map(); this.re = []; }\n  add(key, geo, mat, matrix, color) { if (MU.cambia(key, geo, matrix, undefined, this.re)) return; ")
cambia(W, "function boxWorld(x, z, ry, lx, lz, w, d, h) {\n", "function boxWorld(x, z, ry, lx, lz, w, d, h) {\n  if (MU.E.mudo) return;\n")
cambia(W, "function wallBoxes(x, z, ry, lx, lz, lry, len, T, H, doors) {\n", "function wallBoxes(x, z, ry, lx, lz, lry, len, T, H, doors) {\n  if (MU.E.mudo) return;\n")
cambia(W, "function wallDecal(x, y, z, ry, w, h, cell) { ", "function wallDecal(x, y, z, ry, w, h, cell) { if (MU.E.mudo) { R(-.1, .1); return; } ")
cambia(W, "scene = sc; furnitureGeos(); buildRoads();", "scene = sc; furnitureGeos(); MU.empieza(scene); MU.registra(G); buildRoads();")
# casas cerradas y cocheras
cambia(W, "    const { x, z, ry, locked } = h; const wc = pick(wallC);\n", "    MU.E.mudo = false; MU.E.mudo = MU.casa(h);\n    const { x, z, ry, locked } = h; const wc = pick(wallC);\n")
cambia(W, "  flushPL(m => m !== glassMat);\n  const outer = new Set(", "  MU.E.mudo = false; MU.cocheras(houses, blocks);\n  flushPL(m => m !== glassMat);\n  const outer = new Set(")
# edificios
cambia(W, "function building(x, z, w, d, h, type, k, enterable, ry = 0) {\n", "function building(x, z, w, d, h, type, k, enterable, ry = 0) {\n  MU.E.mudo = false; const real = MU.edificio(x, z, w, d, h, enterable, ry); MU.E.mudo = !!real;\n")
cambia(W, "blocks.push({ x, z, w, d, h, t: enterable ? 'o' : 'b' });", "blocks.push({ x, z, w: real ? real.w : w, d: real ? real.d : d, h, t: enterable ? 'o' : 'b' });")
cambia(W, "BLD.push({ id: BLD.length, x,", "BLD.push({ id: BLD.length, real: !!real, x,")
cambia(W, "  flush();\n  buildSafeZone(); buildPark();\n", "  MU.E.mudo = false; flush();\n  buildSafeZone(); buildPark();\n")
cambia(W, "    wall(frameM4(x, z, ry, 0, D / 2 - WT / 2, 0), W, F1, WT, wins(W, true),", "    if (B.real) { wins(W, true); wins(D, false); wins(D, false); MU.botin(B, r, SL, WT, SW, F1); continue; }\n    wall(frameM4(x, z, ry, 0, D / 2 - WT / 2, 0), W, F1, WT, wins(W, true),")
cambia(W, "  for (const B of BLD) {\n    facadeBits(", "  for (const B of BLD) {\n    if (B.real) continue;\n    facadeBits(")
cambia(W, "  for (const B of BLD) {\n    const door = B.rooms[0]", "  for (const B of BLD) {\n    if (B.real) continue;\n    const door = B.rooms[0]")
tras(W, "for (const B of BLD) itemSpots.push(...B.loot);", " for (let i = BLD.length; i--;) if (BLD[i].real) BLD.splice(i, 1);")
cambia(W, "  buildDetails(); buildAging();\n", "  buildDetails(); buildAging(); MU.decorado({ shops, offices, lamps, checkpoints, SAFE, PARK, GRID, HALF, ROAD, scene, blocks });\n")
# carros
cambia(W, "for (const c of cars) { if (!by.has(c.t)) by.set(c.t, []);", "for (const c of cars) { if (MU.carro(c)) { if (c.burnt) groundDecal(c.x, c.z, V.vsize(c.t).L + 1, V.vsize(c.t).L + 1, 12, c.ry, .04); continue; } if (!by.has(c.t)) by.set(c.t, []);")
cambia(W, "      case 'rubble': ", "      case 'rubble': MU.escombro(x, z, ry); ")
# interiores que se cargan al acercarse
cambia(W, "function lazyAdd(L, mat, geo, m4) { ", "function lazyAdd(L, mat, geo, m4) { if (L.grp && MU.cambia('', geo, m4, L.grp)) return; ")
cambia(W, "  const L = new Map(), ids = [], grp = new THREE.Group();\n", "  const L = new Map(), ids = [], grp = new THREE.Group(); L.grp = grp;\n")
# zona segura
cambia(W, "g.add(out[k]); root.add(g);", "g.add(out[k]); root.add(g); MU.ata(P.re, g);")
cambia(W, "const me = new THREE.Mesh(tent, std(tentC[i % 5], .95));", "const me = MU.carpa(i) || new THREE.Mesh(tent, std(tentC[i % 5], .95));")
cambia(W, "    const g = new THREE.Group(); g.position.set(px, 0, pz); root.add(g);\n", "    const g = new THREE.Group(); g.position.set(px, 0, pz); root.add(g); if (MU.monton(g, di)) gc.length = gt.length = gm.length = 0;\n")

# ---------- carros sueltos: campo, manejables y Nueva Aurora
Q = 'js/vehicles.js'
tras(Q, "import { rng, HI } from './tex.js';\n", "import * as MU from './mundo.js';\n")
cambia(Q, "export function vehicleGroup(type, color, o = {}) {\n", "export function vehicleGroup(type, color, o = {}) {\n  const re = MU.grupoCarro(type, color, o); if (re) return re;\n")
D = 'js/drive.js'
tras(D, "import * as V from './vehicles.js';\n", "import * as MU from './mundo.js';\n")
cambia(D, "V.vehicleGroup(t, col); CTX", "V.vehicleGroup(t, col, { din: true, sem: key }); CTX")
cambia(D, "export function paint(v, col) { v.col = col; ", "export function paint(v, col) { v.col = col; if (MU.pintaCarro(v.grp, col)) return; ")
T = 'js/terrain.js'
tras(T, "import * as MT from './metro.js';\n", "import * as MU from './mundo.js';\n")
cambia(T, "{ burnt, broken: rr() < .35 || !!o.flip, door, doorAng: R(.6, 1.2) }", "{ burnt, broken: rr() < .35 || !!o.flip, door, doorAng: R(.6, 1.2), flip: o.flip || 0, sem: MU.az(x, z) }")
N = 'js/metro.js'
tras(N, "import * as V from './vehicles.js';\n", "import * as MU from './mundo.js';\n")
cambia(N, "    P.geo(g.paint, _m, hex(c.burnt ? 0x1d1a17 : V.vcolor(t, r))); G2.geo(", "    const cv = c.burnt ? 0x1d1a17 : V.vcolor(t, r); if (!MU.carroEn(X.ch.grp, c, y, cv)) { P.geo(g.paint, _m, hex(cv)); G2.geo(")
cambia(N, "Mi.geo(g.misc, _m, hex(c.burnt ? 0x3a3530 : 0xffffff));\n    const b = V.vehicleBox(t, c.x", "Mi.geo(g.misc, _m, hex(c.burnt ? 0x3a3530 : 0xffffff)); }\n    const b = V.vehicleBox(t, c.x")

# ---------- arranque, cuadro y objetos para recoger
tras(M, "import * as GE from './gente.js';\n", "import * as RE from './real.js';\nimport * as MU from './mundo.js';\n")
cambia(M, "catch (e) { console.warn('realista', e); }\n", "catch (e) { console.warn('realista', e); }\ntry { await RE.prepara(renderer, scene, MU.IDS); } catch (e) { console.warn('realista', e); }\n")
cambia(M, "  const m = new THREE.Mesh(itemGeo[s.kind], ", "  { const re = MU.articulo(s, R(0, 6)); if (re) { scene.add(re); return { ...s, mesh: re, taken: false }; } }\n  const m = new THREE.Mesh(itemGeo[s.kind], ")
cambia(M, "window.GAME = { PJ, GE, CZ, gait:", "window.GAME = { PJ, GE, CZ, RE, MU, gait:")
cambia(M, "drsTick(dt); renderer.render(scene, camera);", "drsTick(dt); RE.cuadro(camera, dt); renderer.render(scene, camera);", 2)
cambia(M, "updateWorld(t, camera.position", "RE.cuadro(camera, dt); updateWorld(t, camera.position")

# ---------- campo
CI = "import * as CA from './campo.js';\n"
tras(T, "import * as MU from './mundo.js';\n", CI)
cambia(T, "function add(ch, geo, mat, x, y, z, ry = 0, cast = true) { ", "function add(ch, geo, mat, x, y, z, ry = 0, cast = true) { if (CA.pieza(ch, geo, mat, M, x, y, z, ry)) { geo.dispose(); return CA.HUECO; } ")
antes(T, "function buildChunk(cx, cz) {\n", "const LUG = { CH, heightAt, roadNear, fieldsNear, inCity, onPad, POIS };\nconst instR = (f, geo, mat, list, cast, grp, ...o) => f(grp, list) ? null : inst(geo, mat, list, cast, grp, ...o);\n")
cambia(T, "  inst(TG.bush, leafMat, bush.map(", "  instR(CA.matas, TG.bush, leafMat, bush.map(")
cambia(T, "  inst(TG.rock, rockMat, rock, true, ch.grp);\n", "  instR(CA.rocas, TG.rock, rockMat, rock, true, ch.grp); CA.bosque(ch, LUG, obox); CA.ruina(ch, LUG);\n")
cambia(T, "oy = Math.floor(i / 6) * 1.05; add(", "oy = Math.floor(i / 6) * 1.05; if (!CA.caja(ch, x + ox, y + oy, z + oz, 1.2, 1, 1.2)) add(")
cambia(T, "    A(new THREE.BoxGeometry(fw, fh, fd), m, lx, fh / 2, lz, rr2); if (fh > .6)", "    { const [qx, qz] = P(lx, lz); if (!CA.mueble(ch, k, m, M, qx, y, qz, rs, lx, lz, fw, fh, fd, rr2, add)) A(new THREE.BoxGeometry(fw, fh, fd), m, lx, fh / 2, lz, rr2); } if (fh > .6)")
cambia(T, "    } else add(ch, new THREE.BoxGeometry(fw, fh, fd), m, wx, y + fh / 2, wz, rs + rr2);", "    } else if (!CA.mueble(ch, k, m, M, wx, y, wz, rs, lx, lz, fw, fh, fd, rr2, add)) add(ch, new THREE.BoxGeometry(fw, fh, fd), m, wx, y + fh / 2, wz, rs + rr2);")
cambia(T, "  TG.weed = mergeGeometries(", "  TG.toolbox.name = 'caja-h'; TG.dumpster.name = 'contenedor';\n  TG.weed = mergeGeometries(")
# gasolinera
cambia(T, "      A(box(.75, 1.9, .55), G2.white, ix, 1.2, pz); A(", "      if (!CA.bomba(ch, ...P(ix, pz).flatMap((v, i) => i ? [y + .25, v] : [v]), ry, pz > cz)) { A(box(.75, 1.9, .55), G2.white, ix, 1.2, pz); A(")
cambia(T, "G2.hose, ix + sd2 * .42, .95, pz, Math.PI / 2, false); }\n", "G2.hose, ix + sd2 * .42, .95, pz, Math.PI / 2, false); } }\n")
cambia(T, "  // basura regada\n", "  CA.anuncio(ch, LUG, pi.x, pi.z);\n  // basura regada\n")
# campamento
cambia(T, "  for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28; add(ch, new THREE.DodecahedronGeometry(.22, 0), M.conc, x + Math.cos(a) * .8,", "  const fg = CA.fogata(ch, x, h0, z); CA.casaRodante(ch, LUG, x, z, obox);\n  if (!fg) for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28; add(ch, new THREE.DodecahedronGeometry(.22, 0), M.conc, x + Math.cos(a) * .8,")
cambia(T, "  { const [ax, az] = [x - .9, z], [bx, bz] = [x + .9, z]; for (const qx", "  if (!fg) { const [ax, az] = [x - .9, z], [bx, bz] = [x + .9, z]; for (const qx")
cambia(T, "    add(ch, gable(tw, td, th), mats[i], tx, ty, tz, ry); const fx =", "    const tr = CA.tienda(ch, tx, ty, tz, ry, big ? 1.12 : .88); if (!tr) add(ch, gable(tw, td, th), mats[i], tx, ty, tz, ry); const fx =")
cambia(T, "    add(ch, new THREE.BoxGeometry(tw * .45, th * .7, .02), M.dark, fx,", "    if (!tr) add(ch, new THREE.BoxGeometry(tw * .45, th * .7, .02), M.dark, fx,")
# rancho: torre de agua
cambia(T, "ty = H(-9, 2); for (const [a, b] of", "ty = H(-9, 2); if (!CA.tinaco(ch, tx, ty, tz)) { for (const [a, b] of")
cambia(T, "add(ch, new THREE.CylinderGeometry(1.1, 1.1, 1.6, 14), M.dark, tx, ty + 4.8, tz); }", "add(ch, new THREE.CylinderGeometry(1.1, 1.1, 1.6, 14), M.dark, tx, ty + 4.8, tz); } }")
# base militar
cambia(T, "[-W / 2 + 6, D / 2 - 6]]) { for (const [p2, q2] of", "[-W / 2 + 6, D / 2 - 6]]) { if (CA.torre(ch, x + a, y, z + b, 0, 1.35)) { ch.boxes.push(addBoxDyn(x + a - 1.8, x + a + 1.8, z + b - 1.8, z + b + 1.8, y + 11, y - 1)); continue; } for (const [p2, q2] of")
cambia(T, "tz = z + 70; const t = add(", "tz = z + 70; if (CA.carpaG(ch, tx, y, tz, Math.PI / 2, 4.9, 7)) { ch.boxes.push(addBoxDyn(tx - 3.5, tx + 3.5, tz - 2.6, tz + 2.6, y + 2.5, y - 1)); continue; } const t = add(")
cambia(T, "tz = z - 20; const g = new THREE.Group();", "tz = z - 20; if (CA.camion(ch, tx, y, tz, i === 3 ? .35 : 0)) { ch.boxes.push(addBoxDyn(tx - 1.6, tx + 1.6, tz - 3.8, tz + 3.8, y + 2.9, y - 1)); continue; } const g = new THREE.Group();")
# aeropuerto
cambia(T, "    jet(ch, AIR.x + 210, AIR.z + 70,", "    CA.hangar(ch, AIR.x - 268, y, AIR.z + 112, Math.PI); if (CA.helicoptero(ch, AIR.x - 268, y + .08, AIR.z + 84, .8)) obox(ch, AIR.x - 268, AIR.z + 84, .8, 9, 2.6, y + 3, y - 1);\n    jet(ch, AIR.x + 210, AIR.z + 70,")
# retén
cambia(T, "  for (const side of [-1, 1]) for (let a = -10; a <= 12; a += 1.05) for (let lv = 0; lv < 3; lv++) {", "  for (const side of [-1, 1]) if (!CA.costales(ch, ...L(-10.5, side * 8), ...L(12.5, side * 8), 1.1, heightAt)) for (let a = -10; a <= 12; a += 1.05) for (let lv = 0; lv < 3; lv++) {")
cambia(T, "ty = heightAt(tx, tz); add(ch, gable(5, 8, 2.8), M.olive2, tx, ty, tz, ry);", "ty = heightAt(tx, tz); if (!CA.carpaG(ch, tx, ty, tz, ry, 5.4, 8.4)) add(ch, gable(5, 8, 2.8), M.olive2, tx, ty, tz, ry);")
cambia(T, "wy = heightAt(wx, wz); for (const [a, b] of [[-1.3, -1.3]", "wy = heightAt(wx, wz); if (CA.torre(ch, wx, wy, wz, ry)) ch.boxes.push(addBoxDyn(wx - 1.2, wx + 1.2, wz - 1.2, wz + 1.2, wy + 8, wy - 1)); else { for (const [a, b] of [[-1.3, -1.3]")
cambia(T, "wz + 1.5, wy + 4.1, wy + 3.8)); }", "wz + 1.5, wy + 4.1, wy + 3.8)); } }")
# helicóptero caído y tráiler volcado
cambia(T, "  bake(ch, g, x, y + .55, z, .12, .7, .75); obox(", "  if (CA.helicoptero(ch, x, y, z, .7, true)) g.traverse(o => o.geometry?.dispose()); else bake(ch, g, x, y + .55, z, .12, .7, .75); obox(")
cambia(T, "  add(ch, new THREE.BoxGeometry(2.9, 2.6, 13), T2.trailer, tx, y + 1.3, tz, tr); obox(", "  const tv = CA.remolque(ch, tx, y, tz, tr); if (!tv) add(ch, new THREE.BoxGeometry(2.9, 2.6, 13), T2.trailer, tx, y + 1.3, tz, tr); obox(")
cambia(T, "  add(ch, new THREE.BoxGeometry(.25, 1.8, 12), M.dark, tx + Math.cos(tr)", "  if (!tv) add(ch, new THREE.BoxGeometry(.25, 1.8, 12), M.dark, tx + Math.cos(tr)")
cambia(T, "  for (const e of [-4.6, -3.4]) for (const v of [-.8, .8]) add(", "  if (!tv) for (const e of [-4.6, -3.4]) for (const v of [-.8, .8]) add(")
# hospital: carpas de triage y costales
cambia(T, "ty = heightAt(tx, tz); add(ch, gable(5, 7, 2.6), T2.tent, tx, ty, tz, Math.PI / 2);", "ty = heightAt(tx, tz); if (!CA.carpaG(ch, tx, ty, tz, Math.PI / 2, 5.2, 7.4)) add(ch, gable(5, 7, 2.6), T2.tent, tx, ty, tz, Math.PI / 2);")
cambia(T, "    for (let i = 0; i < 9; i++) { const sx = px - 15, sz = pz - 8 + i * 1.1; add(", "    if (!CA.costales(ch, px - 15, pz - 8.5, px - 15, pz + 1.4, .9, heightAt)) for (let i = 0; i < 9; i++) { const sx = px - 15, sz = pz - 8 + i * 1.1; add(")

# ---------- Nueva Aurora
tras(N, "import * as MU from './mundo.js';\n", CI)
cambia(N, "function building(X, b, y0) {\n", "function building(X, b, y0) {\n  if (CA.edificioNA(X, b, y0)) return;\n")
cambia(N, "  for (const k of [2.6, 5.4]) { const hx = x + dx * k, hz = z + dz * k; X.vc.box(", "  if (!CA.semaforos(X, x, y, z, ry)) for (const k of [2.6, 5.4]) { const hx = x + dx * k, hz = z + dz * k; X.vc.box(")
cambia(N, "  const bx = gate - 10, bz = z0 + 6; for (const [a, b] of", "  const bR = CA.bastionReal(X, top, gate, x0, x1, z0, z1, P.cx, P.cz);\n  const bx = gate - 10, bz = z0 + 6; if (!bR) for (const [a, b] of")
cambia(N, "  X.vc.box(bx, top + 7, bz, 4, .3, 4, C.wood); X.vc.box(", "  if (!bR) { X.vc.box(bx, top + 7, bz, 4, .3, 4, C.wood); X.vc.box(")
cambia(N, "X.vc.box(bx, top + 9, bz, 4.4, .2, 4.4, C.rust);\n", "X.vc.box(bx, top + 9, bz, 4.4, .2, 4.4, C.rust); }\n")
cambia(N, "  for (let k = 0; k < 7; k++) X.vc.box(gate - 4.5", "  if (!bR) for (let k = 0; k < 7; k++) X.vc.box(gate - 4.5")
cambia(N, "  for (const [tx, tz] of tents) {", "  if (!bR) for (const [tx, tz] of tents) {")
cambia(N, "  X.vc.geo(geos().cyl, mtx(P.cx, top, P.cz, .5, .9, .5).clone(), C.rust); K.", "  if (!bR) X.vc.geo(geos().cyl, mtx(P.cx, top, P.cz, .5, .9, .5).clone(), C.rust); K.")

# ---------- lo que se construye en la plaza
B = 'js/base.js'
tras(B, "import * as THREE from 'three';\n", CI)
cambia(B, "function box(g, w, h, d, m, x, y, z, ry = 0) { ", "let nb = false; // la pieza ya tiene su modelo\nfunction box(g, w, h, d, m, x, y, z, ry = 0) { ")
cambia(B, "me.castShadow = me.receiveShadow = true; g.add(me); return me; }\nfunction cyl(", "me.castShadow = me.receiveShadow = true; if (!nb) g.add(me); return me; }\nfunction cyl(")
cambia(B, "me.castShadow = me.receiveShadow = true; g.add(me); return me; }\nconst solid", "me.castShadow = me.receiveShadow = true; if (!nb) g.add(me); return me; }\nconst solid")
cambia(B, "g.position.set(BENCH.x, 0, BENCH.z);\n", "g.position.set(BENCH.x, 0, BENCH.z); nb = CA.base('mesa', g);\n")
cambia(B, "radio.position.set(-.15, .95, -.15); ", "radio.position.set(-.15, .95, -.15); CA.base('radio', radio); ")
cambia(B, "    scene.add(g); solid(BENCH.x - 1.15,", "    nb = false; scene.add(g); solid(BENCH.x - 1.15,")
cambia(B, "P(...BUILD.tower.at), g = new THREE.Group(); g.position.set(x, 0, z);", "P(...BUILD.tower.at), g = new THREE.Group(); g.position.set(x, 0, z); nb = CA.base('torre', g);")
cambia(B, "    g.visible = false; scene.add(g); grp.tower = g; }", "    nb = false; g.visible = false; scene.add(g); grp.tower = g; }")
cambia(B, "P(...BUILD.lights.at), g = new THREE.Group(); g.position.set(x, 0, z);", "P(...BUILD.lights.at), g = new THREE.Group(); g.position.set(x, 0, z); nb = CA.base('planta', g);")
cambia(B, "    g.visible = false; scene.add(g); grp.gen = g;", "    nb = false; g.visible = false; scene.add(g); grp.gen = g;")
cambia(B, "const cx = -2.2 + i * 2.2; box(", "const cx = -2.2 + i * 2.2; nb = CA.base('catre', g, cx); box(")
cambia(B, "    for (const [a, b] of [[-3.6, -1.6], [3.6, -1.6], [-3.6, 1.6], [3.6, 1.6]]) box(", "    nb = false; for (const [a, b] of [[-3.6, -1.6], [3.6, -1.6], [-3.6, 1.6], [3.6, 1.6]]) box(")
cambia(B, "const sofa = (x, ry, m) => { ", "const sofa = (x, ry, m) => { if (CA.base('sofa', g, x, ry)) return; ")

# ---------- animales
U = 'js/fauna.js'
cambia(U, "legL: Math.max(.08,", "label: built.label || S.label, legL: Math.max(.08,")
cambia(U, "name: kind, label: S.label, S,", "name: kind, S,")
cambia(U, "export function removeAnimal(a) { CTX.scene.remove(a.obj); ", "export function removeAnimal(a) { CTX.scene.remove(a.obj); if (a.rig.real) { a.rig.sk.dispose(); return; } ")
cambia(U, "export function animate(a, dt, d) {\n", "export function animate(a, dt, d) {\n  a.rig.lod?.(d);\n")
cambia(U, "  rest(a.rig);\n  if (!a.alive)", "  rest(a.rig); a.rig.pliega?.(a.state === 'fly' && a.alive, dt);\n  if (!a.alive)")
V = 'js/rescue.js'
antes(V, "let scene, api, heli = null", "import * as CA from './campo.js';\n")
cambia(V, "function buildHeli() {\n", "function buildHeli() {\n  const real = CA.vuelo(); if (real) { rotor = real.rotor; tail = real.tail; return real.g; }\n")
cambia(T, "  spawnAnimalsFor(ch, x0, z0);\n  scene.add(ch.grp); return ch;", "  spawnAnimalsFor(ch, x0, z0); AN.extra(ch, { ...LUG, hooks, forestDensity }, beast);\n  scene.add(ch.grp); return ch;")
tras(T, "import * as CA from './campo.js';\n", "import * as AN from './animales.js';\n")
cambia(T, "function spawnAnimal(ch, name, x, z, opt = {}) {\n", "function spawnAnimal(ch, name, x, z, opt = {}) {\n  if (AN.AN.listo) { R(0, 6); R(0, 4); if (name === 'Horse') R(0, 1); R(0, 2); return beast(ch, name === 'Horse' ? 'horse' : 'fox', x, z, { home: opt.home || [x, z, 60], corral: opt.corral }); }\n")
tras(M, "import * as MU from './mundo.js';\n", "import * as AN from './animales.js';\n")
cambia(M, "try { await RE.prepara(renderer, scene, MU.IDS); }", "try { await AN.prepara(renderer); await RE.prepara(renderer, scene, MU.IDS); }")
cambia(M, "CZ, RE, MU, gait:", "CZ, RE, MU, AN, gait:")
tras('js/en.js', '"cuervo": "crow",\n', '"lobo": "wolf",\n"toro": "bull",\n"gallo": "rooster",\n"chivo": "goat",\n"rata": "rat",\n"oso": "bear",\n')
