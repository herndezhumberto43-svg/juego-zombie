extends "res://taller/fuera.gd"
# pruebas del refugio: escombros, leña, fogata, cerca, bodega, mesa de trabajo, vecinos, platicar, hordas, dormir y guardar
var K: Colonia
func prep() -> void: F = F.replace("pel_", "ref_"); K = j.colonia
func nada() -> void: pass
func en(x: float, z: float, g := 0.0, incl := -6.0) -> void: j.ve(K.plaza.o.x + x, K.plaza.o.y + z, g, incl); yo.vy = 0.0; await esp(.1) # lugar medido desde la fogata
func voltea(x: float, z: float) -> void: var d := K.plaza.o + Vector2(x, z) - Vector2(yo.p.x, yo.p.z); yo.cy = atan2(-d.x, -d.y)
func haz(t: String, tope := 9.0) -> bool: # comprueba el letrero, lo usa y espera a que termine
	var l: String = j.letrero(); if not l.begins_with(t): ok("letrero «%s», esperaba «%s»" % [l, t], false); return false
	await pica(h.b_usar); var s := 0.0
	while yo.tarea and s < tope: await get_tree().process_frame; s += 1.0 / 30
	return true
func hora(x: float) -> void: j.tiempo.min_ = floorf(j.tiempo.min_ / 1440.0) * 1440.0 + x * 60.0; K.minuto = j.tiempo.min_; j.tiempo._pinta(true)
func limpia() -> void: # deja la plaza lista: sin escombros ni infectados, con fogata y cerca
	for z in j.zombies.zs.duplicate(): j.zombies.quita(z)
	for i in Plaza.ESCOMBROS.size(): if K.plaza.hay_escombro(i): K.plaza.quita_escombro(i)
	K.etapa = 3; K.fuego = true; K.prendio = true; K.lumbre = 1000.0; K.cerca = [true, true, true, true]; K.pila = 9; K.mundo_al_dia()
func parte1() -> void: # de la plaza con escombros a la zona segura, jugando
	prep(); await en(3, 9); await esp(.5); ok("hay %d escombros y %d infectados en la plaza" % [K.escombros(), K.zombis()], K.escombros() == 6 and K.zombis() == 5); await foto("a_inicio")
	yo.inmune = 999.0; for z in j.zombies.zs.duplicate(): j.zombies.mata(z, 0.0)
	for i in 6:
		var e: Vector2 = Plaza.ESCOMBROS[i]; var d := Vector2(0, 2.4); await en(e.x + d.x, e.y + d.y); voltea(e.x, e.y); await esp(.1); if i == 0: pica(h.b_usar); await esp(1.4); await foto("a_cava"); while yo.tarea: await get_tree().process_frame
		else: await haz("Retirar escombros")
	ok("sin escombros, etapa %d, leña %d" % [K.etapa, K.lena], K.escombros() == 0 and K.etapa == 1 and K.lena == 6); await en(0, 1.9); voltea(0, 0); await esp(.1); ok("«%s»" % j.letrero(), j.letrero() == "Encender la fogata (3 de leña)"); pica(h.b_usar); await esp(1.6); await foto("a_prende"); while yo.tarea: await get_tree().process_frame
	ok("fogata encendida, etapa %d, leña %d, dura %.0f h" % [K.etapa, K.lena, K.lumbre / 60.0], K.fuego and K.etapa == 2 and K.lena == 3 and K.lumbre > 700.0); await en(3.4, 4.4); voltea(0, 0); await esp(.8); await foto("a_fogata")
