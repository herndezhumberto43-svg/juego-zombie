extends "res://taller/refugio.gd"
# pruebas de los animales: dónde salen, cómo se mueven, cazar, destazar, asar, lobos, atropellar; y fotos
var X: Fauna
func prepa() -> void: prep(); F = F.replace("ref_", "ani_"); X = j.fauna; yo.inmune = 9999.0; j.zombies.quietos = true; for z in j.zombies.zs.duplicate(): j.zombies.quita(z)
func lugar(k: int, f := -1, n0 := 0) -> Vector2: # la casa de la n0-ésima manada de esa clase
	var c := Vector2.INF; var n := 0
	for i in X.lista.size() / 7:
		if int(X.lista[i * 7]) != k or (f >= 0 and int(X.lista[i * 7 + 6]) != f): continue
		var q := Vector2(X.lista[i * 7 + 3], X.lista[i * 7 + 4])
		if q == c or absf(q.x) > 2900.0 or absf(q.y) > 2900.0: continue
		c = q; if n == n0: return q
		n += 1
	return Vector2.INF
func ve(q: Vector2) -> void: yo.lleva_a(Vector3(q.x, j.mundo.base(q), q.y)); await j.cerca(yo.p, 60.0); for i in 40: j.cuadro += 4; X.reparte(q)
func pasa(s: float, paso := .05) -> void: # tiempo de los animales, sin esperar al reloj
	var t := 0.0
	while t < s: t += paso; j.cuadro += 1; X.paso(paso)
func de(id: String) -> Array: return X.L.filter(func(a): return a.id == id and a.vivo)
func bien_puestos(t: String) -> void:
	var mal_ := 0; var din := 0
	for a: Fauna.Animal in X.L:
		if a.aire <= 0.0 and absf(a.y - j.mundo.piso(a.p, a.y + .4)) > .25: mal_ += 1; print("   mal parado: ", a.id, " ", a.p, " y ", a.y, " piso ", j.mundo.piso(a.p, a.y + .4), " d ", a.d, " est ", a.est, " vel ", a.vel, " vivo ", a.vivo)
		if a.d < 70.0 and a.aire < 1.5 and j.mundo.dentro(Vector3(a.p.x, a.y + .5, a.p.y), -.1): din += 1; print("   dentro: ", a.id, " ", a.p, " n ", a.n, " lista ", Vector2(X.lista[a.n * 7 + 1], X.lista[a.n * 7 + 2]), " aire ", a.aire, " est ", a.est, " vel ", a.vel, " cajas ", j.mundo.cerca(a.p).filter(func(k): return absf((a.p - k.c).dot(k.u)) < k.h.x and absf((a.p - k.c).dot(k.v)) < k.h.y).map(func(k): return [k.c, k.h, k.y0, k.y1, a.y]))
	var atr := X.L.filter(func(x): return Vector2(x.c.position.x - x.p.x, x.c.position.z - x.p.y).length() > 1.5 and x.d < 200.0); ok("%s: ningún cuerpo se quedó atrás de su animal (%d)" % [t, atr.size()], atr.is_empty())
	ok("%s: %d animales, %d mal parados, %d dentro de algo" % [t, X.L.size(), mal_, din], mal_ == 0 and din == 0)
