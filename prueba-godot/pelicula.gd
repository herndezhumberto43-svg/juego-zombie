class_name Pelicula extends Node
# La escena final: el helicóptero despega sobre la horda, cruza la ciudad, pasa la embotelladora donde empezó todo, un infectado se cuelga del patín y llega al mar.
# La música y la voz del piloto vienen en un solo audio (el del juego original); aquí van el recorrido, las tomas y los subtítulos.
const DICE := [[1.0, 6.1, "¡Suban, rápido! ¡Cierren la puerta! Agárrense de lo que puedan. ¡Despegamos!"],
	[13.0, 10.6, "Aquí Ramírez, de Base Norte. Respiren. Ya pasó lo peor.|Durante semanas creímos que en esta ciudad no quedaba nadie. Ustedes aguantaron más que el ejército."],
	[26.0, 12.8, "Miren la embotelladora junto al río. Ahí empezó todo.|Un aditivo experimental en una bebida de energía, Chispa Verde. Prometía quitar el sueño.|Dañaba el cerebro… y no dejaba morir al cuerpo."],
	[41.0, 5.5, "¡Impacto en el patín! ¡Tenemos uno colgado! ¡Sosténganse, voy a girar!"], [48.0, 4.1, "Se soltó. Seguimos estables. No miren hacia abajo."],
	[54.5, 16.7, "Base Norte no está en el norte. Está en una plataforma, mar adentro.|La doctora Salgado, la química de la embotelladora, escapó con las muestras del lote cero.|Descubrió que el agua de mar frena el virus, y con eso hizo una vacuna. Ya la probamos. Funciona."],
	[74.0, 6.9, "Ya no solo estamos sobreviviendo. Ahora vamos a recuperar lo que es nuestro.|Siguiente parada: la plataforma."]]
const APAGA := 112.0; const FIN := 116.0; const TOMAS := [8.0, 14.0, 23.0, 30.0, 40.0, 47.5, 51.0, 63.0, 76.0] # a qué segundo cambia la cámara
const VA := [[12.5, 505, -680, 24], [23.5, 190, -230, 74], [30.5, 540, -130, 68], [37.5, 950, -165, 56], [40.5, 1120, -140, 48], [50, 1700, -90, 56], [63, 2500, -10, 46], [74, 2960, 25, 34], [92, 3480, 90, 44], [122, 4330, 200, 62]] # por dónde pasa: [segundo, x, z, altura]
var j: Node3D; var R: Rescate; var H: Heli; var t := 0.0; var K: Array[Vector4] = []; var giro := 0.0; var ladeo := 0.0; var toma := -1; var ojo := Vector3.ZERO; var mira := Vector3.ZERO; var fija := Vector3.ZERO; var sub := []; var va := -2; var saltada := false; var apaga := false; var acabo := false; var min0 := 0.0; var de := Vector3.ZERO
var tope_x := 880.0; var sale := 0.0; var z: Zombies.Zombi = null; var z_v := Vector3.ZERO; var z_fuera := false; var z_hecho := false; var antes := {}; var ui: Hud; var c := Control.new(); var barras: Array[ColorRect] = []; var letra: Label; var b_salta: Interfaz.Boton; var fin: Panel
func _init(juego: Node3D, r: Rescate) -> void:
	j = juego; R = r; ui = j.hud
	for l: Array in DICE: # cada frase con su tiempo, repartido según su largo
		var P := (l[2] as String).split("|"); var tot := 0; for p in P: tot += p.length()
		var a: float = l[0]; for p in P: var d: float = l[1] * p.length() / tot; sub.append([a, a + d + .25, p]); a += d
