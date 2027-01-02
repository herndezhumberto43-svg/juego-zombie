extends "res://taller/refugio.gd"
# pruebas de la tienda, las habilidades y el perro: reglas (1, 2, 3) y fotos (4 a 7)
var T: Tienda; var B: Habil
func prept() -> void: prep(); F = F.replace("ref_", "tie_"); T = j.tienda; B = j.habil; yo.inmune = 9999.0; j.zombies.quietos = true; for z in j.zombies.zs.duplicate(): j.zombies.quita(z)
func aqui() -> Vector2: return Vector2(yo.p.x, yo.p.z)
func da(n: int) -> void: j.misiones.viales = n
func compra(id: String) -> String:
	var d := Tienda.de(id); da(d.v); var t := T.compra(d); if d.v > 0 and T.viales() != 0 and t.find("No se te cobró") < 0: print("   cobró mal ", id, " ", T.viales())
	return t
func parte1() -> void: # todas las cosas: se entregan, cuestan lo que dicen y se guardan
	prept(); ok("empiezas sin Viales (%d)" % T.viales(), T.viales() == 0); T.regalo(20000); ok("regalo de bienvenida (%d)" % T.viales(), T.viales() == 350 and T.racha == 1); T.regalo(20000); ok("solo uno por día", T.viales() == 350); T.regalo(20001); ok("segundo día seguido: 60 (%d)" % T.viales(), T.viales() == 410 and T.racha == 2); T.regalo(20009); ok("si faltas, vuelve a 50 (%d)" % T.viales(), T.viales() == 460 and T.racha == 1)
	for k in 12: T.regalo(20010 + k)
	var v0 := T.viales(); T.regalo(20022); ok("tope de 120 (%d)" % (T.viales() - v0), T.viales() - v0 == 120); da(0); ok("sin Viales no se puede", T.estado(Tienda.de("bow")).act == "" and T.compra(Tienda.de("bow")) == "" and not yo.tuyas.has("bow")); ok("raza sin perro: «%s»" % T.estado(Tienda.de("husky")).t, T.estado(Tienda.de("husky")).act == "")
	var S0 := {"radio": 0}; var n := 0; yo.bolsa = {}; var antes: Dictionary = yo.balas.duplicate()
	for d in Tienda.COSAS:
		if T.tiene(d.id) or d.has("pide"): continue
		da(d.v); var e := T.estado(d)
		if e.act == "compra":
			var t := T.compra(d); n += 1; print("   %-10s %s" % [d.id, t]); if t == "" or (T.viales() != 0 and t.find("No se te cobró") < 0): ok("compra de %s" % d.id, false)
		else: ok("%s no se dejó comprar: %s" % [d.id, e.t], false)
	for id in ["pastor", "husky", "xolo", "d_vest", "d_nose", "d_bags"]: print("   %-10s %s" % [id, compra(id)]); n += 1
	ok("%d compras" % n, n >= 50); ok("armas: %s · en la bodega: %s" % [" ".join(yo.tuyas.keys()), " ".join(K.armero.map(func(q): return q.k))], ["bow", "crossbow", "sniper", "axe", "bat", "revolver", "pistol", "rifle", "machete"].all(func(k): return yo.tuyas.has(k) or K.armero.any(func(q): return q.k == k))); ok("flechas %d → %d" % [antes.bolts, yo.balas.bolts], yo.balas.bolts >= antes.bolts + 10); ok("cargas %d" % yo.cupo, yo.cupo == 105 and yo.cupo0 == 85)
	ok("bodega o mochila con lo comprado", yo.hay("med") == 3 and yo.hay("can") == 5 and yo.hay("water") == 5 and yo.hay("metal") == 6 and yo.hay("kit") == 1); var O: Obra = K.obra; ok("tinaco grande y huerto", O.hecho.has("tank") and O.tope == 10.0 and O.huerto); ok("plaza: banderas, sala, foquitos y huerto", ["garden", "flags", "sofas", "strings", "tank"].all(func(k): return K.plaza.hay.has(k))); ok("perro (%s)" % j.perro.raza, j.perro.hay() and j.perro.raza == "xolo" and j.perro.chaleco and j.con_perro())
	ok("ropa %s, pintura %s, accesorios %s" % [T.ropa, T.pintura, T.acc.keys()], T.ropa == "militar" and T.pintura == "skin4" and T.acc.size() == 4); ok("tesoro a %d m" % (Vector2(T.tesoro[0], T.tesoro[2]).distance_to(Vector2(yo.p.x, yo.p.z)) if T.tesoro.size() else -1.0), T.tesoro.size() == 3 and j.marcas().any(func(m): return m.has("x")))
	# otra vez lo mismo
	ok("lo que ya es tuyo no se vende", T.estado(Tienda.de("bow")).t == "Ya lo tienes" and T.estado(Tienda.de("bag1")).act == "" and T.estado(Tienda.de("militar")).t == "Puesta"); T.ponte(Tienda.de("normal")); T.ponte(Tienda.de("acc_cap")); ok("se cambia y se quita", T.ropa == "normal" and not T.acc.has("acc_cap"))
	# guardar y cargar
	var D: Dictionary = bytes_to_var(var_to_bytes(j.guardado.datos())); var t0 := T.tesoro.duplicate(); B.x.pun = 200.0; D.habil = B.guarda(); T.carga({}); B.carga({}); ok("vacío: sin perro ni adornos", not j.perro.hay() and not K.plaza.hay.has("flags") and T.tesoro.is_empty() and B.nv.pun == 0); yo.cupo0 = 30; j.guardado.pon(D); await esp(.3)
	ok("al cargar vuelve todo", T.tiene("dog") and j.perro.raza == "xolo" and yo.cupo == 105 and T.ropa == "normal" and T.acc.size() == 3 and K.plaza.hay.has("strings") and T.tesoro == t0 and B.nv.pun == 2 and T.rev == 1); print("   tienda guardada: ", D.tienda)
