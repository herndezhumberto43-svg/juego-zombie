class_name Saqueadores extends Node3D
# Grupos de dos o tres personas armadas: patrullan, te ven, se mueven de un lugar a otro para tirarte, y huyen cuando quedan muy heridos.
# Se paran para disparar y corren para cambiar de lugar: así nunca resbalan los pies.
const CUERPOS := ["n8", "r1"]; const DIA := 1440.0; const VIDA := 100.0
class Uno:
	var c: Vecino = null; var k := ""; var p := Vector2.ZERO; var y := 0.0; var ry := 0.0; var v := 0.0; var hp := VIDA; var vivo := true; var est := "ronda"; var i := 0
	var casa := Vector2.ZERO; var meta := Vector2.INF; var espera := 0.0; var visto := 0.0; var perdido := 0.0; var ve := false; var mira_t := 0.0; var cd := 1.0; var rafaga := 0; var rafaga_t := 0.0; var tandas := 0
	var atora := 0.0; var ult := Vector2.ZERO; var rodeo := 0.0; var rodeo_d := 1.0; var duele := 0.0; var muerto := 0.0; var cae_a := 0.0; var arma: Arma = null; var arma_v := 0.0; var arma_y := 0.0; var arma_g := 0.0; var arma_ya := false
var j: Node3D; var L: Array[Uno] = []; var en := -1.0; var avisado := false; var manchas := MultiMeshInstance3D.new(); var cuenta := 0; var quietos := false
func _init(juego: Node3D) -> void: j = juego
func prepara() -> void:
	var mm := MultiMesh.new(); mm.transform_format = MultiMesh.TRANSFORM_3D; mm.mesh = (j.zombies.sombras.multimesh as MultiMesh).mesh; mm.instance_count = 8; mm.visible_instance_count = 0; manchas.multimesh = mm; manchas.material_override = j.zombies.sombras.material_override; manchas.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; manchas.custom_aabb = j.zombies.sombras.custom_aabb; add_child(manchas)
func vivos() -> Array: return L.filter(func(r: Uno): return r.vivo)
func yo2() -> Vector2: return Vector2(j.yo.p.x, j.yo.p.z)
func de_noche() -> bool: var h: float = j.tiempo.hora(); return h < 6.0 or h >= 20.0
# ---------------------------------------------------------------- cuándo y dónde aparecen
func _toca() -> bool:
	if quietos or not j.yo.vivo or j.yo.p.y > 400.0 or L.size(): return false
	var m: float = j.tiempo.min_; var h: float = j.tiempo.hora()
	if en < 0.0: en = maxf(2.0 * DIA + 540.0, m + randf_range(.5, 1.0) * DIA) # desde el día 3
	if m < en or h < 7.0 or h > 19.0 or j.colonia.horda: return false
	var P := yo2(); return not j.colonia.en_plaza(P, 40.0) and not Bastion.adentro(P, 30.0)
func _listos() -> bool: # los cuerpos se leen en segundo plano antes de que hagan falta
	var si := true; for k in CUERPOS: si = j.colonia.gente.cuerpo(k) != null and si
	return si
func llegan(lejos := 75.0) -> bool: # un grupo nuevo alrededor de ti, donde no lo veas aparecer
	var P := yo2(); var W: Mundo = j.mundo
	for k in 60:
		var c := P + Vector2.from_angle(randf() * TAU) * randf_range(lejos, lejos + 40.0)
		if j.colonia.en_plaza(c, 60.0) or Bastion.adentro(c, 90.0) or not _cabe(c) or (k < 45 and j.a_la_vista(c)): continue
		var n := 3 if randf() < .45 else 2; var S: Array[Vector2] = []
		for t in 24: var q := c + Vector2(randf_range(-5, 5), randf_range(-5, 5)); if S.size() < n and _cabe(q) and S.all(func(o): return o.distance_to(q) > 1.4) and W.libre(Vector3(c.x, W.base(c) + 1.2, c.y), Vector3(q.x, W.base(q) + 1.2, q.y)): S.append(q)
		if S.size() < 2 or Paleta.una.libres.size() < S.size() + 2: continue
		for q in S: crea(q, c)
		return true
	return false
