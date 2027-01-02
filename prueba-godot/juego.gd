extends Node3D
# Último Refugio en Godot: junta el mundo, al personaje, a los infectados y la pantalla, y lleva el ritmo de cada cuadro.
const LIM := Afuera.LIM # el mundo entero
# armas que se encuentran por la ciudad, y un par de cosas junto a donde despiertas: [x, z, cosas, arma]
const SUELTO := [[-52.0, 74.0, {"ammo": 1}, ""], [-63.0, 62.0, {}, "axe"], [-49.0, 58.0, {"kit": 1, "tela": 3, "tornillos": 6}, ""], [-66.0, 84.0, {"med": 1}, ""], [-57.5, 8.0, {}, "shotgun"], [-118.0, 62.0, {}, "crossbow"], [2.5, 64.0, {}, "revolver"], [-62.0, -52.0, {}, "sniper"], [58.0, 10.0, {}, "bat"], [60.0, -62.0, {}, "bow"], [-60.0, 124.0, {"gasolina": 1, "herram": 2, "metal": 4}, ""]]
const INICIO := Vector3(-57, 0, 68)
var ciudad: Ciudad; var afuera: Afuera; var lugares: Lugares; var autos: Autos; var tiempo: Tiempo; var ambiente: Ambiente; var guardado: Guardado; var cuenta: Cuenta; var colonia: Colonia; var misiones: Misiones; var fauna: Fauna; var tienda: Tienda; var habil: Habil; var perro: Perro; var bastion: Bastion; var saq: Saqueadores; var alcan: Alcantarilla; var rescate: Rescate; var peli: Pelicula = null; var amb: Environment; var sol := DirectionalLight3D.new(); var cam := Camera3D.new(); var mundo := Mundo.new(); var yo: Jugador; var zombies: Zombies; var cosas: Cosas; var efec: Efectos; var maleza: Maleza; var hud: Hud; var refugio := Vector2(-60, 60); var orilla := 0.0; var zona := ""; var zona_t := 0.0; var fuera := 0.0 # fuera: 0 = ciudad, 1 = campo abierto
var n_zombis := 25; var calidad := "auto"; var sombras := true; var vibra := true; var sexo := "m"; var sens := 1.0; var volumen := 1.0; var filtro := true; var medidor := true; var idioma := ""; var cal: Calidad; var seguro := false; var cierre := ""; var reloj := 0; var listo := false; var pausado := false; var cuadro := 0; var prueba: Prueba = null; var arg := {}
func _ready() -> void:
	add_child(Paleta.new()); randomize()
	for a in OS.get_cmdline_user_args(): var q := a.split("="); arg[q[0]] = q[1] if q.size() > 1 else "1"
	hud = Hud.new(); cal = Calidad.new(self); lee_ajustes(); Idioma.pon(idioma); add_child(hud); hud.carga("Preparando la ciudad"); marca("empieza")
	if arg.has("vacio"): marca("vacía"); return # solo para revisar en Android abrir y cerrar sin dibujar la calle
	cierre = Arranque.lee(); if cierre == "bien": cierre = "" # si la vez pasada se cerró sola, esta vez arranca con lo más ligero
	seguro = cierre.begins_with("preparando"); if cierre != "": marca("la vez pasada se cerró en: " + cierre)
	get_viewport().disable_3d = true # mientras carga no se dibuja nada en 3D; Arranque lo enciende con todo escondido y lo enseña de a poco
	Arranque.anota("leyendo la ciudad"); await get_tree().process_frame; var d := Ciudad.lee(); marca("datos leídos"); hud.avance(.03); await get_tree().process_frame
	luz_del_dia(); ciudad = Ciudad.new(); add_child(ciudad); await ciudad.prepara(d, func(k: float): hud.avance(.03 + .15 * k)); marca("ciudad puesta"); await obstaculos(d); marca("%d obstáculos" % mundo.n_cajas)
	Arranque.anota("leyendo el campo"); afuera = Afuera.new(mundo); add_child(afuera); await afuera.prepara(func(k: float): hud.avance(.24 + .08 * k, "Preparando el campo")); marca("campo puesto")
	zombies = Zombies.new(self)
	zombies.mallas["p_z8"] = load("res://malla/p_z8.res") # los soldados
	for i in Zombies.ID.size(): zombies.mallas[Zombies.ID[i]] = load("res://malla/%s.res" % Zombies.ID[i]); hud.avance(.32 + .02 * i); await get_tree().process_frame
	marca("zombies leídos"); mundo.ciudad(d); mundo.campo(afuera); mundo.lim = LIM; lugares = Lugares.new(self); lugares.prepara(d); lugares.campo(afuera.Z.dat); alcan = Alcantarilla.new(self); alcan.prepara(); add_child(alcan); mundo.tunel = alcan; refugio = Vector2(d.refugio.x, d.refugio.z); marca("%d lugares para revisar" % lugares.n); await get_tree().process_frame
	add_child(Sonidos.new()); pon_volumen(); efec = Efectos.new(); efec.piso = piso_ahi; efec.cara = cara_ahi; add_child(efec); cosas = Cosas.new(self); add_child(cosas); maleza = Maleza.new(mundo, d); add_child(maleza); cam.near = .08; cam.far = 700; cam.fov = 62; add_child(cam); cam.current = true; marca("sonidos y efectos"); hud.avance(.45); await get_tree().process_frame
	habil = Habil.new(self); tienda = Tienda.new(self); yo = Jugador.new(self); add_child(yo); yo.prepara(sexo); yo.p = Vector3(INICIO.x, mundo.piso(Vector2(INICIO.x, INICIO.z), .5), INICIO.z); add_child(zombies); autos = Autos.new(self); add_child(autos); autos.prepara(); marca("%d vehículos" % autos.L.size()); tiempo = Tiempo.new(self); add_child(tiempo); tiempo.prepara(); ambiente = Ambiente.new(self); add_child(ambiente); guardado = Guardado.new(self); add_child(guardado); cuenta = Cuenta.new(self); add_child(cuenta)
	if arg.has("en"): var v: PackedStringArray = arg.en.split("_"); ve(float(v[0]), float(v[1]), float(v[2]), -3.0) # solo para revisar: empezar en otro lugar
	zombies.prepara_sombras(); misiones = Misiones.new(self); add_child(misiones); colonia = Colonia.new(self); add_child(colonia); colonia.prepara(d); misiones.prepara(); fauna = Fauna.new(self); add_child(fauna); fauna.prepara(); bastion = Bastion.new(self); add_child(bastion); bastion.prepara(); saq = Saqueadores.new(self); add_child(saq); saq.prepara(); rescate = Rescate.new(self); add_child(rescate); rescate.prepara(); perro = Perro.new(self); add_child(perro); marca("animales"); polvo(); marca("personaje y armas"); hud.avance(.48); await get_tree().process_frame
	equipo(d); if not arg.has("nueva") and (arg.is_empty() or arg.has("sigue")): guardado.carga()
	if not guardado.hay: colonia.nueva()
	marca("%d montones" % cosas.L.size()); await cerca(yo.p); marca("lo cercano leído"); pon_zombis(n_zombis); marca("zombies"); aplica(); marca("calidad"); hud.arma(self); marca("pantalla"); hud.velo.move_to_front(); ritmo(.016); marca("armada"); hud.avance(.5, "Preparando los gráficos. Solo la primera vez tarda así."); await Arranque.new(self).prepara(); ritmo(.016); hud.avance(1.0); await get_tree().process_frame; Arranque.anota("jugando"); hud.fin_carga(); misiones.esconde(); listo = true; var inicio: bool = (arg.is_empty() and not Portada.directo) or arg.has("portada"); Portada.directo = false; if inicio: hud.portada.abre(); if cuenta.entro(): hud.registro.al_abrir()
	else: hud.med.visible = medidor; guardado.saluda()
	print("CIUDAD LISTA en ", Time.get_ticks_msec() / 1000.0, " s · ", RenderingServer.get_video_adapter_name(), " · ", RenderingServer.get_current_rendering_method(), " · ", DisplayServer.window_get_size())
	if arg.has("prueba"): empieza_prueba()
	if arg.has("foto"): foto()
