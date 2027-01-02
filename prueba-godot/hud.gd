class_name Hud extends Interfaz
# Pantalla de juego: mapa redondo, estado, armas, mochila, botones de acción y avisos (mismo acomodo que el juego original).
const CANTO := 7
var yo: Jugador; var mini: Mini; var estado := Control.new(); var armas: Array[Boton] = []; var ranuras: Array[Boton] = []; var b_inv: Boton; var b_pausa: Boton; var b_balas: Boton
var b_fuego: Boton; var b_apunta: Boton; var b_usar: Boton; var b_corre: Boton; var b_salta: Boton; var b_agacha: Boton; var b_acuesta: Boton; var b_recarga: Boton; var b_gas: Boton; var b_freno: Boton; var hora := Control.new(); var hora_v := []; var tablero := Control.new(); var tab_v := []
var cruz := Control.new(); var toast := Letrero.new(); var letrero := Letrero.new(); var bajas := Letrero.new(); var dolor := ColorRect.new(); var sangre := TextureRect.new(); var sangre_k := 0.0; var muerte: Panel
var portada: Portada; var registro: Registro; var ajustes: Ajustes; var duda: Panel; var duda_de: Panel = null; var cre_de: Panel = null; var sub_p: Label; var mochila: Mochila; var mapa: Mapa; var charla: Charla; var obj: Boton; var obj_v := {}; var obj_p := []; var cartel := Cartel.new(); var diario: Diario; var vitrina: Vitrina; var b_foco: Boton; var negro := ColorRect.new(); var b_mapa: Boton; var sucio := true; var juegan: Array = []; var t_lento := 0.0; var t_toast := 0.0; var visto := []; var ultima := ""
class Letrero extends Control: # aviso corto en una pastilla; con "p" muestra el avance de un trabajo
	var ui: Interfaz; var t := ""; var tam := 14; var p := -1.0; var ancho := 620.0; var radio := 18; var hueco := Vector2(18, 9); var tb: Tween
	func pon(s: String) -> void:
		if s == t: return
		t = s; if s == "": visible = false; return
		var q := ui.f7.get_multiline_string_size(Idioma.t(s), HORIZONTAL_ALIGNMENT_CENTER, ancho, tam); size = (q + hueco * 2.0).ceil(); position.x = roundf((ui.raiz.size.x - size.x) * .5); visible = true; queue_redraw()
	func _draw() -> void:
		draw_style_box(ui.caja_de(Color(.063, .067, .075, .62), radio), Rect2(Vector2.ZERO, size))
		if p >= 0.0: draw_style_box(ui.caja_de(Color(Interfaz.HUESO, .4), radio, Color(0, 0, 0, 0), 0), Rect2(Vector2.ZERO, Vector2(maxf(size.x * p, radio * 2.0), size.y)))
		draw_multiline_string(ui.f7, Vector2(hueco.x, hueco.y + ui.f7.get_ascent(tam)), Idioma.t(t), HORIZONTAL_ALIGNMENT_CENTER, size.x - hueco.x * 2.0, tam, -1, Interfaz.CLARO)
class Mini extends Control: # mapa redondo que gira contigo, con rosa de los vientos
	const E := 1.25 # puntos por metro
	var ui: Hud; var fondo := ColorRect.new(); var m := ShaderMaterial.new()
	func _init() -> void:
		size = Vector2(150, 150); mouse_filter = MOUSE_FILTER_IGNORE; fondo.size = size; fondo.mouse_filter = MOUSE_FILTER_IGNORE; fondo.show_behind_parent = true; m.shader = load("res://sombreado/mapa.gdshader"); m.set_shader_parameter("mapa", load("res://ui/mapa_ciudad.png")); m.set_shader_parameter("afuera", load("res://ui/mapa_mundo.png")); m.set_shader_parameter("mundo", 840.0); fondo.material = m; add_child(fondo)
	func pon() -> void:
		var y := ui.yo; m.set_shader_parameter("centro", Vector2(y.p.x, y.p.z)); m.set_shader_parameter("giro", -y.cy); m.set_shader_parameter("metros", size.x / E); queue_redraw()
	func punto(q: Vector2) -> Vector2: var y := ui.yo; return (q - Vector2(y.p.x, y.p.z)).rotated(y.cy) * E
	func _draw() -> void:
		var c := size * .5; var R := c.x - 15.0
		for o in ui.j.cosas.vistos: var q := punto(Vector2(o.p.x, o.p.z)); if q.length() < R - 2: draw_rect(Rect2(c + q - Vector2(1.5, 1.5), Vector2(3, 3)), Color("ffd36a"))
		for v in ui.j.autos.L: if v.d < 90.0 and v != ui.yo.auto: var q := punto(Vector2(v.p.x, v.p.z)); if q.length() < R - 3: draw_set_transform(c + q, -v.ry + ui.yo.cy, Vector2.ONE); draw_rect(Rect2(-4, -2, 8, 4), Color("8fd0ff")); draw_set_transform(Vector2.ZERO, 0.0, Vector2.ONE)
		for w in ui.j.tienda.huele: var q := punto(w); if q.length() < R - 2: draw_circle(c + q, 1.8, Color("7dff6a"), true, -1, true)
		for z in ui.j.zombies.zs: var q := punto(z.p); if q.length() < R - 2: draw_circle(c + q, 2.2, Color("ff4a3a"), true, -1, true)
		for u in ui.j.colonia.gente.L: if u.est == "casa" and not u.oculto: var q := punto(u.p); if q.length() < R - 2: draw_circle(c + q, 2.2, Color("9fd39a"), true, -1, true)
		draw_arc(c, R + 7.5, 0, TAU, 72, Color(.047, .055, .055, .66), 15.0, true); var g := -ui.yo.cy # el norte es -Z
		for i in 24:
			if i % 6 == 0: continue
			var a := i * PI / 12 - g; var v := Vector2(sin(a), -cos(a)); draw_line(c + v * (c.x - 3), c + v * (c.x - 3 - (3.0 if i % 3 else 6.5)), Color(Interfaz.CLARO, .6), 1.0, true)
		var n := Vector2(sin(-g), -cos(-g)); var l := n.orthogonal(); draw_colored_polygon([c + n * (R + .5), c + n * (R - 6) + l * 4.5, c + n * (R - 6) - l * 4.5], Color("ff6a58"))
		for i in 4: var a := i * PI / 2 - g; ui.centra(self, ui.f7, ["N", "E", "S", "O"][i], c + Vector2(sin(a), -cos(a)) * (R + 7) + Vector2(0, 4.6), 13, Color("ff8a7a") if i == 0 else Interfaz.CLARO)
		for m2: Dictionary in ui.j.marcas(): var q := punto(m2.p); var fu := q.length() > R - 4; q = q.limit_length(R + (2.0 if fu else 0.0)); draw_circle(c + q, 5.6, Color(.05, .055, .05, .9), true, -1, true); draw_circle(c + q, 4.2, m2.c, true, -1, true)
		draw_arc(c, c.x - 1, 0, TAU, 96, Color(1, 1, 1, .35), 2.0, true); draw_colored_polygon([c + Vector2(0, -5), c + Vector2(4, 4), c + Vector2(-4, 4)], Color.WHITE)
