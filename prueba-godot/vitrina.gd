class_name Vitrina extends RefCounted
# Pantalla de la tienda: pestañas arriba y tarjetas que dicen qué es cada cosa y cuánto cuesta. Comprar pide dos toques. Mientras está abierta, el juego espera.
const DIBUJO := {"bolts": "a-bow", "scope": "aim", "silencer": "a-pistol", "fuel": "gasolina", "engine": "herram", "bag1": "mochila", "bag2": "mochila", "revive": "med", "kit": "kit", "lamp": "bateria", "ammo": "bala", "meds": "med", "food": "can", "mats": "metal", "bigtank": "water", "d_bags": "mochila", "garden": "lena", "xp2": "run"}
const AN := 1040.0; const H := 164.0
var ui: Hud; var p: Panel; var lista := Interfaz.Rueda.new(); var pest: Array[Interfaz.Boton] = []; var cual := 0; var dice: Label; var saldo := Control.new(); var duda := ""; var duda_t := 0; var ver := 0; var dicho := 0
static func vial(n: Control, c: Vector2, e: float, col: Color) -> void: # frasquito: la moneda del juego
	var g := col; n.draw_rect(Rect2(c + Vector2(-2.6, -8) * e, Vector2(5.2, 2.2) * e), g); n.draw_polyline([c + Vector2(-2, -5.4) * e, c + Vector2(-2, -2.6) * e, c + Vector2(-4.6, .6) * e, c + Vector2(-4.6, 7) * e, c + Vector2(4.6, 7) * e, c + Vector2(4.6, .6) * e, c + Vector2(2, -2.6) * e, c + Vector2(2, -5.4) * e], g, 1.4 * e, true)
	n.draw_colored_polygon([c + Vector2(-3.4, 1.8) * e, c + Vector2(3.4, 1.8) * e, c + Vector2(3.4, 5.9) * e, c + Vector2(-3.4, 5.9) * e], Color("9ad66a"))
