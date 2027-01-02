extends "res://taller/barrio.gd"
# pruebas del campo: alturas iguales al original, salir de la ciudad, casas, río, puentes, balas y zombies en lomas
func lleva(x: float, z: float, g := 0.0, y := -99.0) -> void: await j.cerca(Vector3(x, j.mundo.base(Vector2(x, z)), z), 40.0); j.ve(x, z, g, -4.0, y); yo.vy = 0.0; await esp(.1)
func parte1() -> void: # alturas
	F = F.replace("pel_", "fue_"); var d: Dictionary = JSON.parse_string(FileAccess.get_file_as_string("/ruta/al/taller/mapa/datos/k_nombres.json")); var n := 0; var malas := 0; var L := []; var mx := 0.0
	for s in d.S:
		var p := Vector2(s[0], s[1]); if Mundo.es_ciudad(p) or Rect2(-2760, 700, 1260, 2100).has_point(p): continue
		n += 1; var e := absf(j.mundo.base(p) - float(s[2])); mx = maxf(mx, e); L.append(e)
		if e > .35: malas += 1; if e > .8 or malas < 4: print("   ", p, " original ", s[2], " aquí %.2f terreno %.2f camino %.2f" % [j.mundo.base(p), j.afuera.T.alto(p), j.afuera.K.alto(p)])
	L.sort(); ok("%d alturas como el original: %d distintas, la mitad a %.3f, 99%% a %.2f, la mayor %.2f" % [n, malas, L[n / 2], L[n * 99 / 100], mx], malas < n / 200)
	var t := Time.get_ticks_usec(); for i in 20000: j.mundo.base(Vector2(600 + i * .05, 1000))
	print("   20 mil alturas en ", (Time.get_ticks_usec() - t) / 1000.0, " ms")
func parte2() -> void: # de la ciudad al campo por la avenida
	F = F.replace("pel_", "fue_"); var lib := 99.0
	for i in 15:
		var lz := i - 7.0; var bien := true; for k in 120: if j.mundo.empuja(Vector2(345 + k * .6, lz), .4, .05, .45).distance_to(Vector2(345 + k * .6, lz)) > .01: bien = false; break
		if bien: lib = lz; break
	print("   carril libre: ", lib); await lleva(345, lib, -90); var sub := 0.0; var y0 := yo.p.y; yo.cy = -PI / 2; h.palanca = Vector2(0, -1); yo.b_corre = true; var t := 0.0; var ult := yo.p; var atora := 0; var peor := 0; var mant := 0
	while t < 16.0:
		yo.energia = 100.0; var u := Time.get_ticks_usec(); await get_tree().process_frame; mant = Time.get_ticks_usec() - u; if t > .5: peor = maxi(peor, mant)
		t += 1.0 / 30; sub = maxf(sub, absf(yo.p.y - y0)); y0 = yo.p.y; if yo.p.distance_to(ult) < .02: atora += 1
		ult = yo.p
	print("   vel ", yo.vel, " pal ", yo.palanca, " h ", h.palanca, " cy ", yo.cy, " cuesta ", yo.cuesta, " hp ", yo.hp, " vivo ", yo.vivo, " tarea ", yo.tarea, " pausa ", j.pausado, " prueba ", j.prueba, " en ", get_script().resource_path)
	h.palanca = Vector2.ZERO; yo.b_corre = false; ok("sale de la ciudad corriendo (x %.0f, y %.2f; brinco mayor %.2f, atorado %d cuadros, cuadro más lento %.0f ms)" % [yo.p.x, yo.p.y, sub, atora, peor / 1000.0], yo.p.x > 410 and sub < .25 and atora < 3)
	ok("zona «%s», neblina %.4f" % [j.zona, j.amb.fog_density], j.zona == "Afueras"); await foto("salida"); yo.cy = PI / 2; await esp(.3); await foto("ciudad_desde_fuera")
