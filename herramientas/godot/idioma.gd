extends SceneTree
# revisa qué textos del juego quedan sin inglés: lee una lista sacada del código y escribe los que faltan
func _init() -> void:
	var a := OS.get_cmdline_user_args(); var L: Array = JSON.parse_string(FileAccess.get_file_as_string(a[0])); Idioma.pon("en"); var r := RegEx.create_from_string("%\\+?[-0-9.]*([sdf])"); var mal := RegEx.create_from_string("(?i)[áéíóúñ¿¡]|\\b(de|del|la|las|el|los|que|tu|tus|con|para|se|una?|por|en|al|te|hay|ya|lo|sin|más|aquí|cerca|hasta)\\b"); var F := []; var bien := 0
	for q: Array in L:
		var s: String = q[0]; var k := r.sub(s, "{}", true).replace("%%", "%"); var x := s
		while true:
			var m := r.search(x); if m == null: break
			x = x.substr(0, m.get_start()) + ("7" if m.get_string(1) != "s" else "Xyz") + x.substr(m.get_end())
		x = x.replace("%%", "%"); var y := Idioma.t(x)
		if Idioma.E.has(k) or (y != x and mal.search(y) == null): bien += 1
		else: F.append([k, y if y != x else "", q[1], q[2]])
	var f := FileAccess.open(a[1], FileAccess.WRITE); f.store_string(JSON.stringify(F, "", false)); f.close(); print("IDIOMA bien ", bien, " faltan ", F.size()); quit()
