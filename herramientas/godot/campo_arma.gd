extends SceneTree
# pasa a los paquetes de la app lo que sacan los programas de Python
const D := "/ruta/al/taller/mapa/datos/"
func guarda(f: String, v: Variant) -> void: var q := FileAccess.open_compressed("res://campo/" + f, FileAccess.WRITE, FileAccess.COMPRESSION_ZSTD); q.store_var(v); q.close(); print(f, " ", FileAccess.get_file_as_bytes("res://campo/" + f).size() / 1e6, " MB")
func _init() -> void:
	ResourceLoader.add_resource_format_loader(Pieza.new()) # los programas del taller arrancan antes de que Godot registre el lector de piezas
	var a := OS.get_cmdline_user_args()
	if "caminos" in a: var d: Dictionary = JSON.parse_string(FileAccess.get_file_as_string(D + "k_caminos.json")); d.b = FileAccess.get_file_as_bytes(D + "k_caminos.bin"); guarda("caminos.dat", d)
	if "cactus" in a: cactus()
	if "matas" in a: guarda("matas.dat", {"ids": JSON.parse_string(FileAccess.get_file_as_string(D + "k_matas.json")), "b": FileAccess.get_file_as_bytes(D + "k_matas.bin")})
	if "sitios" in a: sitios()
	if "aurora" in a: var d: Dictionary = JSON.parse_string(FileAccess.get_file_as_string(D + "n_losas.json")); d.b = FileAccess.get_file_as_bytes(D + "n_losas.bin"); guarda("aurora.dat", d)
	if "pasto" in a: guarda("pasto.dat", {"b": FileAccess.get_file_as_bytes(D + "k_pasto.bin")})
	if "nombres" in a:
		var d: Dictionary = JSON.parse_string(FileAccess.get_file_as_string(D + "k_nombres.json")); var z := PackedByteArray(); var m := PackedByteArray()
		for v in d.Z: z.append(int(v))
		for v in d.M: m.append(int(v) % 1000)
		guarda("nombres.dat", {"n": PackedStringArray(d.N), "z": z, "m": m})
	if "agua" in a:
		var q := FileAccess.get_file_as_bytes(D + "k_agua.bin").to_float32_array(); var v := PackedVector3Array(); var ix := PackedInt32Array()
		for i in range(0, q.size(), 4): var o := v.size(); v.append_array([Vector3(q[i], -.42, q[i + 1]), Vector3(q[i + 2], -.42, q[i + 1]), Vector3(q[i + 2], -.42, q[i + 3]), Vector3(q[i], -.42, q[i + 3])]); ix.append_array([o, o + 1, o + 2, o, o + 2, o + 3])
		var A := []; A.resize(Mesh.ARRAY_MAX); A[Mesh.ARRAY_VERTEX] = v; A[Mesh.ARRAY_INDEX] = ix; var m := ArrayMesh.new(); m.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, A); print("agua ", ResourceSaver.save(m, "res://campo/agua.res", ResourceSaver.FLAG_COMPRESS))
	quit()
func cactus() -> void:
	var A := "/ruta/al/taller/arbol/"; var ix: Dictionary = JSON.parse_string(FileAccess.get_file_as_string(A + "cactus.json")); var b := FileAccess.get_file_as_bytes(A + "cactus.bin"); var m := ShaderMaterial.new(); m.shader = load("res://sombreado/cactus.gdshader"); m.set_shader_parameter("tc", load("res://tex/cactus_c.webp")); ResourceSaver.save(m, "res://mat/cactus.res"); m = load("res://mat/cactus.res")
	for k: String in ix:
		var q: Array = ix[k]; var n := int(q[0][1]); var f := func(i: int, w: int) -> PackedFloat32Array: return b.slice(int(q[i][0]), int(q[i][0]) + n * 4 * w).to_float32_array()
		var p: PackedFloat32Array = f.call(0, 3); var o: PackedFloat32Array = f.call(1, 3); var u: PackedFloat32Array = f.call(2, 2); var c: PackedFloat32Array = f.call(3, 4); var st := SurfaceTool.new(); st.begin(Mesh.PRIMITIVE_TRIANGLES)
		for i in n: st.set_normal(Vector3(o[i * 3], o[i * 3 + 1], o[i * 3 + 2])); st.set_uv(Vector2(u[i * 2], u[i * 2 + 1])); st.set_color(Color(c[i * 4], c[i * 4 + 1], c[i * 4 + 2], 1)); st.add_vertex(Vector3(p[i * 3], p[i * 3 + 1], p[i * 3 + 2]))
		st.index(); st.set_material(m); var am := st.commit(); ResourceSaver.save(am, "res://malla/c/%s.res" % k, ResourceSaver.FLAG_COMPRESS); print(k, " ", n / 3, " tri")
func sitios() -> void:
	var d: Dictionary = JSON.parse_string(FileAccess.get_file_as_string(D + "k_sitios.json")); var ids := PackedStringArray(); var idx := {}; var mi := PackedByteArray(); var mt := PackedFloat32Array(); var mc := PackedFloat32Array(); var mm := PackedFloat32Array(); var mb := PackedInt32Array(); var o := {}
	for m: Array in d.modelos:
		var k := "%s_%d" % [m[0], int(m[1])]; if not idx.has(k): idx[k] = ids.size(); ids.append(k)
		mi.append(idx[k]); for v in [0, 1, 2, 4, 5, 6, 8, 9, 10, 12, 13, 14]: mt.append(m[2][v])
		for v in (m[3] if m[3] is Array else [1, 1, 1]): mc.append(v)
		mm.append(float(m[5])); mb.append(int(m[6]))
	o["ids"] = ids; o["mi"] = mi; o["mt"] = mt; o["mc"] = mc; o["mm"] = mm; o["mb"] = mb; o["cuartos"] = d.cuartos; o["revisa"] = d.revisa; o["cosas"] = d.cosas; o["pozos"] = d.pozos; o["fuegos"] = []; o["muestra"] = []; var E := []; var cj := {}
	for k: String in d.cajas:
		var w := PackedFloat32Array()
		for c in d.cajas[k]: for v in c: w.append(v)
		cj[int(k)] = w
	for c: Dictionary in d.cuartos: E.append({"id": int(c.i), "x": (c.x0 + c.x1) * .5, "z": (c.z0 + c.z1) * .5, "w": c.x1 - c.x0, "d": c.z1 - c.z0})
	o["cajas"] = cj; o["edificios"] = E; var zs := {}; for f in DirAccess.get_files_at("res://campo/z"): if f.ends_with(".zm"): zs[f.get_basename()] = 1
	o["zonas"] = zs; var ya := {}; var c := {}; var M := PackedStringArray()
	for k: String in zs: if k[0] != "t" and not c.has(k[0]): c[k[0]] = "res://campo/z/%s.zm" % k
	for f: String in c.values():
		var m: Mesh = load(f); var nuevo := false
		for i in m.get_surface_count(): var g := "%s|%d" % [(m.surface_get_material(i) as ShaderMaterial).shader.resource_path, m.surface_get_format(i)]; if not ya.has(g): ya[g] = true; nuevo = true
		if nuevo: M.append(f)
	o["muestra"] = M; print("muestra ", ya.keys()); guarda("sitios.dat", o); print("modelos ", mi.size(), " tipos ", ids.size(), " zonas ", zs.size())