func parte2() -> void: # talar y levantar la cerca
	prep(); limpia(); K.etapa = 2; K.cerca = [false, false, false, false]; K.mundo_al_dia(); var a: Plaza.Arbol = null; for o in K.plaza.arboles: if a == null or o.p.distance_to(K.plaza.o) < a.p.distance_to(K.plaza.o): a = o
	ok("%d árboles; el más cercano a %.0f m" % [K.plaza.arboles.size(), a.p.distance_to(K.plaza.o)], K.plaza.arboles.size() > 20); var d := a.p - K.plaza.o; await en(d.x, d.y + 1.3); voltea(d.x, d.y); await esp(.2); ok("«%s»" % j.letrero(), j.letrero().begins_with("Talar el árbol"))
	pica(h.b_usar); await esp(1.32); await foto("b_tala"); while yo.tarea: await get_tree().process_frame
	ok("leña %d" % K.lena, K.lena == 3); await esp(.5); await foto("b_cae"); await esp(3.0); ok("ya no estorba ni se ofrece", a.caido and j.letrero() == ""); await foto("b_tocon")
	for i in 4:
		K.lena = 5; var q: Vector2 = Plaza.HACIA[i] * (Plaza.R - 3.0); await en(q.x, q.y); voltea(q.x * 1.5, q.y * 1.5); await esp(.1); if i == 0: pica(h.b_usar); await esp(1.9); await foto("b_arma"); while yo.tarea: await get_tree().process_frame
		else: await haz("Levantar la cerca del lado " + Plaza.NOMBRE[i])
		ok("lado %s puesto, leña %d" % [Plaza.NOMBRE[i], K.lena], K.cerca[i] and K.lena == 0)
	ok("etapa %d" % K.etapa, K.etapa == 3); await en(12, -34, 0, -8); await esp(.4); await foto("b_cerca"); await en(0, -36, 0, -6); await esp(1.2); await foto("b_reja")
	# la cerca estorba a los lados y deja pasar por la reja
	await en(20, -40, 0); h.palanca = Vector2(0, -1); await esp(3.0); h.palanca = Vector2.ZERO; ok("la cerca estorba (%.1f m)" % (K.plaza.o.y - yo.p.z), K.plaza.o.y - yo.p.z < Plaza.R); ok("sale por la reja", await anda(K.plaza.o + Vector2(0, -38)) and await anda(K.plaza.o + Vector2(0, -52))); await foto("b_fuera")
	ok("y vuelve a entrar", await anda(K.plaza.o + Vector2(0, -38)))
func cerquita(n: String, a := 0.0, d := 2.3, alto := 1.25) -> void: # foto del personaje: a = ángulo desde su frente
	j.pausado = true; var r := yo.rumbo + a; var c := yo.p + Vector3(0, 1.05, 0); await mira(c + Vector3(sin(r) * d, alto - 1.05, cos(r) * d), c, 45.0); await foto(n); j.pausado = false
func parte3() -> void: # cómo trabaja con las manos
	prep(); limpia(); h.raiz.visible = false; await en(8, 12); K.luego_.clear()
	for q: Array in [["tala", 5.5, [.45, .92], [1.05, 1.2, 1.3, 1.42, 1.55]], ["arma", 6.0, [.35, .62], [1.45, 1.62]], ["cava", 3.5, [.3, .85], [1.0, 1.4]]]:
		for t: float in q[3]:
			yo.tarea = null; await esp(.5); var T := Jugador.Tarea.new(); T.k = q[0]; T.dur = q[1]; T.texto = "x"; T.quieto = true; T.mira = Vector2(0, -1); T.fin = Callable(self, "nada"); var s: float = q[2][0]
			while s < T.dur - .1: T.son.append([s, "martillo"]); s += q[2][1]
			yo.tarea = T; await esp(t); await cerquita("c_%s_%d" % [q[0], roundi(t * 100)], .8)
