extends "res://taller/refugio.gd"
# pruebas de las misiones: pantallas, reglas, y las 170 de principio a fin
var M: Misiones; var forz := {}
func con_misiones() -> bool: return true
func prepm() -> void: prep(); F = F.replace("ref_", "mis_"); M = j.misiones; yo.inmune = 9999.0
func cerca_z(p: Vector2, r: float) -> Array: return j.zombies.zs.filter(func(z): return z.p.distance_to(p) < r)
func fuerza(c: String) -> void: # deja cumplida una condición de la historia
	var q := c.split(" ")
	match q[0]:
		"etapa1", "etapa2", "etapa3": K.etapa = maxi(K.etapa, int(c.right(1)))
		"hora": j.tiempo.min_ = floorf(j.tiempo.min_ / 1440.0) * 1440.0 + (float(q[1]) + .2) * 60.0; K.minuto = j.tiempo.min_
		"hecho": K.obra.hecho[q[1]] = true
		"todo": for k: String in ["tower", "lights", "tank", "beds", "armor"]: K.obra.hecho[k] = true
		"radio": K.obra.radio = 1
		_: forz[c] = true; M.P.map(func(t): t.va = t.va)
func fija_hora(h: float) -> void: j.tiempo.min_ = floorf(j.tiempo.min_ / 1440.0) * 1440.0 + h * 60.0; K.minuto = j.tiempo.min_
func avanza(t: Misiones.Pista) -> String: # cumple el paso como lo haría quien juega; devuelve qué no cuadró
	var m := M.de(t); var s: Dictionary = m.steps[t.paso]; var id: String = m.id; var pa := t.paso; var mal_ := ""
	if s.has("before") or s.has("keep"): fija_hora(9.0); yo.agua = 100.0
	if s.has("at"): var c := M.lugar(s.at); yo.p = Vector3(c.x, j.mundo.base(c) + .05, c.y)
	match s.k:
		"go":
			if s.get("drive"): yo.auto = j.autos.todos[0] if "todos" in j.autos and j.autos.todos.size() else null
		"kill":
			for i in int(s.n):
				var z: Zombies.Zombi = j.zombies.crea(Vector2(yo.p.x + 3.0, yo.p.z + 3.0), s.get("mil", false)); z.mil = s.get("mil", false); j.zombies.mata(z, 0.0); M.baja(z, s.get("head", false), s.get("melee", false))
			if s.get("dog"): return "perro"
		"clear":
			M.paso(.05); await get_tree().process_frame; if t.salen.is_empty(): return "no salió nadie (libres %d, vivos %d, muertos %d, cercado %s, tú a %.0f m, puesto %s)" % [Paleta.una.libres.size(), j.zombies.zs.size(), j.zombies.muertos.size(), K.cercado(), K.yo2().distance_to(M.lugar(s.at)), yo.p]
			if t.salen.size() < s.n: mal_ = "salieron %d de %d" % [t.salen.size(), s.n]
			if s.get("mil") and not t.salen.all(func(z): return z.mil): mal_ = "no son soldados"
			for z in cerca_z(M.lugar(s.at), s.get("r", 30) + 2.0): j.zombies.mata(z, 0.0)
		"use":
			if not t.puesto: return "no hay caja"
			var ms := Time.get_ticks_msec(); M.calla = true; await j.cerca(yo.p, 50.0); M.calla = false; if Time.get_ticks_msec() - ms > 20000: print("   (cargar %s tardó %.0f s)" % [s.at, (Time.get_ticks_msec() - ms) / 1000.0]) # el reloj de la misión no corre mientras carga el salto de la prueba
			for i in 12: await get_tree().process_frame; M.paso(.02)
			for k in 10: # la prueba salta justo encima de la caja; si la casa terminó de cargar después, jugando se acomoda sola al acercarte: aquí se vuelve a llegar
				if absf(t.cofre.y - M.alto(t.cofre.p)) < .1 and j.mundo.empuja(t.cofre.p, .5, t.cofre.y, .3).distance_to(t.cofre.p) < .3: break
				t.firme = false
				for i in 12: await get_tree().process_frame; M.paso(.02)
			if not t.firme: # el lugar es un edificio cerrado y la caja quedó afuera: se camina hasta ella, como haría quien juega
				var ca: Vector2 = t.cofre.p + (t.cofre.p - M.lugar(s.at)).normalized() * 3.0; yo.lleva_a(Vector3(ca.x, M.alto(ca), ca.y))
				for i in 12: await get_tree().process_frame; M.paso(.02)
			if not t.firme:
				var cc: Vector2 = M.lugar(s.at); var W: Mundo = j.mundo; print("   se acomodaría en ", M.sitio(cc), " cajas ", W.n_cajas, " vio ", t.vio)
				for k in 10:
					var p := cc + Vector2.from_angle(k / 10.0 * TAU + 2.5) * 2.5; var y: float = M.alto(p); print("     ", p, " alto %.2f empuja %.2f dentro %s mojado %s" % [y, W.empuja(p, .75, y, .3).distance_to(p), W.dentro(Vector3(p.x, y + .75, p.y), .1), W.mojado(Vector3(p.x, y, p.y))])
			if not t.firme: return "la caja no se acomodó: tú a %.1f m de la caja %s, del lugar a %.1f, visible %s" % [K.yo2().distance_to(t.cofre.p), t.cofre.p, K.yo2().distance_to(M.lugar(s.at)), t.puesto]
			var junto: Vector2 = j.mundo.empuja(t.cofre.p + Vector2(.9, .9), .36, t.cofre.y, .3); yo.lleva_a(Vector3(junto.x, j.mundo.piso(junto, t.cofre.y + .3), junto.y)); await get_tree().process_frame; await get_tree().process_frame
			if j.letrero() != s.label: return "letrero «%s», esperaba «%s»; tú en %s, caja en %s alto %.2f" % [j.letrero(), s.label, yo.p, t.cofre.p, t.cofre.y]
			j.usa(); if yo.tarea == null: return "no empezó a usarla"
			yo.tarea.dur = .4; var n := 0
			while yo.tarea and n < 60: n += 1; await get_tree().process_frame
		"hold":
			M.paso(.05); await get_tree().process_frame
			if t.salen.is_empty(): mal_ = "nadie ataca"
			t.queda = .01
		"until": fuerza(s.f)
		"have": K.mete(s.what.trim_prefix("mat."), s.n)
		"search": for i in int(s.n): M.ev("search")
		"ev": for i in int(s.n): M.ev(s.e)
		"talk": M.ev("habla", s.who)
		"zones": for i in int(s.n): t.zonas["z%d" % i] = true
		"rescue": t.base.casa -= s.n
		"wait": j.tiempo.min_ += s.min + 1; K.minuto = j.tiempo.min_
	var n := 0
	while n < 40 and M.de(t).get("id") == id and t.paso == pa and t.va: n += 1; M.paso(.05); await get_tree().process_frame
	yo.auto = null
	if M.de(t).get("id") == id and t.paso == pa and t.va: return "no avanzó" + (" · " + mal_ if mal_ else "")
	if M.fallas: M.fallas = 0; return "falló la misión: %s (%.0f s)" % [M.porque, t.t]
	return mal_
