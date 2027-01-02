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
	var t0 := Time.get_ticks_msec(); var vp: Viewport = j.get_viewport(); var cam: Camera3D = j.cam; var sol: DirectionalLight3D = j.sol; var C: Ciudad = j.ciudad; var esc := vp.scaling_3d_scale; var lej := sol.directional_shadow_max_distance; var far := cam.far; var P: Vector3 = j.yo.p
	# una muestra de cada clase de superficie de la ciudad, aunque no haya ninguna cerca de donde empiezas
	var muestra := Node3D.new(); muestra.position = P + Vector3(-14, 0, -12); j.add_child(muestra)
	for i in C.dat.muestra.size():
		var o := MeshInstance3D.new(); o.mesh = load(C.dat.muestra[i].get_basename() + ".zm" if "/malla/c/" in C.dat.muestra[i] else C.dat.muestra[i]); var b := o.mesh.get_aabb(); var e := 2.5 / maxf(b.get_longest_axis_size(), .1); o.scale = Vector3.ONE * e; o.position = Vector3(i * 4.0, 1.2, 0) - b.get_center() * e; muestra.add_child(o)
	var L2: Array = j.afuera.muestras()
	for i in L2.size():
		var o := MeshInstance3D.new(); o.mesh = L2[i][1]; if L2[i][2]: o.material_override = L2[i][2]
		var b := o.mesh.get_aabb(); var e := 2.0 / maxf(b.get_longest_axis_size(), .1); o.scale = Vector3.ONE * e; o.position = Vector3((i % 16) * 2.4 - 6.0, 3.6 + 2.2 * (i / 16), 0) - b.get_center() * e; o.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; muestra.add_child(o)
	for q: Array in j.alcan.muestras() + j.rescate.muestras(): var o := MeshInstance3D.new(); o.mesh = q[0]; o.material_override = q[1]; o.scale = Vector3.ONE * .2; o.position = Vector3(muestra.get_child_count() % 7 - 3.0, 6.5, 1); o.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; muestra.add_child(o)
	var n_an := 0
	for id: String in j.fauna.mallas: var o := Cuerpo.new(); o.viste(j.fauna.mallas[id]); o.position = Vector3(n_an * 2.2 - 8.0, 0, 5); o.escribe(); muestra.add_child(o); n_an += 1
	# imagen chica, cámara atrás y todo escondido; se va enseñando de a pocos
	vp.scaling_3d_scale = clampf(240.0 / maxf(DisplayServer.window_get_size().y, 1.0), .15, 1.0); sol.directional_shadow_max_distance = 90.0; cam.far = 400.0; cam.position = P + Vector3(0, 9, 26); cam.look_at(P + Vector3(0, 0, -14)); var L := []; var R := {}
	var armas: Array = j.yo.armas.values(); var antes := armas.map(func(o): return o.visible) # las guardadas también se enseñan una vez
	for o in armas: o.visible = true
	var mano := [j.yo.lata, j.yo.botella]; for o in mano: o.visible = true
	for n in j.find_children("*", "GeometryInstance3D", true, false):
		if n.visible: n.visible = false; L.append(n)
		if n.visibility_range_begin > 0.0 or n.visibility_range_end > 0.0: R[n] = [n.visibility_range_begin, n.visibility_range_end]; n.visibility_range_begin = 0.0; n.visibility_range_end = 0.0
	var K := C.partes(); K.append_array(j.afuera.partes()); for q in K: RenderingServer.instance_set_visible(q, false)
	vp.disable_3d = false; await cuadros(2); var k := 0; var vistas := {}; var total := L.size() + K.size()
	while k < L.size():
		var nuevas := 0
		while k < L.size() and nuevas < 2: # dos modelos nuevos por cuadro; los repetidos no cuestan
			var q = L[k]; k += 1; q.visible = true; if q is MeshInstance3D and not vistas.has(q.mesh): vistas[q.mesh] = true; nuevas += 1
		j.hud.avance(.5 + .3 * k / total); Arranque.anota("preparando gráficos, %d de %d" % [k, total]); await cuadros(1)
	j.marca("modelos enseñados, %d programas" % armados()); k = 0
	while k < K.size():
		for i in 8: if k < K.size(): RenderingServer.instance_set_visible(K[k], true); k += 1
		j.hud.avance(.5 + .3 * (L.size() + k) / total); await cuadros(1)
	Arranque.anota("preparando gráficos, %d de %d" % [total, total]); j.marca("ciudad enseñada, %d partes, %d programas" % [K.size(), armados()]); muestra.queue_free()
	for n in R: n.visibility_range_begin = R[n][0]; n.visibility_range_end = R[n][1]
	for i in armas.size(): armas[i].visible = antes[i]
	for o in mano: o.visible = false
	vp.scaling_3d_scale = esc; sol.directional_shadow_max_distance = lej; cam.far = far; Arranque.anota("preparando gráficos, final")
	# espera a que termine lo que se arma de fondo, mirando alrededor
	var vistos := armados(); var quieto := 0.0; var tope := 20.0; var u := Time.get_ticks_msec(); var v := 0
	while quieto < .8 and tope > 0.0:
		cam.position = P + Vector3(0, 2.0 + 3.0 * (v % 2), 0); cam.rotation = Vector3(-.05, v * 1.3, 0); v += 1; await cuadros(1)
		var dt := (Time.get_ticks_msec() - u) / 1000.0; u = Time.get_ticks_msec(); tope -= dt; var h := armados(); quieto = 0.0 if h != vistos else quieto + minf(dt, .2); vistos = h; j.hud.avance(.82 + .17 * minf(1.0, quieto / .8))
	j.marca("gráficos listos en %.1f s, %d programas" % [(Time.get_ticks_msec() - t0) / 1000.0, vistos])
func cuadros(n: int) -> void:
	for i in n: await (Engine.get_main_loop().process_frame if DisplayServer.get_name() == "headless" else RenderingServer.frame_post_draw) # sin pantalla (mis pruebas de reglas) nunca se dibuja
