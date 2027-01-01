extends SceneTree
# Taller: convierte la ciudad ya repartida (python) en mallas, materiales y datos del juego.
const Z := "/ruta/al/taller/mapa/zonas/"; const GEO := "/ruta/al/taller/taller/geo/"; const D := "/ruta/al/taller/mapa/datos/"
var ZD := Z; var SD := "res://ciudad/"; var T: Node3D; var mats := {}; var t0 := 0
func sm(nom: String, sh: String, p := {}) -> ShaderMaterial:
	var m := ShaderMaterial.new(); m.shader = load("res://sombreado/%s.gdshader" % sh)
	for k in p: m.set_shader_parameter(k, p[k])
	return T.guarda(m, "res://mat/%s.res" % nom)
func _init() -> void:
	ResourceLoader.add_resource_format_loader(Pieza.new()) # los programas del taller arrancan antes de que Godot registre el lector de piezas
	T = load("res://taller/taller.gd").new(); t0 = Time.get_ticks_msec(); for d in ["ciudad", "malla/c", "mat/c"]: DirAccess.make_dir_recursive_absolute(ProjectSettings.globalize_path("res://" + d))
	var a := OS.get_cmdline_user_args(); var de := int(a[1]) if a.size() > 1 else 0; var cada := int(a[2]) if a.size() > 2 else 1
	if a[0] == "zonas": zonas(de, cada, a[3] if a.size() > 3 else "")
	elif a[0] == "campo": ZD = "/ruta/al/taller/mapa/zonas_campo/"; SD = "res://campo/z/"; DirAccess.make_dir_recursive_absolute(ProjectSettings.globalize_path(SD)); zonas(de, cada, a[3] if a.size() > 3 else "")
	elif a[0] == "modelos": modelos(de, cada, a[3] if a.size() > 3 else "lista48")
	elif a[0] == "datos": datos()
	elif a[0] == "mats": materiales()
	elif a[0] == "sueltas": sueltas()
	print("FIN ", a[0], " ", (Time.get_ticks_msec() - t0) / 1000.0, " s"); quit()
func materiales() -> void:
	var tc := load("res://tex/ciudad_c.webp"); var tn := load("res://tex/ciudad_n.png"); var ru := load("res://tex/ruido.png"); print(tc, " ", tc.get_layers(), " ", tn.get_layers())
	sm("c_mundo", "mundo", {"tc": tc, "tn": tn, "ruido": ru}); sm("c_piso", "piso", {"tc": tc, "tn": tn, "ruido": ru}); sm("c_vidrio", "vidrio"); sm("c_malla", "malla"); sm("c_calca", "calca", {"hoja": load("res://tex/calcas_es.png")})
