class_name Fauna extends Node3D
# Animales: viven donde los puso el juego original (venados y conejos en el monte, ganado en ranchos y granjas, jaurías, cuervos, osos…).
# Pastan, huyen de ti y de los tiros; lobos, perros con hambre y osos atacan. Se cazan, se destazan y la carne se asa en una fogata.
const KIND := ["dog", "deer", "cow", "pig", "horse", "goat", "chicken", "rabbit", "crow", "bear", "fox"]
# n nombre; hp; c carne; p piel; r ancho; ve a cuántos metros te nota; v andando y corriendo; lejos hasta dónde se dibuja; db voz
const E := {
	"dog": {"n": "perro", "hp": 40, "c": 2, "p": 1, "r": .45, "ve": 26.0, "v": [1.3, 8.5], "lejos": 110.0, "tam": [.86, 1.06], "fiera": true, "voz": ["bark", .012]},
	"wolf": {"n": "lobo", "base": "perro", "hp": 40, "c": 2, "p": 1, "r": .45, "ve": 26.0, "v": [1.3, 8.5], "lejos": 120.0, "tam": [.94, 1.06], "fiera": true, "voz": ["bark", .008]},
	"bear": {"n": "oso", "hp": 260, "c": 9, "p": 3, "r": 1.0, "ve": 9.0, "v": [1.0, 7.0], "lejos": 150.0, "tam": [.95, 1.08], "fiera": true, "voz": ["oso", .02]},
	"deer": {"n": "venado", "hp": 45, "c": 4, "p": 1, "r": .6, "ve": 38.0, "v": [1.1, 9.5], "lejos": 150.0, "tam": [.9, 1.06], "voz": ["deer", .006]},
	"cow": {"n": "vaca", "la": true, "hp": 120, "c": 7, "p": 2, "r": 1.0, "ve": 5.0, "v": [.8, 4.0], "lejos": 160.0, "tam": [.92, 1.05], "voz": ["moo", .025]},
	"bull": {"n": "toro", "base": "vaca", "hp": 120, "c": 7, "p": 2, "r": 1.0, "ve": 5.0, "v": [.8, 4.0], "lejos": 160.0, "tam": [1.0, 1.0], "voz": ["moo", .025]},
	"pig": {"n": "cerdo", "hp": 60, "c": 4, "p": 1, "r": .55, "ve": 6.0, "v": [.7, 4.5], "lejos": 110.0, "tam": [.88, 1.08], "voz": ["oink", .05]},
	"horse": {"n": "caballo", "hp": 90, "c": 6, "p": 1, "r": .9, "ve": 14.0, "v": [1.3, 9.0], "lejos": 170.0, "tam": [.95, 1.05], "voz": ["caballo", .012]},
	"goat": {"n": "chivo", "hp": 45, "c": 3, "p": 1, "r": .5, "ve": 6.0, "v": [.8, 5.0], "lejos": 110.0, "tam": [.88, 1.08], "voz": ["chivo", .03]},
	"chicken": {"n": "gallina", "la": true, "hp": 8, "c": 1, "p": 0, "r": .25, "ve": 5.0, "v": [.5, 3.5], "lejos": 60.0, "tam": [.9, 1.08], "voz": ["cluck", .12]},
	"rooster": {"n": "gallo", "base": "gallina", "hp": 8, "c": 1, "p": 0, "r": .25, "ve": 5.0, "v": [.5, 3.5], "lejos": 65.0, "tam": [1.05, 1.05], "voz": ["gallo", .03]},
	"rabbit": {"n": "conejo", "hp": 12, "c": 1, "p": 1, "r": .25, "ve": 14.0, "v": [.6, 7.0], "lejos": 60.0, "tam": [.9, 1.1]},
	"rat": {"n": "rata", "la": true, "hp": 4, "c": 0, "p": 0, "r": .2, "ve": 6.0, "v": [.9, 4.5], "lejos": 32.0, "tam": [.9, 1.15]},
	"crow": {"n": "cuervo", "hp": 5, "c": 0, "p": 0, "r": .25, "ve": 12.0, "v": [.4, 2.0], "lejos": 110.0, "tam": [.92, 1.08], "vuela": true, "voz": ["caw", .04]},
	"fox": {"n": "zorro", "hp": 35, "c": 1, "p": 1, "r": .4, "ve": 18.0, "v": [1.1, 6.5], "lejos": 90.0, "tam": [.92, 1.06]},
}
const TONO := {"dog": [[1, 1, 1], [.55, .5, .47], [1.12, 1, .85], [.78, .66, .55]], "wolf": [[1, 1, 1], [.75, .74, .74]], "cow": [[1, 1, 1], [.82, .68, .56], [1.05, 1.02, .96]], "pig": [[1, 1, 1], [.92, .84, .82]], "deer": [[1, 1, 1], [.9, .84, .76]], "horse": [[1, 1, 1], [.62, .56, .52], [1.15, 1.05, .92]], "rabbit": [[1, 1, 1], [.8, .74, .66], [1.15, 1.1, 1]], "chicken": [[1, 1, 1], [.72, .55, .42], [.5, .47, .46]], "goat": [[1, 1, 1], [.75, .66, .58]]}
const C := 160.0; const MAXIMO := 46 # lado de cada cuadro del mapa y cuántos puede haber a la vez
class Manada:
	var hambre := false
