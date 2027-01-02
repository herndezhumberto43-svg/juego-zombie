class_name Diario extends RefCounted
# Pantalla de misiones: la historia por capítulos y las secundarias por tema. Mientras está abierta, el juego espera.
var ui: Hud; var p: Panel; var lista := Interfaz.Rueda.new(); var pest: Array[Interfaz.Boton] = []; var cual := 0; var sub: Label; var W := 860.0
class Fila extends Control: # un renglón: q = {n, d, e: estrellas, v: viales, est: hecha|va|abierta|cerrada, por, num, alto}
	var ui: Interfaz; var q := {}
	func _draw() -> void:
		if q.has("cab"): # título de capítulo o de tema
			draw_string(ui.f7, Vector2(6, 34), Idioma.t(q.cab), HORIZONTAL_ALIGNMENT_LEFT, -1, 17, Interfaz.CLARO); var w := ui.f7.get_string_size(Idioma.t(q.cab), HORIZONTAL_ALIGNMENT_LEFT, -1, 17).x; draw_string(ui.f5, Vector2(18 + w, 34), Idioma.t(q.cta), HORIZONTAL_ALIGNMENT_LEFT, -1, 14, Interfaz.GRIS); return
		var est: String = q.est; var va := est == "va"; var no := est == "cerrada"; var si := est == "hecha"; var c := Color(Interfaz.CLARO, .42 if no else .6 if si else 1.0)
		draw_style_box(ui.caja_de(Color(Misiones.AMBAR if not q.sec else Misiones.VERDE, .13) if va else Color(1, 1, 1, .03 if no or si else .075), 12, Color(Misiones.AMBAR if not q.sec else Misiones.VERDE, .5) if va else Color(1, 1, 1, .05 if no or si else .12)), Rect2(Vector2.ZERO, size))
		var b := Vector2(22, 21)
		if si: draw_polyline([b + Vector2(-6, 0), b + Vector2(-2, 5), b + Vector2(7, -5)], Color("9ad66a"), 2.4, true)
		elif va: draw_colored_polygon([b + Vector2(-4, -6), b + Vector2(6, 0), b + Vector2(-4, 6)], Misiones.VERDE if q.sec else Misiones.AMBAR)
		elif no: draw_style_box(ui.caja_de(Color(c, .5), 2, Color(0, 0, 0, 0), 0), Rect2(b + Vector2(-5, -1), Vector2(10, 8))); draw_arc(b + Vector2(0, -1), 3.6, PI, TAU, 12, Color(c, .5), 1.8, true)
		else: draw_circle(b, 3.2, c, true, -1, true)
		var t: String = ("%d · " % q.num if q.num else "") + q.n; draw_string(ui.f7, Vector2(42, 27), Idioma.t(t), HORIZONTAL_ALIGNMENT_LEFT, -1, 16, c); var x := 42.0 + ui.f7.get_string_size(Idioma.t(t), HORIZONTAL_ALIGNMENT_LEFT, -1, 16).x + 16.0
		if not (no and not q.sec): for i: int in q.e: Cartel.estrella(self, Vector2(x + i * 14.0, 21.5), 5.4, Color(c, c.a * .75))
		if q.por != "": ui.derecha(self, ui.f5, q.por, Vector2(size.x - 16, 27), 14, Interfaz.GRIS)
		elif q.v and not no and not q.bot: ui.derecha(self, ui.f7, "+%d Viales" % q.v, Vector2(size.x - 16, 27), 14, c)
		if q.d != "": draw_multiline_string(ui.f5, Vector2(42, 38 + ui.f5.get_ascent(14)), Idioma.t(q.d), HORIZONTAL_ALIGNMENT_LEFT, q.w, 14, -1, Color(Interfaz.HUESO, .78))
		if q.bot and q.v: draw_string(ui.f5, Vector2(42, size.y - 12), Idioma.t("Premio: %d Viales%s" % [q.v, q.mas]), HORIZONTAL_ALIGNMENT_LEFT, -1, 13, Interfaz.GRIS)
