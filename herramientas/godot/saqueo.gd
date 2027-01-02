extends "res://taller/refugio.gd"
# Los saqueadores: cuándo llegan, cómo ven, pelean, se mueven y caen.
var R: Saqueadores
func listos() -> void:
	prep(); limpia(); R = j.saq; R.quietos = true; j.zombies.quietos = true; for z in j.zombies.zs.duplicate(): j.zombies.quita(z)
	hora(11.0); yo.da_arma("rifle"); yo.arma = "rifle"; yo.carg["rifle"] = 30; yo.balas["rifle"] = 300; var e := 0.0
	while not R._listos() and e < 20.0: await esp(.2); e += .2
	ok("los cuerpos se leen en %.1f s" % e, R._listos())
func campo(p := Vector2(420, -360)) -> void: yo.lleva_a(Vector3(p.x, j.mundo.base(p) + .05, p.y)); await j.cerca(yo.p, 50.0); for i in 4: await get_tree().process_frame
func uno(x: float, z: float, mirando := true) -> Saqueadores.Uno: # uno a esa distancia de ti
	var q := Vector2(yo.p.x + x, yo.p.z + z); var r := R.crea(q, q); r.ry = atan2(-x, -z) if mirando else atan2(x, z); R._pinta(r, .001); return r
func avanza(s: float, fps := 30.0) -> void: # avanza solo a los saqueadores, sin esperar el tiempo real
	for i in int(s * fps): R.paso(1.0 / fps); if i % 40 == 0: await get_tree().process_frame
func parte1() -> void: # cuándo aparecen, vista y oído
	await listos(); await campo(); yo.inmune = 1e9; R.quietos = false; j.tiempo.min_ = 1440.0 + 700; R.en = -1.0; ok("el día 2 todavía no", not R._toca() and R.en >= 2 * 1440 + 540); j.tiempo.min_ = R.en + 1.0; var hh: float = j.tiempo.hora(); print("      tocaría el día %.1f a las %.1f" % [R.en / 1440.0 + 1, hh])
	j.tiempo.min_ = 4 * 1440.0 + 660; R.en = 3 * 1440.0; ok("el día 5 al mediodía sí", R._toca()); j.tiempo.min_ = 4 * 1440.0 + 1320; ok("de noche no", not R._toca()); j.tiempo.min_ = 4 * 1440.0 + 660
	var n := 0; var malos := 0; var dmin := 1e9; var dmax := 0.0; var tam := {}
	for v in 12:
		if not R.llegan(): continue
		n += 1; tam[R.L.size()] = tam.get(R.L.size(), 0) + 1
		for r in R.L: var d := r.p.distance_to(R.yo2()); dmin = minf(dmin, d); dmax = maxf(dmax, d); if j.mundo.empuja(r.p, .3, r.y, .45).distance_to(r.p) > .05 or absf(r.y - j.mundo.piso(r.p, r.y + .4)) > .05: malos += 1
		R.fuera_todos()
	ok("12 intentos en el campo: %d grupos %s, entre %.0f y %.0f m, %d mal parados" % [n, tam, dmin, dmax, malos], n >= 10 and malos == 0 and dmin > 65.0 and dmax < 125.0)
	var h0 := Vector2(-60, 60); yo.lleva_a(Vector3(h0.x, 1, h0.y)); ok("en tu refugio no aparecen", not R._toca()); yo.lleva_a(Vector3(Bastion.C.x, 3, Bastion.C.y)); ok("en El Bastión tampoco", not R._toca()); await campo(); R.quietos = true
	for c: Array in [[40.0, 0, true, "de pie a 40 m"], [40.0, 1, false, "agachado a 40 m"], [25.0, 2, false, "acostado a 25 m"], [15.0, 2, true, "acostado a 15 m"], [55.0, 0, false, "de pie a 55 m"]]:
		var b := Vector2.INF
		for k in 40: var q: Vector2 = Vector2.from_angle(k * .7) * c[0]; yo.pie = 0; if b == Vector2.INF and R._cabe(R.yo2() + q) and R.limpio(Vector3(yo.p.x + q.x, j.mundo.base(R.yo2() + q) + 1.6, yo.p.z + q.y), yo.p + Vector3(0, .35, 0)): b = q
		if b == Vector2.INF: print("      sin lugar despejado para ", c[3]); continue
		var r := uno(b.x, b.y); yo.pie = c[1]; ok("%s: %s" % [c[3], "te ve" if c[2] else "no te ve"], R.te_ve(r) == c[2]); r.ry += PI; if c[2] and c[1] == 0: ok("de espaldas no te ve", not R.te_ve(r))
		yo.pie = 0; R.fuera_todos()
	var r := uno(60, 0, false); R.oye(yo.p); ok("oye tu tiro a 60 m y va a ver", r.est == "busca" and r.meta.distance_to(R.yo2()) < 12.0); R.fuera_todos()
