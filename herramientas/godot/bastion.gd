extends "res://taller/refugio.gd"
# El Bastión: la gente, sus tratos y el lugar donde está parada.
const C := Vector2(-2375, 1394.33)
func llegar(d := Vector2(0, 0)) -> void:
	yo.inmune = 1e9; yo.lleva_a(Vector3(C.x + d.x, j.mundo.base(C + d) + .05, C.y + d.y)); await j.cerca(yo.p, 50.0); for i in 4: await get_tree().process_frame
func parte0() -> void: # plano
	j.zombies.quietos = true; await llegar(); var W: Mundo = j.mundo; var b := W.base(C); var G := {"a": Vector2(-12, 6), "i": Vector2(10, 8), "b": Vector2(-35, -18), "c": Vector2(28, -8), "u": Vector2(3, -4), "n": Vector2(-4, 9), "v": Vector2(-22, 2), "p": Vector2(20, 12)}; print("   base ", b)
	for z in range(-34, 35, 2):
		var t := ""
		for x in range(-60, 61):
			var q := C + Vector2(x, z); var l := ""
			for k: String in G: if absf(G[k].y - z) <= 1.0 and absf(G[k].x - x) < .5: l = k
			var y := W.piso(q, b + 1.0); t += l if l != "" else "#" if W.empuja(q, .34, y, .45).distance_to(q) > .05 else str(clampi(roundi((y - b) * 5.0), 0, 9)).replace("0", ".")
		print("   ", t)
	for k: String in G: var q: Vector2 = C + G[k]; var y := W.piso(q, W.base(q) + .7); print("   %s piso %.2f empuja %.2f dentro %s cuarto %s" % [k, y - W.base(q), W.empuja(q, .4, y, .3).distance_to(q), W.dentro(Vector3(q.x, y + .9, q.y), .2), W.cuarto(q, y + .2)])
func pide(t: String) -> String: # escoge en la ventana de platicar y devuelve lo que contestan
	var m: Dictionary = h.charla.menu.call()
	for o: Dictionary in m.opts: if String(o.label).begins_with(t): return "NO " + String(o.get("sub", "")) if o.get("no", false) else str(o.act.call())
	return "no está " + t
func junto(id: String) -> Bastion.Uno: # se para junto a alguien y lo mira
	for u: Bastion.Uno in j.bastion.L: if u.d.id == id:
		var a := u.ry; var q := u.p + Vector2(sin(a), cos(a)) * 1.5; yo.lleva_a(Vector3(q.x, j.mundo.piso(q, u.y + .5), q.y)); yo.cy = atan2(-(u.p.x - q.x), -(u.p.y - q.y)); yo.rumbo = atan2(u.p.x - q.x, u.p.y - q.y); await esp(.3); return u
	return null
