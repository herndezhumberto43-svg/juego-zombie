extends Node
# prueba de la pelea y la mochila con toques simulados (solo en el taller). parte=1..4
const OX := -120.0; const OZ := -48.0 # tramo despejado de la avenida
var j: Node3D; var h: Hud; var yo: Jugador; var mal := 0; var F := "/ruta/al/taller/nuevo/pel_"
func ok(t: String, c: bool) -> void: print("BIEN  " if c else "MAL   ", t); mal += 0 if c else 1
func toca(i: int, p: Vector2, si: bool) -> void: var e := InputEventScreenTouch.new(); e.index = i; e.position = p; e.pressed = si; get_viewport().push_input(e, true)
func arrastra(i: int, p: Vector2, r: Vector2) -> void: var e := InputEventScreenDrag.new(); e.index = i; e.position = p; e.relative = r; get_viewport().push_input(e, true)
func centro(c: Control) -> Vector2: return c.get_global_rect().get_center()
func pica(c: Control, s := .1) -> void:
	if c == null: print("MAL   botón que no está"); mal += 1; return
	var p := centro(c); toca(0, p, true); await esp(.05); toca(0, p, false); await esp(s)
func con_misiones() -> bool: return false # los infectados de la primera misión llegan solos y estorban en las pruebas que miden otra cosa
func vigila() -> void: # si alguien mata al personaje a media prueba, que se sepa quién y dónde
	var hp := yo.hp
	while is_instance_valid(j) and is_instance_valid(yo):
		await get_tree().process_frame
		if not is_instance_valid(yo) or not is_instance_valid(j): return
		if yo.hp < hp - .5: print("   golpe: %.0f → %.0f en %s · más cerca: %s" % [hp, yo.hp, yo.p, j.zombies.zs.filter(func(z): return z.p.distance_to(Vector2(yo.p.x, yo.p.z)) < 4.0).map(func(z): return [snappedf(z.p.distance_to(Vector2(yo.p.x, yo.p.z)), .1), z.mil])])
		hp = yo.hp
func esp(s: float) -> void: # tiempo del juego; aquí dibuja lento y se adelanta a cuadros de 1/30
	var t := 0.0
	while t < s: await get_tree().process_frame; t += 1.0 / 30
func vista(s := .3) -> void: await get_tree().create_timer(s).timeout
func busca(t: String) -> Control:
	for b in h.botones: if b.texto == t and b.is_visible_in_tree(): return b
	return null
func celda(k: String, l: String) -> Control:
	for b in h.botones: if b.d.get("k") == k and b.d.get("l") == l and b.is_visible_in_tree(): return b
	return null
var sin_dibujo := DisplayServer.get_name() == "headless"
func cuadro() -> Signal: return get_tree().process_frame if sin_dibujo else RenderingServer.frame_post_draw # sin pantalla no hay dibujo que esperar
func foto(n: String) -> void:
	if sin_dibujo: await get_tree().process_frame; return
	get_viewport().disable_3d = false; await cuadro(); await cuadro(); get_viewport().get_texture().get_image().save_png(F + n + ".png"); if not "mira=1" in OS.get_cmdline_user_args(): get_viewport().disable_3d = true
func monton(k: String, arma := false) -> Cosas.Monton: # uno solo con esa cosa, aquí al lado
	var it := {} if arma else {k: 1}
	if k == "kit": it = {"kit": 1, "tela": 3, "tornillos": 6}
	return j.cosas.pon(Vector3(OX + 2.0, 0, OZ + (28.0 if arma else 22.0)), it, [{"k": k, "d": 100.0, "nueva": true}] if arma else [])
func puestos() -> Array:
	var L := []
	for g in j.ciudad.grupos: L.append_array(g.qs)
	return L
func carro() -> Dictionary: # un sedán de la calle, con su lugar libre atrás
	for q in puestos(): if j.ciudad.ids[q.id] in ["v01_0", "v02_0", "v03_0"] and q.casa < 0:
		var a: Vector3 = q.t.basis.x.normalized(); var p: Vector3 = q.t.origin + a * 3.4; if not j.mundo.dentro(p + Vector3(0, .5, 0), .4) and not j.mundo.dentro(q.t.origin + a * 4.4 + Vector3(0, .5, 0), .4) and absf(q.t.origin.y) < .1: return {"c": q.t.origin, "a": a}
	return {}