func _cabe(q: Vector2) -> bool: var W: Mundo = j.mundo; var y := W.base(q); return j.LIM.grow(-8.0).has_point(q) and not W.mojado(Vector3(q.x, y, q.y)) and W.cuarto(q, y + .1) == null and W.empuja(q, .6, y).distance_to(q) < .01 and not W.dentro(Vector3(q.x, y + .9, q.y), .3)
func crea(q: Vector2, c: Vector2) -> Uno:
	var r := Uno.new(); cuenta += 1; r.i = cuenta; r.k = CUERPOS[cuenta % CUERPOS.size()]; r.p = q; r.ult = q; r.y = j.mundo.piso(q, j.mundo.base(q) + .5); r.casa = c; r.ry = randf() * TAU; r.cd = randf_range(.6, 1.4); r.espera = randf_range(1.0, 5.0); r.c = Vecino.new(); r.c.viste(j.colonia.gente.cuerpo(r.k)); r.c.a = "quieto"; add_child(r.c)
	var g := randf_range(.7, .82); r.c.set_instance_shader_parameter("tinte", Vector3(g, g * .98, g * .95)); r.c.scale = Vector3.ONE * randf_range(.98, 1.03); L.append(r); _pinta(r, .001); return r
func quita(r: Uno) -> void:
	L.erase(r); r.c.queue_free()
	if r.arma: r.arma.queue_free()
func fuera_todos() -> void: for r in L.duplicate(): quita(r)
# ---------------------------------------------------------------- ver y oír
func alcanza_ver(r: Uno) -> float:
	var yo: Jugador = j.yo; var d := 26.0 if de_noche() else 48.0; d *= .4 if yo.pie == 2 else .65 if yo.pie == 1 else 1.0
	if j.tiempo.lluvia > .3: d *= .75
	return d * (1.6 if r.est == "pelea" else 1.0)
func pecho() -> Vector3: var yo: Jugador = j.yo; return yo.p + Vector3(0, .35 if yo.pie == 2 else 1.0 if yo.pie == 1 else 1.4, 0)
func limpio(a: Vector3, b: Vector3) -> bool: # nada sólido ni una loma de por medio
	var W: Mundo = j.mundo; var d := b - a; var l := d.length(); if l < .3: return true
	return W.libre(a, b - d / l * .3) and (Mundo.es_ciudad(Vector2(a.x, a.z)) or W.tierra(a, d / l, l) > l - .6)
func te_ve(r: Uno) -> bool:
	var yo: Jugador = j.yo; if not yo.vivo or yo.p.y > 400.0: return false
	var d := r.p.distance_to(yo2()); if d > alcanza_ver(r): return false
	if r.est == "ronda" and d > 7.0 and absf(angle_difference(r.ry, atan2(yo.p.x - r.p.x, yo.p.z - r.p.y))) > 1.5: return false # de espaldas no te ve
	return limpio(Vector3(r.p.x, r.y + 1.6, r.p.y), pecho())
func oye(p: Vector3, hasta := 90.0) -> void: # un tiro tuyo
	for r in L: if r.vivo and r.est == "ronda" and r.p.distance_to(Vector2(p.x, p.z)) < hasta: r.est = "busca"; r.perdido = 0.0; r.meta = Vector2(p.x, p.z) + Vector2(randf_range(-8, 8), randf_range(-8, 8))
func pelea_todos(p: Vector2, m := 40.0) -> void:
	for o in L: if o.vivo and not o.est in ["huye", "pelea"] and o.p.distance_to(p) < m: o.est = "pelea"; o.perdido = 0.0; o.meta = Vector2.INF; o.tandas = randi_range(1, 2)
	if not avisado: avisado = true; j.aviso("\"¡Ahí está! ¡Tiene cosas, quítenselas!\"", 2.6); j.colonia.luego(2.7, func(): if vivos().size(): j.aviso("Son saqueadores. Cúbrete, agáchate o acuéstate para que fallen.", 4.0))