class Animal:
	var id := ""; var e: Dictionary; var c: Cuerpo; var p := Vector2.ZERO; var y := 0.0; var yaw := 0.0; var vel := 0.0; var hp := 1.0; var vivo := true; var est := "quieto"; var t := 0.0; var rumbo := 0.0; var casa := Vector2.ZERO; var radio := 40.0; var corral := false; var ciudad := false; var m: Manada = null
	var aire := 0.0; var gira := 0.0; var cd := 0.0; var una_vez := ""; var muerto := 0.0; var listo := false; var ce := 0; var n := 0; var acum := 0.0; var i := 0; var lado := 0.0; var emp := Vector2.ZERO; var esc := 1.0; var d := 0.0; var visto := false; var inv: Basis
var j: Node3D; var L: Array[Animal] = []; var mallas := {}; var quietos := false; var lista := PackedFloat32Array(); var celdas := {}; var puestas := {}; var cazados := {}; var aqui := Vector2i(1 << 20, 0); var cola: Array[Vector2i] = []; var cuenta := 0; var ladra := 0.0
func _init(juego: Node3D) -> void: j = juego
func prepara() -> void:
	for k: String in E: mallas[k] = load("res://malla/d_%s.res" % k)
	lista = Pieza.bytes("res://bichos.dat").to_float32_array()
	for i in lista.size() / 7:
		var q := Vector2i(floori(lista[i * 7 + 3] / C), floori(lista[i * 7 + 4] / C)) # por dónde vive su manada, para que aparezcan juntos
		if not celdas.has(q): celdas[q] = PackedInt32Array()
		celdas[q].append(i)
static func az(a: int, b: int) -> float: return float(hash(Vector2i(a, b)) % 9973) / 9973.0
# ---------------------------------------------------------------- aparecer y quitar
func crea(id: String, p: Vector2, casa: Vector2, radio: float, op := {}) -> Animal:
	var a := Animal.new(); cuenta += 1; a.i = cuenta; a.id = id; a.e = E[id]; a.hp = a.e.hp; a.casa = casa; a.radio = radio; a.corral = op.get("corral", false); a.ciudad = en_calle(p); a.m = op.get("m"); a.p = p; a.y = suelo(p); a.yaw = randf() * TAU; a.rumbo = a.yaw; a.t = randf_range(1, 5); a.esc = randf_range(a.e.tam[0], a.e.tam[1])
	a.c = Cuerpo.new(); a.c.viste(mallas[id]); var g: Array = TONO[id].pick_random() if TONO.has(id) else [1, 1, 1]; a.c.set_instance_shader_parameter("tinte", Vector3(g[0], g[1], g[2])); a.c.visibility_range_end = a.e.lejos; a.c.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON if a.e.r > .3 else GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; add_child(a.c); coloca(a); a.c.escribe(); L.append(a); return a
