class_name Habil extends RefCounted
# Habilidades del personaje: suben poco a poco con lo que haces, de nivel 0 a 10. Mismos números que el juego original.
const MAX := 10
const SK := {
	"res": {"n": "Resistencia", "como": "Corre y camina", "da": "Te cansas menos al correr"},
	"fue": {"n": "Fuerza", "como": "Tala árboles y pelea cuerpo a cuerpo", "da": "Golpeas más fuerte y talas más rápido"},
	"pun": {"n": "Puntería", "como": "Acierta tus disparos", "da": "Tu mira tiembla menos"},
	"sig": {"n": "Sigilo", "como": "Muévete agachado cerca de infectados sin que te vean", "da": "Los infectados tardan más en notarte"}}
var j: Node3D; var x := {"res": 0.0, "fue": 0.0, "pun": 0.0, "sig": 0.0}; var nv := {"res": 0, "fue": 0, "pun": 0, "sig": 0}
func _init(juego: Node3D) -> void: j = juego
static func pide(l: int) -> float: return 30.0 * l * (l + 1) # experiencia total para llegar a cada nivel: 60, 180, 360… 3300
static func nivel(v: float) -> int:
	var l := 0
	while l < MAX and v >= pide(l + 1): l += 1
	return l
func avance(k: String) -> float: var l: int = nv[k]; return 1.0 if l >= MAX else (x[k] - pide(l)) / (pide(l + 1) - pide(l))
func suma(k: String, n: float) -> void:
	if j.tienda and j.tiempo.min_ < j.tienda.xp2: n *= 2.0
	x[k] = minf(pide(MAX), x[k] + n); var l := nivel(x[k])
	if l > nv[k]: nv[k] = l; Sonidos.una.toca("toma", 5.0); j.aviso("%s subió a nivel %d. %s." % [SK[k].n, l, SK[k].da], 4.0)
# lo que cambia con el nivel
func cansa() -> float: return 1.0 - .035 * nv.res # energía que gastas al correr
func repone() -> float: return 1.0 + .05 * nv.res
func golpe() -> float: return 1.0 + .05 * nv.fue
func trabajo() -> float: return 1.0 - .035 * nv.fue # cuánto tardas en talar y construir
func abre() -> float: return 1.0 - .045 * nv.pun # qué tanto se abren los tiros
func patada() -> float: return 1.0 - .03 * nv.pun
func visto(agachado: bool) -> float: return 1.0 - (.04 if agachado else .015) * nv.sig # de qué tan lejos te ven
func guarda() -> Dictionary:
	var d := {}
	for k: String in x: d[k] = snappedf(x[k], .1)
	return d
func carga(d: Dictionary) -> void:
	for k: String in x: var v = d.get(k, 0.0); x[k] = clampf(float(v), 0.0, pide(MAX)) if v is float or v is int else 0.0; nv[k] = nivel(x[k])