class Ficha extends Control: # una tarjeta: dibujo, nombre y para qué sirve
	var ui: Interfaz; var q := {}; var on := false; var no := false
	func _draw() -> void:
		draw_style_box(ui.caja_de(Color(Misiones.VERDE, .09) if on else Color(1, 1, 1, .055), 14, Color(Misiones.VERDE, .42) if on else Color(1, 1, 1, .1)), Rect2(Vector2.ZERO, size)); var R := Rect2(14, 14, 62, 62); draw_style_box(ui.caja_de(Color(0, 0, 0, .26), 12, Color(1, 1, 1, .07)), R); var c := R.get_center(); var id: String = q.id
		if q.get("sel") == "ropa" or id == "normal": Vitrina.traje(self, c, id)
		elif q.get("acc"): _acc(c, id)
		elif q.get("sel") == "pintura": _bola(c, Color.hex((int(Ropero.PINT[id][0]) << 8) | 255) if Ropero.PINT.has(id) else Color("6f7074"), id == "skin4")
		elif Tienda.PINTA.has(id): _bola(c, Color.hex((int(Tienda.PINTA[id]) << 8) | 255).lightened(.08), true)
		elif Armas.W.has(id): ui.dibu(self, ui.ic("a-" + id), R.grow(-6), Interfaz.CLARO)
		elif Vitrina.DIBUJO.has(id): ui.dibu(self, ui.ic(Vitrina.DIBUJO[id]), R.grow(-13), Interfaz.CLARO)
		elif q.pest == "perro": _huella(c, {"pastor": Color("c08a50"), "husky": Color("c9d2dc"), "xolo": Color("8a7468")}.get(id, Interfaz.CLARO))
		else: _plaza(c, id)
		draw_string(ui.f7, Vector2(90, 31), Idioma.t(q.n), HORIZONTAL_ALIGNMENT_LEFT, size.x - 100, 16, Interfaz.CLARO); draw_multiline_string(ui.f5, Vector2(90, 41 + ui.f5.get_ascent(13)), Idioma.t(q.d), HORIZONTAL_ALIGNMENT_LEFT, size.x - 104, 13, 4, Color(Interfaz.HUESO, .74))
	func _bola(c: Vector2, col: Color, brilla: bool) -> void:
		draw_circle(c, 20, col, true, -1, true); draw_arc(c, 20, 0, TAU, 48, Color(1, 1, 1, .28), 1.5, true); if brilla: draw_arc(c, 14, PI * 1.05, PI * 1.45, 16, Color(1, 1, 1, .6), 3.0, true)
	func _acc(c: Vector2, id: String) -> void:
		var k := Interfaz.CLARO
		match id:
			"acc_cap": draw_colored_polygon(_media(c + Vector2(-3, 5), Vector2(17, 16)), Color("b8483a")); draw_colored_polygon([c + Vector2(13, 5), c + Vector2(26, 9), c + Vector2(25, 12), c + Vector2(-3, 9), c + Vector2(-3, 5)], Color("8f3226"))
			"acc_helmet": draw_colored_polygon(_media(c + Vector2(0, 8), Vector2(21, 21)), Color("7c8466")); draw_rect(Rect2(c + Vector2(-23, 7), Vector2(46, 4)), Color("59604a")); draw_polyline([c + Vector2(-15, 11), c + Vector2(-9, 20), c + Vector2(9, 20), c + Vector2(15, 11)], Color(k, .6), 1.6, true)
			"acc_glasses":
				for s: float in [-1, 1]: draw_colored_polygon([c + Vector2(s * 3, -6), c + Vector2(s * 22, -6), c + Vector2(s * 20, 5), c + Vector2(s * 13, 9), c + Vector2(s * 6, 6)], Color("0c0f12")); draw_polyline([c + Vector2(s * 3, -6), c + Vector2(s * 22, -6), c + Vector2(s * 20, 5), c + Vector2(s * 13, 9), c + Vector2(s * 6, 6), c + Vector2(s * 3, -6)], k, 1.6, true)
				draw_line(c + Vector2(-3, -5), c + Vector2(3, -5), k, 2.0, true)
			"acc_vest":
				draw_colored_polygon([c + Vector2(-15, -20), c + Vector2(-7, -20), c + Vector2(-5, -11), c + Vector2(5, -11), c + Vector2(7, -20), c + Vector2(15, -20), c + Vector2(18, -4), c + Vector2(18, 20), c + Vector2(-18, 20), c + Vector2(-18, -4)], Color("6d7356"))
				for x in 3: draw_rect(Rect2(c + Vector2(-14.5 + x * 10.5, 3), Vector2(8.5, 12)), Color("4b5039"))
	func _media(c: Vector2, r: Vector2) -> PackedVector2Array:
		var L := PackedVector2Array(); for i in 17: var a := PI + PI * i / 16.0; L.append(c + Vector2(cos(a) * r.x, sin(a) * r.y))
		return L
	func _huella(c: Vector2, col: Color) -> void:
		draw_colored_polygon([c + Vector2(-10, 15), c + Vector2(-11, 8), c + Vector2(-5, 0), c + Vector2(5, 0), c + Vector2(11, 8), c + Vector2(10, 15), c + Vector2(0, 13)], col)
		for o: Vector2 in [Vector2(-15, -2), Vector2(-6, -11), Vector2(6, -11), Vector2(15, -2)]: draw_circle(c + o, 4.6, col, true, -1, true)
	func _plaza(c: Vector2, id: String) -> void:
		var k := Interfaz.CLARO
		match id:
			"treasure": # un mapa doblado con su equis
				for i in 3: var x := -21.0 + i * 14.0; var a := -3.0 if i % 2 else 2.0; var b := 2.0 if i % 2 else -3.0; draw_colored_polygon([c + Vector2(x, -15 + a), c + Vector2(x + 14, -15 + b), c + Vector2(x + 14, 15 + b), c + Vector2(x, 15 + a)], k.darkened(.0 if i % 2 else .16))
				draw_dashed_line(c + Vector2(-16, 9), c + Vector2(1, 1), Color("3a3b35"), 2.0, 4.0); for s: float in [-1, 1]: draw_line(c + Vector2(4, -2 - 5 * s), c + Vector2(14, -2 + 5 * s), Color("c2452f"), 3.4, true)
			"flags":
				draw_line(c + Vector2(-13, -20), c + Vector2(-13, 21), k, 2.4, true); draw_colored_polygon([c + Vector2(-12, -19), c + Vector2(18, -19), c + Vector2(11, -9), c + Vector2(18, 1), c + Vector2(-12, 1)], Color("d2574a"))
			"sofas":
				draw_style_box(ui.caja_de(Color(k, .9), 5, Color(0, 0, 0, 0), 0), Rect2(c + Vector2(-20, -11), Vector2(40, 16))); draw_style_box(ui.caja_de(Color(k, .65), 4, Color(0, 0, 0, 0), 0), Rect2(c + Vector2(-17, 1), Vector2(34, 10)))
				for s: float in [-1, 1]: draw_style_box(ui.caja_de(k, 4, Color(0, 0, 0, 0), 0), Rect2(c + Vector2(s * 20 - 4, -4), Vector2(8, 17)))
			"strings":
				var L := PackedVector2Array(); for i in 13: var u := i / 12.0; L.append(c + Vector2(-24 + 48 * u, -9 + 15 * sin(PI * u)))
				draw_polyline(L, Color(k, .6), 1.5, true); for i in 5: draw_circle(L[1 + i * 2 + int(i > 2)] + Vector2(0, 5), 4.0, Color.hex((int(Plaza.FOCOS[i]) << 8) | 255), true, -1, true)