# ---------------------------------------------------------------- armado
func arma(juego: Node3D) -> void:
	j = juego; yo = j.yo
	for c: Control in [dolor, sangre]: c.set_anchors_preset(Control.PRESET_FULL_RECT); c.mouse_filter = Control.MOUSE_FILTER_IGNORE; c.modulate.a = 0.0; c.visible = false; raiz.add_child(c)
	var mt := ShaderMaterial.new(); mt.shader = load("res://sombreado/dolor.gdshader"); dolor.material = mt; sangre.texture = load("res://tex/sangre_pantalla.png"); sangre.stretch_mode = TextureRect.STRETCH_SCALE; sangre.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	cruz.size = Vector2(60, 60); cruz.mouse_filter = Control.MOUSE_FILTER_IGNORE; cruz.draw.connect(_cruz); raiz.add_child(cruz); mando = Mando.new(); mando.set_anchors_preset(Control.PRESET_FULL_RECT); mando.mouse_filter = Control.MOUSE_FILTER_IGNORE; raiz.add_child(mando)
	mini = Mini.new(); mini.ui = self; raiz.add_child(mini); b_mapa = boton(raiz, "", Rect2(0, 0, 150, 150), func(): mapa.abre(true), true); b_mapa.pinta = _mini; estado.size = Vector2(180, 122); estado.mouse_filter = Control.MOUSE_FILTER_IGNORE; estado.draw.connect(_estado); raiz.add_child(estado); med = Medidor.new(); med.ui = self; med.size = Vector2(176, 42); med.mouse_filter = Control.MOUSE_FILTER_IGNORE; raiz.add_child(med)
	for q: Letrero in [bajas, toast, letrero]: q.ui = self; q.mouse_filter = Control.MOUSE_FILTER_IGNORE; q.visible = false; raiz.add_child(q)
	bajas.tam = 12; bajas.hueco = Vector2(14, 7); letrero.tam = 15; letrero.radio = 12; letrero.hueco = Vector2(16, 9)
	# armas y mochila
	for i in 5: var b := boton(raiz, "", Rect2(0, 0, [123, 123, 89, 89, 62][i], 60), Callable()); b.pinta = _celda_arma; b.hondo = .95; armas.append(b); b.toque = func(): _toca_arma(b)
	b_inv = boton(raiz, "", Rect2(0, 0, 52, 52), func(): inventario(true)); b_inv.pinta = _cuadro; b_inv.d = {"ic": "mochila"}; b_pausa = boton(raiz, "", Rect2(0, 0, 52, 52), func(): pausa(true)); b_pausa.pinta = _cuadro; b_pausa.d = {"ic": "pausa"}
	for k in ["can", "water", "med"]: var b := boton(raiz, "", Rect2(0, 0, 58, 58), Callable()); b.pinta = _ranura; b.d = {"k": k}; b.hondo = .92; ranuras.append(b); b.toque = func(): yo.usa(k)
	b_balas = boton(raiz, "", Rect2(0, 0, 170, 56), Callable()); b_balas.pinta = _balas; b_balas.toque = func(): yo.cambia()
	# botones de acción: [texto, icono, qué hace al tocar]
	b_fuego = _accion("DISPARAR", "bala", 116, func(): yo.b_fuego = true); b_fuego.suelto = func(): yo.b_fuego = false
	b_apunta = _accion("APUNTAR", "aim", 72, func(): yo.b_apunta = not yo.b_apunta); b_corre = _accion("CORRER", "run", 72, func(): yo.b_corre = not yo.b_corre; if yo.b_corre and yo.pie > 0: yo.postura(0))
	b_recarga = _accion("RECARGAR", "recarga", 72, func(): yo.recargar()); b_usar = _accion("USAR", "usar", 72, func(): j.usa()); b_salta = _accion("BRINCAR", "jump", 72, func(): yo.salta())
	b_agacha = _accion("AGACHAR", "crouch", 72, func(): yo.postura(0 if yo.pie == 1 else 1)); b_acuesta = _accion("ACOSTAR", "prone", 72, func(): yo.postura(0 if yo.pie == 2 else 2))
	b_gas = _accion("ACELERAR", "acelera", 116, func(): yo.b_gas = true)
	b_freno = _accion("FRENAR", "freno", 92, func(): yo.b_freno = true); b_gas.visible = false; b_freno.visible = false
	b_gas.suelto = func(): yo.b_gas = false
	b_freno.suelto = func(): yo.b_freno = false
	tablero.size = Vector2(330, 46); tablero.mouse_filter = Control.MOUSE_FILTER_IGNORE; tablero.visible = false; tablero.draw.connect(_tablero); raiz.add_child(tablero)
	hora.size = Vector2(150, 42); hora.mouse_filter = Control.MOUSE_FILTER_IGNORE; hora.draw.connect(_hora); raiz.add_child(hora)
	obj = boton(raiz, "", Rect2(0, 0, 250, 40), func(): diario.abre(true)); obj.pinta = _objetivo; obj.hondo = .98; cartel.ui = self; raiz.add_child(cartel)
	b_foco = boton(raiz, "", Rect2(0, 0, 52, 52), func(): j.tiempo.apagada = not j.tiempo.apagada; b_foco.queue_redraw()); b_foco.pinta = _foco; b_foco.visible = false
	juegan = [hora, obj, mando, cruz, mini, b_mapa, estado, bajas, letrero, b_inv, b_pausa, b_balas, b_fuego, b_apunta, b_corre, b_recarga, b_usar, b_salta, b_agacha, b_acuesta, b_foco] + armas + ranuras
	sombra = ColorRect.new(); sombra.color = Color(.024, .027, .035, 0.0); sombra.set_anchors_preset(Control.PRESET_FULL_RECT); sombra.mouse_filter = Control.MOUSE_FILTER_IGNORE; sombra.visible = false; raiz.add_child(sombra); _ventanas(); toast.move_to_front(); negro.color = Color(0, 0, 0, 1); negro.modulate.a = 0.0; negro.visible = false; negro.set_anchors_preset(Control.PRESET_FULL_RECT); negro.mouse_filter = Control.MOUSE_FILTER_IGNORE; raiz.add_child(negro); aviso = texto(raiz, "", 0, 0, 17, true); aviso.add_theme_constant_override("outline_size", 6); aviso.add_theme_color_override("font_outline_color", Color(TINTA, .8)); acomoda(); get_viewport().size_changed.connect(acomoda)
