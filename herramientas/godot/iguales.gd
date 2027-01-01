extends SceneTree
# compara lo que sale de un recurso comprimido y del mismo ya abierto por el empacador
func _init() -> void:
	var D := "/ruta/al/taller/nuevo/abiertas/"; var ok := 0
	for f in DirAccess.get_files_at(D):
		var o := ""; for c in ["ciudad/", "malla/", "malla/c/", "mat/", "campo/z/"]: if ResourceLoader.exists("res://" + c + f): o = "res://" + c + f
		var a: Resource = ResourceLoader.load(o, "", ResourceLoader.CACHE_MODE_IGNORE); var b: Resource = ResourceLoader.load(D + f, "", ResourceLoader.CACHE_MODE_IGNORE); var e := a != null and b != null and a.get_class() == b.get_class()
		if e and a is ArrayMesh: for i in a.get_surface_count(): e = e and var_to_bytes(a.surface_get_arrays(i)) == var_to_bytes(b.surface_get_arrays(i)) and a.surface_get_material(i) == b.surface_get_material(i)
		elif e and a is ConcavePolygonShape3D: e = a.get_faces() == b.get_faces()
		elif e: for p in a.get_property_list(): if p.usage & PROPERTY_USAGE_STORAGE and not a.get(p.name) is Object: e = e and var_to_str(a.get(p.name)).length() == var_to_str(b.get(p.name)).length()
		ok += int(e); if not e: print("DISTINTO ", f)
	print("iguales ", ok, " de ", DirAccess.get_files_at(D).size()); quit()