func parte1() -> void: # venados, cazar, destazar y asar
	prepa(); ok("%d animales en la lista" % (X.lista.size() / 7), X.lista.size() / 7 == 4159); var q := lugar(1, -1, 3); await ve(q + Vector2(60, 0)); var L := de("deer"); ok("hay %d venados junto a su casa" % L.size(), L.size() >= 2); pasa(6.0); bien_puestos("monte")
	var a: Fauna.Animal = L[0]; var lejos0 := a.p.distance_to(Vector2(yo.p.x, yo.p.z)); yo.lleva_a(Vector3(a.p.x + 15, j.mundo.base(a.p + Vector2(15, 0)), a.p.y)); pasa(.5); ok("te ve y huye (%s)" % a.est, a.est == "huye"); var d0 := a.p.distance_to(Vector2(yo.p.x, yo.p.z)); pasa(4.0); var d1 := a.p.distance_to(Vector2(yo.p.x, yo.p.z)); ok("se aleja de %.0f a %.0f m" % [d0, d1], d1 > d0 + 12.0); pasa(1.0); bien_puestos("huyendo")
	# el rayo le pega al cuerpo y a la cabeza, y no al aire
	var k: PackedFloat32Array = a.c.mesh.get_meta("caja"); var T := a.c.transform; var c := T * Vector3(k[0], k[1], k[2]); var cb := T * Vector3(k[6], k[7], k[8]); var o := c + T.basis.x.normalized() * 12.0 + Vector3(0, 1, 0)
	var r := X.rayo(o, (c - o).normalized(), 50.0); ok("tiro al cuerpo", r.size() > 0 and r.a == a and not r.cabeza); o = cb + T.basis.x.normalized() * 12.0; r = X.rayo(o, (cb - o).normalized(), 50.0); ok("tiro a la cabeza", r.size() > 0 and r.a == a and r.cabeza); ok("arriba no hay nada", X.rayo(o + Vector3(0, 2.5, 0), Vector3(-T.basis.x.normalized()), 50.0).is_empty()); ok("con pared antes no le da", X.rayo(o, (cb - o).normalized(), 5.0).is_empty())
	var antes: int = M_ev("butcher:venado"); ok("aguanta un tiro", not X.dana(a, 30.0, Vector3(1, 0, 0)) and a.vivo and a.est == "huye"); ok("cae al segundo", X.dana(a, 30.0, Vector3(1, 0, 0)) and not a.vivo); pasa(2.0); ok("queda quieto en el suelo", a.listo and a.c.b == "cae")
	yo.lleva_a(Vector3(a.p.x + .9, j.mundo.piso(a.p + Vector2(.9, 0), a.y + .5), a.p.y)); await esp(.3); ok("«%s»" % j.letrero(), j.letrero() == "Destazar el venado"); yo.bolsa.erase("meat"); await usa_ya(); ok("carne %d, piel %d, misión %d" % [yo.hay("meat"), yo.hay("piel"), M_ev("butcher:venado") - antes], yo.hay("meat") == 4 and yo.hay("piel") == 1 and M_ev("butcher:venado") == antes + 1); ok("ya no está el cuerpo", not a in X.L)
	var n: int = a.n; ok("queda apuntado como cazado", X.cazados.has(n)); var q0 := Vector2(yo.p.x, yo.p.z); X.reparte(q0 + Vector2(900, 0)); ok("lejos se quitan", X.L.all(func(b): return b.p.distance_to(q0 + Vector2(900, 0)) < 2.31 * Fauna.C)); await ve(q0); ok("al volver sigue sin salir", X.L.all(func(b): return b.n != n)); j.tiempo.min_ += 3000.0; X.vuelve(); ok("a los dos días regresa", not X.cazados.has(n))
	var f: Vector4 = j.ciudad.fuegos[2]; j.tiempo.min_ = floorf(j.tiempo.min_ / 1440.0) * 1440.0 + 600.0; yo.lleva_a(Vector3(f.x + 1.6, j.mundo.piso(Vector2(f.x + 1.6, f.z), f.y + .8), f.z)); await esp(.3); ok("«%s»" % j.letrero(), j.letrero() == "Asar carne (4 crudas)"); await usa_ya(); ok("asada %d, cruda %d, misión %d" % [yo.hay("cooked"), yo.hay("meat"), M_ev("cook")], yo.hay("cooked") == 4 and yo.hay("meat") == 0 and M_ev("cook") == 1); ok("sin carne no lo ofrece (%s)" % j.letrero(), not j.letrero().begins_with("Asar"))
func M_ev(k: String) -> int: return j.misiones.cuenta.get(k, 0)
func usa_ya() -> void:
	j.usa(); var n := 0
	while yo.tarea and n < 400: n += 1; yo.tarea.t += .05; await get_tree().process_frame
	await get_tree().process_frame
func parte2() -> void: # lobos, oso, cuervos, corrales, atropellar y golpes
	prepa(); var q := lugar(0, 6, 2); await ve(q + Vector2(30, 0)); var L := de("wolf"); ok("%d lobos" % L.size(), L.size() >= 2); var a: Fauna.Animal = L[0]; yo.lleva_a(Vector3(a.p.x + 18, j.mundo.base(a.p + Vector2(18, 0)), a.p.y)); pasa(.4); ok("acecha (%s)" % a.est, a.est in ["acecha", "ataca"]); yo.lleva_a(Vector3(a.p.x + 7, j.mundo.base(a.p + Vector2(7, 0)), a.p.y)); pasa(.3); ok("ataca (%s)" % a.est, a.est == "ataca"); yo.inmune = 0.0; yo.hp = 100.0; pasa(2.5); ok("muerde: salud %.0f" % yo.hp, yo.hp < 96.0 and yo.hp > 20.0); yo.inmune = 9999.0
	yo.arma = "machete"; yo.tuyas["machete"] = true; var v: Fauna.Animal = L.filter(func(b): return b.vivo)[0]; yo.lleva_a(Vector3(v.p.x + 1.1, j.mundo.base(v.p + Vector2(1.1, 0)), v.p.y)); yo.cy = atan2(1.1, 0.0); var hp0: float = v.hp; yo.machetea(); await esp(.5); ok("el machete le pega (%.0f → %.0f)" % [hp0, v.hp], v.hp < hp0); bien_puestos("jauría")
	q = lugar(9); await ve(q + Vector2(25, 0)); ok("%d osos" % de("bear").size(), de("bear").size() >= 1); a = de("bear")[0]; X.dana(a, 50.0, Vector3.RIGHT); ok("herido ataca (%s)" % a.est, a.est == "ataca"); pasa(3.0); bien_puestos("oso")
	q = lugar(8); await ve(q); L = de("crow"); ok("%d cuervos" % L.size(), L.size() >= 3); pasa(3.0); ok("volando: %d" % L.filter(func(b): return b.aire > 2.0).size(), L.any(func(b): return b.aire > 2.0)); yo.lleva_a(Vector3(q.x + 100, j.mundo.base(q + Vector2(100, 0)), q.y)); pasa(40.0); ok("se posan al irte: %d de %d" % [L.filter(func(b): return b.aire == 0.0).size(), L.size()], L.filter(func(b): return b.aire == 0.0).size() >= L.size() / 2)
	q = lugar(3); await ve(q + Vector2(14, 0)); L = de("pig"); ok("%d cerdos, %d gallinas, %d vacas, %d chivos" % [L.size(), de("chicken").size(), de("cow").size(), de("goat").size()], L.size() >= 2); pasa(40.0); var mx := 0.0; for b in L: mx = maxf(mx, b.p.distance_to(b.casa) - b.radio)
	ok("siguen en su corral (se salen %.1f m)" % maxf(mx, 0.0), mx < 1.2); bien_puestos("granja")
	# con un vehículo
	q = lugar(1, -1, 5); await ve(q); a = de("deer")[0]; var au: Autos.Auto = j.autos.L[0]; au.p = Vector3(a.p.x - au.L * .5 - .2, a.y, a.p.y); au.ry = 0.0; au.v = 14.0; X.atropella(au, .1); ok("atropellado (%.0f de salud, el carro va a %.1f)" % [a.hp, au.v], a.hp < 45.0 and au.v < 14.0); au.v = 0.0
	# ratas en la ciudad, y que ningún animal del monte ande por las calles
	var n := 0
	for x in 3: for z in 3: await ve(Vector2(x * 160 - 160, z * 160 - 160)); n += de("rat").size()
	ok("ratas vistas en la ciudad: %d" % n, n > 0); ok("filas libres %d" % Paleta.una.libres.size(), Paleta.una.libres.size() > 60)