func _accion(t: String, k: String, d: float, f: Callable) -> Boton: var b := boton(raiz, t, Rect2(0, 0, d, d), Callable(), true); b.pinta = _redondo; b.d = {"ic": k}; b.hondo = .92; b.mira = true; b.toque = f; return b
func _ventanas() -> void:
	portada = Portada.new(); portada.arma(self); mochila = Mochila.new(); mochila.arma(self); mapa = Mapa.new(); mapa.arma(self); charla = Charla.new(); charla.arma(self); diario = Diario.new(); diario.arma(self); vitrina = Vitrina.new(); vitrina.arma(self)
	panel = caja(392, 430); texto(panel, "Pausa", 24, 18, 25, true); sub_p = texto(panel, "", 24, 53, 14, false, GRIS); boton(panel, "Seguir", Rect2(272, 18, 100, 46), func(): pausa(false)).activo = true; var k := 0
	for q: Array in [["Misiones", "diario", func(): diario.abre(true)], ["Mapa", "mapa", func(): mapa.abre(true)], ["Mochila", "mochila", func(): inventario(true)], ["Tienda", "tienda", func(): vitrina.abre(true)]]: var b := boton(panel, q[0], Rect2(20 + k % 2 * 180, 92 + k / 2 * 94, 172, 86), func(): pausa(false); q[2].call()); b.pinta = _ficha; b.d = {"ic": q[1]}; k += 1
	boton(panel, "Ajustes", Rect2(20, 288, 352, 52), func(): ajustes.abre(true)).sec = true; boton(panel, "Guardar y salir", Rect2(20, 350, 352, 52), func(): anima(panel, false); j.guardado.guarda(true); j.pon_pausa(false); portada.abre()).sec = true
	credi = caja(760, 560); texto(credi, "Créditos", 28, 20, 25, true); var rc := Rueda.new(); rc.position = Vector2(28, 64); rc.size = Vector2(704, 420); credi.add_child(rc); var lc := texto(rc.cont, Creditos.T, 0, 0, 14, false, Color(HUESO, .8), 704); rc.alto = f5.get_multiline_string_size(Idioma.t(Creditos.T), HORIZONTAL_ALIGNMENT_LEFT, 704, 14).y + 24.0; lc.resized.connect(func(): rc.alto = lc.size.y + 12.0)
	boton(credi, "Cerrar", Rect2(28, 500, 150, 44), func(): cierra_algo()).activo = true
	ajustes = Ajustes.new(); ajustes.arma(self); registro = Registro.new(); registro.arma(self); j.cuenta.cambio.connect(func(): if portada.abierta: portada._menu()); credi.move_to_front(); paneles.erase(credi); paneles.append(credi); resul = caja(700, 542); muerte = caja(460, 236); duda = caja(470, 236)
