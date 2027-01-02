class_name Registro
# Crear cuenta, entrar y borrar la cuenta: una sola ventana, arriba de la pantalla para que el teclado no la tape.
const W := 800.0; const H := 330.0
var ui: Hud; var p: Panel; var hoja := Control.new(); var modo := "crea"; var campos := {}; var nota: Label; var manda: Interfaz.Boton; var acepta := false; var ocupado := false; var de: Panel; var tw: Tween; var sube := false; var valor := {}
func arma(h: Hud) -> void: ui = h; p = ui.caja(W, H); hoja.mouse_filter = Control.MOUSE_FILTER_IGNORE; p.add_child(hoja)
func C() -> Cuenta: return ui.j.cuenta
func abre(m: String) -> void:
	modo = m; ui.suelta_todo(); de = ui.de_arriba() if ui.de_arriba() != ui.portada.p else null; if de: ui.anima(de, false)
	valor = {"correo": valor.get("correo", "")}; acepta = false; pinta(); p.position = _sitio(0.0); ui.anima(p, true)
func atras() -> void:
	if modo == "lee": modo = "crea"; pinta()
	else: cierra()
func cierra() -> void: # lo escrito se olvida; la contraseña nunca se guarda
	if ocupado: return
	_suelta(); valor.erase("pase"); ui.anima(p, false); if de: ui.anima(de, true); if de == ui.ajustes.p: ui.ajustes.pon(ui.ajustes.cual)
	de = null
func _suelta() -> void: for c: LineEdit in campos.values(): if c.has_focus(): c.release_focus()
func _sitio(tec: float) -> Vector2: var v := ui.raiz.size; return Vector2((v.x - W) * .5, maxf(8.0, (v.y - H) * .5 if tec <= 0.0 else minf((v.y - H) * .5, v.y - tec - H - 10.0))).round()
func paso() -> void: # al salir el teclado, la ventana se sube
	if not ui.abierta(p): return
	var k := DisplayServer.virtual_keyboard_get_height() * ui.raiz.size.y / maxf(1.0, DisplayServer.window_get_size().y); if DisplayServer.has_feature(DisplayServer.FEATURE_VIRTUAL_KEYBOARD) == false: k = 0.0
	if (k > 0.0) == sube: return
	sube = k > 0.0; if tw: tw.kill()
	tw = ui.create_tween(); tw.set_trans(Tween.TRANS_QUINT).set_ease(Tween.EASE_OUT).tween_property(p, "position", _sitio(k), .25)
func _campo(k: String, t: String, r: Rect2, sigue: String) -> LineEdit:
	var c := LineEdit.new(); c.position = r.position; c.size = r.size; c.placeholder_text = Idioma.t(t); c.text = valor.get(k, ""); c.caret_blink = true; c.add_theme_font_override("font", ui.f5); c.add_theme_font_size_override("font_size", 18); c.add_theme_color_override("font_color", Interfaz.HUESO); c.add_theme_color_override("font_placeholder_color", Color(Interfaz.HUESO, .45)); c.add_theme_color_override("caret_color", Interfaz.HUESO)
	for q in [["normal", .2], ["focus", .85]]: var s := ui.caja_de(Color(Interfaz.HUESO, .07 if q[0] == "normal" else .0), 10, Color(Interfaz.HUESO, q[1])).duplicate() as StyleBoxFlat; s.content_margin_left = 16; s.content_margin_right = 16; c.add_theme_stylebox_override(q[0], s)
	c.max_length = {"nombre": 16, "correo": 120, "pase": 128}[k]; c.virtual_keyboard_type = {"nombre": LineEdit.KEYBOARD_TYPE_DEFAULT, "correo": LineEdit.KEYBOARD_TYPE_EMAIL_ADDRESS, "pase": LineEdit.KEYBOARD_TYPE_PASSWORD}[k]; c.secret = k == "pase"
	c.text_changed.connect(func(x): valor[k] = x; _dice("")); c.text_submitted.connect(_sigue.bind(sigue)); hoja.add_child(c); campos[k] = c; return c
