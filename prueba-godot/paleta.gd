class_name Paleta extends SubViewport
# Huesos ya mezclados: la tarjeta gráfica mezcla la animación una sola vez por cuerpo (una fila de esta imagen chica)
# y cada punto del cuerpo solo lee el resultado. Antes cada punto repetía toda la mezcla, varias veces por cuadro.
const ANCHO := 360; const FILAS := 192
static var una: Paleta
var datos := PackedFloat32Array(); var im: Image; var tx: ImageTexture; var libres: Array[int] = []; var capas: Dictionary; var hoja := ColorRect.new()
func _init() -> void:
	una = self; size = Vector2i(ANCHO, FILAS); disable_3d = true; use_hdr_2d = true; transparent_bg = true; msaa_2d = Viewport.MSAA_DISABLED; render_target_update_mode = SubViewport.UPDATE_ALWAYS; gui_disable_input = true
	datos.resize(FILAS * 8); im = Image.create_from_data(2, FILAS, false, Image.FORMAT_RGBAF, datos.to_byte_array()); tx = ImageTexture.create_from_image(im)
	for i in FILAS: libres.append(FILAS - 1 - i)
	var movs: Texture2DArray = load("res://malla/movs.res"); capas = movs.get_meta("capas"); var m := ShaderMaterial.new(); m.shader = load("res://sombreado/paleta.gdshader"); m.set_shader_parameter("movs", movs); m.set_shader_parameter("datos", tx)
	hoja.material = m; hoja.size = Vector2(ANCHO, FILAS); hoja.mouse_filter = Control.MOUSE_FILTER_IGNORE; add_child(hoja)
func toma() -> int: assert(not libres.is_empty(), "no hay más filas de huesos"); return libres.pop_back()
func suelta(f: int) -> void: libres.append(f)
func pon(f: int, a: Vector4, b: Vector4) -> void:
	var i := f * 8; datos[i] = a.x; datos[i + 1] = a.y; datos[i + 2] = a.z; datos[i + 3] = a.w; datos[i + 4] = b.x; datos[i + 5] = b.y; datos[i + 6] = b.z; datos[i + 7] = b.w
func sube() -> void: im.set_data(2, FILAS, false, Image.FORMAT_RGBAF, datos.to_byte_array()); tx.update(im)
