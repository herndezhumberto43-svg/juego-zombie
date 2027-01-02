class_name Zombies extends Node3D
# Los infectados, con las reglas del juego original: vagan, te ven u oyen, gritan y avisan, persiguen, muerden, sienten los balazos y caen.
const ID := ["p_z1", "p_z2", "p_z3", "p_z4", "p_z5", "p_z7"]; const CADAVERES := 26
class Zombi:
	var c: Cuerpo; var p := Vector2.ZERO; var y := 0.0; var yaw := 0.0; var vel := 0.0; var vivo := true; var hp := 100.0; var corre := false; var paso := 1.0; var ve := 18.0; var sigue := false; var rumbo := 0.0; var vaga := 0.0; var para := false
	var atk := -1.0; var atk_t := 0.0; var pego := false; var duele := 0.0; var clip := "anda"; var voz := 0.0; var acum := 0.0; var atora := 0.0; var rodeo := 0.0; var rodeo_d := 1.0; var emp := Vector2.ZERO; var muerto := 0.0; var meta := 0.0; var cae_v := 1.0; var i := 0; var quieto := false; var suena := false; var marcha := 0.0; var nav: Mundo.Cuarto = null; var entra := false; var nav_t := 0.0; var cruza := false; var sube: Mundo.Cuarto = null; var baja := false; var sube_t := 0.0; var llego := false
	var mil := false; var horda := false; var asalta := false; var fijo := false; var adentro := false # horda: llegó con una; asalta: va contra la cerca; fijo: se queda por su rumbo aunque te alejes; adentro: ya estaba en la plaza
var j: Node3D; var mallas := {}; var zs: Array[Zombi] = []; var muertos: Array[Zombi] = []; var n := 25; var grito := 0.0; var cuenta := 0; var vuelven: Array[float] = []; var quietos := false; var cel := {}; var aqui: Mundo.Cuarto = null; var K: Colonia = null; var seguro := false; var salvo := false; var revisa := 0; var sombras := MultiMeshInstance3D.new()
func _init(juego: Node3D) -> void: j = juego
func prepara_sombras() -> void: # mancha oscura bajo los pies
	var mm := MultiMesh.new(); mm.transform_format = MultiMesh.TRANSFORM_3D; var pq := PlaneMesh.new(); pq.size = Vector2(1.25, 1.25); mm.mesh = pq; mm.instance_count = 161; mm.visible_instance_count = 1; var mt := StandardMaterial3D.new(); mt.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; mt.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA; mt.albedo_texture = load("res://tex/mancha.png"); mt.disable_receive_shadows = true
	sombras.multimesh = mm; sombras.material_override = mt; sombras.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; sombras.custom_aabb = AABB(Vector3(-4000, -320, -4000), Vector3(8000, 660, 8000)); add_child(sombras)
func vivos() -> int: return zs.size()
func militar(p: Vector2) -> bool: return (absf(p.x - 2240.0) < 200.0 and absf(p.y + 470.0) < 170.0) or p.distance_to(Vector2(1731, 40)) < 70.0 or p.distance_to(Vector2(1700, 1550)) < 50.0 # la base, el retén y el helicóptero caído
func crea(p: Vector2, mil := false, hondo := false) -> Zombi: # hondo: en la alcantarilla
	if not mil and not hondo and j.fuera > 0.0 and militar(p): mil = randf() < .85
	var z := Zombi.new(); cuenta += 1; z.i = cuenta; z.c = Cuerpo.new(); z.c.viste(mallas["p_z8"] if mil and mallas.has("p_z8") else mallas[ID[cuenta % 6]]); add_child(z.c); z.p = p; z.yaw = randf() * TAU; z.rumbo = z.yaw; z.y = j.mundo.piso(p, .5 if not hondo else Alcantarilla.PISO + .5); z.corre = randf() < .14; z.hp = 70.0 if z.corre else 100.0; z.paso = randf_range(.9, 1.35); z.ve = randf_range(16, 22); z.vaga = randf() * 4.0; z.voz = randf_range(2, 14)
	if mil: z.mil = true; z.corre = randf() < .2; z.hp = 180.0; z.paso = randf_range(1.25, 1.5); z.ve = randf_range(22, 28) # soldados: aguantan más, ven más lejos y pegan más fuerte
	z.c.scale = Vector3.ONE * randf_range(.96, 1.04); var g := randf_range(.82, 1.08); z.c.set_instance_shader_parameter("tinte", Vector3(g, g * randf_range(.96, 1.03), g * randf_range(.92, 1.0))); z.clip = "anda" if randf() < .5 else "anda2"; zs.append(z); coloca(z); return z