func _sigue(_x: String, k: String) -> void: # la tecla de aceptar pasa al siguiente renglón y en el último envía
	if campos.has(k): campos[k].grab_focus(); campos[k].edit()
	else: _manda()
func pinta() -> void:
	_suelta(); ui.borra_botones(hoja); campos = {}; if modo == "lee": _lee(); return
	var c := C(); var borra := modo == "borra"; ui.texto(hoja, {"crea": "Crear cuenta", "entra": "Entrar", "borra": "Borrar tu cuenta"}[modo], 28, 20, 25, true); ui.boton(hoja, "Cancelar", Rect2(W - 156, 18, 128, 44), cierra).sec = true
	var y := 84.0; var a := 380.0; if modo == "crea": _campo("nombre", "Nombre de jugador", Rect2(28, y, a, 50), "correo"); y += 60.0
	if not borra: _campo("correo", "Correo", Rect2(28, y, a, 50), "pase"); y += 60.0
	var x := _campo("pase", "Contraseña", Rect2(28, y, a - 82, 50), ""); var ojo := ui.boton(hoja, "Ver", Rect2(28 + a - 74, y, 74, 50), Callable()); ojo.sec = true; ojo.tam = 15; ojo.accion = func(): x.secret = not x.secret; ojo.texto = "Ver" if x.secret else "Tapar"; ojo.queue_redraw()
	y += 62.0; nota = ui.texto(hoja, "La contraseña: al menos 8 caracteres, con letras y números." if modo == "crea" else "", 28, y, 15, false, Color(Interfaz.HUESO, .6), a); var d := a + 62.0; var b := W - d - 28.0
	if modo == "crea":
		var q := ui.boton(hoja, "", Rect2(d, 84, b, 74), Callable()); q.pinta = _casilla; q.hondo = .99; q.accion = func(): acepta = not acepta; q.queue_redraw(); _dice("")
		var l := ui.boton(hoja, "Leerlos", Rect2(d + 42, 148, 110, 40), func(): modo = "lee"; pinta()); l.sec = true; l.tam = 15
	elif borra: ui.texto(hoja, "Se borran tu cuenta, tu nombre de jugador y tus partidas de la nube, también la del juego anterior. No se puede deshacer. La partida de este aparato se queda aquí.", d, 84, 16, false, Color(Interfaz.HUESO, .85), b)
	else: ui.texto(hoja, "Tu partida vuelve sola al entrar con tu correo.", d, 84, 16, false, Color(Interfaz.HUESO, .85), b); ui.boton(hoja, "Olvidé mi contraseña", Rect2(d, 142, b, 44), _olvido).sec = true
	manda = ui.boton(hoja, {"crea": "Crear cuenta", "entra": "Entrar", "borra": "Borrar mi cuenta"}[modo], Rect2(d, 206, b, 54), _manda); manda.activo = not borra
	if not borra: var o := ui.boton(hoja, "Ya tengo cuenta" if modo == "crea" else "No tengo cuenta", Rect2(d, 268, b, 40), func(): if not ocupado: modo = "entra" if modo == "crea" else "crea"; pinta()); o.grupo = true; o.tam = 16
	if modo == "entra" and c.falta() > 0: _dice("TOO_MANY_ATTEMPTS_TRY_LATER")
func _lee() -> void: # lo que se acepta al crear la cuenta
	ui.texto(hoja, "Términos y privacidad", 28, 20, 25, true); ui.boton(hoja, "Volver", Rect2(W - 156, 18, 128, 44), func(): modo = "crea"; pinta()).activo = true; var y := 78.0
	for q: Array in [Ajustes.LEGAL[0], Ajustes.PRIV_C]: ui.texto(hoja, q[0], 28, y, 16, true); var l := ui.texto(hoja, q[1], 28, y + 24, 15, false, Color(Interfaz.HUESO, .85), W - 56); y += 24.0 + ui.f5.get_multiline_string_size(l.text, HORIZONTAL_ALIGNMENT_LEFT, W - 56, 15).y + 14.0