func pon(x: float, z: float, g: float) -> void: j.ve(x, z, g, -3.0); yo.vy = 0.0; await esp(.1)
func zombi(d: float, lado := 0.0) -> Zombies.Zombi: var f := -Vector2(sin(yo.cy), cos(yo.cy)); var z: Zombies.Zombi = j.zombies.crea(Vector2(yo.p.x, yo.p.z) + f * d + f.orthogonal() * lado); z.corre = false; z.hp = 100.0; z.c.scale = Vector3.ONE; z.yaw = atan2(-f.x, -f.y); j.zombies.coloca(z); return z
func _ready() -> void:
	j = load("res://juego.tscn").instantiate(); j.set_meta("fijo", true); add_child(j); while not j.listo: await get_tree().process_frame
	h = j.hud; yo = j.yo; j.pon_zombis(0); vigila(); if not con_misiones(): j.misiones.H.espera = INF
	if (get_script() as Script).resource_path.get_file() in ["manejo.gd", "fuera.gd"]: for z in j.zombies.zs.duplicate(): j.zombies.quita(z) # los cinco que esperan en la plaza matan a quien se queda quieto
	get_viewport().disable_3d = true; await esp(.2); var n := "1"
	for a in OS.get_cmdline_user_args(): if a.begins_with("parte="): n = a.split("=")[1]
	await call("parte" + n); print("PELEA %s: " % n, "todo bien" if mal == 0 else "%d mal" % mal)
	if Idioma.en: # lo que se mostró y quedó en español o a medias
		for q: String in Idioma.faltan: print("FALTA ", JSON.stringify(q))
		var es := RegEx.create_from_string("(?i)[áéíóúñ¿¡]|\\b(de|del|la|las|el|los|que|tu|tus|con|para|se|una?|por|en|al|te|hay|ya|lo|sin|más|y)\\b"); var nom := RegEx.create_from_string("(?i)Raúl|Lucía|Tomás|Sofía|Gran Vía|San Isidro|Bahía Serena|Los Álamos|Las Lomas|El Mirador|La Canasta|El Descanso|Español|[A-ZÁÉÍÓÚ][a-záéíóúñ]+ y [A-Z]")
		for q: String in Idioma.memo: if not Idioma.faltan.has(q) and es.search(nom.sub(Idioma.memo[q], "", true)): print("MEZCLA ", JSON.stringify(q), " => ", JSON.stringify(Idioma.memo[q]))
	get_tree().quit(mal)
func parte1() -> void: # caminar, correr, saltar, agacharse
	await pon(0 + OX, 30 + OZ, 0); var p0 := yo.p; toca(0, Vector2(180, 500), true); arrastra(0, Vector2(180, 420), Vector2(0, -80)); await esp(1.5); ok("la palanca camina al frente (%.2f m, %.2f m/s)" % [p0.z - yo.p.z, yo.hs], p0.z - yo.p.z > 2.5 and absf(yo.hs - 2.6) < .1)
	var c := yo.cy; toca(1, Vector2(800, 300), true); arrastra(1, Vector2(860, 300), Vector2(60, 0)); await esp(.2); ok("otro dedo gira la cámara", absf(angle_difference(c, yo.cy)) > .2); toca(1, Vector2(860, 300), false); yo.cy = 0.0
	toca(2, centro(h.b_corre), true); toca(2, centro(h.b_corre), false); await esp(1.0); ok("corre (%.2f m/s) y gasta energía (%.0f)" % [yo.hs, yo.energia], yo.hs > 5.2 and yo.energia < 95 and yo.corriendo)
	toca(2, centro(h.b_salta), true); toca(2, centro(h.b_salta), false); var mx := 0.0; var z0 := yo.p.z
	for i in 30: await esp(.03); mx = maxf(mx, yo.p.y)
	ok("salto corriendo: sube %.2f m y avanza %.1f m" % [mx, z0 - yo.p.z], mx > .7 and mx < 1.1 and z0 - yo.p.z > 3.0 and yo.p.y < .2)
	toca(2, centro(h.b_agacha), true); toca(2, centro(h.b_agacha), false); await esp(.6); ok("se agacha, deja de correr (%.2f m/s)" % yo.hs, yo.pie == 1 and not yo.b_corre and yo.hs < 1.6 and h.b_agacha.activo)
	toca(2, centro(h.b_acuesta), true); toca(2, centro(h.b_acuesta), false); await esp(.8); ok("se acuesta (%.2f m/s)" % yo.hs, yo.pie == 2 and yo.hs < .9); toca(2, centro(h.b_salta), true); toca(2, centro(h.b_salta), false); await esp(.5); ok("brincar acostado levanta", yo.pie == 0)
	toca(0, Vector2(180, 420), false); await esp(.8); ok("suelta y se detiene", yo.hs < .05); var px := -131.0; var pz := -70.0
	while pz > -112.0:
		px = -131.0
		while not j.mundo.dentro(Vector3(px, .9, pz), .05) and px > -150: px -= .05
		if px > -149 and j.mundo.dentro(Vector3(px, .9, pz + .6), .05) and j.mundo.dentro(Vector3(px, .9, pz - .6), .05) and j.mundo.dentro(Vector3(px, 2.9, pz), .05): break
		pz -= 1.0
	await j.cerca(Vector3(px, 0, pz)); await pon(px + 1.4, pz, 90); toca(0, Vector2(180, 500), true); arrastra(0, Vector2(180, 420), Vector2(0, -80)); await esp(1.2); ok("la pared (x = %.2f) lo detiene en x = %.2f y la cámara queda afuera" % [px, yo.p.x], yo.p.x > px + .2 and yo.p.x < px + .6 and j.cam.position.x > px); toca(0, Vector2(180, 420), false)
	var sitios := true; for i in 200: var p: Vector2 = j.sitio(5.0); if j.mundo.dentro(Vector3(p.x, .5, p.y), .2): sitios = false
	ok("los lugares libres no caen dentro de nada", sitios); var k := carro(); await j.cerca(k.c); var q: Vector3 = k.c + k.a * 3.4; await pon(q.x, q.z, 0); yo.cy = atan2(k.a.x, k.a.z); toca(0, Vector2(180, 500), true); arrastra(0, Vector2(180, 420), Vector2(0, -80)); await esp(1.0); ok("no se sube al carro caminando (y %.2f, a %.2f m del centro)" % [yo.p.y, yo.p.distance_to(k.c)], yo.p.y < .2 and yo.p.distance_to(k.c) > 1.8); toca(0, Vector2(180, 420), false); yo.p = k.c + Vector3(0, 3, 0); yo.vy = -.1; await esp(1.2); ok("cae sobre el techo del carro (y %.2f)" % yo.p.y, yo.p.y > 1.0 and yo.p.y < 1.5)
	yo.hp = 100.0; yo.p = Vector3(OX, 9.0, OZ + 20); yo.vy = -.1; yo.cima = INF; await esp(1.6); ok("caer de 9 m lastima (salud %.0f)" % yo.hp, yo.hp < 80 and yo.hp > 0 and yo.p.y == 0.0)