func parte3() -> void: # casa de campo: entrar por la puerta, piso, revisar y salir
	F = F.replace("pel_", "fue_")
	for i in [36, 24, 42]:
		var q: Mundo.Cuarto = null
		for c in j.mundo.todos: if c.casa == 1000 + i: q = c
		await lleva(q.fuera.x, q.fuera.y); var g := (q.dentro - q.fuera).normalized(); ok("%d (%s): entra por la puerta" % [i, q.tipo], await anda(q.dentro) and j.mundo.cuarto(Vector2(yo.p.x, yo.p.z), yo.p.y) == q); yo.cy = atan2(-g.x, -g.y); print("   piso %.3f, cuarto %.3f, terreno %.3f" % [yo.p.y, q.y0, j.afuera.T.alto(Vector2(yo.p.x, yo.p.z))]); await foto("casa%d" % i)
		var l: Lugares.Lugar = null; var n := 0
		for k in j.lugares.celdas: for o in j.lugares.celdas[k]: if j.mundo.cuarto(Vector2(o.p.x, o.p.z), o.p.y) == q: n += 1; l = o
		print("   lugares para revisar: ", n)
		if l: j.ve(l.p.x, l.p.z, 0, -4, l.p.y + .5); var P: Vector2 = j.mundo.empuja(Vector2(l.p.x, l.p.z), .38, yo.p.y); yo.p.x = P.x; yo.p.z = P.y; await esp(.1); ok("     %s: «%s»" % [l.k, j.letrero()], j.letrero() != "")
		j.ve(q.dentro.x, q.dentro.y, 0, -4, q.y0 + .5); ok("     sale", await anda(q.fuera) and j.mundo.cuarto(Vector2(yo.p.x, yo.p.z), yo.p.y) == null)
func parte4() -> void: # río: se camina con el agua a la cintura; puente por arriba y por abajo
	F = F.replace("pel_", "fue_"); var z := 300.0; var x := 1180 + 110 * sin(z / 380) + 35 * sin(z / 120); await lleva(x, z, 20); ok("en el río (y %.2f) dice «%s»" % [yo.p.y, j.letrero()], yo.p.y > -1.35 and yo.p.y < -.6 and j.letrero() == "Beber agua"); h.palanca = Vector2(0, -1); yo.b_corre = true; await esp(1.5); ok("avanza despacio (%.1f m/s)" % yo.hs, yo.hs > .9 and yo.hs < 1.7); yo.postura(2); await esp(.2); ok("no se acuesta en el agua", yo.pie == 0); await foto("rio"); h.palanca = Vector2.ZERO; yo.b_corre = false; yo.agua = 50.0; await esp(.3); j.usa(); await esp(2.6); ok("bebe (sed %.0f)" % yo.agua, yo.agua > 80)
	z = -50.0; x = 1180 + 110 * sin(z / 380) + 35 * sin(z / 120); var zp := 0.0; var b := -99.0
	for i in 60: var y: float = j.afuera.K.alto(Vector2(x, z - 30 + i)); if y > b: b = y; zp = z - 30 + i
	await lleva(x, zp, 90, 5.0); ok("encima del puente (y %.2f, z %.0f)" % [yo.p.y, zp], yo.p.y > 3.2); var y0 := yo.p.y; var br := 0.0; h.palanca = Vector2(0, -1); yo.b_corre = true
	for i in 240: yo.energia = 100.0; yo.cy = PI / 2; await get_tree().process_frame; br = maxf(br, absf(yo.p.y - y0)); y0 = yo.p.y
	h.palanca = Vector2.ZERO; yo.b_corre = false; ok("baja del puente por la carretera (x %.0f de %.0f, y %.2f, brinco %.2f)" % [yo.p.x, x, yo.p.y, br], br < .2 and yo.p.x < x - 30); yo.cy = -PI / 2; await esp(.2); await foto("puente")
	await lleva(x, zp + 14, 0, 0.0); yo.cy = 0.0; h.palanca = Vector2(0, -1); await esp(19.0); h.palanca = Vector2.ZERO; ok("pasa por abajo del puente (z %.0f → %.0f, y %.2f)" % [zp + 14, yo.p.z, yo.p.y], yo.p.z < zp and yo.p.y < 0.0); await foto("bajo_puente")