func empieza() -> void:
	H = R.heli; var h0 := H.position; K.assign([Vector4(0, h0.x, h0.y, h0.z), Vector4(8, h0.x, h0.y, h0.z)]); for q: Array in VA: K.append(Vector4(q[0], q[1], maxf(0.0, j.mundo.base(Vector2(q[1], q[2]))) + q[3], q[2]))
	giro = H.rotation.y; de = j.yo.p; min0 = j.tiempo.min_; antes = {"fijo": j.tiempo.fijo, "cy": j.yo.cy}; j.tiempo.fijo = true; j.tiempo.llueve = 0.0; j.yo.visible = false; j.yo.inmune = 999.0; j.yo.b_fuego = false; j.yo.b_apunta = false; j.perro.visible = false; _motas(false); j.hud.modo_prueba(true); R.suena("final"); _pantalla()
func _motas(si: bool) -> void: # el polvo del aire va pegado a la cámara: con el acercamiento del final se vería enorme
	for o in j.cam.get_children(): if o is CPUParticles3D: o.visible = si
func _pantalla() -> void:
	c.set_anchors_preset(Control.PRESET_FULL_RECT); c.mouse_filter = Control.MOUSE_FILTER_IGNORE; ui.raiz.add_child(c); var v := ui.raiz.size; var a := roundf(v.y * .095); var tb := create_tween().set_parallel().set_trans(Tween.TRANS_QUINT).set_ease(Tween.EASE_OUT)
	for i in 2: var q := ColorRect.new(); q.color = Color.BLACK; q.size = Vector2(v.x, a); q.position.y = -a if i == 0 else v.y; q.mouse_filter = Control.MOUSE_FILTER_IGNORE; c.add_child(q); barras.append(q); tb.tween_property(q, "position:y", 0.0 if i == 0 else v.y - a, .6)
	tope_x = minf(880.0, v.x - 80.0); letra = ui.texto(c, "", 0, 0, 21, false, Interfaz.HUESO, tope_x); letra.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER; letra.add_theme_color_override("font_outline_color", Color(0, 0, 0, .75)); letra.add_theme_constant_override("outline_size", 7); letra.modulate.a = 0.0
	b_salta = ui.boton(c, "Saltar", Rect2(v.x - 126, 12 + a, 110, 44), salta); b_salta.visible = false
func salta() -> void:
	if apaga: return
	t = maxf(t, APAGA); saltada = true; R.calla(1.4)
func punto(u: float) -> Vector3: # curva que pasa por todos los puntos sin cambiar de golpe la velocidad
	var i := 1; while i < K.size() - 2 and u > K[i + 1].x: i += 1
	var b := K[i]; var d := K[i + 1]; var a := K[i - 1]; var e := K[mini(K.size() - 1, i + 2)]; u = clampf(u, b.x, d.x); var h := d.x - b.x; var s := (u - b.x) / h; var pa := Vector3(a.y, a.z, a.w); var pb := Vector3(b.y, b.z, b.w); var pd := Vector3(d.y, d.z, d.w); var pe := Vector3(e.y, e.z, e.w)
	var vb := Vector3.ZERO if pa == pb else ((pb - pa) / (b.x - a.x) * h + (pd - pb) / h * (b.x - a.x)) / (d.x - a.x); var vd := (pd - pb) / h if e == d else ((pd - pb) / h * (e.x - d.x) + (pe - pd) / (e.x - d.x) * h) / (e.x - b.x)
	var s2 := s * s; var s3 := s2 * s; return pb * (2.0 * s3 - 3.0 * s2 + 1.0) + vb * h * (s3 - 2.0 * s2 + s) + pd * (3.0 * s2 - 2.0 * s3) + vd * h * (s3 - s2)
