extends Node3D
# Refugio Prueba: una calle de la ciudad, el personaje y muchos zombies, para medir qué tan fluido corre en la tablet.
const Datos := preload("res://datos.gd")
const ZID := ["p_z1", "p_z2", "p_z3", "p_z4", "p_z5", "p_z7"]
const LIM := Rect2(-8.05, -50.5, 16.1, 89.0)
class Zombi:
	var c: Cuerpo; var p := Vector2.ZERO; var yaw := 0.0; var vmax := 1.0; var vel := 0.0; var est := 0; var meta := Vector2.ZERO; var espera := 0.0; var acum := 0.0; var clip := "anda"; var y := 0.0; var voz := 0.0; var dir := Vector2.ZERO
var calle: Node3D; var amb: Environment; var sol: DirectionalLight3D; var fuego: OmniLight3D; var cam := Camera3D.new(); var yo := Cuerpo.new(); var pos := Vector2(-1.0, 30.0); var yaw := PI; var vel := 0.0; var alto_y := 0.0
var cy := 0.0; var cp := -.10; var camd := 3.1; var campos := Vector3.ZERO; var zs: Array[Zombi] = []; var mallas := {}; var cajas := []; var cubos := {}; var manchas := MultiMeshInstance3D.new(); var voces: Array[AudioStreamPlayer3D] = []; var gritos := []
var n_zombis := 25; var calidad := "auto"; var sombras := true; var cal: Calidad; var seguro := false; var cierre := ""; var reloj := 0; var efectos := true; var ui: Interfaz; var listo := false; var cuadro := 0; var prueba: Prueba = null; var arg := {}
func _ready() -> void:
	add_child(Paleta.new()); randomize(); for a in OS.get_cmdline_user_args(): var q := a.split("="); arg[q[0]] = q[1] if q.size() > 1 else "1"
	ui = Interfaz.new(); add_child(ui); ui.carga("Preparando la calle")
	cal = Calidad.new(self); lee_ajustes(); marca("empieza"); var pr := []; var dec := 0
	if arg.has("vacio"): marca("vacía"); return # solo para revisar en Android abrir y cerrar sin dibujar la calle
	cierre = Arranque.lee(); if cierre == "bien": cierre = "" # si la vez pasada se cerró sola, esta vez arranca con lo más ligero
	seguro = cierre.begins_with("preparando"); if cierre != "": marca("la vez pasada se cerró en: " + cierre)
	Arranque.anota("leyendo la calle")
	if arg.has("directo"):
		await get_tree().process_frame; calle = load("res://calle.scn").instantiate()
	else:
		ResourceLoader.load_threaded_request("res://calle.scn")
		while ResourceLoader.load_threaded_get_status("res://calle.scn", pr) == ResourceLoader.THREAD_LOAD_IN_PROGRESS:
			ui.avance(pr[0] * .35)
			if int(pr[0] * 10) > dec: dec = int(pr[0] * 10); marca("calle %d0 %%" % dec)
			await get_tree().process_frame
		calle = ResourceLoader.load_threaded_get("res://calle.scn").instantiate()
	marca("calle leída"); ui.avance(.38); await get_tree().process_frame
	for i in ZID.size(): mallas[ZID[i]] = load("res://malla/%s.res" % ZID[i]); ui.avance(.38 + .02 * i); await get_tree().process_frame
	marca("zombies leídos")
	add_child(calle); amb = calle.get_node("Ambiente").environment; sol = calle.get_node("Sol"); fuego = calle.get_node("Fuego")
	for q in Datos.CHOQUES:
		var k := {"c": Vector2(q[0], q[1]), "h": Vector2(q[2], q[3]), "u": Vector2(cos(q[4]), -sin(q[4])), "v": Vector2(sin(q[4]), cos(q[4])), "a": q[5]}; var r: float = k.h.length() + 1.0; var i := cajas.size(); cajas.append(k)
		for cz in range(floori((k.c.y - r) / 4.0), floori((k.c.y + r) / 4.0) + 1): if not cubos.has(cz): cubos[cz] = []
		for cz in range(floori((k.c.y - r) / 4.0), floori((k.c.y + r) / 4.0) + 1): cubos[cz].append(i)
	yo.viste(load("res://malla/p_m.res")); add_child(yo); cam.fov = 58; cam.near = .08; cam.far = 260; add_child(cam); cam.current = true; cy = 0.0
	var mm := MultiMesh.new(); mm.transform_format = MultiMesh.TRANSFORM_3D; var pq := PlaneMesh.new(); pq.size = Vector2(1.25, 1.25); mm.mesh = pq; mm.instance_count = 161; mm.visible_instance_count = 0; manchas.multimesh = mm; var mt := StandardMaterial3D.new(); mt.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; mt.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA; mt.albedo_texture = load("res://tex/mancha.png"); mt.disable_receive_shadows = true; manchas.material_override = mt; manchas.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; manchas.custom_aabb = AABB(Vector3(-10, -1, -60), Vector3(20, 3, 110)); add_child(manchas); polvo(); sonidos()
	pon_zombis(n_zombis); aplica(); alto_y = piso(pos); mueve_yo(.016); coloca_camara(1.0); mueve_zombis(.016); Paleta.una.sube(); marca("armada"); ui.avance(.5, "Preparando los gráficos. Solo la primera vez tarda así."); await Arranque.new(self).prepara(); coloca_camara(1.0); ui.avance(1.0); await get_tree().process_frame; Arranque.anota("jugando"); ui.fin_carga(); ui.arma(self); listo = true; print("CALLE LISTA en ", Time.get_ticks_msec() / 1000.0, " s · ", RenderingServer.get_video_adapter_name(), " · ", RenderingServer.get_current_rendering_method(), " · ", DisplayServer.window_get_size())
	if arg.has("prueba"): empieza_prueba()
	if arg.has("foto"): foto()