func quita(z: Zombi) -> void: zs.erase(z); muertos.erase(z); z.c.queue_free()
func pon(k: int) -> void: # cuántos hay vivos a la vez
	n = k; vuelven.clear()
	var L := zs.filter(func(z): return not z.horda and not z.fijo)
	while L.size() > n: quita(L.pop_back())
	for i in (j.zombis_aqui() if j.alcan.abajo else n) - L.size(): crea(j.sitio(16.0, false), false, j.alcan.abajo)
func limpia() -> void:
	while muertos.size(): quita(muertos[0])
func coloca(z: Zombi) -> void:
	z.c.position = Vector3(z.p.x, z.y, z.p.y); if z.vivo or j.fuera <= 0.0: z.c.rotation.y = z.yaw
	else: z.c.basis = (Basis().slerp(j.mundo.incl(z.p, z.y), clampf(z.muerto * 1.6, 0.0, 1.0)) * Basis(Vector3.UP, z.yaw)).scaled(Vector3.ONE * z.c.scale.x) # en una loma queda acostado como el suelo
# todos los que oyen un ruido vienen
func ruido(p: Vector3, r: float) -> void:
	for z in zs: if z.c.position.distance_squared_to(p) < r * r: z.sigue = true
# rayo contra cabezas, pechos y caderas. ayuda = qué tan gordas se cuentan
func rayo(o: Vector3, d: Vector3, mx: float, ayuda: float) -> Dictionary:
	var r := {}; var best := mx
	for z in zs:
		var q := z.c.position + Vector3(0, .95, 0) - o; var t := q.dot(d); if t < -1.2 or t > best + 1.2 or (q - d * t).length_squared() > 1.9 * ayuda * ayuda: continue
		for i in 3:
			var c := z.c.punto(i); if i == 0: c.y += .05
			elif i == 2: c.y -= .1
			var h := _esfera(o, d, c, [.17, .30, .28][i] * ayuda); if h > 0.0 and h < best: best = h; r = {"z": z, "t": h, "cabeza": i == 0, "p": o + d * h}
	return r
static func _esfera(o: Vector3, d: Vector3, c: Vector3, r: float) -> float:
	var v := o - c; var b := v.dot(d); var h := b * b - v.length_squared() + r * r; if h < 0.0: return -1.0
	return -b - sqrt(h)
func dana(z: Zombi, cuanto: float, cabeza: bool, d: Vector3) -> bool: # devuelve si lo mató
	if not z.vivo: return false
	z.hp -= cuanto * 3.0 if cabeza else cuanto * .65; z.sigue = true; z.duele = .34; Sonidos.una.en("z-cabeza" if cabeza else "z-cuerpo", z.c.position + Vector3(0, 1.4, 0), 4.0)
	if z.hp <= 0.0: mata(z, atan2(d.x, d.z)); return true
	if z.atk < 0.0 or z.atk < .3: z.atk = -1.0; z.c.a = actual(z); z.c.b = "dolor" if randf() < .5 else "dolor2"; z.c.tb = 0.0; z.c.w = 0.0
	return false