# ---------------------------------------------------------------- moverse
func va(r: Uno, a: Vector2, vel: float, dt: float, hasta := .5) -> bool:
	var w := a - r.p; if w.length() < hasta: para(r, dt); return true
	if r.v < .2 and r.c.b in ["apunta", "quieto", "tira"]: gira(r, atan2(w.x, w.y), dt); return false # termina de acomodarse antes de echar a andar
	var quiere := atan2(w.x, w.y); if r.rodeo > 0.0: r.rodeo -= dt; quiere += r.rodeo_d
	r.ry += angle_difference(r.ry, quiere) * minf(1.0, dt * 6.0); var v := move_toward(r.v, minf(vel, w.length() * 2.0 + .3), dt * 9.0); var q := r.p + Vector2(sin(r.ry), cos(r.ry)) * v * dt # arranca y frena de a poco
	for o in L: if o != r and o.vivo: var s := q - o.p; var l := s.length(); if l < .7: q += (s / l if l > .01 else Vector2.RIGHT) * (.7 - l) * .5
	q = j.mundo.empuja(q, .35, r.y, .45); var y: float = j.mundo.piso(q, r.y + .5); if j.mundo.mojado(Vector3(q.x, y, q.y)): q = r.p; r.rodeo = 1.4; r.rodeo_d *= -1.0
	r.v = minf(v, r.p.distance_to(q) / maxf(dt, .001) + .3); r.p = q; r.atora += dt
	if r.atora > 1.0:
		if r.p.distance_to(r.ult) < .3 * vel: r.rodeo = 1.4; r.rodeo_d = (-1.0 if r.rodeo_d > 0.0 else 1.0) * 1.4
		r.atora = 0.0; r.ult = r.p
	return false
func para(r: Uno, dt: float) -> void: # no se detiene en seco
	if r.v <= 0.0: return
	r.v = move_toward(r.v, 0.0, dt * 9.0); r.p = j.mundo.empuja(r.p + Vector2(sin(r.ry), cos(r.ry)) * r.v * dt, .35, r.y, .45)
func gira(r: Uno, an: float, dt: float) -> void: r.ry += angle_difference(r.ry, an) * minf(1.0, dt * 7.0)
func _puesto(r: Uno) -> Vector2: # desde dónde tirarte: a media distancia, con vista y sin amontonarse; el más cercano de varios
	var P := yo2(); var W: Mundo = j.mundo; var b := Vector2.INF; var bd := 1e9; var base_ := (r.p - P).angle()
	for i in 14:
		var q := P + Vector2.from_angle(base_ + randf_range(-1.1, 1.1)) * randf_range(13.0, 24.0); if not _cabe(q) or L.any(func(o): return o != r and o.vivo and (o.p.distance_to(q) < 3.0 or o.meta.distance_to(q) < 3.0)): continue
		var d := r.p.distance_to(q); if d < 3.0 or d >= bd: continue
		if limpio(Vector3(q.x, W.base(q) + 1.5, q.y), pecho()): bd = d; b = q
	return b