func zonas(de: int, cada: int, solo := "") -> void:
	var I: Dictionary = JSON.parse_string(FileAccess.get_file_as_string(ZD + "indice.json")); var n := 0; var M := {"s": "c_piso", "v": "c_vidrio", "c": "c_calca", "a": "c_malla"}; var ks := I.keys(); var fl := Mesh.ARRAY_FLAG_COMPRESS_ATTRIBUTES | (Mesh.ARRAY_CUSTOM_RGBA8_UNORM << Mesh.ARRAY_FORMAT_CUSTOM0_SHIFT)
	var qs := {}; for q in (JSON.parse_string(FileAccess.get_file_as_string(solo.substr(1))) if solo.begins_with("@") else Array(solo.split(","))): qs[q] = true
	for q in ks.size():
		if q % cada != de or (solo != "" and not qs.has(ks[q])): continue
		var k: String = ks[q]; var d: Dictionary = I[k].d; var b := FileAccess.get_file_as_bytes(ZD + k + ".bin"); var f := func(c: String) -> PackedByteArray: return b.slice(int(d[c][0]), int(d[c][0] + d[c][1]))
		var a := []; a.resize(Mesh.ARRAY_MAX); a[Mesh.ARRAY_VERTEX] = f.call("p").to_vector3_array(); a[Mesh.ARRAY_NORMAL] = f.call("n").to_vector3_array(); a[Mesh.ARRAY_TANGENT] = f.call("t").to_float32_array(); a[Mesh.ARRAY_TEX_UV] = f.call("uv").to_vector2_array(); a[Mesh.ARRAY_COLOR] = f.call("c").to_color_array(); a[Mesh.ARRAY_CUSTOM0] = f.call("e"); a[Mesh.ARRAY_INDEX] = f.call("i").to_int32_array()
		if not I[k].has("orden"):
			var sin := a.duplicate(); sin[Mesh.ARRAY_CUSTOM0] = null; var st := SurfaceTool.new(); st.create_from_arrays(sin); st.optimize_indices_for_cache(); var ix: PackedInt32Array = st.commit_to_arrays()[Mesh.ARRAY_INDEX]; if ix.size() == a[Mesh.ARRAY_INDEX].size(): a[Mesh.ARRAY_INDEX] = ix
		if k[0] in ["v", "c", "a"]: a[Mesh.ARRAY_CUSTOM0] = null
		var am := ArrayMesh.new(); am.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, a, [], {}, fl if not k[0] in ["v", "c", "a"] else Mesh.ARRAY_FLAG_COMPRESS_ATTRIBUTES); am.surface_set_material(0, load("res://mat/%s.res" % M.get(k[0], "c_mundo"))); cruda(k, am, M.get(k[0], "c_mundo")); n += 1
		if k[0] in ["g", "d", "i"]:
			if d.has("f") and int(d.f[1]) == 0: continue
			var ca := FileAccess.open(CR + SD.get_slice("/", 2) + "/t" + k, FileAccess.WRITE); ca.store_buffer((f.call("f").to_vector3_array() if d.has("f") else am.get_faces()).to_byte_array()); ca.close()
	print("zonas ", n)
const CR := "/ruta/al/taller/mapa/crudas/" # aquí quedan los bytes de cada pieza; zm.py los aprieta y los deja en el juego
func cruda(k: String, am: ArrayMesh, mat: String) -> void:
	var S: Dictionary = (am.get("_surfaces") as Array)[0]; var nv: int = S.vertex_count; var ni: int = S.index_count; var at: PackedByteArray = S.get("attribute_data", PackedByteArray()); var vt: PackedByteArray = S.vertex_data; assert((am.get("_surfaces") as Array).size() == 1)
	var d := {"f": S.format, "v": nv, "i": ni, "b": S.aabb, "u": S.uv_scale, "m": mat, "w": [8, vt.size() / nv - 8, at.size() / nv, S.index_data.size() / ni]}; var h := var_to_bytes(d); var o := FileAccess.open(CR + SD.get_slice("/", 2) + "/" + k, FileAccess.WRITE); o.store_32(h.size()); o.store_buffer(h); o.store_32(nv); o.store_32(ni); for x in d.w: o.store_32(x)
	o.store_buffer(vt); o.store_buffer(at); o.store_buffer(S.index_data); o.close()
