extends SceneTree
func _init() -> void:
	var c = load("res://calle.scn").instantiate()
	for m in c.get_children():
		if m is MeshInstance3D and m.mesh and m.mesh.resource_path.get_file()[0] == "n": print("N ", m.name, " ", m.mesh.resource_path.get_file(), " ", m.position.snapped(Vector3.ONE * .1), " esc ", m.scale.snapped(Vector3.ONE * .01), " ver ", m.visibility_range_begin, "-", m.visibility_range_end, " mat ", m.mesh.surface_get_material(0).resource_path.get_file(), " som ", m.cast_shadow, " gi ", m.gi_mode, " alto ", m.mesh.get_aabb().size.y)
	quit()