static func traje(n: Control, c: Vector2, id: String) -> void: # camisa y pantalón con sus colores
	var q: Array = Ropero.COLOR.get(id, [0x8b2f22, 0x5d5140]); var a := Color.hex((int(q[0]) << 8) | 255).lightened(.1); var b := Color.hex((int(q[1]) << 8) | 255).lightened(.1); var o := Color(1, 1, 1, .2)
	var P := PackedVector2Array([c + Vector2(-9, 2), c + Vector2(9, 2), c + Vector2(10, 25), c + Vector2(2, 25), c + Vector2(0, 10), c + Vector2(-2, 25), c + Vector2(-10, 25)]); n.draw_colored_polygon(P, b); P.append(P[0]); n.draw_polyline(P, o, 1.0, true)
	var S := PackedVector2Array([c + Vector2(-9, -23), c + Vector2(-4, -23), c + Vector2(0, -19), c + Vector2(4, -23), c + Vector2(9, -23), c + Vector2(19, -12), c + Vector2(13, -5), c + Vector2(9.5, -9), c + Vector2(9.5, 4), c + Vector2(-9.5, 4), c + Vector2(-9.5, -9), c + Vector2(-13, -5), c + Vector2(-19, -12)]); n.draw_colored_polygon(S, a); S.append(S[0]); n.draw_polyline(S, o, 1.0, true)
func arma(h: Hud) -> void:
	ui = h; p = ui.caja(AN, 640); ui.texto(p, "Tienda", 26, 18, 25, true); dice = ui.texto(p, "", 26, 54, 14, false, Interfaz.GRIS); saldo.size = Vector2(240, 46); saldo.mouse_filter = Control.MOUSE_FILTER_IGNORE; saldo.draw.connect(_saldo); p.add_child(saldo); ui.boton(p, "Cerrar", Rect2(AN - 146, 18, 122, 46), func(): abre(false)).activo = true
	saldo.position = Vector2(AN - 400, 18); var f := Panel.new(); f.position = Vector2(24, 84); f.size = Vector2(AN - 48, 50); f.add_theme_stylebox_override("panel", ui.caja_de(Color(Interfaz.HUESO, .08), 12, Color(0, 0, 0, 0), 0)); f.mouse_filter = Control.MOUSE_FILTER_IGNORE; p.add_child(f); var w := (f.size.x - 8.0) / Tienda.PEST.size()
	for i in Tienda.PEST.size(): var b := ui.boton(f, Tienda.PEST[i][1], Rect2(4 + i * w, 4, w, 42), func(): _pest(i)); b.grupo = true; b.tam = 16; pest.append(b)
	lista.mouse_filter = Control.MOUSE_FILTER_IGNORE; p.add_child(lista)
