extends SceneTree
# frases ya armadas, como salen en pantalla: no debe quedar español en la versión en inglés
func _init() -> void:
	Idioma.pon("en"); var mal := RegEx.create_from_string("(?i)[áéíóúñ¿¡]|\\b(de|del|la|las|el|los|que|tu|tus|con|para|se|una?|por|en|al|te|hay|ya|lo|sin|más|aquí|cerca|hasta|y|salud|hambre)\\b"); var malas := 0
	var nom := RegEx.create_from_string("Raúl|Lucía|Tomás|Sofía|Gran Vía|San Isidro|Bahía Serena|Los Álamos|Las Lomas|El Mirador")
	for s: String in FileAccess.get_file_as_string("res://taller/frases.txt").split("\n", false):
		s = s.replace("\\n", "\n"); var y := Idioma.t(s); var q := nom.sub(y, "", true)
		if y == s or mal.search(q): malas += 1; print("MAL  ", s, "  =>  ", y)
	print("FRASES ", malas, " mal"); quit()
