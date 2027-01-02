extends "res://taller/barrio.gd"
# la alcantarilla: bajar, caminar, pelear, revisar y volver a salir; y sus fotos
var A: Alcantarilla
func baja(i: int) -> void: # parado en la coladera i, baja
	var e := A.E[i]; await j.cerca(Vector3(e.calle.x, 0, e.calle.y)); await pon(e.calle.x, e.calle.y, 0); j.usa(); await esp(2.6)
func seis() -> bool: # ¿estás en un túnel de verdad?
	var q := Vector2(yo.p.x, yo.p.z); for v in 6: if absf((q.x - A.AVE[v]) if v < 3 else (q.y - A.CALLE[v - 3])) < 2.2: return true
	return false
func parte1() -> void:
	A = j.alcan; F = F.replace("pel_", "tun_"); ok("41 coladeras y %d cosas que revisar" % A.n_lugares, A.E.size() == 41 and A.n_lugares > 40); var M: Mundo = j.mundo; var t0 := Time.get_ticks_usec()
	A._muros(true); var malas := 0; var malas2 := 0
	for e in A.E:
		if M.empuja(e.p, .32, A.PISO).distance_to(e.p) > .06: malas += 1; print("   escalera estorbada ", e.p, " → ", M.empuja(e.p, .32, A.PISO))
		if M.piso(e.p, A.PISO + .5) != A.PISO: malas += 1
	for q in j.lugares.celdas: for l: Lugares.Lugar in j.lugares.celdas[q]: if l.p.y < -200.0: if M.empuja(Vector2(l.p.x, l.p.z), .3, A.PISO).distance_to(Vector2(l.p.x, l.p.z)) > .3: malas2 += 1; print("   lugar tapado ", l.p)
	ok("al pie de las 41 escaleras se puede estar parado", malas == 0); ok("a todo lo que se revisa se puede llegar", malas2 == 0); print("   muros: %d cajas" % A.cajas.size()); A._muros(false)
	for i in [0, 20, 40]:
		var e := A.E[i]; await j.cerca(Vector3(e.calle.x, 0, e.calle.y)); await pon(e.calle.x, e.calle.y, 0); ok("coladera %d: dice «%s» (y %.2f)" % [i, j.letrero(), yo.p.y], j.letrero() == "Bajar a la alcantarilla")
	# bajar
	var cajas0 := M.n_cajas; j.n_zombis = 25; yo.inmune = 999.0; var e := A.E[0]; await pon(e.calle.x, e.calle.y, 0); var y0: float = yo.p.y; j.usa(); await esp(1.0); ok("a la mitad se va oscureciendo (%.2f) y hace «%s»" % [A.telon.modulate.a, yo.tarea.texto if yo.tarea else ""], A.telon.visible and yo.tarea != null); t0 = Time.get_ticks_usec(); await esp(1.2)
	ok("estás abajo (y %.2f), se aclara (%.2f), aviso «%s»" % [yo.p.y, A.telon.modulate.a, h.toast.t], A.abajo and absf(yo.p.y + 300.0) < .01 and h.toast.t.begins_with("Bajaste")); await esp(1.0); ok("ya se ve todo", not A.telon.visible and A.visible and j.cam.far == 130.0)
	ok("letrero «%s», linterna %s, zona %s" % [j.letrero(), j.tiempo.linterna.visible, j.zona], j.letrero() == "Subir a la calle" and j.tiempo.linterna.visible and j.zona == "Alcantarilla"); ok("misión: bajó", j.misiones.cuenta.get("habla:Bajar a la alcantarilla", 0) == 1)
	var Z: Array = j.zombies.zs.filter(func(x): return not x.fijo); ok("hay %d infectados, todos abajo" % Z.size(), Z.size() > 3 and Z.size() <= 8 and Z.all(func(z): return absf(z.y + 300.0) < .5)); print("   a ", Z.map(func(z): return roundi(z.p.distance_to(Vector2(yo.p.x, yo.p.z)))), " m")
	# caminar: por la banqueta, y de un lado a otro sin salirse
	var z0: float = yo.p.z; var p0 := yo.p; h.palanca = Vector2(0, -1); await esp(6.0); h.palanca = Vector2.ZERO; ok("camina %.1f m por el túnel (y %.2f)" % [yo.p.distance_to(p0), yo.p.y], yo.p.distance_to(p0) > 7.0 and seis())
	var fuera := 0; var hondo := 0.0; seed(4)
	for i in 40:
		yo.cy = randf() * TAU; h.palanca = Vector2(0, -1); yo.b_corre = true; await esp(.5); fuera += int(not seis()); hondo = minf(hondo, yo.p.y + 300.0)
	h.palanca = Vector2.ZERO; yo.b_corre = false; ok("20 s a lo loco: nunca atraviesa un muro (%d), pisa el canal (%.2f)" % [fuera, hondo], fuera == 0 and absf(hondo + .34) < .02)
	# te siguen
	var d := Vector2(0, 1); var z: Zombies.Zombi = j.zombies.crea(Vector2(A.AVE[0] + 1.2, yo.p.z + 14.0), false, true); z.sigue = true; z.corre = true; await pon2(A.AVE[0] + 1.2, yo.p.z); await esp(5.0); ok("un infectado te alcanza (a %.1f m)" % z.p.distance_to(Vector2(yo.p.x, yo.p.z)), z.p.distance_to(Vector2(yo.p.x, yo.p.z)) < 1.6)
	yo.cy = atan2(-(z.p.x - yo.p.x), -(z.p.y - yo.p.z)); var b0: int = yo.bajas; yo.arma = "pistol"; yo.carg.pistol = 12
	for i in 12:
		if not z.vivo: break
		yo.cp = -.02; yo.b_apunta = true; yo.cy = atan2(-(z.p.x - yo.p.x), -(z.p.y - yo.p.z)); yo.b_fuego = true; await esp(.1); yo.b_fuego = false; await esp(.25); print("      ", yo.arma, " ", yo.carg.pistol, " vida ", roundi(z.hp), " a ", snappedf(z.p.distance_to(Vector2(yo.p.x, yo.p.z)), .1), " tarea ", yo.tarea != null, " pulso ", yo.apB)
	yo.b_apunta = false; ok("se le puede disparar (bajas %d → %d)" % [b0, yo.bajas], yo.bajas > b0)
	# las balas dan en el muro
	await pon2(A.AVE[0], 1000.0); yo.cy = PI / 2; var s: Dictionary = yo.superficie(yo.p + Vector3(0, 1.4, 0), Vector3(1, 0, 0), .2, 90.0); ok("la bala pega en el muro a %.2f m" % (s.position.x - yo.p.x if s else 99.0), s and absf(s.position.x - yo.p.x - 2.2) < .1); s = yo.superficie(yo.p + Vector3(0, 1.4, 0), Vector3(0, 1, .2).normalized(), .2, 90.0); ok("   y en la bóveda a %.2f m de alto" % (s.position.y + 300.0 if s else 99.0), s and s.position.y + 300.0 > 3.2 and s.position.y + 300.0 < 3.6)
	# revisar
	var l: Lugares.Lugar = null; for q in j.lugares.celdas: for k: Lugares.Lugar in j.lugares.celdas[q]: if k.p.y < -200.0 and (l == null or k.p.distance_to(yo.p) < l.p.distance_to(yo.p)): l = k
	await pon2(l.p.x, l.p.z); ok("revisar: «%s»" % j.letrero(), j.letrero() != "" and j.letrero() != "Subir a la calle"); j.usa(); await esp(5.0); ok("   quedó revisado: «%s»" % h.toast.t, l.ya)
	# subir por otra salida
	e = A.E[3]; await pon2(e.p.x, e.p.y); j.usa(); await esp(2.2); while A.ocupado: await get_tree().process_frame
	await esp(1.5); ok("afuera (y %.2f) en la otra coladera, «%s»" % [yo.p.y, h.toast.t], not A.abajo and yo.p.y > -2.0 and Vector2(yo.p.x, yo.p.z).distance_to(e.calle) < .6); ok("misión: subió", j.misiones.cuenta.get("habla:Subir a la calle", 0) == 1)
	ok("todo vuelve: alcance %d, sol %.2f, sombras %s, cajas de abajo %d, telón %s" % [j.cam.far, j.sol.light_energy, j.sol.shadow_enabled, M.cubos.values().filter(func(L): return L.any(func(k): return k.y1 < -200.0)).size(), A.telon.visible], j.cam.far == 1600.0 and j.sol.light_energy > 1.0 and j.sol.shadow_enabled and not M.cubos.values().any(func(L): return L.any(func(k): return k.y1 < -200.0)) and not A.telon.visible and not A.visible)
	ok("los infectados de allá se quedaron allá (%d arriba)" % j.zombies.zs.size(), j.zombies.zs.size() > 5 and j.zombies.zs.all(func(x): return x.y > -50.0))
	# caer abajo: despiertas en el refugio
	await baja(5); ok("baja por la 5", A.abajo); yo.inmune = 0.0; yo.golpeado(500, "zombie"); await esp(1.0); await j.revive(); await esp(1.0); ok("despiertas en el refugio (%.0f, %.1f, %.0f) y la ciudad se ve" % [yo.p.x, yo.p.y, yo.p.z], yo.vivo and not A.abajo and yo.p.y > -1.0 and j.cam.far == 700.0)
	# guardar allá abajo y continuar
	await baja(7); var G: Dictionary = j.guardado.datos(); var P: Vector3 = yo.p; yo.lleva_a(Vector3(-57, 0, 68)); await esp(.3); ok("arriba otra vez", not A.abajo); j.guardado.pon(bytes_to_var(var_to_bytes(G))); await esp(.5); ok("la partida guardada abajo continúa abajo (%.1f, %.1f, %.1f)" % [yo.p.x, yo.p.y, yo.p.z], A.abajo and yo.p.distance_to(P) < .1)