func actual(z: Zombi) -> String: return z.c.b if z.c.b != "" and z.c.w > .5 and z.c.clips[z.c.b].paso > 0.0 else ("quieto" if z.vel < .25 else z.c.a)
func mata(z: Zombi, dir: float) -> void:
	z.vivo = false; zs.erase(z); muertos.append(z); var f := dir + PI; var espalda := absf(angle_difference(z.yaw, f)) > 1.75; z.meta = dir if espalda else f; z.c.a = actual(z); z.c.b = "cae2" if espalda or randf() < .3 else "cae"; z.cae_v = 1.45 if z.c.b == "cae2" else 1.15; z.c.tb = 0.0; z.c.w = 0.0; z.muerto = 0.0; if not z.horda and not z.fijo: vuelven.append(randf_range(5, 14) * (2.5 if j.alcan.abajo else 1.0)) # en los túneles llegan más despacio
	if muertos.size() > CADAVERES: quita(muertos[0])
func paso(dt: float) -> void:
	var yo: Jugador = j.yo; var P := Vector2(yo.p.x, yo.p.z); var cam: Camera3D = j.cam; var C := Vector2(cam.position.x, cam.position.z); var mira := -cam.global_basis.z; var M := Vector2(mira.x, mira.z).normalized(); var cu: int = j.cuadro; grito -= dt
	for i in range(vuelven.size() - 1, -1, -1):
		vuelven[i] -= dt
		if vuelven[i] <= 0.0: vuelven.remove_at(i)
	if not quietos and j.peli == null and cu % 20 == 0: # los que tocan según el lugar; al cambiar de zona aparecen o se van de a poco, sin que lo veas
		var k: int = j.zombis_aqui() - vuelven.size()
		var hay := 0; for z in zs: hay += int(not z.horda and not z.fijo)
		if hay < k: crea(j.sitio(30.0), false, j.alcan.abajo)
		elif hay > k + 1: for z in zs: if not z.sigue and not z.horda and not z.fijo and z.p.distance_to(P) > 42.0 and not j.a_la_vista(z.p): quita(z); break
	if zs.size() and not quietos and j.peli == null: # el que se quedó muy lejos reaparece cerca, donde no lo ves
		revisa = (revisa + 1) % zs.size(); var z := zs[revisa]; var lej := z.p.distance_to(P)
		if z.fijo and not z.horda and lej > 180.0 and j.colonia.pendiente == null and not j.colonia.en_plaza(z.p): z.fijo = false
		if z.horda:
			if lej > 260.0: quita(z)
		elif not z.fijo and lej > 105.0 + 20.0 * j.fuera: z.p = j.sitio(34.0); z.y = j.mundo.piso(z.p, .5 if not j.alcan.abajo else Alcantarilla.PISO + .5); z.sigue = false; z.atk = -1.0; z.nav = null; z.sube = null; z.vel = 0.0
	aqui = j.mundo.cuarto(P, yo.p.y); cel.clear()
	for z in zs:
		var k := Vector2i(floori(z.p.x), floori(z.p.y))
		if not cel.has(k): cel[k] = []
		cel[k].append(z)
	var mm := sombras.multimesh; mm.visible_instance_count = mini(zs.size() + 1, 161); mm.set_instance_transform(0, Transform3D(j.mundo.incl(P, yo.suelo).scaled(Vector3.ONE * (.001 if yo.auto else 1.0 if yo.p.y - yo.suelo < .3 else .7)), Vector3(yo.p.x, yo.suelo + .012, yo.p.z)))
	K = j.colonia; seguro = K != null and K.cercado(); if seguro: salvo = K.aqui()
	else: salvo = false
	var vista: float = (1.6 if yo.corriendo else ([1.0, .6, .35][yo.pie] as float)) * j.habil.visto(yo.pie > 0)
	for i in zs.size(): # los que están lejos o fuera de la vista se mueven cada varios cuadros
		var z := zs[i]; var q: Vector2 = z.p - C; var ve := q.dot(M) > -2.0; var cada := (1 if q.length_squared() < 576.0 or z.duele > 0.0 else 2) if ve else 4; z.acum += dt
		if (cu + z.i) % cada: continue
		var h := minf(z.acum, .2); z.acum = 0.0; piensa(z, h, P, yo, vista); mueve(z, h); mm.set_instance_transform(mini(i + 1, 160), Transform3D(j.mundo.incl(z.p, z.y), Vector3(z.p.x, z.y + .01, z.p.y)))
	for i in range(muertos.size() - 1, -1, -1):
		var z := muertos[i]; z.muerto += dt
		if z.emp != Vector2.ZERO: # lo aventó un vehículo
			z.p = j.mundo.empuja(z.p + z.emp * dt, .3, z.y, .45); z.y = j.mundo.piso(z.p, z.y + .45); z.emp = z.emp * exp(-3.2 * dt) if z.emp.length() > .3 else Vector2.ZERO; if z.quieto: coloca(z); z.c.escribe()
		if not z.quieto:
			z.yaw = lerp_angle(z.yaw, z.meta, minf(1.0, dt * 9.0)); z.c.w = minf(1.0, z.c.w + dt / .12); z.c.avanza(dt, 0.0, z.cae_v); coloca(z); z.c.escribe()
			if z.muerto > .45 and not z.suena: z.suena = true; Sonidos.una.en("cae", z.c.position, 2.0)
			if z.c.tb > z.c.clips[z.c.b].d + .1 and z.c.w >= 1.0: z.quieto = true
		elif z.muerto > 55.0:
			z.c.position.y -= dt * .25
			if z.muerto > 60.0: quita(z)
