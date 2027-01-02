class_name Mapa extends RefCounted
# Mapa grande de todo el mundo: un dedo lo mueve, dos dedos lo acercan, y se abre tocando el mapa redondo.
const L := 3000.0 # metros del centro a la orilla del dibujo
const LC := 374.0 # y de la ciudad, que lleva su dibujo más fino
var ui: Hud; var p: Panel; var plano := Plano.new(); var b_tu: Interfaz.Boton; var sitios := []
class Plano extends Control:
	var M: Mapa; var tex: Texture2D; var mun: Texture2D; var c := Vector2.ZERO; var e := 2.2; var v := Vector2.ZERO; var T := {}; var va := {} # T: dedos; va: a dónde se mueve solo {"e", "c", "q"}
	func a(q: Vector2) -> Vector2: return (q - c) * e + size * .5
	func de(q: Vector2) -> Vector2: return (q - size * .5) / e + c
	func e_min() -> float: return size.y / (L * 2.0)
	func borde(q: Vector2, z: float) -> Vector2: var h := size * .5 / z; return Vector2(0.0 if h.x >= L else clampf(q.x, h.x - L, L - h.x), 0.0 if h.y >= L else clampf(q.y, h.y - L, L - h.y))
	func baja(i: int, q: Vector2) -> void: v = Vector2.ZERO; va = {}; T[i] = q - global_position
	func sube(i: int) -> void: T.erase(i); set_process(true)
	func mueve(i: int, q: Vector2, r: Vector2) -> void:
		if not T.has(i): return
		q -= global_position; var otro: Variant = null
		for k in T: if k != i: otro = T[k]; break
		if otro != null: # dos dedos: el punto entre ambos se queda bajo los dedos
			var m0: Vector2 = (T[i] + otro) * .5; var m1: Vector2 = (q + otro) * .5; var k: float = maxf(20.0, (q - otro).length()) / maxf(20.0, (T[i] - otro).length()); var w := de(m0)
			if (e < e_min() and k < 1.0) or (e > 7.0 and k > 1.0): k = pow(k, .35)
			e = clampf(e * k, e_min() * .7, 10.0); c = w - (m1 - size * .5) / e
		else:
			var b := borde(c, e); var d := -r / e
			for x in 2: if absf(c[x] - b[x]) > .01 and signf(d[x]) == signf(c[x] - b[x]): d[x] *= .35
			c += d; v = v.lerp(d / maxf(get_process_delta_time(), .004), .4)
		T[i] = q; queue_redraw()
	func lleva(z: float, centro := Vector2.INF, q := Vector2.INF) -> void: # se acerca con suavidad hasta z; q = punto de la pantalla que se queda quieto
		v = Vector2.ZERO; va = {"e": clampf(z, e_min(), 7.0)}; set_process(true)
		if centro != Vector2.INF: va.c = centro
		else: va.q = size * .5 if q == Vector2.INF else q; va.w = de(va.q)
	func _process(dt: float) -> void:
		if T.size(): return
		var k := 1.0 - exp(-13.0 * dt); var e0 := e; var c0 := c
		if va:
			e = lerpf(e, va.e, k); if va.has("c"): c = c.lerp(borde(va.c, va.e), k)
			else: c = va.w - (va.q - size * .5) / e
			if absf(e - va.e) < .002 * e and (not va.has("c") or c.distance_to(borde(va.c, va.e)) < .05): va = {}
		else:
			c += v * dt; v *= exp(-4.5 * dt); var z := clampf(e, e_min(), 7.0); if z != e: e = lerpf(e, z, k); if absf(e - z) < .001: e = z
			var b := borde(c, e); if not b.is_equal_approx(c): c = c.lerp(b, k); v *= exp(-14.0 * dt)
		if e != e0 or c.distance_to(c0) > .0005: queue_redraw()
		elif not va: set_process(false)
	func _draw() -> void:
		draw_rect(Rect2(Vector2.ZERO, size), Color8(30, 33, 31)); draw_texture_rect(mun, Rect2(a(Vector2(-L, -L)), Vector2(L, L) * 2.0 * e), false); var s0 := tex.get_size() * (LC / 840.0); draw_texture_rect_region(tex, Rect2(a(Vector2(-LC, -LC)), Vector2(LC, LC) * 2.0 * e), Rect2(tex.get_size() * .5 - s0, s0 * 2.0)); var cerca := e > .6; var ui := M.ui; var P := Vector2(ui.yo.p.x, ui.yo.p.z)
		if cerca: for o in ui.j.cosas.vistos: draw_rect(Rect2(a(Vector2(o.p.x, o.p.z)) - Vector2(2, 2), Vector2(4, 4)), Color("ffd36a"))
		if cerca: for z in ui.j.zombies.zs: if z.p.distance_to(P) < 60.0: draw_circle(a(z.p), 3.5, Color("ff4a3a"), true, -1, true)
		var usados: Array[Rect2] = []
		for s in M.sitios: # los importantes primero; los letreros que se encimarían se guardan hasta que te acerques
			if e < s.z or e > s.zm: continue
			var q := a(s.p); if not Rect2(Vector2(-60, -30), size + Vector2(120, 60)).has_point(q): continue
			var g: bool = s.g; var R := (15.0 if g else 12.0) * (1.0 if e > .25 else .8); if s.k == "": R = -14.0
			else: draw_circle(q, R + 1.5, Color(0, 0, 0, .45), true, -1, true); draw_circle(q, R, s.col, true, -1, true); _signo(s.k, q, R * .52)
			if not g and e < (1.9 if s.zm > 90.0 and absf(s.p.x) < LC and absf(s.p.y) < LC else .3): continue
			var tam := 21 if s.k == "" else (18 if g else 16); var an: float = ui.f7.get_string_size(Idioma.t(s.n), HORIZONTAL_ALIGNMENT_LEFT, -1, tam).x; var r := Rect2(q + Vector2(-an * .5 - 4, R + 4), Vector2(an + 8, tam + 5))
			if usados.any(func(u): return u.intersects(r)): continue
			usados.append(r); var b := Vector2(r.position.x + 4, r.position.y + tam); draw_string_outline(ui.f7, b, s.n, HORIZONTAL_ALIGNMENT_LEFT, -1, tam, 6, Color(.05, .055, .05, .85)); draw_string(ui.f7, b, Idioma.t(s.n), HORIZONTAL_ALIGNMENT_LEFT, -1, tam, Interfaz.CLARO)
		for m in ui.j.marcas(): # a quién hay que ir a buscar
			var q := a(m.p).clamp(Vector2(22, 22), size - Vector2(22, 22)); draw_circle(q, 15, Color(0, 0, 0, .5), true, -1, true); draw_circle(q, 12, m.c, true, -1, true); ui.centra(self, ui.f7, "X" if m.has("x") else "!", q + Vector2(0, 7), 20, Color("17150f")); var an: float = ui.f7.get_string_size(Idioma.t(m.n), HORIZONTAL_ALIGNMENT_LEFT, -1, 17).x; var b := Vector2(clampf(q.x - an * .5, 8, size.x - an - 8), q.y + 32)
			draw_string_outline(ui.f7, b, m.n, HORIZONTAL_ALIGNMENT_LEFT, -1, 17, 6, Color(.05, .055, .05, .85)); draw_string(ui.f7, b, Idioma.t(m.n), HORIZONTAL_ALIGNMENT_LEFT, -1, 17, m.c)
		# tú, apuntando a donde miras
		var t := a(P); var f := Vector2(-sin(ui.yo.cy), -cos(ui.yo.cy)); var l := f.orthogonal(); draw_circle(t, 17, Color(1, 1, 1, .22), true, -1, true)
		for w in [[3.5, Color(.05, .055, .05, .9)], [0.0, Color.WHITE]]: var x: float = w[0]; draw_colored_polygon([t + f * (13 + x * 1.6), t - f * (9 + x) + l * (9 + x), t - f * 4.5, t - f * (9 + x) - l * (9 + x)], w[1])
		# escala
		var m := 1000.0; for w in [500.0, 200.0, 100.0, 50.0, 20.0, 10.0]: if m * e > 200.0: m = w
		var y := size.y - 26.0; var x0 := 24.0; var x1 := x0 + m * e
		for w in [[5.0, Color(0, 0, 0, .6)], [2.0, Interfaz.CLARO]]: draw_polyline([Vector2(x0, y - 6), Vector2(x0, y), Vector2(x1, y), Vector2(x1, y - 6)], w[1], w[0], true)
		var tx := "%d m" % roundi(m); draw_string_outline(ui.f7, Vector2(x0 + 8, y - 8), tx, HORIZONTAL_ALIGNMENT_LEFT, -1, 14, 6, Color(0, 0, 0, .7)); draw_string(ui.f7, Vector2(x0 + 8, y - 8), Idioma.t(tx), HORIZONTAL_ALIGNMENT_LEFT, -1, 14, Interfaz.CLARO)
	func _signo(k: String, q: Vector2, r: float) -> void:
		var o := Color("17150f")
		match k:
			"casa": draw_colored_polygon([q + Vector2(0, -r * 1.25), q + Vector2(r * 1.25, -r * .1), q + Vector2(r * .8, -r * .1), q + Vector2(r * .8, r), q + Vector2(-r * .8, r), q + Vector2(-r * .8, -r * .1), q + Vector2(-r * 1.25, -r * .1)], o)
			"cruz": draw_rect(Rect2(q - Vector2(r, r * .34), Vector2(r * 2, r * .68)), o); draw_rect(Rect2(q - Vector2(r * .34, r), Vector2(r * .68, r * 2)), o)
			"llave": draw_line(q + Vector2(-r, r) * .8, q + Vector2(r, -r) * .35, o, r * .5, true); draw_arc(q + Vector2(r, -r) * .55, r * .5, -PI * .05, PI * 1.55, 20, o, r * .38, true)
			"bolsa": draw_rect(Rect2(q - Vector2(r * .85, r * .35), Vector2(r * 1.7, r * 1.35)), o); draw_arc(q - Vector2(0, r * .35), r * .5, PI, TAU, 16, o, r * .3, true)
			"arbol": draw_circle(q - Vector2(0, r * .35), r * .85, o, true, -1, true); draw_rect(Rect2(q + Vector2(-r * .17, r * .3), Vector2(r * .34, r * .85)), o)
			"avion": draw_colored_polygon([q + Vector2(0, -r * 1.3), q + Vector2(r * .25, -r * .5), q + Vector2(r * 1.3, r * .3), q + Vector2(r * 1.3, r * .6), q + Vector2(r * .25, r * .3), q + Vector2(r * .2, r * .8), q + Vector2(r * .55, r * 1.15), q + Vector2(-r * .55, r * 1.15), q + Vector2(-r * .2, r * .8), q + Vector2(-r * .25, r * .3), q + Vector2(-r * 1.3, r * .6), q + Vector2(-r * 1.3, r * .3), q + Vector2(-r * .25, -r * .5)], o)
			"gas": draw_rect(Rect2(q + Vector2(-r * .9, -r), Vector2(r * 1.15, r * 2)), o); draw_polyline([q + Vector2(r * .25, 0), q + Vector2(r * .7, 0), q + Vector2(r * .7, r * .7), q + Vector2(r * 1.05, r * .7), q + Vector2(r * 1.05, -r * .5), q + Vector2(r * .65, -r * .95)], o, r * .24, true)
			"fabrica": draw_colored_polygon([q + Vector2(-r * 1.1, r), q + Vector2(-r * 1.1, -r * 1.1), q + Vector2(-r * .6, -r * 1.1), q + Vector2(-r * .5, -r * .1), q + Vector2(r * .2, -r * .6), q + Vector2(r * .2, -r * .1), q + Vector2(r * 1.1, -r * .6), q + Vector2(r * 1.1, r)], o)
			"torre": draw_polyline([q + Vector2(-r * .7, r), q + Vector2(-r * .35, -r * .2), q + Vector2(r * .35, -r * .2), q + Vector2(r * .7, r)], o, r * .28, true); draw_rect(Rect2(q + Vector2(-r * .6, -r * 1.0), Vector2(r * 1.2, r * .8)), o)
			"campa": draw_colored_polygon([q + Vector2(0, -r), q + Vector2(r * 1.2, r * .9), q + Vector2(r * .35, r * .9), q + Vector2(0, r * .1), q + Vector2(-r * .35, r * .9), q + Vector2(-r * 1.2, r * .9)], o)
			"granja": draw_colored_polygon([q + Vector2(0, -r * 1.15), q + Vector2(r * .8, -r * .6), q + Vector2(r * 1.05, r * .1), q + Vector2(r * 1.05, r), q + Vector2(r * .4, r), q + Vector2(r * .4, r * .1), q + Vector2(-r * .4, r * .1), q + Vector2(-r * .4, r), q + Vector2(-r * 1.05, r), q + Vector2(-r * 1.05, r * .1), q + Vector2(-r * .8, -r * .6)], o)
			"tren": draw_rect(Rect2(q + Vector2(-r * .8, -r * 1.05), Vector2(r * 1.6, r * 1.6)), o); draw_line(q + Vector2(-r * .5, r * .6), q + Vector2(-r * .9, r * 1.2), o, r * .28, true); draw_line(q + Vector2(r * .5, r * .6), q + Vector2(r * .9, r * 1.2), o, r * .28, true)
			"cama": draw_rect(Rect2(q + Vector2(-r * 1.2, 0), Vector2(r * 2.4, r * .55)), o); draw_rect(Rect2(q + Vector2(-r * 1.2, -r * .9), Vector2(r * .3, r * 1.9)), o); draw_rect(Rect2(q + Vector2(r * .9, 0), Vector2(r * .3, r)), o); draw_circle(q + Vector2(-r * .5, -r * .35), r * .33, o, true, -1, true)
			"ancla": draw_line(q + Vector2(0, -r * .7), q + Vector2(0, r), o, r * .3, true); draw_arc(q + Vector2(0, -r * .9), r * .3, 0, TAU, 16, o, r * .22, true); draw_arc(q + Vector2(0, r * .1), r * .9, PI * .08, PI * .92, 18, o, r * .3, true)
			"escudo": draw_colored_polygon([q + Vector2(-r, -r), q + Vector2(r, -r), q + Vector2(r, r * .15), q + Vector2(0, r * 1.2), q + Vector2(-r, r * .15)], o)
