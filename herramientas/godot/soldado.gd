extends SceneTree
# Taller: el soldado infectado. Su cuerpo y sus movimientos se suman a los de los demás (una hoja más en movs.res)
func _init() -> void:
	ResourceLoader.add_resource_format_loader(Pieza.new()); var T: Node = load("res://taller/taller.gd").new(); var id := "p_z8"
	var j: Dictionary = T.lee(id); var I := ImporterMesh.new(); var fl := (Mesh.ARRAY_CUSTOM_RGBA8_UNORM << Mesh.ARRAY_FORMAT_CUSTOM0_SHIFT) | (Mesh.ARRAY_CUSTOM_RGBA8_UNORM << Mesh.ARRAY_FORMAT_CUSTOM1_SHIFT)
	for i in j.sup.size():
		var s: Dictionary = j.sup[i]; var a: Array = T.arreglos(s, j.b); a[Mesh.ARRAY_CUSTOM0] = j.b.slice(int(s.datos.j[0]), int(s.datos.j[0] + s.datos.j[1])); a[Mesh.ARRAY_CUSTOM1] = j.b.slice(int(s.datos.w[0]), int(s.datos.w[0] + s.datos.w[1])); a[Mesh.ARRAY_COLOR] = null
		var m := ShaderMaterial.new(); m.shader = load("res://sombreado/persona.gdshader"); for k: Array in [["tc", "c"], ["tn", "n"], ["to", "o"]]: m.set_shader_parameter(k[0], T.tex(s.mat[k[1]]))
		I.add_surface(Mesh.PRIMITIVE_TRIANGLES, a, [], {}, T.guarda(m, "res://mat/%s_%d.res" % [id, i]), "s%d" % i, fl)
	I.generate_lods(60, 25, []); var r: ArrayMesh = I.get_mesh(); var z1: ArrayMesh = load("res://malla/p_z1.res"); r.custom_aabb = z1.custom_aabb
	var info: Dictionary = JSON.parse_string(FileAccess.get_file_as_string(T.GEO + id + ".mov.json")); r.set_meta("clips", info.clips); r.set_meta("pts", FileAccess.get_file_as_bytes(T.GEO + id + ".pts").to_vector3_array()); print(id, " guarda ", ResourceSaver.save(r, "res://malla/%s.res" % id, ResourceSaver.FLAG_COMPRESS), " superficies ", r.get_surface_count(), " z1: ", z1.get_meta_list(), " claves ", (z1.get_meta("clips") as Dictionary).keys())
	var viejo: Texture2DArray = load("res://malla/movs.zm"); var capas: Dictionary = viejo.get_meta("capas").duplicate(); var ims: Array[Image] = []
	for i in viejo.get_layers(): ims.append(viejo.get_layer_data(i))
	var im := Image.create_from_data(int(info.ancho), int(info.alto), false, Image.FORMAT_RGBAH, FileAccess.get_file_as_bytes(T.GEO + id + ".mov")); var g := Image.create_empty(360, viejo.get_height(), false, Image.FORMAT_RGBAH); g.blit_rect(im, Rect2i(Vector2i.ZERO, im.get_size()), Vector2i.ZERO)
	if capas.has(id): ims[capas[id]] = g
	else: capas[id] = ims.size(); ims.append(g)
	var a := Texture2DArray.new(); a.create_from_images(ims); a.set_meta("capas", capas); print("MOVS ", ResourceSaver.save(a, "res://taller/movs.res", ResourceSaver.FLAG_COMPRESS), " ", capas, " mide ", im.get_size(), " de ", viejo.get_height()); T.free(); quit()
