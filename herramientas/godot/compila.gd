extends SceneTree
func _init() -> void:
	for d in ["res://", "res://taller/"]:
		for f in DirAccess.get_files_at(d): if f.ends_with(".gd"): load(d + f)
	print("COMPILA listo"); quit()