func parte4() -> void: # todo lo que se construye y el grupo completo
	prep(); limpia(); h.raiz.visible = false; for k in Obra.CONS: K.obra.hecho[k] = true
	K.mesa = {"can": 4, "water": 3, "med": 2, "ammo": 60}; for i in Gente.LISTA.size(): var u := K.gente.nuevo(Gente.LISTA[i].id, K.plaza.o + Vector2(-5 + i * 1.4, 5)); u.est = "casa"; if not u.nino(): u.carpa = i % 7; K.plaza.pon("carpa%d" % (i % 7), true)
	K.sigue = 8; K.mundo_al_dia(); await en(0, 14, 0, -10); await esp(6.0); var O := Vector3(K.plaza.o.x, 0, K.plaza.o.y); var L := [["d_todo", Vector3(4, 12, 40), Vector3(0, 0, -4)], ["d_fuego", Vector3(3.5, 2.0, 7), Vector3(0, .6, 0)], ["d_torre", Vector3(-24, 2.2, 42), Vector3(-37, 3.4, 37)], ["d_luces", Vector3(30, 2.4, -28), Vector3(36, .8, -37)], ["d_tinaco", Vector3(4, 2, -32), Vector3(0, 1.4, -39)], ["d_catres", Vector3(-14, 2.2, 21), Vector3(-20, .8, 28)], ["d_carpas", Vector3(-12, 2.2, -14), Vector3(-19, .8, -23)], ["d_mesa", Vector3(-6.2, 1.9, -4.6), Vector3(-9, .8, -7)], ["d_provisiones", Vector3(8.2, 2.1, 9), Vector3(6, .7, 6)], ["d_huerto", Vector3(23.5, 2.0, 24.5), Vector3(28, .3, 20)], ["d_pila", Vector3(7.5, 1.6, -1.5), Vector3(5, .4, -4)], ["d_cerca", Vector3(18, 1.9, -36), Vector3(21, 1.0, -44)], ["d_reja", Vector3(-6, 2.0, -37), Vector3(0, 1.1, -44)], ["d_tanque", Vector3(-25, 2.2, -24), Vector3(-30, 1.2, -30)]]
	j.pausado = true
	for q in L: await mira(O + q[1], O + q[2], 58.0); await foto(q[0])
	hora(21.5); j.pausado = false; await en(3, 12, 20, -8); await esp(8.0); j.pausado = true
	for q in [["d_noche", Vector3(6, 3.4, 16), Vector3(0, .8, 0)], ["d_noche2", Vector3(-10, 8, 34), Vector3(4, 0, -10)]]:
		await mira(O + q[1], O + q[2], 58.0); get_viewport().disable_3d = false; for k in 14: await cuadro()
		await foto(q[0])
	j.pausado = false
func parte5() -> void: # los vecinos sentados: dónde están y dónde está su banca
	prep(); limpia(); h.raiz.visible = false; for k in Obra.CONS: K.obra.hecho[k] = true
	K.mundo_al_dia(); hora(21.0); for i in 6: var u := K.gente.nuevo(Gente.LISTA[i].id, K.plaza.o + Vector2(-5 + i * 1.4, 5)); u.est = "casa"
	await en(0, 9, 0, -10)
	for v in 5:
		await esp(4.0); print("--- ", v * 4 + 4, " s")
		for u in K.gente.L: if u.q: var b = u.q.banca; print(u.d.id, " ", u.q.k, " en=", u.q.en, " t=", snappedf(u.q.t, .1), " p=", (u.p - K.plaza.o).snapped(Vector2(.01, .01)), " cuerpo=", u.c.global_position - Vector3(K.plaza.o.x, 0, K.plaza.o.y) if u.c else "", " banca=", (b.p - K.plaza.o) if b else "", " clip=", u.clip, " cadera=", (u.c.punto(0) - Vector3(K.plaza.o.x, 0, K.plaza.o.y)) if u.c else "")
	j.pausado = true; var O := Vector3(K.plaza.o.x, 0, K.plaza.o.y); await mira(O + Vector3(3.5, 2.0, 7), O + Vector3(0, .6, 0), 58.0); get_viewport().disable_3d = false
	for k in 14: await cuadro()
	await foto("e_bancas"); await mira(O + Vector3(-6, 1.3, .2), O + Vector3(-1, .6, 0), 50.0); await foto("e_banca2"); j.pausado = false
