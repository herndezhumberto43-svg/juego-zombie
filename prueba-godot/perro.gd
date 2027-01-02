class_name Perro extends Node3D
# El perro compañero: te sigue un poco atrás, se sienta si te detienes, avisa cuando hay infectados y muerde a los que se acercan.
# No se le puede disparar y no muere: si lo avientan, se aparta un momento. Mismos números que el juego original.
const RAZA := {
	"criollo": {"n": "callejero", "malla": "dog", "tinte": [1, 1, 1], "tam": 1.0},
	"pastor": {"n": "pastor alemán", "malla": "dog", "tinte": [.66, .5, .38], "tam": 1.08},
	"husky": {"n": "husky", "malla": "wolf", "tinte": [1.24, 1.02, .9], "tam": .78},
	"xolo": {"n": "xoloitzcuintle", "malla": "dog", "tinte": [.3, .28, .28], "tam": .94}}
var j: Node3D; var F: Fauna; var a: Fauna.Animal = null; var raza := ""; var ladra := 0.0; var muerde := 0.0; var aparte := 0.0; var enemigo: Zombies.Zombi = null; var quieto_t := 0.0; var chaleco := false; var bajas := 0
func _init(juego: Node3D) -> void: j = juego
func hay() -> bool: return a != null
func pon(r: String) -> void: # aparece a tu lado, o cambia de raza donde está
	if a and r == raza: return
	F = j.fauna; var d: Dictionary = RAZA[r]; var antes := a; raza = r
	a = Fauna.Animal.new(); a.id = "dog"; a.e = Fauna.E.dog; a.esc = d.tam; a.c = Cuerpo.new(); a.c.viste(F.mallas[d.malla]); a.c.set_instance_shader_parameter("tinte", Vector3(d.tinte[0], d.tinte[1], d.tinte[2])); add_child(a.c)
	if antes: a.p = antes.p; a.y = antes.y; a.yaw = antes.yaw; antes.c.queue_free()
	else: junto()
	F.coloca(a); a.c.escribe()
func quita() -> void:
	if a: a.c.queue_free(); a = null; raza = ""
func junto() -> void: # a tu lado: al subir una escalera, al bajar de un carro o si se quedó muy lejos
	var yo: Jugador = j.yo; var P := Vector2(yo.p.x, yo.p.z); var mejor := P
	for g: float in [.6, -.6, 1.4, -1.4, 0.0]:
		var q := P + Vector2(sin(yo.rumbo + PI + g), cos(yo.rumbo + PI + g)) * 1.7
		if j.mundo.empuja(q, .32, yo.p.y, .5).distance_to(q) < .01 and j.mundo.libre(Vector3(P.x, yo.p.y + .6, P.y), Vector3(q.x, yo.p.y + .6, q.y)): mejor = q; break
	a.p = mejor; a.y = j.mundo.piso(mejor, yo.p.y + .5); a.vel = 0.0; a.yaw = yo.rumbo