func paso(dt: float) -> void:
	if acabo: return
	t += dt
	if R.mus.playing and not saltada and not j.has_meta("fijo"): var mt := R.mus.get_playback_position() + AudioServer.get_time_since_last_mix(); t = mt if absf(mt - t) > .4 else t + (mt - t) * minf(1.0, dt * 2.0) # la imagen sigue a la voz
	# ---- el helicóptero
	var p := punto(t); var vel := (punto(t + .25) - p) * 4.0; var sp := Vector2(vel.x, vel.z).length(); if t < 8.0: p.y += sin(t * 9.0) * .018 * minf(1.0, t / 3.0)
	H.position = p; if sp > 2.0: var d := angle_difference(giro, atan2(-vel.z, vel.x)); giro += d * (1.0 - exp(-2.2 * dt)); ladeo = Esqueleto.damp(ladeo, clampf(d * 1.4, -.5, .5), 3.0, dt)
	var al := ladeo; if t > 46.3 and t < 49.5: al += sin((t - 46.3) / 3.2 * PI) * .75 # el giro brusco para soltarlo
	H.basis = Basis(Vector3.UP, giro) * Basis(Vector3.RIGHT, al) * Basis(Vector3.BACK, -minf(.20, sp * .0032)); H.paso(dt, j.cam.global_position); R._humea(dt)
	var f := Vector3(cos(giro), 0, -sin(giro)); var l := Vector3(sin(giro), 0, cos(giro)); var base: float = j.mundo.base(Vector2(p.x, p.z))
	R.motor.volume_db = -19.0; if not R.motor.playing: R.motor.play()
	_colgado(dt, p, l, vel); _horda(dt, p, f, l); _camara(dt, p, f, l)
	# ---- el mundo de abajo
	if toma == 9: base = j.mundo.base(Vector2(fija.x, fija.z)); p = fija # al final el mundo se queda donde está la cámara
	j.yo.p = Vector3(p.x, base, p.z); j.yo.suelo = base; var q := maxf(absf(p.x), absf(p.z)); j.fuera = clampf((q - 340.0) / 240.0, 0.0, 1.0); j.cam.far = lerpf(700.0, 1600.0, maxf(j.fuera, clampf((t - 8.0) / 3.0, 0.0, 1.0))); j.afuera.paso(j.yo.p, j.cam.global_transform, j.cam.fov)
	if q < 640.0: j.ciudad.paso(j.yo.p)
	var fin_h := maxf(min0, floorf(min0 / 1440.0) * 1440.0 + 16.4 * 60.0); j.tiempo.min_ = lerpf(min0, fin_h, smoothstep(10.0, 85.0, t)); j.tiempo.paso(dt) # la tarde cae durante el vuelo
	# ---- subtítulos, apagón y final
	var s := -1; for i in sub.size(): if t >= sub[i][0] and t < sub[i][1]: s = i; break
	if s != va:
		va = s; var tb := create_tween()
		if s < 0: tb.tween_property(letra, "modulate:a", 0.0, .15)
		else: ui.dice(letra, sub[s][2]); var an := ui.f5.get_string_size(letra.text, HORIZONTAL_ALIGNMENT_LEFT, -1, 21).x + 8.0; letra.custom_minimum_size.x = an if an < tope_x else minf(tope_x, an * .5 + 70.0); letra.size = Vector2(letra.custom_minimum_size.x, 0); var alto := ui.f5.get_multiline_string_size(letra.text, HORIZONTAL_ALIGNMENT_CENTER, letra.size.x, 21).y; letra.position = Vector2((ui.raiz.size.x - letra.size.x) * .5, barras[1].position.y - alto - 20.0 if barras[1].position.y < ui.raiz.size.y - 4.0 else ui.raiz.size.y * .905 - alto - 20.0); tb.tween_property(letra, "modulate:a", 1.0, .2)
	if t > 2.5 and not b_salta.visible and not apaga: b_salta.visible = true
	if t >= APAGA and not apaga: apaga = true; b_salta.visible = false; ui.negro.visible = true; ui.negro.move_to_front(); create_tween().tween_property(ui.negro, "modulate:a", 1.0, 1.5)
	if t >= (APAGA + 1.8 if saltada else FIN): acabo = true; _regresa()
