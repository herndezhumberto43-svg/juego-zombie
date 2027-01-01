extends SceneTree
func _init() -> void:
	var P = load("res://pieza.gd"); var a := OS.get_cmdline_user_args(); var r = P.abre(FileAccess.get_file_as_bytes(a[0])); var o := FileAccess.get_file_as_bytes(a[1]); var h := o.decode_u32(0); var z := o.slice(28 + h); var s: Dictionary = (r.get("_surfaces") as Array)[0]; print(s.vertex_data == z.slice(0, s.vertex_data.size()))
	var p: int = s.vertex_data.size(); print("o ", z.slice(p, p + 32), "\nd ", s.attribute_data.slice(0, 32)); p += s.attribute_data.size(); print("o ", z.slice(p), "\nd ", s.index_data); var d: Dictionary = bytes_to_var(o.slice(4, 4 + h)); print("t ", s.format == d.f, s.aabb == d.b, s.uv_scale == d.u, s.vertex_count == d.v, s.index_count == d.i, r.get_aabb() == d.b, r.get_aabb(), typeof(s.uv_scale), typeof(d.u))
	for k in a.slice(2): var b := FileAccess.get_file_as_bytes(a[0].get_base_dir() + "/" + k + ".zm"); var n := b.decode_u32(0); var im := Image.new(); print("t ", k, " ", bytes_to_var(b.slice(4, 4 + n)), " ", im.load_png_from_buffer(b.slice(4 + n)), " ", im.get_size(), " ", P.abre(b))
	quit()