func _vive(r: Uno, dt: float) -> void:
	var P := yo2(); var d := r.p.distance_to(P); r.duele = maxf(0.0, r.duele - dt); r.mira_t -= dt
	if r.mira_t <= 0.0: r.mira_t = .15; r.ve = te_ve(r)
	if r.ve:
		r.perdido = 0.0
		if r.est in ["ronda", "busca"]: r.visto += dt; if r.visto > (.3 if r.est == "busca" else .9): pelea_todos(r.p); r.est = "pelea"
	else: r.visto = maxf(0.0, r.visto - dt * .5)
	match r.est:
		"ronda":
			if r.espera > 0.0: r.espera -= dt; para(r, dt)
			elif r.meta == Vector2.INF: var q := r.casa + Vector2(randf_range(-22, 22), randf_range(-22, 22)); r.meta = q if _cabe(q) else Vector2.INF; r.espera = 0.0 if r.meta != Vector2.INF else .3
			elif va(r, r.meta, 1.3, dt) or r.rodeo > 0.0 and randf() < dt * .3: r.meta = Vector2.INF; r.espera = randf_range(2.0, 6.0)
		"busca": # va a donde oyó o te vio por última vez
			if r.meta != Vector2.INF and not va(r, r.meta, 2.8, dt, 1.5): r.perdido += dt * .4
			else: r.meta = Vector2.INF; para(r, dt); r.ry += dt * .8; r.perdido += dt
			if r.perdido > 25.0: r.est = "ronda"; r.perdido = 0.0; r.casa = r.p; r.meta = Vector2.INF
		"pelea": _pelea(r, dt, d, P)
		"huye":
			r.espera -= dt; if r.meta == Vector2.INF or r.espera <= 0.0 or r.p.distance_to(r.meta) < 2.0: r.espera = 3.0; r.meta = r.p + (r.p - P).normalized().rotated(randf_range(-.6, .6)) * 22.0
			va(r, r.meta, 4.2, dt)
func _pelea(r: Uno, dt: float, d: float, P: Vector2) -> void:
	if r.ve: r.casa = P
	else:
		r.perdido += dt
		if r.perdido > 14.0: r.est = "busca"; r.perdido = 0.0; r.meta = r.casa; return
	if r.meta != Vector2.INF: # cambiando de lugar
		if va(r, r.meta, 4.0 if d > 12.0 or not r.ve else 3.4, dt, .7) or (r.ve and d < 26.0 and r.rodeo > 0.0): r.meta = Vector2.INF; r.tandas = randi_range(1, 2); r.cd = randf_range(1.0, 1.9)
		return
	if not r.ve or d > 40.0: # no te alcanza desde aquí: busca otro lugar, o va por ti
		para(r, dt); r.espera -= dt; gira(r, atan2(r.casa.x - r.p.x, r.casa.y - r.p.y), dt)
		if r.espera <= 0.0: r.espera = 1.2; r.meta = _puesto(r); if r.meta == Vector2.INF: r.meta = r.casa + Vector2(randf_range(-4, 4), randf_range(-4, 4))
		return
	para(r, dt); gira(r, atan2(P.x - r.p.x, P.y - r.p.y), dt)
	if d < 9.0 and r.rafaga == 0 and r.tandas > 0 and randf() < dt * .8: r.tandas = 0 # muy cerca: se aparta
	if r.rafaga > 0:
		r.rafaga_t -= dt; if r.rafaga_t <= 0.0: r.rafaga -= 1; r.rafaga_t = .16; tira(r, d)
		if r.rafaga == 0: r.tandas -= 1; r.cd = randf_range(1.8, 3.4)
		return
	r.cd -= dt
	if r.tandas <= 0: r.meta = _puesto(r); r.tandas = 1 if r.meta == Vector2.INF else 0
	elif r.cd <= 0.0 and r.v < .4 and absf(angle_difference(r.ry, atan2(P.x - r.p.x, P.y - r.p.y))) < .25: r.rafaga = randi_range(2, 4); r.rafaga_t = .05
func atina(d: float) -> float: # qué tan fácil te da: de lejos, agachado, corriendo, de noche o lloviendo, menos
	var yo: Jugador = j.yo; var h := clampf(.4 - d / 120.0, .08, .32) * (.45 if yo.pie == 2 else .7 if yo.pie == 1 else 1.0)
	return h * (.65 if yo.corriendo else 1.0) * (.6 if de_noche() else 1.0) * (.85 if j.tiempo.lluvia > .3 else 1.0)
