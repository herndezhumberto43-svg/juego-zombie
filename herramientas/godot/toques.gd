extends Node
# prueba de los controles con toques simulados (solo en el taller, no va en la app)
var j: Node3D; var mal := 0
func ok(t: String, c: bool) -> void: print("BIEN  " if c else "MAL   ", t); mal += 0 if c else 1
func toca(i: int, p: Vector2, si: bool) -> void: var e := InputEventScreenTouch.new(); e.index = i; e.position = p; e.pressed = si; get_viewport().push_input(e, true)
func arrastra(i: int, p: Vector2, r: Vector2) -> void: var e := InputEventScreenDrag.new(); e.index = i; e.position = p; e.relative = r; get_viewport().push_input(e, true)
func centro(c: Control) -> Vector2: return c.get_global_rect().get_center()
func pica(c: Control) -> void: var p := centro(c); toca(0, p, true); await esp(.05); toca(0, p, false); await esp(.35)
func esp(s: float) -> void: # tiempo del juego: aquí dibuja lento y cada cuadro cuenta como mucho 0.1 s
	var t := 0.0
	while t < s: await get_tree().process_frame; t += minf(get_process_delta_time(), .1)
	if s >= .3: await get_tree().create_timer(.25).timeout
func busca(t: String) -> Control: 
	for b in j.ui.botones: if b.texto == t and b.is_visible_in_tree(): return b
	return null
func _ready() -> void:
	j = load("res://juego.tscn").instantiate(); add_child(j); while not j.listo: await esp(.1)
	j.pon_zombis(0); await esp(.5); var u: Interfaz = j.ui; var p0: Vector2 = j.pos
	if "parte=2" in OS.get_cmdline_user_args(): await parte2(); return
	toca(0, Vector2(180, 500), true); await esp(.1); arrastra(0, Vector2(180, 420), Vector2(0, -80)); await esp(1.5); var ava: float = p0.y - j.pos.y; ok("palanca hacia arriba camina al frente (%.2f m)" % ava, ava > .8 and absf(j.pos.x - p0.x) < .3)
	var cy: float = j.cy; toca(1, Vector2(900, 400), true); arrastra(1, Vector2(1000, 400), Vector2(100, 0)); await esp(.4); ok("con el otro dedo gira la cámara mientras camina", absf(j.cy - cy) > .3 and j.vel > 1.0); toca(1, Vector2(1000, 400), false)
	toca(2, centro(u.b_correr), true); toca(2, centro(u.b_correr), false); await esp(1.2); ok("correr con un tercer dedo (%.1f m/s)" % j.vel, u.corre and j.vel > 3.0); toca(0, Vector2(180, 420), false); await esp(1.0); ok("al soltar se detiene", j.vel < .05 and u.palanca == Vector2.ZERO); await pica(u.b_correr); ok("correr se apaga", not u.corre)
	await pica(u.b_op); ok("abre opciones", u.panel.visible and u.panel.modulate.a > .9); await pica(busca("50")); ok("pone 50 zombies", j.zs.size() == 50); await pica(busca("Baja")); ok("calidad baja", j.calidad == "baja"); await pica(busca("Sin sombras")); ok("sin sombras", not j.sombras); await pica(busca("Con sombras")); await pica(busca("Media")); ok("vuelve a media con sombras", j.calidad == "media" and j.sombras); await pica(busca("Auto")); ok("calidad automática", j.calidad == "auto")
	var c2: float = j.cy; toca(0, u.panel.get_global_rect().position + Vector2(12, 200), true); arrastra(0, u.panel.get_global_rect().position + Vector2(40, 200), Vector2(60, 0)); await esp(.2); toca(0, Vector2(900, 300), false); ok("tocar el panel no mueve la cámara", is_equal_approx(c2, j.cy))
	# abrir y cerrar rápido: debe quedar como el último toque
	for k in 4: toca(0, centro(u.b_op), true); toca(0, centro(u.b_op), false); await esp(.06)
	await esp(.5); var v := u.panel.visible; await pica(u.b_op); ok("abrir y cerrar rápido no lo deja a medias", u.panel.visible != v); if u.panel.visible: await pica(busca("Cerrar"))
	await pica(u.b_op); await pica(busca("Créditos")); ok("abre créditos y se quita opciones", u.credi.visible and not u.panel.visible); await RenderingServer.frame_post_draw; get_viewport().get_texture().get_image().save_png("/ruta/al/taller/credi.png"); await pica(busca("Cerrar"))
	ok("cierra", not u.panel.visible and not u.credi.visible); ok("el zombie no entra en paredes", j.zs.all(func(z): return j.empuja(z.p, .25).distance_to(z.p) < .06)); j.pos = Vector2(-7.9, 20); j.cy = PI / 2; await esp(.3); ok("la cámara no entra en la pared", absf(j.cam.position.x) < 8.3)
	print("TOQUES 1: ", "todo bien" if mal == 0 else "%d mal" % mal); get_tree().quit(mal)
func parte2() -> void:
	var u: Interfaz = j.ui; j.pon_zombis(50); j.pos = Vector2(0, 0); for z in j.zs: z.p = j.empuja(Vector2(randf_range(-4, 4), randf_range(-8, 8)), .3)
	await esp(4.0); var at := 0; var an := 0
	for z in j.zs: at += 1 if z.c.b == "ataca" else 0; an += 1 if z.est == 1 else 0
	ok("persiguen (%d) y los de cerca atacan (%d)" % [an, at], an > 30 and at > 0); ok("no se meten dentro del personaje", j.zs.all(func(z): return z.p.distance_to(j.pos) > .5))
	await pica(u.b_op); await pica(busca("Ver qué le pesa a la tablet")); ok("arranca la prueba", j.prueba != null); if j.prueba: j.prueba.t = Prueba.DUR - 1.5
	while j.prueba:
		if j.prueba.t < Prueba.DUR - .9: j.prueba.t = Prueba.DUR - .9; j.prueba.quieto = .5
		await esp(.2)
	await esp(.6); ok("sale la tabla", u.resul.visible and u.resul.modulate.a > .9); ok("vuelven los zombies de antes", j.zs.size() == 50); await RenderingServer.frame_post_draw; get_viewport().get_texture().get_image().save_png("/ruta/al/taller/resul.png"); await pica(busca("Cerrar")); ok("cierra la tabla", not u.resul.visible); print("TOQUES 2: ", "todo bien" if mal == 0 else "%d mal" % mal); get_tree().quit(mal)