func paso(dt: float) -> void:
	if a == null: return
	var yo: Jugador = j.yo; var P := Vector2(yo.p.x, yo.p.z); a.c.visible = yo.auto == null
	if yo.auto: a.vel = -1.0; return
	if a.vel < 0.0: junto()
	ladra -= dt; muerde -= dt; aparte -= dt; a.d = a.p.distance_to(P)
	if a.d > 45.0 or (absf(yo.p.y - a.y) > 2.2 and a.d < 16.0 and yo.p.y <= yo.suelo + .05) or (absf(yo.p.y - a.y) > 6.0): junto(); a.d = a.p.distance_to(P)
	# el infectado más cercano a ti o a él
	if yo.vivo and (enemigo == null or not enemigo.vivo or enemigo.p.distance_to(a.p) > 22.0):
		enemigo = null; var bd := 16.0; var oye := false
		for z: Zombies.Zombi in j.zombies.zs:
			var d := z.p.distance_to(a.p); if d > 28.0: continue
			oye = true
			if d < bd and z.p.distance_to(P) < 20.0 and absf(z.y - a.y) < 2.5 and j.mundo.libre(Vector3(a.p.x, a.y + .7, a.p.y), Vector3(z.p.x, z.y + .7, z.p.y)): bd = d; enemigo = z
		if enemigo == null and oye and ladra <= 0.0: F.voz(a, "bark"); ladra = randf_range(5, 9) # aviso: hay infectados cerca
	var meta := a.yaw; var quiere := 0.0; a.est = "quieto"
	if not yo.vivo: enemigo = null
	elif enemigo and aparte <= 0.0:
		var v := enemigo.p - a.p; var d := v.length(); meta = atan2(v.x, v.y); quiere = 8.0 if d > 1.3 else 0.0; a.est = "ataca"
		if ladra <= 0.0: F.voz(a, "bark"); ladra = randf_range(1.5, 3)
		if d < 1.5 and muerde <= 0.0:
			muerde = randf_range(.9, 1.3); F.de_una(a, "muerde"); F.voz(a, "bite"); var D := Vector3(v.x, 0, v.y).normalized(); var q := Vector3(enemigo.p.x, enemigo.y + .8, enemigo.p.y); Efectos.una.sangra(q, D, false)
			if j.zombies.dana(enemigo, randf_range(40, 50) * (1.4 if chaleco else 1.0), randf() < .15, D): j.misiones.baja(enemigo); bajas += 1; enemigo = null
			elif not chaleco and randf() < .12: aparte = 2.5 # a veces lo avientan: se aparta un momento
	else: # te sigue un poco atrás y a un lado; si te quedas quieto, se sienta
		var g := yo.rumbo + PI + .7; var q := P + Vector2(sin(g), cos(g)) * 2.2; var v := q - a.p; var d := v.length(); var hs: float = yo.vel.length()
		if (d > (1.2 if hs > .4 or quieto_t < .1 else 2.6)) or aparte > 0.0: meta = atan2(v.x, v.y); quiere = 8.0 if d > 9.0 else 4.5 if d > 4.0 else clampf(hs, 1.2, 2.6); quieto_t = 0.0
		else: quieto_t += dt; meta = atan2(P.x - a.p.x, P.y - a.p.y); a.est = "sienta" if quieto_t > 2.5 else "quieto"
		if yo.corriendo and d > 2.0: quiere = maxf(quiere, minf(8.0, hs * 1.15))
	var M: Mundo = j.mundo; if a.lado != 0.0: meta += a.lado; a.lado = move_toward(a.lado, 0.0, dt * 1.4)
	a.yaw += angle_difference(a.yaw, meta) * minf(1.0, dt * (6.0 if quiere > 0.0 or a.est != "sienta" else 1.5)); a.vel += (quiere - a.vel) * minf(1.0, dt * (5.0 if quiere < a.vel else 3.0))
	if quiere == 0.0 and a.vel < .2: a.vel = 0.0
	if a.vel > 0.0:
		var antes := a.p; a.p = M.empuja(a.p + Vector2(sin(a.yaw), cos(a.yaw)) * a.vel * dt, .3, a.y, .5)
		var s := a.p - P; var l := s.length(); if l < .6 and absf(a.y - yo.p.y) < 1.0: a.p = P + (s / l if l > .01 else Vector2.RIGHT) * .6
		if quiere > 1.0 and a.p.distance_to(antes) < a.vel * dt * .3: # atorado: rodea; si no puede y estás cerca, lo alcanzas con un brinco
			a.cd += dt; a.lado = (1.0 if randf() < .5 else -1.0) * 1.7
			if a.cd > 4.0 and not j.a_la_vista(a.p): a.cd = 0.0; junto()
		else: a.cd = maxf(0.0, a.cd - dt)
	a.y = lerpf(a.y, M.piso(a.p, a.y + .5), 1.0 - exp(-14.0 * dt)); F.anima(a, dt)
