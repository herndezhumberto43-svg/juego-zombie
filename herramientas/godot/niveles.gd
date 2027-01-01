extends SceneTree
# Calle ligera: cada objeto con tres detalles según la distancia y las sombras con la versión sencilla.
var T: Node3D; var som := {}
func sombra(id: String) -> ArrayMesh: # solo la forma, sin texturas
	if som.has(id): return som[id]
	var j: Dictionary = T.lee(id); var vs := PackedVector3Array(); var ix := PackedInt32Array()
	for s in j.sup: var n := vs.size(); vs.append_array(T.v3(T.pf(j.b, s.datos.p))); for k in j.b.slice(int(s.datos.i[0]), int(s.datos.i[0] + s.datos.i[1])).to_int32_array(): ix.append(k + n)
	var st := SurfaceTool.new(); st.begin(Mesh.PRIMITIVE_TRIANGLES)
	for v in vs: st.add_vertex(v)
	for k in ix: st.add_index(k)
	st.deindex(); st.index(); st.optimize_indices_for_cache(); var m := st.commit(); var mt := StandardMaterial3D.new(); mt.cull_mode = BaseMaterial3D.CULL_DISABLED; mt.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	if not ResourceLoader.exists("res://mat/sombra.res"): T.guarda(mt, "res://mat/sombra.res")
	m.surface_set_material(0, load("res://mat/sombra.res")); som[id] = T.guarda(m, "res://malla/%s_s.res" % id); print("N sombra ", id, " ", ix.size() / 3, " tri ", m.surface_get_array_len(0), " puntos"); return som[id]
func _init() -> void:
	T = load("res://taller/taller.gd").new(); var c: Node3D = load("res://calle.scn").instantiate(); var OFF := GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; var cu := {}
	for m in c.get_children():
		if not m is MeshInstance3D or not m.mesh: continue
		var id: String = m.mesh.resource_path.get_file().get_basename(); var k := id[0]
		if not id.substr(1, 2).is_valid_int(): if id.substr(0, 3) in ["via", "ban", "tie"]: m.cast_shadow = OFF; continue
		if not id.substr(1, 2).is_valid_int(): continue
		if id == "calle": continue
		cu[k] = cu.get(k, 0) + 1; m.cast_shadow = OFF; var lejos := id.ends_with("b"); var base := id.substr(0, 3)
		if k == "v":
			if lejos: m.visibility_range_begin = 13.0; continue
			m.visibility_range_end = 13.0
		elif k in ["o", "n"] and not lejos:
			var fin: float = m.visibility_range_end; var d1 := 7.0; var d2 := 20.0
			if base == "o31": d1 = 9.0; d2 = 24.0; fin = 45.0; m.lod_bias = 1.0
			for q in [["b", d1, d2], ["c", d2, fin]]: copia(c, m, T.estatica(base + q[0]), m.name + q[0], q[1], q[2])
			m.visibility_range_end = d1; m.visibility_range_end_margin = 0.0
		if id == "e10b": m.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON; continue
		if lejos or base in ["n07", "e02"]: continue
		var s := copia(c, m, sombra(base + "b"), m.name + "s", 0.0, 48.0 if k != "e" else 0.0); s.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_SHADOWS_ONLY
	var ps := PackedScene.new(); ps.pack(c); print("N ", cu, " guardado ", ResourceSaver.save(ps, "res://calle.scn", ResourceSaver.FLAG_COMPRESS)); quit()
func copia(c: Node3D, m: MeshInstance3D, malla: Mesh, nom: String, de: float, a: float) -> MeshInstance3D:
	var q := MeshInstance3D.new(); q.mesh = malla; q.name = nom; q.transform = m.transform; q.visibility_range_begin = de; q.visibility_range_end = a; q.gi_mode = GeometryInstance3D.GI_MODE_DYNAMIC; q.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; c.add_child(q); q.owner = c; return q
