extends SceneTree
# Taller: movimientos, protagonistas, armas y animaciones de zombies, a partir de taller/geo. No va en la app.
var T = load("res://taller/taller.gd").new()
func bytes(f: String) -> PackedByteArray: return FileAccess.get_file_as_bytes(T.GEO + f)
func js(f: String) -> Dictionary: return JSON.parse_string(FileAccess.get_file_as_string(T.GEO + f))
func _init() -> void:
	var que := OS.get_cmdline_user_args(); if que.is_empty(): que = ["pasos", "gente", "armas", "zombis"]
	if "pasos" in que: pasos()
	if "gente" in que: gente("p_m"); gente("p_f")
	if "armas" in que: for w in ["ak", "arco", "ballesta", "bate", "escopeta", "franco", "hacha", "machete", "martillo", "pistola", "revolver"]: arma("w_" + w)
	if "zombis" in que: zombis()
	if "cosas" in que: cosas()
	T.free(); quit()
func pasos() -> void:
	var j := js("pasos.json"); var r := Resource.new(); var q := bytes("pasos.q").to_vector4_array(); var p := bytes("pasos.p").to_vector3_array(); var c := {}; var g := {}
	for k in j.clips: var x: Dictionary = j.clips[k]; c[k] = {"o": int(x.o), "f": int(x.f), "d": float(x.d), "loop": bool(x.loop), "v": float(x.v)}
	for s in j.agarres: g[s] = {}; for w in j.agarres[s]: g[s][w] = {}; for h in j.agarres[s][w]: var a: Dictionary = j.agarres[s][w][h]; g[s][w][h] = [Vector3(a.p[0], a.p[1], a.p[2]), Quaternion(a.q[0], a.q[1], a.q[2], a.q[3]).normalized()]
	r.set_meta("clips", c); r.set_meta("q", q); r.set_meta("p", p); r.set_meta("par", PackedInt32Array(j.par)); r.set_meta("agarres", g); print("PASOS ", ResourceSaver.save(r, "res://malla/pasos.res", ResourceSaver.FLAG_COMPRESS), " ", q.size(), " ", p.size(), " ", g.m.keys())
func gente(id: String) -> void:
	var j: Dictionary = T.lee(id); var I := ImporterMesh.new(); var fl := (Mesh.ARRAY_CUSTOM_RGBA8_UNORM << Mesh.ARRAY_FORMAT_CUSTOM0_SHIFT) | (Mesh.ARRAY_CUSTOM_RGBA8_UNORM << Mesh.ARRAY_FORMAT_CUSTOM1_SHIFT)
	for i in j.sup.size():
		var s: Dictionary = j.sup[i]; var a: Array = T.arreglos(s, j.b); a[Mesh.ARRAY_CUSTOM0] = j.b.slice(int(s.datos.j[0]), int(s.datos.j[0] + s.datos.j[1])); a[Mesh.ARRAY_CUSTOM1] = j.b.slice(int(s.datos.w[0]), int(s.datos.w[0] + s.datos.w[1])); a[Mesh.ARRAY_COLOR] = null; var m := ShaderMaterial.new(); m.shader = load("res://sombreado/%s.gdshader" % ("pelo" if s.mat.alfa == "MASK" else "persona"))
		for k in {"tc": "c", "tn": "n", "to": "o"}: var q: String = {"tc": "c", "tn": "n", "to": "o"}[k]; if s.mat.has(q): m.set_shader_parameter(k, T.tex(s.mat[q]))
		I.add_surface(Mesh.PRIMITIVE_TRIANGLES, a, [], {}, T.guarda(m, "res://mat/%s_%d.res" % [id, i]), "s%d" % i, fl)
	I.generate_lods(60, 25, []); var r: ArrayMesh = I.get_mesh(); r.custom_aabb = AABB(Vector3(-1.1, -.2, -1.3), Vector3(2.2, 2.5, 2.6)); var h := js(id + ".hueso.json"); r.set_meta("hueso", {"s": float(h.s), "bind": PackedFloat32Array(h.bind)}); T.guarda(r, "res://malla/%s.res" % id); print(id, " superficies ", r.get_surface_count())