func marca(t: String) -> void: print("CARGA %.1f s: %s" % [Time.get_ticks_msec() / 1000.0, t])
func polvo() -> void: # pocas motas: las mueve el procesador para no interrumpir a la tarjeta gráfica
	var g := CPUParticles3D.new(); g.amount = 48; g.lifetime = 9.0; g.preprocess = 9.0; g.local_coords = false; g.emission_shape = CPUParticles3D.EMISSION_SHAPE_BOX; g.emission_box_extents = Vector3(7, 2.4, 5); g.gravity = Vector3(.03, -.02, .02); g.initial_velocity_min = .05; g.initial_velocity_max = .25; g.direction = Vector3(1, .1, .3); g.spread = 60; g.scale_amount_min = .5; g.scale_amount_max = 1.5; var q := QuadMesh.new(); q.size = Vector2(.014, .014); var s := StandardMaterial3D.new(); s.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; s.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA; s.billboard_mode = BaseMaterial3D.BILLBOARD_PARTICLES; s.albedo_color = Color(1, .9, .74, .38); q.material = s; g.mesh = q; cam.add_child(g); g.position = Vector3(0, 0, -8); g.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
func sonidos() -> void:
	var v := AudioStreamPlayer.new(); var s: AudioStreamOggVorbis = load("res://sonido/viento.ogg"); s.loop = true; v.stream = s; v.volume_db = -19; add_child(v); v.play()
	for f in ["z-growl0", "z-growl1", "z-growl2", "z-rasp0", "z-rasp1", "z-snarl0", "z-shriek0"]: gritos.append(load("res://sonido/%s.mp3" % f))
	for i in 5: var p := AudioStreamPlayer3D.new(); p.unit_size = 4.5; p.max_distance = 34; p.volume_db = -3; add_child(p); voces.append(p)
func piso(p: Vector2) -> float: return .15 if absf(p.x) > 5.1 else 0.0
# saca un punto de adentro de las cajas (paredes, carros, objetos)
func empuja(p: Vector2, r: float) -> Vector2:
	for i in cubos.get(floori(p.y / 4.0), []):
		var k: Dictionary = cajas[i]; var d: Vector2 = p - k.c; var x: float = d.dot(k.u); var z: float = d.dot(k.v); var ex: float = k.h.x + r - absf(x); var ez: float = k.h.y + r - absf(z)
		if ex > 0 and ez > 0:
			var qx: float = absf(x) - k.h.x; var qz: float = absf(z) - k.h.y
			if qx > 0 and qz > 0: # esquina redonda
				var l := Vector2(qx, qz).length(); if l >= r: continue
				var e := (r - l) / maxf(l, .001); p += k.u * signf(x) * qx * e + k.v * signf(z) * qz * e
			elif ex < ez: p += k.u * signf(x) * ex
			else: p += k.v * signf(z) * ez
	return p.clamp(LIM.position, LIM.end)