func parte5() -> void: # loma: caminar, disparar a un tronco y al suelo, zombies inclinados
	F = F.replace("pel_", "fue_"); await lleva(-1500, 300); var C: Campo = j.afuera.C; var b := Vector2.ZERO; var bd := 1e9; var P := Vector2(yo.p.x, yo.p.z)
	for k in j.mundo.cubos: for o in j.mundo.cubos[k]: if o.tronco and o.c.distance_to(P) < bd and o.c.distance_to(P) > 6.0: bd = o.c.distance_to(P); b = o.c
	ok("hay troncos que estorban cerca (%.1f m, %d cajas)" % [bd, j.mundo.n_cajas], bd < 60.0); var g := (b - P).normalized(); j.ve(b.x - g.x * 7, b.y - g.y * 7, 0, -2); yo.cy = atan2(-g.x, -g.y); await esp(.3); yo.cp = .02
	var o0 := yo.p + Vector3(0, 1.4, 0); var r: Dictionary = yo.superficie(o0, Vector3(g.x, 0, g.y), .3, 100.0); ok("la bala pega en el tronco (%.1f m)" % (o0.distance_to(r.position) if r else -1.0), r and absf(o0.distance_to(r.position) - 6.8) < .8); await foto("tronco"); h.palanca = Vector2(0, -1); await esp(6.0); h.palanca = Vector2.ZERO; var q := Vector2(yo.p.x, yo.p.z); ok("el tronco estorba al caminar (a %.2f m)" % q.distance_to(b), q.distance_to(b) > .5)
	await lleva(-900, -1900, 30); ok("monte: y %.0f, zona %s" % [yo.p.y, j.afuera.nombre(Vector2(yo.p.x, yo.p.z))], yo.p.y > 20); r = yo.superficie(yo.p + Vector3(0, 1.5, 0), Vector3(0, -.5, -.866), .3, 60.0); ok("la bala pega en la loma (%s)" % str(r.get("position")), r and absf(r.position.y - j.mundo.base(Vector2(r.position.x, r.position.z))) < .3)
	for i in 4: var z := zombi(5.0 + i * 2.0, (i - 1.5) * 1.6); z.sigue = true; if i > 1: j.zombies.mata(z, 1.0)
	yo.inmune = 99.0; await esp(1.4); await foto("loma"); yo.postura(2); h.palanca = Vector2(0, -1); await esp(1.5); await foto("arrastra"); h.palanca = Vector2.ZERO
func parte6() -> void: # mapa grande de todo el mundo
	F = F.replace("pel_", "fue_"); await pica(h.b_mapa); await vista(.5); ok("se abre", h.abierta(h.mapa.p)); await foto("mapa_a"); var M: Mapa.Plano = h.mapa.plano
	for i in 6: await pica(h.mapa.p.get_children().filter(func(b): return b is Interfaz.Boton)[2], .5)
	await vista(.6); ok("se aleja hasta ver todo (%.3f de %.3f)" % [M.e, M.e_min()], absf(M.e - M.e_min()) < .004); await foto("mapa_b"); await pica(h.mapa.p.get_children().filter(func(b): return b is Interfaz.Boton)[1], .6); await vista(.4); M.c = Vector2(1900, 1700); M.queue_redraw(); await vista(.2); await foto("mapa_c"); M.lleva(.6, Vector2(2400, 1900)); await vista(1.2); await foto("mapa_d")
	await pica(h.mapa.p.get_children().filter(func(b): return b is Interfaz.Boton)[0]); await vista(.5); ok("se cierra y sigue", not h.abierta(h.mapa.p) and not j.pausado); await lleva(1165, 1400, 40); await foto("rio2"); await lleva(-1340, -1352, 60); await foto("lago"); await lleva(2780, 1990, -80); await foto("bahia"); await pica(h.b_mapa); await vista(.5); await foto("mapa_e")
func parte7() -> void: # cuánto se dibuja en cada lugar, mirando a los cuatro lados
	await dibuja([["salida", 420, 4], ["plaza", -105, 640], ["rancho", -1202, 205], ["bosque", -2000, -300], ["sierra", 300, -1800], ["lago", -1335, -1345], ["granja", -617, 1475], ["maiz", 147, 850], ["san_isidro", 2300, 1850], ["bahia", 2780, 1990], ["hospital", 2105, 1440], ["base", 2240, -420], ["aeropuerto", 650, -620], ["puente", 1165, -51], ["desierto", 2000, 2400], ["motel", 1620, 2870], ["embotelladora", 975, -110]])