func parte2() -> void: # disparar
	await pon(0 + OX, 30 + OZ, 0); var z := zombi(8.0); j.zombies.quietos = true; var c0: int = yo.carg.pistol; yo.cp = -.02; await esp(.1); apunta_a(z.c.punto(1)); toca(0, centro(h.b_fuego), true); await esp(1.6); ok("mantener disparar tira varias veces (%d → %d)" % [c0, yo.carg.pistol], c0 - yo.carg.pistol >= 3); toca(0, centro(h.b_fuego), false); await esp(.1); var c1: int = yo.carg.pistol; await esp(.5); ok("al soltar deja de tirar", yo.carg.pistol == c1); ok("el infectado recibió daño o cayó (hp %.0f)" % z.hp, z.hp < 100); print("   bajas ", yo.bajas, " brazo apB %.2f" % yo.apB)
	# puntería exacta a la cabeza y al pecho
	for q in [["cabeza", 0, 1], ["pecho", 1, 2]]:
		j.zombies.limpia(); while j.zombies.zs.size(): j.zombies.quita(j.zombies.zs[0])
		z = zombi(10.0); yo.b_apunta = true; yo.carg.pistol = 12; await esp(1.0); apunta_a(z.c.punto(q[1])); await esp(.3); apunta_a(z.c.punto(q[1])); var antes := yo.bajas; var tiros := 0
		while z.vivo and tiros < 6: apunta_a(z.c.punto(q[1])); yo.golpe = 0.0; await esp(.05); apunta_a(z.c.punto(q[1])); yo.b_fuego = true; await get_tree().process_frame; yo.b_fuego = false; await esp(.35); tiros += 1; print("   tiro %d a la %s: hp %.0f, %d cuadros/s, a %.1f m" % [tiros, q[0], z.hp, Engine.get_frames_per_second(), z.p.distance_to(Vector2(yo.p.x, yo.p.z))])
		ok("a 10 m, %s: cae con %d tiros" % [q[0], tiros], not z.vivo and yo.bajas == antes + 1 and tiros <= [5, 6][q[1]])
	ok("queda el cuerpo tirado", j.zombies.muertos.size() == 1); yo.b_apunta = false; yo.carg.pistol = 3; var r: int = yo.balas.pistol; await pica(h.b_recarga, .1); ok("empieza a recargar", yo.recarga > 0); await esp(1.5); ok("recargó: %d en el arma y %d de reserva" % [yo.carg.pistol, yo.balas.pistol], yo.carg.pistol == 12 and yo.balas.pistol == r - 9)
	await pica(h.armas[0], .6); ok("toca el rifle y lo toma", yo.arma == "rifle" and h.armas[0].d.en); yo.carg.rifle = 2; yo.b_fuego = true; await esp(1.2); yo.b_fuego = false; ok("sin balas en el rifle recarga solo", yo.recarga > 0 and yo.carg.rifle == 0); await esp(2.2); ok("rifle lleno (%d)" % yo.carg.rifle, yo.carg.rifle == 24 and yo.cargT < 0)
	var n0: int = j.efec.hoyos.multimesh.instance_count; yo.da_arma("shotgun"); await esp(.5); ok("tercera larga cabe (2 largas)", yo.lleva("larga").size() == 2 and yo.carg.shotgun == 6); z = zombi(4.0); yo.b_apunta = true; await esp(1.0); apunta_a(z.c.punto(1)); await pica(h.b_fuego, .5); ok("escopetazo a 4 m (hp %.0f)" % z.hp, z.hp < 30 or not z.vivo); yo.b_apunta = false
	yo.da_arma("sniper"); await esp(.3); ok("con dos largas, la que traías queda en el suelo", yo.lleva("larga").size() == 2 and not yo.tuyas.has("shotgun") and j.cosas.cerca(yo.p) != null and yo.arma == "sniper"); yo.dur.sniper = .2; yo.b_fuego = true; await esp(1.4); yo.b_fuego = false; ok("se rompe por el uso", yo.estado("sniper") == 0.0); var c: int = yo.carg.sniper; yo.b_fuego = true; await esp(1.0); yo.b_fuego = false; ok("rota no dispara", yo.carg.sniper == c)