func piensa(z: Zombi, dt: float, P: Vector2, yo: Jugador, vista: float) -> void:
	var toca := 2.0 if yo.auto else 1.25; var ag: float = j.tiempo.agitados(); var qu: bool = j.tiempo.quietos(); var a := P - z.p; var d := a.length(); var dy: float = yo.p.y - z.y; var quiere := 0.0; var meta := z.yaw; var M: Mundo = j.mundo; var puede: bool = yo.vivo and absf(dy) < 100.0 and not quietos and (z.adentro or not salvo) and not (dy > 2.5 and aqui == null and yo.p.y - M.base(P) > 2.5) # en una azotea no te alcanzan; en una loma sí
	if not z.sigue and puede and d < z.ve * vista * (1.0 + .45 * ag) * (.45 if qu else 1.0): # te vio: grita y avisa a los que están cerca
		z.sigue = true
		if grito <= 0.0: grito = .7; Sonidos.una.en("shriek", z.c.position + Vector3(0, 1.6, 0), 1.0, .9, 1.08)
		elif randf() < .5: gime(z)
		for o in zs: if not o.sigue and o.p.distance_squared_to(z.p) < 196.0: o.sigue = true
	if z.sigue and (d > 75.0 + 40.0 * ag or not puede): z.sigue = false
	if z.sigue:
		var w := camino(z, M, dt); meta = atan2(a.x, a.y) if w == Vector2.INF else atan2(w.x - z.p.x, w.y - z.p.y); if z.rodeo > 0.0: z.rodeo -= dt; meta += z.rodeo_d * 1.3
		quiere = (4.4 if z.mil else 4.1) if z.corre else z.paso * (1.55 if z.mil else 1.25)
		if d < toca and absf(dy) < 1.5 and M.libre(Vector3(z.p.x, z.y + 1.2, z.p.y), Vector3(P.x, z.y + 1.2, P.y)):
			quiere = 0.0; z.atk_t -= dt; meta = atan2(a.x, a.y)
			if z.atk_t <= 0.0 and z.atk < 0.0 and z.duele <= 0.0: z.atk = 0.0; z.pego = false; z.c.a = actual(z); z.c.b = "ataca"; z.c.tb = 0.0; z.c.w = 0.0; Sonidos.una.en("snarl", z.c.position + Vector3(0, 1.6, 0), 1.5, .9, 1.12)
	else:
		z.vaga -= dt
		if z.vaga < 0.0: z.vaga = randf_range(3, 8); z.rumbo += randf_range(-1.5, 1.5); z.para = randf() < .3
		meta = z.rumbo; quiere = 0.0 if z.para or qu else z.paso * .55
		if ag > .5 and d < 90.0 and not z.para: quiere = z.paso * .95; if z.vaga < .1: z.rumbo = atan2(a.x, a.y) + randf_range(-.5, .5) # alterados por la lluvia: rondan hacia donde estás, más de prisa
	if z.asalta and not z.sigue: # viene con la horda: derecho a la plaza, y si la cerca le estorba, le pega
		var r := z.p - K.plaza.o; var mg := maxf(absf(r.x), absf(r.y)) - Plaza.R; meta = atan2(-r.x, -r.y); quiere = z.paso * 1.1; if z.rodeo > 0.0: z.rodeo -= dt; meta += z.rodeo_d * 1.3
		if mg < -6.0: z.asalta = false; z.adentro = true
		elif mg < 3.2 and mg > -.5 and K.golpea(z.p, dt):
			var h: Vector2 = Plaza.HACIA[K.lado_de(z.p)]; quiere = 0.0 if mg < 1.3 else z.paso; meta = atan2(-h.x, -h.y); z.atk_t -= dt
			if mg < 1.3 and z.atk_t <= 0.0 and z.atk < 0.0 and z.duele <= 0.0: z.atk = 0.0; z.pego = true; z.c.a = actual(z); z.c.b = "ataca"; z.c.tb = 0.0; z.c.w = 0.0; Sonidos.una.en("cerca", Vector3(z.p.x, z.y + 1.2, z.p.y), 2.0)
	if z.atk >= 0.0:
		z.atk += dt; quiere = 0.0
		if z.atk > .45 and not z.pego: z.pego = true; if d < toca + .35 and absf(dy) < 1.5 and puede: yo.golpeado(17 if z.mil else 8 if z.corre else 10, "zombie")
		if z.atk > 1.0: z.atk = -1.0; z.atk_t = randf_range(.25, .5) if z.mil else randf_range(.4, .8)
	if z.duele > 0.0: z.duele -= dt; quiere *= .2
	elif z.emp != Vector2.ZERO: z.emp = Vector2.ZERO
	z.yaw += angle_difference(z.yaw, meta) * minf(1.0, dt * (5.0 if z.sigue else 2.0)); z.vel += (quiere - z.vel) * minf(1.0, dt * (3.0 if quiere > z.vel else 7.0)); var antes := z.p; var q := z.p + Vector2(sin(z.yaw), cos(z.yaw)) * z.vel * dt + z.emp * dt * .6; var kc := Vector2i(floori(z.p.x), floori(z.p.y))
	for ax in 3: for az in 3: for o: Zombi in cel.get(kc + Vector2i(ax - 1, az - 1), []):
		if o != z:
			var s := q - o.p; var l := s.length()
			if l < .8: q += (s / l if l > .01 else Vector2.RIGHT.rotated(z.i)) * (.8 - l) * .5
	if absf(dy) < 1.5 and yo.vivo: var s := q - P; var l := s.length(); if l < .7: q = P + (s / l if l > .01 else Vector2.RIGHT) * .7
	if seguro and not z.adentro: # por las rejas abiertas tampoco se meten
		var r := q - K.plaza.o; if maxf(absf(r.x), absf(r.y)) < Plaza.R + .75:
			var ax := 0 if absf(r.x) > absf(r.y) else 1; r[ax] = (signf(r[ax]) if r[ax] != 0.0 else 1.0) * (Plaza.R + .75); q = K.plaza.o + r
			if not z.asalta and not z.sigue: z.rumbo = z.yaw + PI; z.vaga = 4.0
	z.p = M.empuja(q, .32, z.y, .45); z.y = lerpf(z.y, M.piso(z.p, z.y + .45), 1.0 - exp(-14.0 * dt))
	if quiere > .1 and z.p.distance_to(antes) < quiere * dt * .25: # atorado: cambia de rumbo
		z.atora += dt
		if z.atora > .5:
			z.atora = 0.0; z.rumbo = z.yaw + randf_range(1.2, 2.2) * (-1.0 if randf() < .5 else 1.0)
			if z.sigue or z.asalta: z.rodeo_d = -z.rodeo_d; z.rodeo = randf_range(.7, 1.3)
	else: z.atora = 0.0
	if d < 38.0:
		z.voz -= dt
		if z.voz < 0.0:
			z.voz = randf_range(8, 18) * (1.0 - .55 * ag) * (3.0 if qu and not z.sigue else 1.0)
			if ag > .5 and randf() < .35 and grito <= 0.0: grito = 2.0; Sonidos.una.en("shriek", z.c.position + Vector3(0, 1.6, 0), 0.0, .85, 1.0)
			else: gime(z)
