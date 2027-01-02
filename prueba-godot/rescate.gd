class_name Rescate extends Node3D
# El final: con la radio armada contactas a Base Norte. Te citan en la pista del aeropuerto un día a mediodía; llegas, prendes la bengala y aguantas hasta que aterriza el helicóptero.
const DIA := 1440.0; const ESPERA := 97.0; const SE_ACERCA := 50.0 # la música de la horda dura lo mismo que la espera: el helicóptero se oye a la mitad y aterriza con el golpe final
const PISTA := Vector2(530, -720); const POSA := Vector2(538, -714); const VIENE := Vector3(700, 140, -300)
const COSTO := {"cobre": 6, "electro": 4, "bateria": 2, "alambre": 3, "cinta": 2, "herram": 1}
var j: Node3D; var fase := "nada"; var cita := 0.0; var intentos := 0; var falta := 0.0; var heli: Heli = null; var bengala: Node3D = null; var humo: MultiMeshInstance3D; var luz := OmniLight3D.new(); var oleada := 0.0; var ruido := 0.0; var polvo := 0.0; var fuma := 0.0; var bulla := -1; var lejos := false; var caja: Mundo.Caja = null; var mus := AudioStreamPlayer.new(); var motor := AudioStreamPlayer.new(); var pide := {}; var tb: Tween
# fase: nada = sin contacto · cita = ya hay día y hora · aguanta = esperando en la pista · posado = ya aterrizó · listo = te rescataron
func _init(juego: Node3D) -> void: j = juego
func prepara() -> void:
	j.efec._malla(humo_(), 20, "nube", "humo.png", true); humo.visible = false; humo.material_override.render_priority = 1
	luz.light_color = Color(1, .27, .13); luz.omni_range = 15.0; luz.omni_attenuation = 1.4; luz.shadow_enabled = false; motor.stream = load("res://sonido/heli0.wav"); mus.volume_db = -5.0
	for p in [mus, motor]: add_child(p)
func humo_() -> MultiMeshInstance3D: humo = MultiMeshInstance3D.new(); return humo
func muestras() -> Array: var q := PlaneMesh.new(); return [[q, Heli.de_aspas()], [q, Heli.rojo()], [load("res://malla/c/v20_0c.zm"), null]]
# ---------------------------------------------------------------- la radio de onda corta, en la mesa de trabajo
func cuando() -> String: var h := fmod(cita, DIA); return "el día %d %s" % [floori(cita / DIA) + 1, "al mediodía" if h == 720.0 else "a las %d:%02d" % [int(h / 60.0), int(h) % 60]]
func radio() -> Dictionary:
	var L := []; var dice := "La radio prende. Se oye estática."; var r := "Sin contacto"
	if fase == "nada": L.append({"label": "Buscar una frecuencia con alguien", "act": busca})
	elif fase == "listo": dice = "Ya no hay nadie más en la frecuencia. Lo lograste."; r = "En silencio"
	else:
		r = "Base Norte · cita " + cuando(); dice = "Base Norte: \"Seguimos en pie. Pista del aeropuerto, %s. No lleguen tarde.\"" % cuando()
		L.append({"label": "¿Cuántos pueden venir?", "act": func(): return "Base Norte: \"Hay lugar para ti y para quienes vivan en tu refugio. Los recogemos en la plaza después de ti.\""})
		L.append({"label": "¿Qué hay allá?", "act": func(): return "Base Norte: \"Muros, agua y gente. No es mucho, pero aquí no entran. Cambio.\""})
	return {"n": "Radio de onda corta", "r": r, "dice": dice, "opts": L, "adios": "Apagar"}
func busca() -> String:
	intentos += 1; Sonidos.una.toca("radio", 2.0); var h: float = j.tiempo.hora()
	if h >= 6.0 and h < 19.0: return "Solo estática… y una voz que se corta. De día la señal casi no llega." if intentos < 2 else "Estática. De noche la señal viaja más lejos: inténtalo cuando oscurezca."
	if intentos < 2: return "Entre la estática, alguien dice algo de \"…norte… helicóptero…\". Se pierde. Vuelve a intentar."
	cita = (floorf(j.tiempo.min_ / DIA) + 2.0) * DIA + 720.0; fase = "cita"; j.guardado.guarda()
	return "\"Aquí Base Norte. Te escuchamos. Tenemos un helicóptero con combustible para un viaje. Te recogemos en la pista del aeropuerto %s. Prende una bengala y aguanta: el ruido los va a atraer. Cambio.\"" % cuando()