func piso_ahi(q: Vector2) -> float: return mundo.piso(q, yo.p.y + .6) # el piso al nivel donde estás
func cara_ahi(q: Vector2) -> Vector3: return mundo.incl(q, piso_ahi(q)).y # hacia dónde mira ese pedazo de suelo
func marca(t: String) -> void: print("CARGA %.1f s: %s" % [Time.get_ticks_msec() / 1000.0, t])
func luz_del_dia() -> void: # el cielo, la neblina y el sol de la tarde
	var w := WorldEnvironment.new(); amb = load("res://mat/cielo.res"); w.environment = amb; add_child(w); var az := deg_to_rad(-65); var el := deg_to_rad(28); add_child(sol); sol.look_at_from_position(Vector3(cos(az) * cos(el), sin(el), sin(az) * cos(el)), Vector3.ZERO); sol.light_color = Color(1, .84, .66); sol.light_energy = 3.2; sol.shadow_normal_bias = 2.0; sol.shadow_bias = .04; sol.sky_mode = DirectionalLight3D.SKY_MODE_LIGHT_ONLY # el cielo es una foto: que cambie el sol no lo obliga a recalcularse
	var cs := Sky.new(); var cm := ShaderMaterial.new(); cm.shader = load("res://sombreado/cielo.gdshader"); cm.set_shader_parameter("foto", load("res://tex/cielo.hdr")); cs.sky_material = cm; cs.radiance_size = Sky.RADIANCE_SIZE_128; amb.sky = cs