func pon2(x: float, z: float) -> void: yo.lleva_a(Vector3(x, A.PISO + .0, z)); yo.vy = 0.0; await esp(.1)
func parte2() -> void: # cuánto cuesta
	A = j.alcan; await baja(0); j.pon_zombis(0); var t := Time.get_ticks_usec(); for i in 200: A.paso(1.0 / 30)
	print("   paso: %.3f ms" % ((Time.get_ticks_usec() - t) / 200000.0)); for k in A.mallas: var m: ArrayMesh = A.mallas[k][0]; print("   ", k, " ", m.surface_get_array_len(0), " puntos, ", m.surface_get_array_index_len(0) / 3, " triángulos")
	A.mallas.clear(); for k in ["rectoa", "rectob", "cruce0", "cruce1", "cruce2", "tope", "escala"]: t = Time.get_ticks_usec(); A._malla(k); print("   armar ", k, " %.1f ms" % ((Time.get_ticks_usec() - t) / 1000.0))
	ok("listo", true)
func mira_a(x: float, z: float, g: float, cp: float, n: String) -> void:
	await pon2(x, z); yo.cy = deg_to_rad(g); yo.cp = deg_to_rad(cp); yo.rumbo = PI + yo.cy; yo.camd = 3.3; get_viewport().disable_3d = false; await esp(.8); j.pausado = true; for i in 10: await cuadro()
	await escena(n); print("foto ", n, " dibujos ", RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_DRAW_CALLS_IN_FRAME), " tri ", RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_PRIMITIVES_IN_FRAME))
