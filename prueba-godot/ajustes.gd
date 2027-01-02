class_name Ajustes
# Ajustes: pestañas a la izquierda y una hoja por tema a la derecha. Se abre desde la pausa y desde el inicio.
const W := 880.0; const H := 560.0; const A := 604.0
const PEST := ["Juego", "Imagen y sonido", "Partida", "Cuenta", "Información"]
const LEGAL := [["Términos", "Juego gratuito de ficción con violencia y sangre, para mayores de 16 años. Último Refugio (código, diseño, personajes y mapa) © 2026, todos los derechos reservados: no se puede copiar, modificar ni volver a publicar, ni completo ni en partes."],
	["Privacidad", "Tu partida y tus ajustes se guardan solo en este aparato. Esta versión no pide datos, no tiene anuncios y no rastrea nada."]]
const PRIV_C := ["Privacidad", "Sin cuenta, todo se guarda solo en este aparato. Con cuenta guardamos tu correo, tu nombre de jugador y tu partida en Firebase (Google), en un espacio que solo tú puedes leer. Tu contraseña la protege Google y el juego nunca la guarda. No hay anuncios ni rastreo, y puedes borrar todo en la pestaña Cuenta."]
var ui: Hud; var p: Panel; var hoja := Control.new(); var tabs: Array[Interfaz.Boton] = []; var cual := 0; var vuelve := false
func arma(h: Hud) -> void:
	ui = h; p = ui.caja(W, H); ui.texto(p, "Ajustes", 26, 18, 25, true); ui.boton(p, "Listo", Rect2(W - 146, 18, 122, 46), func(): ui.cierra_algo()).activo = true; hoja.position = Vector2(246, 84); hoja.mouse_filter = Control.MOUSE_FILTER_IGNORE; p.add_child(hoja)
	var n := 0
	for i in PEST.size():
		var b := ui.boton(p, PEST[i], Rect2(20, 84 + n * 56, 196, 50), func(): pon(i)); b.pinta = _tab; tabs.append(b); if i == 3 and not ui.j.cuenta.hay(): b.visible = false
		else: n += 1
func _tab(b: Interfaz.Boton) -> void:
	if b.activo: b.draw_style_box(ui.caja_de(Interfaz.HUESO, 12, Color(0, 0, 0, 0), 0), Rect2(Vector2.ZERO, b.size))
	b.draw_string(ui.f7, Vector2(16, b.size.y * .5 + 6), Idioma.t(b.texto), HORIZONTAL_ALIGNMENT_LEFT, b.size.x - 24, 17, Interfaz.TINTA if b.activo else Interfaz.HUESO)
func abre(si: bool, i := -1) -> void:
	if si: ui.suelta_todo(); vuelve = ui.abierta(ui.panel); if vuelve: ui.anima(ui.panel, false)
	if si: p.position = ((ui.raiz.size - p.size) * .5).round(); pon(i if i >= 0 else cual)
	else: ui.j.guarda_ajustes()
	ui.anima(p, si); if not si and vuelve: vuelve = false; ui.anima(ui.panel, true) # una ventana a la vez
func pon(i: int) -> void:
	cual = i; for k in tabs.size(): tabs[k].activo = k == i; tabs[k].queue_redraw()
	ui.borra_botones(hoja); [_juego, _imagen, _partida, _cuenta, _info][i].call()
func _fila(y: float, t: String, nota := "") -> Rect2: # el nombre a la izquierda; devuelve dónde va el control
	ui.texto(hoja, t, 0, y + (9 if nota != "" else 20), 17, true, Interfaz.HUESO, 236 if nota != "" else 0); if nota != "": ui.texto(hoja, nota, 0, y + 33, 13, false, Interfaz.GRIS, 236)
	var l := ColorRect.new(); l.color = Color(Interfaz.HUESO, .08); l.position = Vector2(0, y + 65); l.size = Vector2(A, 1); l.mouse_filter = Control.MOUSE_FILTER_IGNORE; hoja.add_child(l); return Rect2(250, y + 8, A - 250, 48)
func _juego() -> void:
	var j := ui.j; var S := func(k: float) -> float: return roundf((.4 + 1.6 * k) * 20.0) / 20.0
	ui.segmento(hoja, _fila(0, "Idioma"), [["Español", "es"], ["English", "en"]], func(): return "en" if Idioma.en else "es", func(v): j.idioma = v; ui.idioma(v); j.guarda_ajustes())
	ui.segmento(hoja, _fila(72, "Personaje"), [["Hombre", "m"], ["Mujer", "f"]], func(): return j.yo.sexo, func(v): j.personaje(v))
	ui.barra_de(hoja, _fila(144, "Velocidad de la cámara", "Qué tanto gira al arrastrar"), (j.sens - .4) / 1.6, func(k): return "%d%%" % roundi(S.call(k) * 100.0), func(k): j.sens = S.call(k))
	ui.segmento(hoja, _fila(216, "Zombies cerca de ti", "Con menos, corre más fluido"), [["0", 0], ["10", 10], ["25", 25], ["50", 50], ["100", 100]], func(): return j.n_zombis, func(v): j.pon_zombis(v); j.guarda_ajustes())
	ui.segmento(hoja, _fila(288, "Vibrar cuando te golpean"), [["Sí", true], ["No", false]], func(): return j.vibra, func(v): j.vibra = v; j.guarda_ajustes())