func dentro(p: Vector3) -> bool:
	for i in cubos.get(floori(p.z / 4.0), []): var k: Dictionary = cajas[i]; var d: Vector2 = Vector2(p.x, p.z) - k.c; if p.y < k.a and absf(d.dot(k.u)) < k.h.x + .12 and absf(d.dot(k.v)) < k.h.y + .12: return true
	return false
func sitio(lejos: float) -> Vector2:
	for i in 40:
		var p := Vector2(randf_range(-7.4, 7.4), randf_range(-48, 34)); if p.distance_to(pos) < lejos: continue
		var q := empuja(p, .5); if q.distance_to(p) < .01: return p
	return Vector2(0, -20)
func pon_zombis(n: int) -> void:
	n_zombis = n
	while zs.size() > n: var z: Zombi = zs.pop_back(); z.c.queue_free()
	while zs.size() < n:
		var z := Zombi.new(); z.c = Cuerpo.new(); z.c.viste(mallas[ZID[zs.size() % ZID.size()]]); add_child(z.c); z.p = sitio(9.0); z.yaw = randf() * TAU; z.y = piso(z.p); z.vmax = randf_range(2.6, 3.4) if randf() < .16 else randf_range(.75, 1.35); z.meta = sitio(0); z.espera = randf() * 4; z.voz = randf_range(1, 12); z.c.scale = Vector3.ONE * randf_range(.96, 1.04); var g := randf_range(.82, 1.08); z.c.set_instance_shader_parameter("tinte", Vector3(g, g * randf_range(.96, 1.03), g * randf_range(.92, 1.0))); z.clip = "corre" if z.vmax > 2 else ("anda" if randf() < .5 else "anda2"); zs.append(z)
func aplica() -> void: cal.aplica(); guarda_ajustes()
func lee_ajustes() -> void:
	var c := ConfigFile.new(); if c.load("user://ajustes.cfg") == OK: n_zombis = clampi(int(c.get_value("a", "zombis", 25)), 0, 150); calidad = c.get_value("a", "calidad", "auto"); cal.nivel = clampi(int(c.get_value("a", "nivel", Calidad.INICIO)), 0, Calidad.ESCALONES.size() - 1); sombras = bool(c.get_value("a", "sombras", true)); if calidad != "auto" and not Calidad.FIJA.has(calidad): calidad = "auto"
	if arg.has("zombis"): n_zombis = int(arg.zombis)
	if arg.has("calidad"): calidad = arg.calidad
	if arg.has("sombras"): sombras = arg.sombras == "1"
func guarda_ajustes() -> void:
	if prueba or arg.size() > 0: return
	var c := ConfigFile.new(); c.set_value("a", "zombis", n_zombis); c.set_value("a", "calidad", calidad); c.set_value("a", "nivel", cal.nivel); c.set_value("a", "sombras", sombras); c.save("user://ajustes.cfg")
func _process(dt: float) -> void:
	if not listo: return
	var u := Time.get_ticks_usec(); var real := (u - reloj) / 1e6 if reloj > 0 else dt; reloj = u # el motor recorta los cuadros lentos: para medir se usa el reloj
	cuadro += 1; var d := minf(dt, .1); ui.mide(real); cal.mide(real)
	if cuadro == 6: marca("seis cuadros")
	if prueba: prueba.paso(real)
	mueve_yo(d); mueve_zombis(d); Paleta.una.sube(); coloca_camara(1.0 - exp(-14.0 * d)); fuego.light_energy = 2.3 + .55 * sin(cuadro * .31) * sin(cuadro * .17) + randf() * .25
func mueve_yo(dt: float) -> void:
	var e := ui.palanca; var t := Input.get_vector("ui_left", "ui_right", "ui_up", "ui_down"); if t != Vector2.ZERO: e = t
	if prueba: e = Vector2.ZERO
	var f := e.length(); var meta := 0.0
	if f > .12: meta = 4.1 if ui.corre and f > .5 else lerpf(.5, 1.75, clampf((f - .12) / .75, 0, 1)); var d := e.rotated(-cy); var dy := atan2(d.x, d.y); yaw = lerp_angle(yaw, dy, 1.0 - exp(-11.0 * dt))
	vel = lerpf(vel, meta, 1.0 - exp(-(9.0 if meta > vel else 12.0) * dt)); if vel < .03: vel = 0.0
	var antes := pos; pos = empuja(pos + Vector2(sin(yaw), cos(yaw)) * vel * dt, .32); var real := minf(vel, pos.distance_to(antes) / maxf(dt, .0001)) if vel > 0 else 0.0
	alto_y = lerpf(alto_y, piso(pos), 1.0 - exp(-16.0 * dt)); yo.position = Vector3(pos.x, alto_y, pos.y); yo.rotation.y = yaw
	if vel < 1.9: yo.a = "quieto"; yo.b = "anda"; yo.w = smoothstep(0.0, 1.0, clampf(vel / .85, 0, 1))
	else: yo.a = "anda"; yo.b = "corre"; yo.w = smoothstep(0.0, 1.0, clampf((vel - 1.9) / 1.5, 0, 1))
	yo.avanza(dt, maxf(real, vel * .35)); yo.escribe()