func parte6() -> void: # nada encimado en la plaza
	prep(); limpia()
	for k in Obra.CONS: K.obra.hecho[k] = true
	K.plaza.pon("lights", true); K.sigue = 8; K.mundo_al_dia(); for i in 7: K.plaza.pon("carpa%d" % i, true)
	await esp(1.0); var C := []; var O := K.plaza.o; var todas := {}
	for cubo in j.mundo.cubos.values(): for q in cubo: todas[q] = true
	for q in todas: if q.c.distance_to(O) < 41.0 and q.h.length() < 15.0 and q.y1 - q.y0 > .15: C.append(q)
	print("cajas ", C.size()); var dueno := {}
	for k in K.plaza.hay: var P = K.plaza.hay[k]; if P is Plaza.Pieza3: for c in P.cajas: dueno[c] = k
	for a in C.size(): for b in range(a + 1, C.size()):
		var A = C[a]; var B = C[b]; if dueno.get(A, "-") == dueno.get(B, "+") or minf(A.y1, B.y1) <= maxf(A.y0, B.y0): continue
		var choca := true; var d: Vector2 = B.c - A.c
		for e: Vector2 in [A.u, A.v, B.u, B.v]: if absf(d.dot(e)) > absf(A.u.dot(e)) * A.h.x + absf(A.v.dot(e)) * A.h.y + absf(B.u.dot(e)) * B.h.x + absf(B.v.dot(e)) * B.h.y + .25: choca = false
		if choca: print("ENCIMA ", dueno.get(A, "ciudad"), " ", A.c - O, " h", A.h, " tronco=", A.tronco, "  con ", dueno.get(B, "ciudad"), " ", B.c - O, " h", B.h, " tronco=", B.tronco)
	for a in K.plaza.arboles: if a.p.distance_to(O) < 44.0: print("arbol ", (a.p - O).snapped(Vector2(.1, .1)))
	for g in j.ciudad.grupos: for q in g.qs: if Vector2(q.t.origin.x, q.t.origin.z).distance_to(O) < 43.0 and q.casa < 0: print("puesto ", j.ciudad.ids[q.id], " ", Vector2(q.t.origin.x, q.t.origin.z).snapped(Vector2(.1, .1)) - O)
func opcion(t: String) -> Control: # un renglón de la ventana de platicar
	for b in h.botones: if b.is_visible_in_tree() and String(b.d.get("label", "")).begins_with(t): return b
	return null
func elige(t: String) -> void: # lo busca deslizando la lista si hace falta
	var C: Charla = h.charla; var b := opcion(t); if b == null: ok("opción «%s»" % t, false); return
	C.lista.y = clampf(b.position.y + b.size.y * .5 - C.lista.size.y * .5, 0.0, maxf(0.0, C.lista.alto - C.lista.size.y)); C.lista.ajusta(); await esp(.1); await pica(b, .15)
func vecinos(n: int, r := 8.0) -> void:
	for i in n: var u := K.gente.nuevo(Gente.LISTA[i].id, K.plaza.o + Vector2.from_angle(i * .9 + .5) * r); u.est = "casa"; if not u.nino(): u.carpa = i % 7; K.plaza.pon("carpa%d" % (i % 7), true)
	K.sigue = n; K.llegada = INF; K.evento_en = INF; K.horda_en = INF; K.mundo_al_dia()
func parte7() -> void: # el primer rescate, completo
	prep(); limpia(); K.evento_en = INF; await en(0, 20); K.llegada = 0.0; await esp(1.2); var u := K.pendiente; ok("piden ayuda: «%s»" % h.toast.t, u != null and h.toast.t.begins_with("RADIO · Aquí Raúl")); if u == null: return
	var D := u.p.distance_to(K.plaza.o); ok("está a %.0f m, en %s" % [D, u.p], D > 165 and D < 315); await esp(.6); await foto("g_aviso")
	await j.cerca(Vector3(u.p.x, 0, u.p.y), 40.0); j.ve(u.p.x, u.p.y + 9.0, 0, -6); await esp(2.0); var n: int = j.zombies.zs.filter(func(z): return z.p.distance_to(u.p) < 30.0).size(); ok("lo rodean %d infectados" % n, n >= 2); yo.inmune = 999.0; await foto("g_espera")
	for z in j.zombies.zs.duplicate(): j.zombies.mata(z, 0.0)
	j.ve(u.p.x, u.p.y + 1.8, 0, -6); await esp(.3); ok("«%s»" % j.letrero(), j.letrero() == "Hablar con Raúl"); await pica(h.b_usar); await esp(.5); ok("te sigue: «%s»" % h.toast.t, u.est == "sigue"); await foto("g_sigue")
	yo.cy = PI; h.palanca = Vector2(0, -1); yo.b_corre = true; await esp(6.0); h.palanca = Vector2.ZERO; yo.b_corre = false; await esp(1.5); ok("camina contigo (a %.1f m)" % u.p.distance_to(Vector2(yo.p.x, yo.p.z)), u.p.distance_to(Vector2(yo.p.x, yo.p.z)) < 9.0); await foto("g_camina")
	await en(0, -49, 180); u.p = K.plaza.o + Vector2(1, -51); await esp(.2); ok("entra con él a la plaza", await anda(K.plaza.o + Vector2(0, -30), 20.0)); await esp(2.5); ok("se queda en el refugio: «%s»" % h.toast.t, u.est == "casa" and K.sigue == 1 and K.pendiente == null and h.toast.t.begins_with("Raúl: \"Gracias")); await foto("g_llega")
	await esp(10.5); ok("te da un rifle", yo.tuyas.has("rifle")); ok("el próximo llega después (%.1f días)" % ((K.llegada - j.tiempo.min_) / 1440.0), K.llegada - j.tiempo.min_ > 1.5 * 1440.0)
