extends SceneTree
# lo apretado para la descarga, ¿es idéntico a lo de la app? compara cada pieza del mapa y cada archivo de datos
func _init() -> void:
	ResourceLoader.add_resource_format_loader(load("res://pieza.gd").new()); var D := OS.get_cmdline_user_args()[0]; var n := 0; var mal := 0; var t := 0; var t1 := 0
	for c in ["ciudad", "campo/z", "malla/c"]:
		for f in DirAccess.get_files_at("res://" + c):
			if f.get_extension() != "zm": continue
			var x := FileAccess.get_file_as_bytes("res://" + c + "/" + f); var y := FileAccess.get_file_as_bytes(D + "/" + c + "/" + f); var u := Time.get_ticks_usec(); var a: Resource = Pieza.abre(x); t += Time.get_ticks_usec() - u; u = Time.get_ticks_usec(); var b: Resource = Pieza.abre(y); t1 += Time.get_ticks_usec() - u; n += 1; var ok := a != null and b != null
			if ok and a is ConcavePolygonShape3D: ok = a.get_faces() == b.get_faces()
			elif ok: ok = a.get("_surfaces") == b.get("_surfaces")
			if not ok: mal += 1; print("DISTINTA ", c, "/", f)
	for f in ["campo/nombres", "campo/aurora", "campo/vivos", "campo/caminos", "campo/matas", "campo/pasto", "campo/sitios", "ciudad/ciudad"]: n += 1; if Pieza.dato("res://%s.dat" % f) != Pieza.dato(D + "/%s.dat" % f): mal += 1; print("DISTINTO ", f)
	for f in ["campo/arboles", "campo/sombras", "campo/alturas5"]: n += 1; if Pieza.bytes("res://%s.dat" % f) != Pieza.bytes(D + "/%s.dat" % f): mal += 1; print("DISTINTO ", f)
	var p := Image.new(); var q := Image.new(); p.load_png_from_buffer(Pieza.bytes("res://campo/alturas.dat")); q.load_png_from_buffer(Pieza.bytes(D + "/campo/alturas.dat")); n += 1; if p.get_data() != q.get_data(): mal += 1; print("DISTINTO alturas")
	print("REVISA ", n, " archivos, distintos ", mal, "; abrir antes ", t / 1000, " ms, ahora ", t1 / 1000, " ms"); quit()