func _casilla(b: Interfaz.Boton) -> void:
	b.draw_style_box(ui.caja_de(Interfaz.HUESO if acepta else Color(Interfaz.HUESO, .07), 7, Color(Interfaz.HUESO, .6), 1), Rect2(0, 10, 28, 28)); if acepta: b.draw_polyline([Vector2(7, 24), Vector2(12, 30), Vector2(21, 18)], Interfaz.TINTA, 3.0, true)
	var t := ["Tengo 16 años o más y acepto", "los términos y la privacidad"]; for i in 2: b.draw_string(ui.f5, Vector2(42, 22 + i * 22), Idioma.t(t[i]), HORIZONTAL_ALIGNMENT_LEFT, -1, 16, Interfaz.HUESO)
func _dice(e: String, bien := false) -> void: if is_instance_valid(nota): ui.dice(nota, e if bien else Cuenta.dice(e)); nota.add_theme_color_override("font_color", Color(.62, .86, .6) if bien else Color(1, .62, .55))
func _espera(si: bool) -> void: ocupado = si; if is_instance_valid(manda): manda.nada = si; manda.texto = "Un momento…" if si else {"crea": "Crear cuenta", "entra": "Entrar", "borra": "Borrar mi cuenta"}[modo]; manda.queue_redraw()
func _olvido() -> void:
	if ocupado: return
	_suelta(); _espera(true); var e: String = await C().olvido(valor.get("correo", "")); _espera(false); _dice("Si ese correo tiene cuenta, te llegará un mensaje para cambiar la contraseña. Revisa también el correo no deseado." if e == "" else e, e == "")
func _manda() -> void:
	if ocupado: return
	_suelta(); if modo == "crea" and not acepta: ui.dice(nota, "Marca la casilla para crear tu cuenta."); nota.add_theme_color_override("font_color", Color(1, .62, .55)); return
	_espera(true); var c := C(); var co: String = valor.get("correo", ""); var pa: String = valor.get("pase", ""); var e := ""
	if modo == "crea": e = await c.crea(co, pa, valor.get("nombre", ""))
	elif modo == "entra": e = await c.entra(co, pa)
	else: e = await c.borra(pa)
	_espera(false); if e != "": _dice(e); return
	var era := modo; cierra(); ui.j.aviso({"crea": "Cuenta creada. Tu partida ya se guarda en la nube.", "entra": "Hola, %s." % c.nombre, "borra": "Tu cuenta se borró."}[era], 4.0)
	if era != "borra": atiende(await c.revisa())
func al_abrir() -> void: atiende(await C().revisa()) # con la pantalla de inicio puesta
# ---------------------------------------------------------------- cuando la nube y el aparato no tienen la misma partida
func atiende(q: String) -> void:
	var c := C(); var G: Guardado = ui.j.guardado; if q == "" or (not ui.portada.abierta and not ui.abierta(ui.ajustes.p)): return # a media partida no se interrumpe: se elige en Ajustes
	var n := c.pide; if q == "baja": c.toma(); return # aquí no hay nada que la nube no tenga ya
	if q == "pasa": ui.pregunta("¿Pasar esta partida a tu cuenta?", "En este aparato hay una partida del día %d que era de otra cuenta." % ui.j.tiempo.n_dia(), "Pasarla", func(): c.marca.uid = c.uid; c.sube(true), "Empezar otra", func(): c.marca.uid = c.uid; G.nueva()); return
	ui.pregunta("Hay dos partidas", "En tu cuenta: día %d, del %s. En este aparato: día %d. La que no elijas queda como respaldo." % [n.dia, Guardado.fecha(n.at), ui.j.tiempo.n_dia()], "La de mi cuenta", c.toma, "La de aquí", c.deja)