# para llegar a donde estás: por la puerta, y por la escalera si estás en otro piso
func camino(z: Zombi, M: Mundo, dt: float) -> Vector2:
	var en := M.cuarto(z.p, z.y)
	if en == aqui: z.nav = null; z.sube = null; return Vector2.INF
	if en and en.abajo: return _escalera(z, en, true, dt)
	if aqui and aqui.abajo and en == aqui.abajo: return _escalera(z, aqui, false, dt)
	return _puerta(z, en, aqui.abajo if aqui and aqui.abajo else aqui, dt)
func _puerta(z: Zombi, en: Mundo.Cuarto, tu: Mundo.Cuarto, dt: float) -> Vector2:
	if en and z.nav != en: z.nav = en; z.entra = false; z.nav_t = 0.0; z.cruza = false
	elif en == null and tu and z.nav != tu: z.nav = tu; z.entra = true; z.nav_t = 0.0; z.cruza = false
	if z.nav == null or z.nav.fuera == Vector2.ZERO: z.nav = null; return Vector2.INF
	z.nav_t += dt; var a := z.nav.fuera if z.entra else z.nav.dentro; var b := z.nav.dentro if z.entra else z.nav.fuera
	if not z.cruza and z.p.distance_to(a) < 1.1: z.cruza = true; z.nav_t = 0.0
	var w := b if z.cruza else a
	if z.nav_t > 25.0 or (z.cruza and (z.p.distance_to(b) < .8 or z.nav_t > 4.0)): z.nav = null
	return w