func parte2() -> void: # lo que cambia en el juego
	prept(); da(99999); await pon(OX, OZ + 30.0, 0.0)
	# silenciador y mira
	yo.tuyas = {"pistol": true, "rifle": true, "sniper": true, "axe": true}; yo.arma = "pistol"; yo.carg = {"pistol": 12, "rifle": 30, "sniper": 5}; ok("pistola normal: ruido %.0f" % yo.suya("pistol").ruido, yo.suya("pistol").ruido > 20.0); compra("silencer"); ok("con silenciador: ruido %.0f" % yo.suya("pistol").ruido, yo.suya("pistol").ruido == 12.0 and yo.suya("pistol").has("calla")); ok("los demás no cambian", not yo.suya("rifle").has("calla"))
	var z := zombi(30.0, 24.0); z.sigue = false; z.corre = false; yo.b_fuego = true; await esp(.3); yo.b_fuego = false; ok("dispara callado y no lo llama", yo.carg.pistol < 12 and not z.sigue); j.zombies.quita(z)
	var a0: float = yo.suya("rifle").abre[0]; compra("scope"); ok("mira: abre %.4f → %.4f" % [a0, yo.suya("rifle").abre[0]], is_equal_approx(yo.suya("rifle").abre[0], a0 * .45) and yo.suya("rifle").has("mira")); yo.arma = "rifle"; yo.b_apunta = true; await esp(1.0); var f0: float = j.cam.fov; ok("acerca más la vista (%.0f°)" % f0, f0 < 36.0); yo.b_apunta = false; await esp(.8)
	# habilidades
	for k in ["res", "fue", "pun", "sig"]: B.x[k] = 0.0; B.nv[k] = 0
	yo.energia = 100.0; yo.b_corre = true; h.palanca = Vector2(0, -1); await esp(3.0); var g0 := 100.0 - yo.energia; yo.b_corre = false; h.palanca = Vector2.ZERO; ok("correr 3 s enseña resistencia (%.1f) y gasta %.1f" % [B.x.res, g0], B.x.res > 2.0 and B.x.res < 3.6); B.suma("res", 3300.0); ok("nivel máximo %d, gasta el %.0f%%" % [B.nv.res, B.cansa() * 100.0], B.nv.res == 10 and is_equal_approx(B.cansa(), .65))
	await pon(OX, OZ + 30.0, 0.0); yo.energia = 100.0; yo.b_corre = true; h.palanca = Vector2(0, -1); await esp(3.0); var g1 := 100.0 - yo.energia; yo.b_corre = false; h.palanca = Vector2.ZERO; ok("con nivel 10 gasta menos (%.1f → %.1f)" % [g0, g1], g1 < g0 * .75)
	await pon(OX, OZ + 30.0, 0.0); z = zombi(1.2); yo.arma = "axe"; z.hp = 500.0; yo.machetea(); await esp(.5); var d0 := 500.0 - z.hp; ok("golpe con hacha (%.0f) enseña fuerza (%.0f)" % [d0, B.x.fue], d0 > 0.0 and B.x.fue >= 4.0); j.zombies.quita(z)
	z = zombi(6.0); z.hp = 5000.0; yo.arma = "rifle"; yo.carg.rifle = 30; yo.b_apunta = true; await esp(.6); apunta_a(Vector3(z.p.x, z.y + 1.1, z.p.y)); await esp(.2); apunta_a(Vector3(z.p.x, z.y + 1.1, z.p.y)); yo.b_fuego = true; await esp(1.2); yo.b_fuego = false; yo.b_apunta = false; ok("atinar enseña puntería (%.0f)" % B.x.pun, B.x.pun >= 3.0); j.zombies.quita(z)
	await pon(OX, OZ + 30.0, 0.0); z = zombi(20.0); z.sigue = false; z.yaw += PI; yo.postura(1); h.palanca = Vector2(0, -.6); await esp(1.5); h.palanca = Vector2.ZERO; yo.postura(0); ok("pasar agachado cerca enseña sigilo (%.1f)" % B.x.sig, B.x.sig > .6); j.zombies.quita(z)
	var s0: float = B.x.sig; compra("xp2"); B.suma("sig", 10.0); ok("doble experiencia (+%.0f)" % (B.x.sig - s0), is_equal_approx(B.x.sig - s0, 20.0)); j.tiempo.min_ += 1500.0; K.minuto = j.tiempo.min_; s0 = B.x.sig; B.suma("sig", 10.0); ok("se acaba al día siguiente", is_equal_approx(B.x.sig - s0, 10.0)); B.suma("fue", 9999.0); ok("trabaja más rápido: %.2f" % B.trabajo(), is_equal_approx(B.trabajo(), .65))
	# linterna
	hora(23.0); await esp(1.0); j.tiempo.apagada = false; await esp(.6); var r0: float = j.tiempo.linterna.spot_range; compra("lamp"); await esp(.3); ok("linterna %.0f → %.0f m" % [r0, j.tiempo.linterna.spot_range], j.tiempo.linterna.spot_range > r0 * 1.9); hora(10.0)
	# huerto, tinaco
	compra("garden"); compra("bigtank"); var O: Obra = K.obra; O.agua = 0.0; O.verdura = 0.0; O.paso(.1, 480.0); ok("en 8 h: 1 comida (%.2f) y agua (%.2f)" % [O.verdura, O.agua], is_equal_approx(O.verdura, 1.0) and O.agua > 2.6); O.paso(.1, 9000.0); ok("topes: 4 comidas y 10 botellas (%.0f, %.0f)" % [O.verdura, O.agua], O.verdura == 4.0 and O.agua == 10.0)
	await en(10, -28.0, 0); ok("«%s»" % j.letrero(), j.letrero() == "Cosechar el huerto (4 comidas)"); var c0 := yo.hay("can"); j.usa(); await esp(.3); ok("cosecha (%d → %d)" % [c0, yo.hay("can") + K.guardado("can")], yo.hay("can") + K.guardado("can") >= c0 + 4 and O.verdura < .1); ok("«%s»" % j.letrero(), j.letrero() == "Huerto")
	# tesoro
	compra("treasure"); var t: Array = T.tesoro; yo.lleva_a(Vector3(t[0] + 1.0, t[1], t[2])); await j.cerca(yo.p, 20.0); await esp(.3); ok("«%s»" % j.letrero(), j.letrero() == "Abrir el escondite"); yo.bolsa = {}; var hechos0: int = j.lugares.hechos.size(); j.usa(); await esp(3.4); ok("trae cosas (%s)" % str(yo.bolsa), yo.bolsa.size() + int(yo.balas.pistol > 0) > 0 and T.tesoro.is_empty() and j.lugares.hechos.size() == hechos0); ok("ya no se marca", not j.marcas().any(func(m): return m.has("x")))
	# caer y levantarse ahí mismo
	await pon(OX, OZ + 30.0, 0.0); da(0); T.rev = 0; ok("sin nada no se ofrece", T.puede_revivir() == ""); da(300); ok("«%s»" % T.puede_revivir(), T.puede_revivir() != ""); yo.bolsa = {"can": 3}; yo.inmune = 0.0; yo.golpeado(500); ok("caes", not yo.vivo); await vista(2.3); ok("ventana con las dos opciones", h.abierta(h.muerte) and busca("Despertar en el refugio") != null and busca(T.puede_revivir()) != null); await pica(busca(T.puede_revivir())); await esp(.4); ok("te levantas ahí con tu mochila (%s, %d Viales)" % [yo.vivo, T.viales()], yo.vivo and yo.hay("can") == 3 and T.viales() == 0 and yo.p.distance_to(Vector3(OX, yo.p.y, OZ + 30.0)) < 3.0); yo.inmune = 9999.0
