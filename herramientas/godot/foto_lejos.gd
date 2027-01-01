extends SceneTree
# compara c y d de varios modelos a la misma distancia
func _initialize() -> void: hace()
func hace() -> void:
	await process_frame
	var a := OS.get_cmdline_user_args(); var r := Node3D.new(); root.add_child(r); var T = load("res://taller/taller.gd").new(); var w := WorldEnvironment.new(); w.environment = T.ambiente(); w.environment.fog_enabled = false; r.add_child(w); var sol := DirectionalLight3D.new(); r.add_child(sol); sol.rotation_degrees = Vector3(-35, 30, 0); sol.light_energy = 3.2; RenderingServer.global_shader_parameter_set("mapa_sombra", null)
	var cam := Camera3D.new(); cam.fov = 40; r.add_child(cam); cam.current = true; var x := 0.0
	for k: String in a.slice(1):
		var b: AABB = load("res://malla/c/%sc.res" % k).get_aabb(); var l := Vector2(b.size.x, b.size.z).length() + 3.0
		for g in 2:
			for q in 2: var m := MeshInstance3D.new(); m.mesh = load("res://malla/c/%s%s.res" % [k, "cd"[q]]); r.add_child(m); m.rotation.y = .6 + g * PI; m.position = Vector3(x + l * .5, -20 - g * 40.0, -60) - m.basis * Vector3(b.get_center().x, 0, b.get_center().z); m.set_instance_shader_parameter("pintura", Vector3.ONE); x += l
			x -= l * 2
		x += l * 2
	cam.projection = Camera3D.PROJECTION_ORTHOGONAL; cam.size = x * 9.0 / 32.0; cam.position = Vector3(x * .5, -28, 40); for i in 8: await RenderingServer.frame_post_draw
	root.get_texture().get_image().save_png(a[0]); quit()