func parte3() -> void: # recorre el mapa: que nadie quede encima, abajo o adentro de algo, y cuánto tarda
	prepa(); var us := 0; var nn := 0; var mx := 0
	for i in 12:
		var q := lugar([1, 2, 3, 4, 5, 7, 10, 0, 8, 6, 1, 4][i], -1, i); if q == Vector2.INF: continue
		await ve(q + Vector2(20, 10)); mx = maxi(mx, X.L.size()); pasa(3.0); var t := Time.get_ticks_usec(); pasa(2.0, .033); us += Time.get_ticks_usec() - t; nn += 61; bien_puestos(j.afuera.nombre(q))
	ok("hasta %d animales a la vez, %.2f ms por cuadro" % [mx, us / 1000.0 / nn], mx <= Fauna.MAXIMO and us / 1000.0 / nn < 3.0)
func retrato(id: String, clip: String, t: float, n: String, d := 0.0, ang := .9) -> void: # una foto de cerca en el campo
	var p := Vector2(yo.p.x, yo.p.z) + Vector2(0, -7); var a := X.crea(id, p, p, 30.0); X.quietos = true; a.yaw = 0.0; a.vel = 0.0; a.c.a = clip; a.c.t = t; a.c.fase = t; a.d = 5.0; X.coloca(a); a.c.escribe(); Paleta.una.sube(); var b := a.c.mesh.get_aabb(); var k: PackedFloat32Array = a.c.mesh.get_meta("caja"); var alto := (k[7] + k[10]) * a.esc; var D := d if d > 0.0 else maxf(.7, maxf(alto, (k[5] + k[11]) * 2.0) * 1.9); var c := a.c.position + Vector3(0, alto * .5, 0); var yaw := ang
	var xx := X.L.duplicate(); xx.erase(a); for o in xx: o.c.visible = false
	j.pausado = true; await mira(c + Vector3(sin(yaw) * D, alto * .25, cos(yaw) * D), c, 42.0); await foto(n); j.pausado = false; X.quita(a); await get_tree().process_frame; var _b := b
func parte4() -> void: # retratos
	prepa(); h.visible = false; hora(15.0); await ve(Vector2(float(j.arg.get("x", "-2400")), float(j.arg.get("z", "-560")))); await vista(1.0)
	var L: PackedStringArray = j.arg.get("ids", "deer,cow,bull,pig,horse,goat,chicken,rooster").split(",")
	var C: PackedStringArray = j.arg.get("clips", "quieto").split(",")
	for id in L: for k in C: if X.mallas[id].get_meta("clips").has(k): await retrato(id, k, float(j.arg.get("t", "0.5")), "r_%s_%s" % [id, k])
func parte5() -> void: # en su lugar
	prepa(); get_viewport().disable_3d = false; hora(15.0)
	for q in [["granja", 3, 10.0], ["rancho", 2, 16.0], ["venados", 1, 20.0], ["caballos", 4, 18.0]]:
		var c := lugar(q[1], -1, 1); await ve(c + Vector2(0, q[2])); yo.cy = 0.0; yo.cp = -.12; X.quietos = true; await vista(1.5); await foto("l_" + String(q[0])); print("   ", q[0], " dibujos ", RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_DRAW_CALLS_IN_FRAME)); X.quietos = false
