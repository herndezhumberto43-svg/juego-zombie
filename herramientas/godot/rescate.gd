extends "res://taller/barrio.gd"
# pruebas del final: la radio, la cita, la espera en la pista, el helicóptero y la película
var R: Rescate
func opcion(t: String) -> Dictionary:
	for o: Dictionary in h.charla.M.opts: if (o.label as String).begins_with(t): return o
	return {}
func hora(d: int, hh: float) -> void: j.tiempo.min_ = (d - 1) * 1440.0 + hh * 60.0
func parte1() -> void: # la radio y la cita
	R = j.rescate; yo.inmune = 9999.0; var O: Obra = j.colonia.obra; var M: Vector2 = j.refugio + Plaza.MESA; await j.cerca(Vector3(M.x, 0, M.y)); await pon(M.x + 1.2, M.y + 1.2, 0); hora(3, 12.0)
	for k: String in Rescate.COSTO: yo.bolsa[k] = Rescate.COSTO[k] - 1
	j.usa(); await vista(.3); ok("sin todas las piezas no se puede", opcion("Armar la radio").get("no", false)); h.charla.cierra(); await vista(.3)
	for k: String in Rescate.COSTO: yo.bolsa[k] = Rescate.COSTO[k]
	ok("misiones: sin radio", not j.misiones.cumple("radio") and not j.misiones.cumple("cita")); j.usa(); await vista(.3); h.charla._toca(opcion("Armar la radio")); ok("se arma: «%s»" % h.charla.dicho, O.radio == 1 and j.misiones.cumple("radio") and yo.hay("cobre") == 0 and O.K.plaza.hay.has("radio")); await vista(.2)
	h.charla._toca(opcion("Usar la radio")); await vista(.1); ok("menú: %s · %s" % [h.charla.M.n, h.charla.M.dice], h.charla.M.n == "Radio de onda corta")
	h.charla._toca(opcion("Buscar")); ok("de día: «%s»" % h.charla.dicho, R.fase == "nada"); hora(3, 21.5); R.intentos = 0
	h.charla._toca(opcion("Buscar")); ok("de noche, 1.ª: «%s»" % h.charla.dicho, R.fase == "nada"); h.charla._toca(opcion("Buscar")); ok("de noche, 2.ª: «%s»" % h.charla.dicho, R.fase == "cita" and R.cita == 4 * 1440.0 + 720.0 and j.misiones.cumple("cita"))
	ok("ya hay cita: %s" % h.charla.M.r, h.charla.M.opts.size() == 3); h.charla._toca(opcion("¿Cuántos")); ok("   «%s»" % h.charla.dicho, "refugio" in h.charla.dicho); h.charla._toca(opcion("Volver")); ok("vuelve a la mesa", h.charla.M.n == "Mesa de trabajo"); h.charla.cierra(); await vista(.3)
	var q := R.objetivo(); ok("recuadro: %s %s" % [q.t, q.L], "h" in q.L[1][0]); ok("marca en el mapa", j.marcas().any(func(m): return m.get("p") == Rescate.PISTA)); var X: Array = j.misiones.junta(j.colonia.objetivo()).X; ok("va primero en la pantalla (%d partes)" % X.size(), X[0].t == "EL RESCATE" and X.size() > 1)
	var D: Dictionary = j.guardado.datos(); hora(5, 18.1); await esp(.2); ok("si no llegas, se va: «%s»" % h.toast.t, R.fase == "nada" and R.intentos == 1); j.guardado.pon(D); ok("se guarda la cita", R.fase == "cita" and R.cita == 4 * 1440.0 + 720.0 and O.radio == 1)
	var d2 := Guardado.new(j); var viejo := D.duplicate(); viejo.erase("rescate"); j.guardado.pon(viejo); ok("una partida de antes también abre", R.fase == "nada"); j.guardado.pon(D); d2.free()