func tira(r: Uno, d: float) -> void:
	var o := Vector3(r.p.x, r.y + 1.45, r.p.y); var f := Vector3(sin(r.ry), 0, cos(r.ry)); var boca := o + f * .7; r.c.otra_vez("tira"); if r.c.toca_a != "": boca = (r.c.armas[r.c.toca_a] as Arma).boca()
	var a := pecho(); var dir := (a - o).normalized(); Sonidos.una.en("tiro-otro", o, 1.0, .92, 1.08, 170.0); Efectos.una.fogonazo(boca, dir, randf_range(.35, .5)); j.zombies.ruido(o, 60.0)
	if limpio(o, a) and randf() < atina(d): Efectos.una.estela(boca, a); Efectos.una.sangra(a, dir, false); j.yo.golpeado(randi_range(7, 13), "saqueador"); return
	var falla := (dir + Vector3(randf_range(-.05, .05), randf_range(-.02, .05), randf_range(-.05, .05))).normalized(); var W: Mundo = j.mundo; var t := W.rayo(o, falla, 90.0); var fin := o + falla * t; Efectos.una.estela(boca, fin)
	if t < 89.0: Efectos.una.hoyo(fin, W.normal, false); Efectos.una.polvo(fin, W.normal)
	if d < 45.0: Sonidos.una.toca("zumba", -4.0); Sonidos.una.en("rebote", a + Vector3(randf_range(-2, 2), 0, randf_range(-2, 2)), 2.0)
# ---------------------------------------------------------------- que les des
func rayo(o: Vector3, d: Vector3, mx: float, ayuda: float) -> Dictionary:
	var b := {}; var best := mx
	for r in L:
		if not r.vivo: continue
		var q := r.c.position + Vector3(0, .95, 0) - o; var t := q.dot(d); if t < -1.2 or t > best + 1.2 or (q - d * t).length_squared() > 1.9 * ayuda * ayuda: continue
		for i in 3:
			var c := r.c.punto(i); c.y += [.05, 0.0, -.1][i]; var h := Zombies._esfera(o, d, c, [.17, .30, .28][i] * ayuda)
			if h > 0.0 and h < best: best = h; b = {"r": r, "t": h, "cabeza": i == 0, "p": o + d * h}
	return b
func cerca(P: Vector2, dir: Vector2, alcance: float, cos_min: float) -> Uno: # al que le llega un golpe
	var b: Uno = null; var bs := 1e9
	for r in L: if r.vivo and absf(r.y - j.yo.p.y) < 1.6: var a := r.p - P; var d := a.length(); var c := 1.0 if d < .5 else a.dot(dir) / d; if d <= alcance and c >= cos_min and d * (1.6 - c) < bs: bs = d * (1.6 - c); b = r
	return b
func dana(r: Uno, cuanto: float, cabeza: bool, d: Vector3, golpe := false) -> bool:
	if not r.vivo: return false
	r.hp -= 999.0 if cabeza else cuanto * .85; Sonidos.una.en("z-cabeza" if cabeza else "z-cuerpo", r.c.position + Vector3(0, 1.4, 0), 4.0); pelea_todos(r.p, 1e9)
	if r.hp <= 0.0: mata(r, d); j.misiones.baja_en(r.p, false, cabeza, golpe); return true
	r.duele = .3; if not r.c.b in ["tira", "dolor"]: r.c.otra_vez("dolor")
	if r.hp < 35.0 and r.est != "huye" and randf() < .6: r.est = "huye"; r.meta = Vector2.INF; r.rafaga = 0
	return false
func mata(r: Uno, d: Vector3) -> void:
	r.vivo = false; r.v = 0.0; r.muerto = 0.0; r.cae_a = atan2(d.x, d.z) + PI; r.rafaga = 0
	if r.c.toca_a != "": # suelta el rifle
		var g: Arma = r.c.armas[r.c.toca_a]; var t := g.global_transform; r.c.remove_child(g); r.c.armas.erase(r.c.toca_a); r.c.toca_a = ""; add_child(g); g.global_transform = t; r.arma = g; r.arma_v = .6; r.arma_y = r.y + .035; r.arma_g = randf() * TAU
	r.c.a = r.c.b if r.c.b != "" and r.c.w > .5 else r.c.a; r.c.b = "cae"; r.c.tb = 0.0; r.c.w = 0.0; Efectos.una.charco(r.p.x + d.x * .8, r.p.y + d.z * .8); _deja(r, {"ammo": 1}); if randf() < .5: _deja(r, {"can": 1} if randf() < .5 else {"med": 1})
	if vivos().is_empty(): j.colonia.luego(1.2, func(): j.aviso("Ya no quedan saqueadores. Revisa lo que dejaron.", 3.0))
