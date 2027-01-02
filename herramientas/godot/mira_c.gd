extends SceneTree
func _init() -> void:
	ResourceLoader.add_resource_format_loader(load("res://pieza.gd").new()); var F := {}; var n := 0; var sup := {}; var metas := {}; var cruda := 0; var mats := {}
	for f in DirAccess.get_files_at("res://malla/c"):
		var m: Resource = load("res://malla/c/" + f); var c := m.get_class(); F[c] = F.get(c, 0) + 1
		if m is ArrayMesh:
			sup[m.get_surface_count()] = sup.get(m.get_surface_count(), 0) + 1; for k in m.get_meta_list(): metas[k] = metas.get(k, 0) + 1
			for s: Dictionary in m.get("_surfaces"): for k in s: if s[k] is PackedByteArray: F[k] = F.get(k, 0) + s[k].size()
			for s: Dictionary in m.get("_surfaces"): var q: String = (s.material.resource_path if s.get("material") else "sin"); mats[q] = mats.get(q, 0) + 1; for k in s: if not k in ["format", "primitive", "vertex_data", "vertex_count", "aabb", "uv_scale", "index_data", "index_count", "material", "attribute_data"]: F["+" + k] = F.get("+" + k, 0) + 1
			if m.shadow_mesh: F["sombra"] = F.get("sombra", 0) + 1
	print("CLASES ", F); print("SUP ", sup, " METAS ", metas); print("MATS ", mats.size(), " ", mats.keys().slice(0, 12)); quit()