func obstaculos(d: Dictionary) -> void:
	var n := 0; var L: Array[PackedFloat32Array] = [d.cajas]
	for e in d.edificios: L.append(e.cajas)
	for c in L: for i in range(0, c.size(), 6):
		mundo.agrega((c[i] + c[i + 1]) * .5, (c[i + 2] + c[i + 3]) * .5, absf(c[i + 1] - c[i]) * .5, absf(c[i + 3] - c[i + 2]) * .5, 0.0, c[i + 5], c[i + 4]); n += 1
		if n % 700 == 0: hud.avance(.18 + .06 * minf(1.0, n / 10000.0)); await get_tree().process_frame
func cerca(p: Vector3, tope := 12.0) -> void: # lee todo lo que hay alrededor antes de enseñarlo
	var k := 0; var t := Time.get_ticks_msec()
	while Time.get_ticks_msec() - t < tope * 1000.0:
		ciudad.paso(p, true); if afuera: afuera.paso(p, Transform3D(cam.basis, p), cam.fov, true)
		k += 1; await get_tree().process_frame
		if k > 4 and ciudad.leyendo() + (afuera.leyendo() if afuera else 0) == 0: break
	ciudad.paso(p, true); if maleza: maleza.paso(p, true)
func equipo(d: Dictionary) -> void: # con qué empiezas y qué hay tirado en la ciudad
	yo.tuyas = {"pistol": true, "rifle": true, "machete": true}; yo.carg = {"pistol": 12, "rifle": 24}; yo.balas = {"pistol": 48, "rifle": 72, "shells": 0, "bolts": 0}; yo.bolsa = {"can": 2, "water": 2, "med": 1, "kit": 1}; yo.arma = "pistol"
	for q in SUELTO: var p := mundo.empuja(Vector2(q[0], q[1]), .45); cosas.pon(Vector3(p.x, mundo.piso(p, .5), p.y), q[2].duplicate(), [{"k": q[3], "d": 100.0, "nueva": true}] if q[3] != "" else [])
	for c in d.cosas: cosas.pon(Vector3(c.x, c.y, c.z), {c.k: 1})
	for e in d.edificios: for c in e.botin: cosas.pon(Vector3(c.x, c.y, c.z), {c.kind: 1})
	for c in afuera.Z.dat.cosas: cosas.pon(Vector3(c[1], c[2], c[3]), {c[0]: 1})
	cosas.siembra = false