func parte2() -> void: # una pelea de dos minutos: se mueven, disparan, no se meten en nada, y qué tanto te dan
	await listos()
	for P: Vector2 in [Vector2(420, -360), Vector2(-95, -180)]:
		await campo(P); yo.inmune = 0.0; yo.hp = 1e6; var a0 := yo.hp; var mal := 0; var mov := {}; var est := {}; var clips := {}; var sl := 0; var us := 0; var ust := 0; var N := 2700; var cerca_ := 1e9; var hubo := 0; var menos := 1e9
		for vez in 4: # cuatro peleas de 90 s: una sola varía mucho
			var hechos := 0; mov = {}
			for k in 30: if hechos < 3: var q: Vector2 = Vector2.from_angle(k * 1.9) * randf_range(22, 34); if R._cabe(R.yo2() + q): uno(q.x, q.y); hechos += 1
			R.avisado = false; R.pelea_todos(R.yo2(), 1e9);
			for i in N:
				var an := {}; for r in R.L: an[r] = r.p
				var u := Time.get_ticks_usec(); R.paso(1.0 / 30); u = Time.get_ticks_usec() - u; us = maxi(us, u); ust += u
				for r in R.L:
					mov[r.i] = mov.get(r.i, 0.0) + r.p.distance_to(an[r]); est[r.est] = est.get(r.est, 0) + 1; var k: String = r.c.b if r.c.b != "" else r.c.a; clips[k] = clips.get(k, 0) + 1; cerca_ = minf(cerca_, r.p.distance_to(R.yo2()))
					if j.mundo.empuja(r.p, .3, r.y, .45).distance_to(r.p) > .06: mal += 1
					if r.p.distance_to(an[r]) * 30.0 > .5 and k in ["apunta", "tira", "quieto"] and r.c.w > .6: sl += 1
				if i % 60 == 0: await get_tree().process_frame
			hubo += R.L.size(); menos = minf(menos, mov.values().reduce(func(x, y): return x + y, 0.0)); if vez < 3: R.fuera_todos()
		var dt_ := (a0 - yo.hp); ok("%s: 4 peleas de 90 s, %d de daño (%.1f por segundo), la que menos se movieron %.0f m" % [P, dt_, dt_ / 360.0, menos], dt_ / 360.0 > .7 and dt_ / 360.0 < 10.0 and menos > 40.0)
		print("      estados ", est, " movimientos ", clips, " lo más cerca %.1f m" % cerca_); ok("nunca metidos en algo (%d), pies que resbalan %d de %d cuadros" % [mal, sl, N * hubo], mal == 0 and sl < N * hubo * .01); ok("cuesta %.3f ms por cuadro, el peor %.2f ms" % [ust / 1000.0 / N / 4.0, us / 1000.0], ust / 1000.0 / N / 4.0 < .5)
		R.fuera_todos(); yo.hp = 100.0; yo.vivo = true
