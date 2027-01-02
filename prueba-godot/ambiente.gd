class_name Ambiente extends Node3D
# Lo que se oye alrededor: pájaros, perros, cuervos, sirenas, gritos y tiros a lo lejos, el viento y la fogata. Mismos tiempos que el juego original.
const N := {"ave": 4, "buho": 2, "perro-lejos": 2, "cuervo-lejos": 2, "sirena": 1, "metal": 2, "alarma": 1, "vidrio-lejos": 1, "rana": 2, "grito-lejos": 2, "lejanos": 3}
const DB := {"ave": -15.0, "buho": -14.0, "perro-lejos": -17.0, "cuervo-lejos": -18.0, "sirena": -21.0, "metal": -21.0, "alarma": -25.0, "vidrio-lejos": -24.0, "rana": -19.0, "grito-lejos": -13.0, "lejanos": -15.0}
var j: Node3D; var S := {}; var ps: Array[AudioStreamPlayer3D] = []; var fuego := AudioStreamPlayer3D.new(); var viento: AudioStreamPlayer
var algo := 6.0; var grito := 30.0; var tiros := 55.0; var f_t := 0.0; var f_v := 0.0; var ult := ""
func _init(juego: Node3D) -> void:
	j = juego; viento = Sonidos.una.viento
	for k: String in N:
		S[k] = []
		for i: int in N[k]: S[k].append(load("res://sonido/%s%d.wav" % [k, i]))
	for i in 3: var p := AudioStreamPlayer3D.new(); p.attenuation_model = AudioStreamPlayer3D.ATTENUATION_DISABLED; p.attenuation_filter_cutoff_hz = 20500; p.panning_strength = .8; add_child(p); ps.append(p) # de lejos solo se nota de qué lado viene
	fuego.stream = load("res://sonido/fuego0.wav"); fuego.unit_size = 3.0; fuego.max_distance = 20.0; fuego.volume_db = -80.0; fuego.attenuation_filter_cutoff_hz = 20500; add_child(fuego)
func lejos(k: String, db := 0.0) -> void:
	for p in ps:
		if p.playing: continue
		ult = k; p.stream = (S[k] as Array).pick_random(); p.volume_db = DB[k] + db + randf_range(-3.0, 2.0); p.pitch_scale = randf_range(.94, 1.06); p.position = j.yo.p + Vector3(sin(randf() * TAU), .15, cos(randf() * TAU)).normalized() * 18.0; p.play(); return
func agua(p: Vector3) -> bool:
	for i in 6: var d := Vector2.from_angle(i * TAU / 6.0) * 14.0; if j.mundo.mojado(Vector3(p.x + d.x, -1.0, p.z + d.y)): return true
	return false
func elige(dia: float, lluvia: float, campo: float, dentro: bool, agua_: bool) -> String: # qué toca oírse
	var k := randf(); var ciudad := 1.0 - campo
	if dia > .5 and lluvia < .5:
		if k < (.35 + .45 * campo) * (.35 if dentro else 1.0): return "ave"
		if k < .82 and ciudad > .3 and randf() < .5: return _ciudad()
	elif dia < .5:
		if campo > .4 and k < .22: return "buho"
		if agua_ and k < .5: return "rana"
	if k < .9: return "perro-lejos" if randf() < .35 + .4 * campo else "sirena" if ciudad > .4 and randf() < .4 else "cuervo-lejos"
	return _ciudad() if ciudad > .3 else ""
func _ciudad() -> String: var k := randf(); return "metal" if k < .45 else "alarma" if k < .75 else "vidrio-lejos"
func paso(dt: float) -> void:
	var T: Tiempo = j.tiempo; var hondo: bool = j.alcan.abajo; var den := T.dentro > .5; var baja := -7.0 if den else 0.0; var campo: float = clampf(j.fuera, 0.0, 1.0)
	if j.peli == null and not hondo:
		algo -= dt; grito -= dt; tiros -= dt
		if algo <= 0.0:
			algo = randf_range(5.0, 11.0); var k := elige(T.dia, T.lluvia, campo, den, T.dia < .5 and agua(j.yo.p)); if k != "": lejos(k, baja - 6.0 * minf(T.lluvia, 1.0))
		if grito <= 0.0: grito = randf_range(25.0, 60.0); lejos("grito-lejos", baja - 5.0 * campo)
		if tiros <= 0.0: tiros = randf_range(40.0, 90.0); lejos("lejanos", baja)
	if viento: viento.volume_db = move_toward(viento.volume_db, -60.0 if hondo else -33.0 if den else -24.0 + 3.0 * campo + 3.5 * minf(T.lluvia, 1.0), 12.0 * dt)
	f_t -= dt
	if f_t <= 0.0: f_t = .4; _busca()
	f_v = move_toward(f_v, 1.0 if fuego.has_meta("cerca") and not hondo else 0.0, dt * 1.6)
	if f_v > .01 and not fuego.playing: fuego.play(randf() * 4.0)
	elif f_v <= .01 and fuego.playing: fuego.stop()
	if fuego.playing: fuego.volume_db = -7.0 + linear_to_db(maxf(f_v, .001))
func _busca() -> void: # la fogata prendida más cercana
	var b := 18.0; var h := Vector3.INF
	for f: Vector4 in j.ciudad.fuegos: var q := Vector3(f.x, f.y, f.z); var d := q.distance_to(j.yo.p); if d < b: b = d; h = q
	if j.colonia.fuego: var o := Vector3(j.colonia.plaza.o.x, j.yo.p.y, j.colonia.plaza.o.y); var d := o.distance_to(j.yo.p); if d < b: b = d; h = o
	if h == Vector3.INF: fuego.remove_meta("cerca")
	else: fuego.set_meta("cerca", true); fuego.position = h + Vector3(0, .5, 0)
func calla(si: bool) -> void: fuego.stream_paused = si; for p in ps: p.stream_paused = si
