class_name Tiempo extends Node3D
# La hora, el cielo, la lluvia y la linterna. De día una hora del juego dura 2 minutos; de noche, minuto y medio.
# El sol siempre viene del mismo lado (las sombras de los edificios ya están calculadas): cambian su color y su fuerza.
const SOL0 := Vector3(1, .8, .58); const SOM0 := Vector3(.36, .38, .42); const ENER := 3.2 # cómo se ve una tarde despejada
var j: Node3D; var min_ := 480.0; var dia := 1.0; var tarde := 0.0; var t := 0.0; var fijo := false
var lluvia := 0.0; var llueve := 0.0; var modo := ""; var falta := 260.0; var rayo := 0.0; var rayo_t := 20.0; var trueno_t := -1.0; var moja := 0.0 # moja: el suelo tarda en secarse
var agua_ := MeshInstance3D.new(); var gotas := MeshInstance3D.new(); var linterna := SpotLight3D.new(); var luz := 0.0; var s_lluvia := AudioStreamPlayer.new(); var s_noche := AudioStreamPlayer.new(); var dentro := 0.0; var ave := 12.0
var noc := [.42, .7, 1.25, .08, .15, 1.2] # de noche: fondo, parte del cielo, luz pareja, tono del cielo, neblina y luna
var lam := [7.5, 12.0] # fuerza de la linterna y de los faros
var vis := [] # lo último que se mandó a la tarjeta gráfica
var apagada := false # apagaste la linterna a propósito
var nieb := Vector4.ZERO # la neblina que está puesta: fuerza, densidad, día y lluvia
func _init(juego: Node3D) -> void: j = juego
func prepara() -> void:
	agua_.mesh = _rayitas(900); gotas.mesh = _charquitos(260)
	for o: MeshInstance3D in [agua_, gotas]: o.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; o.extra_cull_margin = 16000.0; o.visible = false; add_child(o)
	for q in [[agua_, "lluvia"], [gotas, "salpica"]]: var m := ShaderMaterial.new(); m.shader = load("res://sombreado/%s.gdshader" % q[1]); q[0].material_override = m
	linterna.light_color = Color(1, .93, .8); linterna.spot_range = 34.0; linterna.spot_angle = 27.0; linterna.spot_angle_attenuation = 1.1; linterna.spot_attenuation = .5; linterna.shadow_enabled = false; linterna.light_energy = 0.0; linterna.light_specular = .5; linterna.visible = false; add_child(linterna)
	for q in [[s_lluvia, "lluvia"], [s_noche, "noche"]]: q[0].stream = load("res://sonido/%s0.wav" % q[1]); q[0].volume_db = -80.0; add_child(q[0])
	paso(.016); _pinta(true)
func _rayitas(n: int) -> ArrayMesh: # cada raya: un punto al azar y cuál de sus cuatro esquinas es; lo demás lo hace el sombreado
	var V := PackedVector3Array(); var U := PackedVector2Array(); var I := PackedInt32Array()
	for i in n: var s := Vector3(randf(), randf(), randf()); for k in 4: V.append(s); U.append(Vector2(k % 2, k / 2))
	for i in n: for k: int in [0, 1, 2, 1, 3, 2]: I.append(i * 4 + k)
	var a := []; a.resize(Mesh.ARRAY_MAX); a[Mesh.ARRAY_VERTEX] = V; a[Mesh.ARRAY_TEX_UV] = U; a[Mesh.ARRAY_INDEX] = I; var m := ArrayMesh.new(); m.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, a); m.custom_aabb = AABB(Vector3(-40, -40, -40), Vector3(80, 80, 80)); return m
func _charquitos(n: int) -> ArrayMesh: return _rayitas(n)
# ---------------------------------------------------------------- la hora
func hora() -> float: return fmod(min_ / 60.0, 24.0)
func n_dia() -> int: return floori(min_ / 1440.0) + 1
func reloj() -> String: var h := hora(); return "%02d:%02d" % [int(h), int(h * 60.0) % 60]
func de_noche() -> bool: var h := hora(); return h < 6.0 or h >= 20.0
func oscuro() -> bool: return hondo() or dia < .45 or (lluvia > .6 and dia < .7)
func clima() -> String: return "" if lluvia < .25 else "LLUVIA · ALTERADOS" if modo == "agit" else "LLUVIA · QUIETOS"
func agitados() -> float: return clampf(lluvia * 1.5 - .3, 0.0, 1.0) if modo == "agit" and not hondo() else 0.0 # allá abajo la lluvia no les llega
func quietos() -> bool: return modo == "quieto" and lluvia > .53 and not hondo()
func hondo() -> bool: return j.alcan != null and j.alcan.abajo # estás en la alcantarilla
func pon_lluvia(si: bool, m := "", avisa := true) -> void:
	avisa = avisa and not hondo()
	if si:
		llueve = randf_range(.65, 1.0); modo = m if m != "" else "agit" if randf() < .55 else "quieto"; falta = randf_range(45.0, 120.0) * 1.6
		if avisa: j.aviso("Empezó a llover. Los infectados se oyen alterados…" if modo == "agit" else "Empezó a llover. Los infectados se quedaron inmóviles… muévete sin hacer ruido.", 5.0)
	else:
		if avisa and lluvia > .2: j.aviso("Dejó de llover", 2.5)
		llueve = 0.0; falta = randf_range(300.0, 900.0)