func va(c: String) -> bool: # para las misiones
	match c:
		"cita": return fase != "nada"
		"bengala": return fase in ["aguanta", "posado", "listo"]
	return fase == "listo"
# ---------------------------------------------------------------- cada cuadro
func paso(dt: float) -> void:
	if fase == "nada" or fase == "listo": return
	var m: float = j.tiempo.min_; var P := Vector2(j.yo.p.x, j.yo.p.z); var d := P.distance_to(PISTA)
	if fase == "cita":
		if m > cita + 360.0: fase = "nada"; intentos = 1; j.aviso("El helicóptero llegó a la pista y no te encontró. Se fue. Vuelve a llamar por radio de noche.", 6.0); return
		if m >= cita - 180.0 and d < 600.0: lee("horda"); lee("final")
		if m >= cita - 40.0 and d < 70.0 and j.yo.vivo and not j.tiempo.hondo(): prende()
		return
	if j.yo.vivo and d > 320.0: se_va(); return # te fuiste, o caíste y despertaste en el refugio; si te levantas ahí mismo, el helicóptero sigue en camino
	_humea(dt); luz.light_energy = 2.6 + .5 * sin(fuma * 31.0) + .3 * sin(fuma * 17.3)
	if fase == "aguanta": _aguanta(dt, P, d)
	if heli:
		heli.paso(dt, j.cam.global_position); var q := heli.position; var k := clampf(1.0 - q.distance_to(j.yo.p) / 700.0, 0.0, 1.0); motor.volume_db = lerpf(-34.0, -2.0, pow(k, .6)) + (0.0 if fase == "aguanta" else -4.0); motor.pitch_scale = lerpf(.94, 1.02, k)
		if not motor.playing: motor.play()
		polvo -= dt; var al: float = q.y - j.mundo.base(POSA); if al < 16.0 and polvo <= 0.0: polvo = .09 if fase == "aguanta" else .28; var v := Vector2.from_angle(randf() * TAU); var c := POSA + v * randf_range(3.0, 7.5); j.efec.nube(Vector3(c.x, j.mundo.base(c) + .3, c.y), Color(.62, .57, .47, .30), 2, 1.9, 5.5 * (1.0 - al / 20.0), -.4)
func lee(k: String) -> AudioStream: # la música se lee antes, de fondo
	var f := "res://sonido/musica-%s.mp3" % k
	if pide.get(k) is AudioStream: return pide[k]
	if not pide.has(k): pide[k] = true; ResourceLoader.load_threaded_request(f); return null
	if ResourceLoader.load_threaded_get_status(f) == ResourceLoader.THREAD_LOAD_LOADED: pide[k] = ResourceLoader.load_threaded_get(f); return pide[k]
	return null
func suena(k: String, de := 0.0) -> void:
	if tb: tb.kill()
	lee(k); var f := "res://sonido/musica-%s.mp3" % k; if not pide.get(k) is AudioStream: pide[k] = ResourceLoader.load_threaded_get(f)
	mus.stream = pide[k]; mus.volume_db = -5.0; mus.play(de)
func calla(s := 1.0) -> void:
	if tb: tb.kill()
	if mus.playing: tb = create_tween(); tb.tween_property(mus, "volume_db", -50.0, s); tb.tween_callback(mus.stop)
