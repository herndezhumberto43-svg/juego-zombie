class_name Pieza extends ResourceFormatLoader
# Las piezas del mapa (.zm) van apretadas: cada byte de cada esquina en su propio renglón de una imagen PNG, porque así se parecen entre vecinos y pesan
# la mitad. Aquí se vuelven a armar: la imagen se abre, se gira y queda la malla tal como la quiere la tarjeta gráfica, sin perder nada.
func _get_recognized_extensions() -> PackedStringArray: return ["zm"]
func _handles_type(t: StringName) -> bool: return t == &"" or t == &"Resource" or t == &"Mesh" or t == &"ArrayMesh" or t == &"Shape3D" or t == &"ConcavePolygonShape3D"
func _get_resource_type(p: String) -> String: return "Resource" if p.get_extension() == "zm" else ""
func _load(p: String, _o: String, _h: bool, _c: int) -> Variant: return abre(FileAccess.get_file_as_bytes(p))
static func _filas(im: Image, y: int, h: int, n: int) -> PackedByteArray: var g := im.get_region(Rect2i(0, y, n, h)); g.rotate_90(ClockDirection.CLOCKWISE); return g.get_data()
const APRETADA := 0x42325a5a; const VARIAS := 0x7fffffff # las dos señas que puede traer al principio
static func suelta(b: PackedByteArray) -> PackedByteArray: return b.slice(8).decompress(b.decode_u32(4), FileAccess.COMPRESSION_BROTLI) if b.size() >= 8 and b.decode_u32(0) == APRETADA else b
static func bytes(p: String) -> PackedByteArray: return suelta(FileAccess.get_file_as_bytes(p)) # un archivo de datos, venga apretado o no
static func dato(p: String) -> Variant: # lo que se guardó con store_var
	var b := bytes(p); return FileAccess.open_compressed(p, FileAccess.READ, FileAccess.COMPRESSION_ZSTD).get_var() if b.slice(0, 4).get_string_from_ascii() == "GCPF" else bytes_to_var(b.slice(4))
static func abre(b: PackedByteArray) -> Resource:
	if b.size() < 8: return null
	b = suelta(b); if b.size() < 8: return null
	if b.decode_u32(0) == VARIAS: # un modelo con varios materiales: una pieza detrás de otra
		var T: Array = []; var p := 8; for _k in b.decode_u32(4): var l := b.decode_u32(p); T.append(_cara(suelta(b.slice(p + 4, p + 4 + l)))); p += 4 + l # nunca se le pregunta a la tarjeta gráfica desde el hilo que lee: si el juego espera este mismo modelo, los dos se quedarían detenidos
		var j := ArrayMesh.new(); j.set("_surfaces", T); return j
	var n := b.decode_u32(0); var d: Dictionary = bytes_to_var(b.slice(4, 4 + n)); if d.has("hojas"): return hojas(d, b, 4 + n)
	var im := Image.new(); if im.load_png_from_buffer(b.slice(4 + n)) != OK: return null
	if d.has("t"): # superficie para las balas: esquinas sin repetir y tres números por triángulo
		var V := _filas(im, 0, 12, d.v).to_vector3_array(); var I := _filas(im, 12, 12, d.t).to_int32_array(); var F := PackedVector3Array(); F.resize(I.size()); var k := 0
		for i in I: F[k] = V[i]; k += 1
		var s := ConcavePolygonShape3D.new(); s.set_faces(F); return s
	var m := ArrayMesh.new(); m.set("_surfaces", [_arma(d, im)]); return m
static func _cara(b: PackedByteArray) -> Dictionary: var n := b.decode_u32(0); var im := Image.new(); im.load_png_from_buffer(b.slice(4 + n)); return _arma(bytes_to_var(b.slice(4, 4 + n)), im)
static func _arma(d: Dictionary, im: Image) -> Dictionary: # los datos de una malla de un solo material
	var w: Array = d.w; var vd := _filas(im, 0, w[0], d.v); if w[1]: vd.append_array(_filas(im, w[0], w[1], d.v))
	var S := {"format": d.f, "primitive": Mesh.PRIMITIVE_TRIANGLES, "vertex_data": vd, "vertex_count": d.v, "aabb": d.b, "uv_scale": d.u, "index_data": _filas(im, w[0] + w[1] + w[2], w[3] * 3, d.i / 3), "index_count": d.i, "material": load("res://mat/%s.res" % d.m) if d.m else null}
	if w[2]: S.attribute_data = _filas(im, w[0] + w[1], w[2], d.v)
	return S
static func hojas(d: Dictionary, b: PackedByteArray, p: int) -> Texture2DArray: # los movimientos de todos los cuerpos: un PNG por hoja, con el tiempo a lo largo del renglón
	var L: Array[Image] = []
	for _k in d.hojas: var l := b.decode_u32(p); var im := Image.new(); im.load_png_from_buffer(b.slice(p + 4, p + 4 + l)); im.rotate_90(ClockDirection.CLOCKWISE); L.append(Image.create_from_data(d.w, d.h, false, Image.FORMAT_RGBAH, im.get_data())); p += 4 + l
	var t := Texture2DArray.new(); t.create_from_images(L); t.set_meta("capas", d.capas); return t
