extends SceneTree
# lista lo que hay en la calle: tamaño en metros, triángulos, superficies y memoria de texturas
func _init() -> void:
	var e: Node = load("res://calle.scn").instantiate(); var filas := {}; var tex := {}
	rec(e, Transform3D(), filas, tex)
	var ks := filas.keys(); ks.sort_custom(func(a, b): return filas[a].tri * filas[a].n > filas[b].tri * filas[b].n)
	for k in ks: var f: Dictionary = filas[k]; print("M %-10s n=%2d tri=%6d sup=%d tam=%s esc=%s" % [k, f.n, f.tri, f.sup, f.tam, f.esc])
	var tot := 0.0; var tk := tex.keys(); tk.sort_custom(func(a, b): return tex[a] > tex[b])
	for k in tk: tot += tex[k]
	print("TEX %d texturas, %.1f MB" % [tk.size(), tot / 1048576.0]); for k in tk.slice(0, 14): print("T ", k, " %.2f MB" % (tex[k] / 1048576.0))
	quit()
func rec(n: Node, t: Transform3D, f: Dictionary, tex: Dictionary) -> void:
	if n is Node3D: t = t * n.transform
	if n is MeshInstance3D and n.mesh:
		var k: String = n.mesh.resource_path.get_file().get_basename(); var tri := 0
		for s in n.mesh.get_surface_count():
			var a: Array = n.mesh.surface_get_arrays(s); tri += (a[Mesh.ARRAY_INDEX].size() if a[Mesh.ARRAY_INDEX] else a[Mesh.ARRAY_VERTEX].size()) / 3
			var m: Material = n.get_active_material(s); if m: mat(m, tex)
		var c: Vector3 = (t * n.mesh.get_aabb()).size
		if not f.has(k): f[k] = {"n": 0, "tri": tri, "sup": n.mesh.get_surface_count(), "tam": "%.2f x %.2f x %.2f" % [c.x, c.y, c.z], "esc": "%.2f" % t.basis.get_scale().x}
		f[k].n += 1
	for c in n.get_children(): rec(c, t, f, tex)
func mat(m: Material, tex: Dictionary) -> void:
	var L := []
	if m is ShaderMaterial: for p in m.shader.get_shader_uniform_list(): L.append(m.get_shader_parameter(p.name))
	else: for p in m.get_property_list(): if p.type == TYPE_OBJECT: L.append(m.get(p.name))
	for x in L: if x is Texture2D and not tex.has(x.resource_path): var im: Image = x.get_image(); tex[x.resource_path] = im.get_data_size() if im else 0
