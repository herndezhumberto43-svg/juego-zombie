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