func _camara(dt: float, p: Vector3, f: Vector3, l: Vector3) -> void:
	var n := 0; while n < TOMAS.size() and t >= TOMAS[n]: n += 1
	var P := Vector3.ZERO; var L := Vector3.ZERO; var U := Vector3.UP; var corte := n != toma; toma = n; var h0 := Vector3(K[0].y, K[0].z, K[0].w)
	match n:
		0: P = h0 + Basis(U, giro) * Vector3(-9, 0, 15) + U * 1.4 + f * t * .35; L = p + U * 2.2
		1:
			if corte: var d := Vector3(190.0 - h0.x, 0, -230.0 - h0.z).normalized(); fija = h0 - d * 30.0 + Vector3(-d.z, 0, d.x) * 16.0; fija.y = j.mundo.base(Vector2(fija.x, fija.z)) + 1.7
			P = fija; L = p + U * 1.5
		2: P = p - f * 26.0 + U * 8.0 + l * 7.0; L = p + f * 25.0
		3: P = p + l * 34.0 + U * 14.0 + f * (-12.0 + (t - 23.0) * 2.0); L = p - U * 9.0 + f * 10.0
		4: P = p - f * 24.0 + U * 7.0; L = p + f * 90.0 - U * 45.0
		5: P = p + l * 8.5 - U * 1.2 - f * 3.5; L = p + l * 1.2 - U * 1.0
		6: P = p + l * 2.6 + U * .6; L = z.c.position if z else p - U * 30.0
		7: P = p + l * 30.0 - f * 18.0 + U * 4.0; L = p + f * 30.0
		8: P = p - f * 30.0 + U * 11.0 - l * 4.0; L = p + f * 45.0 - U * 6.0
		9:
			if corte: fija = p - f * 30.0 + U * 3.0 - l * 4.0
			P = fija; L = p - U * 2.0
	if corte or n < 2: ojo = P; mira = L
	else: var k := 1.0 - exp(-(2.0 if n == 9 else 6.0) * dt); ojo = ojo.lerp(P, k); mira = mira.lerp(L, k)
	ojo.y = maxf(ojo.y, j.mundo.base(Vector2(ojo.x, ojo.z)) + 1.0); j.cam.look_at_from_position(ojo, mira); var fv := 62.0
	if n == 9: fv = clampf(rad_to_deg(2.0 * atan((34.0 + (t - 76.0) * 7.0) * .5 / maxf(1.0, ojo.distance_to(p)))), 20.0, 62.0) # al final se queda quieta y lo ve hacerse chico
	j.cam.fov = Esqueleto.damp(j.cam.fov, fv, 3.0, dt) if n == 9 and not corte else fv
func _colgado(dt: float, p: Vector3, l: Vector3, vel: Vector3) -> void: # el que se agarró del patín
	if t > 39.6 and z == null and not z_hecho and t < 58.0: z = j.zombies.crea(Vector2(p.x, p.z)); j.zombies.zs.erase(z); z.c.a = "corre"; z.c.b = "ataca"; z.c.tb = .42; z.c.w = .62
	if z == null: return
	z.c.t += dt * 1.7; z.c.tb = .42 + .05 * sin(t * 9.0); z.c.escribe()
	if not z_fuera:
		var a := H.to_global(Vector3(.3, .12, 1.15)); z.c.position = a - Vector3(0, 1.42, 0) + l * .22; z.c.rotation = Vector3(-.10 + sin(t * 7.0) * .10, atan2(-l.x, -l.z), sin(t * 5.0) * .10); if t > 47.6: z_fuera = true; z_v = l * 9.0 + Vector3(vel.x * .6, 2.0, vel.z * .6)
	else:
		z_v.y -= 9.8 * dt; z.c.position += z_v * dt; z.c.rotation += Vector3(3.0, 0, 2.0) * dt; if z.c.position.y < j.mundo.base(Vector2(z.c.position.x, z.c.position.z)) - 2.0 or t > 58.0: z.c.queue_free(); z = null; z_hecho = true
