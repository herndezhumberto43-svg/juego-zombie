extends Node3D
# fotos de la calle sin juego: -- salida x y z  tx ty tz [fov]
func _ready() -> void:
	var a := OS.get_cmdline_user_args(); var c: Node3D = load("res://calle.scn").instantiate(); add_child(c); var cam := Camera3D.new(); add_child(cam); cam.fov = 60; cam.far = 260; cam.current = true
	for m in [["p_m", -1.0, 30.0, 180.0, "quieto"], ["p_m", 0.4, 29.5, 150.0, "anda"], ["p_z1", 1.2, 25.0, 0.0, "anda"], ["p_z3", -2.0, 22.0, 10.0, "corre"], ["p_z5", .2, 20.0, -20.0, "anda2"], ["p_z7", 2.6, 26.0, -30.0, "ataca"], ["p_z2", -2.6, 26.5, 25.0, "quieto"], ["p_z4", -.6, 15.0, 0.0, "anda"]]:
		var mi := MeshInstance3D.new(); mi.mesh = load("res://malla/%s.res" % m[0]); add_child(mi); mi.position = Vector3(m[1], 0, m[2]); mi.rotation_degrees.y = m[3]; var k: Dictionary = mi.mesh.get_meta("clips")[m[4]]; mi.set_instance_shader_parameter("ka", Vector4(k.y + 5, k.y + 6, .5, 0))
	for i in range(0, a.size() - 1, 7):
		cam.position = Vector3(float(a[i + 1]), float(a[i + 2]), float(a[i + 3])); cam.look_at(Vector3(float(a[i + 4]), float(a[i + 5]), float(a[i + 6])))
		for k in (8 if i == 0 else 3): await get_tree().process_frame
		await RenderingServer.frame_post_draw; get_viewport().get_texture().get_image().save_png(a[i]); print(a[i].get_file(), " dibujos ", RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_DRAW_CALLS_IN_FRAME), " tri ", RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_PRIMITIVES_IN_FRAME), " tex MB ", RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TEXTURE_MEM_USED) / 1048576)
	get_tree().quit()