func polvo() -> void: # pocas motas: las mueve el procesador para no interrumpir a la tarjeta gráfica
	var g := CPUParticles3D.new(); g.amount = 48; g.lifetime = 9.0; g.preprocess = 9.0; g.local_coords = false; g.emission_shape = CPUParticles3D.EMISSION_SHAPE_BOX; g.emission_box_extents = Vector3(7, 2.4, 5); g.gravity = Vector3(.03, -.02, .02); g.initial_velocity_min = .05; g.initial_velocity_max = .25; g.direction = Vector3(1, .1, .3); g.spread = 60; g.scale_amount_min = .5; g.scale_amount_max = 1.5
	var q := QuadMesh.new(); q.size = Vector2(.014, .014); var s := StandardMaterial3D.new(); s.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; s.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA; s.billboard_mode = BaseMaterial3D.BILLBOARD_PARTICLES; s.albedo_color = Color(1, .9, .74, .38); q.material = s; g.mesh = q; cam.add_child(g); g.position = Vector3(0, 0, -8); g.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
func sitio(lejos: float, a_escondidas := true) -> Vector2: # un lugar libre en la calle alrededor de ti; si se puede, donde no lo veas aparecer
	if alcan.abajo: return alcan.sitio(lejos)
	var P := Vector2(yo.p.x, yo.p.z); var ult := P + Vector2(0, lejos + 20.0)
	for i in 70:
		var p := P + Vector2.from_angle(randf() * TAU) * randf_range(lejos, lejos + 46.0 + 20.0 * fuera); var y := mundo.base(p); if not LIM.grow(-6.0).has_point(p) or Bastion.adentro(p, 2.0) or mundo.cuarto(p, y + .1) or mundo.empuja(p, .5, y).distance_to(p) > .01 or mundo.dentro(Vector3(p.x, y + .8, p.y), .1) or (i < 50 and p.distance_to(refugio) < 46.0) or (colonia and colonia.fuego and colonia.en_plaza(p, 12.0)) or mundo.mojado(Vector3(p.x, y, p.y)): continue
		ult = p; if a_escondidas and i < 40 and a_la_vista(p): continue
		return p
	return ult
func a_la_vista(p: Vector2) -> bool:
	var q := Vector3(p.x, (Alcantarilla.PISO if alcan.abajo else mundo.base(p)) + 1.5, p.y); var v := q - cam.position; if v.normalized().dot(-cam.global_basis.z) < .45: return false
	return mundo.libre(cam.position, q) and mundo.tierra(cam.position, v.normalized(), v.length()) > v.length() - 1.5
func zombis_aqui() -> int: return mini(n_zombis, 8) if alcan.abajo else mini(roundi(n_zombis * (1.0 + .3 * tiempo.agitados()) * afuera.peligro(Vector2(yo.p.x, yo.p.z))), maxi(n_zombis, 24 + 4 * cal.nivel)) # en el campo hay menos; en la base y el hospital, más
# ---------------------------------------------------------------- lo que piden los demás
func aviso(t: String, s := 2.4) -> void: if hud.j: hud.di(t, s)
func usa() -> void:
	if yo.auto: autos.baja(); return
	if rescate.letrero(yo) != "": rescate.usa(yo); return
	if alcan.abajo:
		if cosas.letrero(yo) != "": cosas.usa(yo)
		elif alcan.letrero(yo) != "": alcan.usa(yo)
		elif lugares.letrero(yo) != "": lugares.usa(yo)
		return
	if misiones.letrero(yo) != "": misiones.usa(yo)
	elif cosas.letrero(yo) != "": cosas.usa(yo)
	elif bastion.letrero(yo) != "": bastion.usa(yo)
	elif fauna.letrero(yo) != "": fauna.usa(yo)
	elif lugares.letrero(yo) != "": lugares.usa(yo)
	elif autos.letrero(yo) != "": autos.usa(yo)
	elif alcan.letrero(yo) != "": alcan.usa(yo)
	elif colonia.letrero(yo) != "": colonia.usa(yo)
	else: bebe()