func sueltos() -> int: return j.zombies.zs.filter(func(z): return not z.fijo).size() # sin contar los que estorban en la plaza del refugio
func parte8() -> void: # opciones y tabla de lo que pesa
	for k in 4: toca(0, centro(h.b_pausa), true); toca(0, centro(h.b_pausa), false); await vista(.05)
	await vista(.4); ok("abrir y cerrar rápido queda entero (%s, %.2f)" % [h.abierta(h.panel), h.panel.modulate.a], h.abierta(h.panel) == j.pausado and (h.panel.modulate.a > .95 if h.abierta(h.panel) else not h.panel.visible)); if not h.abierta(h.panel): await pica(h.b_pausa); await vista(.3)
	await pica(busca("Ajustes")); await vista(.4); await pica(busca("50")); ok("pone 50 zombies (%d, y %d en la plaza)" % [sueltos(), j.zombies.zs.size() - sueltos()], sueltos() == 50 and j.zombies.zs.size() == 55); await pica(busca("No")); ok("sin vibrar", not j.vibra); await pica(busca("Imagen y sonido")); await vista(.1); await pica(busca("Media")); ok("calidad media", j.calidad == "media"); await pica(busca("Sin sombras")); ok("sin sombras", j.sol.directional_shadow_max_distance < 1.0); await pica(busca("Con sombras")); ok("con sombras", j.sol.directional_shadow_max_distance > 10.0); await pica(busca("Listo")); await vista(.3); var c: float = yo.cy; var q: Vector2 = h.panel.get_global_rect().position + Vector2(12, 200); toca(0, q, true); arrastra(0, q + Vector2(40, 0), Vector2(60, 0)); await vista(.1); toca(0, q, false); ok("tocar el panel no mueve la cámara", is_equal_approx(c, yo.cy))
	await pica(busca("Seguir")); await vista(.3); ok("sigue", not j.pausado); await pon(0 + OX, 0 + OZ, 0)
	for z in j.zombies.zs: z.p = j.mundo.empuja(Vector2(OX + randf_range(-4, 4), OZ + randf_range(-8, 8)), .3)
	yo.inmune = 99.0; await esp(4.0); var n: int = j.zombies.zs.filter(func(z): return z.sigue).size(); ok("te persiguen %d de 50" % n, n > 30); ok("ninguno se mete dentro de ti", j.zombies.zs.all(func(z): return z.p.distance_to(Vector2(yo.p.x, yo.p.z)) > .45)); ok("ninguno entra en paredes", j.zombies.zs.all(func(z): return j.mundo.empuja(z.p, .25).distance_to(z.p) < .08))
	await pica(h.b_pausa); await vista(.3); await pica(busca("Ajustes")); await vista(.3); await pica(busca("Imagen y sonido")); await vista(.1); await pica(busca("Ver qué le pesa a la tablet")); ok("arranca la medición", j.prueba != null)
	while j.prueba:
		if j.prueba.t < Prueba.DUR - .5: j.prueba.t = Prueba.DUR - .5; j.prueba.quieto = .5
		await vista(.1)
	await vista(.5); ok("sale la tabla", h.resul.visible and h.resul.modulate.a > .9); ok("vuelven los 50 (%d, y %d en la plaza)" % [sueltos(), j.zombies.zs.size() - sueltos()], sueltos() == 50); await foto("tabla")
