class_name Mochila extends RefCounted
# El inventario: lo que llevas a la izquierda, lo que hay en el suelo a la derecha y abajo lo que puedes hacer con lo que toques.
var ui: Hud; var p: Panel; var yo: Jugador; var sel := {}; var mia: Interfaz.Rueda; var otra: Interfaz.Rueda; var pie := Control.new(); var cab := Control.new()
const H := 58.0; const F := 68.0
func arma(h: Hud) -> void:
	ui = h; yo = h.yo; p = ui.caja(1040, 640); mia = Interfaz.Rueda.new(); otra = Interfaz.Rueda.new()
	for c: Control in [cab, mia, otra, pie]: c.mouse_filter = Control.MOUSE_FILTER_IGNORE; p.add_child(c)
	var w := p.size.x * .5; cab.size = Vector2(p.size.x, H); cab.draw.connect(_cab); mia.position = Vector2(18, H + 1); mia.size = Vector2(w - 36, p.size.y - H - F - 2); otra.position = Vector2(w + 18, H + 1); otra.size = mia.size; pie.position = Vector2(0, p.size.y - F); pie.size = Vector2(p.size.x, F)
	p.draw.connect(func(): p.draw_rect(Rect2(w, H, w - 1, p.size.y - H - F), Color(1, 1, 1, .035)); for r in [[0.0, H, p.size.x], [0.0, p.size.y - F, p.size.x]]: p.draw_line(Vector2(r[0], r[1]), Vector2(r[2], r[1]), Color(1, 1, 1, .08)); p.draw_line(Vector2(w, H), Vector2(w, p.size.y - F), Color(1, 1, 1, .08)))
	var x := ui.boton(p, "", Rect2(p.size.x - 50, 9, 40, 40), func(): ui.inventario(false)); x.pinta = func(b: Interfaz.Boton): b.draw_style_box(ui.caja_de(Color(1, 1, 1, .1), 12), Rect2(Vector2.ZERO, b.size)); for v in [Vector2(1, 1), Vector2(1, -1)]: b.draw_line(b.size * .5 - v * 7, b.size * .5 + v * 7, Interfaz.CLARO, 2.4, true)
func abre() -> void: K = ui.j.colonia; casa = K.aqui(); sel = {}; mia.y = 0.0; otra.y = 0.0; pinta()
func _cab() -> void:
	var P := yo.peso(); var lleno := P >= yo.cupo - .05; ui.dibu(cab, ui.ic("mochila"), Rect2(18, 16, 26, 26), Interfaz.CLARO); cab.draw_string(ui.f7, Vector2(56, 35), Idioma.t("INVENTARIO"), HORIZONTAL_ALIGNMENT_LEFT, -1, 16, Interfaz.CLARO); var x := 190.0
	cab.draw_string(ui.f7, Vector2(x, 35), str(floori(P)), HORIZONTAL_ALIGNMENT_LEFT, -1, 16, Interfaz.CLARO); x += ui.f7.get_string_size(str(floori(P)), HORIZONTAL_ALIGNMENT_LEFT, -1, 16).x; cab.draw_string(ui.f5, Vector2(x, 35), Idioma.t(" de %d" % yo.cupo), HORIZONTAL_ALIGNMENT_LEFT, -1, 14, Color("c9c1b2"))
	cab.draw_style_box(ui.caja_de(Color(1, 1, 1, .14), 4, Color(0, 0, 0, 0), 0), Rect2(270, 25, 340, 8)); if P > 0.0: cab.draw_style_box(ui.caja_de(Color("e8584a") if lleno else Interfaz.HUESO, 4, Color(0, 0, 0, 0), 0), Rect2(270, 25, maxf(8.0, 340 * minf(1.0, P / yo.cupo)), 8))