func arma(h: Hud) -> void:
	ui = h; p = ui.caja(900, 600); plano.M = self; plano.tex = load("res://ui/mapa_ciudad.png"); plano.mun = load("res://ui/mapa_mundo.png"); plano.clip_contents = true; plano.texture_filter = CanvasItem.TEXTURE_FILTER_LINEAR_WITH_MIPMAPS; plano.mouse_filter = Control.MOUSE_FILTER_IGNORE; plano.set_process(false); p.add_child(plano); p.set_meta("plano", plano)
	var d: Dictionary = ui.j.ciudad.dat; _pon("Refugio", "casa", Vector2(d.refugio.x, d.refugio.z), Color("9fd39a"), true); _pon("Parque", "arbol", Vector2(d.parque.x, d.parque.z), Color("9ccb7f"), true, .8)
	var que := {}; for s in d.revisa: if s.k in ["pharmacy", "hardware", "shopShelf"]: que[ui.j.mundo.cuarto(Vector2(s.x, s.z), 0.0)] = s.k
	for q in que: if q: var k: Array = {"pharmacy": ["Farmacia", "cruz", Color("8fd0c0")], "hardware": ["Ferretería", "llave", Color("d9c38a")], "shopShelf": ["Tienda", "bolsa", Color("c9c4b6")]}[que[q]]; _pon(k[0], k[1], Vector2(q.x0 + q.x1, q.z0 + q.z1) * .5, k[2], false, 1.0)
	for q in d.retenes: _pon("Retén militar", "escudo", Vector2(q.x, q.z), Color("c5b06a"), false, 1.0)
	_mundo()
	for b in [["cerrar", func(): abre(false)], ["mas", func(): plano.lleva((plano.va.e if plano.va else plano.e) * 2.0)], ["menos", func(): plano.lleva((plano.va.e if plano.va else plano.e) / 2.0)], ["tu", func(): plano.lleva(maxf(plano.e, 2.2 if Mundo.es_ciudad(_yo()) else 1.0), _yo())]]:
		var o := ui.boton(p, "", Rect2(0, 0, 54, 54), b[1]); o.d = {"s": b[0]}; o.pinta = _boton; o.hondo = .92
	acomoda()