func acomoda() -> void:
	var v := get_viewport().get_visible_rect().size; var ws := Vector2(DisplayServer.window_get_size()); var sa := DisplayServer.get_display_safe_area(); var e := v.x / maxf(ws.x, 1.0); var iz := 16.0; var de := 16.0; var ab := 16.0; var ar := 16.0
	if OS.has_feature("mobile"): iz = maxf(iz, sa.position.x * e + 8); de = maxf(de, (ws.x - sa.end.x) * e + 8); ab = maxf(ab, (ws.y - sa.end.y) * e + 8); ar = maxf(ar, sa.position.y * e + 8)
	var D := Vector2(v.x - de + 16, v.y - ab + 16); var esq := func(b: Control, r: float, a: float) -> void: b.position = D - Vector2(r + b.size.x, a + b.size.y)
	mini.position = Vector2(iz, ar); b_mapa.position = mini.position; if mapa: mapa.acomoda()
	hora.position = Vector2(iz, ar + 158); estado.position = Vector2(iz, ar + 207); obj.position = Vector2(iz + 160, ar + 50); toast.ancho = clampf(v.x - 2.0 * (iz + 424.0) - 36.0, 300.0, 620.0); cartel.acomoda(); b_foco.position = Vector2(v.x - de - 176, ar); med.position = Vector2(iz + 160, ar); bajas.position.y = ar; toast.position.y = ar + 44; letrero.position.y = roundf(v.y * .62)
	b_pausa.position = Vector2(v.x - de - 52, ar); b_inv.position = Vector2(v.x - de - 114, ar); var x := v.x - de - 252; var y := ar + 62; armas[0].position = Vector2(x, y); armas[1].position = Vector2(x + 129, y); armas[2].position = Vector2(x, y + 66); armas[3].position = Vector2(x + 95, y + 66); armas[4].position = Vector2(x + 190, y + 66)
	for i in 3: ranuras[i].position = Vector2(v.x * .5 - 95 + i * 66, v.y - ab - 58)
	esq.call(b_fuego, 36, 50); esq.call(b_apunta, 172, 40); esq.call(b_usar, 172, 124); esq.call(b_salta, 28, 180); esq.call(b_corre, 108, 198); esq.call(b_agacha, 190, 208); esq.call(b_recarga, 28, 262); esq.call(b_acuesta, 110, 280); esq.call(b_balas, 258, 12)
	esq.call(b_gas, 36, 50); esq.call(b_freno, 176, 26); tablero.position = Vector2(roundf((v.x - tablero.size.x) * .5), v.y - ab - 112)
	mando.base = Vector2(maxf(iz + 90, v.x * .11), v.y - ab - 134); if not mando.vivo: mando.centro = mando.base
	mando.queue_redraw(); cruz.position = (v * .5 - cruz.size * .5); panel.position = Vector2(v.x - de - panel.size.x, maxf(8, minf(ar + 60, v.y - panel.size.y - 10)))
	if portada: portada.acomoda(iz)
	for q: Panel in [resul, credi, muerte, mochila.p, ajustes.p, duda, registro.p]: q.position = ((v - q.size) * .5).round()
	aviso.position = Vector2(v.x * .5 - 150, v.y - ab - 60)
	for q: Letrero in [bajas, toast, letrero]: q.position.x = roundf((v.x - q.size.x) * .5)
# ---------------------------------------------------------------- dibujo
func _redondo(b: Boton) -> void:
	var c := b.size * .5; var grande := b == b_fuego; var R := c.x; var on := b.activo; var t := TINTA if on else Color.WHITE; if b.nada: t.a = .4
	b.draw_circle(c, R - .5, Color(HUESO, .9) if on else Color(.784, .196, .157, .38) if grande else Color(VIDRIO, .45), true, -1, true); b.draw_arc(c, R - 1, 0, TAU, 64, Color.WHITE if on else Color(1, .55, .47, .6) if grande else Color(1, 1, 1, .12 if not b.nada else .06), 2.0 if grande else 1.0, true)
	var im: String = b.d.ic; var l := Vector2(38, 38); if grande: l = Vector2(72, 40) if im.begins_with("a-") else Vector2(52, 52)
	dibu(b, ic(im), Rect2(c - l * .5 - Vector2(0, 7 if grande else 6), l), t); centra(b, f7, b.texto, c + Vector2(0, 36 if grande else 25), 11 if grande else 10, Color(t, t.a * .9))
func _mini(b: Boton) -> void: mini.pivot_offset = mini.size * .5; mini.scale = Vector2(b.k, b.k) # el mapa redondo responde al dedo
func _cuadro(b: Boton) -> void:
	b.draw_style_box(caja_de(Color(VIDRIO, .45), 14, Color(1, 1, 1, .12)), Rect2(Vector2.ZERO, b.size)); dibu(b, ic(b.d.ic), Rect2(b.size * .5 - Vector2(14, 14), Vector2(28, 28)), CLARO)
	if b.d.get("lleno"): b.draw_circle(Vector2(b.size.x - 4, 4), 6.5, Color(.047, .055, .063, .8), true, -1, true); b.draw_circle(Vector2(b.size.x - 4, 4), 4.8, Color("e8584a"), true, -1, true)
func _foco(b: Boton) -> void: # linterna: prendida o apagada
	var on: bool = not j.tiempo.apagada; var c := TINTA if on else CLARO; b.draw_style_box(caja_de(Color(HUESO, .9) if on else Color(VIDRIO, .45), 14, Color.WHITE if on else Color(1, 1, 1, .12)), Rect2(Vector2.ZERO, b.size)); b.draw_set_transform(b.size * .5, -PI * .25, Vector2(b.k, b.k))
	b.draw_rect(Rect2(-15, -3.5, 14, 7), c); b.draw_colored_polygon([Vector2(-1, -3.5), Vector2(5, -7.5), Vector2(8, -7.5), Vector2(8, 7.5), Vector2(5, 7.5), Vector2(-1, 3.5)], c)
	if not on: b.draw_line(Vector2(-10, -11), Vector2(12, 11), c, 2.4, true)
	for a: float in ([-.45, 0.0, .45] if on else []): b.draw_line(Vector2(11, 0).rotated(a), Vector2(17, 0).rotated(a), c, 2.0, true)
	b.draw_set_transform(Vector2.ZERO, 0.0, Vector2.ONE)
func _ranura(b: Boton) -> void:
	var n: int = yo.hay(b.d.k) + (yo.hay("cooked") if b.d.k == "can" else 0); var c := CLARO if n else Color(CLARO, .4); b.draw_style_box(caja_de(Color(VIDRIO, .45 if n else .25), 12, Color(1, 1, 1, .12)), Rect2(Vector2.ZERO, b.size)); dibu(b, ic(b.d.k), Rect2(b.size * .5 - Vector2(16, 16), Vector2(32, 32)), c); derecha(b, f7, str(n), Vector2(b.size.x - 6, b.size.y - 6), 12, c)
