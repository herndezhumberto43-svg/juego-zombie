extends SceneTree
# qué nombra cada recurso guardado (.res, .tres, .tscn): una línea por dependencia
func todos(c: String, L: PackedStringArray) -> void:
	for f in DirAccess.get_files_at(c): L.append(c.path_join(f))
	for s in DirAccess.get_directories_at(c): if not s in [".godot", "taller"]: todos(c.path_join(s), L)
func _init() -> void:
	var L := PackedStringArray(); todos("res://", L)
	for f in L: if f.get_extension() in ["res", "tres", "tscn"]: for d in ResourceLoader.get_dependencies(f): print("DEP ", f, " ", d.get_slice("::", 2) if "::" in d else d)
	quit()