func parte8() -> void: # platicar, expediciones, mesa de trabajo, bodega y decisiones
	prep(); limpia(); vecinos(5); yo.bolsa = {"can": 2, "water": 1}; await en(0, 12); await esp(1.0); var r := K.gente.hay("raul"); var a := K.gente.hay("ana"); var t := K.gente.hay("tomas")
	var junto_a := func(u: Gente.Uno) -> void: j.ve(u.p.x, u.p.y + 1.4, 0, -6); yo.vy = 0.0
	junto_a.call(r); await esp(.15); ok("«%s»" % j.letrero(), j.letrero().begins_with("Hablar con ")); K.platica(r); await esp(.4); await foto("h_raul"); var b0: int = yo.balas.values().reduce(func(x, y): return x + y); await elige("Pedir munición"); var b1: int = yo.balas.values().reduce(func(x, y): return x + y)
	ok("Raúl da balas (+%d): «%s»" % [b1 - b0, h.charla.dicho], b1 > b0); ok("y ya no da más por un rato", opcion("Pedir munición").nada); await elige("Conocer su historia"); ok("cuenta: «%s»" % h.charla.dicho.left(40), r.cuento == 1); await elige("Darle una lata"); ok("come: le queda %d, ánimo %.0f" % [yo.tengo("can"), r.animo], yo.tengo("can") == 1 and r.animo > 80); await elige("¿Cómo va todo?"); ok("informa: «%s»" % h.charla.dicho, h.charla.dicho.contains("leña")); await esp(.3); await foto("h_raul2")
	await elige("Mandar a buscar"); await esp(.5); ok("sale a buscar", r.est == "fuera" and not h.ocupada() and not j.pausado); await esp(1.5); await foto("h_sale"); r.sale = false; r.oculto = true; j.tiempo.min_ = r.hasta + 1; K.minuto = j.tiempo.min_; await esp(.8); ok("vuelve: «%s»" % h.toast.t, r.est == "casa" and h.toast.t.contains("volvió")); print("mesa ", K.mesa)
	yo.hp = 40.0; K.platica(a); await esp(.3); await elige("Pedir que te cure"); ok("Ana cura", yo.hp == 100.0); await pica(h.botones.filter(func(b): return b.texto == "Hasta luego" and b.is_visible_in_tree())[0], .4); ok("se cierra", not h.ocupada() and not j.pausado)
	K.mesa = {"can": 3, "water": 2, "med": 1, "ammo": 14}; K.mundo_al_dia(); await en(Plaza.TABLA.x, Plaza.TABLA.y + 1.6); a.p = K.plaza.o + Plaza.TABLA + Vector2(-1.8, 1.9); await esp(.2); ok("con Ana al lado: «%s»" % j.letrero(), j.letrero() == "Tomar provisiones (3 latas, 2 de agua, 1 botiquín, 14 balas)"); await pica(h.b_usar); ok("las toma", yo.tengo("can") == 4 and yo.tengo("water") == 3 and K.mesa.can == 0)
	await en(Plaza.MESA.x + .3, Plaza.MESA.y + 1.6); await esp(.2); ok("«%s»" % j.letrero(), j.letrero() == "Usar la mesa de trabajo"); K.bodega = {"metal": 9, "tornillos": 6, "herram": 1, "tela": 5, "cinta": 1}; yo.bolsa = {"metal": 2}; await pica(h.b_usar, .4); await foto("h_mesa"); ok("sin material no deja", opcion("Construir: Generador").nada)
	await elige("Construir: Torre"); ok("torre hecha: %s" % h.charla.dicho, K.obra.hecho.has("tower") and K.guardado("metal") + yo.tengo("metal") == 5 and K.guardado("herram") == 0); await elige("Hacer un botiquín"); ok("botiquín", yo.tengo("med") == 1 and K.guardado("tela") == 3); await esp(.2); await foto("h_mesa2"); await pica(h.botones.filter(func(b): return b.texto == "Cerrar" and b.is_visible_in_tree())[0], .4)
	K.bodega = {"metal": 9, "tornillos": 6, "tela": 5, "can": 7, "water": 6, "med": 4, "cobre": 3, "electro": 2, "gasolina": 1}; K.armero = [{"k": "axe", "d": 80.0}, {"k": "shotgun", "d": 55.0}]; yo.bolsa = {"can": 1}; h.inventario(true); await esp(.5); await foto("h_bodega"); await pica(busca("LLEVAR LO BÁSICO"), .3); ok("lo básico: %s" % yo.bolsa, yo.tengo("can") == 5 and yo.tengo("water") == 5 and K.guardado("can") == 3); await foto("h_bodega2"); h.inventario(false); await esp(.4)
	yo.bolsa = {"metal": 4, "can": 2}; K.bodega = {}; await en(0, -52); await esp(1.0); ok("afuera", not K.adentro); await en(0, -30); await esp(1.0); ok("al llegar guarda solo los materiales: «%s»" % h.toast.t, K.guardado("metal") == 4 and yo.tengo("can") == 2 and yo.tengo("metal") == 0)
	K._extrano(); await esp(.5); await foto("h_decide"); ok("decisión en pantalla", j.pausado and h.ocupada()); var an := t.animo; await pica(h.botones.filter(func(b): return b.texto == "NO ABRIR" and b.is_visible_in_tree())[0], .5); ok("no abrir baja el ánimo (%.0f → %.0f)" % [an, t.animo], t.animo < an and not j.pausado)
