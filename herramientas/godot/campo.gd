extends SceneTree
# fotos del campo: salida  nombre:x:z:alto:giro:inclinacion ...
func _initialize() -> void: hace()
func hace() -> void:
	await process_frame
	var a := OS.get_cmdline_user_args(); var r := Node3D.new(); root.add_child(r); var w := WorldEnvironment.new(); w.environment = load("res://mat/cielo.res"); w.environment.fog_density = .0026; r.add_child(w); var sol := DirectionalLight3D.new(); r.add_child(sol); var az := deg_to_rad(-65); var el := deg_to_rad(28); sol.look_at_from_position(Vector3(cos(az) * cos(el), sin(el), sin(az) * cos(el)), Vector3.ZERO); sol.light_color = Color(1, .84, .66); sol.light_energy = 3.2; sol.shadow_enabled = true; sol.directional_shadow_max_distance = 30.0; sol.directional_shadow_mode = DirectionalLight3D.SHADOW_ORTHOGONAL
	var cam := Camera3D.new(); cam.near = .08; cam.far = 1600; cam.fov = 62; r.add_child(cam); cam.current = true; root.msaa_3d = Viewport.MSAA_2X; var t := Time.get_ticks_msec(); var T := Terreno.new(); r.add_child(T); print("TERRENO ", Time.get_ticks_msec() - t, " ms"); var C = null; var K := Caminos.new(); r.add_child(K)
	if ResourceLoader.exists("res://campo.gd"): C = load("res://campo.gd").new(T); r.add_child(C); await C.prepara(func(_x): pass); print("CAMPO ", Time.get_ticks_msec() - t, " ms")
	var Z := Sitios.new(); r.add_child(Z); await Z.prepara(Sitios.lee(), func(_x): pass); var Q := Matas.new(); r.add_child(Q); Q.prepara(); var H := Pasto.new(T); r.add_child(H); var W := MeshInstance3D.new(); W.mesh = load("res://campo/agua.res"); var mw := ShaderMaterial.new(); mw.shader = load("res://sombreado/agua.gdshader"); mw.set_shader_parameter("ondas", load("res://tex/ondas.png")); W.material_override = mw; W.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; r.add_child(W); print("SITIOS ", Time.get_ticks_msec() - t, " ms")
	for q in a.slice(1):
		var v := q.split(":"); var p := Vector2(float(v[1]), float(v[2])); cam.position = Vector3(p.x, maxf(T.alto(p), K.alto(p)) + float(v[3]), p.y); cam.rotation_degrees = Vector3(float(v[5]), float(v[4]), 0); cam.fov = float(v[6]) if v.size() > 6 else 62.0; t = Time.get_ticks_usec(); T.paso(cam.global_transform, cam.fov, true); K.paso(cam.position, true); var t2 := Time.get_ticks_usec() - t
		if C: root.disable_3d = true; for k in 300: C.paso(cam.position, true); Z.paso(cam.position, true); Q.paso(cam.position, true); H.paso(cam.position, true); await process_frame; if k > 4 and Z.leyendo() == 0: break
		root.disable_3d = false; for i in 4: await RenderingServer.frame_post_draw
		if OS.get_environment("DESGLOSE"): await desglosa(v[0], T, K, C, Z, Q, H)
		root.get_texture().get_image().save_png(a[0] + v[0] + ".png"); print("FOTO ", v[0], " cuadros ", T.L.size(), "/", T.mm[0].visible_instance_count + T.mm[1].visible_instance_count, " ", t2, " us, dibujos ", RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_DRAW_CALLS_IN_FRAME), " tri ", RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_PRIMITIVES_IN_FRAME), " mem ", RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_VIDEO_MEM_USED) / 1048576)
	if C: C.vp.get_texture().get_image().save_png(a[0] + "mapafino.png"); print("mapa fino ", C.S, " ", C.somb.visible_instance_count)
	quit()

func cuenta() -> Vector2i:
	for i in 3: await RenderingServer.frame_post_draw
	return Vector2i(RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_DRAW_CALLS_IN_FRAME), RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_PRIMITIVES_IN_FRAME))
func desglosa(n: String, T: Node3D, K: Node3D, C: Node3D, Z: Sitios, Q: Node3D, H: Node3D) -> void: # cuánto pone cada clase de cosa
	var t := await cuenta(); var o := {}; var G := {}
	for q in Z.fijas: if q.ve: G.get_or_add("zona " + q.cl, []).append(q.inst)
	for c in Z.cuadros: for q in c.zs: if q.ve and q.inst.is_valid(): G.get_or_add("zona " + q.cl, []).append(q.inst)
	for l in Z.lotes: if l.ve: G.get_or_add("lotes", []).append(l.inst)
	for g in Z.grupos: for p in g.qs:
		if p.inst.is_valid(): G.get_or_add("modelo %s%s" % [Z.ids[p.id].substr(0, 3) if Z.ids[p.id][0] in "eo" else Z.ids[p.id][0], "abc"[p.niv - 1]], []).append(p.inst)
		if p.som.is_valid(): G.get_or_add("sombra modelos", []).append(p.som)
	for k in G:
		for r in G[k]: RenderingServer.instance_set_visible(r, false)
		var x: Vector2i = t - await cuenta(); o[k] = x
		for r in G[k]: RenderingServer.instance_set_visible(r, true)
	for w in [["terreno", T], ["caminos", K], ["arboles", C], ["matas", Q], ["pasto", H]]: w[1].visible = false; o[w[0]] = t - await cuenta(); w[1].visible = true
	var L := o.keys(); L.sort_custom(func(x, y): return o[x].x > o[y].x); print("DESGLOSE ", n, " ", t); for k in L: if o[k].x > 1 or o[k].y > 3000: print("   %-18s %4d dibujos %7d tri" % [k, o[k].x, o[k].y])