func _imagen() -> void:
	var j := ui.j; ui.barra_de(hoja, _fila(0, "Volumen"), j.volumen, func(k): return "%d%%" % roundi(k * 100.0), func(k): j.volumen = k; j.pon_volumen())
	ui.segmento(hoja, _fila(72, "Calidad de imagen", "Auto la acomoda sola"), [["Auto", "auto"], ["Baja", "baja"], ["Media", "media"], ["Alta", "alta"]], func(): return j.calidad, func(v): j.calidad = v; j.aplica())
	ui.segmento(hoja, _fila(144, "Sombras"), [["Con sombras", true], ["Sin sombras", false]], func(): return j.sombras, func(v): j.sombras = v; j.aplica())
	ui.segmento(hoja, _fila(216, "Filtro de película", "Más contraste, colores apagados"), [["Sí", true], ["No", false]], func(): return j.filtro, func(v): j.filtro = v; j.aplica())
	ui.segmento(hoja, _fila(288, "Cuadros por segundo", "El número de arriba"), [["Mostrar", true], ["Ocultar", false]], func(): return j.medidor, func(v): j.medidor = v; ui.med.visible = v and not ui.portada.abierta; j.guarda_ajustes())
	var r := _fila(360, "Revisar este aparato", "Dura 40 segundos y sale una tabla"); ui.boton(hoja, "Ver qué le pesa a la tablet", r, _revisa).sec = true
func _revisa() -> void:
	abre(false); if ui.portada.abierta: ui.portada.cierra(); ui.j.guardado.saluda()
	elif ui.abierta(ui.panel): ui.pausa(false)
	ui.j.empieza_prueba()
func _partida() -> void:
	var G: Guardado = ui.j.guardado; var r := _fila(0, "Guardado", "Se guarda solo cada 45 segundos"); var b := ui.boton(hoja, "Guardar ahora", r, Callable()); b.sec = true; b.nada = not G.hay
	b.accion = func(): b.texto = "Guardado" if G.guarda(true) else "No se pudo guardar"; b.queue_redraw()
	r = _fila(72, "Empezar de nuevo", "La partida actual queda de respaldo"); b = ui.boton(hoja, "Partida nueva", r, func(): ui.portada._nueva()); b.sec = true; b.nada = not G.hay
	var c := G.respaldo(); r = _fila(144, "Respaldo", "Día %d, guardado el %s" % [c.dia, c.fecha] if c else "Todavía no hay ninguno"); b = ui.boton(hoja, "Recuperar", r, func(): ui.pregunta("¿Recuperar el respaldo?", "Vuelves a la partida del día %d. La que juegas ahora pasa a ser el respaldo." % c.dia, "Recuperar", func(): G.recupera())); b.sec = true; b.nada = c.is_empty()
func _cuenta() -> void:
	var c: Cuenta = ui.j.cuenta
	if not c.entro():
		ui.texto(hoja, "Sin cuenta, tu partida vive solo en este aparato. Con una cuenta vuelve aunque borres la app o cambies de tablet.", 0, 4, 17, false, Color(Interfaz.HUESO, .85), A)
		ui.boton(hoja, "Crear cuenta", Rect2(0, 78, 250, 52), func(): ui.registro.abre("crea")).activo = true; ui.boton(hoja, "Ya tengo cuenta", Rect2(262, 78, 250, 52), func(): ui.registro.abre("entra")).sec = true; return
	_fila(0, c.nombre if c.nombre != "" else "Jugador", c.correo if c.correo.length() <= 64 else c.correo.left(40) + "…" + c.correo.right(20)); var r := _fila(72, "Copia en la nube", c.letrero()); var q: bool = not c.pide.is_empty()
	var b := ui.boton(hoja, "Elegir partida" if q else "Subir ahora", r, Callable()); b.sec = true
	b.accion = ui.registro.atiende.bind("elige") if q else _sube_ya.bind(c, b)
	ui.boton(hoja, "Cerrar sesión", _fila(144, "Sesión", "La partida se queda en este aparato"), func(): ui.pregunta("¿Cerrar sesión?", "Tu partida queda guardada en tu cuenta y también en este aparato.", "Cerrar sesión", _sale)).sec = true
	ui.boton(hoja, "Borrar cuenta", _fila(216, "Borrar mi cuenta", "También borra lo de la nube"), func(): ui.registro.abre("borra")).sec = true
func _sale() -> void: ui.duda_de = null; ui.anima(p, true); await ui.j.cuenta.sale(); pon(3)
func _sube_ya(c: Cuenta, b: Interfaz.Boton) -> void:
	b.texto = "Subiendo…"; b.nada = true; b.queue_redraw()
	if not c.leida: ui.registro.atiende(await c.revisa())
	ui.j.guardado.guarda(true); await c.sube(true); if ui.abierta(p) and cual == 3: pon(3)
func _info() -> void:
	var y := 0.0
	for q: Array in LEGAL if not ui.j.cuenta.hay() else [LEGAL[0], PRIV_C]: ui.texto(hoja, q[0], 0, y, 17, true); var l := ui.texto(hoja, q[1], 0, y + 27, 15, false, Color(Interfaz.HUESO, .8), A); y += 27.0 + ui.f5.get_multiline_string_size(l.text, HORIZONTAL_ALIGNMENT_LEFT, A, 15).y + 22.0
	ui.boton(hoja, "Ver créditos", Rect2(0, y, 190, 48), func(): ui.anima(p, false); ui.cre_de = p; ui.anima(ui.credi, true)).sec = true; ui.texto(hoja, "Versión %s" % ProjectSettings.get_setting("application/config/version", ""), 0, y + 66, 14, false, Interfaz.GRIS)