func parte15() -> void: await dibuja(NA) # lo mismo en Nueva Aurora
const NA := [["avenida", -2070, 1105], ["centro", -2192, 2300], ["parque", -2131, 1400], ["colonia", -2765, 900], ["luminosa", -1826, 2235], ["catedral", -2375, 1640], ["bastión", -2375, 1394], ["estación", -1887, 2235], ["ribera", -2131, 2690], ["entrada", -1480, 1100], ["colonia norte", -2130, 740]]
func dibuja(Q: Array) -> void:
	F = F.replace("pel_", "fue_"); var vp := get_viewport(); vp.disable_3d = false; var pd := 0; var pt := 0
	for q in Q:
		await lleva(q[1], q[2]); var l: String = q[0] + ":"
		for g in 4:
			yo.cy = g * PI / 2; for k in 4: await RenderingServer.frame_post_draw
			var d := vp.get_render_info(Viewport.RENDER_INFO_TYPE_VISIBLE, Viewport.RENDER_INFO_DRAW_CALLS_IN_FRAME); var n := vp.get_render_info(Viewport.RENDER_INFO_TYPE_VISIBLE, Viewport.RENDER_INFO_PRIMITIVES_IN_FRAME) / 1000; l += "  %d/%dk" % [d, n]; pd = maxi(pd, d); pt = maxi(pt, n)
		print("   ", l)
		if q[0] in ["salida", "plaza", "rancho"]: yo.cy = {"salida": PI / 2, "plaza": 0.0, "rancho": -PI / 2}[q[0]]; await vista(.3); await foto("lejos_" + q[0]); vp.disable_3d = false
	ok("lo más pesado: %d dibujos, %d mil triángulos" % [pd, pt], pd < 300 and pt < 270)
func parte8() -> void: # qué pesa en la orilla de la ciudad
	var vp := get_viewport(); vp.disable_3d = false; await lleva(420, 4); yo.cy = PI / 2
	var mide := func() -> Vector2i:
		for k in 4: await RenderingServer.frame_post_draw
		return Vector2i(vp.get_render_info(Viewport.RENDER_INFO_TYPE_VISIBLE, Viewport.RENDER_INFO_DRAW_CALLS_IN_FRAME), vp.get_render_info(Viewport.RENDER_INFO_TYPE_VISIBLE, Viewport.RENDER_INFO_PRIMITIVES_IN_FRAME) / 1000)
	var t: Vector2i = await mide.call(); print("   todo ", t); j.set_process(false)
	for q in [["terreno", j.afuera.T], ["árboles", j.afuera.C], ["matas", j.afuera.Q], ["pasto", j.afuera.H], ["agua", j.afuera.agua], ["caminos", j.afuera.K]]:
		if q[1] is Node3D: q[1].visible = false; var n: Vector2i = await mide.call(); print("   ", q[0], " ", t - n); q[1].visible = true
	var cl := {}
	for z in j.ciudad.fijas: if z.ve: cl.get_or_add("ciudad " + z.cl, []).append(z.inst)
	for c in j.ciudad.cuadros: for z in c.zs: if z.ve and z.inst.is_valid(): cl.get_or_add("ciudad " + z.cl, []).append(z.inst)
	cl["ciudad modelos"] = j.ciudad.partes("objetos"); cl["campo modelos"] = j.afuera.Z.partes("objetos"); cl["campo casas"] = j.afuera.Z.partes("calle")
	for k in cl:
		for r in cl[k]: RenderingServer.instance_set_visible(r, false)
		var n: Vector2i = await mide.call(); print("   ", k, " ", t - n)
		for r in cl[k]: RenderingServer.instance_set_visible(r, true)
	ok("medido", true)
func parte9() -> void: await corre(0, 3)
func parte10() -> void: await corre(3, 5)
func reposa() -> void:
	for k in 500:
		await get_tree().process_frame
		if k > 20 and j.ciudad.leyendo() + j.afuera.leyendo() == 0: break