func _deja(r: Uno, it: Dictionary) -> void:
	for i in 12:
		var q := r.p + Vector2.from_angle(randf() * TAU) * randf_range(.7, 1.3); var y: float = j.mundo.piso(q, r.y + .5); if j.mundo.empuja(q, .25, y, .2).distance_to(q) < .01 or i == 11: j.cosas.pon(Vector3(q.x, y, q.y), it); return
# ---------------------------------------------------------------- cada cuadro
func _pinta(r: Uno, dt: float) -> void:
	var c := r.c; c.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON if r.p.distance_to(Vector2(j.cam.position.x, j.cam.position.z)) < 45.0 else GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	if r.vivo:
		r.y = lerpf(r.y, j.mundo.piso(r.p, r.y + .5), minf(1.0, dt * 14.0)) if dt < .2 else j.mundo.piso(r.p, r.y + .5); var k := "corre" if r.v > 2.3 else "anda" if r.v > .2 else "apunta" if r.est == "pelea" and r.meta == Vector2.INF else "quieto"
		if not ("tira" in [c.a, c.b] and k == "apunta") and not (r.duele > 0.0 and "dolor" in [c.a, c.b] and r.v < .2): c.haz(k, .18 if r.est == "pelea" else .3)
		c.position = Vector3(r.p.x, r.y, r.p.y); c.rotation.y = r.ry; c.vive(dt, r.v)
	else:
		r.muerto += dt; r.ry += angle_difference(r.ry, r.cae_a) * minf(1.0, dt * 9.0); c.rotation.y = r.ry; c.avanza(dt, 0.0, 1.2); if c.b != "": c.w += dt / .14; if c.w >= 1.0: c.a = c.b; c.t = c.tb; c.b = ""; c.w = 0.0
		if r.arma and not r.arma_ya:
			r.arma_v -= 9.8 * dt; r.arma.position.y += r.arma_v * dt; var u := clampf(1.0 - (r.arma.position.y - r.arma_y), 0.0, 1.0); if r.arma.position.y <= r.arma_y: r.arma.position.y = r.arma_y; u = 1.0; r.arma_ya = true; Sonidos.una.en("cambio", r.arma.position, 0.0)
			r.arma.rotation = Vector3(0, r.arma_g, PI / 2 * u)
	if r.vivo: c.manos()
	c.escribe()
func paso(dt: float) -> void:
	if j.cuadro % 30 == 0 and _toca() and _listos():
		if llegan(): avisado = false; en = j.tiempo.min_ + randf_range(.8, 1.7) * DIA
		else: en = j.tiempo.min_ + 30.0
	if L.is_empty(): if manchas.visible: manchas.visible = false
	if L.is_empty(): return
	var P := yo2(); var n := 0; var mm := manchas.multimesh; manchas.visible = true
	for r: Uno in L.duplicate():
		var d := r.p.distance_to(P)
		if d > 240.0 or (r.est == "huye" and r.vivo and d > 150.0) or (not r.vivo and r.muerto > 120.0 and not j.a_la_vista(r.p)) or j.yo.p.y > 400.0: quita(r); continue
		if r.vivo:
			if not j.yo.vivo and r.est == "pelea": r.est = "ronda"; r.casa = r.p; r.meta = Vector2.INF
			_vive(r, dt)
		if r.vivo or r.muerto < 4.0: _pinta(r, dt)
		if n < 8 and r.vivo: mm.set_instance_transform(n, Transform3D(Basis(), Vector3(r.p.x, r.y + .012, r.p.y))); n += 1
	mm.visible_instance_count = n
func datos() -> Dictionary: return {"en": en}
func carga(d: Dictionary) -> void: fuera_todos(); en = d.get("en", -1.0); avisado = false