func prende() -> void:
	if bengala: return
	fase = "aguanta"; falta = ESPERA; oleada = 3.0; ruido = 0.0; lejos = false; suena("horda"); var y: float = j.mundo.base(PISTA); bengala = Node3D.new(); add_child(bengala); bengala.position = Vector3(PISTA.x, y, PISTA.y)
	var p := MeshInstance3D.new(); var c := CylinderMesh.new(); c.top_radius = .022; c.bottom_radius = .022; c.height = .30; c.radial_segments = 8; c.rings = 1; p.mesh = c; p.material_override = Heli.rojo(); p.position.y = .03; p.rotation = Vector3(0, .7, PI * .5); p.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; bengala.add_child(p)
	luz.position = Vector3(0, .55, 0); bengala.add_child(luz); humo.visible = true; Sonidos.una.toca("fogata-prende", 3.0); j.aviso("¡Se oye un helicóptero a lo lejos! Prendiste la bengala. Aguanta: los infectados vienen hacia la luz y el ruido.", 6.0)
func _humea(dt: float) -> void: # sube en columna y se abre; el aire la va ladeando
	fuma += dt; var n := humo.multimesh.instance_count; var o := Vector3(PISTA.x, bengala.position.y, PISTA.y)
	for i in n:
		var t := fposmod(fuma + i * 7.0 / n, 7.0); var v := int((fuma + i * 7.0 / n) / 7.0) * 5 + i; var k := t / 7.0
		humo.multimesh.set_instance_transform(i, Transform3D(Basis(), o + Vector3(sin(v * 2.4) * .2 * t + .34 * t * k * 2.0, .25 + 1.75 * t - .05 * t * t, cos(v * 1.7) * .2 * t))); humo.multimesh.set_instance_custom_data(i, Color(i % 2, v * 1.3 + t * .25, .35 + 1.0 * t * (1.0 - .35 * k), 0)); humo.multimesh.set_instance_color(i, Color(.95, .42, .34, .55 * minf(1.0, t * 3.0) * pow(1.0 - k, 1.3)))
func _aguanta(dt: float, _P: Vector2, d: float) -> void:
	if d > 130.0 and j.yo.vivo: # si te vas muy lejos, el piloto no baja
		if not lejos: lejos = true; j.aviso("Base Norte: \"No te vemos en la pista. ¡Regresa a la bengala!\"", 5.0)
	elif d < 90.0: lejos = false
	falta -= dt; oleada -= dt; ruido -= dt
	if oleada <= 0.0 and falta > 12.0 and j.yo.vivo: # llegan corriendo desde lejos, por donde no los ves salir si se puede
		oleada = 5.5; var tope: int = mini(26, 14 + 4 * j.cal.nivel); var hay: int = j.zombies.zs.filter(func(z): return z.sigue).size()
		for i in mini(2 + int(falta < 60.0), tope - hay): _llega()
	if ruido <= 0.0: ruido = 2.0; j.zombies.ruido(Vector3(PISTA.x, j.mundo.base(PISTA), PISTA.y), 140.0)
	if falta < SE_ACERCA:
		if heli == null: heli = Heli.new(); add_child(heli)
		_vuela(clampf(1.0 - falta / SE_ACERCA, 0.0, 1.0))
	if falta <= 0.0: posa(); j.aviso("¡Aterrizó! Corre al helicóptero y súbete.", 6.0)
func _llega() -> void:
	var p := Vector2.ZERO
	for i in 12: p = PISTA + Vector2.from_angle(randf() * TAU) * randf_range(45.0, 65.0); if j.mundo.empuja(p, .5, j.mundo.base(p)).distance_to(p) < .01 and (i > 7 or not j.a_la_vista(p)): break
	var z: Zombies.Zombi = j.zombies.crea(j.mundo.empuja(p, .5, j.mundo.base(p))); z.corre = true; z.sigue = true; z.horda = true; z.ve = 90.0
func _vuela(k: float) -> void: # se acerca desde el mar, frena y baja en la pista
	var e := 1.0 - pow(1.0 - k, 3.0); var y: float = j.mundo.base(POSA); var a := Vector3(PISTA.x + VIENE.x, y + VIENE.y, PISTA.y + VIENE.z); var b := Vector3(POSA.x, y, POSA.y); var p := a.lerp(b, e); p.y = lerpf(a.y, b.y, minf(1.0, e * e * 1.1)); if k >= 1.0: p = b
	heli.position = p; var fr := clampf(3.0 * (1.0 - k) * (1.0 - k), 0.0, 1.0); heli.rotation = Vector3(0, atan2(-(b.z - a.z), b.x - a.x) * (1.0 - k * .3), 0); heli.rotate_object_local(Vector3.BACK, .14 * smoothstep(.35, .8, k) * smoothstep(1.0, .9, k) - .10 * fr)