func abre(si: bool, en := -1) -> void:
	if si:
		if ui.ocupada() or not ui.yo.vivo: return
		ui.suelta_todo(); var v := ui.raiz.size; p.size = Vector2(AN, minf(680.0, v.y - 32.0)); p.position = ((v - p.size) * .5).round(); lista.position = Vector2(24, 146); lista.size = Vector2(AN - 48, p.size.y - 166); _pest(en if en >= 0 else cual)
	ui.anima(p, si); ui.j.pon_pausa(si)
func _saldo() -> void: var t := Tienda.mil(ui.j.misiones.viales); var x := ui.derecha(saldo, ui.f7, t, Vector2(saldo.size.x, 31), 23, Interfaz.CLARO); vial(saldo, Vector2(x - 16, 23), 1.25, Interfaz.CLARO)
func _di(t: String, bien := true) -> void: ui.dice(dice, t); dice.add_theme_color_override("font_color", Interfaz.GRIS if t == NADA else Color("9ad66a") if bien else Interfaz.ROJO)
const NADA := "Los Viales solo se ganan jugando. Nada es al azar: cada cosa dice qué es y cuánto cuesta."
func _pest(i: int, y := 0.0) -> void:
	cual = i; duda = ""; _di(NADA); _pinta(y)
func _pinta(yy := 0.0) -> void:
	for k in pest.size(): pest[k].activo = k == cual; pest[k].queue_redraw()
	var T: Tienda = ui.j.tienda; saldo.queue_redraw(); ui.borra_botones(lista.cont); lista.v = 0.0; var id: String = Tienda.PEST[cual][0]; lista.alto = _viales(T) if id == "viales" else _cosas(T, id); lista.y = yy; lista.ajusta()
func _cosas(T: Tienda, pes: String) -> float:
	var L := Tienda.COSAS.filter(func(d): return d.pest == pes); var w := (lista.size.x - 20.0) / 3.0
	for i in L.size():
		var d: Dictionary = L[i]; var e := T.estado(d); var f := Ficha.new(); f.ui = ui; f.q = d; f.on = e.get("on", false); f.position = Vector2((i % 3) * (w + 10.0), (i / 3) * (H + 10.0)); f.size = Vector2(w, H); f.mouse_filter = Control.MOUSE_FILTER_IGNORE; lista.cont.add_child(f)
		var b := ui.boton(lista.cont, e.t, Rect2(f.position + Vector2(90, H - 56), Vector2(w - 104, 44)), _toca.bind(d)); b.tam = 15; b.nada = e.act == ""; b.sec = true; if e.get("precio"): b.d = {"v": d.v, "id": d.id}; b.pinta = _precio
		elif e.act == "": b.pinta = _quieto
	return ((L.size() + 2) / 3) * (H + 10.0)
func _quieto(b: Interfaz.Boton) -> void: # lo que no se puede tocar: solo dice por qué
	ui.centra(b, ui.f7, b.texto, b.size * .5 + Vector2(0, 5), 14, Color("9ad66a") if b.texto in ["Puesta", "Elegida", "Ya lo tienes"] else Color(Interfaz.HUESO, .5))