func limpia_z() -> void: for z in j.zombies.zs.duplicate(): j.zombies.quita(z)
func recorre(sec: bool, a: int, b: int) -> void:
	prepm(); limpia(); K.etapa = 0 if not sec else 3; j.zombies.quietos = true; var t: Misiones.Pista = M.S if sec else M.H; M.S.cur = -1; var malas := 0; var faltan := {}; var v0 := 0
	if sec: M.H.cur = Historia.H.size()
	else: M.H.cur = a; for i in a: M.hechas[Historia.H[i].id] = true
	for i in range(a, b):
		if sec:
			if Historia.D[i].get("prev") != null: M.hechas[Historia.D[Historia.D[i].prev].id] = true
			if not M.juega(i): print("   %s: no se deja jugar (%s)" % [Historia.D[i].name, M.abierta(i)]); malas += 1; continue
		var m: Dictionary = Historia.D[i] if sec else Historia.H[i]; t.espera = 0.0; yo.hp = 100.0; v0 = M.viales; M.fallas = 0; limpia_z(); fija_hora(10.0); await get_tree().process_frame; M.paso(.01)
		if M.hechas.has(m.id): continue # ya traías lo que pide: se completa sola
		if not t.va: print("   %s: no empezó (vivo %s, hp %.0f, ocupada %s, charla %s, espera %.1f, tarea %s, cur %d de %d)" % [m.name, yo.vivo, yo.hp, h.ocupada(), h.abierta(h.charla.p) if "p" in h.charla else "?", t.espera, yo.tarea, t.cur, i]); malas += 1; continue
		var seg := 0
		while not M.hechas.has(m.id) and seg < 30:
			seg += 1; var s: Dictionary = m.steps[t.paso]; var pa := t.paso; var e: String = await avanza(t)
			if e != "":
				if s.get("f", "") in ["maneja", "alto", "salio", "perro", "cita", "bengala", "rescatado", "coleccion", "agua5"] or s.get("dog") or s.get("drive"): faltan[s.get("f", "va en vehículo" if s.get("drive") else "perro")] = true
				else: print("   %s, paso %d (%s): %s" % [m.name, pa + 1, s.k, e]); malas += 1
				if not M.hechas.has(m.id) and t.paso == pa:
					t.paso += 1
					if t.paso >= m.steps.size(): M._completa(t)
					else: M._empieza_paso(t)
		if M.viales - v0 < m.rw.get("v", 0): print("   %s: no dio sus Viales (%d)" % [m.name, M.viales - v0]); malas += 1
		t.espera = 0.0
	ok("%s %d a %d: %d con problemas; condiciones que aún no existen en la prueba: %s" % ["secundarias" if sec else "historia", a + 1, b, malas, ", ".join(faltan.keys())], malas == 0)
