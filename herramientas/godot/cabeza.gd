extends SceneTree
func _init() -> void:
	for s in ["m", "f"]:
		var m: Mesh = load("res://malla/p_%s.res" % s); var A: Array = m.surface_get_arrays(0); var V: PackedVector3Array = A[Mesh.ARRAY_VERTEX]; var mx := 0.0
		for v in V: mx = maxf(mx, v.y)
		print(s, " alto ", mx); var y := mx - .30
		while y < mx:
			var b := AABB(); var h := false
			for v in V: if v.y >= y and v.y < y + .02 and absf(v.x) < .2:
				if h: b = b.expand(v)
				else: b = AABB(v, Vector3.ZERO); h = true
			print("  y %.3f  x %.3f..%.3f  z %.3f..%.3f" % [y, b.position.x, b.end.x, b.position.z, b.end.z]); y += .02
	quit()