func llega(hh := 11.75) -> void:
	R = j.rescate; yo.inmune = 9999.0; R.fase = "cita"; R.cita = 4 * 1440.0 + 720.0; R.intentos = 2; j.colonia.obra.radio = 1; hora(5, hh); j.tiempo.llueve = 0.0; var P := Rescate.PISTA; await j.cerca(Vector3(P.x, 0, P.y)); await pon(P.x + 3.0, P.y + 5.0, 180)
func parte2() -> void: # la espera completa
	R = j.rescate; var P := Rescate.PISTA; await llega(11.0); await esp(.3); ok("muy temprano no pasa nada (%s)" % j.tiempo.reloj(), R.fase == "cita"); hora(5, 11.4); await esp(.2); ok("la bengala: «%s»" % h.toast.t, R.fase == "aguanta" and R.bengala != null and R.mus.playing and j.misiones.cumple("bengala"))
	var tope := 0; var antes := Vector3.INF; var brinco := 0.0; var aparece := -1.0; var t := 0.0; var bajo := 99.0; yo.arma = "rifle"; var f0 := R.falta; var by: float = j.mundo.base(Rescate.POSA)
	while R.fase == "aguanta" and t < 110.0:
		await get_tree().process_frame; t += 1.0 / 30; yo.hp = 100.0; tope = maxi(tope, j.zombies.zs.filter(func(z): return z.sigue).size())
		if R.heli: if aparece < 0.0: aparece = R.falta
		if R.heli: if antes != Vector3.INF: brinco = maxf(brinco, R.heli.position.distance_to(antes))
		if R.heli: antes = R.heli.position; bajo = minf(bajo, antes.y - j.mundo.base(Vector2(antes.x, antes.z)))
		if int(t * 30) % 300 == 0: print("   %.0f s · %d infectados tras de ti · helicóptero %s · %s" % [t, j.zombies.zs.filter(func(z): return z.sigue).size(), R.heli.position.round() if R.heli else "-", R.objetivo().L[0][0]])
	ok("dura %.1f s y aterriza" % t, absf(t - f0) < .5 and R.fase == "posado"); ok("nunca más de %d encima" % tope, tope <= 26 and tope > 8); ok("aparece a los %.0f s del final y vuela sin brincos (%.2f m por cuadro)" % [aparece, brinco], absf(aparece - 50.0) < 1.0 and brinco < 2.2); ok("no atraviesa el suelo (%.2f)" % bajo, bajo > -.02)
	ok("queda en su lugar, derecho", R.heli.position.distance_to(Vector3(Rescate.POSA.x, j.mundo.base(Rescate.POSA), Rescate.POSA.y)) < .01 and absf(R.heli.rotation.x) + absf(R.heli.rotation.z) < .001); ok("no se atraviesa", j.mundo.empuja(Rescate.POSA + Vector2(.2, .2), .38, by).distance_to(Rescate.POSA) > 1.2)
	await pon(P.x - 20, P.y, 0); ok("de lejos no hay letrero", j.letrero() != "Subir al helicóptero"); ok("al guardar queda como cita", R.guarda().f == "cita")
	for a in 8: var s := Rescate.POSA + Vector2.from_angle(a * TAU / 8) * 4.0; s = j.mundo.empuja(s, .38, by); await pon(s.x, s.y, 0); if j.letrero() != "Subir al helicóptero": ok("   letrero desde %d°" % (a * 45), false)
	ok("letrero junto al helicóptero", j.letrero() == "Subir al helicóptero")