func _pon(n: String, k: String, q: Vector2, col: Color, g := false, z := 0.0, zm := 99.0) -> void: sitios.append({"n": n, "k": k, "p": q, "col": col, "g": g, "z": z, "zm": zm}) # z, zm: entre qué acercamientos se ve
func _mundo() -> void: # lugares de fuera de la ciudad, de los más grandes a los más chicos
	var cl := Color("c9c4b6"); var mi := Color("c5b06a"); var ve := Color("a9c27e"); var az := Color("8fb8d0")
	for q in [["Aeropuerto", "avion", 650, -660, az], ["Base militar", "escudo", 2240, -470, mi], ["Plaza Las Fuentes", "bolsa", -105, 690, cl], ["Hospital General", "cruz", 2105, 1395, Color("8fd0c0")], ["Pueblo San Isidro", "casa", 2310, 1850, cl], ["Bahía Serena", "ancla", 2760, 1960, az], ["Embotelladora Chispa Verde", "fabrica", 975, -150, ve], ["Motel El Descanso", "cama", 1620, 2897, cl]]: _pon(q[0], q[1], Vector2(q[2], q[3]), q[4], true)
	for q in [["Sierra Norte", 300, -2250, .55], ["Lago Azul", -1650, -1450, 1.6], ["Bosque Viejo", -2150, -560, .55], ["Granjas del Sur", -330, 1950, .55], ["Desierto", 2080, 2330, .55], ["Río Claro", 1075, 1560, .8], ["Nueva Aurora", -2131, 1750, .3]]: _pon(q[0], "", Vector2(q[1], q[2]), Color.WHITE, true, 0.0, q[3])
	for q in [["Barrio Alto", -2130, 1040], ["Centro de Nueva Aurora", -2130, 2060], ["Distrito Financiero", -2130, 2500], ["Colonia Los Álamos", -2795, 1500], ["Colonia Las Lomas", -2130, 668], ["Colonia El Mirador", -1470, 1500]]: _pon(q[0], "", Vector2(q[1], q[2]), Color.WHITE, true, .3, 1.6)
	for q in [["Hospital Metropolitano", "cruz", -1765, 1200, Color("8fd0c0")], ["El Bastión", "escudo", -2375, 1394.2, Color("9fd39a")], ["Torre Aurora", "torre", -2131, 2040.8, cl], ["Estación Central", "tren", -1887, 2170.2, cl], ["Plaza Luminosa", "", -1826, 2214.7, cl], ["Parque Central", "arbol", -2131, 1588, ve], ["Plaza de la Aurora", "", -2131, 2835, cl]]: _pon(q[0], q[1], Vector2(q[2], q[3]), q[4], true, .18)
	for q in [["Comisaría", "escudo", -2497, 1070.8, mi], ["Bomberos", "escudo", -1887, 1006.2, mi], ["Escuela Primaria Aurora", "casa", -2253, 1006.2, cl], ["Supermercado La Canasta", "bolsa", -2009, 1135.5, cl], ["Catedral de San Gabriel", "casa", -2375, 1588.2, cl], ["Museo de la Ciudad", "casa", -1887, 1588.2, cl]]: _pon(q[0], q[1], Vector2(q[2], q[3]), q[4], false, .25)
	for q in [["Retén militar", "escudo", 1731, 40, mi], ["Helicóptero caído", "escudo", 1700, 1550, mi], ["Estación del tren", "tren", 2618, 1940, cl], ["Tren detenido", "tren", 2600, 560, cl], ["Torre de guardabosques", "torre", 250, -1930, ve], ["Torre de vigilancia", "torre", 2100, 900, ve], ["Campamento abandonado", "campa", -1640, -40, ve], ["Cabaña del lago", "casa", -1335, -1330, ve], ["Cabaña de cazadores", "casa", -2250, 360, ve], ["Faro", "torre", 2762, 1790, az], ["Caseta de cobro", "casa", 1879, 487, cl]]: _pon(q[0], q[1], Vector2(q[2], q[3]), q[4], false, .18)
	for q in [[-23, 636], [-1064, 13], [678, -42], [-1565, 75], [-22, -608], [106, 1770], [1904, 2926]]: _pon("Gasolinera", "gas", Vector2(q[0], q[1]), Color("d9c38a"), false, .18)
	for q in [[-1202, 197], [398, -909], [-1659, -320], [-2455, 235], [1546, 134], [2245, 28], [-1378, -982], [-2395, -514], [803, 623]]: _pon("Rancho", "granja", Vector2(q[0], q[1]), ve, false, .18)
	for q in [[799, 1918], [-617, 1460], [359, 2376], [937, 1604], [642, 1351], [-1015, 1326], [-255, 1774], [-168, 2688], [-975, 2561], [-561, 2551]]: _pon("Granja", "granja", Vector2(q[0], q[1]), ve, false, .18)
