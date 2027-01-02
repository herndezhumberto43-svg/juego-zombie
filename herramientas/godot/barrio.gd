extends "res://taller/pelea.gd"
# pruebas dentro de la ciudad: banquetas, puertas, escaleras, azoteas, revisar muebles, balas exactas y zombies que entran por ti
func anda(a: Vector2, tope := 12.0, corre := false) -> bool: # camina hasta un punto como lo haría quien juega
	var t := 0.0; yo.b_corre = corre
	while t < tope:
		var d := a - Vector2(yo.p.x, yo.p.z); if d.length() < .35: h.palanca = Vector2.ZERO; return true
		yo.cy = atan2(-d.x, -d.y); h.palanca = Vector2(0, -1); await get_tree().process_frame; t += 1.0 / 30
	h.palanca = Vector2.ZERO; return false
func edificio(i: int) -> Dictionary:
	for e in j.ciudad.dat.edificios: if int(e.id) == i: return e
	return {}
func cuartos(i: int) -> Array: return j.mundo.todos.filter(func(q): return q.casa == i)
func parte1() -> void:
	var M: Mundo = j.mundo; F = F.replace("pel_", "bar_")
	ok("calle 0, banqueta .18, plaza %.3f" % M.base(Vector2(-60, 60)), M.base(Vector2(-60, 0)) == 0.0 and absf(M.base(Vector2(-60, 11)) - .18) < .001)
	await pon(-60, 4, 180); yo.cy = PI; h.palanca = Vector2(0, -1); await esp(3.0); h.palanca = Vector2.ZERO; ok("sube la banqueta caminando (z %.1f, y %.2f)" % [yo.p.z, yo.p.y], yo.p.z > 10.5 and absf(yo.p.y - M.base(Vector2(yo.p.x, yo.p.z))) < .03)
	for id in [26, 63, 0]: await sube_edificio(id)
func sube_edificio(id: int) -> void:
	var C := cuartos(id); var bajo: Mundo.Cuarto = C[0]; var alto: Mundo.Cuarto = C[1]; var e := edificio(id); await j.cerca(Vector3(e.x, 0, e.z)); var g := (bajo.dentro - bajo.fuera).normalized()
	await pon(bajo.fuera.x, bajo.fuera.y, 0); ok("%d (%s): entra por la puerta" % [id, e.tipo], await anda(bajo.dentro) and j.mundo.cuarto(Vector2(yo.p.x, yo.p.z), yo.p.y) == bajo)
	var g1: bool = await anda(alto.pie, 14.0); if not g1: # algún mueble estorba en línea recta: rodea
		for q in [Vector2(e.x, e.z), Vector2(lerpf(bajo.x0, bajo.x1, .25), lerpf(bajo.z0, bajo.z1, .5)), Vector2(lerpf(bajo.x0, bajo.x1, .75), lerpf(bajo.z0, bajo.z1, .5))]: await anda(q, 7.0); g1 = await anda(alto.pie, 9.0); if g1: break
	ok("   llega al pie de la escalera", g1); await pon(alto.pie.x, alto.pie.y, 0); var ok2: bool = await anda(alto.cima, 9.0); ok("   sube al primer piso (y %.2f)" % yo.p.y, ok2 and absf(yo.p.y - 4.6) < .06 and j.mundo.cuarto(Vector2(yo.p.x, yo.p.z), yo.p.y) == alto)
	await anda(Vector2(e.escalerilla.x, e.escalerilla.z), 3.0); ok("   dice «%s»" % j.letrero(), j.letrero() == "Subir a la azotea"); j.usa(); await esp(2.5); ok("   está en la azotea (y %.1f de %.1f)" % [yo.p.y, e.azotea.y], absf(yo.p.y - e.azotea.y) < .35); await esp(.4); var y := yo.p.y; await esp(1.0); ok("   la azotea lo sostiene (y %.2f)" % yo.p.y, absf(yo.p.y - y) < .02); ok("   dice «%s»" % j.letrero(), j.letrero() == "Bajar por la escotilla"); j.usa(); await esp(2.0); ok("   volvió al primer piso (y %.2f)" % yo.p.y, absf(yo.p.y - 4.6) < .06)
	ok("   baja la escalera", await anda(alto.cima, 4.0) and await anda(alto.pie, 9.0) and yo.p.y < .1); ok("   sale a la calle", yo.p.y < .1)
