# ---------- protagonista y armas (main.js)
M = 'js/main.js'
cambia(M, "const gunMesh = { rifle, pistol: pistolM, shotgun: shotgunM, crossbow: crossbowM, machete: macheteM, revolver: revolverM, sniper: sniperM, bow: bowM, axe: axeM, bat: batM };\n", "const gunMesh = GE.armasJugador({ rifle, pistol: pistolM, shotgun: shotgunM, crossbow: crossbowM, machete: macheteM, revolver: revolverM, sniper: sniperM, bow: bowM, axe: axeM, bat: batM }, scene);\nconst PJ = ponJugador(pg, pHuman, gunMesh);\n")
for a, b in [('revolver: [revolverM', 'revolver: [gunMesh.revolver'), ('sniper: [sniperM', 'sniper: [gunMesh.sniper'), ('bow: [bowM', 'bow: [gunMesh.bow'), ('axe: [axeM', 'axe: [gunMesh.axe'), ('bat: [batM', 'bat: [gunMesh.bat'), ('?.[0] || crossbowM).clone(true)', '?.[0] || gunMesh.crossbow).clone(true)'), ('let muzzleTip = pistolM.userData.tip;', 'let muzzleTip = gunMesh.pistol.userData.tip;'), ("(s.kind === 'rifle' ? rifle : shotgunM).clone()", "(s.kind === 'rifle' ? gunMesh.rifle : gunMesh.shotgun).clone()")]: cambia(M, a, b)
antes(M, "  // ---- cámara (sobre el hombro) con choque contra paredes\n", """  if (PJ && !D.cur) PJ.cuadro({ dt, hs, vivo: alive, aim: aiming ? 1 : 0, atras: aiming && player.vel.x * Math.sin(player.heading) + player.vel.z * Math.cos(player.heading) < -.4, pie: player.stance, pieK: stanceK[2], slope, corre: wRun, yaw: Math.atan2(Math.sin(yaw - player.heading), Math.cos(yaw - player.heading)), pitch: pitch + .035,
    aire: player.stance === 2 ? 0 : jst.airW, aireCorre: jst.run, cae: player.stance === 2 ? 0 : Math.max(jst.land * Math.max(0, 1 - jst.landT / (.16 + .22 * jst.land)), jst.prep >= 0 ? clamp(jst.prep / .09, 0, 1) : 0) * (1 - jst.airW), arma: player.weapon, tiene: player.owned, sw: work ? -1 : swingT, work: alive ? work : null, hp: player.hp, PB, EAT });
""")
tras(M, "reloading = w.reload; A.reloadSound();", " PJ?.recarga(w.id, w.reload);")
cambia(M, "  A.gunshot(w.snd); noise(player.pos, w.noise);", "  A.gunshot(w.snd); PJ?.tiro(w.id); noise(player.pos, w.noise);")
cambia(M, "  const speed = !alive || D.cur ? 0 : player.running ? 5.4 : ", "  const speed = !alive || D.cur ? 0 : (PJ && player.hp < 25 ? .86 : 1) * (player.running ? 5.4 : ")
cambia(M, "stMul * (mag > .1 ? .45 + .55 * mag : 0);", "stMul * (mag > .1 ? .45 + .55 * mag : 0));")
cambia(M, "  player.hp -= amount; dmgFlash = 1; A.hurt();", "  player.hp -= amount; dmgFlash = 1; A.hurt(); PJ?.golpe();")
tras(M, "const pAxe = C.makeTool('axe'), pHammer = C.makeTool('hammer');", " if (PJ) for (const x of [pAxe, pHammer]) x.children.forEach(m => m.visible = false);")
cambia(M, "window.GAME = { gait:", "window.GAME = { PJ, GE, CZ, gait:")