func corre(de: int, a_: int) -> void: # correr por el campo en tiempo real: que nada llegue tarde ni dé tirones
	Engine.max_fps = 30
	for r in [["hacia una casa", Vector2(803, 480), Vector2(803, 612)], ["salir de la ciudad", Vector2(300, 2), Vector2(520, 2)], ["por el bosque", Vector2(-1900, -500), Vector2(-1900, -280)], ["San Isidro", Vector2(2300, 1560), Vector2(2300, 1800)], ["a la plaza", Vector2(-40, 440), Vector2(-90, 640)], ["entrar a Nueva Aurora", Vector2(-1470, 1100), Vector2(-1690, 1102)], ["por el centro", Vector2(-2192, 2040), Vector2(-2192, 2260)], ["por las colonias", Vector2(-2760, 840), Vector2(-2760, 1020)]].slice(de, a_):
		await lleva(r[1].x, r[1].y); await reposa(); var d: float = r[1].distance_to(r[2]); var s := 0.0; var tarde := 0; var que := {}; var peor := 0.0; var largos := 0; var n := 0; var sum := 0.0; var a := Time.get_ticks_usec(); j.set_process(false)
		while s < d:
			await get_tree().process_frame; var b := Time.get_ticks_usec(); var dt := (b - a) / 1e6; a = b; s += 5.4 * minf(dt, .1); var q: Vector2 = r[1].lerp(r[2], minf(s / d, 1.0)); yo.p = Vector3(q.x, j.mundo.piso(q, j.mundo.base(q) + .6), q.y); yo.vy = 0.0
			var u := Time.get_ticks_usec(); j._process(dt); var ms := (Time.get_ticks_usec() - u) / 1000.0; sum += ms; n += 1; peor = maxf(peor, ms); if ms > 6.0: largos += 1
			for C in [j.ciudad, j.afuera.Z]:
				for c in C.cuadros: for z in c.zs: if z.malla == null and z.cl in ["g", "i", "l"] and Ciudad.dist(z.r, q) < C.clases.get(z.cl, [0, 0])[1] - 3.0: tarde += 1; que[z.nom] = true
		j.set_process(true); print("   %s: %.0f m, trabajo por cuadro %.1f ms, el peor %.1f, %d de %d largos, tarde %d %s" % [r[0], d, sum / n, peor, largos, n, tarde, que.keys().slice(0, 6)]); ok("todo llega a tiempo", tarde < 6)
func parte11() -> void: await hordas([["granja", -617, 1475], ["hospital", 2105, 1440], ["base", 2240, -420], ["río", 1060, 1400], ["sierra", 300, -1800], ["San Isidro", 2300, 1850]]) # zombies en el campo: cuántos, dónde salen y cómo persiguen
func parte16() -> void: await hordas([NA[0], NA[1], NA[2], NA[3]])
func parte17() -> void: await hordas([NA[4], NA[6], NA[7], NA[10]])
func hordas(Q: Array) -> void:
	F = F.replace("pel_", "fue_"); j.zombies.quietos = false; j.pon_zombis(25)
	for q in Q:
		await lleva(q[1], q[2]); yo.inmune = 999.0; yo.hp = 100.0; await esp(26.0); var P := Vector2(yo.p.x, yo.p.z); var agua := 0; var mal_y := 0; var dentro := 0; var lejos := 0
		var ZS: Array = j.zombies.zs.filter(func(z): return not z.fijo) # los que cuidan la plaza se quedan allá
		for z in ZS:
			var b: float = j.mundo.piso(z.p, z.y + .5); if absf(b - z.y) > .35: mal_y += 1
			if j.mundo.mojado(Vector3(z.p.x, z.y, z.p.y)): agua += 1
			if j.mundo.empuja(z.p, .2, z.y).distance_to(z.p) > .1: dentro += 1
			if z.p.distance_to(P) > 130.0: lejos += 1
		var m: int = j.zombis_aqui(); print("   %s: %d de %d (peligro %.2f)" % [q[0], ZS.size(), m, j.afuera.peligro(P)]); ok("%s: pisan bien (%d mal, %d en el agua, %d dentro de cosas, %d lejísimos)" % [q[0], mal_y, agua, dentro, lejos], mal_y == 0 and dentro == 0 and lejos == 0 and absi(ZS.size() - m) <= 3)
