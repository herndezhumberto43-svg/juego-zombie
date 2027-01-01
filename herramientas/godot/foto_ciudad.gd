extends SceneTree
# fotos de la ciudad desde varios lugares: salida,ancho,alto  nombre:x:y:z:giro:inclinacion ...
var c: Ciudad; var cam := Camera3D.new()
func _initialize() -> void: hace()
func hace() -> void:
	await process_frame
	var a := OS.get_cmdline_user_args(); var r := Node3D.new(); root.add_child(r); var T = load("res://taller/taller.gd").new(); var w := WorldEnvironment.new(); w.environment = T.ambiente(); var e := w.environment; e.tonemap_exposure = 1.3; e.glow_hdr_threshold = 2.4; e.glow_intensity = .38; e.glow_bloom = .02; e.fog_light_energy = .68; e.fog_density = .0042; r.add_child(w); var sol := DirectionalLight3D.new(); r.add_child(sol); var az := deg_to_rad(-65); var el := deg_to_rad(28); sol.look_at_from_position(Vector3(cos(az) * cos(el), sin(el), sin(az) * cos(el)), Vector3.ZERO); sol.light_color = Color(1, .84, .66); sol.light_energy = 3.2; sol.shadow_enabled = true; sol.directional_shadow_mode = DirectionalLight3D.SHADOW_ORTHOGONAL; sol.directional_shadow_max_distance = 30; sol.shadow_normal_bias = 2.0; sol.shadow_bias = .04
	cam.near = .08; cam.far = 700; cam.fov = 62; r.add_child(cam); cam.current = true; root.msaa_3d = Viewport.MSAA_2X; c = Ciudad.new(); r.add_child(c); var t := Time.get_ticks_msec(); await c.prepara(Ciudad.lee(), func(x): pass); print("PREPARA ", Time.get_ticks_msec() - t, " ms")
	for q in a.slice(1):
		var v := q.split(":"); cam.position = Vector3(float(v[1]), float(v[2]), float(v[3])); cam.rotation_degrees = Vector3(float(v[5]), float(v[4]), 0); t = Time.get_ticks_msec(); var k := 0; root.disable_3d = true
		while k < 400: k += 1; c.paso(cam.position, true); await process_frame; if c.leyendo() == 0 and k > 3: break
		var tl := Time.get_ticks_msec() - t; c.paso(cam.position, true); c.paso(cam.position, true); root.disable_3d = false; for i in 4: await RenderingServer.frame_post_draw
		root.get_texture().get_image().save_png(a[0] + v[0] + ".png"); print("FOTO ", v[0], " lee ", tl, " ms, dibujos ", RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_DRAW_CALLS_IN_FRAME), " tri ", RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_PRIMITIVES_IN_FRAME), " mem ", RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_VIDEO_MEM_USED) / 1048576)
	quit()
