# ---------- aspecto de película: cielo, neblina, luz, filtro y superficies con fotografía
tras(M, "import * as MU from './mundo.js';\n", "import * as CI from './cielo.js';\nimport * as PI from './piel.js';\n")
cambia(M, "import { Sky } from 'three/addons/objects/Sky.js';\nimport { cloudTex } from './tex.js';\n", "")
cambia(M, "renderer.toneMapping = THREE.AgXToneMapping; renderer.toneMappingExposure = 1.05;", "renderer.toneMapping = THREE.CustomToneMapping; renderer.toneMappingExposure = 1;")
s = leer(M); a = s.index("const sky = new Sky();"); b = s.index("const sun = new THREE.DirectionalLight(")
cambia(M, s[a:b], "const sky = CI.cupula(); scene.add(sky);\n")
cambia(M, "loadAsync('./assets/urban.png')", "loadAsync('./fotos/ambiente.jpg')")
s = leer(M); a = s.index("  su.sunPosition.value.copy(sunDir);\n"); b = s.index("  return dayK;\n}\nfunction frame() {")
cambia(M, s[a:b], "  sun.position.copy(c).addScaledVector(sunDir, 120); sun.target.position.copy(c); T.waterTick(dt, scene.environment, dayK);\n  CI.luz({ dt, dia: dayK, dir: sunDir, lluvia: W.rain, rayo: W.bolt, sun, hemi, scene, renderer });\n")
cambia(M, "\n  sky.scale.setScalar(far); clouds.scale.setScalar(far * .85 / 1400); }", " }")
cambia(M, "try { await AN.prepara(renderer);", "try { await PI.prepara(renderer); } catch (e) { console.warn('superficies', e); }\ntry { await AN.prepara(renderer);")
cambia(M, "CZ, RE, MU, AN, gait:", "CZ, RE, MU, AN, CI, PI, gait:")
# ciudad
tras(W, "import * as MU from './mundo.js';\n", "import * as PI from './piel.js';\n")
cambia(W, "const facMat = (type, k) => { if (FAC[type + k]) return FAC[type + k];", "const facMat = (type, k) => { if (FAC[type + k]) return FAC[type + k]; const ft = PI.fachada(type + k); if (ft) { facade(type, k)(FAKE, 512, 512); return (FAC[type + k] = FAC[ft] ||= PI.matFachada(ft)); }")
cambia(W, "const wallMat = (extra = {}) => new THREE.MeshStandardMaterial({ ...WALLT, roughness: 1, color: 0xffffff, ...extra });", "const wallMat = (extra = {}) => PI.paredPB(new THREE.MeshStandardMaterial({ ...WALLT, roughness: 1, color: 0xffffff, ...extra }));")
cambia(W, "const g = boxUV(w, h - base, d, uw, uh).translate(x, base + (h - base) / 2, z);", "const ft = PI.fachada(type + k % 2), ha = MU.az(x, z, 7), g = (ft ? PI.mapea(new THREE.BoxGeometry(w, h - base, d), ft, w, h - base, d, ha, PI.tinteDe(ft, ha)) : boxUV(w, h - base, d, uw, uh)).translate(x, base + (h - base) / 2, z);")
cambia(W, "BLD.push({ id: BLD.length, x,", "BLD.push({ id: BLD.length, ft, ha, x,")
cambia(W, "const col = BCOL[B.type] || 0xb8b4ac;", "const col = PI.colorPB(B, BCOL[B.type] || 0xb8b4ac);")
cambia(W, "const roofMat = new THREE.MeshStandardMaterial({ ...ROOFT, roughness: 1 })", "const roofMat = PI.azotea(new THREE.MeshStandardMaterial({ ...ROOFT, roughness: 1 }))")
cambia(W, "new THREE.MeshStandardMaterial({ ...ROADT, roughness: 1, envMapIntensity: .6 })", "PI.calle(new THREE.MeshStandardMaterial({ map: ROADT.map, roughness: 1 }))")
cambia(W, "new THREE.MeshStandardMaterial({ ...WALKT, roughness: 1 })", "PI.banqueta(new THREE.MeshStandardMaterial({ ...WALKT, roughness: 1 }))")
cambia(W, "const conc = new THREE.MeshStandardMaterial({ map: concrete, roughness: .9 });", "const conc = PI.concreto(new THREE.MeshStandardMaterial({ map: concrete, roughness: .9 }));")
cambia(W, "new THREE.MeshStandardMaterial({ map: concrete.clone(), roughness: .9 })); plaza", "PI.banqueta(new THREE.MeshStandardMaterial({ map: concrete.clone(), roughness: .9 }))); plaza")
# campo
tras(T, "import * as MU from './mundo.js';\n", "import * as PI from './piel.js';\n")
cambia(T, "const terrainMat = new THREE.MeshLambertMaterial({ vertexColors: true, map: detailTex });", "const terrainMat = PI.terreno(new THREE.MeshLambertMaterial({ vertexColors: true, map: detailTex }));")
cambia(T, "const roadMat = new THREE.MeshLambertMaterial({ map: asphaltT, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });", "const roadMat = PI.calleCampo(new THREE.MeshStandardMaterial({ map: asphaltT, roughness: 1, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));")
cambia(T, "const dirtMat = new THREE.MeshLambertMaterial({ map: dirtT, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });", "const dirtMat = PI.tierra(new THREE.MeshLambertMaterial({ map: dirtT, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));")
cambia(T, "// mancha de sangre en el piso (círculos irregulares)\n", "for (const k of ['red', 'white', 'wood', 'fence']) PI.madera(M[k]); PI.concreto(M.conc); PI.cuarto(M.inner); M.floor.color.set(0x948e84); M.floor.roughness = .6; PI.pisoAdentro(M.floor); PI.teja(M.roof);\n// mancha de sangre en el piso (círculos irregulares)\n")
# ajuste: prender y apagar el filtro
antes(H, "        <p class=\"qnote hide2\" id=\"qNote\">", "        <div class=\"rowi\"><span>Filtro de película</span><div class=\"seg\" id=\"segCine\"><button data-ci=\"1\">SÍ</button><button data-ci=\"0\">NO</button></div></div>\n")
cambia(M, "DES.ajuste(PJ);", "DES.ajuste(PJ); CI.ajuste();")
tras('js/en.js', "export const EN = {\n", '"Filtro de película": "Film filter",\n"SÍ": "YES",\n')
# rayas gastadas, árboles sin verde de caricatura y pasto más seco
cambia(W, "const l = new THREE.Mesh(mergeGeometries(lines), std(0xe9e3cc, .6));", "const l = new THREE.Mesh(mergeGeometries(lines), PI.raya(new THREE.MeshStandardMaterial({ color: 0xd9d3bc, roughness: .9 })));")
cambia(W, "new THREE.MeshStandardMaterial({ map: leafT, roughness: .85 })", "PI.hoja(new THREE.MeshStandardMaterial({ map: leafT, roughness: .95 }))")
cambia(T, "const leafMat = new THREE.MeshLambertMaterial({ map: leafTex });", "const leafMat = PI.hoja(new THREE.MeshLambertMaterial({ map: leafTex }));")
cambia(T, "  if (inCity(x, z, 6)) out.setRGB(.42 + n, .48 + n, .3);", "  if (inCity(x, z, 6)) out.setRGB(.47 + n, .43 + n, .3);")
# hojas, papeles y pasto seco cerca de quien juega
tras(M, "import * as PI from './piel.js';\n", "import * as SU from './suelo.js';\n")
cambia(M, "const cityObjs = scene.children.filter(o => !preWorld.has(o));", "const cityObjs = scene.children.filter(o => !preWorld.has(o)); if (MU.listo()) SU.prepara({ scene, alto: T.heightAt, blocks, SAFE, PARK, HALF, GRID, ROAD, WALK: 4 });")
cambia(M, "T.updateTerrain(player.pos, dt, t); sky.position.copy(camera.position);\n  const outK", "T.updateTerrain(player.pos, dt, t); sky.position.copy(camera.position); SU.actualiza(player.pos);\n  const outK")
# parque e interiores
cambia(W, "new THREE.MeshStandardMaterial({ map: gt, color: 0xb8c49a, roughness: 1 })", "PI.parque(new THREE.MeshStandardMaterial({ map: gt, color: 0xb8c49a, roughness: 1 }))")
cambia(W, "const pathM = new THREE.MeshStandardMaterial({ map: concrete, color: 0xd8ccb0, roughness: 1 });", "const pathM = PI.azotea(new THREE.MeshStandardMaterial({ map: concrete, color: 0xd8ccb0, roughness: 1 }));")
cambia(W, "int: std(0xd8d2c6, .92)", "int: PI.adentro(std(0xc4bcae, .95))")
cambia(W, "ceil: std(0xece8e0, .92)", "ceil: PI.adentro(std(0xc8c2b6, .95), .4)")
cambia(W, "inM = std(0xe9e6df, .9)", "inM = PI.adentro(std(0xcfcabf, .95))")
cambia(W, "const ceilM = std(0xf0eee8, .9)", "const ceilM = PI.adentro(std(0xcfcabf, .95), .4)")
cambia(W, "const ceilM = std(0xf2f0ea, .9)", "const ceilM = PI.adentro(std(0xcfcabf, .95), .4)")
cambia(W, "const ceilM = std(0xe8e4dc, .95)", "const ceilM = PI.adentro(std(0xc8c2b6, .95), .4)")
cambia(W, "floor: new THREE.MeshStandardMaterial({ map: tileFloor, color: 0xcfc8bc, roughness: .35 })", "floor: PI.pisoAdentro(new THREE.MeshStandardMaterial({ map: tileFloor, color: 0xa8a297, roughness: .5 }))")
cambia(W, "wood: new THREE.MeshStandardMaterial({ map: woodFloor, roughness: .7 })", "wood: PI.pisoAdentro(new THREE.MeshStandardMaterial({ map: woodFloor, color: 0xc0b8ac, roughness: .8 }), 'tabla')")
cambia(W, "const floorM = new THREE.MeshStandardMaterial({ map: woodFloor, roughness: .7 });", "const floorM = PI.pisoAdentro(new THREE.MeshStandardMaterial({ map: woodFloor, color: 0xc0b8ac, roughness: .8 }), 'tabla');")
cambia(W, "map: tileFloor.clone(), roughness: .4 }); floorM", "map: tileFloor.clone(), color: 0xb4aea2, roughness: .5 }); PI.pisoAdentro(floorM); floorM")
# la cornisa de la planta baja era una losa completa que tapaba el techo y el hueco de la escalera: ahora es solo el borde
cambia(W, "push(awn, new THREE.BoxGeometry(w + 1.2, .35, d + 1.2).translate(x, 4.4, z));", "for (const s of [-1, 1]) { push(awn, new THREE.BoxGeometry(w + 1.2, .35, .85).translate(x, 4.4, z + s * (d / 2 + .175))); push(awn, new THREE.BoxGeometry(.85, .35, d - .5).translate(x + s * (w / 2 + .175), 4.4, z)); }")
# pasto alto y trigo del campo con foto
cambia(T, "'#e8e4c0', '#b8c088'], true), alphaTest: .45, side: THREE.DoubleSide });", "'#e8e4c0', '#b8c088'], true), alphaTest: .45, side: THREE.DoubleSide }); PI.pastoAlto(weedMat, [2.3, 1.75, 2.2]);")
cambia(T, "'#d8bc68', '#a88a38'], false), alphaTest: .45, side: THREE.DoubleSide })];", "'#d8bc68', '#a88a38'], false), alphaTest: .45, side: THREE.DoubleSide })]; PI.pastoAlto(cropMats[1], [1.5, 1.35, 1.0]);")
# la linterna alumbra más: el asfalto de foto es más oscuro que el dibujado
cambia(M, "(SHOP.has('lamp') ? 110 : 60)", "(SHOP.has('lamp') ? 230 : 135)")
# Nueva Aurora con las mismas fotos
tras(N, "import * as MU from './mundo.js';\n", "import * as PI from './piel.js';\n")
cambia(N, "const S = TX.HI ? 256 : 128, r = mulberry(4242);", "const S = PI.LADO, r = mulberry(4242);")
cambia(N, "  const mat = new THREE.MeshLambertMaterial({ map: tex, vertexColors: true });\n  mat.onBeforeCompile", "  PI.aurora(tex); const mat = new THREE.MeshLambertMaterial({ map: tex, vertexColors: true });\n  mat.onBeforeCompile")
cambia(N, "roof: lam({ map: TX.roofTex().map, vertexColors: true }), walk: new THREE.MeshStandardMaterial({ ...TX.sidewalkTex(), roughness: 1, vertexColors: true }), asph: new THREE.MeshStandardMaterial({ ...TX.asphaltTex(), roughness: 1, envMapIntensity: .6, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 })", "roof: PI.techo2(lam({ map: TX.roofTex().map, vertexColors: true })), walk: PI.banqueta2(new THREE.MeshStandardMaterial({ map: TX.sidewalkTex().map, roughness: 1, vertexColors: true })), asph: PI.calle(new THREE.MeshStandardMaterial({ roughness: 1, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }))")
cambia(N, "    grass: lam({ vertexColors: true, map: canvasTex(128, 128,", "    grass: PI.pasto2(lam({ vertexColors: true, map: canvasTex(8, 8,")
cambia(N, "g.globalAlpha = 1; }) }),\n    lamp:", "g.globalAlpha = 1; }) })),\n    lamp:")
cambia(N, "  MAT.walk.map.wrapS = MAT.walk.map.wrapT = MAT.asph.map.wrapS = MAT.asph.map.wrapT = THREE.RepeatWrapping;", "  MAT.walk.map.wrapS = MAT.walk.map.wrapT = THREE.RepeatWrapping;")
cambia(N, "0xc89a80].map(c => new THREE.MeshLambertMaterial({ map: w, color: c }))", "0xc89a80].map(c => PI.casaNA(new THREE.MeshLambertMaterial({ map: w, color: c })))")
cambia(N, "0x9a5a3a].map(c => new THREE.MeshLambertMaterial({ map: rf, color: c }))", "0x9a5a3a].map(c => PI.tejaNA(new THREE.MeshLambertMaterial({ map: rf, color: c })))")
cambia(N, "0xc8b890].map(c => new THREE.MeshLambertMaterial({ map: t, color: c }))", "0xc8b890].map(c => PI.paredNA(new THREE.MeshLambertMaterial({ map: t, color: c })))")
# árboles de las banquetas con hojas, y vidrieras grises en lugar de azules
cambia(N, "X.vc.geo(g.ico, mtx(x, y + 4 * s, z, 2 * s, 1.7 * s, 2 * s, k * 6).clone(), lc); X.vc.geo(g.ico, mtx(x + .8 * s,", "X.copa.geo(g.ico2, mtx(x, y + 4 * s, z, 2 * s, 1.7 * s, 2 * s, k * 6).clone(), lc); X.copa.geo(g.ico2, mtx(x + .8 * s,")
cambia(N, "G.ico = new THREE.IcosahedronGeometry(1, 1);", "G.ico = new THREE.IcosahedronGeometry(1, 1); G.ico2 = new THREE.IcosahedronGeometry(1, 2);")
cambia(N, "grass: new MB(), lamp: new MB(),", "grass: new MB(), copa: new MB(), lamp: new MB(),")
cambia(N, "put(X.grass, MM.grass, false);", "put(X.grass, MM.grass, false); put(X.copa, MM.copa, true);")
cambia(N, "MM.paint, MM.grass, MM.lamp, ...wallMats()", "MM.paint, MM.grass, MM.copa, MM.lamp, ...wallMats()")
cambia(N, "    lamp: lam({ color: 0xfff2d0, emissive: 0x6a5a30 }) };", "    copa: PI.hoja(lam({ vertexColors: true })), lamp: lam({ color: 0xfff2d0, emissive: 0x6a5a30 }) };")
cambia(N, "const T = tone || ['#a9bccb', '#6f8799', '#384a59', '#1b242d'];", "const T = tone || ['#8b9292', '#575e5f', '#2d3233', '#151819'];")
cambia(N, "glassTone: ['#c0d0da', '#7a92a2', '#33434f']", "glassTone: ['#9aa09f', '#5f6766', '#2a2f30']")
# créditos de las fotos
antes(H, "          <li><b>Compresión.</b>", "          <li><b>Fotos de calles, paredes, suelo, pasto y cielo.</b> Poly Haven, licencia CC0: <a href=\"https://polyhaven.com/a/asphalt_02\" target=\"_blank\" rel=\"noopener\">Asphalt 02</a>, <a href=\"https://polyhaven.com/a/grass_path_2\" target=\"_blank\" rel=\"noopener\">Grass Path 2</a>, <a href=\"https://polyhaven.com/a/brown_mud_leaves_01\" target=\"_blank\" rel=\"noopener\">Brown Mud Leaves 01</a>, <a href=\"https://polyhaven.com/a/painted_plaster_wall\" target=\"_blank\" rel=\"noopener\">Painted Plaster Wall</a>, <a href=\"https://polyhaven.com/a/white_plaster_02\" target=\"_blank\" rel=\"noopener\">White Plaster 02</a>, <a href=\"https://polyhaven.com/a/concrete_floor_worn_001\" target=\"_blank\" rel=\"noopener\">Concrete Floor Worn 001</a>, <a href=\"https://polyhaven.com/a/grey_roof_01\" target=\"_blank\" rel=\"noopener\">Grey Roof 01</a>, <a href=\"https://polyhaven.com/a/weathered_planks\" target=\"_blank\" rel=\"noopener\">Weathered Planks</a>, <a href=\"https://polyhaven.com/a/mud_road_puresky\" target=\"_blank\" rel=\"noopener\">Mud Road (Pure Sky)</a>, <a href=\"https://polyhaven.com/a/grass_medium_01\" target=\"_blank\" rel=\"noopener\">Grass Medium 01</a>. Las fachadas salen de los edificios de la lista de arriba.</li>\n")
import re as _re; _n = _re.search(r'(\d+) modelos de otros autores', leer(H)).group(1)
tras('js/en.js', "export const EN = {\n", '''"Protagonistas, zombis, gente y animales de granja.": "Main characters, zombies, people and farm animals.",
"Microsoft Rocketbox Avatar Library, © Microsoft Corporation, licencia MIT. Movimientos: Rocketbox y propios.": "Microsoft Rocketbox Avatar Library, © Microsoft Corporation, MIT license. Animations: Rocketbox and our own.",
"Carros, edificios, armas, objetos y animales salvajes.": "Cars, buildings, weapons, objects and wild animals.",
"''' + _n + ''' modelos de otros autores, modificados para el juego (tamaño, texturas y daño).": "''' + _n + ''' models by other authors, modified for the game (size, textures and damage).",
"Ver la lista completa": "See the full list",
"Fotos de calles, paredes, suelo, pasto y cielo.": "Photos of streets, walls, ground, grass and sky.",
"Poly Haven, licencia CC0:": "Poly Haven, CC0 license:",
". Las fachadas salen de los edificios de la lista de arriba.": ". The façades come from the buildings in the list above.",
"Compresión.": "Compression.",
"Basis Universal (Apache 2.0) y meshoptimizer (MIT).": "Basis Universal (Apache 2.0) and meshoptimizer (MIT).",
''')
# los materiales de las casas de Nueva Aurora también se preparan durante la carga
cambia(N, "MM.lamp, ...wallMats(), CVM.p, CVM.g];", "MM.lamp, ...wallMats(), houseMats().wall[0], houseMats().roof[0], CVM.p, CVM.g];")
