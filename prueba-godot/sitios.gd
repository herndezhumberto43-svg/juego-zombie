class_name Sitios extends Ciudad
# Las construcciones de fuera de la ciudad: pueblo, granjas, gasolineras, base, puerto y Nueva Aurora (h: lo mediano, de lejos). Igual que la ciudad, pero la versión de lejos
# también se lee y se suelta, porque el mundo entero no cabe de una vez.
const MEDIDAS := {"l": [160.0, 660.0, 760.0, 860.0, 0.0], "h": [160.0, 150.0, 190.0, 250.0, 0.0], "g": [160.0, 50.0, 96.0, 140.0, 60.0], "d": [80.0, 44.0, 66.0, 100.0, 36.0], "v": [160.0, 90.0, 110.0, 160.0, 0.0], "c": [80.0, 60.0, 80.0, 120.0, 0.0], "a": [160.0, 90.0, 120.0, 170.0, 0.0], "i": [0.0, 24.0, 40.0, 70.0, 24.0]}
func _init() -> void: ori = -3200.0; car = "res://campo/z/"; lado = 160.0; clases = MEDIDAS; hasta = 870.0; tope = 720.0
static func lee() -> Dictionary: var f := FileAccess.open_compressed("res://campo/sitios.dat", FileAccess.READ, FileAccess.COMPRESSION_ZSTD); return f.get_var()
func alcanza(id: String, d: float) -> float: return minf(d, 700.0) if id.begins_with("v2") else minf(d, 170.0)
func en_lote(id: String) -> bool: return id[0] == "e" # después de los 170 m los edificios enteros se dibujan por montones