func parte12() -> void: # en una loma te alcanzan, y al caer quedan acostados como el suelo
	F = F.replace("pel_", "fue_"); await lleva(300, -1800); j.zombies.quietos = false; yo.inmune = 99.0
	var mios := []; for i in 4: var z := zombi(16.0 + i * 2.0, (i - 1.5) * 2.0); z.sigue = true; mios.append(z)
	var d0: float = mios[0].p.distance_to(Vector2(yo.p.x, yo.p.z)); await esp(6.0); await foto("vienen"); await esp(18.0); var d1: float = mios[0].p.distance_to(Vector2(yo.p.x, yo.p.z)); ok("en la loma te alcanzan (%.1f → %.1f m)" % [d0, d1], d1 < 3.0); yo.inmune = 99.0; await foto("ataque"); for z in j.zombies.zs.duplicate(): j.zombies.mata(z, 1.0)
	await esp(2.5); await foto("caidos")
func parte13() -> void: # el tronco de un pino de cerca
	F = F.replace("pel_", "fue_"); get_viewport().disable_3d = false; await lleva(300, -1800); await vista(.4); await foto("pino0"); var C: Campo = j.afuera.C; var c := Vector2(j.cam.global_position.x, j.cam.global_position.z); var L := []
	for ce in 1600: for i in range(C.ini[ce], C.ini[ce + 1]): var p := Vector2(C.b.decode_u16(i * 8) * .1 - 3200.0, C.b.decode_u16(i * 8 + 2) * .1 - 3200.0); if p.distance_to(c) < 14.0: L.append([p.distance_to(c), p, C.b[i * 8 + 7], C.b[i * 8 + 4] / 128.0, C.b[i * 8 + 5] / 128.0])
	L.sort(); print("   cámara ", c, " yo ", yo.p); for q in L: print("   árbol ", q)
	var t: Vector2 = L[0][1]; for g in [0, 90, 200]: var v := Vector2.from_angle(deg_to_rad(g)) * 4.0; await lleva(t.x + v.x, t.y + v.y, rad_to_deg(atan2(v.x, v.y))); await vista(.3); await foto("pino%d" % (g + 1))
func parte14() -> void: # memoria: en la ciudad, en el campo y de vuelta
	var di := func(n: String) -> void:
		for k in 6: await RenderingServer.frame_post_draw
		print("   %s: texturas %d MB, mallas %d MB, total gráficos %d MB, procesador %d MB (máx %d)" % [n, Performance.get_monitor(Performance.RENDER_TEXTURE_MEM_USED) / 1e6, Performance.get_monitor(Performance.RENDER_BUFFER_MEM_USED) / 1e6, Performance.get_monitor(Performance.RENDER_VIDEO_MEM_USED) / 1e6, OS.get_static_memory_usage() / 1e6, OS.get_static_memory_peak_usage() / 1e6])
	await di.call("al empezar"); var P := Vector2(yo.p.x, yo.p.z)
	for q in [["salida", 420, 2], ["bosque", -1900, -400], ["hospital", 2105, 1440], ["San Isidro", 2300, 1800], ["plaza", -90, 600], ["ciudad otra vez", P.x, P.y]]: await lleva(q[1], q[2]); await esp(3.0); await di.call(q[0])
	ok("medido", true)