func quita(a: Animal) -> void: L.erase(a); a.c.queue_free()
func suelo(p: Vector2) -> float: return j.mundo.piso(p, j.mundo.base(p) + .3)
func _celda(q: Vector2i) -> void: # los que viven en este cuadro
	if puestas.has(q): return
	puestas[q] = true; var M := {}
	for i: int in celdas.get(q, PackedInt32Array()):
		if cazados.has(i) or L.size() >= MAXIMO or Paleta.una.libres.size() < 40: continue
		var o := i * 7; var id: String = KIND[int(lista[o])]; var f := int(lista[o + 6]); var casa := Vector2(lista[o + 3], lista[o + 4]); var m: Manada = null
		if f & 2: m = M.get(casa); if m == null: m = Manada.new(); m.hambre = f & 4 != 0; M[casa] = m
		if id == "cow" and az(i, 3) < .16: id = "bull"
		elif id == "chicken" and az(i, 4) < .2: id = "rooster"
		elif id == "dog" and f & 4 and not (f & 8): id = "wolf"
		var p := Vector2(lista[o + 1], lista[o + 2])
		if j.mundo.dentro(Vector3(p.x, j.mundo.base(p) + .5, p.y), .1): # ahí quedó un árbol o un edificio: a un lado
			for k in 14:
				var w := p + Vector2.from_angle(k * 2.4) * (1.0 + k * .5)
				if libre(w, .4): p = w; break
		var a := crea(id, p, casa, lista[o + 5], {"corral": f & 1 != 0, "m": m}); a.n = i; a.ce = 1
	var ce := (Vector2(q) + Vector2(.5, .5)) * C
	if en_calle(ce) and az(q.x + 77, q.y) < .55 and L.size() < MAXIMO: # ratas en las calles
		for k in 20:
			var p := ce + Vector2(az(q.x + k, q.y) - .5, az(q.x, q.y + k) - .5) * C; if not en_calle(p) or not libre(p, .4): continue
			for i in 3: var a := crea("rat", p + Vector2(i * .5, (i % 2) * .4), p, 14.0); a.ce = 1
			break
func en_calle(p: Vector2) -> bool: return Mundo.es_ciudad(p) or (p.x < -1420.0 and p.y > 620.0 and j.afuera.losa(p) > 0.0) # la ciudad del centro o Nueva Aurora
func libre(p: Vector2, r: float) -> bool: var y: float = j.mundo.base(p); return j.mundo.cuarto(p, y + .1) == null and j.mundo.empuja(p, r, y).distance_to(p) < .01 and not j.mundo.dentro(Vector3(p.x, y + .5, p.y), .1)
func reparte(P: Vector2) -> void:
	var q := Vector2i(floori(P.x / C), floori(P.y / C))
	if q != aqui:
		aqui = q; cola.clear()
		for x in range(-1, 2): for z in range(-1, 2): cola.append(q + Vector2i(x, z))
		cola.sort_custom(func(u, v): return (Vector2(u) + Vector2(.5, .5)).distance_squared_to(P / C) < (Vector2(v) + Vector2(.5, .5)).distance_squared_to(P / C))
		for k: Vector2i in puestas.keys(): if maxi(absi(k.x - q.x), absi(k.y - q.y)) > 2: puestas.erase(k)
		for a: Animal in L.duplicate(): if a.ce and a.p.distance_to(P) > 2.3 * C: quita(a)
	if cola.size() and j.cuadro % 4 == 0: _celda(cola.pop_front())
