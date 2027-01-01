extends SceneTree
func _init() -> void:
	for id in ["n07", "n04", "o34", "o08", "o31", "o33", "o35", "o36", "o04", "o32", "e24", "v01", "v02", "v17", "v01b", "v17b", "e10", "e03", "e01", "e02", "e06", "e01b"]:
		var m: ArrayMesh = load("res://malla/%s.res" % id); var l := []
		for s in m.get_surface_count():
			var d := RenderingServer.mesh_get_surface(m.get_rid(), s); var q := []; for x in d.get("lods", []): q.append("%.3f:%d" % [x.edge_length, x.index_data.size() / (2 if d.vertex_count <= 65535 else 4) / 3])
			l.append("v%d t%d %s" % [d.vertex_count, d.index_count / 3, " ".join(q)])
		print("L ", id, " ", l)
	quit()
