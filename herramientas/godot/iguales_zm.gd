extends SceneTree
# lo que sale de pieza.gd es, byte por byte, lo que entró
func _init() -> void:
	var P = load("res://pieza.gd"); var R := "/ruta/al/taller/mapa/crudas/"; var a := OS.get_cmdline_user_args(); var n := 0; var mal := 0; var us := 0; var peor := 0; var tr := 0; var flacos := 0
	for c in [["campo", "campo/z/"], ["ciudad", "ciudad/"]]:
		var L := DirAccess.get_files_at(R + c[0]); var q := int(a[1])
		for i in range(int(a[2]), L.size(), q):
			var k := L[i]; var t := Time.get_ticks_usec(); var b := FileAccess.get_file_as_bytes(a[0] + c[1] + k + ".zm"); var r: Resource = P.abre(b); var u := Time.get_ticks_usec() - t; us += u; peor = maxi(peor, u); n += 1; var o := FileAccess.get_file_as_bytes(R + c[0] + "/" + k); var bien := false
			if k[0] == "t":
				var F: PackedVector3Array = r.get_faces() if r else PackedVector3Array(); var O := o.to_float32_array(); bien = F.size() * 3 <= O.size() and F.size() * 3 > O.size() * .6; flacos += O.size() / 9 - F.size() / 3; tr += F.size() / 3
				if F.size() * 3 == O.size():
					for j in F.size(): if absf(F[j].x - O[j * 3]) + absf(F[j].y - O[j * 3 + 1]) + absf(F[j].z - O[j * 3 + 2]) > .03: bien = false
			else:
				var s: Dictionary = (r.get("_surfaces") as Array)[0]; var h := o.decode_u32(0); var d: Dictionary = bytes_to_var(o.slice(4, 4 + h)); var z := o.slice(28 + h); var y := PackedByteArray(s.vertex_data); y.append_array(s.get("attribute_data", PackedByteArray())); y.append_array(s.index_data); bien = y == z and s.format == d.f and s.aabb == d.b and s.uv_scale == d.u and s.vertex_count == d.v and s.index_count == d.i and r.surface_get_material(0) != null and r.get_aabb() == d.b
			if not bien: mal += 1; if mal < 4 and k[0] != "t": var s2: Dictionary = (r.get("_surfaces") as Array)[0]; var h2 := o.decode_u32(0); print("MAL ", c[0], " ", k, " ", o.size() - 28 - h2, " ", s2.vertex_data.size(), " ", s2.index_data.size(), " ", s2.format, " ", s2.aabb, " ", s2.uv_scale, " ", r.surface_get_material(0), " ", bytes_to_var(o.slice(4, 4 + h2)))
	print("piezas ", n, " mal ", mal, " abrir: media ", us / n, " us, la peor ", peor, " us, triángulos de balas ", tr, ", sin área ", flacos); quit()