# ---------------------------------------------------------------- cada cuadro
func paso(dt: float) -> void:
	var yo: Jugador = j.yo; var P := Vector2(yo.p.x, yo.p.z); var cam: Camera3D = j.cam; var O := Vector2(cam.position.x, cam.position.z); var mira := -cam.global_basis.z; var D := Vector2(mira.x, mira.z).normalized(); var cu: int = j.cuadro; ladra -= dt; reparte(P)
	for i in range(L.size() - 1, -1, -1):
		var a := L[i]; var q := a.p - O; a.d = a.p.distance_to(P); a.visto = a.d < a.e.lejos + 8.0 and (q.dot(D) > -3.0 or a.d < 12.0); a.acum += dt
		var cada := 1 if a.d < 30.0 and a.visto else 2 if a.d < 70.0 and a.visto else 4 if a.d < 110.0 else 9
		if a.d > 230.0 or (cu + a.i) % cada: continue
		var h := minf(a.acum, .25); a.acum = 0.0
		if not a.vivo: _tirado(a, h)
		elif not quietos: piensa(a, h, P, yo)
		if a.visto or not a.vivo: anima(a, h) # los caídos siempre terminan de caer
		else: a.c.position = Vector3(a.p.x, a.y + a.aire, a.p.y) # aunque no lo mires, su cuerpo va con él: si no, la bala le pega donde estaba
func _tirado(a: Animal, dt: float) -> void:
	a.muerto += dt
	if a.emp != Vector2.ZERO: a.p = j.mundo.empuja(a.p + a.emp * dt, .3, a.y, .45); a.y = suelo(a.p); a.emp = a.emp * exp(-3.2 * dt) if a.emp.length() > .3 else Vector2.ZERO; a.listo = false
	if a.aire > 0.0: a.aire = maxf(0.0, a.aire - dt * 9.0); a.listo = false
	if a.muerto > 400.0 and a.d > 30.0: quita(a)