func parte9() -> void: # fotos de posturas. lado=m|f
	var s := "f" if "lado=f" in OS.get_cmdline_user_args() else "m"; j.personaje(s); await pon(0 + OX, 27 + OZ, 0); j.zombies.quietos = true; var P := func(n: String, ang := 62.0, d := 2.4, al := 1.35, a := 1.0) -> void: cerca_de(ang, d, al, a); await escena("p%s_%s" % [s, n])
	yo.equipa("rifle"); await esp(.7); yo.b_apunta = true; yo.postura(1); await esp(1.0); await P.call("agachado", 62.0, 2.4, 1.0, .7); yo.postura(2); await esp(1.3); await P.call("acostado", 62.0, 2.7, .9, .25); yo.postura(0); await esp(.9); yo.carg.rifle = 5; yo.recargar(); await esp(.7); await P.call("recarga1", 50.0, 2.0, 1.5, 1.2); await esp(.8); await P.call("recarga2", 50.0, 2.0, 1.5, 1.2); await esp(1.5)
	yo.b_apunta = false; yo.equipa("pistol"); await esp(.6); yo.b_apunta = true; await esp(.6); await P.call("pistola", 50.0, 2.0, 1.5, 1.2); yo.b_apunta = false; yo.equipa("machete"); await esp(.6); yo.b_fuego = true; await esp(.25); await P.call("machete", 40.0, 2.6, 1.4, 1.0); yo.b_fuego = false; await esp(1.0)
	yo.equipa("rifle"); await esp(.6); yo.palanca = Vector2(0, -1); yo.b_corre = true; await esp(.9); await P.call("corre", 75.0, 2.8, 1.2, .95); yo.salta(); await esp(.3); await P.call("salto", 75.0, 3.0, 1.2, 1.0); await esp(1.0); yo.b_corre = false; yo.hp = 15.0; await esp(1.2); await P.call("herido", 62.0, 2.6, 1.3, .95); yo.palanca = Vector2.ZERO; yo.muere(""); await esp(3.0); await P.call("caido", 62.0, 3.0, 1.8, .2)
func parte10() -> void: # correr, correr herido y gatear, con la palanca de verdad
	var s := "f" if "lado=f" in OS.get_cmdline_user_args() else "m"; j.personaje(s); await pon(0 + OX, 27 + OZ, 0); j.zombies.quietos = true; yo.equipa("rifle"); await esp(.6); toca(0, Vector2(180, 500), true); arrastra(0, Vector2(180, 420), Vector2(0, -80)); yo.b_corre = true; await esp(.9)
	for k in 3: cerca_de(75.0, 2.8, 1.2, .95); await escena("q%s_corre%d" % [s, k]); await esp(.13)
	yo.b_corre = false; yo.hp = 15.0; await esp(1.3); print("herido va a %.2f m/s" % yo.hs); cerca_de(62.0, 2.6, 1.3, .95); await escena("q%s_herido" % s); await esp(.3); cerca_de(62.0, 2.6, 1.3, .95); await escena("q%s_herido2" % s); yo.hp = 100.0; yo.postura(2); await esp(1.4)
	for k in 2: cerca_de(70.0, 2.5, .5, .2, 46); await escena("q%s_gatea%d" % [s, k]); await esp(.35)
	toca(0, Vector2(180, 420), false); yo.b_apunta = true; await esp(1.0); cerca_de(88.0, 2.4, .25, .22, 46); await escena("q%s_piso" % s)
func parte11() -> void: # el cargador en la mano, varios momentos
	var s := "f" if "lado=f" in OS.get_cmdline_user_args() else "m"; j.personaje(s); await pon(0 + OX, 27 + OZ, 0); j.zombies.quietos = true; yo.equipa("rifle"); await esp(.7); yo.b_apunta = true; await esp(.6); yo.carg.rifle = 5; yo.recargar()
	for k in 8: await esp(.24); var H := yo.pj.wp[Esqueleto.LH] * yo.pj.esc; mira(yo.to_global(yo.pj.position) + Vector3(-1.1, 1.45, -.9) if false else yo.p + Vector3(-1.15, 1.4, -.75), yo.p + Vector3(.1, 1.25, -.3), 34); print("t %.2f mano %s" % [yo.cargT, H]); await escena("r%s_%d" % [s, k])
func parte5() -> void: # dónde pega cada bala
	await pon(0 + OX, 30 + OZ, 0); j.zombies.quietos = true; var z := zombi(10.0); yo.b_apunta = true; await esp(1.0)
	for k in 6:
		var h0 := z.hp; yo.golpe = 0.0; await esp(.05); apunta_a(z.c.punto(1)); yo.b_fuego = true; await get_tree().process_frame; yo.b_fuego = false; var o: Vector3 = j.cam.position; var d: Vector3 = -j.cam.basis.z; var v := z.c.punto(1) - o; print("  tiro %d: se desvía %.3f m, t %.2f, balas %d, hp %.0f → %.0f, clip %s %.2f, camd %.2f" % [k, (v - d * v.dot(d)).length(), v.dot(d), yo.carg.pistol, h0, z.hp, z.c.b, z.c.w, yo.camd]); await esp(.4)