func parte18() -> void: await corre(5, 7)
func parte19() -> void: await corre(7, 8)
func parte20() -> void: # Nueva Aurora: entrar a un cuarto de cada clase, pisar bien, revisar y salir
	F = F.replace("pel_", "fue_"); var vis := {}; var n := 0
	var C: Array = j.mundo.todos.filter(func(q): return q.casa >= 1082); var g0 := int(OS.get_environment("SEMILLA") if OS.get_environment("SEMILLA") else "1"); print("   cuartos de Nueva Aurora: ", C.size())
	for k0 in 9:
		var q: Mundo.Cuarto = C[(k0 * 197 + g0 * 61) % C.size()]
		vis[q.tipo] = vis.get(q.tipo, 0) + 1; n += 1
		await lleva(q.fuera.x, q.fuera.y); var g := (q.dentro - q.fuera).normalized(); var y0 := yo.p.y; var e: bool = await anda(q.dentro) and j.mundo.cuarto(Vector2(yo.p.x, yo.p.z), yo.p.y) == q; ok("%s %d: entra por la puerta (piso %.2f → %.2f, cuarto %.2f) en %s" % [q.tipo, q.casa, y0, yo.p.y, q.y0, q.fuera], e and absf(yo.p.y - q.y0) < .12)
		yo.cy = atan2(-g.x, -g.y); await foto("na_%s%d" % [q.tipo, q.casa]); var l: Lugares.Lugar = null; var k2 := 0
		for k in j.lugares.celdas: for o in j.lugares.celdas[k]: if j.mundo.cuarto(Vector2(o.p.x, o.p.z), o.p.y) == q: k2 += 1; l = o
		if l: j.ve(l.p.x, l.p.z, 0, -4, l.p.y + .5); var P: Vector2 = j.mundo.empuja(Vector2(l.p.x, l.p.z), .38, yo.p.y); yo.p.x = P.x; yo.p.z = P.y; await esp(.1); ok("     %d lugares, %s: «%s»" % [k2, l.k, j.letrero()], j.letrero() != "")
		j.ve(q.dentro.x, q.dentro.y, 0, -4, q.y0 + .5); ok("     sale", await anda(q.fuera) and j.mundo.cuarto(Vector2(yo.p.x, yo.p.z), yo.p.y) == null)
	print("   clases: ", vis)
func parte21() -> void: # del campo a Nueva Aurora caminando, banqueta, balas y letreros
	F = F.replace("pel_", "fue_"); await lleva(-1470, 1100, 90); yo.cy = PI / 2; h.palanca = Vector2(0, -1); yo.b_corre = true; var sub := 0.0; var y0 := yo.p.y; var t := 0.0; var donde := Vector3.ZERO
	while t < 26.0:
		yo.energia = 100.0; yo.cy = PI / 2; await get_tree().process_frame; t += 1.0 / 30; if absf(yo.p.y - y0) > sub: sub = absf(yo.p.y - y0); donde = yo.p
		y0 = yo.p.y
	h.palanca = Vector2.ZERO; yo.b_corre = false; ok("entra corriendo (x %.0f, y %.2f, brinco mayor %.2f en %s), zona «%s»" % [yo.p.x, yo.p.y, sub, donde, j.zona], yo.p.x < -1600 and sub < .3); await foto("na_entra")
	await lleva(-2070, 1100, 0); var r: Dictionary = yo.superficie(yo.p + Vector3(0, 1.5, 0), Vector3(0, -.3, -1).normalized(), .3, 60.0); ok("la bala pega en la calle (%s, piso %.2f)" % [str(r.get("position")), yo.p.y], r and absf(r.position.y - yo.p.y) < .06)

func parte22() -> void: # lo que se pidió de camino y ya no hizo falta no se queda en la fila de lectura
	var C: Ciudad = j.ciudad; await lleva(-60, 60); await j.cerca(yo.p); var v := PackedStringArray()
	for f in DirAccess.get_files_at("res://malla/c"): if f.ends_with("b.zm") and v.size() < 9 and not C.mallas.has(f.trim_suffix(".zm")) : v.append("res://malla/c/" + f)
	for f in v: C.pide(f, 30)
	ok("nueve pedidas y olvidadas (%d en la fila)" % C.leyendo(), C.leyendo() >= 9); var k := 0
	while k < 300 and C.leyendo() > 0: k += 1; await get_tree().process_frame
	ok("la fila se vacía sola (%d en %d cuadros)" % [C.leyendo(), k], C.leyendo() == 0); for q: Vector2 in [Vector2(-1400, 1500), Vector2(2105, 1395), Vector2(-60, 60)]: var ms := Time.get_ticks_msec(); yo.p = Vector3(q.x, j.mundo.base(q) + .1, q.y); await j.cerca(yo.p, 40.0); ms = Time.get_ticks_msec() - ms; ok("leer los alrededores de %s termina (%.1f s, quedan %d)" % [q, ms / 1000.0, C.leyendo() + j.afuera.leyendo()], ms < 39000 and C.leyendo() + j.afuera.leyendo() == 0)