func piensa(a: Animal, dt: float, P: Vector2, yo: Jugador) -> void:
	var e := a.e; var v := a.p - P; var d := v.length(); var quiere := 0.0; var meta := a.yaw; var M: Mundo = j.mundo; a.t -= dt; a.cd -= dt; var ve: float = e.ve * ([1.0, .55, .4][yo.pie] as float)
	if d < 70.0 and e.has("voz") and randf() < dt * float(e.voz[1]): voz(a, e.voz[0])
	if e.get("fiera") and a.m and a.m.hambre and yo.vivo and yo.auto == null and a.est != "huye" and not (j.colonia.cercado() and j.colonia.aqui()):
		if d < 9.0 or (a.est == "ataca" and d < 45.0):
			if a.est != "ataca": voz(a, "growl")
			a.est = "ataca"
		elif d < 24.0:
			if a.est != "acecha": voz(a, "growl")
			a.est = "acecha"
		elif a.est in ["ataca", "acecha"]: a.est = "quieto"; a.t = 2.0
	elif a.est in ["ataca", "acecha"]: a.est = "quieto"; a.t = 2.0
	elif a.est != "huye" and a.est != "vuela" and d < ve and yo.vivo:
		a.est = "huye"; a.t = randf_range(4, 8)
		if e.get("fiera"): voz(a, "bark" if a.id != "bear" else "oso")
		if e.get("vuela"): levanta(a, atan2(v.x, v.y))
	match a.est:
		"ataca":
			meta = atan2(-v.x, -v.y); quiere = e.v[1] if d > 1.2 + e.r else 0.0
			if d < 1.5 + e.r and a.cd <= 0.0 and absf(yo.p.y - a.y) < 1.5:
				a.cd = randf_range(.9, 1.4); de_una(a, "muerde"); yo.golpeado(randi_range(12, 18) if a.id == "bear" else randi_range(5, 9), a.id); voz(a, "bite")
			if randf() < dt * .25: voz(a, "bark" if a.id != "bear" else "oso")
		"acecha": meta = atan2(-v.x, -v.y) + sin(a.t) * .8; quiere = e.v[0] * 1.2 if d > 12.0 else 0.0
		"huye":
			meta = atan2(v.x, v.y) + sin(a.t * 2.0) * .35; quiere = e.v[1]
			if a.t < 0.0 and d > ve * 1.4: a.est = "quieto"; a.t = randf_range(2, 5)
		"vuela": # da vueltas y baja lejos de ti
			a.gira += dt * .9; meta = a.gira; quiere = 7.0
			if a.t < -8.0 and d > 30.0 and (a.aire > 2.5 or libre(a.p, .3)): a.aire -= dt * 3.0 # baja donde haya lugar
			else: a.aire = minf(14.0, a.aire + dt * 6.0)
			if a.aire <= 0.0: a.aire = 0.0; a.est = "quieto"; a.t = randf_range(3, 8)
		_:
			if a.t < 0.0: a.est = (["quieto", "anda", "pasta", "anda"] if e.r < .3 and e.p == 0 else ["quieto", "anda", "pasta", "pasta"]).pick_random(); a.t = randf_range(2.5, 7); a.rumbo += randf_range(-1.5, 1.5)
			if a.p.distance_to(a.casa) > a.radio: a.rumbo = atan2(a.casa.x - a.p.x, a.casa.y - a.p.y)
			meta = a.rumbo; quiere = e.v[0] if a.est == "anda" else 0.0
	if a.corral and a.p.distance_to(a.casa) > a.radio: meta = atan2(a.casa.x - a.p.x, a.casa.y - a.p.y); quiere = minf(quiere, e.v[0] * 1.5)
	if a.lado != 0.0: meta += a.lado; a.lado = move_toward(a.lado, 0.0, dt * 1.4)
	a.yaw += angle_difference(a.yaw, meta) * minf(1.0, dt * (5.0 if e.get("fiera") else 3.0)); a.vel += (quiere - a.vel) * minf(1.0, dt * 3.0); if a.una_vez == "muerde": a.vel *= .8
	if a.vel < .03:
		if a.est != "vuela": a.y = lerpf(a.y, M.piso(a.p, a.y + .4), minf(1.0, dt * 6.0)) # por si llegó después algo que pisar
		return
	var q := a.p + Vector2(sin(a.yaw), cos(a.yaw)) * a.vel * dt
	if a.est == "vuela":
		if Afuera.LIM.grow(-4.0).has_point(q): a.p = q
	else:
		var s := M.empuja(q, minf(.5, e.r * .7), a.y, .4); var b := M.base(s)
		if M.mojado(Vector3(s.x, b, s.y)) or not Afuera.LIM.grow(-4.0).has_point(s) or en_calle(s) != a.ciudad or M.cuarto(s, b + .1): a.rumbo = a.yaw + PI * randf_range(.6, 1.4); a.lado = (1.0 if randf() < .5 else -1.0) * 2.2; a.vel *= .5
		else:
			if s.distance_to(a.p) < a.vel * dt * .3: a.lado = (1.0 if randf() < .5 else -1.0) * 1.6; a.rumbo = a.yaw + a.lado
			var b0 := M.base(a.p); if absf(a.y - b0) < .4: a.y += clampf(b - b0, -.5, .5) # en la loma los pies van con el suelo, sin retraso
			a.p = s
	a.y = lerpf(a.y, M.piso(a.p, a.y + .4), 1.0 - exp(-14.0 * dt)) if a.est != "vuela" else M.base(a.p)
func levanta(a: Animal, r: float) -> void: a.est = "vuela"; a.aire = maxf(a.aire, .3); a.gira = r; a.t = 0.0; voz(a, "caw")
func voz(a: Animal, k: String) -> void:
	if a.d > 75.0 or (k == "bark" and ladra > 0.0): return
	if k == "bark": ladra = .5; if a.est != "ataca": de_una(a, "ladra")
	if Sonidos.una.S.has("an-" + k): Sonidos.una.en("an-" + k, Vector3(a.p.x, a.y + a.aire + .6, a.p.y), 2.0)
func de_una(a: Animal, k: String) -> void:
	if not a.c.clips.has(k): return
	a.una_vez = k; a.c.a = a.c.b if a.c.b != "" and a.c.w > .5 else a.c.a; a.c.b = k; a.c.tb = 0.0; a.c.w = 0.0