func paso(dt: float) -> void:
	if not fijo: min_ += dt * (60.0 / 90.0 if de_noche() else .5); falta -= dt; if falta <= 0.0: pon_lluvia(llueve == 0.0)
	lluvia = Esqueleto.damp(lluvia, llueve, .35, dt); moja = maxf(move_toward(moja, 0.0, dt / 90.0), smoothstep(.15, .6, lluvia)); var s := sin((hora() - 6.0) / 12.0 * PI); dia = clampf(s * 1.6, 0.0, 1.0); tarde = clampf(1.0 - absf(s - .22) * 3.4, 0.0, 1.0) * minf(1.0, dia * 2.6) * (1.0 - lluvia)
	# relámpagos: la luz primero, el trueno después
	rayo = maxf(0.0, rayo - dt * 4.0); trueno_t -= dt
	if lluvia > .55:
		rayo_t -= dt
		if rayo_t <= 0.0: rayo_t = randf_range(18, 55); var junto := randf() < .35; rayo = 1.0 if junto else .35; trueno_t = .15 if junto else randf_range(.8, 2.4); set_meta("junto", junto)
	if trueno_t > -1.0 and trueno_t <= 0.0: trueno_t = -1.0; Sonidos.una.toca("tronido" if get_meta("junto") else "tronido-lejos", (4.0 if get_meta("junto") else 0.0) - (16.0 if hondo() else 0.0))
	_linterna(dt); _suena(dt); t -= dt
	if t <= 0.0 or rayo > 0.0 or absf(lluvia - llueve) > .03: t = .25; _pinta()
	agua_.visible = lluvia > .03 and not hondo(); gotas.visible = lluvia > .25 and not hondo()
	if agua_.visible: var C: Vector3 = j.cam.global_position; agua_.position = C; gotas.position = C; agua_.set_instance_shader_parameter("fuerza", lluvia); gotas.set_instance_shader_parameter("fuerza", lluvia)
# ---------------------------------------------------------------- la luz de cada hora
static func lin(c: Color) -> Vector3: var l := c.srgb_to_linear(); return Vector3(l.r, l.g, l.b)
func _pinta(ya := false) -> void:
	if hondo(): if ya: nieb = Vector4.ZERO; vis = []; j.alcan.luz_de(j.amb, j.sol)
	if hondo(): return
	var a: Environment = j.amb; var s: DirectionalLight3D = j.sol; var d := smoothstep(0.0, 1.0, dia); var r := lluvia
	var c := Color(.60, .72, 1.0).lerp(Color(1, .84, .66).lerp(Color(1, .89, .76), clampf((dia - .8) * 5.0, 0.0, 1.0)).lerp(Color(1, .60, .33), tarde * .8), d); var e := lerpf(noc[5], ENER, d) * (1.0 - .86 * r * d); s.light_color = c; s.light_energy = e
	var k := lin(c) * e / ENER; var b := lin(Color(1, .84, .66)); var sol_ := Vector3(SOL0.x * k.x / b.x, SOL0.y * k.y / b.y, SOL0.z * k.z / b.z)
	# cielo y sombras: de noche, azul y muy poco; con lluvia, gris parejo
	var bg := lerpf(noc[0], 1.0, d) * (1.0 - .34 * r) + rayo * .55; var cont := lerpf(noc[1], 1.0, d) * (1.0 - .25 * r); var az := Color(.34, .44, .70).lerp(Color(.60, .66, .74), d); var am := lerpf(noc[2], .42, d) + rayo * .5
	a.background_energy_multiplier = bg; a.ambient_light_sky_contribution = cont; a.ambient_light_color = az; a.ambient_light_energy = am; var som := SOM0 * bg * cont + lin(az) * am * (1.0 - cont)
	var ti := Vector3(lerpf(noc[3], 1.0, d), lerpf(noc[3] * 1.2, lerpf(1.0, .84, tarde), d), lerpf(noc[3] * 1.75, lerpf(1.0, .72, tarde), d)) * (1.0 - .45 * r) + Vector3.ONE * rayo * .5; var ni := Color(.62, .58, .54).lerp(Color(.66, .44, .30), tarde * .6).lerp(Color(.42, .45, .48), r); var en := lerpf(noc[4], .68, d) * (1.0 - .38 * r)
	var fc := Color(.36, .46, .72).lerp(ni, d); var fd := lerpf(.0042, .0026, j.fuera) + .0062 * r
	# el motor vuelve a calcular la luz del cielo cada vez que cambian la neblina o el sol que ve el cielo: se cambian por pasitos
	if ya or absf(en - nieb.x) > maxf(.004, nieb.x * .03) or absf(fd - nieb.y) > .00012 or absf(d - nieb.z) > .03 or absf(r - nieb.w) > .04:
		nieb = Vector4(en, fd, d, r); a.fog_light_color = fc; a.fog_light_energy = en; a.fog_aerial_perspective = .45 * d * (1.0 - r); a.fog_sun_scatter = .16 * d * (1.0 - r); a.fog_density = fd
	var V := [sol_, som, ti / maxf(bg, .01), moja, r]
	if ya or V != vis: vis = V; for q in [["luz_sol", sol_], ["luz_sombra", som], ["cielo_tono", V[2]], ["mojado", moja], ["nublado", r], ["noche", 1.0 - d]]: RenderingServer.global_shader_parameter_set(q[0], q[1])