func monton() -> Cosas.Monton: return ui.j.cosas.cerca(yo.p)
var K: Colonia; var casa := false # casa: estás en el refugio, con la bodega a la mano
func pinta() -> void:
	var M := monton(); var ow: Array = M.w if M else []; var oi: Dictionary = M.it if M else {}
	if sel: # si ya no está, se suelta la selección
		var hay: bool = (sel.k == "mano" or yo.tuyas.has(sel.k) if sel.t == "arma" else yo.tengo(sel.k) > 0) if sel.l == "yo" else (K.armero.any(func(q): return q.k == sel.k) if sel.t == "arma" else K.guardado(sel.k) > 0) if sel.l == "bodega" else (ow.any(func(q): return q.k == sel.k) if sel.t == "arma" else oi.get(sel.k, 0) > 0)
		if not hay: sel = {}
	for r: Interfaz.Rueda in [mia, otra]: ui.borra_botones(r.cont)
	var y := _tit(mia, "ARMAS", 12.0); var L := []; for k in Armas.ORDEN: if yo.tuyas.has(k): L.append({"k": k, "t": "arma", "l": "yo", "dur": yo.estado(k), "en": k == yo.arma})
	L.append({"k": "mano", "t": "arma", "l": "yo", "dur": 100.0, "en": yo.arma == "mano"}); y = _rejilla(mia, L, y, 4); y = _tit(mia, "COSAS", y + 14); L = []
	for k in Armas.COSAS: if yo.tengo(k): L.append({"k": k, "t": "cosa", "l": "yo", "n": yo.tengo(k)})
	if L.is_empty(): ui.texto(mia.cont, "Todavía no llevas nada.", 0, y, 14, false, Color("a89f8e")); y += 26
	else: y = _rejilla(mia, L, y, 5)
	y += 14; var x := 0.0
	for k in Armas.BALAS: if yo.balas[k] > 0: var a := ui.texto(mia.cont, str(yo.balas[k]), x, y, 13, true); var w := a.get_minimum_size().x; var b := ui.texto(mia.cont, Armas.BALAS[k], x + w + 4, y, 13, false, Color("a89f8e")); x += w + b.get_minimum_size().x + 20
	mia.alto = y + 34; mia.ajusta(); y = 12.0
	if casa: y = _bodega(y)
	if not casa or ow.size() or oi.size(): y = _tit(otra, "EN EL SUELO", y)
	if not casa and ow.is_empty() and oi.is_empty(): ui.texto(otra.cont, "Lo que dejes aquí se queda en este lugar. Puedes volver por ello.", 0, y, 14, false, Color("a89f8e"), otra.size.x - 10); y += 50
	if ow.size(): y = _rejilla(otra, ow.map(func(q): return {"k": q.k, "t": "arma", "l": "otra", "dur": q.d, "en": false}), y, 4) + 8
	if oi.size(): L = []; for k in Armas.COSAS: if oi.get(k, 0) > 0: L.append({"k": k, "t": "cosa", "l": "otra", "n": oi[k]})
	if oi.size(): if oi.get("ammo", 0) > 0: L.append({"k": "ammo", "t": "cosa", "l": "otra", "n": oi.ammo})
	if oi.size(): y = _rejilla(otra, L, y, 5)
	otra.alto = y + 20; otra.ajusta(); cab.queue_redraw(); acciones()
func _bodega(y: float) -> float:
	y = _tit(otra, "EN LA BODEGA", y); var L := []; for k in Armas.ORDEN: for q in K.armero: if q.k == k: L.append({"k": k, "t": "arma", "l": "bodega", "dur": q.d, "en": false})
	if L.is_empty() and K.bodega.is_empty(): ui.texto(otra.cont, "La bodega está vacía. Lo que guardes aquí no pesa, y la mesa de trabajo lo usa directo.", 0, y, 14, false, Color("a89f8e"), otra.size.x - 10); return y + 62
	if L.size(): y = _rejilla(otra, L, y, 4) + 8
	L = []; for k in Armas.COSAS: if K.guardado(k): L.append({"k": k, "t": "cosa", "l": "bodega", "n": K.guardado(k)})
	return (_rejilla(otra, L, y, 5) if L.size() else y) + 14