func arma(h: Hud) -> void:
	ui = h; p = ui.caja(W, 640); ui.texto(p, "Misiones", 26, 18, 25, true); sub = ui.texto(p, "", 26, 54, 14, false, Interfaz.GRIS); ui.boton(p, "Cerrar", Rect2(W - 146, 18, 122, 46), func(): abre(false)).activo = true
	var f := Panel.new(); f.position = Vector2(24, 84); f.size = Vector2(566, 50); f.add_theme_stylebox_override("panel", ui.caja_de(Color(Interfaz.HUESO, .08), 12, Color(0, 0, 0, 0), 0)); f.mouse_filter = Control.MOUSE_FILTER_IGNORE; p.add_child(f)
	for i in 3: var b := ui.boton(f, ["Historia", "Secundarias", "Habilidades"][i], Rect2(4 + i * 186, 4, 186, 42), func(): _pest(i)); b.grupo = true; b.tam = 17; pest.append(b)
	lista.mouse_filter = Control.MOUSE_FILTER_IGNORE; p.add_child(lista)
func abre(si: bool) -> void:
	if si:
		if ui.ocupada() or not ui.yo.vivo: return
		ui.suelta_todo(); var v := ui.raiz.size; p.size = Vector2(W, minf(660.0, v.y - 40.0)); p.position = ((v - p.size) * .5).round(); lista.position = Vector2(24, 146); lista.size = Vector2(W - 48, p.size.y - 166); _pest(1 if ui.j.misiones.S.cur >= 0 else 0)
	ui.anima(p, si); ui.j.pon_pausa(si)
func _pest(i: int) -> void:
	cual = i; for k in 3: pest[k].activo = k == i; pest[k].queue_redraw()
	var M: Misiones = ui.j.misiones; var hh := M.H.cur; var n := 0; for m in Historia.D: n += int(M.hechas.has(m.id))
	ui.dice(sub, "Historia: %d de %d · Secundarias: %d de %d · Tienes %d Viales" % [hh, Historia.H.size(), n, Historia.D.size(), M.viales]); ui.borra_botones(lista.cont); lista.v = 0.0; var y := [_historia, _secundarias, _habilidades][i].call() as float; lista.alto = y; lista.ajusta()
func _fila(y: float, q: Dictionary) -> float:
	var f := Fila.new(); f.ui = ui; f.q = q; f.position = Vector2(0, y); f.mouse_filter = Control.MOUSE_FILTER_IGNORE; var h := 46.0
	if not q.has("cab"):
		q.w = lista.size.x - 58.0 - (132.0 if q.bot else 0.0); h = 42.0
		if q.d != "": h = 46.0 + ui.f5.get_multiline_string_size(Idioma.t(q.d), HORIZONTAL_ALIGNMENT_LEFT, q.w, 14).y
		if q.bot and q.v: h += 20.0
	f.size = Vector2(lista.size.x, h); lista.cont.add_child(f); return h + (4.0 if q.has("cab") else 6.0)
func _mas(m: Dictionary) -> String: # lo que dan además de los Viales
	var L: PackedStringArray = []; var rw: Dictionary = m.rw
	for k: String in ["med", "can", "water"]: if rw.has(k): L.append(Lugares.dice(k, rw[k]))
	for k: String in rw.get("mat", {}): L.append(Lugares.dice(k, rw.mat[k]))
	if rw.has("ammo"): L.append("munición")
	if rw.has("weapon"): L.append(Armas.W[rw.weapon].n.to_lower())
	return (" · " if L.size() else "") + " · ".join(L)
func _historia() -> float:
	var M: Misiones = ui.j.misiones; var y := 0.0; var ch := 0; var ir := 0.0
	for i in Historia.H.size():
		var m: Dictionary = Historia.H[i]; var est := "hecha" if i < M.H.cur else "va" if i == M.H.cur else "cerrada"
		if m.ch != ch:
			ch = m.ch; var de := Historia.H.filter(func(q): return q.ch == ch); var h := de.filter(func(q): return M.hechas.has(q.id)).size()
			y += _fila(y, {"cab": "Capítulo %d · %s" % [ch, Historia.CAPITULOS[ch]], "cta": "%d de %d" % [h, de.size()]})
		if est == "va": ir = y
		y += _fila(y, {"n": m.name if i <= M.H.cur + 1 else "???", "num": i + 1, "d": m.desc if est == "va" else "", "e": m.stars, "v": m.rw.get("v", 0), "mas": "", "est": est, "por": "", "sec": false, "bot": false})
	lista.y = maxf(0.0, ir - lista.size.y * .35); return y