func modelos(de: int, cada: int, lista := "lista48") -> void:
	var L := FileAccess.get_file_as_string("/ruta/al/taller/taller/%s.txt" % lista).split("\n"); var vid := load("res://mat/c_vidrio.res")
	for q in L.size():
		if q % cada != de: continue
		var w := L[q].split(":"); var id := w[0]; var info := ""
		for niv in "abc":
			var j: Dictionary = T.lee("m_%s_%s%s" % [id, w[1], niv]); var am := ArrayMesh.new()
			for i in j.sup.size():
				var s: Dictionary = j.sup[i]; var a: Array = T.arreglos(s, j.b); var k: Dictionary = s.mat; var pinta: bool = s.datos.has("c"); var c0 := am.get_surface_count(); var m: Material = vid
				if not pinta: a[Mesh.ARRAY_COLOR] = null
				if pinta and niv != "a":
					a[Mesh.ARRAY_COLOR] = null; var nom := "c/%s_lejos" % id
					if not mats.has(nom): mats[nom] = sm(nom, "cosa_lejos", {"tc": T.tex(k.c), "to": T.tex(id + "_m.png")})
					m = mats[nom]
				elif k.alfa != "BLEND":
					var sh := "cosa_recorte" if k.alfa == "MASK" else ("cosa_pintura" if pinta else ("cosa_doble" if id[0] in ["e", "c"] and k.get("doble") else "cosa")); var nom := "c/%s_%s" % [id, str([sh, k.get("c"), k.get("n"), k.get("o"), k.color, k.rug, k.met, k.get("ne")]).md5_text().substr(0, 6)]
					if sh != "cosa_pintura": a[Mesh.ARRAY_COLOR] = null
					if not mats.has(nom):
						var p := {"color": Vector3(k.color[0], k.color[1], k.color[2]), "metal": k.met if k.has("o") else 0.0, "rugoso": k.rug}
						for z in [["c", "tc"], ["n", "tn"], ["o", "to"]]: if k.has(z[0]): p[z[1]] = T.tex(k[z[0]])
						if k.has("ne"): p["relieve"] = k.ne
						mats[nom] = sm(nom, sh, p)
					m = mats[nom]
				else: a[Mesh.ARRAY_COLOR] = null
				am.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, a, [], {}, Mesh.ARRAY_FLAG_COMPRESS_ATTRIBUTES); am.surface_set_material(c0, m)
			T.guarda(am, "res://malla/c/%s_%s%s.res" % [id, w[1], niv]); info += " %s:%d" % [niv, am.get_surface_count()]
			if niv == "b": var sh := ConcavePolygonShape3D.new(); sh.set_faces(am.get_faces()); T.guarda(sh, "res://malla/c/%s_%st.res" % [id, w[1]])
		print(id, "_", w[1], info)
func datos() -> void:
	var d: Dictionary = JSON.parse_string(FileAccess.get_file_as_string(D + "c_datos.json")); var o := {}; var ids := PackedStringArray(); var idx := {}; var mi := PackedByteArray(); var mt := PackedFloat32Array(); var mc := PackedFloat32Array(); var mm := PackedFloat32Array(); var mb := PackedInt32Array()
	var pon := func(m: Array, b: int) -> void:
		var k := "%s_%d" % [m[0], int(m[1])]; if m[0] in ["o18", "o19", "o20", "o21", "o22"] or (m[7] == 0) or str(m[6]).begins_with("base"): return
		if not idx.has(k): idx[k] = ids.size(); ids.append(k)
		mi.append(idx[k]); for v in [0, 1, 2, 4, 5, 6, 8, 9, 10, 12, 13, 14]: mt.append(m[2][v])
		for v in (m[3] if m[3] is Array else [1, 1, 1]): mc.append(v)
		mm.append(float(m[5])); mb.append(b)
	for m in d.modelos: pon.call(m, -1)
	for e in d.edificios: for m in e.modelos: pon.call(m, int(e.id))
	var r := RandomNumberGenerator.new(); r.seed = 41
	for q in d.arboles: # árboles de verdad en los lugares de siempre; algunos ya secándose
		var g := r.randf() * TAU; var s: float = q[2] * r.randf_range(.92, 1.08); var b := Basis(Vector3.UP, g).scaled(Vector3(s, s * r.randf_range(.9, 1.1), s)); var w := r.randf(); var c: Array = [1.0, 1.0, 1.0] if w < .45 else [1.25, 1.1, .75] if w < .75 else [1.5, 1.12, .62]
		for i in 3: c[i] *= r.randf_range(.92, 1.08)
		var x := b.x; var y := b.y; var z := b.z; pon.call(["arb%d" % (0 if w < .6 else 1), 0, [x.x, x.y, x.z, 0, y.x, y.y, y.z, 0, z.x, z.y, z.z, 0, q[0], 0.0, q[1], 1], c, 0, 150.0, "arbol", 1], -1)
	for q in JSON.parse_string(FileAccess.get_file_as_string(D + "bolsas.json")): var b := Basis(Vector3.UP, q[4]).scaled(Vector3.ONE * q[3]); pon.call(["bolsa", 0, [b.x.x, b.x.y, b.x.z, 0, b.y.x, b.y.y, b.y.z, 0, b.z.x, b.z.y, b.z.z, 0, q[0], q[1], q[2], 1], null, 0, 60.0, "bolsa", 1], -1)
	o["ids"] = ids; o["mi"] = mi; o["mt"] = mt; o["mc"] = mc; o["mm"] = mm; o["mb"] = mb
	var cj := PackedFloat32Array(); for c in d.cajas: for v in c: cj.append(v)
	o["cajas"] = cj; var E := []
	for e in d.edificios:
		var q := PackedFloat32Array(); for c in e.cajas: for v in c: q.append(v)
		E.append({"id": int(e.id), "x": e.x, "z": e.z, "w": e.w, "d": e.d, "h": e.h, "W": e.W, "D": e.D, "ry": e.ry, "tipo": e.tipo, "top": e.top, "escalerilla": e.escalerilla, "azotea": e.azotea, "botin": e.botin, "cajas": q, "revisa": e.revisa})
	o["edificios"] = E; o["pisos"] = FileAccess.get_file_as_bytes(D + "pisos.raw"); o["maleza"] = FileAccess.get_file_as_bytes(D + "maleza.raw"); for k in ["cuartos", "cosas", "revisa", "fuegos", "arboles", "postes", "retenes", "manzanas", "refugio", "parque", "cerca", "escombros", "carpas"]: o[k] = d[k]
	var zs := {}; for f in DirAccess.get_files_at("res://ciudad"): if f.ends_with(".zm"): zs[f.get_basename()] = 1
	o["zonas"] = zs; o["muestra"] = muestra(zs.keys()); var f := FileAccess.open_compressed("res://ciudad/ciudad.dat", FileAccess.WRITE, FileAccess.COMPRESSION_ZSTD); f.store_var(o); f.close(); print("modelos ", mi.size(), " tipos ", ids.size(), " cajas ", cj.size() / 6, " zonas ", zs.size())