func parte1() -> void: # las pantallas
	prepm(); get_viewport().disable_3d = false; M.H.espera = .2; await vista(1.2); ok("letrero de la primera misión", h.cartel.visible and h.cartel.q[2] == Historia.H[0].name); ok("recuadro de objetivos", h.obj.visible and h.obj_p.size() > 1); await foto("a_cartel")
	await pica(h.obj); await vista(.5); ok("el recuadro abre las misiones", h.abierta(h.diario.p) and j.pausado); await foto("a_historia"); await pica(busca("Secundarias")); await vista(.3); await foto("a_secundarias")
	await pica(busca("JUGAR")); await vista(.5); ok("empieza una secundaria y se cierra la pantalla", M.S.cur >= 0 and not j.pausado and not h.abierta(h.diario.p)); await vista(1.6); await foto("a_dos"); await vista(6.0); await foto("a_sin_cartel")
	await pica(h.obj); await vista(.4); await pica(busca("Secundarias")); await vista(.2); await pica(busca("DEJAR")); await vista(.2); ok("la deja", M.S.cur < 0 and h.abierta(h.diario.p)); await pica(busca("Cerrar")); await vista(.3)
	await pica(h.b_pausa); await vista(.4); await foto("a_pausa"); ok("botón Misiones en la pausa", busca("Misiones") != null); await pica(busca("Seguir")); await vista(.3)
	ok("de día no hay botón de linterna", not h.b_foco.visible); hora(22.0); await vista(1.5); ok("de noche sí (%s)" % h.b_foco.visible, h.b_foco.visible and j.tiempo.linterna.visible); await foto("a_linterna"); await pica(h.b_foco); await vista(1.6); ok("se apaga", not j.tiempo.linterna.visible); await foto("a_sin_linterna"); await pica(h.b_foco); await vista(.5); ok("se prende", j.tiempo.linterna.visible)
func parte2() -> void: await recorre(false, 0, 36)
func parte3() -> void: await recorre(false, 36, 72)
func parte20() -> void: await recorre(j.arg.has("sec"), int(j.arg.de), int(j.arg.a)) # solo unas: de=46 a=47 [sec=1]
func parte4() -> void: await recorre(true, 0, 49)
func parte5() -> void: await recorre(true, 49, 98)
func parte6() -> void: # las reglas: cada una hace fallar la misión
	prepm(); limpia(); j.zombies.quietos = true; M.H.cur = Historia.H.size(); var R := {}
	for i in Historia.D.size(): for k: String in ["limit", "stealth", "nohit", "nokill", "nolight", "nocrash"]: if Historia.D[i].has(k) and Historia.D[i][k] and not R.has(k): R[k] = i
	print("   reglas: ", R)
	for k: String in R:
		limpia_z(); M.fallas = 0; yo.hp = 100.0; j.tiempo.apagada = false; fija_hora(12.0); j.tiempo._pinta(true); M.S.cur = R[k]; M.S.paso = 0; M.S.va = false; M.S.espera = 0.0; M.paso(.01); await esp(.2); var antes := M.fallas
		match k:
			"limit": M.S.t = Historia.D[R[k]].limit + 1.0
			"stealth": var z: Zombies.Zombi = j.zombies.crea(Vector2(yo.p.x + 15.0, yo.p.z)); z.sigue = true
			"nohit": yo.hp -= 10.0
			"nokill": var z: Zombies.Zombi = j.zombies.crea(Vector2(yo.p.x + 15.0, yo.p.z)); j.zombies.mata(z, 0.0); M.baja(z)
			"nolight": hora(23.0); await esp(1.0); ok("de noche sigue apagada", M.fallas == 0 and not j.tiempo.linterna.visible); j.tiempo.apagada = false; await esp(.6)
			"nocrash": print("   nocrash: se prueba manejando"); continue
		M.paso(.05); await esp(.3); ok("%s: antes %d, al romperla %d · «%s»" % [k, antes, M.fallas, h.cartel.q[3]], antes == 0 and M.fallas == 1)
