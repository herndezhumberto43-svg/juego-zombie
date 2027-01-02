extends SceneTree
# Taller: animales. Cuerpo con huesos + sus movimientos en dos hojas más de movs.res
const IDS := ["dog", "deer", "cow", "bull", "pig", "horse", "goat", "rooster", "chicken", "wolf", "rabbit", "rat", "crow", "bear", "fox"]
func _init() -> void:
	ResourceLoader.add_resource_format_loader(Pieza.new()); var T: Node = load("res://taller/taller.gd").new(); var viejo: Texture2DArray = load("res://malla/movs.zm"); var capas: Dictionary = viejo.get_meta("capas").duplicate(); var ims: Array[Image] = []; var base := 0
	for k in capas.keys(): if String(k).begins_with("d_"): capas.erase(k)
	for k in capas: base = maxi(base, int(capas[k]) + 1)
	for i in base: ims.append(viejo.get_layer_data(i))
	var alto := viejo.get_height(); var D := FileAccess.get_file_as_bytes(T.GEO + "fauna.mov"); var tam := 360 * alto * 8
	for i in D.size() / tam: ims.append(Image.create_from_data(360, alto, false, Image.FORMAT_RGBAH, D.slice(i * tam, (i + 1) * tam)))
	for id: String in IDS:
		var n := "d_" + id; var j: Dictionary = T.lee(n); var I := ImporterMesh.new(); var fl := (Mesh.ARRAY_CUSTOM_RGBA8_UNORM << Mesh.ARRAY_FORMAT_CUSTOM0_SHIFT) | (Mesh.ARRAY_CUSTOM_RGBA8_UNORM << Mesh.ARRAY_FORMAT_CUSTOM1_SHIFT)
		for i in j.sup.size():
			var s: Dictionary = j.sup[i]; var a: Array = T.arreglos(s, j.b); a[Mesh.ARRAY_CUSTOM0] = j.b.slice(int(s.datos.j[0]), int(s.datos.j[0] + s.datos.j[1])); a[Mesh.ARRAY_CUSTOM1] = j.b.slice(int(s.datos.w[0]), int(s.datos.w[0] + s.datos.w[1])); a[Mesh.ARRAY_COLOR] = null
			var m := ShaderMaterial.new(); m.shader = load("res://sombreado/%s.gdshader" % ("persona_doble" if id == "crow" else "persona"))
			for k: Array in [["tc", "c"], ["tn", "n"]]: if s.mat.has(k[1]): m.set_shader_parameter(k[0], T.tex(s.mat[k[1]]))
			I.add_surface(Mesh.PRIMITIVE_TRIANGLES, a, [], {}, T.guarda(m, "res://mat/%s_%d.res" % [n, i]), "s%d" % i, fl)
		I.generate_lods(60, 25, []); var r: ArrayMesh = I.get_mesh(); var c: Array = j.caja; var L := 0.0
		for q in 2: for e in 3: L = maxf(L, absf(c[q * 6 + e]) + absf(c[q * 6 + 3 + e]))
		L = L * 1.25 + .15; r.custom_aabb = AABB(Vector3(-L, -.3, -L), Vector3(2 * L, L + float(j.alto) * .6 + .5, 2 * L)); r.set_meta("clips", j.clips); var P := PackedVector3Array(); var p: Array = j.pts
		for q in p.size() / 3: P.append(Vector3(p[q * 3], p[q * 3 + 1], p[q * 3 + 2]))
		r.set_meta("pts", P); r.set_meta("caja", PackedFloat32Array(c)); capas[n] = base + int(j.capa); print(n, " ", ResourceSaver.save(r, "res://malla/%s.res" % n, ResourceSaver.FLAG_COMPRESS), " puntos ", P.size(), " caja ", r.custom_aabb.size)
	var a := Texture2DArray.new(); a.create_from_images(ims); a.set_meta("capas", capas); print("MOVS ", ResourceSaver.save(a, "res://taller/movs.res", ResourceSaver.FLAG_COMPRESS), " hojas ", ims.size()); T.free(); quit()