func _horda(dt: float, p: Vector3, f: Vector3, l: Vector3) -> void: # corren hacia la sombra del helicóptero: los que quedan atrás vuelven a aparecer adelante
	sale -= dt; if sale > 0.0 or t < 12.0 or t > 64.0: return
	sale = .12; var Z: Zombies = j.zombies; var q := Vector2(p.x, p.z); var a: Zombies.Zombi = null; var fr := Vector2(f.x, f.z); var la := Vector2(l.x, l.z)
	if Z.zs.size() < mini(26, 14 + 4 * j.cal.nivel): a = Z.crea(q + fr * 60.0)
	else: for o in Z.zs: if (o.p - q).dot(fr) < -25.0: a = o; break
	if a == null: return
	for i in 6: var s := q + fr * randf_range(35, 125) + la * randf_range(-50, 50); var y: float = j.mundo.base(s); if j.mundo.empuja(s, .5, y).distance_to(s) < .01 and not j.mundo.mojado(Vector3(s.x, y, s.y)): a.p = s; a.y = y; a.sigue = true; a.corre = true; a.horda = true; a.nav = null; a.sube = null; break
func _regresa() -> void: # de vuelta a la pista, con la pantalla apagada, y el resumen
	ui.negro.modulate.a = 1.0; c.visible = false; if z: z.c.queue_free(); z = null
	for o: Zombies.Zombi in j.zombies.zs.duplicate(): if o.horda: j.zombies.quita(o)
	R.limpia(); R.calla(1.5); j.yo.p = de; j.yo.lleva_a(de); j.yo.cy = antes.cy; j.tiempo.fijo = antes.fijo; j.fuera = -1.0; j.cam.fov = 62.0; await j.cerca(de); j.yo.visible = true; j.yo.inmune = 8.0; j.perro.visible = true; _motas(true); j.al_campo(0.0); j.yo.camara(j.cam, .1); ui.borra_botones(c); c.queue_free(); j.hud.modo_prueba(false); j.peli = null; j.pon_pausa(true); _resumen()
func _resumen() -> void:
	var d: int = j.tiempo.n_dia(); var b: int = j.yo.bajas; var n: int = j.colonia.gente.casa().size(); var w := 560.0; fin = ui.caja(w, 380); ui.texto(fin, "Te rescataron", 30, 24, 30, true)
	var s := "Sobreviviste %d %s y eliminaste a %d %s. " % [d, "día" if d == 1 else "días", b, "infectado" if b == 1 else "infectados"] + ("El helicóptero pasó por la plaza y recogió a %s de tu refugio. Nadie se quedó atrás." % ("la persona" if n == 1 else "las %d personas" % n) if n > 0 else "Te fuiste sin compañía. La plaza queda vacía, con la fogata apagada.") + "\n\nEn Base Norte hay muros, agua y gente. Por primera vez en mucho tiempo, duermes sin miedo."
	ui.texto(fin, s, 30, 78, 17, false, Interfaz.HUESO, w - 60.0); var y := 78.0 + ui.f5.get_multiline_string_size(Idioma.t(s), HORIZONTAL_ALIGNMENT_LEFT, w - 60.0, 17).y + 26.0; ui.boton(fin, "Seguir explorando", Rect2(30, y, 220, 50), cierra).activo = true; fin.size.y = y + 74.0; fin.position = ((ui.raiz.size - fin.size) * .5).round(); fin.move_to_front(); ui.anima(fin, true)
func cierra() -> void:
	ui.anima(fin, false); j.pon_pausa(false); var tb := create_tween(); tb.tween_property(ui.negro, "modulate:a", 0.0, .7); tb.tween_callback(func(): ui.negro.visible = false; ui.paneles.erase(fin); ui.borra_botones(fin); fin.queue_free(); queue_free()); j.guardado.cuando = 0; j.guardado.guarda()