func parte2() -> void: # revisar
	F = F.replace("pel_", "bar_"); var L: Lugares = j.lugares; var hechos := {}; var vacios := 0; var n := 0
	for c in L.celdas: for l: Lugares.Lugar in L.celdas[c]: if Lugares.TIPO.has(l.k) and not hechos.has(l.k): hechos[l.k] = l
	print("tipos de lugar en la ciudad: ", hechos.keys())
	for k in ["fridge", "trunk", "dumpster", "desk", "medcab", "body"]:
		if not hechos.has(k): continue
		var l: Lugares.Lugar = hechos[k]; var libre := Vector2.INF
		for a in 16: var q: Vector2 = Vector2(l.p.x, l.p.z) + Vector2.from_angle(a * TAU / 16) * l.r * .8; if j.mundo.empuja(q, .38, l.p.y).distance_to(q) < .01 and L.cerca(Vector3(q.x, j.mundo.piso(q, l.p.y + .5), q.y)) == l: libre = q; break
		if libre == Vector2.INF: print("   sin lugar libre junto a ", k, " ", l.p); continue
		j.ve(libre.x, libre.y, 0, -3, l.p.y + .5); await esp(.2); var t: String = j.letrero(); j.usa(); var tx := yo.tarea.texto if yo.tarea else ""; await esp(.8); if k in ["fridge", "trunk"]: await j.cerca(yo.p); j.pausado = true; cerca_de(50, 2.6, 1.6, 1.0); await escena("rev_" + k)
		await esp(4.2); ok("%s: «%s» → «%s», %s" % [k, t, tx, h.toast.t], l.ya and yo.tarea == null)
	var l0: Lugares.Lugar = hechos.night; for a in 16: var q := Vector2(l0.p.x, l0.p.z) + Vector2.from_angle(a * TAU / 16) * l0.r * .8; if j.mundo.empuja(q, .38, l0.p.y).distance_to(q) < .01: j.ve(q.x, q.y, 0, -3, l0.p.y + .5); break
	await esp(.2); j.usa(); await esp(.5); h.palanca = Vector2(0, -1); await esp(.3); h.palanca = Vector2.ZERO; ok("moverse interrumpe la búsqueda", yo.tarea == null)
	yo.bolsa = {"metal": 30}; var tot := {}; for i in 400: for k in Lugares.saca("trunk"): tot[k] = tot.get(k, 0) + 1
	print("400 cajuelas: ", tot); ok("salen cosas variadas", tot.size() >= 8)
func parte3() -> void: # zombies que entran por ti y suben
	var C := cuartos(63); var bajo: Mundo.Cuarto = C[0]; var alto: Mundo.Cuarto = C[1]; var e := edificio(63); await j.cerca(Vector3(e.x, 0, e.z))
	j.ve(bajo.dentro.x, bajo.dentro.y, 0, -3); var adentro := bajo.fuera + (bajo.dentro - bajo.fuera) * 2.2; j.ve(adentro.x, adentro.y, 0, -3); await esp(.1); yo.inmune = 999.0
	var z: Zombies.Zombi = j.zombies.crea(j.mundo.empuja(bajo.fuera + (bajo.fuera - bajo.dentro).normalized() * 9.0 + Vector2(3, 3), .4)); z.corre = true; z.sigue = true; var t := 0.0
	while t < 25.0 and j.mundo.cuarto(z.p, z.y) != bajo: await esp(.2); t += .2
	ok("entra por la puerta (%.1f s)" % t, j.mundo.cuarto(z.p, z.y) == bajo); t = 0.0
	while t < 14.0 and z.p.distance_to(Vector2(yo.p.x, yo.p.z)) > 1.3: await esp(.2); t += .2
	ok("llega hasta ti (%.1f s, a %.1f m)" % [t, z.p.distance_to(Vector2(yo.p.x, yo.p.z))], z.p.distance_to(Vector2(yo.p.x, yo.p.z)) <= 1.3)
	j.ve(alto.cima.x, alto.cima.y, 0, -3, 5.0); var q := Vector2(e.x, e.z) + Vector2(1.5, 1.5); j.ve(q.x, q.y, 0, -3, 5.0); await esp(.1); ok("estás arriba (y %.2f)" % yo.p.y, absf(yo.p.y - 4.6) < .1); t = 0.0
	while t < 40.0 and absf(z.y - 4.6) > .2: await esp(.2); t += .2
	ok("sube la escalera tras de ti (%.1f s, y %.2f)" % [t, z.y], absf(z.y - 4.6) < .2); t = 0.0
	while t < 14.0 and z.p.distance_to(Vector2(yo.p.x, yo.p.z)) > 1.3: await esp(.2); t += .2
	ok("te alcanza arriba (a %.1f m)" % z.p.distance_to(Vector2(yo.p.x, yo.p.z)), z.p.distance_to(Vector2(yo.p.x, yo.p.z)) <= 1.3)
	yo.lleva_a(Vector3(e.azotea.x, e.azotea.y, e.azotea.z)); await esp(1.0); ok("en la azotea te deja de seguir", not z.sigue)
	yo.lleva_a(Vector3(-57, 0, 68)); j.pon_zombis(25); await esp(.3); var ds: Array = j.zombies.zs.map(func(x): return roundi(x.p.distance_to(Vector2(yo.p.x, yo.p.z)))); print("distancias: ", ds); ok("25 zombies libres de paredes", j.zombies.zs.all(func(x): return not j.mundo.dentro(Vector3(x.p.x, x.y + .8, x.p.y), .1)))
	yo.lleva_a(Vector3(200, 0, 200)); yo.inmune = 99.0; await esp(3.0); var sueltos: Array = j.zombies.zs.filter(func(x): return not x.fijo); ds = sueltos.map(func(x): return roundi(x.p.distance_to(Vector2(yo.p.x, yo.p.z)))); print("al irte lejos: ", ds); ok("los %d de lejos reaparecen cerca" % ds.size(), ds.size() == 25 and ds.max() < 110); cuida_plaza()