func parte3() -> void: # el perro: te sigue, avisa, muerde, sube contigo y cuenta para las misiones
	prept(); da(99999); await pon(OX, OZ + 60.0, 0.0); compra("dog"); var D: Perro = j.perro; await esp(.3); ok("aparece a tu lado (%.1f m)" % D.a.p.distance_to(aqui()), D.hay() and D.a.p.distance_to(aqui()) < 3.0)
	h.palanca = Vector2(0, -1); await esp(5.0); var d1: float = D.a.p.distance_to(aqui()); yo.b_corre = true; yo.energia = 100.0; await esp(4.0); var d2: float = D.a.p.distance_to(aqui()); h.palanca = Vector2.ZERO; yo.b_corre = false; ok("te sigue caminando (%.1f m) y corriendo (%.1f m)" % [d1, d2], d1 < 5.0 and d2 < 9.0); await esp(6.0); ok("se sienta (%s, %s) a %.1f m" % [D.a.est, D.a.c.b, D.a.p.distance_to(aqui())], D.a.est == "sienta")
	ok("pisa el suelo", absf(D.a.y - j.mundo.piso(D.a.p, D.a.y + .4)) < .15); var z := zombi(9.0); z.hp = 60.0; var b0: int = j.misiones.cuenta.get("kill", 0); var s := 0.0
	while z.vivo and s < 12.0: await esp(.25); s += .25
	ok("muerde y lo acaba en %.1f s (mordidas que matan %d)" % [s, D.bajas], not z.vivo and D.bajas == 1); await esp(.5); ok("regresa contigo", D.enemigo == null)
	yo.lleva_a(yo.p + Vector3(0, 0, -80)); await esp(.4); ok("si te vas lejos, aparece junto a ti (%.1f m)" % D.a.p.distance_to(aqui()), D.a.p.distance_to(aqui()) < 4.0)
	var v: Autos.Auto = j.autos.L[0]; var bd := INF
	for w in j.autos.L: var d: float = w.p.distance_to(yo.p); if d < bd: bd = d; v = w
	yo.lleva_a(v.p + Vector3(2.5, 0, 0)); await esp(.3); j.autos.sube(v); await esp(.5); ok("en el carro no se ve", yo.auto != null and not D.a.c.visible); j.autos.baja(); await esp(.5); ok("al bajar está contigo (%.1f m)" % D.a.p.distance_to(aqui()), D.a.c.visible and D.a.p.distance_to(aqui()) < 4.5)
	compra("d_nose"); T.t_huele = 0.0; T.paso(.1); ok("huele %d lugares" % T.huele.size(), T.huele.size() > 0); ok("cuenta para las misiones", j.misiones.cumple("perro")); var u := Time.get_ticks_usec(); for i in 300: D.paso(.033)
	print("   costo del perro: %.3f ms" % ((Time.get_ticks_usec() - u) / 300000.0)); u = Time.get_ticks_usec(); for i in 20: T.t_huele = 0.0; T.paso(.1)
	print("   costo del olfato: %.3f ms cada 1.5 s" % ((Time.get_ticks_usec() - u) / 20000.0))
