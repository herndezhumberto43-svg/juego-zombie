extends SceneTree
# Pide cada modelo al hilo que lee y, en seguida, también desde el juego: si los dos se esperan, esto se queda detenido para siempre.
# Uso: --script res://taller/choque.gd -- vueltas=3
func _initialize() -> void: corre()
func corre() -> void:
	var v := 2
	for a in OS.get_cmdline_user_args(): if a.begins_with("vueltas="): v = int(a.get_slice("=", 1))
	ResourceLoader.add_resource_format_loader(Pieza.new()); await process_frame
	var L: PackedStringArray = []; for c in ["res://malla/c/", "res://ciudad/", "res://campo/"]: for f in DirAccess.get_files_at(c): if f.ends_with(".zm"): L.append(c + f)
	var n := 0; var nulos := 0; seed(7); print("CHOQUE empieza: ", L.size(), " modelos")
	for k in v:
		for f in L:
			if ResourceLoader.has_cached(f): continue
			ResourceLoader.load_threaded_request(f, "", false); OS.delay_usec(randi() % 4000); var r: Resource = load(f); n += 1; if r == null: nulos += 1; print("   no abrió ", f)
			ResourceLoader.load_threaded_get(f)
			if n % 50 == 0: print("   van ", n, " · %.0f s" % (Time.get_ticks_msec() / 1000.0)); await process_frame
	print("CHOQUE termina: ", n, " modelos, ", nulos, " mal"); quit(1 if nulos else 0)