func arma(id: String) -> void:
	var j: Dictionary = T.lee(id); var n: int = j.arma.p0.size(); var d := {"cen": v(j.arma.cen), "tam": v(j.arma.tam), "punta": v(j.arma.punta), "p0": j.arma.p0.map(v)}; var mats := []
	for i in j.sup.size(): j.sup[i].mat.alfa = "OPAQUE"; j.sup[i].mat.doble = false; var m: StandardMaterial3D = T.material(id, i, j.sup[i]); m.texture_filter = BaseMaterial3D.TEXTURE_FILTER_LINEAR_WITH_MIPMAPS; m.ao_light_affect = .3; ResourceSaver.save(m, m.resource_path, ResourceSaver.FLAG_COMPRESS); mats.append(m)
	for k in n:
		var am := ArrayMesh.new(); var ms := []
		for i in j.sup.size(): if int(j.sup[i].pieza) == k: am.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, T.arreglos(j.sup[i], j.b)); ms.append(mats[i])
		var r: ArrayMesh = T.a_malla(am, ms, "res://malla/%s_%d.res" % [id, k]); if k == 0: r.set_meta("arma", d); ResourceSaver.save(r, r.resource_path, ResourceSaver.FLAG_COMPRESS)
	print(id, " piezas ", n)
func v(a: Array) -> Vector3: return Vector3(a[0], a[1], a[2])
func zombis() -> void:
	var ids := ["p_z1", "p_z2", "p_z3", "p_z4", "p_z5", "p_z7"]; var ims: Array[Image] = []; var alto := 0; var capas := {}; var inf := {}
	for id in ids: inf[id] = js(id + ".mov.json"); alto = maxi(alto, int(inf[id].alto))
	for id in ids:
		var im := Image.create_from_data(360, int(inf[id].alto), false, Image.FORMAT_RGBAH, bytes(id + ".mov")); var g := Image.create_empty(360, alto, false, Image.FORMAT_RGBAH); g.blit_rect(im, Rect2i(0, 0, 360, im.get_height()), Vector2i.ZERO); capas[id] = ims.size(); ims.append(g)
		var m: ArrayMesh = load("res://malla/%s.res" % id); m.set_meta("clips", inf[id].clips); m.set_meta("pts", bytes(id + ".pts").to_vector3_array()); print(id, " ", ResourceSaver.save(m, m.resource_path, ResourceSaver.FLAG_COMPRESS), " ", m.get_meta("pts").size() / 3)
	var a := Texture2DArray.new(); a.create_from_images(ims); a.set_meta("capas", capas); print("MOVS ", ResourceSaver.save(a, "res://taller/movs.res", ResourceSaver.FLAG_COMPRESS), " ", alto)