func posa() -> void: # ya en el suelo: también estorba el paso
	fase = "posado"; falta = 0.0; if heli == null: heli = Heli.new(); add_child(heli)
	_vuela(1.0); heli.rotation = Vector3(0, heli.rotation.y, 0); if caja == null: caja = j.mundo.agrega(POSA.x, POSA.y, 2.7, 1.25, heli.rotation.y, heli.position.y - .2, heli.position.y + 2.6)
func se_va() -> void: # caíste o te fuiste: el piloto no puede esperar
	limpia(); calla(2.0); fase = "nada"; intentos = 1; for z: Zombies.Zombi in j.zombies.zs: z.horda = false
	j.colonia.luego(7.0, func(): j.aviso("El helicóptero no pudo recogerte y se fue. Vuelve a llamar por radio de noche.", 6.0))
func limpia() -> void:
	if heli: heli.queue_free(); heli = null
	if bengala: bengala.remove_child(luz); bengala.queue_free(); bengala = null
	if caja: j.mundo.quita(caja); caja = null
	humo.visible = false; motor.stop()
func pausa(si: bool) -> void: for p in [mus, motor]: p.stream_paused = si
# ---------------------------------------------------------------- subir
func junto(y: Jugador) -> bool: return fase == "posado" and y.vivo and y.auto == null and heli != null and Vector2(y.p.x, y.p.z).distance_to(POSA) < 6.5
func letrero(y: Jugador) -> String: return "Subir al helicóptero" if junto(y) and not j.peli else ""
func usa(_y: Jugador) -> void:
	fase = "listo"; calla(.3); j.misiones.paso(0.0); j.guardado.cuando = 0; j.guardado.guarda(); j.peli = Pelicula.new(j, self); j.add_child(j.peli); j.peli.empieza()
# ---------------------------------------------------------------- lo que se ve: el recuadro y los mapas
func objetivo() -> Dictionary:
	match fase:
		"cita": var f: float = cita - j.tiempo.min_; var h := floori(f / 60.0); var mm := maxi(0, int(fposmod(f, 60.0))); var d := Vector2(j.yo.p.x, j.yo.p.z).distance_to(PISTA); return {"t": "EL RESCATE", "c": Interfaz.ROJO if f < 180.0 else Interfaz.HUESO, "L": [["Ve a la pista del aeropuerto" + (" · " + Misiones.lejos(d) if d > 40.0 else ""), false], ["Llegan en %s%d min (%s)" % ["%d h " % h if h > 0 else "", mm, cuando()] if f > 0.0 else "¡Ya están llegando! Corre a la pista", null]]}
		"aguanta": return {"t": "AGUANTA", "c": Interfaz.ROJO, "L": [["El helicóptero llega en %d s" % maxi(0, ceili(falta)), false], ["Quédate cerca de la bengala", null]]}
		"posado": return {"t": "¡SÚBETE!", "c": Interfaz.ROJO, "L": [["Corre al helicóptero y toca Usar", false]]}
	return {}
func marcas() -> Array: return [{"n": "El rescate", "c": Interfaz.ROJO, "p": PISTA if fase != "posado" else POSA}] if fase in ["cita", "aguanta", "posado"] else []
# ---------------------------------------------------------------- guardar: si cierras a media espera, vuelve a empezar al llegar
func guarda() -> Dictionary: return {"f": "cita" if fase in ["aguanta", "posado"] else fase, "a": cita, "i": intentos}
func carga(d: Dictionary) -> void: limpia(); mus.stop(); fase = str(d.get("f", "nada")); cita = float(d.get("a", 0.0)); intentos = int(d.get("i", 0)); falta = 0.0
