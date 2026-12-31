# ---------- leña que se toma y no se atraviesa, y hierba fuera de casas y edificios
Y = 'js/colony.js'
# pila del refugio: choca mientras tenga troncos (del tamaño de lo que se ve) y la fogata tampoco se pisa
cambia(W, "    SZ.setWood = n => { im.count = Math.min(24, Math.max(0, n * 2)); }; }", """    let caja = null, cv = 0; SZ.setWood = n => { const c = im.count = Math.min(24, Math.max(0, n * 2)), f = Math.ceil(c / 6), k = f * 10 + Math.min(6, c); if (k === cv) return; cv = k; if (caja !== null) removeBox(caja);
      caja = c ? addBoxDyn(SZ.woodpile.x - .68, SZ.woodpile.x + .68, SZ.woodpile.z - 1.23, SZ.woodpile.z - .95 + (Math.min(6, c) - 1) * .23, Math.max(.6, .24 + (f - 1) * .21)) : null; }; }""")
cambia(W, "addBox(x - .9, x + .9, z - .9, z + .9, .35);", "addBox(x - .8, x + .8, z - .8, z + .8, .7);")
# tomar siempre que quepa; si ya traes leña y también hay en la pila, se elige. Las cantidades se calculan al momento (un doble toque ya no descuadra la cuenta)
s = leer(Y); a = s.index("  // tomar leña de la pila (si no traes nada encima)\n"); b = s.index("  // provisiones que trajeron los que salieron a buscar\n")
cambia(Y, s[a:b], """  // pila de leña del refugio
  if ((C.pile > 0 || C.lit && C.wood > 0) && Math.hypot(Math.max(0, Math.abs(p.x - SZ.woodpile.x) - .7), Math.max(0, Math.abs(p.z - SZ.woodpile.z + .55) - .7)) < 1.4) { const m = menuPila(); return m.opts.length > 1 ? { label: `Pila de leña (${C.pile})`, now: () => api.talk(menuPila) } : { label: m.opts[0].una, now: m.opts[0].act }; }
  // leña apilada junto a las cabañas
  const lc = T.lenaCerca(p); if (lc) return C.wood >= WOOD_MAX ? { label: 'Ya no puedes cargar más leña', info: `Llevas ${C.wood} de leña: úsala o déjala en la pila.` } : { label: `Tomar leña (+${Math.min(lc.n, WOOD_MAX - C.wood)})`, now: () => { const n = Math.min(lc.n, WOOD_MAX - C.wood); if (n <= 0 || !lc.toma(n)) return; C.wood += n; A.pickup(); api.toast(`+${n} de leña (llevas ${C.wood})`); checkStage(); } };
""")
antes(Y, "function lightFire(cost) {\n", """const cabe = () => Math.max(0, Math.min(C.pile, WOOD_MAX - C.wood));
function menuPila() {
  const opts = [], n = cabe();
  if (n) opts.push({ label: `Tomar ${n} de leña`, una: `Tomar leña de la pila (${n})`, close: true, act: () => { const k = cabe(); if (!k) return; C.pile -= k; C.wood += k; SZ.setWood(C.pile); A.pickup(); api.toast(`Tomaste ${k} de leña. En la pila quedan ${C.pile}.`); } });
  if (C.wood) opts.push({ label: `Dejar mis ${C.wood} de leña`, una: `Dejar tu leña en la pila (${C.wood})`, close: true, act: () => { const k = C.wood; if (!k) return; C.pile += k; C.wood = 0; SZ.setWood(C.pile); A.pickup(); api.toast(`Dejaste ${k} de leña. En la pila hay ${C.pile}.`); } });
  if (!opts.length) opts.push({ label: 'Ya no puedes cargar más leña', una: 'Ya no puedes cargar más leña', close: true, act: () => {} });
  return { name: 'Pila de leña', role: `Hay ${C.pile} · llevas ${C.wood} de ${WOOD_MAX}`, line: '¿Qué quieres hacer?', opts, bye: 'Cerrar' };
}
""")
s = leer(Y); assert s.count("x: SZ.woodpile.x - 1, z: SZ.woodpile.z") == 1; cambia(Y, "x: SZ.woodpile.x - 1, z: SZ.woodpile.z", "x: SZ.woodpile.x - 1.15, z: SZ.woodpile.z - .5")
# cabañas: la leña queda bien apilada contra la pared, choca y se puede tomar una vez (se guarda con la partida)
s = leer(T); a = s.index("    { const [wx, wz] = P(-5.3, -1), wy = heightAt(wx, wz); for (let r2 = 0;"); b = s.index("\n", a)
cambia(T, s[a:b], "    lena(ch, P, k.rs);")
antes(T, "const LUG = {", """// leña apilada: 18 troncos en tres hileras; se toma una sola vez
const LENAS = new Set();
function lena(ch, P, rs) {
  const [x, z] = P(-5, -1.1), key = 'L:' + Math.round(x) + ',' + Math.round(z); if (TREES.chopped.has(key)) return; const y = heightAt(x, z), L = [];
  for (let f = 0; f < 3; f++) for (let c = 0; c < 7 - f; c++) { const [lx, lz] = P(-5 + (MU.az(x + c, z, f) - .5) * .1, -1.97 + c * .29 + f * .145), r = .125 + MU.az(x, z + c, f) * .025; L.push(add(ch, new THREE.CylinderGeometry(r, r, 1 + MU.az(x + f, z + c) * .12, 9).rotateY(c * 1.7).rotateZ(Math.PI / 2), M.fence, lx, y + .13 + f * .245, lz, rs, true)); }
  const g = Math.abs(Math.cos(rs)) > .5, w = g ? .56 : 1.05, d = g ? 1.05 : .56, b = addBoxDyn(x - w, x + w, z - d, z + d, y + .78, y - 1); ch.boxes.push(b);
  const o = { x, z, w, d, n: 6, ch, toma(n) { if (!LENAS.has(o)) return false; o.n -= n; if (o.n > 0) { L.forEach((m, i) => { m.visible = i < Math.ceil(L.length * o.n / 6); }); return true; } LENAS.delete(o); for (const m of L) m.visible = false; const i = ch.boxes.indexOf(b); if (i >= 0) ch.boxes.splice(i, 1); removeBox(b); TREES.chopped.add(key); return true; } }; LENAS.add(o);
}
export function lenaCerca(p) { for (const o of LENAS) if (Math.hypot(Math.max(0, Math.abs(p.x - o.x) - o.w), Math.max(0, Math.abs(p.z - o.z) - o.d)) < 1.2) return o; return null; }
""")
tras(T, "function disposeChunk(ch) {\n", "  for (const o of LENAS) if (o.ch === ch) LENAS.delete(o);\n")
# troncos para sentarse junto a las fogatas del campo: ya no se atraviesan
cambia(T, "M.fence, lx, heightAt(lx, lz) + .22, lz, -a, false); } }", "M.fence, lx, heightAt(lx, lz) + .22, lz, -a, false); obox(ch, lx, lz, -a + Math.PI / 2, 1.4, .44, heightAt(lx, lz) + .5, heightAt(lx, lz) - 1); } }")
cambia(T, "M.fence, lx, ly + .24, lz, -a + Math.PI / 2, false); }", "M.fence, lx, ly + .24, lz, -a + Math.PI / 2, false); obox(ch, lx, lz, -a + Math.PI, 1.5, .48, ly + .5, ly - 1); }")
tras(T, "import * as MU from './mundo.js';\n", "import * as RE from './real.js';\n")
# hierba: ninguna mata dentro de la planta de una construcción, ni del cuadro vecino
antes(T, "const LUG = {", """// quita la hierba que quedó dentro de una construcción (se arman después que la hierba)
function despeja(ch) {
  const x0 = ch.cx * CH, z0 = ch.cz * CH, L = MU.huellasEn(x0 - 4, x0 + CH + 4, z0 - 4, z0 + CH + 4); if (!L.length) return;
  for (const h of ch.hierba || []) { if (!h.im) { h.L = h.L.filter(m => { if (!MU.pisaMata(L, m.m, m.b)) return true; RE.quita(m.h); return false; }); continue; } let n = 0; h.L.forEach((q, i) => { if (q && MU.lejos(L, q[0], q[1]) < .55) { h.im.setMatrixAt(i, _zero); h.L[i] = null; n++; } }); if (n) h.im.instanceMatrix.needsUpdate = true; }
}
""")
cambia(T, "  inst(TG.weed, weedMat, weed.map(w => w.m), false, ch.grp, wc);\n", "  ch.hierba = []; { const im = inst(TG.weed, weedMat, weed.map(w => w.m), false, ch.grp, wc); if (im) ch.hierba.push({ im, L: weed.slice() }); }\n")
cambia(T, "  instR(CA.rocas, TG.rock,", "  if (ch.grp.userData.matas) ch.hierba.push({ L: ch.grp.userData.matas });\n  instR(CA.rocas, TG.rock,")
cambia(T, "  scene.add(ch.grp); return ch;\n}\nfunction disposeChunk(ch) {", "  despejaCerca(ch); scene.add(ch.grp); return ch;\n}\nfunction despejaCerca(ch) { despeja(ch); for (const c of chunks.values()) if (c !== ch && Math.abs(c.cx - ch.cx) < 2 && Math.abs(c.cz - ch.cz) < 2) despeja(c); }\nfunction disposeChunk(ch) {")
# los cuadros de Nueva Aurora se arman por partes: al terminar también se limpian
cambia(T, "ch.job = MT.job(ch, x0, z0);", "{ const j = MT.job(ch, x0, z0); ch.job = j && (function* () { yield* j; despejaCerca(ch); })(); }")
tras(T, "function hollow(ch, cx, cz, w, d, h, y, mat, doors, opt = {}) {\n", "  MU.huella(cx, cz, 0, w / 2 + .3, d / 2 + .3);\n")
s = leer(T); a = s.index("  // base de piedra/concreto (pisable)\n"); cambia(T, "  // base de piedra/concreto (pisable)\n", "  MU.huella(cx, cz, 0, W / 2 + .3, D / 2 + .3); if (pd) { const [ux, uz] = P(0, d / 2 + pd / 2); MU.huella(ux, uz, 0, (swap ? pd : w) / 2 + .2, (swap ? w : pd) / 2 + .2); }\n  // base de piedra/concreto (pisable)\n")
tras('js/en.js', "export const EN = {\n", '''"Pila de leña ({})": "Firewood pile ({})",
"Pila de leña": "Firewood pile",
"Tomar {} de leña": "Take {} firewood",
"Dejar mis {} de leña": "Leave my {} firewood",
"Hay {} · llevas {} de {}": "{} in the pile · carrying {} of {}",
"¿Qué quieres hacer?": "What do you want to do?",
"Tomar leña (+{})": "Take firewood (+{})",
"+{} de leña (llevas {})": "+{} firewood (carrying {})",
''')
# escalón de entrada de las casas de la colonia
cambia(W, "function house(x, z, ry, locked) { houses.push({ x, z, ry, locked }); }", "function house(x, z, ry, locked) { houses.push({ x, z, ry, locked }); MU.huella(x + Math.sin(ry) * 7.6, z + Math.cos(ry) * 7.6, ry, 1.25, .6); }")
# la pila del refugio con la misma madera de las cabañas
cambia(W, "new THREE.InstancedMesh(logG, std(0x6e4e30, .95), 24)", "new THREE.InstancedMesh(logG, PI.viste(std(0x8a7254, .95), { t: 'tabla', m: 1.5, k: .8, bump: .9, acostada: 1 }), 24)")
# escombros: chocan hasta donde llegan las tablas, y al retirarlos se aprovecha una
cambia(W, "const col = dynBoxes([[px - 1.3, px + 1.3, pz - 1.3, pz + 1.3, .9]]);", "const col = dynBoxes([[px - 1.75, px + 1.75, pz - 1.75, pz + 1.75, .9]]);")
cambia(Y, "if (!d.removed && Math.hypot(d.x - p.x, d.z - p.z) < 2.6) return { label: 'Retirar escombros', work: { kind: 'dig', dur: 3.5, done: () => { SZ.removeDebris(i); A.scrape(); checkStage(); } } }; }", "if (!d.removed && Math.hypot(Math.max(0, Math.abs(d.x - p.x) - 1.75), Math.max(0, Math.abs(d.z - p.z) - 1.75)) < 1.1) return { label: 'Retirar escombros', work: { kind: 'dig', dur: 3.5, done: () => { SZ.removeDebris(i); A.scrape(); if (C.wood < WOOD_MAX) { C.wood++; api.toast(`+1 de leña (llevas ${C.wood})`); } checkStage(); } } }; }")
