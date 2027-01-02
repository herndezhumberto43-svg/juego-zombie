extends SceneTree
func _init() -> void:
	var n := {}
	for c: String in ["res://ciudad", "res://campo/z", "res://malla"]:
		for f in DirAccess.get_files_at(c):
			if f.get_extension() != "zm" or f == "movs.zm": continue
			var b := Pieza.suelta(FileAccess.get_file_as_bytes(c + "/" + f)); if b.size() < 8 or b.decode_u32(0) == Pieza.VARIAS: continue
			var v: Dictionary = bytes_to_var(b.slice(4, 4 + b.decode_u32(0))); if v.has("m"): n[v.m] = n.get(v.m, 0) + 1
	print("MATS ", n); quit()