func parte9() -> void: # una horda de noche
	prep(); limpia(); vecinos(2); K.obra.hecho["tower"] = true; K.mundo_al_dia(); hora(22.5); K.horda_en = INF; await en(0, 0); await esp(3.0); yo.inmune = 999.0; seed(4); K._ataca(j.tiempo.min_, K.yo2()); var L: Array = j.zombies.zs.filter(func(z): return z.horda); ok("llega la horda: %d infectados, «%s»" % [L.size(), h.toast.t], L.size() >= 7); await foto("i_radio")
	var s := 0.0; var toca_ := -1.0
	while s < 50.0 and toca_ < 0.0:
		await esp(1.0); s += 1.0; if K.vida.min() < 99.5: toca_ = s
	ok("a los %.0f s le pegan a la cerca: %s" % [toca_, K.vida.map(func(v): return roundi(v))], toca_ > 0.0); var w: int = K.vida.find(K.vida.min()); var d: Vector2 = Plaza.HACIA[w]; var v := K.plaza.o + d * 30.0; j.ve(v.x, v.y, rad_to_deg(atan2(-d.x, -d.y)), -4); await esp(4.0); await foto("i_cerca")
	ok("nadie entra con la cerca en pie", not j.zombies.zs.any(func(z): return K.en_plaza(z.p, -1.0))); var n0: int = j.zombies.zs.filter(func(z): return z.horda).size(); await esp(15.0); ok("Raúl dispara desde la torre: quedaban %d, quedan %d; cerca %s" % [n0, j.zombies.zs.filter(func(z): return z.horda).size(), K.vida.map(func(x): return roundi(x))], true); print("raul ", K.gente.L[0].q.k if K.gente.L[0].q else "-", " arriba=", K.gente.L[0].arriba)
	w = K.vida.find(K.vida.min()); d = Plaza.HACIA[w]; for k in 4: # Raúl pudo acabar con casi todos: llegan cuatro más por ese lado, para que alguien rompa la cerca y entre
		var z: Zombies.Zombi = j.zombies.crea(K.plaza.o + d * 52.0 + d.orthogonal() * (k * 2.0 - 3.0)); z.horda = true; z.asalta = true; z.yaw = atan2(-d.x, -d.y)
	K.vida[w] = .2; s = 0.0
	while s < 12.0 and K.cerca[w]: await esp(.5); s += .5
	ok("se rompe la cerca del lado %s" % Plaza.NOMBRE[w], not K.cerca[w] and K.etapa == 2); s = 0.0
	while s < 15.0 and not j.zombies.zs.any(func(z): return K.en_plaza(z.p, -3.0)): await esp(.5); s += .5
	if s >= 15.0: print("   siguen afuera: ", j.zombies.zs.map(func(z): return [z.horda, (Vector2(z.p.x, z.p.z) - K.plaza.o if z.p is Vector3 else z.p - K.plaza.o), z.hp]))
	ok("entran por ahí (%.0f s)" % s, j.zombies.zs.any(func(z): return K.en_plaza(z.p, -3.0))); await foto("i_entran"); for z in j.zombies.zs.duplicate(): j.zombies.mata(z, 0.0)
	j.tiempo.min_ += 6.0; K.minuto = j.tiempo.min_; await esp(1.5); ok("termina: «%s»" % h.toast.t, not K.horda and K.horda_en > j.tiempo.min_ + 1440.0)