func parte5() -> void:
	A = j.alcan; F = F.replace("pel_", "tun_"); yo.inmune = 9999.0; j.zombies.quietos = true; await baja(0); await esp(1.0)
	await mira_a(-2556.6, 971.5, 180, -4, "a"); await mira_a(-2556.6, 1000, 0, -2, "b"); await mira_a(-2192 + 1.2, 1740, 180, -3, "c"); await mira_a(-2192, 1752, 215, 12, "d")
func parte6() -> void:
	A = j.alcan; F = F.replace("pel_", "tun_"); yo.inmune = 9999.0; j.zombies.quietos = true; await baja(0); await esp(1.0); var C := A.T.filter(func(t): return t.k == "cosa")
	for i in 6: var t: Alcantarilla.Tramo = C[i]; await mira_a(t.p.x - .9, t.p.y - 1.6, 200, -22, "e%d" % i)
func de_cerca(p: Vector3, desde: Vector3, n: String) -> void:
	j.pausado = false; get_viewport().disable_3d = false; await esp(.3); j.pausado = true; j.cam.look_at_from_position(p + desde, p); for i in 8: await cuadro()
	await escena(n)
func parte7() -> void: # lo que se revisa, de cerca; y la coladera por fuera
	A = j.alcan; F = F.replace("pel_", "tun_"); yo.inmune = 9999.0; j.zombies.quietos = true; var e0 := A.E[0]; await j.cerca(Vector3(e0.calle.x, 0, e0.calle.y)); await pon(e0.calle.x + 2.4, e0.calle.y + 2.0, 50); await esp(.5); await de_cerca(Vector3(e0.calle.x, yo.p.y + .2, e0.calle.y), Vector3(2.6, 2.2, 3.2), "f_cal"); j.pausado = false
	await baja(0); await esp(1.0); var C := A.T.filter(func(t): return t.k == "cosa")
	for i in [0, 1, 2, 3, 4, 5, 6, 9]: var t: Alcantarilla.Tramo = C[i]; await pon2(t.p.x - 1.0, t.p.y - 2.6); yo.cy = PI + .5; await de_cerca(Vector3(t.p.x - .1, A.PISO + .25, t.p.y), Vector3(-1.3, 1.1, -1.0), "f%d" % i)