func _celda_arma(b: Boton) -> void:
	var k: String = b.d.get("k", ""); var i := armas.find(b); var R := Rect2(Vector2.ZERO, b.size)
	if k == "": b.draw_style_box(caja_de(Color(VIDRIO, .22), 12, Color(0, 0, 0, 0), 0), R); _punteado(b); return
	var on: bool = b.d.en; var mal: bool = b.d.dur < 25; var c := TINTA if on else CLARO; b.draw_style_box(caja_de(Color(HUESO, .92) if on else VIDRIO, 12, Color.WHITE if on else BORDE), R); var t := Color("b3261a") if mal and on else ROJO if mal else c
	if k == "mano": dibu(b, ic(k), Rect2(b.size * .5 - Vector2(18, 18), Vector2(36, 36)), t); return
	var golpe := Armas.golpea(k); dibu(b, ic("a-" + k), Rect2(b.size.x * .11, 14 if golpe else 7, b.size.x * .78, 32) if i != 2 else Rect2(8, 9, 50, 26), t); if golpe: return
	var x := derecha(b, f5, "/%d" % b.d.res, Vector2(b.size.x - 8, b.size.y - 7), 10, Color(c, .72)); derecha(b, f7, str(b.d.mag), Vector2(x, b.size.y - 7), 13, (Color("b3261a") if on else ROJO) if b.d.mag + b.d.res == 0 else c)
func _punteado(b: Boton) -> void: # hueco vacío
	var s := b.size; var c := Color(1, 1, 1, .2); var r := 12.0
	for q in [[Vector2(r, .5), Vector2(s.x - r, .5)], [Vector2(r, s.y - .5), Vector2(s.x - r, s.y - .5)], [Vector2(.5, r), Vector2(.5, s.y - r)], [Vector2(s.x - .5, r), Vector2(s.x - .5, s.y - r)]]: b.draw_dashed_line(q[0], q[1], c, 1.0, 5.0)
	for i in 4: b.draw_arc([Vector2(r, r), Vector2(s.x - r, r), Vector2(s.x - r, s.y - r), Vector2(r, s.y - r)][i], r - .5, PI + i * PI / 2, PI * 1.5 + i * PI / 2, 8, c, 1.0)
func _balas(b: Boton) -> void:
	var w: Dictionary = Armas.W[yo.arma]; var x := b.size.x - 10; var som := Color(0, 0, 0, .55); var tx := "RECARGANDO…" if yo.recarga > 0.0 else String(w.n).to_upper() + ("  ⇄" if yo.conmigo().size() > 1 else "")
	for q in [[Vector2(1, 1.5), som, som, som], [Vector2.ZERO, CLARO, Color("cfc8b8"), HUESO]]:
		if w.has("golpe"): derecha(b, f7, "∞", Vector2(x, 30) + q[0], 26, q[1])
		else: var l := derecha(b, f5, " / %d" % yo.reserva(), Vector2(x, 30) + q[0], 14, q[2]); derecha(b, f7, str(yo.carg[yo.arma]), Vector2(l, 30) + q[0], 26, q[1])
		derecha(b, f7, tx, Vector2(x, 46) + q[0], 11, q[3])
func _estado() -> void:
	estado.draw_style_box(caja_de(Color(VIDRIO, .45), 12, Color(1, 1, 1, .12)), Rect2(Vector2.ZERO, estado.size)); var P := yo.peso(); var L := [["SALUD", yo.hp, "e8584a"], ["HAMBRE", yo.comida, "e0a24a"], ["SED", yo.agua, "4aa3e0"], ["ENERGÍA", yo.energia, "9ad66a"], ["MOCHILA", P / yo.cupo * 100.0, "c9a26a"]]
	for i in 5:
		var y := 14 + i * 21.5; var v: float = clampf(L[i][1], 0, 100); var mal := v >= 90.0 if i == 4 else v < 25.0; estado.draw_string(f7, Vector2(12, y + 9), Idioma.t(L[i][0]), HORIZONTAL_ALIGNMENT_LEFT, -1, 11, ROJO if mal else Color("ddd6c8")); var x := 76.0; var w := 92.0 if i < 4 else 58.0
		estado.draw_style_box(caja_de(Color(1, 1, 1, .16), 3, Color(0, 0, 0, 0), 0), Rect2(x, y + 2, w, 6)); if v > .5: estado.draw_style_box(caja_de(Color(L[i][2]), 3, Color(0, 0, 0, 0), 0), Rect2(x, y + 2, maxf(6.0, w * v / 100.0), 6))
		if i == 4: derecha(estado, f5, "%d/%d" % [floori(P), yo.cupo], Vector2(168, y + 9), 10, Color("c9c1b2"))
func _hora() -> void: # día y hora debajo del mapa; si llueve, cómo andan los infectados
	if hora_v.is_empty(): return
	var t := "DÍA %d · %s" % [hora_v[0], hora_v[1]]; var ll: bool = hora_v[2] != ""
	hora.draw_style_box(caja_de(Color(VIDRIO, .5), 12, Color(1, 1, 1, .12)), Rect2(0, 0, 150, 41 if ll else 26)); centra(hora, f7, t, Vector2(75, 18), 14, CLARO)
	if ll: centra(hora, f7, hora_v[2], Vector2(75, 34), 11, Color("a8d4ff"))
func objetivo(o: Dictionary) -> void: # lo que urge, la misión de la historia, la secundaria y la leña
	if o == obj_v: return
	obj_v = o; obj_p = []; var w := obj.size.x; var y := 10.0; var n := 0
	for x: Dictionary in o.X: n += x.L.size()
	for a: String in o.A: y = _renglon(a, 2, y, w)
	for x: Dictionary in o.X:
		if y > 12.0: y += 5.0
		var ht := f7.get_multiline_string_size(Idioma.t(x.t), HORIZONTAL_ALIGNMENT_LEFT, w - 24, 12).y; obj_p.append([x.t, "titulo", y, x.c]); y += ht + 4.0
		for l: Array in x.L: if not (l[1] is bool and l[1]) or n < 6: y = _renglon(l[0], l[1], y, w)
	var lena: bool = o.lena > 0 or o.aqui; if lena: obj_p.append(["%d" % o.lena + ("  ·  pila %d" % o.pila if o.pila else "") + ("  ·  fogata %d h" % o.h if o.h else ""), "lena", y + 2.0, CLARO]); y += 21.0
	obj.size.y = y + 8.0; obj.visible = obj_p.size() > 0 and not en_prueba; obj.queue_redraw()