func parte7() -> void: await cajas(0, 23)
func parte8() -> void: await cajas(23, 99)
func cajas(a: int, b: int) -> void: # a cada caja se llega caminando, con el lugar ya cargado
	prepm(); j.zombies.quietos = true; var V := {}
	for L: Array in [Historia.H, Historia.D]:
		for m: Dictionary in L:
			for s: Dictionary in m.steps: if s.k == "use": V[s.at] = m.name
	var malas := 0; var KK := V.keys().slice(a, b)
	for k: String in KK:
		var c0 := M.lugar(k); yo.lleva_a(Vector3(c0.x, j.mundo.base(c0) + .05, c0.y)); await j.cerca(yo.p, 50.0)
		for i in 4: await get_tree().process_frame
		var c := M.sitio(c0); var d := c.distance_to(c0); var e := llega(c)
		if e != "" or d > 20.0: malas += 1; print("   %s (%s): a %.1f m de su lugar; %s" % [k, V[k], d, e])
	ok("%d cajas, %d con problema" % [KK.size(), malas], malas == 0)
func llega(c: Vector2) -> String: # se puede ir de la caja a 45 m de ahí caminando (pasos de 70 cm)
	var P := .7; var W: Mundo = j.mundo; var ini := Vector2i.ZERO; var vis := {ini: M.alto(c)}; var cola: Array[Vector2i] = [ini]; var n := 0; var lejos := 0.0
	while n < cola.size() and n < 20000:
		var q := cola[n]; n += 1; var y: float = vis[q]
		for v: Vector2i in [Vector2i(1, 0), Vector2i(-1, 0), Vector2i(0, 1), Vector2i(0, -1)]:
			var s := q + v; if vis.has(s): continue
			var p := c + Vector2(s) * P; var yy := W.piso(p, y + .5); if absf(yy - y) > .5 or W.empuja(p, .34, yy, .45).distance_to(p) > .12: continue
			vis[s] = yy; cola.append(s); lejos = maxf(lejos, p.distance_to(c)); if lejos > 45.0: return ""
	return "encerrada: solo se llega a %.0f m" % lejos
func parte9() -> void: # plano de la embotelladora: # tapado, . libre, o alcanzado
	prepm(); j.zombies.quietos = true; var c0 := M.lugar(str(j.arg.get("lugar", "bottler"))); yo.lleva_a(Vector3(c0.x, j.mundo.base(c0) + .05, c0.y)); await j.cerca(yo.p, 50.0); await esp(.2); var W: Mundo = j.mundo; var c := M.sitio(c0); print("   ", llega(c), " base ", W.base(c), " piso ", M.alto(c), " cuarto ", W.cuarto(c, M.alto(c) + .2)); var vis := {Vector2i.ZERO: M.alto(c)}; var cola: Array[Vector2i] = [Vector2i.ZERO]; var n := 0
	while n < cola.size() and n < 9000:
		var q := cola[n]; n += 1; var y: float = vis[q]
		for v: Vector2i in [Vector2i(1, 0), Vector2i(-1, 0), Vector2i(0, 1), Vector2i(0, -1)]:
			var s := q + v; if vis.has(s) or absi(s.x) > 34 or absi(s.y) > 34: continue
			var p := c + Vector2(s) * .7; var yy := W.piso(p, y + .5); if absf(yy - y) > .5 or W.empuja(p, .34, yy, .45).distance_to(p) > .12: continue
			vis[s] = yy; cola.append(s)
	for z in range(-34, 35):
		var l := ""
		for x in range(-34, 35): var p := c + Vector2(x, z) * .7; l += "o" if vis.has(Vector2i(x, z)) else "#" if W.empuja(p, .34, M.alto(p), .45).distance_to(p) > .12 else "."
		print("   ", l)