func parte1() -> void: # todos en su lugar, se les habla, sus tratos y el guardado
	prep(); limpia(); j.zombies.quietos = true; await llegar(); var B: Bastion = j.bastion; var espera := 0.0
	while (not B.puestos or B.L.any(func(u): return u.c == null)) and espera < 20.0: await esp(.25); espera += .25
	ok("los ocho aparecen en %.1f s" % espera, B.puestos and not B.L.any(func(u): return u.c == null))
	for u in B.L: ok("%s: a %.1f m de su lugar, pies en el piso, sin encimarse" % [u.d.n, u.p.distance_to(Bastion.C + u.d.en)], (u.p.distance_to(Bastion.C + u.d.en) < 4.0 or u.P.size() > 1) and absf(u.y - j.mundo.piso(u.p, u.y + .3)) < .02 and j.mundo.empuja(u.p, .3, u.y, .45).distance_to(u.p) < .01)
	for u: Bastion.Uno in B.L: await junto(u.d.id); ok("letrero: " + j.letrero(), j.letrero().contains(u.d.n)); var n0: int = j.misiones.cuenta.get("habla:" + u.d.n, 0); pica(h.b_usar); await esp(.1); ok("se abre la plática y cuenta para las misiones", h.charla.p.visible and j.misiones.cuenta.get("habla:" + u.d.n, 0) == n0 + 1); print("      ", h.charla.menu.call().dice); h.charla.cierra(); await esp(.3)
	# don Aurelio
	yo.bolsa = {"metal": 5, "tornillos": 4, "can": 1}; await junto("aurelio"); pica(h.b_usar); await esp(.1); print("      ", pide("Cambiar por una lata")); ok("cobra 3 de lo que más tienes y da una lata", yo.tengo("can") == 2 and B.junta() == 6); print("      ", pide("Cambiar por 12")); ok("8 materiales no te alcanzan", pide("Cambiar por 12").begins_with("NO")); pide("Venderle"); ok("le vendes una lata", yo.tengo("can") == 1 and B.junta() == 8)
	var b0: int = yo.balas.get("pistol", 0); pide("Cambiar por 12"); ok("da %d balas de pistola" % (yo.balas.pistol - b0), yo.balas.pistol - b0 >= 12 and B.junta() == 0); h.charla.cierra(); await esp(.3)
	# la doctora, Bruno y la abuela: una vez cada tanto
	yo.hp = 40.0; yo.inmune = 1e9; await junto("ines"); pica(h.b_usar); await esp(.1); pide("Que te cure"); ok("la Dra. Inés te cura", yo.hp == 100.0); yo.hp = 50.0; var s := pide("Que te cure"); ok("y luego descansa: " + s, s.contains("10 horas")); h.charla.cierra(); await esp(.3)
	b0 = yo.balas.get("pistol", 0); await junto("bruno"); pica(h.b_usar); await esp(.1); pide("Pedirle munición"); ok("Bruno da 8 balas", yo.balas.pistol == b0 + 8); s = pide("Pedirle munición"); ok("una vez al día: " + s, s.contains("24 horas")); print("      ", pide("¿Qué has visto?")); h.charla.cierra(); await esp(.3)
	yo.comida = 10.0; yo.agua = 10.0; await junto("carmen"); pica(h.b_usar); await esp(.1); pide("Pedirle un plato"); ok("la abuela da de comer (%.0f, %.0f)" % [yo.comida, yo.agua], yo.comida > 99.0 and yo.agua > 39.0); h.charla.cierra(); await esp(.3)
	yo.bolsa = {"metal": 6}; await junto("chava"); pica(h.b_usar); await esp(.1); pide("Que te arme"); ok("Chava arma un kit", yo.tengo("kit") == 1 and B.junta() == 0); print("      ", pide("¿Hay coches")); h.charla.cierra(); await esp(.3)
	await junto("nico"); pica(h.b_usar); await esp(.1); print("      ", pide("Pedirle un secreto")); h.charla.cierra(); await esp(.3)
	# Valeria
	await junto("valeria"); pica(h.b_usar); await esp(.1); print("      ", pide("Pedirle trabajo")); yo.bajas += 9; ok("lleva la cuenta: " + pide("El trabajo"), pide("El trabajo") == "NO Llevas 9 de 15"); yo.bajas += 6; var v0: int = j.misiones.viales; print("      ", pide("Cobrar")); ok("paga", j.misiones.viales == v0 + 40 and yo.tengo("med") == 1); pide("Pedirle trabajo"); h.charla.cierra(); await esp(.3)
	await junto("profe"); pica(h.b_usar); await esp(.1); print("      ", pide("¿Qué se oye")); print("      ", pide("Preguntar por")); h.charla.cierra(); await esp(.3)
	var D: Dictionary = bytes_to_var(var_to_bytes(j.guardado.datos())); B.vuelve = {}; B.trabajo = 0; B.desde = 0; j.guardado.pon(D); ok("se guarda y se recupera", B.vuelve.size() == 3 and B.trabajo == 1 and B.desde == yo.bajas)
	# nadie aparece adentro y los que pasean no se atoran ni atraviesan nada
	await llegar(Vector2(0, -2)); var P := {}; var mal := 0
	for u in B.L: P[u.d.id] = u.p
	for i in 1800: B.paso(1.0 / 30); for u in B.L: if j.mundo.empuja(u.p, .3, u.y, .45).distance_to(u.p) > .03: mal += 1
	for id in ["bruno", "nico", "valeria"]: for u in B.L: if u.d.id == id: print("      %s anduvo hasta %.1f m de donde estaba" % [u.d.n, u.p.distance_to(P[id])])
	ok("un minuto paseando: %d cuadros metidos en algo" % mal, mal == 0)
	await llegar(Vector2(0, 200)); await esp(.3); ok("lejos no se dibuja a nadie", B.L.all(func(u): return u.c == null))
func parte2() -> void: # fotos de cada quien
	prep(); limpia(); j.zombies.quietos = true; h.raiz.visible = false; hora(11.0); await llegar(Vector2(0, -12)); await esp(4.0); var B: Bastion = j.bastion
	yo.pj.visible = false; j.pausado = true
	for u: Bastion.Uno in B.L: var k := Vector3(u.p.x, u.y + 1.0 * u.d.get("alto", 1.0) * (.72 if u.d.id == "nico" else 1.0), u.p.y); var a := u.ry + .35; u.c.haz("quieto", .01); await mira(k + Vector3(sin(a) * 2.9, .35, cos(a) * 2.9), k, 45.0); await foto("ba_" + u.d.id)
	var O := Vector3(Bastion.C.x, j.mundo.base(Bastion.C), Bastion.C.y); await mira(O + Vector3(-30, 9, 20), O + Vector3(4, 0, 0), 60.0); await foto("ba_patio"); await mira(O + Vector3(40, 3, 6), O + Vector3(0, 1, 0), 60.0); await foto("ba_patio2")
