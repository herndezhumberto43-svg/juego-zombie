extends SceneTree
# arma las mallas de los árboles con lo que sacó arbol.py
const A := "/ruta/al/taller/arbol/"
func _init() -> void:
	var ix: Dictionary = JSON.parse_string(FileAccess.get_file_as_string(A + "arboles.json")); var b := FileAccess.get_file_as_bytes(A + "arboles.bin")
	var mat := ShaderMaterial.new(); mat.shader = load("res://sombreado/arbol.gdshader"); mat.set_shader_parameter("tc", load("res://tex/arbol.webp")); ResourceSaver.save(mat, "res://mat/arbol.res"); mat = load("res://mat/arbol.res")
	var lee := func(q: Array) -> PackedFloat32Array: return b.slice(int(q[0]), int(q[0]) + int(q[1]) * 12).to_float32_array()
	for k: String in ix:
		if k == "choca": continue
		var q: Array = ix[k]; var n := int(q[0][1]); var p: PackedFloat32Array = lee.call(q[0]); var m: PackedFloat32Array = lee.call(q[1]); var u := b.slice(int(q[2][0]), int(q[2][0]) + n * 8).to_float32_array(); var c := b.slice(int(q[3][0]), int(q[3][0]) + n * 16).to_float32_array()
		var st := SurfaceTool.new(); st.begin(Mesh.PRIMITIVE_TRIANGLES)
		for i in n: st.set_normal(Vector3(m[i * 3], m[i * 3 + 1], m[i * 3 + 2])); st.set_uv(Vector2(u[i * 2], u[i * 2 + 1])); st.set_color(Color(clampf(c[i * 4] * .8, 0, 1), clampf(c[i * 4 + 1] * .8, 0, 1), clampf(c[i * 4 + 2] * .8, 0, 1), c[i * 4 + 3])); st.add_vertex(Vector3(p[i * 3], p[i * 3 + 1], p[i * 3 + 2]))
		st.index(); st.set_material(mat); var am := st.commit(); am = am; ResourceSaver.save(am, "res://malla/c/%s.res" % k, ResourceSaver.FLAG_COMPRESS); print(k, " ", n / 3, " tri, ", (am.surface_get_arrays(0)[Mesh.ARRAY_VERTEX] as PackedVector3Array).size(), " vértices")
	var f: PackedFloat32Array = lee.call(ix.choca[0]); var F := PackedVector3Array(); for i in f.size() / 3: F.append(Vector3(f[i * 3], f[i * 3 + 1], f[i * 3 + 2]))
	var s := ConcavePolygonShape3D.new(); s.set_faces(F); s.backface_collision = true
	for k in ["arb0_0", "arb1_0"]: ResourceSaver.save(s, "res://malla/c/%st.res" % k, ResourceSaver.FLAG_COMPRESS)
	# la bolsa de basura
	var jx: Dictionary = JSON.parse_string(FileAccess.get_file_as_string(A + "bolsa.json")); var d := FileAccess.get_file_as_bytes(A + "bolsa.bin"); var mb := ShaderMaterial.new(); mb.shader = load("res://sombreado/cosa.gdshader")
	mb.set_shader_parameter("tc", load("res://tex/bolsa_c.webp")); mb.set_shader_parameter("tn", load("res://tex/bolsa_n.webp")); mb.set_shader_parameter("to", load("res://tex/bolsa_o.webp")); mb.set_shader_parameter("color", Vector3(.8, .8, .8)); ResourceSaver.save(mb, "res://mat/bolsa.res"); mb = load("res://mat/bolsa.res")
	for k: String in jx:
		var q: Array = jx[k]; var n := int(q[0][1]); var p := d.slice(int(q[0][0]), int(q[0][0]) + n * 12).to_float32_array(); var m := d.slice(int(q[1][0]), int(q[1][0]) + n * 12).to_float32_array(); var u := d.slice(int(q[2][0]), int(q[2][0]) + n * 8).to_float32_array(); var st := SurfaceTool.new(); st.begin(Mesh.PRIMITIVE_TRIANGLES)
		for t in n / 3: for v in [0, 2, 1]: var i: int = t * 3 + v; st.set_normal(Vector3(m[i * 3], m[i * 3 + 1], m[i * 3 + 2])); st.set_uv(Vector2(u[i * 2], u[i * 2 + 1])); st.add_vertex(Vector3(p[i * 3], p[i * 3 + 1], p[i * 3 + 2]))
		st.index(); st.generate_tangents(); st.set_material(mb); print("bolsa ", k, " ", n / 3, " ", ResourceSaver.save(st.commit(), "res://malla/c/bolsa_0%s.res" % k, ResourceSaver.FLAG_COMPRESS))
	var q3: Array = jx.c; var n3 := int(q3[0][1]); var p3 := d.slice(int(q3[0][0]), int(q3[0][0]) + n3 * 12).to_float32_array(); var F3 := PackedVector3Array(); for i in n3: F3.append(Vector3(p3[i * 3], p3[i * 3 + 1], p3[i * 3 + 2]))
	var s3 := ConcavePolygonShape3D.new(); s3.set_faces(F3); s3.backface_collision = true; ResourceSaver.save(s3, "res://malla/c/bolsa_0t.res", ResourceSaver.FLAG_COMPRESS)
	print("FIN arboles"); quit()