func camara(c: Vector3, d: float, g: float, alto: float, fov := 40.0) -> void: j.cam.fov = fov; j.cam.look_at_from_position(c + Vector3(sin(g) * d, alto, cos(g) * d), c)
func parte4() -> void: # las pantallas
	prept(); get_viewport().disable_3d = false; da(1240); T.dia = Tienda.hoy(); T.racha = 3; await vista(1.0); await pica(h.b_pausa); await vista(.5); await foto("a_pausa"); ok("botón Tienda", busca("Tienda") != null); await pica(busca("Tienda")); await vista(.5); ok("se abre", h.abierta(h.vitrina.p) and j.pausado and not h.abierta(h.panel)); await foto("a_viales")
	for q in Tienda.PEST.slice(1): await pica(busca(q[1])); await vista(.3); await foto("a_" + q[0])
	await pica(busca("Ropa")); await vista(.2); var bs: Array = h.botones.filter(func(b): return b.d.get("id") == "lenador"); await pica(bs[0], .05); await vista(.3); ok("primer toque pregunta", h.vitrina.duda == "lenador" and T.viales() == 1240); await foto("b_duda"); await vista(3.2); ok("se le olvida a los 3 s", h.vitrina.duda == ""); bs = h.botones.filter(func(b): return b.d.get("id") == "lenador"); await pica(bs[0], .05); await pica(bs[0], .01); ok("doble toque rápido no compra", T.viales() == 1240); await vista(.5); bs = h.botones.filter(func(b): return b.d.get("id") == "lenador"); await pica(bs[0]); await vista(.3); ok("segundo toque compra (%d, %s)" % [T.viales(), T.ropa], T.viales() == 740 and T.ropa == "lenador"); await foto("b_comprado")
	await pica(busca("Cerrar")); await vista(.4); ok("se cierra y sigue el juego", not j.pausado and not h.ocupada()); B.suma("res", 200.0); B.suma("fue", 75.0); B.suma("pun", 900.0); await pica(h.obj); await vista(.4); await pica(busca("Habilidades")); await vista(.3); await foto("b_habil"); await pica(busca("Cerrar")); await vista(.3); T.rev = 1; yo.inmune = 0.0; yo.golpeado(500); await vista(2.5); await foto("b_caiste")