func letrero() -> String:
	if yo.auto: return ""
	if rescate.letrero(yo) != "": return rescate.letrero(yo)
	if alcan.abajo: return ([cosas.letrero(yo), alcan.letrero(yo), lugares.letrero(yo), ""] as Array).filter(func(x): return x != "")[0] if cosas.letrero(yo) + alcan.letrero(yo) + lugares.letrero(yo) != "" else ""
	var t := misiones.letrero(yo); if t == "": t = cosas.letrero(yo)
	if t == "": t = bastion.letrero(yo)
	if t == "": t = fauna.letrero(yo)
	if t == "": t = lugares.letrero(yo)
	if t == "": t = autos.letrero(yo)
	if t == "": t = alcan.letrero(yo)
	if t == "": t = colonia.letrero(yo)
	return t if t != "" else agua_cerca()
func con_perro() -> bool: return perro.hay()
func rescate_va(c: String) -> bool: return rescate.va(c)
func marcas() -> Array: return colonia.marcas() + misiones.marcas() + rescate.marcas() + tienda.marcas() + alcan.salidas() # lo que se señala en los mapas
func agua_cerca() -> String:
	if alcan.abajo: return ""
	for w in afuera.Z.dat.pozos: if Vector2(w[0] - yo.p.x, w[1] - yo.p.z).length_squared() < 4.84: return "Sacar agua del pozo y beber"
	return "Beber agua" if mundo.mojado(yo.p) else ""
func bebe() -> void:
	if agua_cerca() == "" or yo.tarea or not yo.vivo or yo.p.y > yo.suelo + .05: return
	var t := Jugador.Tarea.new(); t.k = "revisa"; t.quieto = true; t.dur = 1.9; t.texto = "Tomando agua"; t.son = [[.6, "bebe"]]; yo.b_apunta = false; yo.b_corre = false; yo.tarea = t
	t.fin = func(): yo.agua = minf(100.0, yo.agua + 35.0); aviso("Bebiste agua  +35 sed")
func pon_zombis(n: int) -> void: n_zombis = n; zombies.pon(n)
func pon_pausa(si: bool) -> void:
	pausado = si; if si and listo: guardado.guarda()
	ambiente.calla(si)
	for p: AudioStreamPlayer in [autos.motor, tiempo.s_lluvia, tiempo.s_noche, alcan.rio]: p.stream_paused = si
	rescate.pausa(si)
func personaje(s: String) -> void:
	if s == yo.sexo: return
	sexo = s; yo.viste(s); colonia.gente.olvida_cuerpos(); ritmo(.016); guarda_ajustes()
func muerte(t: String) -> void:
	await get_tree().create_timer(1.8).timeout; if not yo.vivo: hud.cayo(t)
