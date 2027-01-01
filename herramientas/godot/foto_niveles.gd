extends SceneTree
# compara niveles a|b|c de varios modelos: salida modelo:dist ...
func _initialize() -> void: hace()
func hace() -> void:
	await process_frame
	var a := OS.get_cmdline_user_args(); var r := Node3D.new(); root.add_child(r); var T = load("res://taller/taller.gd").new(); var w := WorldEnvironment.new(); w.environment = T.ambiente(); w.environment.fog_enabled = false; r.add_child(w); var sol := DirectionalLight3D.new(); r.add_child(sol); sol.rotation_degrees = Vector3(-35, 30, 0); sol.light_color = Color(1, .84, .66); sol.light_energy = 3.2; RenderingServer.global_shader_parameter_set("mapa_sombra", null)
	var cam := Camera3D.new(); cam.fov = 62; r.add_child(cam); cam.current = true; root.msaa_3d = Viewport.MSAA_2X
	for q in a.slice(1):
		var v := q.split(":"); var L := []; var ab: AABB = load("res://malla/c/%sa.res" % v[0]).get_aabb(); var s := ab.size.length() * .62
		for i in 3: var m := MeshInstance3D.new(); m.mesh = load("res://malla/c/%s%s.res" % [v[0], "abc"[i]]); r.add_child(m); L.append(m); m.rotation.y = .6; m.position = Vector3((i - 1) * s * 1.35, 0, 0); m.set_instance_shader_parameter("pintura", Vector3(.6, .4, .05))
		var d := float(v[1]) * s; cam.position = Vector3(0, d * .28, d); cam.look_at(Vector3(0, ab.size.y * .4, 0)); for i in 5: await RenderingServer.frame_post_draw
		root.get_texture().get_image().save_png(a[0] + "niv_" + v[0] + ".png"); for m in L: m.queue_free()
	quit()