# ---------------------------------------------------------------- el cuerpo
func clip(a: Animal) -> String:
	if a.est == "vuela": return "vuela"
	if a.vel > .12: return "corre" if a.vel > (a.e.v[0] + a.e.v[1]) * .42 else "anda"
	if a.est == "pasta": return "pasta"
	if a.est == "acecha" or a.est == "ataca": return "acecha"
	if a.est == "sienta": return "sienta"
	return "quieto"
func anima(a: Animal, dt: float) -> void:
	var c := a.c
	if not a.vivo:
		if a.listo: return
		c.w = minf(1.0, c.w + dt / .1); c.avanza(dt, 0.0); coloca(a); c.escribe(); if c.tb > c.clips.cae.d + .1 and c.w >= 1.0 and a.aire <= 0.0 and a.emp == Vector2.ZERO: a.listo = true
		return
	if a.una_vez != "": # entra y sale de prisa
		var va: bool = c.tb < c.clips[a.una_vez].d - .1; c.w = move_toward(c.w, 1.0 if va else 0.0, dt * 12.0)
		if not va and c.w <= 0.0: a.una_vez = ""; c.b = ""
	else:
		var q := clip(a); if not c.clips.has(q): q = "quieto"
		if c.b != "": # en medio de un cambio: si se arrepiente, regresa por donde iba
			if c.b == q: c.w += dt * 5.0
			elif c.a == q: c.w -= dt * 5.0
			else: c.w = minf(1.0, c.w + dt * 8.0)
			if c.w >= 1.0: c.a = c.b; c.t = c.tb; c.b = ""; c.w = 0.0
			elif c.w <= 0.0: c.b = ""; c.w = 0.0
		elif c.a != q: c.b = q; c.tb = 0.0; c.w = minf(1.0, dt * 5.0)
	c.avanza(dt, a.vel / a.esc); coloca(a); c.escribe()
func coloca(a: Animal) -> void:
	var b := Basis(Vector3.UP, a.yaw)
	if a.aire <= 0.0: var I: Basis = j.mundo.incl(a.p, a.y); b = (Basis().slerp(I, 1.0 if not a.vivo else .8) if a.e.r > .22 else I) * b # parado en la loma, no volando sobre ella
	a.c.basis = b.scaled(Vector3.ONE * a.esc); a.c.position = Vector3(a.p.x, a.y + a.aire, a.p.y)
# ---------------------------------------------------------------- cazar
func rayo(o: Vector3, d: Vector3, mx: float) -> Dictionary: # el primero que toca la bala: caja del cuerpo y caja del cuello y la cabeza
	var r := {}; var best := mx
	for a in L:
		if not a.vivo: continue
		var c := a.c.position + Vector3(0, a.e.r * .8, 0) - o; var t := c.dot(d); var g: float = a.e.r + 1.3; if t < -g or t > best + g or (c - d * t).length_squared() > g * g: continue
		var T := a.c.transform.affine_inverse(); var ol := T * o; var dl := T.basis * d; var k: PackedFloat32Array = a.c.mesh.get_meta("caja")
		for i in 2:
			var h := _caja(ol, dl, Vector3(k[i * 6], k[i * 6 + 1], k[i * 6 + 2]), Vector3(k[i * 6 + 3], k[i * 6 + 4], k[i * 6 + 5]) * 1.12 + Vector3.ONE * (.05 if a.e.r < .3 else .03))
			if h >= 0.0 and h < best: best = h; r = {"a": a, "t": h, "p": o + d * h, "cabeza": i == 1}
	return r
static func _caja(o: Vector3, d: Vector3, c: Vector3, h: Vector3) -> float:
	var n := -1e9; var f := 1e9
	for i in 3:
		if absf(d[i]) < 1e-6:
			if absf(o[i] - c[i]) > h[i]: return -1.0
		else: var a := (c[i] - h[i] - o[i]) / d[i]; var b := (c[i] + h[i] - o[i]) / d[i]; n = maxf(n, minf(a, b)); f = minf(f, maxf(a, b))
	return maxf(n, 0.0) if n <= f and f >= 0.0 else -1.0