func sueltas() -> void: # lo que se lleva en la mano y lo que se recoge: la misma luz que la ciudad; y el cielo y la neblina
	for f in DirAccess.get_files_at("res://malla"):
		if not (f.begins_with("w_") or f.begins_with("c_")): continue
		var am: ArrayMesh = load("res://malla/" + f); var cam := false
		for i in am.get_surface_count():
			var m := am.surface_get_material(i); if not m is BaseMaterial3D: continue
			var b: BaseMaterial3D = m; var c := b.albedo_color.srgb_to_linear(); var p := {"color": Vector3(c.r, c.g, c.b), "metal": b.metallic, "rugoso": b.roughness, "relieve": b.normal_scale}
			if b.albedo_texture: p["tc"] = b.albedo_texture
			if b.normal_enabled: p["tn"] = b.normal_texture
			if b.ao_enabled: p["to"] = b.ao_texture
			am.surface_set_material(i, sm("s_%s_%d" % [f.get_basename(), i], "cosa", p)); cam = true; print(f, " ", i, " ", b.transparency, " ", b.vertex_color_use_as_albedo, " ", p.keys())
		if cam: T.guarda(am, "res://malla/" + f)
	var e: Environment = T.ambiente(); e.tonemap_exposure = 1.3; e.glow_hdr_threshold = 2.4; e.glow_intensity = .38; e.glow_bloom = .02; e.fog_light_energy = .68; e.fog_density = .0042; T.guarda(e, "res://mat/cielo.res")
func muestra(zs: Array) -> PackedStringArray: # las mallas que hay que enseñar una vez para que la tarjeta arme todos sus programas
	var L := PackedStringArray(); var ya := {}; var c := {}
	for k: String in zs: if k[0] != "t" and not c.has(k[0]): c[k[0]] = "res://ciudad/%s.zm" % k
	var F: Array = c.values(); for f in DirAccess.get_files_at("res://malla/c"): if not f.ends_with("t.res"): F.append("res://malla/c/" + f)
	for f: String in F:
		var m: Mesh = load(f); var nuevo := false
		for i in m.get_surface_count(): var g := "%s|%d" % [(m.surface_get_material(i) as ShaderMaterial).shader.resource_path, m.surface_get_format(i)]; if not ya.has(g): ya[g] = true; nuevo = true
		if nuevo: L.append(f)
	print("muestra ", L.size(), " de ", ya.size(), " tipos: ", ya.keys()); return L
