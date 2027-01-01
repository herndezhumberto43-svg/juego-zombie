extends SceneTree
# Taller: saca y vuelve a meter mallas para simplificarlas por fuera (conv/simp.mjs)
const D := "/ruta/al/taller/nuevo/simp/"
func _init() -> void:
	var a := OS.get_cmdline_user_args()
	for k in a.slice(1):
		var m: ArrayMesh = load("res://malla/c/%sc.res" % k); var A := m.surface_get_arrays(0); var V: PackedVector3Array = A[Mesh.ARRAY_VERTEX]; var N: PackedVector3Array = A[Mesh.ARRAY_NORMAL]; var U: PackedVector2Array = A[Mesh.ARRAY_TEX_UV]
		if a[0] == "saca":
			var f := FileAccess.open(D + k + ".v", FileAccess.WRITE); for i in V.size(): for x in [V[i].x, V[i].y, V[i].z, N[i].x, N[i].y, N[i].z, U[i].x, U[i].y]: f.store_float(x)
			f.close(); f = FileAccess.open(D + k + ".i", FileAccess.WRITE); f.store_buffer((A[Mesh.ARRAY_INDEX] as PackedInt32Array).to_byte_array()); f.close()
		else:
			var I := FileAccess.get_file_as_bytes(D + k + ".o").to_int32_array(); var st := SurfaceTool.new(); st.begin(Mesh.PRIMITIVE_TRIANGLES)
			for t in range(0, I.size(), 3):
				var n := (V[I[t + 2]] - V[I[t]]).cross(V[I[t + 1]] - V[I[t]]).normalized()
				for q in 3: var i := I[t + q]; st.set_normal(N[i] if N[i].dot(n) > .5 else n); st.set_uv(U[i]); st.add_vertex(V[i])
			st.index(); st.generate_tangents(); st.optimize_indices_for_cache(); var am := st.commit(null, Mesh.ARRAY_FLAG_COMPRESS_ATTRIBUTES); am.surface_set_material(0, m.surface_get_material(0)); print(k, " ", I.size() / 3, " ", ResourceSaver.save(am, "res://malla/c/%sd.res" % k, ResourceSaver.FLAG_COMPRESS))
	quit()