func parte21() -> void: # cuánto tarda en leerse cada lugar, y qué se queda sin leer
	prepm(); limpia(); j.zombies.quietos = true
	for k in ["tpharm", "farm", "gas", "hosp"]:
		var c: Vector2 = M.lugar(k) if k in ["tpharm"] else {"farm": Vector2(-2400, -560), "gas": Vector2(1731, 40), "hosp": Vector2(2105, 1395)}[k]
		yo.p = Vector3(c.x, j.mundo.base(c) + .05, c.y); var ms := Time.get_ticks_msec(); var n := 0
		while n < 60:
			j.ciudad.paso(yo.p, true); j.afuera.paso(yo.p, Transform3D(j.cam.basis, yo.p), j.cam.fov, true); n += 1; await get_tree().process_frame
			if n == 60: print("   SIGUEN ", j.ciudad.pidiendo)
			if n % 40 == 0 or j.ciudad.leyendo() + j.afuera.leyendo() == 0: print("   %s: vuelta %d a los %.1f s, faltan ciudad %d, afuera %d" % [k, n, (Time.get_ticks_msec() - ms) / 1000.0, j.ciudad.leyendo(), j.afuera.leyendo()])
			if n > 4 and j.ciudad.leyendo() + j.afuera.leyendo() == 0: break
func parte22() -> void: # el muelle: la caja va sobre las tablas y se llega caminando
	prepm(); j.zombies.quietos = true; var c0 := M.lugar("dock"); yo.lleva_a(Vector3(c0.x, j.mundo.base(c0) + .05, c0.y)); await j.cerca(yo.p, 50.0); for i in 4: await get_tree().process_frame
	var c := M.sitio(c0); var e := llega(c); ok("muelle: caja a %.2f de alto (tablas a 1.26), a %.1f m de su lugar %s" % [M.alto(c), c.distance_to(c0), e], e == "" and M.alto(c) > 1.2)
func parte23() -> void: # cómo se ve un lugar desde afuera: lugar=park d=20
	prepm(); j.zombies.quietos = true; var c: Vector2 = M.lugar(str(j.arg.get("lugar", "park"))); var d := float(j.arg.get("d", "16")); var q := c + Vector2(d, d * .6); yo.lleva_a(Vector3(q.x, j.mundo.base(q) + .05, q.y)); await j.cerca(yo.p, 90.0); j.hud.visible = false; j.pausado = true
	mira(Vector3(q.x, j.mundo.base(q) + 2.6, q.y), Vector3(c.x, j.mundo.base(c) + 1.0, c.y)); get_viewport().disable_3d = false; for i in 10: await cuadro()
	if j.arg.has("cam"): var k: Array = Array(str(j.arg.cam).split(",")).map(func(v): return float(v)); mira(Vector3(c.x + k[0], j.mundo.base(c) + k[1], c.y + k[2]), Vector3(c.x + k[3], j.mundo.base(c) + k[4], c.y + k[5])); for i in 10: await cuadro()
	print("   cajas ", j.mundo.cerca(c).map(func(k): return [k.c - c, k.h, snappedf(k.y0, .01), snappedf(k.y1, .01)]).slice(0, 20)); await escena("lug_" + str(j.arg.get("lugar", "park")))
func parte24() -> void: # partida nueva y nadie toca la pantalla: cuándo llega el primer golpe y cuándo se muere
	yo.hp = 100.0; var t := 0.0; var g := -1.0; var n0 := 0
	print("   al empezar: ", j.zombies.zs.map(func(z): return [snappedf(z.p.distance_to(Vector2(yo.p.x, yo.p.z)), .1), z.sigue, z.fijo]))
	while t < 90.0 and yo.vivo:
		await get_tree().process_frame; t += 1.0 / 30; if g < 0.0 and yo.hp < 99.0: g = t
		if j.zombies.zs.size() != n0: n0 = j.zombies.zs.size(); print('   %.1f s: %d infectados; siguen %d' % [t, n0, j.zombies.zs.filter(func(z): return z.sigue).size()])
	print("   primer golpe a los %.1f s; %s a los %.1f s" % [g, "muere" if not yo.vivo else "sigue con vida", t]); ok("da tiempo de ver la pantalla", g < 0.0 or g > 15.0)