# ---------- gente del refugio, del Bastión y saqueadores
tras(Z, "import * as GE from './gente.js';\n", "import { viste } from './vecinos.js';\n")
cambia(Z, "    return { obj: g, model: h.root, mixer: mx, acts: mx.acts, bones: gameBones(h), human: h };\n", "    return viste({ obj: g, model: h.root, mixer: mx, acts: mx.acts, bones: gameBones(h), human: h }, def);\n")
cambia('js/human.js', "export function disposeHuman(h) { if (!h) return; ", "export function disposeHuman(h) { if (!h) return; h.cu?.dispose(); ")
K = 'js/citizens.js'
tras(K, "import { makeHuman } from './zombies.js';\n", "import { vecino } from './vecinos.js';\n")
cambia(K, "makeHuman({ look: def.look })", "makeHuman({ look: def.look, id: def.id, kid: def.kid })")
cambia(K, "    if (dp < 80) s.mixer.update(dt); }\n", "    if (s.cu) vecino(s, dt); else if (dp < 80) s.mixer.update(dt); }\n")
L = 'js/colony.js'
tras(L, "import { disposeHuman } from './human.js';\n", "import { aldeano } from './vecinos.js';\n")
cambia(L, "s.mode === 'chop' || s.mode === 'build'); } else s.tool.visible = false;\n", "s.mode === 'chop' || s.mode === 'build'); if (s.cu) aldeano(s, dt); } else s.tool.visible = false;\n")
X = 'js/raiders.js'
tras(X, "import { disposeHuman } from './human.js';\n", "import * as VE from './vecinos.js';\n")
cambia(X, "scene.remove(r.gun); disposeHuman(r.human);", "scene.remove(r.gun); if (r.cu) VE.quita(r); disposeHuman(r.human);")
cambia(X, "  A.npcShot(p); noise(p, 60);\n", "  A.npcShot(p); noise(p, 60); VE.dispara(r);\n")
cambia(X, "  r.hp -= head ? 999 : amount * .85;", "  VE.duele(r); r.hp -= head ? 999 : amount * .85;")
cambia(X, "      r.dead += dt; const k = Math.min(1, r.dead / .55); r.obj.rotation.set(0, r.fall + Math.PI, 0); r.model.rotation.x = -k * Math.PI / 2; r.model.position.y = .15 * k;\n      if (r.dead < 1) {", "      r.dead += dt; const k = Math.min(1, r.dead / .55); if (r.cu) VE.cae(r, dt, scene); else { r.obj.rotation.set(0, r.fall + Math.PI, 0); r.model.rotation.x = -k * Math.PI / 2; r.model.position.y = .15 * k; }\n      if (r.dead < 1 && !r.cu) {")
cambia(X, "    if (r.bones.rh) { const h = wp(r.bones.rh);", "    if (r.cu) VE.saqueador(r, dt, aim, pp); else if (r.bones.rh) { const h = wp(r.bones.rh);")
# ---------- ropa y pinturas de la tienda
cambia(M, "  if (!OUTFIT[id] || key === outfitNow) return; outfitNow = key;\n", "  if (!OUTFIT[id] || key === outfitNow) return; outfitNow = key; PJ?.viste(id, [...SHOP.SHOP.acc]);\n")
cambia(M, "  if (OUTFIT[id] || ACCX[id]) { const h =", "  if ((OUTFIT[id] || ACCX[id]) && GE.GE.listo) { const h = RO.cuerpo(GE.GE.sexo, ACCX[id] ? 'mateo' : id, ACCX[id] ? [id] : []); h.setLod(0); h.base({ [h.set + '.idle']: 1 }, .1); h.avanza(.1); h.pose(); h.root.rotation.y = -.55; sc.add(h.root); cam.position.set(.35, 1.2, 3.6); cam.lookAt(0, .93, 0); done = () => h.dispose(); }\n  else if (OUTFIT[id] || ACCX[id]) { const h =")
cambia(M, "function setSkin(id) {\n", "function setSkin(id) {\n  if (GE.GE.listo) { RO.pintaArmas(gunMesh, id); return; }\n")
tras(M, "import { ponJugador } from './jugador.js';\n", "import * as RO from './ropa.js';\n")
# ---------- escena final
cambia('js/cine.js', "      if (k.z.bones.la) {", "      GE.cuelgaZ(k.z); if (k.z.bones.la) {")
tras('js/cine.js', "import * as THREE from 'three';\n", "import * as GE from './gente.js';\n")
