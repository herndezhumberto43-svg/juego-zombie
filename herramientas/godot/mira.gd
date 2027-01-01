extends SceneTree
func _init() -> void:
	var m: ArrayMesh = load("res://ciudad/s_2_2.res"); var a := m.surface_get_arrays(0); var v: PackedVector3Array = a[0]; var n: PackedVector3Array = a[1]; var x: PackedInt32Array = a[Mesh.ARRAY_INDEX]; var s := [0, 0, 0]
	for i in range(0, x.size(), 3): var f := (v[x[i + 1]] - v[x[i]]).cross(v[x[i + 2]] - v[x[i]]); var k := f.dot(n[x[i]]); s[0 if absf(k) < 1e-4 else (1 if k < 0 else 2)] += 1
	print(s, " ", x.size() / 3); print(load("res://sombreado/piso.gdshader").get_shader_uniform_list().size()); var d := Ciudad.lee(); print(d.zonas.has("s_2_2"), d.zonas.keys().filter(func(k): return k[0] == "s").size()); quit()