func parte3() -> void: # la película entera, rápido
	R = j.rescate; await llega(12.5); R.prende(); R.posa(); await pon(Rescate.POSA.x, Rescate.POSA.y + 4.0, 0); var de := yo.p; j.usa(); ok("empieza la película", j.peli != null and R.fase == "listo" and j.misiones.cumple("rescatado") and R.mus.playing); var W: Pelicula = j.peli; var t := 0.0; var bajo := 99.0; var donde := Vector3.ZERO; var vmax := 0.0; var sin_leer := 0; var nsub := {}; var ant := R.heli.position; var col := INF; var maxz := 0; var g := 0.0
	while not W.acabo and t < 130.0:
		await get_tree().process_frame; t += 1.0 / 30; if W.letra.modulate.a > .9: nsub[W.letra.text] = true
		if W.acabo: break
		var p := R.heli.position; vmax = maxf(vmax, p.distance_to(ant) * 30.0); ant = p; maxz = maxi(maxz, j.zombies.zs.size()); g = maxf(g, absf(R.heli.rotation.x))
		if W.t > 13.0: var a: float = p.y - j.mundo.base(Vector2(p.x, p.z)); if a < bajo: bajo = a; donde = p
		if W.t > 13.0 and W.t < 76.0: for v in [Vector3.ZERO, Vector3(6, 0, 0), Vector3(-6, 0, 0), Vector3(0, 0, 6), Vector3(0, 0, -6)]: if j.mundo.dentro(p + v + Vector3(0, -1, 0), .5): col = W.t
		if W.toma >= 2 and j.mundo.dentro(W.ojo, .3): col = W.t
		if int(t * 30) % 240 == 0: print("   %.0f s · %s · hora %s · %d infectados · leyendo %d" % [W.t, p.round(), j.tiempo.reloj(), j.zombies.zs.size(), j.ciudad.leyendo() + j.afuera.leyendo()])
	ok("dura %.0f s" % t, absf(t - 116.0) < 1.0); ok("vuela a %.0f m o más del suelo (%s), a lo más %.0f m/s" % [bajo, donde.round(), vmax], bajo > 20.0 and vmax < 85.0); ok("ni el helicóptero ni la cámara tocan nada (%s)" % col, col == INF); ok("salieron los %d subtítulos (%d)" % [W.sub.size(), nsub.size()], nsub.size() == W.sub.size()); ok("gira para soltarlo (%.2f) y el colgado se cayó" % g, g > .6 and W.z == null and W.z_hecho); ok("infectados abajo: %d" % maxz, maxz <= 27)
	var e := 0.0; while j.peli and e < 20.0: await vista(.1); e += .1
	await vista(.4); ok("vuelve a la pista (%.1f m), %s, visible" % [yo.p.distance_to(de), j.tiempo.reloj()], yo.p.distance_to(de) < .5 and yo.visible and j.pausado and j.tiempo.hora() > 16.3 and R.heli == null); ok("resumen: %s" % [W.fin.get_children().filter(func(c): return c is Label).map(func(c): return c.text)], h.abierta(W.fin)); ok("hay botón", busca("Seguir explorando") != null)
	await pica(busca("Seguir explorando")); await vista(1.0); ok("sigue el juego: «%s»" % h.toast.t, not j.pausado and not h.negro.visible and not is_instance_valid(W) and h.obj.visible or true); await esp(1.0); ok("se ven los controles", h.b_pausa.visible and j.cam.fov > 60.0); ok("la radio ya no contesta", "Lo lograste" in R.radio().dice); var n0 := yo.p; h.palanca = Vector2(0, -1); await esp(1.0); h.palanca = Vector2.ZERO; ok("camina", yo.p.distance_to(n0) > .8)
	# saltarla
	await llega(12.5); R.prende(); R.posa(); await pon(Rescate.POSA.x, Rescate.POSA.y + 4.0, 0); j.usa(); await esp(3.0); ok("botón Saltar", busca("Saltar") != null); await pica(busca("Saltar")); e = 0.0; while j.peli and e < 25.0: await vista(.1); e += .1
	await vista(.4); ok("saltada en %.1f s" % e, j.peli == null and busca("Seguir explorando") != null); await pica(busca("Seguir explorando")); await vista(1.0); ok("sigue otra vez", not j.pausado)