# lo que se recoge: cada cosa es una sola malla, ya con su tamaño
func cosas() -> void:
	for q in [["can", "o21", [0, 1, 2]], ["lata", "o21", [1]], ["water", "o22", [0]], ["med", "o20", [0]], ["ammo", "o18", [0]]]:
		var j: Dictionary = T.lee(q[1]); var am := ArrayMesh.new(); var ms := []
		for i in q[2]:
			var s: Dictionary = j.sup[i]; s.mat.alfa = "OPAQUE"; var a: Array = T.arreglos(s, j.b); var P: PackedVector3Array = a[0]; var o := v(j.off[i]) if q[0] != "lata" else Vector3.ZERO
			for k in P.size(): P[k] = (P[k] + o) * float(j.esc)
			a[0] = P; am.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, a); var m: StandardMaterial3D = T.material(q[1], i, s); m.ao_light_affect = .3; ResourceSaver.save(m, m.resource_path, ResourceSaver.FLAG_COMPRESS); ms.append(m)
		var r: ArrayMesh = T.a_malla(am, ms, "res://malla/c_%s.res" % q[0]); print(q[0], " ", r.get_aabb(), " tri ", r.surface_get_array_index_len(0) / 3)
	# botella de agua para la mano: perfil girado
	var sb := SurfaceTool.new(); sb.begin(Mesh.PRIMITIVE_TRIANGLES); var azul := Color("8fb4c4"); var eti := Color("2f6f9a"); var tapa := Color("e9e6dc")
	var perfil := [[0.0, 0.0, azul], [.026, 0.0, azul], [.031, .006, azul], [.032, .05, azul], [.0325, .062, eti], [.0325, .118, eti], [.032, .13, azul], [.031, .145, azul], [.024, .168, azul], [.0135, .186, azul], [.0125, .194, azul], [.0155, .195, tapa], [.0155, .212, tapa], [.0, .2125, tapa]]
	for i in perfil.size() - 1:
		var q: Array = perfil[i]; var r: Array = perfil[i + 1]; var n := Vector2(r[1] - q[1], q[0] - r[0]).normalized()
		for k in 14:
			var g0 := TAU * k / 14; var g1 := TAU * (k + 1) / 14; var f := func(w: Array, g: float) -> void: sb.set_color(q[2]); sb.set_normal(Vector3(cos(g) * n.x, n.y, sin(g) * n.x)); sb.add_vertex(Vector3(cos(g) * w[0], w[1], sin(g) * w[0]))
			for h in [[q, g0], [r, g1], [r, g0], [q, g0], [q, g1], [r, g1]]: f.call(h[0], h[1])
	var mb := StandardMaterial3D.new(); mb.vertex_color_use_as_albedo = true; mb.vertex_color_is_srgb = true; mb.roughness = .25; T.guarda(mb, "res://mat/botella.res"); var bo := sb.commit(); bo.surface_set_material(0, mb); T.guarda(bo, "res://malla/c_botella.res"); print("botella ", bo.get_aabb())
	# mochila de lona recostada: marca un montón de cosas en el suelo
	var st := SurfaceTool.new(); st.begin(Mesh.PRIMITIVE_TRIANGLES); var X := func(g: float) -> Basis: return Basis(Vector3.RIGHT, -PI / 2 + g)
	blando(st, .19, .25, .115, .55, Transform3D(X.call(.06), Vector3(0, .115, 0)), Color("4c4a36")); blando(st, .195, .1, .125, .6, Transform3D(X.call(.06), Vector3(0, .13, -.17)), Color("2b281f")); blando(st, .14, .11, .05, .55, Transform3D(X.call(.06), Vector3(0, .225, .08)), Color("4c4a36"))
	for s in [-1.0, 1.0]:
		caja(st, Vector3(.026, .3, .012), Transform3D(X.call(.04), Vector3(s * .085, .247, -.02)), Color("2b281f")); caja(st, Vector3(.036, .03, .016), Transform3D(X.call(.04), Vector3(s * .085, .253, -.04)), Color("8a8470"))
		var to := TorusMesh.new(); to.inner_radius = .114; to.outer_radius = .146; to.rings = 20; to.ring_segments = 6; _mete(st, to.get_mesh_arrays(), Transform3D(Basis(), Vector3(s * .13, .03, 0)), Color("2b281f"))
	var mt := StandardMaterial3D.new(); mt.vertex_color_use_as_albedo = true; mt.vertex_color_is_srgb = true; mt.roughness = .93; mt.metallic_specular = .25; T.guarda(mt, "res://mat/bulto.res"); var b := st.commit(); b.surface_set_material(0, mt); T.guarda(b, "res://malla/c_bulto.res"); print("bulto ", b.get_aabb())
func _mete(st: SurfaceTool, a: Array, t: Transform3D, c: Color) -> void:
	var V: PackedVector3Array = a[0]; var N: PackedVector3Array = a[1]
	for i in a[12]: st.set_color(c); st.set_normal((t.basis * N[i]).normalized()); st.add_vertex(t * V[i])
func caja(st: SurfaceTool, s: Vector3, t: Transform3D, c: Color) -> void: var b := BoxMesh.new(); b.size = s; _mete(st, b.get_mesh_arrays(), t, c)
func blando(st: SurfaceTool, w: float, h: float, d: float, e: float, t: Transform3D, c: Color) -> void:
	var m := SphereMesh.new(); m.radius = 1.0; m.height = 2.0; m.radial_segments = 22; m.rings = 14; var a := m.get_mesh_arrays(); var V: PackedVector3Array = a[0]; var f := func(x: float, r: float) -> float: return signf(x) * pow(absf(x), e) * r
	for i in V.size(): var p := V[i]; var k := 1.0 + .035 * sin(p.x * 9 + p.y * 7) * sin(p.z * 8 + p.y * 5); V[i] = Vector3(f.call(p.x, w), f.call(p.y, h), f.call(p.z, d)) * k
	a[0] = V; var g := ArrayMesh.new(); g.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, a); var s2 := SurfaceTool.new(); s2.create_from(g, 0); s2.generate_normals(); _mete(st, s2.commit_to_arrays(), t, c)