func _precio(b: Interfaz.Boton) -> void:
	var si: bool = duda == b.d.id; var c := Interfaz.TINTA if si else Interfaz.CLARO; b.draw_style_box(ui.caja_de(Interfaz.HUESO if si else Color(1, 1, 1, .11), 10, Color(Interfaz.HUESO, .22)), Rect2(Vector2.ZERO, b.size)); var t := ("¿Comprar por %s?" if si else "%s") % ("nada" if b.d.v == 0 else Tienda.mil(b.d.v)); var w := ui.f7.get_string_size(Idioma.t(t), HORIZONTAL_ALIGNMENT_LEFT, -1, 16).x; var x := (b.size.x - w - (0.0 if si else 20.0)) * .5
	if not si: vial(b, Vector2(x + 6, b.size.y * .5), .95, c); x += 20.0
	b.draw_string(ui.f7, Vector2(x, b.size.y * .5 + 6), Idioma.t(t), HORIZONTAL_ALIGNMENT_LEFT, -1, 16, c)
func _toca(d: Dictionary) -> void:
	var T: Tienda = ui.j.tienda; var e := T.estado(d); var ya := Time.get_ticks_msec()
	if e.act == "pon": T.ponte(d); var on: bool = T.estado(d).get("on", false); _di(("Te pusiste: %s." if d.pest == "ropa" else "Elegiste: %s.") % d.n.to_lower() if on else "Te quitaste: %s." % d.n.to_lower()); _pinta(lista.y); return
	if e.act != "compra": return
	if duda != d.id: # primer toque: pregunta; se le olvida a los tres segundos
		duda = d.id; duda_t = ya; ver += 1; var v := ver; for b in lista.cont.get_children(): b.queue_redraw()
		await ui.get_tree().create_timer(3.0).timeout; if v == ver and duda != "": duda = ""; for b in lista.cont.get_children(): b.queue_redraw()
		return
	if ya - duda_t < 250: return # un doble toque sin querer no compra
	duda = ""; ver += 1; var antes := T.viales(); var t := T.compra(d); _di(t, T.viales() < antes or d.v == 0); _pinta(lista.y)
func _viales(T: Tienda) -> float: # cuántos tienes y cómo se ganan
	var w := lista.size.x; var c := Control.new(); c.size = Vector2(w, 420); c.mouse_filter = Control.MOUSE_FILTER_IGNORE; lista.cont.add_child(c)
	c.draw.connect(func():
		c.draw_style_box(ui.caja_de(Color(1, 1, 1, .055), 14, Color(1, 1, 1, .1)), Rect2(0, 0, w, 96)); vial(c, Vector2(46, 49), 2.6, Interfaz.CLARO); c.draw_string(ui.f7, Vector2(86, 46), Idioma.t("%s Viales" % Tienda.mil(T.viales())), HORIZONTAL_ALIGNMENT_LEFT, -1, 25, Interfaz.CLARO)
		c.draw_string(ui.f5, Vector2(86, 72), Idioma.t("Llevas %d %s entrando. Mañana te tocan %d." % [T.racha, "día" if T.racha == 1 else "días seguidos", mini(120, 50 + 10 * T.racha)]), HORIZONTAL_ALIGNMENT_LEFT, -1, 15, Color(Interfaz.HUESO, .74)); c.draw_string(ui.f7, Vector2(4, 134), Idioma.t("Cómo se ganan"), HORIZONTAL_ALIGNMENT_LEFT, -1, 17, Interfaz.CLARO)
		for i in Tienda.GANA.size(): var y := 150.0 + i * 52.0; c.draw_style_box(ui.caja_de(Color(1, 1, 1, .04), 10, Color(1, 1, 1, .07)), Rect2(0, y, w, 46)); c.draw_string(ui.f7, Vector2(18, y + 29), Idioma.t(Tienda.GANA[i][0]), HORIZONTAL_ALIGNMENT_LEFT, -1, 15, Interfaz.CLARO); ui.derecha(c, ui.f5, Tienda.GANA[i][1], Vector2(w - 18, y + 29), 15, Color(Interfaz.HUESO, .8)))
	return 420.0
