extends SceneTree
func _init() -> void:
	ResourceLoader.add_resource_format_loader(Pieza.new())
	for n: String in ["o01", "o02", "o03", "o04", "o05", "o06", "o07", "o08", "o09", "o10", "o11", "o17", "o24", "o33", "o35", "arb0", "arb1", "pin0", "pin1"]:
		var s := n + ": "
		for p in 3:
			if not ResourceLoader.exists("res://malla/c/%s_%dc.res" % [n, p]): continue
			for l in "abc":
				if not ResourceLoader.exists("res://malla/c/%s_%d%s.res" % [n, p, l]): s += " [%d%s no]" % [p, l]; continue
				var m: Mesh = load("res://malla/c/%s_%d%s.res" % [n, p, l]); var t := 0
				for i in m.get_surface_count(): t += m.surface_get_array_index_len(i) / 3
				s += " %d%s=%d" % [p, l, t]; if l == "b": s += " %s sup%d %s" % [m.get_aabb(), m.get_surface_count(), m.surface_get_material(0).resource_path.get_file()]
		print(s)
	quit()