func _tit(r: Interfaz.Rueda, t: String, y: float) -> float: ui.texto(r.cont, t, 0, y, 12, true, Color("a89f8e")); return y + 26
func _rejilla(r: Interfaz.Rueda, L: Array, y: float, n: int) -> float:
	var w := (r.size.x - 8.0 * (n - 1)) / n
	for i in L.size(): var b := ui.boton(r.cont, "", Rect2((i % n) * (w + 8), y + (i / n) * 92, w, 84), Callable()); b.d = L[i]; b.pinta = _celda; b.hondo = .97; b.accion = func(): toca(b.d)
	return y + ceili(L.size() / float(n)) * 92 - 8
func toca(q: Dictionary) -> void:
	sel = {} if _es(q) else {"k": q.k, "t": q.t, "l": q.l}
	for r in [mia, otra]: for c in r.cont.get_children(): c.queue_redraw()
	acciones()
func _es(q: Dictionary) -> bool: return not sel.is_empty() and sel.k == q.k and sel.t == q.t and sel.l == q.l
func _nombre(k: String, t: String) -> String: return Armas.W[k].n if t == "arma" else "Caja de munición" if k == "ammo" else Armas.COSAS[k]
func _celda(b: Interfaz.Boton) -> void:
	var q := b.d; var on := _es(q); var c := Interfaz.TINTA if on else Interfaz.CLARO; var a: bool = q.t == "arma"; b.draw_style_box(ui.caja_de(Color(Interfaz.HUESO, .94) if on else Color(1, 1, 1, .06), 12, Color.WHITE if on else Color(Interfaz.HUESO, .55) if q.get("en") else Color(1, 1, 1, .1)), Rect2(Vector2.ZERO, b.size)); var w := b.size.x
	if a and q.k != "mano": ui.dibu(b, ui.ic("a-" + q.k), Rect2(w * .08, 9, w * .84, 32), c)
	else: ui.dibu(b, ui.ic("bala" if q.k == "ammo" else q.k), Rect2(w * .5 - 17, 9, 34, 34), c)
	var t := _nombre(q.k, q.t); var ct := Color("3a362c") if on else Color("d6cfc0"); var hs := ui.f5.get_multiline_string_size(Idioma.t(t), HORIZONTAL_ALIGNMENT_CENTER, w - 8, 12).y; b.draw_multiline_string(ui.f5, Vector2(4, (66 if a else 62) - hs * .5 + 9), Idioma.t(t), HORIZONTAL_ALIGNMENT_CENTER, w - 8, 12, 2, ct)
	if not a: ui.derecha(b, ui.f7, str(q.n), Vector2(w - 7, 18), 14, c); return
	if q.k == "mano": return
	b.draw_rect(Rect2(12, 77, w - 24, 3), Color(c, .16)); b.draw_rect(Rect2(12, 77, (w - 24) * q.dur / 100.0, 3), Color("e8584a") if q.dur < 25 else Color("9ad66a") if not on else Color("4d8a24"))