func retrata(n: String, sx: String) -> void:
	yo.dibuja(.016); Esqueleto.sube(); await vista(.25); var c: PackedStringArray = j.arg.get("cam", "2.75,.35,.25,.98").split(","); camara(yo.p + Vector3(0, float(c[3]), 0), float(c[0]), yo.rumbo + float(c[1]), float(c[2])); await foto("r_%s_%s%s" % [sx, n, j.arg.get("suf", "")])
func parte5() -> void: # la ropa: ids=moto,policia… sx=m
	prept(); h.visible = false; hora(15.0); await pon(OX, OZ + 30.0, 0.0); await j.cerca(yo.p, 30.0); get_viewport().disable_3d = false; yo.arma = "mano"; yo.rumbo = 0.0; j.personaje(j.arg.get("sx", "m")); await esp(.6); j.pausado = true; await vista(.6)
	for k: String in j.arg.get("ids", "normal,lenador,granjero,harapos,deportivo,estudiante,moto,mecanico,vaquero,policia,militar").split(","):
		var q := k.split("+"); T.acc = {}; T.ropa = q[0]
		for i in range(1, q.size()): T.acc[q[i]] = true
		yo.ropa(T.ropa, T.acc.keys()); await retrata(k.replace("+", "_"), yo.sexo)