func revive() -> void: await colonia.despierta()
func repone_dia() -> void: lugares.vuelve(yo.p, .08); cosas.vuelve(yo.p, .08); fauna.vuelve()
# ---------------------------------------------------------------- ajustes
func aplica() -> void: cal.aplica(); amb.adjustment_contrast = 1.16 if filtro else 1.0; amb.adjustment_saturation = .94 if filtro else 1.06; guarda_ajustes()
func pon_volumen() -> void: AudioServer.set_bus_volume_db(0, 5.0 + linear_to_db(maxf(volumen * volumen, .0001))); AudioServer.set_bus_mute(0, volumen <= 0.0)
func lee_ajustes() -> void:
	var c := ConfigFile.new(); if c.load("user://ajustes.cfg") == OK: n_zombis = clampi(int(c.get_value("a", "zombis", 25)), 0, 100); calidad = c.get_value("a", "calidad", "auto"); cal.nivel = clampi(int(c.get_value("a", "nivel", Calidad.INICIO)), 0, Calidad.ESCALONES.size() - 1); sombras = bool(c.get_value("a", "sombras", true)); vibra = bool(c.get_value("a", "vibra", true)); sexo = "f" if c.get_value("a", "sexo", "m") == "f" else "m"; if calidad != "auto" and not Calidad.FIJA.has(calidad): calidad = "auto"
	sens = clampf(float(c.get_value("a", "sens", 1.0)), .4, 2.0); volumen = clampf(float(c.get_value("a", "volumen", 1.0)), 0.0, 1.0); filtro = bool(c.get_value("a", "filtro", true)); medidor = bool(c.get_value("a", "medidor", true)); idioma = str(c.get_value("a", "idioma", "")); if not idioma in ["es", "en"]: idioma = Idioma.de_la_tablet() if arg.is_empty() else "es"
	if arg.has("idioma"): idioma = arg.idioma
	if arg.has("zombis"): n_zombis = int(arg.zombis)
	if arg.has("calidad"): calidad = arg.calidad
	if arg.has("sombras"): sombras = arg.sombras == "1"
	if arg.has("sexo"): sexo = arg.sexo
func guarda_ajustes() -> void:
	if prueba or arg.size() > 0: return
	var c := ConfigFile.new(); for q in [["zombis", n_zombis], ["calidad", calidad], ["nivel", cal.nivel], ["sombras", sombras], ["vibra", vibra], ["sexo", sexo], ["sens", sens], ["volumen", volumen], ["filtro", filtro], ["medidor", medidor], ["idioma", idioma]]: c.set_value("a", q[0], q[1])
	c.save("user://ajustes.cfg")
# ---------------------------------------------------------------- cada cuadro
func _process(dt: float) -> void:
	if not listo: return
	var u := Time.get_ticks_usec(); var real := (u - reloj) / 1e6 if reloj > 0 else dt; reloj = u # el motor recorta los cuadros lentos: para medir se usa el reloj
	cuadro += 1; hud.mide(real); if not pausado: cal.mide(real)
	if cuadro == 6: marca("seis cuadros")
	if pausado:
		if hud.portada.abierta: hud.portada.paso(1.0 / 30 if has_meta("fijo") else minf(dt, .1))
		return
	if prueba: prueba.paso(real)
	ritmo(1.0 / 30 if has_meta("fijo") else minf(dt, .1)) # "fijo": las pruebas del taller avanzan parejo
func ritmo(d: float) -> void:
	if prueba: prueba.camara(cam)
	elif peli: peli.paso(d)
	else:
		var t := Input.get_vector("ui_left", "ui_right", "ui_up", "ui_down"); yo.palanca = t if t != Vector2.ZERO else hud.palanca; yo.mirada += hud.mirada; hud.mirada = Vector2.ZERO
		yo.paso(d); alcan.paso(d); autos.paso(d); yo.camara(cam, d); yo.combate(d); al_campo(d); tiempo.paso(d); ambiente.paso(d); colonia.paso(d); misiones.paso(d); rescate.paso(d); guardado.paso(d)
	zombies.paso(d); if not alcan.abajo and not peli: bastion.paso(d); saq.paso(d); fauna.paso(d)
	if not peli: perro.paso(d); tienda.paso(d)
	efec.paso(d); Paleta.una.sube(); Esqueleto.sube(); ciudad.arde(cuadro)
	if not prueba and not peli and hud.j: hud.paso(d)
func al_campo(d: float) -> void: # lo cercano, la neblina, el nombre del lugar y las orillas del mundo
	cosas.paso(yo.p); if alcan.abajo: zona = "Alcantarilla"; return
	var q := Vector2(yo.p.x, yo.p.z); var l := maxf(absf(q.x), absf(q.y)); afuera.paso(yo.p, cam.global_transform, cam.fov); orilla -= d
	if l < 640.0: ciudad.paso(yo.p); maleza.paso(yo.p)
	var f := clampf((l - 340.0) / 240.0, 0.0, 1.0); if absf(f - fuera) > .004 or (f != fuera and f in [0.0, 1.0]): fuera = f; cam.far = lerpf(700.0, 1600.0, f)
	if orilla <= 0.0 and not LIM.grow(-1.0).has_point(q): orilla = 20.0; aviso("Hasta aquí llega el mundo.", 4.0)
	zona_t -= d
	if zona_t <= 0.0:
		zona_t = .8; var n := afuera.nombre(q)
		if n != zona and hud.t_toast <= 0.0: var antes := zona; zona = n; if antes != "": aviso(n, 2.6)
