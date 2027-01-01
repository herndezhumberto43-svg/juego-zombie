extends SceneTree
# foto de los árboles en sus niveles, parados uno junto al otro
func _initialize() -> void: hace()
func hace() -> void:
	await process_frame
	var a := OS.get_cmdline_user_args(); var r := Node3D.new(); root.add_child(r); var w := WorldEnvironment.new(); w.environment = load("res://mat/cielo.res"); w.environment.fog_density = .0026; r.add_child(w); var sol := DirectionalLight3D.new(); r.add_child(sol); var az := deg_to_rad(-65); var el := deg_to_rad(28); sol.look_at_from_position(Vector3(cos(az) * cos(el), sin(el), sin(az) * cos(el)), Vector3.ZERO); sol.light_color = Color(1, .84, .66); sol.light_energy = 3.2
	var cam := Camera3D.new(); cam.near = .08; cam.far = 1600; cam.fov = 40; r.add_child(cam); cam.current = true; root.msaa_3d = Viewport.MSAA_2X; var T := Terreno.new(); r.add_child(T); var P := Vector2(-500, -300); var C = load("res://campo.gd").new(T); r.add_child(C); await C.prepara(func(_x): pass); var x := 0.0; var h := T.alto(P)
	for k in a[1].split(","):
		if k.begins_with("lejos"):
			var mm := MultiMesh.new(); mm.transform_format = MultiMesh.TRANSFORM_3D; mm.use_colors = true; mm.mesh = C.hoja; mm.instance_count = 1; mm.set_instance_transform(0, Transform3D(Basis.IDENTITY, Vector3(P.x + x, h, P.y))); mm.set_instance_color(0, Color(1, 1, 1, float(k.right(1)))); mm.custom_aabb = AABB(Vector3(-3300, -20, -3300), Vector3(6600, 400, 6600)); var nd := MultiMeshInstance3D.new(); nd.multimesh = mm; r.add_child(nd)
		else: var o := MeshInstance3D.new(); o.mesh = load("res://malla/c/%s.res" % k); o.position = Vector3(P.x + x, h, P.y); r.add_child(o)
		x += float(a[2])
	for g in [0, 180]:
		var c := Vector3(P.x + (x - float(a[2])) * .5, h + 4.6, P.y); var q := Basis(Vector3.UP, deg_to_rad(g)) * Vector3(0, 0, float(a[3])); cam.position = c + q + Vector3(0, -1, 0); cam.look_at(c); T.paso(cam.global_transform, 62.0, true); for i in 4: await RenderingServer.frame_post_draw
		root.get_texture().get_image().save_png("%s_%d.png" % [a[0], g])
	quit()
