class_name Arranque extends RefCounted
# Preparar los gráficos en la pantalla de carga, de a poco: la primera vez la tarjeta gráfica tiene que armar sus
# programas y, si se le pide todo de golpe, la app se queda congelada varios segundos y Android la puede cerrar.
const NOTA := "user://paso.txt"
var j: Node3D
func _init(juego: Node3D) -> void: j = juego
static func lee() -> String: return FileAccess.get_file_as_string(NOTA).strip_edges() if FileAccess.file_exists(NOTA) else ""
static func anota(t: String) -> void: # si la app se cierra sola, la próxima vez se sabe en qué paso iba
	var f := FileAccess.open(NOTA, FileAccess.WRITE); if f: f.store_string(t)
static func armados() -> int: # programas de gráficos armados hasta ahora
	var k := 0
	for m in [Performance.PIPELINE_COMPILATIONS_CANVAS, Performance.PIPELINE_COMPILATIONS_MESH, Performance.PIPELINE_COMPILATIONS_SURFACE, Performance.PIPELINE_COMPILATIONS_DRAW, Performance.PIPELINE_COMPILATIONS_SPECIALIZATION]: k += int(Performance.get_monitor(m))
	return k
func prepara() -> void:
	var t0 := Time.get_ticks_msec(); var vp: Viewport = j.get_viewport(); var cam: Camera3D = j.cam; var sol: DirectionalLight3D = j.sol; var esc := vp.scaling_3d_scale; var lej := sol.directional_shadow_max_distance; var far := cam.far
	# imagen chica, cámara atrás para ver toda la calle y todo escondido; se va enseñando de a pocos
	vp.scaling_3d_scale = clampf(240.0 / maxf(DisplayServer.window_get_size().y, 1.0), .15, 1.0); sol.directional_shadow_max_distance = 170.0; cam.far = 400.0; cam.position = Vector3(0, 9, 62); cam.look_at(Vector3(0, 0, -20)); var L := []; var R := {}
	var armas: Array = j.yo.armas.values(); var antes := armas.map(func(o): return o.visible) # las guardadas también se enseñan una vez
	for o in armas: o.visible = true
	var mano := [j.yo.lata, j.yo.botella]; for o in mano: o.visible = true
	for n in j.find_children("*", "GeometryInstance3D", true, false):
		if n.visible: n.visible = false; L.append(n)
		if n.visibility_range_begin > 0.0 or n.visibility_range_end > 0.0: R[n] = [n.visibility_range_begin, n.visibility_range_end]; n.visibility_range_begin = 0.0; n.visibility_range_end = 0.0
	vp.disable_3d = false; await cuadros(2); var k := 0; var vistas := {}
	while k < L.size():
		var nuevas := 0
		while k < L.size() and nuevas < 2: # dos modelos nuevos por cuadro; los repetidos no cuestan
			var q = L[k]; k += 1; q.visible = true; if q is MeshInstance3D and not vistas.has(q.mesh): vistas[q.mesh] = true; nuevas += 1
		j.hud.avance(.5 + .3 * k / L.size()); Arranque.anota("preparando gráficos, %d de %d" % [k, L.size()]); await cuadros(1)
	j.marca("todo enseñado, %d programas" % armados())
	for n in R: n.visibility_range_begin = R[n][0]; n.visibility_range_end = R[n][1]
	for i in armas.size(): armas[i].visible = antes[i]
	for o in mano: o.visible = false
	vp.scaling_3d_scale = esc; sol.directional_shadow_max_distance = lej; cam.far = far; Arranque.anota("preparando gráficos, final")
	# espera a que termine lo que se arma de fondo, mirando la calle desde tres lados
	var vistos := armados(); var quieto := 0.0; var tope := 20.0; var u := Time.get_ticks_msec(); var v := 0
	while quieto < .8 and tope > 0.0:
		var a: float = [0.0, PI, PI * .5][v % 3]; v += 1; cam.position = Vector3(0, 2.0, 24.0 - 8.0 * (v % 4)); cam.rotation = Vector3(-.05, a, 0); await cuadros(1)
		var dt := (Time.get_ticks_msec() - u) / 1000.0; u = Time.get_ticks_msec(); tope -= dt; var h := armados(); quieto = 0.0 if h != vistos else quieto + minf(dt, .2); vistos = h; j.hud.avance(.82 + .17 * minf(1.0, quieto / .8))
	j.marca("gráficos listos en %.1f s, %d programas" % [(Time.get_ticks_msec() - t0) / 1000.0, vistos])
func cuadros(n: int) -> void:
	for i in n: await RenderingServer.frame_post_draw
