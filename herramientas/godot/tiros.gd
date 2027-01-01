extends SceneTree
# Taller: agrega a la calle la superficie exacta contra la que pegan las balas (mallas reducidas). No va en la app.
func _init() -> void:
	var ver := "ver" in OS.get_cmdline_user_args(); var s: Node3D = load("res://calle.scn").instantiate(); var v := s.get_node_or_null("Tiros"); if v: s.remove_child(v); v.free()
	var B := StaticBody3D.new(); B.name = "Tiros"; B.collision_layer = 2; B.collision_mask = 0; var tot := 0; var orig := 0; var hechas := {}
	for n in s.get_children():
		if ver: print(n.name, " ", n.get_class(), " ", (n as MeshInstance3D).mesh.resource_path if n is MeshInstance3D and n.mesh else "", " hijos ", n.get_child_count())
		if not (n is MeshInstance3D) or n.mesh == null: continue
		var id := String(n.name); if id[0] == "n" and id.substr(1, 2).is_valid_int(): continue # plantas: la bala pasa
		if n.visibility_range_begin > 0.0: continue
		if not hechas.has(n.mesh):
			var F := PackedVector3Array()
			for i in n.mesh.get_surface_count():
				var d := RenderingServer.mesh_get_surface(n.mesh.get_rid(), i); var a: Array = n.mesh.surface_get_arrays(i); var V: PackedVector3Array = a[0]; var I: PackedInt32Array = a[12] if a[12] != null else PackedInt32Array(range(V.size())); orig += I.size() / 3; var mejor := I
				for l in d.get("lods", []):
					if l.edge_length >= .035: continue
					var q: PackedByteArray = l.index_data; var corto: bool = V.size() <= 65536; var m: int = q.size() / (2 if corto else 4); if m >= mejor.size(): continue
					var J := PackedInt32Array(); J.resize(m)
					for k in m: J[k] = q.decode_u16(k * 2) if corto else q.decode_u32(k * 4)
					mejor = J
				for k in mejor: F.append(V[k])
			var c := ConcavePolygonShape3D.new(); c.set_faces(F); c.backface_collision = true; hechas[n.mesh] = c; tot += F.size() / 3
		var cs := CollisionShape3D.new(); cs.shape = hechas[n.mesh]; cs.transform = n.transform; cs.name = "t_" + id; B.add_child(cs)
	print("formas ", hechas.size(), " triángulos ", tot, " de ", orig, " colocadas ", B.get_child_count())
	if not ver:
		s.add_child(B); B.owner = s
		for c in B.get_children(): c.owner = s
		var p := PackedScene.new(); p.pack(s); print("GUARDA ", ResourceSaver.save(p, "res://calle.scn", ResourceSaver.FLAG_COMPRESS))
	quit()
