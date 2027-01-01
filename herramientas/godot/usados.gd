extends SceneTree
# lista de archivos que el juego ya no usa: parte de lo que nombran los programas y sigue las dependencias de cada recurso
var V := {}
func sigue(f: String) -> void:
	if V.has(f) or not FileAccess.file_exists(f): return
	V[f] = true
	for d in ResourceLoader.get_dependencies(f): sigue(d.get_slice("::", 2) if "::" in d else d)
func todos(c: String, L: PackedStringArray) -> void:
	for f in DirAccess.get_files_at(c): L.append(c.path_join(f))
	for s in DirAccess.get_directories_at(c): if not s in [".godot", "taller"]: todos(c.path_join(s), L)
func _init() -> void:
	ResourceLoader.add_resource_format_loader(Pieza.new()) # los programas del taller arrancan antes de que Godot registre el lector de piezas
	var L := PackedStringArray(); todos("res://", L); var d := Ciudad.lee(); var rx := RegEx.create_from_string("res://[A-Za-z0-9_/.-]+")
	for f in L:
		if f.get_base_dir() == "res://" and f.get_extension() in ["gd", "tscn", "godot", "cfg"] or f.begins_with("res://sombreado/"):
			if not f.get_file() in ["datos.gd"]: V[f] = true
			if f.get_extension() in ["gd", "tscn", "godot", "gdshader", "gdshaderinc"] and f.get_file() != "datos.gd": for m in rx.search_all(FileAccess.get_file_as_string(f)): sigue(m.get_string())
		elif f.begins_with("res://sonido/") or f.begins_with("res://ui/"): V[f] = true
	for k in d.ids: for l in "abct": sigue("res://malla/c/%s%s.res" % [k, l])
	for k in d.zonas: sigue("res://ciudad/%s.zm" % k); sigue("res://ciudad/t%s.zm" % k)
	for w in DirAccess.get_files_at("res://campo"):
		if not w.ends_with(".dat"): V["res://campo/" + w] = true; continue
		sigue("res://campo/" + w); if w != "sitios.dat": continue
		var q: Dictionary = Sitios.lee(); for k in q.ids: for l in "abcdt": sigue("res://malla/c/%s%s.res" % [k, l])
		for k in q.zonas: sigue("res://campo/z/%s.zm" % k); sigue("res://campo/z/t%s.zm" % k)
	for k in d.muestra: if k is String: sigue(k.get_slice("|", 0))
	for f in L: if f.get_file().begins_with("w_") or f.get_file().begins_with("c_") and f.get_base_dir() == "res://malla" or f.get_file().begins_with("p_") and f.get_base_dir() == "res://malla" or f.get_file() == "ciudad.dat": sigue(f)
	for k in Zombies.ID: sigue("res://malla/%s.res" % k)
	var n := 0; var b := 0
	for f in L:
		var g := f.trim_suffix(".import").trim_suffix(".uid"); if V.has(f) or V.has(g): continue
		var t := FileAccess.get_file_as_bytes(f).size(); n += 1; b += t; print("SOBRA ", f, " ", t)
	print("sobran ", n, " archivos, ", b / 1024, " KB de ", L.size()); quit()
