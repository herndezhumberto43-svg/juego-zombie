extends SceneTree
# saca cada malla de malla/c/*.res a bytes sueltos para que aprieta_zm.py la empaque como .zm (y, con "revisa", compara las dos una por una)
func _init() -> void:
	ResourceLoader.add_resource_format_loader(load("res://pieza.gd").new()); var a := OS.get_cmdline_user_args(); var D := a[1]
	if a[0] == "saca": saca(D)
	else: revisa(D)
	quit()
func saca(D: String) -> void:
	var n := 0; DirAccess.make_dir_recursive_absolute(D)
	for f in DirAccess.get_files_at("res://malla/c"):
		if f.get_extension() != "res": continue
		var m: Resource = load("res://malla/c/" + f); var o := FileAccess.open(D + "/" + f.get_basename(), FileAccess.WRITE); n += 1
		if m is ConcavePolygonShape3D: o.store_32(0); o.store_buffer((m as ConcavePolygonShape3D).get_faces().to_byte_array()); continue
		var L: Array = m.get("_surfaces"); o.store_32(L.size())
		for s: Dictionary in L:
			var nv: int = s.vertex_count; var ni: int = s.get("index_count", 0); var F: int = s.format
			assert(ni > 0 and s.primitive == Mesh.PRIMITIVE_TRIANGLES and not s.has("lods") and not s.has("skin_data") and not s.has("bone_aabbs"))
			var w := [RenderingServer.mesh_surface_get_format_vertex_stride(F, nv), RenderingServer.mesh_surface_get_format_normal_tangent_stride(F, nv), RenderingServer.mesh_surface_get_format_attribute_stride(F, nv), RenderingServer.mesh_surface_get_format_index_stride(F, nv)]
			var at: PackedByteArray = s.get("attribute_data", PackedByteArray()); assert(s.vertex_data.size() == nv * (w[0] + w[1]) and at.size() == nv * w[2] and s.index_data.size() == ni * w[3])
			var mt: String = s.material.resource_path.trim_prefix("res://mat/").trim_suffix(".res") if s.get("material") else ""
			var h := var_to_bytes({"f": F, "b": s.aabb, "u": s.get("uv_scale", Vector4()), "m": mt, "v": nv, "i": ni, "w": w}); o.store_32(h.size()); o.store_buffer(h); for k: int in [nv, ni, w[0], w[1], w[2], w[3]]: o.store_32(k)
			o.store_buffer(s.vertex_data); o.store_buffer(at); o.store_buffer(s.index_data)
	print("SACA ", n)
func revisa(D: String) -> void:
	var mal := 0; var n := 0; var t := 0; var t2 := 0; var peor := 0.0
	for f in DirAccess.get_files_at("res://malla/c"):
		if f.get_extension() != "res": continue
		var q := D + "/" + f.get_basename() + ".zm"; var a: Resource = ResourceLoader.load("res://malla/c/" + f, "", ResourceLoader.CACHE_MODE_IGNORE); n += 1
		var b0 := FileAccess.get_file_as_bytes(q); var c := Time.get_ticks_usec(); var b: Resource = Pieza.abre(b0); t2 += Time.get_ticks_usec() - c
		if b == null: mal += 1; print("no abre ", f); continue
		if a is ConcavePolygonShape3D:
			var A: PackedVector3Array = a.get_faces(); var B: PackedVector3Array = b.get_faces(); if absi(A.size() - B.size()) > A.size() / 20: print("otra cantidad ", f, " ", A.size(), " ", B.size())
			if A.size() == B.size(): for i in A.size(): peor = maxf(peor, A[i].distance_to(B[i]))
			continue
		var X: Array = a.get("_surfaces"); var Y: Array = b.get("_surfaces"); var ok := X.size() == Y.size()
		if ok:
			for i in X.size():
				for k in ["format", "vertex_data", "vertex_count", "index_data", "index_count", "aabb"]: if X[i][k] != Y[i][k]: ok = false; print("  ", f, " ", i, " ", k)
				if X[i].get("attribute_data", PackedByteArray()) != Y[i].get("attribute_data", PackedByteArray()) or X[i].get("uv_scale", Vector4()) != Y[i].get("uv_scale", Vector4()): ok = false; print("  ", f, " ", i, " uv")
				if (X[i].material.resource_path if X[i].get("material") else "") != (Y[i].material.resource_path if Y[i].get("material") else ""): ok = false; print("  ", f, " ", i, " material")
			if a.get_aabb() != b.get_aabb(): ok = false; print("  caja ", f)
		if not ok: mal += 1; print("DISTINTA ", f)
	print("REVISA ", n, " distintas ", mal, "  superficies para balas: lo más movido ", snappedf(peor * 1000, .1), " mm  abrirlas todas ", t2 / 1000, " ms")