func _secundarias() -> float:
	var M: Misiones = ui.j.misiones; var y := 0.0; var C := {}; var ir := -1.0
	for i in Historia.D.size(): var c: String = Historia.D[i].cat; if not C.has(c): C[c] = [] 
	for i in Historia.D.size(): C[Historia.D[i].cat].append(i)
	var K := C.keys(); var antes := func(c: String) -> int: return C[c].map(func(i): return Historia.D[i].req).min()
	K.sort_custom(func(a, b): return antes.call(a) < antes.call(b) or (antes.call(a) == antes.call(b) and C[a][0] < C[b][0]))
	for c: String in K:
		var h: int = C[c].filter(func(i): return M.hechas.has(Historia.D[i].id)).size(); y += _fila(y, {"cab": Historia.CLASES[c], "cta": "%d de %d" % [h, C[c].size()]})
		for i: int in C[c]:
			var m: Dictionary = Historia.D[i]; var por := M.abierta(i); var est := "hecha" if M.hechas.has(m.id) else "va" if M.S.cur == i else "abierta" if por == "" else "cerrada"; var bot := est in ["va", "abierta"]; var y0 := y
			if est == "va": ir = y
			y += _fila(y, {"n": m.name, "num": 0, "d": m.desc if bot else "", "e": m.stars, "v": m.rw.get("v", 0), "mas": _mas(m), "est": est, "por": por if est == "cerrada" else "", "sec": true, "bot": bot})
			if bot: var b := ui.boton(lista.cont, "DEJAR" if est == "va" else "JUGAR", Rect2(lista.size.x - 122, y0 + (y - y0 - 6.0 - 46.0) * .5, 108, 46), _juega.bind(i)); b.tam = 15; b.activo = est != "va"; b.sec = est == "va"
	lista.y = maxf(0.0, ir - lista.size.y * .35) if ir >= 0.0 else 0.0; return y
func _habilidades() -> float: # cuatro barras que suben con lo que haces
	var B: Habil = ui.j.habil; var w := lista.size.x; var c := Control.new(); c.size = Vector2(w, 480); c.mouse_filter = Control.MOUSE_FILTER_IGNORE; lista.cont.add_child(c); lista.y = 0.0
	ui.dice(sub, "Suben solas con lo que haces" + (" · Doble experiencia activa" if ui.j.tiempo.min_ < ui.j.tienda.xp2 else ""))
	c.draw.connect(func():
		var y := 4.0
		for k: String in Habil.SK:
			var q: Dictionary = Habil.SK[k]; var n: int = B.nv[k]; c.draw_style_box(ui.caja_de(Color(1, 1, 1, .055), 12, Color(1, 1, 1, .1)), Rect2(0, y, w, 92)); c.draw_string(ui.f7, Vector2(20, y + 30), Idioma.t(q.n), HORIZONTAL_ALIGNMENT_LEFT, -1, 17, Interfaz.CLARO); ui.derecha(c, ui.f7, "Nivel máximo" if n >= Habil.MAX else "Nivel %d" % n, Vector2(w - 20, y + 30), 16, Interfaz.CLARO)
			for i in Habil.MAX: var r := Rect2(20 + i * (w - 40) / Habil.MAX, y + 42, (w - 40) / Habil.MAX - 5.0, 7); c.draw_style_box(ui.caja_de(Color(1, 1, 1, .12), 3, Color(0, 0, 0, 0), 0), r); var a: float = 1.0 if i < n else B.avance(k) if i == n else 0.0; if a > .02: c.draw_style_box(ui.caja_de(Misiones.VERDE if i < n else Interfaz.CLARO, 3, Color(0, 0, 0, 0), 0), Rect2(r.position, Vector2(maxf(5.0, r.size.x * a), 7)))
			c.draw_string(ui.f5, Vector2(20, y + 75), Idioma.t("%s. %s." % [q.da, q.como]), HORIZONTAL_ALIGNMENT_LEFT, -1, 14, Color(Interfaz.HUESO, .72)); y += 100.0)
	return 408.0
func _juega(i: int) -> void:
	var M: Misiones = ui.j.misiones
	if M.S.cur == i: var y := lista.y; M.deja(); _pest(1); lista.y = y; lista.ajusta()
	elif M.juega(i): abre(false)