func _renglon(t: String, e: Variant, y: float, w: float) -> float: obj_p.append([t, e, y, null]); return y + f5.get_multiline_string_size(Idioma.t(t), HORIZONTAL_ALIGNMENT_LEFT, w - 38, 13).y + 3.0
func _objetivo(_b: Boton) -> void:
	if obj_p.is_empty(): return
	var w := obj.size.x; obj.draw_style_box(caja_de(Color(VIDRIO, .5), 12, Color(1, 1, 1, .12)), Rect2(Vector2.ZERO, obj.size))
	for q: Array in obj_p:
		var y: float = q[2]; var e: Variant = q[1]; var b := Vector2(17, y + 9)
		if e is String and e == "titulo": obj.draw_multiline_string(f7, Vector2(12, y + f7.get_ascent(12)), Idioma.t(q[0]), HORIZONTAL_ALIGNMENT_LEFT, w - 24, 12, -1, q[3]); continue
		if e is String and e == "lena": dibu(obj, ic("lena"), Rect2(11, y, 16, 16), CLARO); obj.draw_string(f7, Vector2(32, y + 13), Idioma.t(q[0]), HORIZONTAL_ALIGNMENT_LEFT, -1, 12, CLARO); continue
		var c: Color = ROJO if e is int else Color("ffd36a") if e is String else Color(GRIS, .5) if e == true else GRIS if e == null else HUESO
		if e is bool and e: obj.draw_polyline([b + Vector2(-4, 0), b + Vector2(-1, 3), b + Vector2(4, -4)], Color("9ad66a"), 1.6, true)
		else: obj.draw_circle(b, 2.6, c, true, -1, true)
		obj.draw_multiline_string(f5, Vector2(28, y + f5.get_ascent(13)), Idioma.t(q[0]), HORIZONTAL_ALIGNMENT_LEFT, w - 38, 13, -1, c)
func ocupada() -> bool: return en_prueba or tapado or de_arriba() != null
func telon() -> void: # se apaga la pantalla mientras pasa el tiempo
	tapado = true; suelta_todo(); j.pon_pausa(true); negro.visible = true; negro.move_to_front(); var t := create_tween(); t.tween_property(negro, "modulate:a", 1.0, .45); await t.finished
func sube_telon() -> void:
	j.pon_pausa(false); tapado = false; toast.move_to_front(); var t := create_tween(); t.tween_property(negro, "modulate:a", 0.0, .7); t.tween_callback(func(): negro.visible = false)
func _cruz() -> void:
	var c := cruz.size * .5; var e := 1.0 - .2 * yo.apB; var a := .55 + .45 * yo.apB
	for v: Vector2 in [Vector2.UP, Vector2.DOWN, Vector2.LEFT, Vector2.RIGHT]: cruz.draw_line(c + v * 5.5 * e, c + v * 18.5 * e, Color(0, 0, 0, .35 * a), 3.6); cruz.draw_line(c + v * 6 * e, c + v * 17 * e, Color(1, 1, 1, a), 2.0)
	if yo.acerto > 0.0: for v: Vector2 in [Vector2(1, 1), Vector2(-1, 1), Vector2(1, -1), Vector2(-1, -1)]: cruz.draw_line(c + v * 5, c + v * (13 if yo.acerto_cab else 10), Color("ff5a4a") if yo.acerto_cab else Color.WHITE, 2.4, true)
# ---------------------------------------------------------------- cada cuadro
func paso(dt: float) -> void:
	t_lento -= dt; var toca := t_lento <= 0.0; if toca: t_lento = .1; mini.pon()
	var q := [yo.arma, roundi(yo.hp), roundi(yo.comida), roundi(yo.agua), roundi(yo.energia), yo.peso(), yo.recarga > 0.0, yo.balas.hash(), yo.carg.hash(), yo.bolsa.hash(), yo.tuyas.size(), yo.bajas]
	var H := [j.tiempo.n_dia(), j.tiempo.reloj(), j.tiempo.clima()]; if H != hora_v: hora_v = H; hora.queue_redraw()
	if sucio or q != visto: visto = q; sucio = false; refresca()
	for p in [[b_apunta, yo.b_apunta], [b_corre, yo.b_corre], [b_agacha, yo.pie == 1], [b_acuesta, yo.pie == 2]]: if p[0].activo != p[1]: p[0].activo = p[1]; p[0].queue_redraw()
	cruz.queue_redraw(); cruz.visible = yo.vivo and not en_prueba and yo.tarea == null and yo.auto == null
	if yo.auto: var c := yo.auto; var q2 := [roundi(absf(c.v) * 3.6), roundi(c.gas * 100.0), roundi(c.hp)]; if q2 != tab_v: tab_v = q2; tablero.queue_redraw()
	var tr := yo.tarea; var t: String = ("%s…" % tr.texto if tr else j.letrero() if yo.vivo and toca else letrero.t if yo.vivo else "")
	letrero.p = tr.t / tr.dur if tr else -1.0; letrero.pon(t); if tr: letrero.queue_redraw()
	cartel.paso(dt); if toca: var fo: bool = j.tiempo.oscuro() and yo.auto == null and yo.vivo; if fo != b_foco.visible: b_foco.visible = fo
	if t_toast > 0.0: t_toast -= dt; if t_toast <= 0.0: _toast(false)
	sangre_k = maxf(0.0, sangre_k - dt * .22); if yo.dolor_r >= .99: sangre_k = minf(1.0, sangre_k + .55)
	var g := clampf((30.0 - yo.hp) / 30.0, 0, 1) * (.35 + .1 * sin(Time.get_ticks_msec() * .006)) if yo.vivo else .8; _vel(dolor, maxf(yo.dolor_r * .9, g)); _vel(sangre, sangre_k)