func mueve_zombis(dt: float) -> void:
	var cel := {}
	for i in zs.size():
		var k := Vector2i(floori(zs[i].p.x / 1.4), floori(zs[i].p.y / 1.4))
		if not cel.has(k): cel[k] = []
		cel[k].append(i)
	var mm := manchas.multimesh; mm.visible_instance_count = zs.size() + 1; mm.set_instance_transform(0, Transform3D(Basis(), Vector3(pos.x, alto_y + .012, pos.y))); var cerca: Zombi = null; var cd := 99.0; var C := Vector2(cam.position.x, cam.position.z); var mira := -cam.global_basis.z; var M := Vector2(mira.x, mira.z).normalized()
	for i in zs.size():
		var z := zs[i]; var dd := z.p.distance_to(C); var ve := (z.p - C).dot(M) > -2.0; var cada := (1 if dd < 24 else 2) if ve else 4; z.acum += dt
		if (cuadro + i) % cada: continue
		var h := minf(z.acum, .2); z.acum = 0.0; var hacia := pos - z.p; var dist := hacia.length()
		if (cuadro + i) % (cada * 6) < cada: # decide de vez en cuando
			if z.est == 0 and dist < (17.0 if not prueba else 30.0): z.est = 1
			elif z.est == 1 and dist > 30.0: z.est = 0; z.meta = sitio(0)
			var sep := Vector2.ZERO; var kc := Vector2i(floori(z.p.x / 1.4), floori(z.p.y / 1.4))
			for ax in range(-1, 2): for az in range(-1, 2): for o in cel.get(kc + Vector2i(ax, az), []): if o != i: var v := z.p - zs[o].p; var l := v.length(); if l < 1.0: sep += (v / l if l > .01 else Vector2.RIGHT.rotated(i)) * (1.0 - l)
			var ir := hacia / maxf(dist, .01) if z.est == 1 else (z.meta - z.p).normalized(); z.dir = (ir + sep * 1.9).normalized()
		var v := 0.0
		if z.est == 1: v = z.vmax if dist > 1.15 else 0.0
		elif z.espera > 0: z.espera -= h
		else: v = minf(z.vmax, 1.0); if z.p.distance_to(z.meta) < 1.0: z.espera = randf_range(1.5, 7.0); z.meta = sitio(0)
		z.vel = lerpf(z.vel, v, 1.0 - exp(-5.0 * h)); var giro := atan2(z.dir.x, z.dir.y) if z.est == 0 or dist > 1.15 else atan2(hacia.x, hacia.y); if z.est == 1 or z.espera <= 0: z.yaw = lerp_angle(z.yaw, giro, 1.0 - exp(-4.5 * h))
		if z.vel > .02: var q := z.p + Vector2(sin(z.yaw), cos(z.yaw)) * z.vel * h; z.p = empuja(q, .3); if z.est == 0 and z.p.distance_to(q) > .02: z.meta = sitio(0)
		if dist < .62: z.p = empuja(pos - hacia / maxf(dist, .01) * .62, .3)
		z.y = lerpf(z.y, piso(z.p), 1.0 - exp(-12.0 * h)); var c := z.c; c.position = Vector3(z.p.x, z.y, z.p.y); c.rotation.y = z.yaw; var ataca := z.est == 1 and dist < 1.35 and not prueba
		if ataca: if c.b != "ataca": c.b = "ataca"; c.t = 0.0; c.w = 0.0; c.a = z.clip if z.vel > .3 else "quieto"
		if c.b == "ataca":
			c.w = move_toward(c.w, 1.0 if ataca else 0.0, h * 5.0)
			if c.w <= 0.0: c.b = ""
		else: c.a = "quieto"; c.b = z.clip; c.w = smoothstep(0.0, 1.0, clampf(z.vel / .6, 0, 1))
		c.avanza(h, z.vel); c.escribe(); mm.set_instance_transform(i + 1, Transform3D(Basis(), Vector3(z.p.x, z.y + .01, z.p.y))); z.voz -= h
		if z.voz < 0 and dist < cd: cd = dist; cerca = z
	if cerca and cd < 26:
		for p in voces: if not p.playing: p.stream = gritos.pick_random(); p.pitch_scale = randf_range(.86, 1.1); p.position = Vector3(cerca.p.x, 1.5, cerca.p.y); p.play(); cerca.voz = randf_range(5, 15); break
		for z in zs: if z.voz < 0: z.voz = randf_range(.6, 3.0)