func parte10() -> void: # dormir, caer, guardar y continuar
	prep(); limpia(); vecinos(4); K.obra.hecho = {"beds": true, "tank": true}; K.obra.agua = 2.0; K.bodega = {"metal": 3}; K.armero = [{"k": "bat", "d": 70.0}]; K.mundo_al_dia(); hora(15.0); await en(Plaza.OBRA.beds.x, Plaza.OBRA.beds.y + 3.0); await esp(.3); ok("de día: «%s»" % j.letrero(), j.letrero() == "Catres"); hora(21.5); yo.energia = 20.0; yo.hp = 50.0; await esp(.2); ok("de noche: «%s»" % j.letrero(), j.letrero() == "Dormir hasta la mañana"); await pica(h.b_usar); await esp(3.0); ok("amanece (%.2f h), salud %.0f, energía %.0f" % [j.tiempo.hora(), yo.hp, yo.energia], absf(j.tiempo.hora() - 7.0) < .2 and yo.hp == 75.0 and yo.energia == 100.0); await foto("k_despierta")
	await j.cerca(Vector3(-57, 0, -48), 40.0); j.ve(-60, -40, 0, -6); yo.bolsa = {"can": 3, "metal": 2}; await esp(.3); var P := yo.p; var m0: float = j.tiempo.min_; yo.hp = 0.0; yo.muere("prueba"); await vista(2.4); await esp(3.0); await foto("k_caes"); await pica(busca("DESPERTAR EN EL REFUGIO") if busca("DESPERTAR EN EL REFUGIO") else busca("Despertar en el refugio"), .3); await esp(4.0)
	ok("despierta en la plaza con %.0f de salud, %.1f h después" % [yo.hp, (j.tiempo.min_ - m0) / 60.0], K.aqui() and yo.vivo and absf(yo.hp - 60.0) < 3.0 and j.tiempo.min_ - m0 > 355.0); ok("lo que traía se quedó allá", yo.bolsa.is_empty() and j.cosas.mios.keys().any(func(m): return m.p.distance_to(P) < 3.0 and m.it.get("can", 0) == 3)); await foto("k_vuelves")
	var a: Plaza.Arbol = K.plaza.arboles[3]; K.plaza.tumba(a, Vector2.ZERO, true); K.cerca[1] = false; K.vida[2] = 61.0; K.etapa = 2; K.lena = 7; K.pila = 12; K.mundo_al_dia(); K.gente.L[1].cuento = 2; var D := K.guarda(); var T := j.guardado.datos().duplicate(true) as Dictionary
	j.queue_free(); await get_tree().process_frame; await get_tree().process_frame; j = load("res://juego.tscn").instantiate(); j.set_meta("fijo", true); add_child(j)
	while not j.listo: await get_tree().process_frame
	h = j.hud; yo = j.yo; K = j.colonia; j.pon_zombis(0); get_viewport().disable_3d = true; await esp(.3); var f := FileAccess.open_compressed("user://prueba.dat", FileAccess.WRITE, FileAccess.COMPRESSION_ZSTD); f.store_var(T); f.close(); var R := Guardado.lee("user://prueba.dat"); ok("se lee del archivo", not R.is_empty()); for z in j.zombies.zs.duplicate(): j.zombies.quita(z)
	j.guardado.pon(R); await j.cerca(yo.p); await esp(.5); var E := K.guarda(); var igual := true
	for k in D:
		if not k in ["lumbre", "gente", "habla", "obra"] and str(D[k]) != str(E[k]): igual = false; print("distinto ", k, ": ", D[k], " / ", E[k])
	ok("todo vuelve igual", igual); ok("los vecinos: %s" % [K.gente.L.map(func(u): return u.d.n)], K.gente.L.size() == 4 and K.gente.L[1].cuento == 2); ok("el árbol sigue talado", K.plaza.arboles[3].caido); ok("construido: %s" % [K.obra.hecho.keys()], K.obra.hecho.has("beds") and K.plaza.hay.has("beds")); await foto("k_sigue")