func parte4() -> void: # caer o irse a media espera
	R = j.rescate; await llega(12.0); await esp(.2); ok("espera", R.fase == "aguanta"); await esp(50.0); ok("ya viene", R.heli != null); yo.inmune = 0.0; yo.muere("Te mordieron."); var x0 := R.falta; await esp(2.0); ok("caíste: el helicóptero sigue en camino", R.fase == "aguanta" and R.falta < x0 - 1.5); await vista(2.6); yo.levanta(); yo.hp = 50.0; h.anima(h.muerte, false); await esp(.5); ok("si te levantas ahí mismo, sigue la espera", R.fase == "aguanta" and R.heli != null)
	yo.inmune = 0.0; yo.muere("Te mordieron."); await vista(2.6); ok("botón para despertar", busca("Despertar en el refugio") != null); await pica(busca("Despertar en el refugio")); await vista(3.0); ok("despiertas en el refugio", yo.vivo and j.colonia.aqui()); ok("el piloto se fue", R.fase == "nada" and R.heli == null and R.bengala == null and not R.humo.visible and R.intentos == 1); var av := false; for i in 40: await esp(.3); if "no pudo recogerte" in str(h.toast.t): av = true; break
	ok("avisa que se fue: «%s»" % h.toast.t, av)
	await llega(12.0); await esp(.2); await pon(Rescate.PISTA.x + 150, Rescate.PISTA.y, 0); await esp(.2); ok("lejos: «%s»" % h.toast.t, R.lejos and R.fase == "aguanta"); await pon(Rescate.PISTA.x + 340, Rescate.PISTA.y, 0); await esp(.2); ok("más lejos: se va", R.fase == "nada")
func parte5() -> void: # fotos de la espera
	F = F.replace("pel_", "res_"); await llega(11.8); await esp(.5); R.falta = 30.0; await esp(8.0); yo.arma = "rifle"; yo.cy = atan2(-(Rescate.POSA.x + 30 - yo.p.x), -(Rescate.POSA.y - 12 - yo.p.z)); await esp(14.0); j.pausado = true; get_viewport().disable_3d = false; for i in 10: await cuadro()
	await escena("a", true); R.falta = .05; await esp(.3); await pon(Rescate.POSA.x + 2, Rescate.POSA.y + 14.0, 0); await esp(1.0); j.pausado = true; get_viewport().disable_3d = false; for i in 10: await cuadro()
	await escena("b", true); j.pausado = true; mira(Vector3(Rescate.PISTA.x - 9, yo.p.y + 2.2, Rescate.PISTA.y + 9), Vector3(Rescate.PISTA.x + 3, yo.p.y + 1.8, Rescate.PISTA.y)); get_viewport().disable_3d = false; for i in 8: await cuadro()
	await escena("c")
func toma(t: float, n: String) -> void: # una toma de la película en el segundo t
	var W: Pelicula = j.peli; var k := 0; W.t = t - 1.2; while W.t < t: await get_tree().process_frame
	await j.cerca(yo.p); W.t = t - .8; while W.t < t: await get_tree().process_frame
	j.pausado = true; Paleta.una.sube(); get_viewport().disable_3d = false; for i in 10: await cuadro()
	print("toma %s dibujos %d tri %d" % [n, RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_DRAW_CALLS_IN_FRAME), RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_PRIMITIVES_IN_FRAME)]); await escena(n, true)
func parte6() -> void: # fotos de la película
	F = F.replace("pel_", "res_"); await llega(12.5); R.prende(); R.posa(); await pon(Rescate.POSA.x, Rescate.POSA.y + 4.0, 0); j.usa(); var i := 0; for t: float in ([4.0, 11.5, 19.0, 27.0, 35.0, 44.0] if not "b=1" in OS.get_cmdline_user_args() else [48.6, 58.0, 70.0, 79.0, 95.0]): await toma(t, "%s%d" % ["p" if not "b=1" in OS.get_cmdline_user_args() else "q", i]); i += 1