func cuida_plaza() -> void: # los 5 que estorban en la plaza del refugio no se mueven de ahí
	var f: Array = j.zombies.zs.filter(func(x): return x.fijo); ok("los %d de la plaza siguen en la plaza" % f.size(), f.size() == 5 and f.all(func(x): return j.colonia.en_plaza(x.p)))
func parte4() -> void: # balas exactas
	j.ve(-60, 8, 0, -3); await j.cerca(yo.p); var n := 0; var mejor := {}
	for g in j.ciudad.grupos: for q: Ciudad.Puesto in g.qs: if q.cuerpo.is_valid(): n += 1; if j.ciudad.ids[q.id][0] == "v" and (mejor.is_empty() or q.p.distance_to(Vector2(-60, 8)) < mejor.d): mejor = {"q": q, "d": q.p.distance_to(Vector2(-60, 8))}
	var c0: Vector3 = mejor.q.t.origin + Vector3(0, .7, 0); var o0 := Vector3(-60, 1.5, 8); var ve := []
	for w in 4: var rr: Dictionary = yo.superficie(o0, (c0 - o0).normalized(), 0.5, 80.0); ve.append(bool(rr.get("metal", false))); await get_tree().physics_frame
	print("   carro visible para la bala a los 0,1,2,3 pasos de física: ", ve)
	print("cuerpos de modelos cerca: ", n, ", más cercano ", j.ciudad.ids[mejor.q.id], " a ", mejor.d); var c: Vector3 = mejor.q.t.origin + Vector3(0, .7, 0); var o := Vector3(-60, 1.5, 8); await get_tree().physics_frame; var r: Dictionary = yo.superficie(o, (c - o).normalized(), 0.5, 80.0); print(r); ok("la bala pega en el carro y suena a metal", r and r.metal)
	r = yo.superficie(Vector3(-60, 1.5, 8), Vector3(-.3, -.2, 0).normalized(), .5, 80.0); ok("pega en el piso a y %.2f" % r.position.y, r and absf(r.position.y) < .03 and r.normal.y > .9); r = yo.superficie(Vector3(-100, 1.6, 0), Vector3(-.1, .05, -1).normalized(), .5, 150.0); print("pared: ", r); ok("pega en una fachada", r and absf(r.normal.y) < .3)
	var t := Time.get_ticks_usec(); for i in 200: yo.superficie(o, Vector3(randf() - .5, .05, randf() - .5).normalized(), .5, 150.0)
	print("cada bala cuesta %.0f us" % ((Time.get_ticks_usec() - t) / 200.0)); t = Time.get_ticks_usec(); for i in 300: j.ciudad.paso(yo.p)
	print("ciudad.paso %.0f us" % ((Time.get_ticks_usec() - t) / 300.0)); t = Time.get_ticks_usec(); for i in 300: j.cosas.paso(yo.p); j.letrero()
	print("cosas y letrero %.0f us" % ((Time.get_ticks_usec() - t) / 300.0)); j.pon_zombis(25); t = Time.get_ticks_usec(); for i in 200: j.zombies.paso(.033)
	print("zombies.paso %.0f us" % ((Time.get_ticks_usec() - t) / 200.0)); t = Time.get_ticks_usec(); for i in 200: yo.paso(.033)
	print("yo.paso %.0f us" % ((Time.get_ticks_usec() - t) / 200.0)); t = Time.get_ticks_usec(); for i in 200: j.sitio(30.0)
	t = Time.get_ticks_usec(); for i in 5: j.maleza.calcula(Vector2(-300 + i * 9, -270), 1.0)
	print("maleza (en otro hilo) %.0f us, %s" % [(Time.get_ticks_usec() - t) / 5.0, j.maleza.n])