func empieza_prueba() -> void: pausado = false; prueba = Prueba.new(); prueba.empieza(self)
func fin_prueba(r: Array) -> void: prueba = null; cam.fov = 62; aplica(); hud.resultado(r, self)
func _notification(w: int) -> void:
	if w == NOTIFICATION_WM_GO_BACK_REQUEST:
		if peli: peli.salta(); return
		if hud and hud.j and hud.cierra_algo(): return
		if listo and not hud.portada.abierta: guardado.guarda(); hud.pausa(true)
		else: get_tree().quit()
	elif w == NOTIFICATION_APPLICATION_PAUSED and listo: Arranque.anota("bien"); guardado.guarda(); cuenta.sube()
	elif w == NOTIFICATION_APPLICATION_RESUMED and listo: Arranque.anota("jugando"); tienda.regalo()
func _exit_tree() -> void: # al cerrar en Android termina el proceso de una vez: si no, abrirla enseguida enciende el motor dos veces y se cae
	if listo: Arranque.anota("bien"); guardado.guarda()
	if OS.get_name() == "Android": OS.kill(OS.get_process_id())
func ve(x: float, z: float, giro: float, incl: float, y := -99.0) -> void: # pone al personaje en un lugar, para las fotos
	yo.p = Vector3(x, mundo.piso(Vector2(x, z), y if y > -98.0 else mundo.base(Vector2(x, z)) + .6), z); yo.cy = deg_to_rad(giro); yo.cp = deg_to_rad(incl); yo.rumbo = PI + yo.cy; yo.vel = Vector2.ZERO; yo.camd = 3.3; yo.alza = yo.p.y
func toma(f: String) -> void: await RenderingServer.frame_post_draw; get_viewport().get_texture().get_image().save_png(f); print("foto ", f.get_file(), " dibujos ", RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_DRAW_CALLS_IN_FRAME), " tri ", RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_PRIMITIVES_IN_FRAME), " cuadros ", cuadro, " pos ", yo.p)
func foto() -> void: # solo para mis revisiones
	if arg.has("serie"): # varias fotos en una corrida: nombre,x,z,giro,inclinación;...
		for q in arg.serie.split(";"):
			var v: PackedStringArray = q.split(","); ve(float(v[1]), float(v[2]), float(v[3]), float(v[4]), float(v[5]) if v.size() > 5 else -99.0); await cerca(yo.p)
			for k in 6: await RenderingServer.frame_post_draw
			await toma("%s_%s.png" % [arg.foto, v[0]])
		get_tree().quit(); return
	if arg.has("x"): await cerca(Vector3(float(arg.x), 0, float(arg.z))); ve(float(arg.x), float(arg.z), float(arg.get("g", "0")), float(arg.get("p", "-6")), float(arg.get("y", "-99")))
	if arg.has("arma"): yo.tuyas[arg.arma] = true; yo.carg[arg.arma] = Armas.W[arg.arma].get("cargador", 0); yo.arma = arg.arma
	if arg.has("anda"): hud.palanca = Vector2(0, -1); yo.b_corre = arg.anda == "2"
	if arg.has("apunta"): yo.b_apunta = true
	if arg.has("fuego"): yo.b_fuego = true
	if arg.has("panel"): hud.pausa(true)
	if arg.has("inv"): hud.inventario(true)
	await get_tree().create_timer(float(arg.get("t", "3"))).timeout; await toma(arg.foto); get_tree().quit()