func parte3() -> void: # que los mates: tiros, machete, lo que dejan, huir y guardar
	await listos(); await campo(); yo.inmune = 1e9; var q := Vector2.ZERO
	for k in 40: var t := Vector2.from_angle(k * .7) * 14.0; if q == Vector2.ZERO and R._cabe(R.yo2() + t) and R.limpio(yo.p + Vector3(0, 1.4, 0), Vector3(yo.p.x + t.x, j.mundo.base(R.yo2() + t) + 1.4, yo.p.z + t.y)): q = t
	var r := uno(q.x, q.y); var n0: int = yo.bajas; var k0: int = j.misiones.cuenta.get("kill", 0); var o := yo.p + Vector3(0, 1.5, 0); var c := r.c.punto(1); var b := R.rayo(o, (c - o).normalized(), 100.0, 1.25); ok("la bala al pecho le da", b.size() > 0 and not b.cabeza); c = r.c.punto(0) + Vector3(0, .08, 0); b = R.rayo(o, (c - o).normalized(), 100.0, 1.0); ok("la bala a la cabeza le da", b.size() > 0 and b.cabeza)
	ok("un tiro al cuerpo no lo mata", not R.dana(r, 30.0, false, Vector3(q.x, 0, q.y).normalized()) and r.est in ["pelea", "huye"]); R.dana(r, 30.0, false, Vector3.RIGHT); var h0: int = j.cosas.L.size(); R.dana(r, 30.0, false, Vector3.RIGHT); if r.vivo: R.dana(r, 30.0, false, Vector3.RIGHT)
	ok("cae a los 4 tiros, suma a tus bajas y a las misiones", not r.vivo and yo.bajas == n0 + 1 and j.misiones.cuenta.kill == k0 + 1); ok("deja munición (%d montones)" % (j.cosas.L.size() - h0), j.cosas.L.size() > h0 and j.cosas.L[h0].it.has("ammo")); for i in 60: R.paso(1.0 / 30)
	ok("el rifle queda en el piso", r.arma_ya and absf(r.arma.position.y - r.y) < .1); ok("el cuerpo queda acostado (cabeza a %.2f m del piso)" % (r.c.punto(0).y - r.y), r.c.punto(0).y - r.y < .45); for i in 120 * 30 + 5: r.muerto += 1.0 / 30
	yo.cy += PI; R.paso(.03); R.fuera_todos(); var hu := 0
	for i in 40: r = uno(q.x, q.y); r.hp = 40.0; R.dana(r, 10.0, false, Vector3.RIGHT); hu += int(r.est == "huye"); R.fuera_todos()
	ok("muy herido huye en %d de 40" % hu, hu > 14 and hu < 34); r = uno(q.x, q.y); r.est = "huye"; var d0 := r.p.distance_to(R.yo2()); await avanza(12.0); ok("huye: de %.0f a %.0f m" % [d0, r.p.distance_to(R.yo2())], r.p.distance_to(R.yo2()) > d0 + 20.0); R.fuera_todos()
	yo.da_arma("machete"); yo.arma = "machete"; r = uno(0, -1.6); yo.cy = 0.0; yo.rumbo = PI; r.hp = 100.0; var hp0 := r.hp; yo.cd = 0.0; yo.dispara(); yo.conecta(); ok("el machete le da (%.0f)" % (hp0 - r.hp), r.hp < hp0 - 15.0); R.fuera_todos()
	yo.inmune = 0.0; yo.hp = 5.0; yo.golpeado(9, "saqueador"); ok("te pueden matar", not yo.vivo); yo.levanta(); R.en = 7777.0; var D: Dictionary = bytes_to_var(var_to_bytes(j.guardado.datos())); R.en = 0.0; j.guardado.pon(D); ok("se guarda cuándo vuelven", R.en == 7777.0)
func parte4() -> void: # fotos
	await listos(); await campo(Vector2(420, -360)); yo.inmune = 1e9; h.raiz.visible = false; var S := [uno(3, -12), uno(-3, -14), uno(6, -15)]; for r in S: r.est = "pelea"; r.cd = 9.0
	j.pausado = true; yo.pj.visible = false
	for g: Array in [["quieto", "ronda", 0.0], ["apunta", "pelea", 0.0], ["corre", "pelea", 4.0]]:
		for i in 40: for r in S: r.est = g[1]; r.meta = Vector2.INF; r.v = g[2]; r.p += Vector2.ZERO; R._pinta(r, 1.0 / 30)
		for r in S: r.c.escribe()
		Paleta.una.sube(); var c: Vector3 = S[0].c.position + Vector3(0, 1.05, 0); var a: float = S[0].ry + .5; await mira(c + Vector3(sin(a) * 3.2, .25, cos(a) * 3.2), c, 50.0); await foto("sq_" + g[0]); a = S[1].ry - .7; c = S[1].c.position + Vector3(0, 1.05, 0); await mira(c + Vector3(sin(a) * 3.2, .25, cos(a) * 3.2), c, 50.0); await foto("sq_" + g[0] + "2")
	R.mata(S[0], Vector3(0, 0, -1)); R.mata(S[1], Vector3(1, 0, 0)); for i in 90: for r in S: R._pinta(r, 1.0 / 30)
	Paleta.una.sube(); var c: Vector3 = (S[0].c.position + S[1].c.position) * .5; await mira(c + Vector3(1, 3.2, 5.5), c, 55.0); await foto("sq_cae")