func cerca(P: Vector2, dir: Vector2, alcance: float, cos_min: float) -> Animal: # al que le llega un golpe
	var m: Animal = null; var bs := 1e9
	for a in L:
		if not a.vivo or a.aire > 1.2: continue
		var v := a.p - P; var d := maxf(0.0, v.length() - a.e.r * .6); if d > alcance or d >= bs or (d > .5 and v.normalized().dot(dir) < cos_min): continue
		bs = d; m = a
	return m
func dana(a: Animal, cuanto: float, d: Vector3) -> bool:
	if not a.vivo: return false
	a.hp -= cuanto; a.d = 0.0; Sonidos.una.en("z-cuerpo", a.c.position + Vector3(0, .5, 0), 2.0)
	if a.hp <= 0.0: mata(a, d); return true
	if a.e.get("fiera") and a.hp > a.e.hp * .4: a.est = "ataca"; if a.m == null: a.m = Manada.new()
	if a.est == "ataca": a.m.hambre = true # un perro herido se te echa encima, y los suyos con él
	elif a.e.get("vuela"): levanta(a, atan2(d.x, d.z))
	else: a.est = "huye"; a.t = 6.0
	return false
func mata(a: Animal, _d := Vector3.ZERO) -> void:
	a.vivo = false; a.muerto = 0.0; a.vel = 0.0; a.una_vez = ""; a.c.a = a.c.b if a.c.b != "" and a.c.w > .5 else a.c.a; a.c.b = "cae"; a.c.tb = 0.0; a.c.w = 0.0
	if a.ce and a.e.n != "rata": cazados[a.n] = j.tiempo.min_ # no vuelve a salir hasta otro día
	if a.id != "rat": j.aviso("Cazaste un%s %s%s" % ["a" if a.e.get("la") else "", a.e.n, ": acércate y destáza%s" % ("la" if a.e.get("la") else "lo") if a.e.c else ""], 3.0)
func atropella(v: Autos.Auto, dt: float) -> void:
	var sp := absf(v.v); if sp < 1.0: return
	var s := signf(v.v); var hl := v.L * .5; var hw := v.W * .5
	for a: Animal in L.duplicate():
		if not a.vivo or a.aire > 1.5 or a.emp != Vector2.ZERO or absf(a.y - v.p.y) > 2.0: continue
		var q := v.suyo(a.p); var g: float = a.e.r * .7; if absf(q.y) > hw + g or q.x * s > hl + g or q.x * s < -hl - g - sp * dt: continue
		var D := v.dir() * s
		if sp < 4.0: a.p = v.en(signf(q.x) * (hl + g + .1), q.y); continue
		var P := Vector3(a.p.x, a.y + .6, a.p.y); Sonidos.una.toca("atropella", clampf(-10.0 + sp * .5, -8.0, 2.0)); Efectos.una.sangra(P, Vector3(D.x, .2, D.y), false); Efectos.una.salpica(a.p.x, a.p.y, randf_range(.5, .9)); v.v *= 1.0 - .1 * minf(1.5, a.e.r * 1.6)
		if a.e.r > .8: v.hp = maxf(0.0, v.hp - sp * .5); j.yo.golpe = minf(.22, j.yo.golpe + .05)
		if dana(a, sp * 6.0, Vector3(D.x, 0, D.y)): a.emp = D * sp * .7
		else: a.p = v.en(s * (hl + g + .2), q.y); a.vel = sp
func asusta(p: Vector3, r: float) -> void: # un tiro o un motor
	for a in L:
		if not a.vivo or a.est == "ataca" or Vector2(p.x, p.z).distance_to(a.p) > r: continue
		if a.e.get("vuela"): levanta(a, atan2(a.p.x - p.x, a.p.y - p.z))
		else: a.est = "huye"; a.t = randf_range(5, 9)
