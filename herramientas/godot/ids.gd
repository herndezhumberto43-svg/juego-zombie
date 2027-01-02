extends SceneTree
func _init() -> void:
	var Q: Dictionary = Sitios.lee(); var d := Ciudad.lee(); print("IDS ", d.ids, " ", Q.ids, " ", d.muestra, " ", Q.keys(), " ", d.keys()); var M := {}
	for f in DirAccess.get_files_at("res://malla/c"):
		if f.get_extension() != "zm": continue
		var b := Pieza.suelta(FileAccess.get_file_as_bytes("res://malla/c/" + f)); var L: Array = []
		if b.decode_u32(0) == Pieza.VARIAS: var p := 8; for _k in b.decode_u32(4): var l := b.decode_u32(p); L.append(b.slice(p + 4, p + 4 + l)); p += 4 + l
		else: L.append(b)
		for q: PackedByteArray in L: var v: Dictionary = bytes_to_var(q.slice(4, 4 + q.decode_u32(0))); if v.has("m"): print("MAT ", f.get_basename(), " ", v.m)
	quit()
