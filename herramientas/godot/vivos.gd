extends SceneTree
# guarda campo/vivos.dat: vehículos, animales, infectados que esperan y cuerpos
func _init() -> void:
	var d: Dictionary = JSON.parse_string(FileAccess.get_file_as_string("/ruta/al/taller/mapa/datos/vivos.json")); var f := FileAccess.open_compressed("res://campo/vivos.dat", FileAccess.WRITE, FileAccess.COMPRESSION_ZSTD); f.store_var(d); f.close()
	var g := FileAccess.open_compressed("res://campo/vivos.dat", FileAccess.READ, FileAccess.COMPRESSION_ZSTD); var e: Dictionary = g.get_var(); print("vivos.dat ", e.keys(), " ", e.carros.size(), " vehículos"); quit()
