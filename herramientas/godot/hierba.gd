extends SceneTree
# hierba con su propia luz y sombra de contacto debajo de carros y objetos
func _init() -> void:
	var m := ShaderMaterial.new(); m.shader = load("res://sombreado/hierba.gdshader"); m.set_shader_parameter("tc", load("res://tex/n07_c.webp")); var e := ResourceSaver.save(m, "res://mat/hierba.res", ResourceSaver.FLAG_COMPRESS); m.take_over_path("res://mat/hierba.res")
	for id in ["n07", "n07b", "n07c"]: var q: ArrayMesh = load("res://malla/%s.res" % id); q.surface_set_material(0, m); e += ResourceSaver.save(q, "res://malla/%s.res" % id, ResourceSaver.FLAG_COMPRESS)
	var c: Node3D = load("res://calle.scn").instantiate(); var T := []; var v := c.get_node_or_null("Contacto"); if v: c.remove_child(v)
	for n in c.get_children():
		if not n is MeshInstance3D or not n.mesh: continue
		var id: String = n.mesh.resource_path.get_file().get_basename(); if not id.substr(1, 2).is_valid_int() or id.length() != 3 or not id[0] in ["v", "o", "n"] or id in ["n07", "o32", "o35"]: continue
		var b: AABB = n.mesh.get_aabb(); var s: Vector3 = n.scale; var centro: Vector3 = n.transform * Vector3(b.get_center().x, 0, b.get_center().z); var g: float = n.rotation.y; var k := 1.12 if id[0] == "v" else 1.5
		if id == "o34": b = AABB(Vector3(-.22, 0, -.22), Vector3(.44, 1, .44)); centro = n.position
		T.append(Transform3D(Basis(Vector3.UP, g) * Basis.from_scale(Vector3(b.size.x * s.x * k, 1, b.size.z * s.z * k)), Vector3(centro.x, n.position.y + .014, centro.z)))
	var mm := MultiMesh.new(); mm.transform_format = MultiMesh.TRANSFORM_3D; var p := PlaneMesh.new(); p.size = Vector2.ONE; mm.mesh = p; mm.instance_count = T.size()
	for i in T.size(): mm.set_instance_transform(i, T[i])
	var mt := StandardMaterial3D.new(); mt.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; mt.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA; mt.albedo_texture = load("res://tex/mancha_c.png"); mt.disable_receive_shadows = true; mt.render_priority = -1
	var mi := MultiMeshInstance3D.new(); mi.name = "Contacto"; mi.multimesh = mm; mi.material_override = mt; mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; c.add_child(mi); mi.owner = c
	var ps := PackedScene.new(); ps.pack(c); print("N hierba ", e, " contactos ", T.size(), " guardado ", ResourceSaver.save(ps, "res://calle.scn", ResourceSaver.FLAG_COMPRESS)); quit()
