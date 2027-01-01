extends SceneTree
func _init() -> void:
	for id in ["p_m", "p_z1", "p_z2", "p_z3", "p_z4", "p_z5", "p_z7"]:
		var m: ArrayMesh = load("res://malla/%s.res" % id); var l := []
		for s in m.get_surface_count():
			var d := RenderingServer.mesh_get_surface(m.get_rid(), s); var q := []; for x in d.get("lods", []): q.append("%.3f:%d" % [x.edge_length, x.index_data.size() / (2 if d.vertex_count <= 65535 else 4) / 3])
			l.append("sup%d v=%d t=%d lods=%s" % [s, d.vertex_count, d.index_count / 3, q])
		var mv: Image = m.surface_get_material(0).get_shader_parameter("mov").get_image(); print(id, " ", l, " mov ", mv.get_size(), " %.1f MB" % (mv.get_data_size() / 1048576.0), " ", m.get_meta("clips").keys().size(), " clips")
	quit()