func _yo() -> Vector2: return Vector2(ui.yo.p.x, ui.yo.p.z)
func _boton(b: Interfaz.Boton) -> void:
	b.draw_style_box(ui.caja_de(Color(Interfaz.TINTA, .88), 14, Color(Interfaz.HUESO, .2)), Rect2(Vector2.ZERO, b.size)); var c := b.size * .5; var k := Interfaz.CLARO
	match b.d.s:
		"cerrar": for v in [Vector2(1, 1), Vector2(1, -1)]: b.draw_line(c - v * 9, c + v * 9, k, 2.6, true)
		"mas": b.draw_line(c - Vector2(11, 0), c + Vector2(11, 0), k, 2.6, true); b.draw_line(c - Vector2(0, 11), c + Vector2(0, 11), k, 2.6, true)
		"menos": b.draw_line(c - Vector2(11, 0), c + Vector2(11, 0), k, 2.6, true)
		"tu":
			b.draw_arc(c, 9, 0, TAU, 40, k, 2.4, true); b.draw_circle(c, 3, k, true, -1, true)
			for i in 4: var v := Vector2.from_angle(i * PI / 2); b.draw_line(c + v * 9, c + v * 14, k, 2.4, true)
func acomoda() -> void:
	var v := ui.raiz.size if ui.raiz.size.x > 10 else ui.get_viewport().get_visible_rect().size; var iz := ui.mini.position.x; var ar := ui.mini.position.y; p.position = Vector2(iz, ar); p.size = Vector2(v.x - iz * 2, v.y - ar * 2); p.pivot_offset = Vector2(75, 75)
	plano.position = Vector2(8, 8); plano.size = p.size - Vector2(16, 16); var y := 20.0; var n := 0
	for b in p.get_children(): if b is Interfaz.Boton: b.position = Vector2(p.size.x - 74, y); n += 1; y += 78.0 if n == 1 else 62.0
func abre(si: bool) -> void:
	if si and (not ui.yo.vivo or ui.en_prueba or ui.de_arriba()): return
	if si and plano.e == 2.2 and not Mundo.es_ciudad(_yo()): plano.e = .6 # afuera todo queda lejos
	if si: ui.suelta_todo(); acomoda(); plano.T.clear(); plano.va = {}; plano.v = Vector2.ZERO; plano.e = maxf(plano.e, plano.e_min()); plano.c = plano.borde(_yo(), plano.e); plano.queue_redraw()
	ui.anima(p, si); ui.j.pon_pausa(si)
