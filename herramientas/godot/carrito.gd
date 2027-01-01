extends SceneTree
# deja los carritos de súper en su tamaño real (1.02 m de alto) y ajusta su obstáculo
func _init() -> void:
	var c: Node3D = load("res://calle.scn").instantiate(); var n := 0
	for m in c.get_children():
		if m is MeshInstance3D and m.mesh and m.mesh.resource_path.get_file() == "o31.res":
			var antes: float = (m.transform * m.mesh.get_aabb()).size.y; m.scale = Vector3.ONE; var caja: AABB = m.transform * m.mesh.get_aabb(); n += 1
			print("CARRITO ", m.name, " en ", m.position, " alto ", antes, " -> ", caja.size.y, " pies en ", caja.position.y, " se ve hasta ", m.visibility_range_end)
	assert(n == 2); var ps := PackedScene.new(); ps.pack(c); print("CARRITO guardado ", ResourceSaver.save(ps, "res://calle.scn", ResourceSaver.FLAG_COMPRESS)); quit()