func mira(ojo: Vector3, a: Vector3, fov := 40.0) -> void: j.pausado = true; j.cam.fov = fov; j.cam.look_at_from_position(ojo, a)
func cerca_de(ang: float, dist: float, alto: float, a := 1.1, fov := 40.0) -> void: var g := yo.rumbo + deg_to_rad(ang); mira(yo.p + Vector3(sin(g) * dist, alto, cos(g) * dist), yo.p + Vector3(0, a, 0), fov)
func escena(n: String, pant := false) -> void: h.raiz.visible = pant; await foto(n); h.raiz.visible = true; j.pausado = false
func parte6() -> void: # fotos: disparo, sangre, balazos
	await pon(0 + OX, 24 + OZ, 0); j.zombies.quietos = true; await pica(h.armas[0], .6); var z := zombi(5.0, .4); yo.b_apunta = true; await esp(1.0); apunta_a(z.c.punto(1)); yo.b_fuego = true; await esp(.12); await get_tree().process_frame; j.pausado = true; await escena("tiro", true); await esp(.02); yo.b_fuego = false; cerca_de(60, 2.6, 1.7, 1.35); await escena("tiro_lado"); await esp(.3)
	apunta_a(z.c.punto(0)); for i in 4: apunta_a(z.c.punto(0)); yo.b_fuego = true; await esp(.1)
	yo.b_fuego = false; await esp(.25); mira(Vector3(z.p.x + 1.9, 1.5, z.p.y + 2.2), Vector3(z.p.x, .7, z.p.y)); await escena("cae"); await esp(1.6); mira(Vector3(z.p.x + 1.9, 2.0, z.p.y + 2.4), Vector3(z.p.x, .1, z.p.y)); await escena("charco")
	await pon(-5.4 + OX, 16.0 + OZ, 60); await esp(.3); yo.cp = .02; for i in 9: yo.b_fuego = true; yo.mirada = Vector2(.05 if i % 2 else -.05, .03 if i % 3 else -.06); await esp(.13)
	yo.b_fuego = false; await esp(.5); await escena("pared", true); await pon(0.0 + OX, 8.0 + OZ, 24); yo.cp = -.16; for i in 8: yo.b_fuego = true; yo.mirada = Vector2(.03 if i % 2 else -.03, 0); await esp(.13)
	yo.b_fuego = false; await esp(.5); await escena("carro", true)
func parte7() -> void: # fotos: comer, beber, curarse, puño, cosas del suelo, carrito
	for s in ["m", "f"]:
		j.personaje(s); await pon(0 + OX, 27 + OZ, 0); yo.b_apunta = false; yo.comida = 10; yo.agua = 10; yo.hp = 50; yo.pon("can", 2); yo.pon("med", 1)
		for q in [["can", .55, "can1"], ["can", 1.35, "can2"], ["water", .95, "agua"], ["med", 1.4, "med"]]: yo.tarea = null; await esp(.3); yo.usa(q[0]); await esp(q[1]); cerca_de(38, 1.9, 1.6, 1.2); await escena(s + "_" + q[2])
		yo.tarea = null; yo.equipa("mano"); await esp(.6); yo.b_fuego = true; await esp(.05); yo.b_fuego = false; await esp(.12); cerca_de(70, 2.3, 1.5, 1.1); await escena(s + "_puno"); await esp(.6); yo.equipa("pistol"); await esp(.4)
	var m: Cosas.Monton = monton("kit"); m.it.can = 1; m.it.water = 1; m.w.append({"k": "axe", "d": 80.0}); j.cosas.pinta(m); mira(m.p + Vector3(1.2, 1.1, 1.3), m.p + Vector3(0, .1, 0)); await escena("monton"); m = monton("shotgun", true); mira(m.p + Vector3(1.0, 1.1, 1.0), m.p); await escena("escopeta"); m = monton("ammo"); mira(m.p + Vector3(.9, .8, .9), m.p + Vector3(0, .1, 0)); await escena("municion")
	for q in puestos(): if j.ciudad.ids[q.id] == "o31_0": var c: Vector3 = q.t.origin; await j.cerca(c); await pon(c.x + 1.3, c.z, 90); mira(c + Vector3(3.2, 1.5, 2.6), c + Vector3(.5, .8, 0), 46); await escena("carrito"); break
func apunta_a(p: Vector3) -> void: # gira la cámara para que el centro caiga en ese punto
	for i in 6: var o: Vector3 = j.cam.position; var d := (p - o).normalized(); yo.cy += angle_difference(atan2(-j.cam.basis.z.x, -j.cam.basis.z.z), atan2(d.x, d.z)) ; yo.cp += asin(d.y) - asin(-j.cam.basis.z.y); yo.camara(j.cam, 0.0001)
