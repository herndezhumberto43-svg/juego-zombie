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
		root.get_texture().get_image().save_png(a[0] + v[0] + ".png"); print("FOTO ", v[0], " cuadros ", T.L.size(), "/", T.mm[0].visible_instance_count + T.mm[1].visible_instance_count, " ", t2, " us, dibujos ", RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_DRAW_CALLS_IN_FRAME), " tri ", RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_PRIMITIVES_IN_FRAME), " mem ", RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_VIDEO_MEM_USED) / 1048576)
	if C: C.vp.get_texture().get_image().save_png(a[0] + "mapafino.png"); print("mapa fino ", C.S, " ", C.somb.visible_instance_count)
	quit()