func vuelve() -> void: # cada día regresan los que cazaste hace más de dos
	for k: int in cazados.keys(): if j.tiempo.min_ - cazados[k] > 2880.0: cazados.erase(k)
# ---------------------------------------------------------------- destazar y asar
func presa(yo: Jugador) -> Animal:
	var P := Vector2(yo.p.x, yo.p.z); var m: Animal = null; var b := 1e9
	for a in L: if not a.vivo and a.muerto > .5 and (a.e.c or a.e.p): var d := a.p.distance_to(P); if d < 1.4 + a.e.r and d < b and absf(a.y - yo.p.y) < 1.6: b = d; m = a
	return m
func lumbre(p: Vector3) -> Vector3: # la fogata prendida más cercana
	for f: Vector4 in j.ciudad.fuegos: if Vector2(f.x - p.x, f.z - p.z).length() < 2.6 + f.w and absf(f.y - p.y) < 2.0: return Vector3(f.x, f.y, f.z)
	return Vector3.INF
func letrero(yo: Jugador) -> String:
	var a := presa(yo); if a: return "Destazar %s %s" % ["la" if a.e.get("la") else "el", a.e.n]
	return "Asar carne (%d cruda%s)" % [yo.hay("meat"), "s" if yo.hay("meat") > 1 else ""] if yo.hay("meat") and lumbre(yo.p) != Vector3.INF else ""
func usa(yo: Jugador) -> void:
	if yo.tarea or not yo.vivo or yo.p.y > yo.suelo + .05: return
	var T := Jugador.Tarea.new(); T.quieto = true; yo.b_apunta = false; yo.b_corre = false; yo.postura(0); var a := presa(yo)
	if a: T.k = "revisa_bajo"; T.dur = minf(5.0, 2.0 + a.e.c * .4); T.texto = "Destazando"; T.mira = a.p - Vector2(yo.p.x, yo.p.z); T.son = [[.4, "slash"], [1.3, "splat"], [2.2, "slash"], [3.1, "splat"], [4.0, "slash"]].filter(func(x): return x[0] < T.dur - .1); T.fin = _destaza.bind(a)
	else: var f := lumbre(yo.p); T.k = "fuego"; T.dur = 4.0; T.texto = "Asando carne"; T.mira = Vector2(f.x - yo.p.x, f.z - yo.p.z); T.son = [[.3, "venda"], [2.0, "fogata-prende"]]; T.fin = _asa
	yo.tarea = T
func _destaza(a: Animal) -> void:
	if not a in L: return
	var yo: Jugador = j.yo; var no := {}; var di: PackedStringArray = []; Efectos.una.charco(a.p.x, a.p.y); Sonidos.una.toca("splat", 4.0); j.misiones.ev("butcher", a.e.get("base", a.e.n))
	for k: Array in [["meat", a.e.c, "1 pieza de carne cruda", "%d piezas de carne cruda"], ["piel", a.e.p, "1 piel", "%d pieles"]]:
		var c := mini(k[1], yo.cabe(k[0])); if c > 0: yo.pon(k[0], c); di.append(k[2] if c == 1 else k[3] % c)
		if c < k[1]: no[k[0]] = k[1] - c
	if no.size(): j.cosas.tira(yo, no)
	j.aviso(("Obtuviste %s. " % " y ".join(di) if di.size() else "") + ("No cupo todo en la mochila: lo demás quedó en el suelo." if no.size() else "Ásala en una fogata antes de comerla."), 4.0); quita(a); j.hud.sucio = true
func _asa() -> void:
	var yo: Jugador = j.yo; var n := mini(4, yo.hay("meat")); if n <= 0: return
	yo.gasta("meat", n); yo.pon("cooked", n); Sonidos.una.toca("fogata-prende", -2.0); j.misiones.ev("cook"); j.aviso("Asaste %d %s de carne. Se come con el botón de comida." % [n, "pieza" if n == 1 else "piezas"], 3.5); j.hud.sucio = true
