extends SceneTree
# ¿por qué salen negras las micas? mismas piezas con variantes del material
var n := 0; var c: Node3D; var cam := Camera3D.new(); var L := []; var v := 0; var orig := {}
var V := ["original", "sin_relieve", "sin_corte", "una_cara", "sin_orm", "sin_oclusion", "rugoso"]
func _initialize() -> void:
	c = load("res://calle.scn").instantiate(); root.add_child(c); root.add_child(cam); cam.current = true; cam.fov = 40
	for m in c.get_children():
		if m is MeshInstance3D and m.mesh and m.mesh.resource_path.get_file().begins_with("v") and m.mesh.get_surface_count() > 1: L.append(m)
	print("N carros ", L.size(), " ", L.map(func(m): return [m.mesh.resource_path.get_file(), m.position.snapped(Vector3.ONE * .1)]))
	var m: MeshInstance3D = L[0]; for q in L: if q.mesh.resource_path.get_file() == "v02.res": m = q
	var d: Vector3 = (m.global_transform.basis.x if m.is_inside_tree() else m.transform.basis.x).normalized(); cam.position = m.position + d * 5.0 + Vector3.UP * 1.5; cam.look_at_from_position(cam.position, m.position + Vector3.UP * .6)
	for q in L: var mt: Material = q.mesh.surface_get_material(1); orig[q] = mt; print("N mat ", q.mesh.resource_path.get_file(), " cull ", mt.cull_mode, " trans ", mt.transparency, " corte ", mt.alpha_scissor_threshold, " gi ", q.gi_mode)
func pon(k: String) -> void:
	for q in L:
		var m: StandardMaterial3D = orig[q].duplicate()
		match k:
			"sin_relieve": m.normal_enabled = false
			"sin_corte": m.transparency = BaseMaterial3D.TRANSPARENCY_DISABLED
			"una_cara": m.cull_mode = BaseMaterial3D.CULL_BACK
			"sin_orm": m.roughness_texture = null; m.metallic_texture = null; m.metallic = 0.0; m.roughness = .5; m.ao_enabled = false
			"sin_oclusion": m.ao_enabled = false
			"rugoso": m.roughness_texture = null; m.roughness = .6
		q.set_surface_override_material(1, null if k == "original" else m)
func _process(_d: float) -> bool:
	n += 1
	if n in [3, 25] or (n > 25 and n % 25 == 0):
		root.get_texture().get_image().save_png("/ruta/al/taller/nuevo/f/l_%s%s.png" % [V[v], "_0" if n == 3 else ""]); print("N foto ", V[v], " ", n)
		if n >= 25:
			v += 1
			if v >= V.size(): quit(); return true
			pon(V[v])
	return false
