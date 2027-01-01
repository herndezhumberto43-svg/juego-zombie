extends SceneTree
# arma las mallas de los pinos con lo que sacó pino.py
const A := "/ruta/al/taller/arbol/"
func _init() -> void:
	var ix: Dictionary = JSON.parse_string(FileAccess.get_file_as_string(A + "pinos.json")); var b := FileAccess.get_file_as_bytes(A + "pinos.bin")
	var mat := ShaderMaterial.new(); mat.shader = load("res://sombreado/arbol.gdshader"); mat.set_shader_parameter("tc", load("res://tex/pino.webp")); ResourceSaver.save(mat, "res://mat/pino.res"); mat = load("res://mat/pino.res")
	for k: String in ix:
		var q: Array = ix[k]; var n := int(q[0][1]); var f := func(i: int, w: int) -> PackedFloat32Array: return b.slice(int(q[i][0]), int(q[i][0]) + n * 4 * w).to_float32_array()
		var p: PackedFloat32Array = f.call(0, 3); var m: PackedFloat32Array = f.call(1, 3); var u: PackedFloat32Array = f.call(2, 2); var c: PackedFloat32Array = f.call(3, 4); var st := SurfaceTool.new(); st.begin(Mesh.PRIMITIVE_TRIANGLES)
		for i in n: st.set_normal(Vector3(m[i * 3], m[i * 3 + 1], m[i * 3 + 2])); st.set_uv(Vector2(u[i * 2], u[i * 2 + 1])); st.set_color(Color(clampf(c[i * 4] * .8, 0, 1), clampf(c[i * 4 + 1] * .8, 0, 1), clampf(c[i * 4 + 2] * .8, 0, 1), c[i * 4 + 3])); st.add_vertex(Vector3(p[i * 3], p[i * 3 + 1], p[i * 3 + 2]))
		st.index(); st.set_material(mat); var am := st.commit(); ResourceSaver.save(am, "res://malla/c/%s.res" % k, ResourceSaver.FLAG_COMPRESS); print(k, " ", n / 3, " tri ", am.get_aabb())
	quit()