func _vel(c: Control, a: float) -> void: c.visible = a > .01; c.modulate.a = a
func refresca() -> void:
	var F := [yo.lleva("larga"), yo.lleva("corta"), yo.lleva("golpe")]; var L := ["", "", "", "", "mano"]
	for i in mini(2, F[0].size()): L[i] = F[0][i]
	if F[1].size(): L[2] = F[1][0]
	if F[2].size(): L[3] = F[2][0]
	for i in 5: var k: String = L[i]; armas[i].d = {"k": k, "en": k == yo.arma, "dur": yo.estado(k) if k != "" else 100.0, "mag": yo.carg.get(k, 0), "res": yo.reserva(k) if k != "" else 0}; armas[i].queue_redraw()
	var m := Armas.golpea(yo.arma); b_fuego.d.ic = ("mano" if yo.arma == "mano" else "a-" + yo.arma) if m else "bala"; b_fuego.texto = "GOLPEAR" if m else "DISPARAR"; b_fuego.queue_redraw(); b_recarga.nada = m; b_recarga.queue_redraw(); b_inv.d.lleno = yo.peso() >= yo.cupo * .9; b_inv.queue_redraw()
	for b in ranuras: b.queue_redraw()
	b_balas.queue_redraw(); estado.queue_redraw(); bajas.pon("ELIMINADOS %d" % yo.bajas if yo.bajas else "")
func maneja(si: bool) -> void: # al subir, las armas y las posturas dejan su lugar a los pedales
	for c: Control in [b_fuego, b_apunta, b_corre, b_agacha, b_acuesta, b_recarga, b_balas, cruz] + armas + ranuras: c.visible = not si
	for c: Control in [b_gas, b_freno, tablero]: c.visible = si
	b_salta.texto = "CLAXON" if si else "BRINCAR"; b_salta.d.ic = "claxon" if si else "jump"; b_usar.texto = "BAJARTE" if si else "USAR"; b_usar.d.ic = "baja" if si else "usar"; b_salta.queue_redraw(); b_usar.queue_redraw(); tab_v = []; sucio = true
func _tablero() -> void: # velocidad, gasolina y motor
	var c := yo.auto; if c == null: return
	tablero.draw_style_box(caja_de(Color(VIDRIO, .55), 23, Color(1, 1, 1, .12)), Rect2(Vector2.ZERO, tablero.size)); var x := derecha(tablero, f7, str(roundi(absf(c.v) * 3.6)), Vector2(66, 31), 22, CLARO); tablero.draw_string(f7, Vector2(70, 31), Idioma.t("KM/H"), HORIZONTAL_ALIGNMENT_LEFT, -1, 10, Color(CLARO, .7))
	var poca := c.gas < .15; tablero.draw_string(f7, Vector2(112, 28), Idioma.t("GAS"), HORIZONTAL_ALIGNMENT_LEFT, -1, 12, ROJO if poca else CLARO); tablero.draw_style_box(caja_de(Color(1, 1, 1, .16), 3, Color(0, 0, 0, 0), 0), Rect2(142, 20, 62, 6)); if c.gas > .01: tablero.draw_style_box(caja_de(Color("e0533d") if poca else Color("e8c450"), 3, Color(0, 0, 0, 0), 0), Rect2(142, 20, maxf(6.0, 62.0 * c.gas), 6))
	tablero.draw_string(f7, Vector2(218, 28), Idioma.t("SIN MOTOR" if c.hp <= 0.0 else "MOTOR %d%%" % roundi(c.hp)), HORIZONTAL_ALIGNMENT_LEFT, -1, 12, ROJO if c.hp < 35.0 else CLARO)
func _toca_arma(b: Boton) -> void: var k: String = b.d.get("k", ""); if k != "" and k != yo.arma: yo.cambia(k)
func di(t: String, s := 2.4) -> void: toast.pon(t); t_toast = s; _toast(true)
var queda_t := ""; var queda_s := 0.0
func anima(p: Panel, si: bool) -> void: # al abrir una ventana, el aviso se quita del título y vuelve cuando se cierra
	super(p, si); if portada and portada.abierta: portada.aparta(de_arriba() != portada.p)
	if si and t_toast > 0.0: queda_t = toast.t; queda_s = maxf(t_toast, 2.0); t_toast = 0.0; _toast(false)
	elif not si and queda_t != "" and de_arriba() == null: di(queda_t, queda_s); queda_t = ""
func _toast(si: bool) -> void:
	if toast.tb: toast.tb.kill()
	var y := b_pausa.position.y + 44; if si and not toast.visible: toast.modulate.a = 0.0; toast.position.y = y - 6
	if si: toast.visible = true
	toast.tb = create_tween().set_parallel().set_trans(Tween.TRANS_QUINT).set_ease(Tween.EASE_OUT); toast.tb.tween_property(toast, "modulate:a", 1.0 if si else 0.0, .2); toast.tb.tween_property(toast, "position:y", y if si else y - 6, .2); if not si: toast.tb.chain().tween_callback(func(): toast.t = ""; toast.visible = false)
# ---------------------------------------------------------------- ventanas del juego
func inventario(si: bool) -> void:
	if si and (not yo.vivo or en_prueba or de_arriba()): return
	if si: suelta_todo(); mochila.abre()
	anima(mochila.p, si); j.pon_pausa(si)
func pausa(si: bool) -> void:
	if si and de_arriba(): return
	if si: suelta_todo(); dice(sub_p, "Día %d · %s" % [j.tiempo.n_dia(), j.tiempo.reloj()])
	anima(panel, si); j.pon_pausa(si)
