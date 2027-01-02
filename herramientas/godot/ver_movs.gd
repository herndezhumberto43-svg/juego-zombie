# Taller: saca las hojas de taller/movs.res (lo que dejan soldado.gd y fauna.gd) para movs_zm.py
extends SceneTree
func _init() -> void:
	var T: Texture2DArray = ResourceLoader.load("res://taller/movs.res"); print("MOVS ", T.get_width(), "x", T.get_height(), " x", T.get_layers(), " f ", T.get_format(), " ", T.get_meta("capas")); var I: Array = T.get("_images") if T.get("_images") and T.get("_images")[0] else range(19).map(func(i): return RenderingServer.texture_2d_layer_get(T.get_rid(), i))
	DirAccess.make_dir_recursive_absolute("/ruta/al/taller/nuevo/movs")
	for k in I.size(): FileAccess.open("/ruta/al/taller/nuevo/movs/%02d.bin" % k, FileAccess.WRITE).store_buffer((I[k] as Image).get_data())
	for f: String in ["p_z1_mov", "p_m_mov", "pasos"]: var r := load("res://malla/%s.res" % f); print(f, " ", r.get_class(), " ", (r.get_width() if r is Texture2D or r is TextureLayered else ""), " ", (r.get_height() if r is Texture2D or r is TextureLayered else ""), " ", (r.get_format() if r is Texture2D or r is TextureLayered else ""))
	quit()