# abajo: qué es lo que tocaste y qué puedes hacer con eso
func acciones() -> void:
	ui.borra_botones(pie); var x := [p.size.x - 14.0]; var bot := func(t: String, f: Callable, sec := false, no := false) -> void:
		var w := ui.f7.get_string_size(Idioma.t(t), HORIZONTAL_ALIGNMENT_LEFT, -1, 13).x + 36; x[0] -= w; var b := ui.boton(pie, t, Rect2(x[0], 11, w, 46), func(): f.call(); if ui.abierta(p): pinta()); b.tam = 13; b.activo = not sec; b.sec = sec; b.nada = no; x[0] -= 8
	var di := func(a: String, b: String) -> void: ui.texto(pie, a, 18, 12, 16, true, Interfaz.CLARO); ui.texto(pie, b, 18, 35, 13, false, Color("a89f8e"))
	if sel.is_empty():
		ui.texto(pie, "Toca algo para usarlo, guardarlo o llevarlo." if casa else "Toca algo para usarlo, dejarlo o llevarlo.", 18, 24, 13, false, Color("a89f8e"))
		if casa: bot.call("LLEVAR LO BÁSICO", func(): K.lo_basico(); Sonidos.una.toca("toma", 4.0))
		return
	var k: String = sel.k; var mio: bool = sel.l == "yo"; var bod: bool = sel.l == "bodega"; var M := monton(); var C: Cosas = ui.j.cosas; var son := func(): Sonidos.una.toca("toma", 4.0)
	if sel.t == "arma":
		if k == "mano":
			di.call("Manos libres", "No cargas arma. Si te atacan, pegas con el puño."); if yo.arma != "mano": bot.call("GUARDAR EL ARMA", func(): yo.equipa("mano"))
			return
		var g := Armas.golpea(k); var d := yo.estado(k); if not mio: for q in (K.armero if bod else M.w): if q.k == k: d = q.d
		di.call(Armas.W[k].n, ("" if g or not mio else "%d en el arma, %d de reserva · " % [yo.carg[k], yo.reserva(k)]) + "estado %d%%" % roundi(d))
		if mio:
			if casa: bot.call("GUARDAR", func(): K.guarda_arma(k); son.call(), true)
			else: bot.call("DEJAR", func(): yo.suelta(k); son.call(), true)
			var n := yo.hay("kit"); if d < 100.0: bot.call("REPARAR (%d)" % n if n else "REPARAR: SIN KIT", func(): yo.repara(k), true, n == 0)
			if k != yo.arma: bot.call("USAR", func(): yo.equipa(k))
		else: var s := "" if yo.tuyas.has(k) else yo.sale(k); bot.call("CAMBIAR POR " + String(Armas.W[s].n).to_upper() if s != "" else "LLEVAR", func(): if bod: K.saca_arma(k) else: C.toma_arma(yo, M, k))
		return
	var n: int = yo.tengo(k) if mio else K.guardado(k) if bod else M.it.get(k, 0); var pe := Armas.peso(k); var num := func(v: float) -> String: return str(snappedf(v, .1)).trim_suffix(".0")
	if k == "ammo": di.call("Caja de munición", "Balas para una de las armas que llevas."); bot.call("LLEVAR", func(): C.caja_balas(yo, M)); return
	di.call(_nombre(k, "cosa"), "pesa " + num.call(pe) if n == 1 else "pesa %s cada uno · %s en total" % [num.call(pe), num.call(n * pe)])
	if mio:
		var v := "GUARDAR" if casa else "DEJAR"; if n > 1: bot.call(v + " TODO", func(): _deja(k, n); son.call(), true)
		bot.call(v + " 1", func(): _deja(k, 1); son.call(), true); if Armas.USA.has(k): bot.call(String(Armas.USA[k]).to_upper(), func(): ui.inventario(false); yo.usa(k, true))
	else:
		var c := mini(n, yo.cabe(k)); if c == 0: bot.call("NO CABE: DEJA ALGO PRIMERO", func(): pass, true, true); return
		if n > 1: bot.call("LLEVAR TODO" if c == n else "LLEVAR %d" % c, func(): _saca(k, c) if bod else C.lleva(yo, M, k, c), true)
		bot.call("LLEVAR 1", func(): _saca(k, 1) if bod else C.lleva(yo, M, k, 1))
func _saca(k: String, n: int) -> void: n = mini(mini(n, K.guardado(k)), yo.cabe(k)); if n > 0: K.mete(k, -n); yo.pon(k, n); ui.sucio = true; Sonidos.una.toca("toma", 4.0)
func _deja(k: String, n: int) -> void:
	n = mini(n, yo.tengo(k)); yo.pon(k, -n); if casa: K.mete(k, n)
	else: ui.j.cosas.tira(yo, {k: n})
