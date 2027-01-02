class_name Sonidos extends Node3D
# Los sonidos del juego original. toca() = los tuyos; en() = los que suenan en un lugar
static var una: Sonidos
const N := {"an-bark": 4, "an-growl": 2, "an-bite": 2, "an-moo": 3, "an-caw": 3, "an-cluck": 3, "an-oink": 3, "an-deer": 2, "an-caballo": 2, "an-chivo": 3, "an-gallo": 1, "an-oso": 2, "tiro-pistol": 3, "tiro-rifle": 4, "tiro-shotgun": 3, "tiro-crossbow": 3, "swish": 3, "slash": 3, "cambio": 2, "vacia": 1, "recarga": 2, "paso": 6, "corre": 6, "paso-in": 4, "corre-in": 4, "tiro-otro": 3, "zumba": 3, "z-cabeza": 3, "z-cuerpo": 3, "cae": 2, "dolor": 4, "latido": 1, "toma": 1, "come": 2, "bebe": 1, "venda": 2, "splat": 4, "rebote": 6, "martillo": 3, "arranca": 1, "choque": 3, "atropella": 2, "claxon": 1, "gas": 1, "tronido": 2, "tronido-lejos": 2, "ave": 4, "buho": 2, "escombro": 3, "fogata-prende": 1, "hachazo": 3, "arbol": 2, "radio": 1, "cerca": 3, "puerta": 2, "cerrada": 1, "gota": 4}
const VOZ := {"growl": 5, "snarl": 4, "shriek": 4, "chatter": 2, "rasp": 2}
var S := {}; var mios: Array[AudioStreamPlayer] = []; var suyos: Array[AudioStreamPlayer3D] = []; var viento := AudioStreamPlayer.new(); var ult := {}; var i2 := 0; var i3 := 0
func _init() -> void:
	una = self; if AudioServer.get_bus_effect_count(0) == 0: var li := AudioEffectHardLimiter.new(); li.ceiling_db = -.5; AudioServer.add_bus_effect(0, li) # que varios tiros juntos no truenen
	for k in N: _lee(k, k, "wav", N[k])
	for k in VOZ: _lee(k, "z-" + k, "mp3", VOZ[k])
	for i in 10: var p := AudioStreamPlayer.new(); add_child(p); mios.append(p)
	for i in 10: var p := AudioStreamPlayer3D.new(); p.unit_size = 4.5; p.max_distance = 60; p.attenuation_filter_cutoff_hz = 9000; add_child(p); suyos.append(p)
	var v := viento; var s: AudioStreamOggVorbis = load("res://sonido/viento.ogg"); s.loop = true; v.stream = s; v.volume_db = -22; v.autoplay = true; add_child(v)
func _lee(k: String, f: String, e: String, n: int) -> void:
	var L := []
	for i in n: L.append(load("res://sonido/%s%d.%s" % [f, i, e]))
	S[k] = L
func _una(k: String) -> AudioStream: # nunca dos veces seguidas la misma
	var L: Array = S[k]; var i := randi() % L.size(); if L.size() > 1 and i == ult.get(k, -1): i = (i + 1) % L.size()
	ult[k] = i; return L[i]
func toca(k: String, db := 0.0, a := .96, b := 1.04) -> AudioStreamPlayer:
	var p := mios[i2]
	for i in mios.size(): var q := mios[(i2 + i) % mios.size()]; if not q.playing: p = q; break
	i2 = (mios.find(p) + 1) % mios.size(); p.stream = _una(k); p.volume_db = db; p.pitch_scale = randf_range(a, b); p.play(); return p
func en(k: String, d: Vector3, db := 0.0, a := .92, b := 1.08, lejos := 60.0) -> void:
	var p := suyos[i3]
	for i in suyos.size(): var q := suyos[(i3 + i) % suyos.size()]; if not q.playing: p = q; break
	i3 = (suyos.find(p) + 1) % suyos.size(); p.stream = _una(k); p.volume_db = db; p.pitch_scale = randf_range(a, b); p.position = d; p.max_distance = lejos; p.unit_size = lejos * .075; p.play()