func cuenta(n: String) -> void: # lo que le cuesta a la tarjeta gráfica esta vista
	get_viewport().disable_3d = false
	for k in 14: await cuadro()
	print("DIBUJOS ", n, " ", RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_DRAW_CALLS_IN_FRAME), " triángulos ", RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_PRIMITIVES_IN_FRAME)); await foto(n)
func parte11() -> void: # todo lleno: cuánto pesa y si los textos caben
	prep(); limpia()
	for k in Obra.CONS: K.obra.hecho[k] = true
	vecinos(8, 7.0); K.mesa = {"can": 4, "water": 3, "med": 2, "ammo": 60}; K.mundo_al_dia(); await en(0, 16, 0, -6); await esp(5.0); await cuenta("l_norte"); j.ve(yo.p.x, yo.p.z, 180, -6); await cuenta("l_sur"); await en(-38, -38, 225, -4); await cuenta("l_esquina")
	K.cerca = [true, true, false, true]; K.vida = [64.0, 32.0, 0.0, 88.0]; K.lumbre = 90.0; K.etapa = 2; K.lena = 11; K.gente.L[0].est = "fuera"; K.gente.L[3].est = "fuera"; K.gente.L[0].hasta = 1e9; K.gente.L[3].hasta = 1e9; K.horda = true; K.horda_fin = 1e9; K.horda_en = j.tiempo.min_; hora(23.0); await en(0, 16, 0, -6); await esp(5.0); await cuenta("l_noche")
	await pica(h.b_mapa); await esp(.4); await foto("l_mapa")
func parte12() -> void: # qué parte del refugio pesa más: se esconde una cosa a la vez
	prep(); limpia(); await en(0, 16, 0, -6); await esp(3.0); await cuenta("m_cerca"); K.cerca = [false, false, false, false]; K.mundo_al_dia(); await esp(.3); await cuenta("m_sin_cerca"); K.cerca = [true, true, true, true]
	for k in Obra.CONS: K.obra.hecho[k] = true
	K.mundo_al_dia(); await esp(.3); await cuenta("m_obras"); K.obra.hecho = {}; K.mundo_al_dia()
	for i in 7: K.plaza.pon("carpa%d" % i, true)
	await esp(.3); await cuenta("m_carpas"); K.mesa = {"can": 4, "water": 3, "med": 2, "ammo": 60}; K.mundo_al_dia(); await esp(.3); await cuenta("m_mesa"); vecinos(8, 7.0); await esp(5.0); await cuenta("m_vecinos"); K.gente.visible = false; await cuenta("m_sin_vecinos")
	K.plaza.visible = false; await cuenta("m_sin_plaza"); yo.pj.visible = false; await cuenta("m_sin_yo")