func parte3() -> void: # golpes, mordidas, muerte
	await pon(0 + OX, 25 + OZ, 0); j.zombies.quietos = true; await pica(h.armas[3], .6); ok("toma el machete", yo.arma == "machete" and h.b_fuego.texto == "GOLPEAR" and h.b_recarga.nada); var z := zombi(1.7); var v := yo.pj.acc; await pica(h.b_fuego, .05); ok("empieza el machetazo", yo.sw >= 0 and yo.pj.acc != null and yo.pj.acc.n.contains("slash")); await esp(.5); ok("el machetazo pega (hp %.0f)" % z.hp, z.hp < 100 or not z.vivo); toca(0, centro(h.b_fuego), true); await esp(2.5); toca(0, centro(h.b_fuego), false); ok("varios machetazos lo tumban", not z.vivo)
	await pica(h.armas[4], .6); ok("manos libres", yo.arma == "mano"); z = zombi(1.4); toca(0, centro(h.b_fuego), true); await esp(.4); ok("puñetazo: guardia %.2f" % yo.pw, yo.pw > .9); await esp(3.5); toca(0, centro(h.b_fuego), false); ok("los puños también tumban (hp %.0f)" % z.hp, z.hp < 50); while j.zombies.zs.size(): j.zombies.quita(j.zombies.zs[0])
	j.zombies.quietos = false; yo.hp = 100.0; z = zombi(6.0); var s0 := z.p; await esp(1.0); ok("te ve y se acerca", z.sigue and z.p.distance_to(s0) > .5); yo.comida = 50.0; await esp(8.0); ok("te alcanza y muerde (salud %.0f)" % yo.hp, yo.hp < 100 and z.p.distance_to(Vector2(yo.p.x, yo.p.z)) > .6)
	var hp := yo.hp; yo.hp = 5.0; await esp(3.0); ok("mueres", not yo.vivo and yo.hp == 0.0); await vista(2.2); await esp(.3); ok("sale la pantalla de caída", h.abierta(h.muerte)); await pica(busca("Despertar en el refugio"), .3)
	var lim := Time.get_ticks_msec() + 20000
	while Time.get_ticks_msec() < lim and (not yo.vivo or h.tapado): await get_tree().process_frame
	ok("despiertas en el refugio con salud 60 y un respiro", yo.vivo and yo.hp == 60.0 and yo.inmune > 2.0 and j.colonia.aqui() and not h.abierta(h.muerte)); await vista(.8); await esp(.3); ok("el cuerpo vuelve a estar de pie", yo.pj.acc == null)
	j.pon_zombis(25); await esp(.3); ok("vuelven 25", j.zombies.zs.size() == 25); j.zombies.mata(j.zombies.zs[0], 0.0); j.zombies.vuelven[0] = .2; await esp(1.0); ok("sale otro lejos de ti", j.zombies.zs.size() == 25 and j.zombies.zs[-1].p.distance_to(Vector2(yo.p.x, yo.p.z)) > 20)