func parte6() -> void: # razas del perro, en la calle
	prept(); da(99999); h.visible = false; hora(15.0); await pon(OX, OZ + 30.0, 0.0); await j.cerca(yo.p, 30.0); get_viewport().disable_3d = false; compra("dog"); var D: Perro = j.perro; j.pausado = true
	for k in Perro.RAZA: T.es[k] = true; D.pon(k); for c in ["quieto", "corre", "sienta", "muerde"]: D.a.p = Vector2(OX, OZ + 27.0); D.a.y = j.mundo.piso(D.a.p, .5); D.a.yaw = 1.2; D.a.c.visible = true; pone(D, c); await vista(.2); camara(Vector3(D.a.p.x, D.a.y + .38, D.a.p.y), 2.3, 1.95, .35); await foto("p_%s_%s" % [k, c])
func pone(D: Perro, c: String) -> void:
	D.a.c.a = c; D.a.c.t = .4; D.a.c.fase = .4; j.fauna.coloca(D.a); D.a.c.escribe(); Paleta.una.sube()
func parte7() -> void: # adornos de la plaza, de día y de noche, y las pinturas de las armas
	prept(); da(99999); h.visible = false; for k in ["garden", "flags", "sofas", "strings", "bigtank"]: compra(k)
	K.etapa = 3; K.lumbre = 1000.0; K.fuego = true; K.prendio = true; K.mundo_al_dia()
	hora(15.0); await en(0, -16, 180, -6); await j.cerca(yo.p, 40.0); get_viewport().disable_3d = false; await vista(1.0)
	for q in [["sala", Vector3(-3.2, 2.2, -10.5), Vector3(0, .6, -4.4)], ["huerto", Vector3(5.5, 2.4, -26.0), Vector3(10, .5, -31)], ["banderas", Vector3(-12, 3.2, -28), Vector3(-30, 3.4, -41)], ["plaza", Vector3(-20, 6.0, -22), Vector3(0, 1.0, 0)]]:
		j.pausado = true; await ojo(q); await foto("z_" + q[0]); j.pausado = false
	hora(21.5); await vista(3.0); j.pausado = true; await ojo(["", Vector3(-15, 3.0, -17), Vector3(0, 2.0, 0)]); await foto("z_noche"); j.pausado = false; hora(15.0); await vista(2.0)
	for k in ["skin0", "skin1", "skin2", "skin3", "skin4"]:
		yo.tuyas["rifle"] = true; yo.arma = "rifle"; yo.pinta_armas(k); yo.b_apunta = true; await esp(.8); j.pausado = true; await vista(.2); var c := yo.p + Vector3(0, 1.35, 0); camara(c + Vector3(0, 0, 0), 1.5, yo.rumbo - 1.2, .25); await foto("z_" + k); j.pausado = false
func ojo(q: Array) -> void: var O := K.plaza.v3(Vector2.ZERO); j.cam.fov = 55.0; j.cam.look_at_from_position(O + q[1], O + q[2]); await vista(.3)
func parte9() -> void: # el soldado infectado, junto a uno normal
	prept(); h.visible = false; hora(15.0); await pon(OX, OZ + 30.0, 0.0); await j.cerca(yo.p, 30.0); get_viewport().disable_3d = false; var q := Vector2(yo.p.x, yo.p.z) + Vector2(0, -6.0); j.zombies.quietos = true; var L := []
	for i in 3: var z: Zombies.Zombi = j.zombies.crea(q + Vector2(i * 1.5 - 1.5, 0), i != 1); z.yaw = PI * .1; L.append(z)
	await esp(.6); j.pausado = true; Paleta.una.sube(); var b: float = j.mundo.base(q); mira(Vector3(q.x - .6, b + 1.5, q.y + 3.3), Vector3(q.x, b + 1.0, q.y)); for i in 10: await cuadro()
	await foto("s_soldado"); mira(Vector3(q.x - 1.2, b + 1.7, q.y + 1.3), Vector3(q.x - 1.5, b + 1.5, q.y)); for i in 10: await cuadro()
	await foto("s_soldado2"); ok("son soldados", L[0].mil and not L[1].mil)
