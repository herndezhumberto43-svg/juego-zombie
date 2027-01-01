extends SceneTree
# saca los bytes de cada malla para medir cómo se comprimen mejor
func _init() -> void:
	var D := "/ruta/al/taller/nuevo/sup/"
	for p in OS.get_cmdline_user_args():
		var m: Resource = load("res://" + p); var n := p.get_file().get_basename()
		if m is ArrayMesh:
			var S: Array = m.get("_surfaces"); var s: Dictionary = S[0]
			if n.begins_with("g_2"): var q := s.duplicate(); for k in q: if q[k] is PackedByteArray: q[k] = q[k].size()
			for k in s: if s[k] is PackedByteArray: var f := FileAccess.open(D + n + "." + k, FileAccess.WRITE); f.store_buffer(s[k])
			var o := s.duplicate(); for k in o: if o[k] is PackedByteArray: o[k] = "%d bytes" % o[k].size()
			print(n, " ", S.size(), " ", o)
		else: var f := FileAccess.open(D + n + ".faces", FileAccess.WRITE); f.store_buffer((m as ConcavePolygonShape3D).data.to_byte_array())
	quit()
