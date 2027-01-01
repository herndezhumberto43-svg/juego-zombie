extends SceneTree
# ajustes a la calle ya horneada: los carritos son puro alambre y al simplificarse de lejos quedaban como puntos negros
func _init() -> void:
	var c: Node3D = load("res://calle.scn").instantiate(); var n := 0
	for m in c.get_children(): if m is MeshInstance3D and m.mesh and m.mesh.resource_path.get_file() == "o31.res": m.lod_bias = 12.0; m.visibility_range_end = 45.0; n += 1
	var ps := PackedScene.new(); ps.pack(c); print("AFINA ", n, " guardado ", ResourceSaver.save(ps, "res://calle.scn", ResourceSaver.FLAG_COMPRESS)); quit()
