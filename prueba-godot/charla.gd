class_name Charla extends RefCounted
# Ventana para platicar con la gente del refugio, usar la mesa de trabajo y tomar decisiones. Mientras está abierta, el juego espera.
signal elegido(si: bool)
const W := 680.0
var ui: Hud; var p: Panel; var d: Panel; var lista := Interfaz.Rueda.new(); var cab := Control.new(); var menu: Callable; var dicho := ""; var M := {}
func arma(h: Hud) -> void:
	ui = h; p = ui.caja(W, 560); d = ui.caja(620, 400)
	for c: Control in [cab, lista]: c.mouse_filter = Control.MOUSE_FILTER_IGNORE; p.add_child(c)
func abre(m: Callable) -> void:
	if ui.ocupada(): return
	menu = m; dicho = ""; ui.suelta_todo(); lista.y = 0.0; lista.v = 0.0; _pinta(); ui.anima(p, true); ui.j.pon_pausa(true)
func cierra() -> void: ui.anima(p, false); ui.j.pon_pausa(false)
func _alto(t: String, tam: int, w: float, f: Font = null) -> float: return (f if f else ui.f5).get_multiline_string_size(Idioma.t(t), HORIZONTAL_ALIGNMENT_LEFT, w, tam).y
func _pinta() -> void:
	M = menu.call(); ui.borra_botones(cab); ui.borra_botones(lista.cont)
	for c in p.get_children(): if c is Interfaz.Boton: ui.botones.erase(c); p.remove_child(c); c.queue_free()
	var t: String = dicho if dicho != "" else M.dice; ui.texto(cab, M.n, 26, 18, 24, true); ui.texto(cab, M.r, 26, 51, 14, false, Interfaz.GRIS); var y := 84.0; ui.texto(cab, t, 26, y, 17, false, Interfaz.HUESO, W - 52); y += _alto(t, 17, W - 52) + 16.0
	var yy := 0.0; var w := W - 40.0
	for o: Dictionary in M.opts:
		var h := 52.0; var C: Dictionary = o.get("c", {}); if o.get("sub", "") != "": h = 40.0 + _alto(o.sub, 13, w - 32.0) + 8.0
		if C.size(): h += 28.0
		var b := ui.boton(lista.cont, "", Rect2(0, yy, w, h), func(): _toca(o)); b.d = o; b.pinta = _opcion; b.hondo = .98; b.nada = o.get("no", false); yy += h + 8.0
	lista.alto = yy; var v := ui.raiz.size; var cabe := minf(yy, v.y - 40.0 - y - 72.0); lista.position = Vector2(20, y); lista.size = Vector2(w, cabe); lista.ajusta(); p.size = Vector2(W, y + cabe + 72.0); p.position = ((v - p.size) * .5).round(); p.pivot_offset = p.size * .5
	ui.boton(p, M.adios, Rect2(W - 20 - 160, p.size.y - 60, 160, 46), cierra).activo = true
func _toca(o: Dictionary) -> void:
	if o.get("cierra", false): cierra(); o.act.call(); return
	var r: Variant = o.act.call(); if r is String: dicho = r
	_pinta()
func _opcion(b: Interfaz.Boton) -> void: # lo que se puede pedir; lo que cuesta va con su dibujo y cuánto tienes
	var o := b.d; var no: bool = b.nada; var c := Color(Interfaz.CLARO, .5 if no else 1.0); var w := b.size.x; b.draw_style_box(ui.caja_de(Color(1, 1, 1, .035 if no else .085), 12, Color(1, 1, 1, .05 if no else .13)), Rect2(Vector2.ZERO, b.size)); var sub: String = o.get("sub", "")
	b.draw_string(ui.f7, Vector2(16, 27 if sub != "" else b.size.y * .5 + 6), Idioma.t(o.label), HORIZONTAL_ALIGNMENT_LEFT, w - 32, 16, c)
	if o.get("hecho"): b.draw_polyline([Vector2(w - 38, 22), Vector2(w - 32, 28), Vector2(w - 21, 16)], Color("9ad66a"), 2.6, true)
	if sub != "": b.draw_multiline_string(ui.f5, Vector2(16, 37 + ui.f5.get_ascent(13)), Idioma.t(sub), HORIZONTAL_ALIGNMENT_LEFT, w - 32, 13, -1, Color(Interfaz.GRIS, .45 if no else .75))
	var x := 16.0; var y := b.size.y - 30.0; var C: Dictionary = o.get("c", {})
	for k: String in C:
		var n: int = ui.yo.hay(k); var falta: bool = n < C[k]; var t := "%d/%d" % [mini(n, 99), C[k]]; var nom: String = String(Armas.COSAS[k]).to_lower(); ui.dibu(b, ui.ic(k), Rect2(x, y, 20, 20), Interfaz.ROJO if falta else c); x += 25.0
		b.draw_string(ui.f7, Vector2(x, y + 15), Idioma.t(t), HORIZONTAL_ALIGNMENT_LEFT, -1, 13, Interfaz.ROJO if falta else Interfaz.CLARO); x += ui.f7.get_string_size(Idioma.t(t), HORIZONTAL_ALIGNMENT_LEFT, -1, 13).x + 4.0
		b.draw_string(ui.f5, Vector2(x, y + 15), Idioma.t(nom), HORIZONTAL_ALIGNMENT_LEFT, -1, 12, Interfaz.GRIS); x += ui.f5.get_string_size(Idioma.t(nom), HORIZONTAL_ALIGNMENT_LEFT, -1, 12).x + 16.0
# ---------------------------------------------------------------- decisiones: {t, dice, pues: [qué pasa si…], si, no}
func decide(q: Dictionary) -> bool:
	ui.suelta_todo(); ui.borra_botones(d); var w := d.size.x - 60.0; ui.texto(d, q.t, 30, 24, 23, true, Interfaz.HUESO, w); var y := 24.0 + _alto(q.t, 23, w, ui.f7) + 12.0; ui.texto(d, q.dice, 30, y, 17, false, Interfaz.HUESO, w); y += _alto(q.dice, 17, w) + 16.0
	for t: String in q.pues:
		var r := ColorRect.new(); r.color = Color(Interfaz.HUESO, .5); r.position = Vector2(30, y + 8); r.size = Vector2(5, 5); r.mouse_filter = Control.MOUSE_FILTER_IGNORE; d.add_child(r); ui.texto(d, t, 46, y, 15, false, Interfaz.GRIS, w - 16); y += _alto(t, 15, w - 16) + 8.0
	y += 14.0; var m := (w - 12.0) * .5; var A := ui.boton(d, q.si, Rect2(30, y, m, 54), func(): _elige(true)); A.activo = true; A.tam = 16; var B := ui.boton(d, q.no, Rect2(42 + m, y, m, 54), func(): _elige(false)); B.sec = true; B.tam = 16
	d.size.y = y + 78.0; d.position = ((ui.raiz.size - d.size) * .5).round(); ui.anima(d, true); ui.j.pon_pausa(true); return await elegido
func _elige(si: bool) -> void:
	if not ui.abierta(d): return
	ui.anima(d, false); ui.j.pon_pausa(false); elegido.emit(si)
