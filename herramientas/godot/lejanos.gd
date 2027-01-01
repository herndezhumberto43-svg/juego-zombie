extends SceneTree
# Taller: versión "d" de los edificios enteros, para verlos de muy lejos por montones (MultiMesh): la misma hoja de la versión c con muchos menos triángulos.
func _init() -> void:
	var a := OS.get_cmdline_user_args(); var meta := int(a[0])
	for w in a.slice(1):
		var k := w.split(":")[0]; var tope := float(w.split(":")[1]) if w.contains(":") else 99.0
		var m: ArrayMesh = load("res://malla/c/%sc.res" % k); var A := m.surface_get_arrays(0); var im := ImporterMesh.new(); A[Mesh.ARRAY_TANGENT] = null; im.add_surface(Mesh.PRIMITIVE_TRIANGLES, A)
		im.generate_lods(60.0, 25.0, []); var n := im.get_surface_lod_count(0); var s := "%s %d:" % [k, (A[Mesh.ARRAY_INDEX] as PackedInt32Array).size() / 3]; var I: PackedInt32Array = A[Mesh.ARRAY_INDEX]
		for i in n:
			var L := im.get_surface_lod_indices(0, i); s += " %d(%.2f)" % [L.size() / 3, im.get_surface_lod_size(0, i)]
			if L.size() / 3 >= meta and im.get_surface_lod_size(0, i) < tope: I = L
		var st := SurfaceTool.new(); st.begin(Mesh.PRIMITIVE_TRIANGLES); var V: PackedVector3Array = A[Mesh.ARRAY_VERTEX]; var N: PackedVector3Array = A[Mesh.ARRAY_NORMAL]; var U: PackedVector2Array = A[Mesh.ARRAY_TEX_UV]
		for i in I: st.set_normal(N[i]); st.set_uv(U[i]); st.add_vertex(V[i])
		st.index(); st.generate_tangents(); st.optimize_indices_for_cache(); var am := st.commit(null, Mesh.ARRAY_FLAG_COMPRESS_ATTRIBUTES); am.surface_set_material(0, m.surface_get_material(0)); print(s, " -> ", I.size() / 3, " error ", ResourceSaver.save(am, "res://malla/c/%sd.res" % k, ResourceSaver.FLAG_COMPRESS))
	quit()