func parte8() -> void: # pelea allá abajo
	A = j.alcan; F = F.replace("pel_", "tun_"); yo.inmune = 9999.0; await baja(0); j.pon_zombis(0); await pon2(-2556.7, 1046.0); yo.cy = PI; yo.cp = -.05; yo.arma = "rifle"; for i in 5: var z: Zombies.Zombi = j.zombies.crea(Vector2(-2558.0 + [1.2, -1.3, .9, 1.5, -1.0][i], 1052.0 + i * 1.7), false, true); z.sigue = true
	yo.b_apunta = true; get_viewport().disable_3d = false; await esp(1.0); yo.b_fuego = true; await esp(.14); j.pausado = true; for i in 6: await cuadro()
	await escena("g", true); yo.b_apunta = false; yo.b_fuego = false

func parte9() -> void: # a quemarropa: de frente, con pared en medio y por la espalda; arriba y abajo
	A = j.alcan; yo.inmune = 9999.0; j.pon_zombis(0); j.zombies.quietos = true
	for abajo in [false, true]:
		if abajo: await baja(0); j.pon_zombis(0); j.zombies.quietos = true
		else: await pon(0 + OX, 27 + OZ, 0)
		for arma: String in ["pistol", "rifle", "shotgun"]: for m: float in [.5, .7, .95, 1.4]:
			for z in j.zombies.zs.duplicate(): if not z.fijo: j.zombies.quita(z)
			if abajo: await pon2(A.AVE[0] + 1.2, yo.p.z)
			yo.cy = PI; yo.cp = -.02; yo.arma = arma; yo.carg[arma] = 6; yo.b_apunta = true; await esp(.5); var P := Vector2(yo.p.x, yo.p.z); var z: Zombies.Zombi = j.zombies.crea(P + Vector2(0, m), false, abajo); z.hp = 1000.0; var b: Zombies.Zombi = j.zombies.crea(P - Vector2(0, m), false, abajo); b.hp = 1000.0; await esp(.1)
			var n := 0; for i in 3: var v := z.hp; z.p = P + Vector2(0, m); b.p = P - Vector2(0, m); await esp(.07); yo.b_fuego = true; await esp(.06); yo.b_fuego = false; await esp(.9); n += int(z.hp < v); if z.hp >= v: print("      falló ", i, " balas ", yo.carg[arma], " cp ", snappedf(yo.cp, .01), " cy ", snappedf(angle_difference(PI, yo.cy), .01), " golpe ", snappedf(yo.golpe, .01), " a ", (z.p - Vector2(yo.p.x, yo.p.z)))
			ok("%s, %s a %.2f m: le pega %d de 3, y al de atrás nada (%d)" % ["abajo" if abajo else "arriba", arma, m, n, roundi(b.hp)], n == 3 and b.hp == 1000.0); yo.b_apunta = false