func coloca_camara(k: float) -> void:
	if prueba: prueba.camara(cam); return
	var v := ui.mirada; ui.mirada = Vector2.ZERO; cy = wrapf(cy - v.x, -PI, PI); cp = clampf(cp - v.y, -.95, .55); var base := Vector3(pos.x, alto_y + 1.52, pos.y); campos = base if campos == Vector3.ZERO else campos.lerp(base, k); var b := Basis(Vector3.UP, cy) * Basis(Vector3.RIGHT, cp); var der := b * Vector3(.42, 0, 0); var at := b * Vector3(0, 0, 1); var libre := 3.1
	for i in 11: var s := .3 + i * .28; var q := campos + der * minf(s, 1.0) + at * (s + .15); if q.y < .22 or absf(q.x) > 8.2 or dentro(q): libre = maxf(s - .2, .35); break
	camd = minf(libre, camd) if libre < camd else lerpf(camd, libre, k * .35); cam.position = campos + der * minf(camd, 1.0) + at * camd; cam.basis = b; yo.visible = camd > .6
func empieza_prueba() -> void: prueba = Prueba.new(); prueba.empieza(self)
func fin_prueba(r: Array) -> void: prueba = null; cam.fov = 58; campos = Vector3.ZERO; aplica(); ui.resultado(r, self)
func _notification(w: int) -> void:
	if w == NOTIFICATION_WM_GO_BACK_REQUEST and ui and ui.cierra_algo(): return
	elif w == NOTIFICATION_WM_GO_BACK_REQUEST: get_tree().quit()
	elif w == NOTIFICATION_APPLICATION_PAUSED and listo: Arranque.anota("bien")
	elif w == NOTIFICATION_APPLICATION_RESUMED and listo: Arranque.anota("jugando")
func _exit_tree() -> void: # al cerrar en Android termina el proceso de una vez: si no, abrirla enseguida enciende el motor dos veces y se cae
	if listo: Arranque.anota("bien")
	if OS.get_name() == "Android": OS.kill(OS.get_process_id())
func foto() -> void: # solo para mis revisiones
	if arg.has("serie"): # varias fotos en una corrida: nombre,x,z,giro,inclinación;...
		for q in arg.serie.split(";"):
			var v: PackedStringArray = q.split(","); pos = Vector2(float(v[1]), float(v[2])); cy = deg_to_rad(float(v[3])); cp = deg_to_rad(float(v[4])); yaw = PI + cy; campos = Vector3.ZERO; camd = 3.1
			for k in 6: await RenderingServer.frame_post_draw
			get_viewport().get_texture().get_image().save_png("%s_%s.png" % [arg.foto, v[0]]); print("foto ", v[0], " dibujos ", RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_DRAW_CALLS_IN_FRAME), " tri ", RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_PRIMITIVES_IN_FRAME))
		get_tree().quit(); return
	if arg.has("x"): pos = Vector2(float(arg.x), float(arg.z)); cy = deg_to_rad(float(arg.get("g", "0"))); cp = deg_to_rad(float(arg.get("p", "-6"))); yaw = PI + cy; campos = Vector3.ZERO
	if arg.has("anda"): ui.palanca = Vector2(0, -1); ui.corre = arg.anda == "2"
	if arg.has("panel"): ui.abre_panel(true)
	await get_tree().create_timer(float(arg.get("t", "3"))).timeout; await RenderingServer.frame_post_draw; get_viewport().get_texture().get_image().save_png(arg.foto); print("foto dibujos ", RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_DRAW_CALLS_IN_FRAME), " tri ", RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_PRIMITIVES_IN_FRAME), " cuadros ", cuadro, " pos ", pos); get_tree().quit()