func _escalera(z: Zombi, q: Mundo.Cuarto, baja: bool, dt: float) -> Vector2:
	if z.sube != q or z.baja != baja: z.sube = q; z.baja = baja; z.llego = false; z.sube_t = 0.0
	var a := q.cima if baja else q.pie; var b := q.pie if baja else q.cima; z.sube_t += dt
	if not z.llego and z.p.distance_to(a) < 1.0: z.llego = true
	if z.sube_t > 25.0: z.sube = null
	return b if z.llego else a
func gime(z: Zombi) -> void: var r := randf(); Sonidos.una.en("growl" if r < .72 else ("rasp" if r < .9 else "chatter"), z.c.position + Vector3(0, 1.6, 0), -1.0, .85, 1.1)
func mueve(z: Zombi, dt: float) -> void:
	var c := z.c; coloca(z)
	if c.b == "ataca" or c.b == "dolor" or c.b == "dolor2": # de una vez: entra rápido y suelta al final
		var fin: float = c.clips[c.b].d; var va := z.atk >= 0.0 if c.b == "ataca" else c.tb < fin - .16; c.w = move_toward(c.w, (1.0 if c.b == "ataca" else .85) if va else 0.0, dt * (7.0 if c.b == "ataca" and va else 12.0 if va else 5.0))
		if c.w <= 0.0: c.b = ""; z.marcha = 1.0 if c.a != "quieto" else 0.0
	else:
		var v := z.clip if z.vel < 2.0 or not z.corre else "corre"
		if c.b != v: # cambio de paso: el de antes se queda abajo mientras entra el nuevo
			c.a = c.b if c.b != "" and z.marcha > .6 else "quieto"; c.b = v; c.w = 0.0 if c.a != "quieto" else z.marcha
		z.marcha = smoothstep(0.0, 1.0, clampf(z.vel / .5, 0, 1))
		if c.a != "quieto":
			c.w = move_toward(c.w, 1.0, dt * 5.0)
			if c.w >= 1.0: c.a = "quieto"
		else: c.w = move_toward(c.w, z.marcha, dt * 6.0)
	c.avanza(dt, z.vel); c.escribe()