func parte4() -> void: # mochila y suelo
	await pon(0 + OX, 20 + OZ, 0); yo.comida = 30.0; yo.agua = 99.0; await pica(h.ranuras[0], .2); ok("come y sale el avance", yo.tarea != null and h.letrero.p >= 0.0); await esp(2.4); ok("comió (hambre %.0f, latas %d)" % [yo.comida, yo.tengo("can")], absf(yo.comida - 70) < 1 and yo.tengo("can") == 1); await pica(h.ranuras[1], .1); ok("no toma agua si no tiene sed", yo.tarea == null and h.toast.t == "No tienes sed"); yo.hp = 40; await pica(h.ranuras[2], .2); ok("se venda", yo.tarea != null); yo.b_apunta = true; await esp(.1); ok("apuntar interrumpe", yo.tarea == null and yo.tengo("med") == 1); yo.b_apunta = false
	var m: Cosas.Monton = monton("kit"); await pon(m.p.x + 1.0, m.p.z, 90); await vista(.2); await esp(.2); ok("letrero: " + h.letrero.t, h.letrero.t == "Ver lo que hay en el suelo"); await pica(h.b_usar, .2); await vista(.4); ok("USAR abre la mochila y pausa", h.abierta(h.mochila.p) and j.pausado); await foto("inv1"); await pica(celda("tela", "otra")); await vista(.3); await foto("inv2"); await pica(busca("LLEVAR TODO")); ok("se lleva la tela", yo.tengo("tela") == 3 and not m.it.has("tela"))
	await pica(celda("rifle", "yo")); await pica(busca("DEJAR")); ok("deja el rifle en el montón", not yo.tuyas.has("rifle") and m.w.size() == 1 and celda("rifle", "otra") != null); await pica(celda("rifle", "otra")); await pica(busca("LLEVAR")); ok("lo vuelve a tomar con sus balas", yo.tuyas.has("rifle") and yo.balas.rifle == 72 and yo.carg.rifle == 24); await pica(celda("mano", "yo")); await pica(busca("GUARDAR EL ARMA")); ok("guarda el arma", yo.arma == "mano"); yo.dur.pistol = 10.0; await pica(celda("pistol", "yo")); h.mochila.pinta(); await pica(busca("REPARAR (1)")); ok("repara", yo.estado("pistol") == 100.0 and yo.tengo("kit") == 0)
	for k in Armas.COSAS: yo.pon(k, 1)
	yo.pon("can", 30); h.mochila.pinta(); await vista(.2); await foto("inv3"); var r: Interfaz.Rueda = h.mochila.mia; var q := r.get_global_rect().get_center(); toca(0, q, true); for i in 8: arrastra(0, q - Vector2(0, 20 * (i + 1)), Vector2(0, -20)); await get_tree().process_frame
	ok("la lista se desliza (%.0f de %.0f)" % [r.y, r.tope()], r.y > 20 and r.tope() > 0); var sel := h.mochila.sel.duplicate(); toca(0, q - Vector2(0, 160), false); ok("deslizar no escoge nada", h.mochila.sel == sel); await vista(.5); ok("se queda dentro de sus bordes", r.y <= r.tope() + 1); await pica(celda("tornillos", "otra")); ok("no cabe", busca("NO CABE: DEJA ALGO PRIMERO") != null)
	toca(0, Vector2(6, 400), true); toca(0, Vector2(6, 400), false); await vista(.4); ok("tocar afuera cierra y sigue el juego", not h.abierta(h.mochila.p) and not j.pausado); await pica(h.b_pausa); await vista(.4); ok("pausa", j.pausado and h.abierta(h.panel)); await foto("pausa"); await pica(busca("Ajustes")); await vista(.3); await pica(busca("Juego")); await vista(.1); await pica(busca("Mujer")); await vista(.3); ok("cambia a la mujer", yo.sexo == "f" and yo.pj.set_ == "f"); await pica(busca("Información")); await vista(.1); await pica(busca("Ver créditos")); await vista(.4); var rc: Interfaz.Rueda = h.credi.find_children("*", "Control", true, false).filter(func(q): return q is Interfaz.Rueda)[0]; ok("créditos más largos que la ventana (%.0f de tope)" % rc.tope(), rc.tope() > 20); var qc := rc.get_global_rect().get_center(); toca(0, qc, true)
	for v in 6: # la lista ya es larga: varias pasadas del dedo
		if v: toca(0, qc, true)
		for i in 12: arrastra(0, qc - Vector2(0, 20 * (i + 1)), Vector2(0, -20)); await get_tree().process_frame
		toca(0, qc - Vector2(0, 240), false); await vista(.6)
	ok("los créditos llegan al final", absf(rc.y - rc.tope()) < 2); await foto("credi"); j._notification(NOTIFICATION_WM_GO_BACK_REQUEST); await vista(.3); ok("atrás regresa de créditos a ajustes", h.abierta(h.ajustes.p) and not h.abierta(h.credi)); j._notification(NOTIFICATION_WM_GO_BACK_REQUEST); await vista(.3); ok("y de ajustes a pausa", h.abierta(h.panel) and not h.abierta(h.ajustes.p)); j._notification(NOTIFICATION_WM_GO_BACK_REQUEST); await vista(.3); ok("atrás sigue el juego", not j.pausado)
	m = monton("axe", true); await pon(m.p.x + 1.0, m.p.z, 90); await vista(.2); await esp(.2); ok("letrero: " + h.letrero.t, h.letrero.t == "Cambiar tu machete por hacha"); await pica(h.b_usar, .3); ok("cambia machete por hacha", yo.tuyas.has("axe") and not yo.tuyas.has("machete") and yo.arma == "axe"); ok("avisa: " + h.toast.t, h.toast.t.begins_with("¡Hacha!"))
func parte12() -> void: # quince veces el tiro a la cabeza a 10 m, anotando qué toca cada bala
	await pon(0 + OX, 30 + OZ, 0); j.zombies.quietos = true; yo.b_apunta = true; var malas := 0
	for v in 15:
		j.zombies.limpia(); while j.zombies.zs.size(): j.zombies.quita(j.zombies.zs[0])
		var z := zombi(10.0); yo.carg.pistol = 12; await esp(1.3); var n := 0; var L: PackedStringArray = []
		while z.vivo and n < 6:
			apunta_a(z.c.punto(0)); yo.golpe = 0.0; await esp(.05); apunta_a(z.c.punto(0)); var antes: float = z.hp; var o: Vector3 = j.cam.global_position; var d: Vector3 = -j.cam.global_basis.z; var r: Dictionary = yo.superficie(o, d, o.distance_to(yo.p + Vector3(0, 1.5, 0)) * .9, 110.0); var ca: int = yo.carg.pistol
			yo.b_fuego = true; await get_tree().process_frame; yo.b_fuego = false; await esp(.35); n += 1; L.append("%d→%d tiró %d, pared a %.1f, él a %.1f" % [antes, z.hp, ca - yo.carg.pistol, o.distance_to(r.position) if r else 110.0, o.distance_to(z.c.punto(0))])
		if z.vivo: malas += 1
		print("   vuelta %d: %d tiros · %s · en %s clip %s" % [v, n, " | ".join(L), z.p, z.c.a])
	ok("la cabeza siempre cae en 5 tiros o menos (%d fallas de 15)" % malas, malas == 0)