func _ficha(b: Boton) -> void: # cuadro grande de la pausa: dibujo arriba y nombre abajo
	b.draw_style_box(caja_de(Color(1, 1, 1, .08), 14, Color(HUESO, .14)), Rect2(Vector2.ZERO, b.size)); _icono_p(b, b.d.ic, Vector2(b.size.x * .5, 32)); centra(b, f7, b.texto, Vector2(b.size.x * .5, 70), 16, HUESO)
func _icono_p(b: Boton, k: String, c: Vector2) -> void:
	match k:
		"mochila": dibu(b, ic("mochila"), Rect2(c - Vector2(15, 15), Vector2(30, 30)), CLARO)
		"mapa":
			var P := PackedVector2Array([Vector2(-15, -9), Vector2(-5, -13), Vector2(5, -9), Vector2(15, -13), Vector2(15, 9), Vector2(5, 13), Vector2(-5, 9), Vector2(-15, 13), Vector2(-15, -9)])
			for i in P.size(): P[i] += c
			b.draw_polyline(P, CLARO, 2.0, true); b.draw_line(c + Vector2(-5, -13), c + Vector2(-5, 9), CLARO, 2.0, true); b.draw_line(c + Vector2(5, -9), c + Vector2(5, 13), CLARO, 2.0, true)
		"diario": for i in 3: var y := c.y - 10.0 + i * 10.0; b.draw_circle(Vector2(c.x - 13, y), 2.4, CLARO, true, -1, true); b.draw_line(Vector2(c.x - 6, y), Vector2(c.x + 15, y), CLARO, 2.4, true)
		_: b.draw_polyline([c + Vector2(-16, -12), c + Vector2(-11, -12), c + Vector2(-7, 5), c + Vector2(11, 5), c + Vector2(15, -7), c + Vector2(-9.6, -7)], CLARO, 2.2, true); for x: float in [-5.0, 9.0]: b.draw_circle(c + Vector2(x, 11), 2.6, CLARO, true, -1, true)
func pregunta(tit: String, t: String, si: String, acc: Callable, no := "Cancelar", acc_no := Callable()) -> void: # antes de algo que no se deshace fácil
	suelta_todo(); duda_de = de_arriba() if de_arriba() != portada.p else null; if duda_de: anima(duda_de, false)
	borra_botones(duda); texto(duda, tit, 30, 24, 23, true, HUESO, 410); var l := texto(duda, t, 30, 66, 16, false, Color(HUESO, .8), 410); var y := 66.0 + f5.get_multiline_string_size(l.text, HORIZONTAL_ALIGNMENT_LEFT, 410, 16).y + 26.0
	boton(duda, si, Rect2(30, y, 200, 50), func(): anima(duda, false); acc.call()).activo = true; boton(duda, no, Rect2(240, y, 200, 50), _deja_duda if not acc_no.is_valid() else func(): _deja_duda(); acc_no.call()).sec = true; duda.size = Vector2(470, y + 76); duda.position = ((raiz.size - duda.size) * .5).round(); anima(duda, true)
func _deja_credi() -> void: anima(credi, false); if cre_de: anima(cre_de, true); cre_de = null
func _deja_duda() -> void: anima(duda, false); if duda_de: anima(duda_de, true); duda_de = null
func cayo(t: String) -> void:
	suelta_todo(); borra_botones(muerte); texto(muerte, "Caíste", 30, 24, 30, true); texto(muerte, t, 30, 70, 17, false, HUESO, 400); texto(muerte, "Despiertas en el refugio unas horas después. Lo que traías en la mochila se queda donde caíste.", 30, 100, 15, false, GRIS, 400); boton(muerte, "Despertar en el refugio", Rect2(30, 160, 250, 50), func(): anima(muerte, false); j.revive()).activo = true
	var q: String = j.tienda.puede_revivir(); muerte.size.y = 236.0 if q == "" else 300.0; muerte.position = ((raiz.size - muerte.size) * .5).round(); if q != "": boton(muerte, q, Rect2(30, 222, 400, 50), func(): anima(muerte, false); j.tienda.revive()).sec = true
	anima(muerte, true)
func cierra_algo() -> bool: # botón de atrás
	var p := de_arriba(); if p == null: return en_prueba
	if p == mochila.p: inventario(false)
	elif p == mapa.p: mapa.abre(false)
	elif p == panel: pausa(false)
	elif p == portada.p: return false
	elif p == ajustes.p: ajustes.abre(false)
	elif p == credi: _deja_credi()
	elif p == registro.p: registro.atras()
	elif p == duda: _deja_duda()
	elif p == charla.p: charla.cierra()
	elif p == diario.p: diario.abre(false)
	elif p == vitrina.p: vitrina.abre(false)
	elif p == charla.d: return true # una decisión no se puede saltar
	elif p != muerte: anima(p, false)
	return true
func toca_fuera(p: Panel) -> void:
	if p == registro.p: registro._suelta(); return # tocar afuera solo esconde el teclado: lo escrito no se pierde
	if p != muerte and p != resul and p != charla.d: cierra_algo()
func oculta(si: bool) -> void: # lo de jugar se quita mientras está la portada
	for c in juegan + [med]: c.visible = not si
	for c: Control in [b_gas, b_freno, tablero]: c.visible = false
	toast.visible = false; cartel.visible = not si and cartel.queda > 0.0; letrero.visible = letrero.t != "" and not si; bajas.visible = bajas.t != "" and not si; b_foco.visible = false; if si: for c: Control in [dolor, sangre]: c.visible = false
	if not si: med.visible = j.medidor; visto = []; if yo.auto: maneja(true)
func modo_prueba(si: bool) -> void:
	en_prueba = si; suelta_todo(); for c in juegan: c.visible = not si
	for c: Control in [b_gas, b_freno, tablero]: c.visible = false
	toast.visible = false; cartel.visible = not si and cartel.queda > 0.0; letrero.visible = letrero.t != "" and not si; bajas.visible = bajas.t != "" and not si; if not si: aviso.text = ""