func _linterna(dt: float) -> void: # se prende sola al oscurecer; manejando, son los faros
	var yo: Jugador = j.yo; var si := oscuro() and yo.vivo and not (apagada and yo.auto == null); luz = Esqueleto.damp(luz, 1.0 if si else 0.0, 5.0, dt); var on := luz > .02
	if linterna.visible != on: linterna.visible = on; if not on: RenderingServer.global_shader_parameter_set("linterna_p", Vector4(0, -999, 0, 0))
	if not on: return
	var v: Autos.Auto = yo.auto if "auto" in yo else null; var o := yo.p + Vector3(0, 1.45 - .5 * yo.pieK[0] - 1.0 * yo.pieK[1], 0); var d := -(j.cam as Camera3D).global_basis.z; var al := 34.0; var an := 27.0; var en: float = lam[0]
	if v:
		var q := v.en(v.L * .5 - .1, 0.0); o = Vector3(q.x, v.p.y + .85, q.y); var f := v.dir(); d = Vector3(f.x, sin(v.sube) - .07, f.y); al = 52.0; an = 34.0; en = lam[1]
		if v.hp <= 0.0 or v.gas <= 0.0: en = 0.0
	else:
		if j.tienda and j.tienda.tiene("lamp"): al = 66.0; an = 35.0; en *= 1.55
		d = (d + Vector3(0, .05, 0)).normalized(); o += Vector3(d.x, 0, d.z).normalized() * .35 + (j.cam as Camera3D).global_basis.x * .22
	linterna.spot_range = al; linterna.spot_angle = an; linterna.light_energy = en * luz; linterna.look_at_from_position(o, o + d, Vector3.UP if absf(d.normalized().y) < .98 else Vector3.RIGHT); d = d.normalized()
	RenderingServer.global_shader_parameter_set("linterna_p", Vector4(o.x, o.y, o.z, en * luz * .32)); RenderingServer.global_shader_parameter_set("linterna_d", Vector4(d.x, d.y, d.z, cos(deg_to_rad(an)))); RenderingServer.global_shader_parameter_set("linterna_r", 1.0 / al)
func _suena(dt: float) -> void:
	var bajo: bool = hondo() or j.mundo.cuarto(Vector2(j.yo.p.x, j.yo.p.z), j.yo.p.y) != null or j.yo.auto != null; var tapa := .05 if hondo() else .3; dentro = Esqueleto.damp(dentro, 1.0 if bajo else 0.0, 3.0, dt)
	var li := lluvia * lerpf(1.0, tapa, dentro); var no: float = (1.0 - dia) * (.35 + .65 * j.fuera) * (1.0 - .8 * lluvia) * lerpf(1.0, tapa, dentro)
	for q in [[s_lluvia, li, -5.0], [s_noche, no, -15.0]]:
		var p: AudioStreamPlayer = q[0]; var on: bool = q[1] > .02 and not j.pausado; if on and not p.playing: p.play(randf() * 3.0)
		elif not on and p.playing: p.stop()
		if on: p.volume_db = q[2] + linear_to_db(q[1])
	ave -= dt # pájaros de día (más en el campo) y búhos de noche
	if ave <= 0.0:
		var f: float = j.fuera; ave = randf_range(5, 15) if f > .5 and dia > .4 else randf_range(18, 45)
		if lluvia > .2 or dentro > .5: return
		if dia > .35: Sonidos.una.toca("ave", randf_range(-26, -17) + 3.0 * f, .92, 1.08)
		elif dia < .05 and f > .4: Sonidos.una.toca("buho", randf_range(-22, -14), .94, 1.04)
func guarda() -> Dictionary: return {"min": snappedf(min_, .01), "lluvia": snappedf(llueve, .01), "modo": modo, "falta": snappedf(falta, .1), "moja": snappedf(moja, .01)}
func carga(d: Dictionary) -> void: min_ = float(d.get("min", 480.0)); llueve = float(d.get("lluvia", 0.0)); lluvia = llueve; modo = str(d.get("modo", "")); falta = float(d.get("falta", 260.0)); moja = float(d.get("moja", 0.0)); _pinta(true)