func parte5() -> void: # mapa grande con toques de verdad
	F = F.replace("pel_", "bar_"); await j.cerca(yo.p); var pl: Mapa.Plano = h.mapa.plano; await pica(h.b_mapa, .6); ok("tocar el mapa redondo abre el grande y pausa", h.de_arriba() == h.mapa.p and j.pausado); await vista(.4); await foto("mapa1")
	var q: Vector2 = pl.global_position + pl.size * Vector2(.4, .5); var w := pl.de(q - pl.global_position); toca(0, q, true); arrastra(0, q + Vector2(90, 40), Vector2(90, 40)); ok("un dedo lo mueve igual que el dedo", pl.a(w).distance_to(q + Vector2(90, 40) - pl.global_position) < 1.5)
	var e0 := pl.e; var q2 := q + Vector2(90, 40) + Vector2(200, 0); toca(1, q2, true); arrastra(1, q2 + Vector2(200, 0), Vector2(200, 0)); ok("dos dedos lo acercan (%.2f a %.2f)" % [e0, pl.e], absf(pl.e / e0 - 2.0) < .05); toca(1, q2 + Vector2(200, 0), false); toca(0, q, false); await vista(1.2); ok("al soltar queda dentro de límites", pl.e <= 7.01 and pl.c.distance_to(pl.borde(pl.c, pl.e)) < .5)
	pl.c.x = -2990.0; toca(0, q, true); for i in 30: arrastra(0, q + Vector2(60 * i, 0), Vector2(60, 0)) # cerca de la orilla del mundo, que mide 6 km
	var fuera: float = pl.borde(pl.c, pl.e).x - pl.c.x; toca(0, q, false); await vista(1.6); ok("en la orilla se frena (%.0f m) y regresa" % fuera, fuera > 0.0 and pl.c.distance_to(pl.borde(pl.c, pl.e)) < .5)
	for b in h.mapa.p.get_children(): if b is Interfaz.Boton and b.d.s == "menos": for i in 5: await pica(b, .1)
	await vista(1.2); ok("alejar muestra toda la ciudad (%.2f)" % pl.e, absf(pl.e - pl.e_min()) < .02); await foto("mapa2")
	for b in h.mapa.p.get_children(): if b is Interfaz.Boton and b.d.s == "tu": await pica(b, .1)
	await vista(1.2); ok("volver a donde estás", pl.c.distance_to(pl.borde(Vector2(yo.p.x, yo.p.z), pl.e)) < 1.0); var t0 := Time.get_ticks_msec()
	for b in h.mapa.p.get_children(): if b is Interfaz.Boton and b.d.s == "cerrar": await pica(b, .3)
	ok("cerrar sigue el juego", h.de_arriba() == null and not j.pausado)
func parte6() -> void: # de dónde salen los triángulos en los lugares más cargados
	j.pon_zombis(14); get_viewport().disable_3d = false; j.sol.shadow_enabled = true
	for q in [[-118.0, 20.0, 0.0], [-57.0, 68.0, 0.0], [60.0, -20.0, 0.0], [-20.0, 6.0, 90.0]]:
		await pon(q[0], q[1], q[2]); await j.cerca(Vector3(q[0], 0, q[1])); await esp(.6); var L := PackedStringArray(); var v := []
		for que in ["todo", "sin sombras", "sin objetos", "sin calle", "sin zombies", "sin persona"]:
			match que:
				"sin sombras": j.sol.shadow_enabled = false
				"sin objetos": for r in j.ciudad.partes("objetos"): RenderingServer.instance_set_visible(r, false)
				"sin calle": for r in j.ciudad.partes("calle"): RenderingServer.instance_set_visible(r, false)
				"sin zombies": j.zombies.visible = false
				"sin persona": yo.visible = false
			for i in 4: await get_tree().process_frame
			v.append([RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_PRIMITIVES_IN_FRAME), RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_DRAW_CALLS_IN_FRAME)])
		for i in v.size() - 1: L.append("%s %dk/%d" % [["sombras", "objetos", "calle", "zombies", "persona"][i], (v[i][0] - v[i + 1][0]) / 1000, v[i][1] - v[i + 1][1]])
		print("LUGAR ", q, " total %dk/%d: " % [v[0][0] / 1000, v[0][1]], ", ".join(L), ", resto %dk/%d" % [v[-1][0] / 1000, v[-1][1]])
		j.sol.shadow_enabled = true; j.zombies.visible = true; yo.visible = true; for r in j.ciudad.partes(): RenderingServer.instance_set_visible(r, true)
