class_name Prueba extends RefCounted
# Diagnóstico: la misma vista con todo puesto y luego quitando una cosa a la vez, para saber qué le pesa a esta tablet.
const DUR := 2.9; const ASIENTA := .8
const PASOS := [["Todo puesto", ""], ["Sin zombies", "zombis"], ["Sin sombras", "sombras"], ["Sin reflejos", "reflejos"], ["Sin edificios ni calle", "calle"], ["Sin carros ni objetos", "objetos"], ["Con la mitad de puntos", "puntos"], ["Solo los botones", "mundo"], ["Con 50 zombies", "50"], ["Con 100 zombies", "100"]]
var j: Node3D; var i := -1; var t := 0.0; var ms: Array[float] = []; var gpu := 0.0; var cpu := 0.0; var res := []; var antes := 25; var armados := 0; var quieto := 0.0
func empieza(juego: Node3D) -> void: j = juego; j.yo.visible = false; antes = j.n_zombis; RenderingServer.viewport_set_measure_render_time(j.get_viewport().get_viewport_rid(), true); j.hud.modo_prueba(true); sigue()
func quita(q: String, si: bool) -> void: # si = quitar, no = volver a poner
	match q:
		"zombis": j.zombies.visible = not si
		"sombras": j.sol.shadow_enabled = not si
		"reflejos": for n in j.calle.get_children(): if n is ReflectionProbe: n.visible = not si
		"calle", "objetos":
			for n in j.calle.get_children(): if n is MeshInstance3D and (String(n.name)[0] in ["v", "o", "n"] and String(n.name).substr(1, 2).is_valid_int()) == (q == "objetos"): n.visible = not si
		"puntos": j.get_viewport().scaling_3d_scale *= .7071 if si else 1.4142
		"mundo": j.get_viewport().disable_3d = si
		"50", "100": j.pon_zombis(int(q) if si else 25)
func sigue() -> void:
	if i >= 0: res.append(cuenta()); quita(PASOS[i][1], false)
	i += 1; t = 0.0; ms.clear(); gpu = 0.0; cpu = 0.0
	if i >= PASOS.size(): j.pon_zombis(antes); RenderingServer.viewport_set_measure_render_time(j.get_viewport().get_viewport_rid(), false); j.hud.modo_prueba(false); j.yo.visible = true; j.zombies.quietos = false; j.fin_prueba(res); return
	if i == 0: j.pon_zombis(25)
	quita(PASOS[i][1], true); seed(7); acomoda(); randomize()
func acomoda() -> void: # siempre los mismos lugares, a la vista
	j.zombies.limpia(); j.zombies.quietos = true
	for z in j.zombies.zs: z.p = j.mundo.empuja(Vector2(randf_range(-7, 7), randf_range(-16, 20)), .4); z.sigue = false; z.atk = -1.0
func cuenta() -> Dictionary:
	if ms.is_empty(): ms.append(1000.0)
	ms.sort(); var s := 0.0
	for x in ms: s += x
	var n := float(ms.size()); return {"q": PASOS[i][0], "ms": s / n, "fps": n * 1000.0 / maxf(s, 1.0), "peor": 1000.0 / maxf(ms[-1], .1), "gpu": gpu / n, "cpu": cpu / n, "dib": RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_DRAW_CALLS_IN_FRAME), "tri": RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_PRIMITIVES_IN_FRAME)}
func paso(dt: float) -> void:
	if t < ASIENTA: # quitar algo puede obligar a armar programas nuevos: se espera a que termine para no medir eso
		var h := Arranque.armados(); quieto = 0.0 if h != armados else quieto + dt; armados = h; t = minf(t + dt, ASIENTA - .01) if quieto < .4 else t + dt
	else: t += dt
	var v: RID = j.get_viewport().get_viewport_rid()
	if t > ASIENTA: ms.append(dt * 1000.0); gpu += RenderingServer.viewport_get_measured_render_time_gpu(v); cpu += RenderingServer.viewport_get_measured_render_time_cpu(v) + RenderingServer.get_frame_setup_time_cpu()
	j.hud.avance_prueba(PASOS[i][0], (i + minf(t / DUR, 1.0)) / PASOS.size())
	if t >= DUR and ms.size() >= 4: sigue()
func camara(c: Camera3D) -> void: c.position = Vector3(.6, 1.75, 24.0); c.fov = 58; c.look_at(Vector3(-.4, 1.2, 4.0))
