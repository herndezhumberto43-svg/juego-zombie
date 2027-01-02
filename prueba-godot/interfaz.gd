class_name Interfaz extends CanvasLayer
# Base de la pantalla: letras, botones para varios dedos a la vez, ventanas, listas que se deslizan y opciones.
const TINTA := Color("17150f"); const HUESO := Color("ece6d8"); const CLARO := Color("f3efe6"); const GRIS := Color(.925, .902, .847, .62); const ROJO := Color("ff8a7a")
const VIDRIO := Color(.047, .055, .063, .5); const BORDE := Color(1, 1, 1, .16)
var palanca := Vector2.ZERO; var mirada := Vector2.ZERO; var f5: FontVariation; var f7: FontVariation
var j: Node3D; var raiz := Control.new(); var mando: Mando; var botones: Array[Boton] = []; var dedos := {}; var panel: Panel; var resul: Panel; var credi: Panel; var paneles: Array[Panel] = []
var velo: ColorRect; var sombra: ColorRect; var tw_s: Tween; var barra: ColorRect; var l_carga: Label; var med: Medidor; var en_prueba := false; var aviso: Label; var tw := {}; var iconos := {}; var tapado := false
class Boton extends Control:
	var texto := ""; var icono: Texture2D; var accion: Callable; var redondo := false; var activo := false; var ui: Interfaz; var k := 1.0; var tb: Tween; var grupo := false; var tam := 19; var sec := false; var nada := false
	var arrastra: Callable # recibe hasta dónde llega el dedo (las barras de ajuste)
	var toque: Callable; var suelto: Callable; var mira := false; var pinta: Callable; var d := {}; var hondo := .96 # toque y suelto: al instante, para jugar; mira: arrastrar desde aquí también gira la cámara
	func aprieta(si: bool) -> void:
		if tb: tb.kill()
		tb = create_tween(); tb.set_trans(Tween.TRANS_QUINT).set_ease(Tween.EASE_OUT).tween_method(func(v: float): k = v; queue_redraw(), k, hondo if si else 1.0, .1 if si else .16)
	func _draw() -> void:
		draw_set_transform(size * .5 * (1.0 - k), 0, Vector2(k, k))
		if pinta.is_valid(): pinta.call(self); return
		var s := StyleBoxFlat.new(); s.bg_color = Interfaz.HUESO if activo else Color(Interfaz.TINTA, .0 if grupo else .66); s.set_corner_radius_all(int(size.y / 2) if redondo else 10); s.anti_aliasing = true
		if sec and not activo: s.bg_color = Color(1, 1, 1, .1)
		if not activo and not grupo: s.set_border_width_all(1); s.border_color = Color(Interfaz.HUESO, .22)
		if redondo: draw_circle(size * .5, size.y * .5, s.bg_color, true, -1, true); draw_arc(size * .5, size.y * .5 - .5, 0, TAU, 64, Color(Interfaz.HUESO, .0 if activo else .22), 1.0, true)
		else: draw_style_box(s, Rect2(Vector2.ZERO, size))
		var c := Interfaz.TINTA if activo else Interfaz.HUESO
		if nada: c.a = .45
		if icono: var l := size.y * .56; var r := icono.get_size(); var e := l / maxf(r.x, r.y); draw_texture_rect(icono, Rect2(size * .5 - r * e * .5, r * e), false, c)
		if texto != "": ui.centra(self, ui.f7, texto, Vector2(size.x * .5, size.y * .5 + tam * .35), tam, c)
class Mando extends Control: # palanca: aparece donde cae el dedo
	var centro := Vector2.ZERO; var base := Vector2.ZERO; var perilla := Vector2.ZERO; var vivo := false; const R := 74.0
	func _draw() -> void:
		var a := 1.0 if vivo else .55; draw_circle(centro, R, Color(Interfaz.TINTA, .34 * a)); draw_arc(centro, R, 0, TAU, 72, Color(Interfaz.HUESO, .42 * a), 1.5, true); draw_circle(centro + perilla * R, 31, Color(Interfaz.HUESO, .78 * a), true, -1, true)
class Medidor extends Control:
	var ui: Interfaz; var fps := 0.0; var peor := 0.0; var ms: Array[float] = []; var t := 0.0
	func _draw() -> void:
		var c := Color("9fd39a") if fps >= 50 else (Color("e6d27a") if fps >= 30 else Color("e58a80")); draw_style_box(ui.caja_de(Interfaz.VIDRIO, 11), Rect2(Vector2.ZERO, size))
		draw_string(ui.f7, Vector2(12, 29), "%d" % roundi(fps), HORIZONTAL_ALIGNMENT_LEFT, -1, 24, c); draw_string(ui.f5, Vector2(54, 18), Idioma.t("cuadros por segundo"), HORIZONTAL_ALIGNMENT_LEFT, -1, 11, Interfaz.HUESO); draw_string(ui.f5, Vector2(54, 32), Idioma.t("peor momento %d" % roundi(peor)), HORIZONTAL_ALIGNMENT_LEFT, -1, 11, Interfaz.GRIS)
class Rueda extends Control: # lista que se desliza con el dedo; suelta sigue un poco y en los bordes se frena
	var cont := Control.new(); var alto := 0.0; var y := 0.0; var v := 0.0; var sobre := false
	func _init() -> void: clip_contents = true; mouse_filter = MOUSE_FILTER_IGNORE; cont.mouse_filter = MOUSE_FILTER_IGNORE; add_child(cont); set_process(false)
	func tope() -> float: return maxf(0.0, alto - size.y)
	func mueve(d: float) -> void: y += d * (.35 if (y < 0.0 and d < 0.0) or (y > tope() and d > 0.0) else 1.0); cont.position.y = -y; v = lerpf(v, d / maxf(get_process_delta_time(), .004), .4); sobre = true; set_process(false)
	func suelta() -> void: sobre = false; set_process(true)
	func ajusta() -> void: y = clampf(y, 0.0, tope()); cont.position.y = -y
	func _process(dt: float) -> void:
		v *= exp(-4.5 * dt); y += v * dt; var q := clampf(y, 0.0, tope())
		if y != q: y = lerpf(y, q, 1.0 - exp(-14.0 * dt)); v *= exp(-14.0 * dt)
		if absf(v) < 4.0 and absf(y - q) < .3: y = q; v = 0.0; set_process(false)
		cont.position.y = -y
func _init() -> void:
	layer = 5; var tn := TextServerManager.get_primary_interface().name_to_tag("tnum")
	f5 = FontVariation.new(); f5.base_font = load("res://ui/letra.woff2"); f5.opentype_features = {tn: 1}; f5.fallbacks = [load("res://ui/letra-ext.woff2")]; f7 = FontVariation.new(); f7.base_font = load("res://ui/letra-fuerte.woff2"); f7.opentype_features = {tn: 1}; f7.fallbacks = [load("res://ui/letra-ext.woff2")]
	raiz.set_anchors_preset(Control.PRESET_FULL_RECT); raiz.mouse_filter = Control.MOUSE_FILTER_IGNORE; add_child(raiz)
# ---------------------------------------------------------------- piezas
func ic(k: String) -> Texture2D:
	if not iconos.has(k): iconos[k] = load("res://ui/ic/%s.png" % k)
	return iconos[k]
func caja_de(c: Color, r: int, borde := BORDE, ancho := 1) -> StyleBoxFlat:
	var q := [c, r, borde, ancho]; if iconos.has(q): return iconos[q]
	var s := StyleBoxFlat.new(); s.bg_color = c; s.set_corner_radius_all(r); s.set_border_width_all(ancho); s.border_color = borde; s.corner_detail = 8; iconos[q] = s; return s
func centra(n: Control, f: Font, t: String, p: Vector2, tam: int, c: Color) -> void: n.draw_string(f, Vector2(p.x - f.get_string_size(Idioma.t(t), HORIZONTAL_ALIGNMENT_LEFT, -1, tam).x * .5, p.y), Idioma.t(t), HORIZONTAL_ALIGNMENT_LEFT, -1, tam, c)
func derecha(n: Control, f: Font, t: String, p: Vector2, tam: int, c: Color) -> float: var w := f.get_string_size(Idioma.t(t), HORIZONTAL_ALIGNMENT_LEFT, -1, tam).x; n.draw_string(f, Vector2(p.x - w, p.y), Idioma.t(t), HORIZONTAL_ALIGNMENT_LEFT, -1, tam, c); return p.x - w
func dibu(n: Control, t: Texture2D, r: Rect2, c: Color) -> void: # icono completo dentro del cuadro
	var q := t.get_size(); var e := minf(r.size.x / q.x, r.size.y / q.y); n.draw_texture_rect(t, Rect2(r.get_center() - q * e * .5, q * e), false, c)
func texto(p: Node, t: String, x: float, y: float, tam: int, fuerte := false, col := HUESO, ancho := 0.0) -> Label:
	var l := Label.new(); dice(l, t); l.position = Vector2(x, y); l.add_theme_font_override("font", f7 if fuerte else f5); l.add_theme_font_size_override("font_size", tam); l.add_theme_color_override("font_color", col); l.mouse_filter = Control.MOUSE_FILTER_IGNORE
	p.add_child(l)
	if ancho > 0: l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART; l.custom_minimum_size.x = ancho; l.size = Vector2(ancho, 0)
	return l
func dice(l: Label, t: String) -> void: l.set_meta("es", t); l.text = Idioma.t(t) # guarda el original para poder cambiar de idioma sin reiniciar
func idioma(k: String) -> void: Idioma.pon(k); _traduce(raiz)
func _traduce(n: Node) -> void:
	if n is Label and n.has_meta("es"): n.text = Idioma.t(n.get_meta("es"))
	if n is CanvasItem: n.queue_redraw()
	for c in n.get_children(): _traduce(c)
func carga(t: String) -> void:
	velo = ColorRect.new(); velo.color = Color("0b0c0e"); velo.set_anchors_preset(Control.PRESET_FULL_RECT); raiz.add_child(velo); var c := Control.new(); c.set_anchors_preset(Control.PRESET_CENTER); velo.add_child(c); texto(c, "Último Refugio", -160, -46, 34, true); l_carga = texto(c, t, -160, 0, 17, false, GRIS)
	var f := ColorRect.new(); f.color = Color(HUESO, .16); f.position = Vector2(-160, 40); f.size = Vector2(320, 3); c.add_child(f); barra = ColorRect.new(); barra.color = HUESO; barra.position = f.position; barra.size = f.size; barra.scale.x = .02; c.add_child(barra)
func avance(k: float, t := "") -> void:
	barra.scale.x = maxf(.02, k); if t != "": dice(l_carga, t)
func fin_carga() -> void: var t := create_tween(); t.tween_property(velo, "modulate:a", 0.0, .35); t.tween_callback(velo.queue_free)
func boton(p: Node, t: String, r: Rect2, acc: Callable, red := false) -> Boton:
	var b := Boton.new(); b.ui = self; b.texto = t; b.position = r.position; b.size = r.size; b.accion = acc; b.redondo = red; b.mouse_filter = Control.MOUSE_FILTER_IGNORE; p.add_child(b); botones.append(b); return b
func borra_botones(p: Node) -> void: # quita el contenido de una ventana
	for c in p.get_children(): _olvida(c); p.remove_child(c); c.queue_free()
func _olvida(n: Node) -> void:
	if n is Boton: botones.erase(n)
	for c in n.get_children(): _olvida(c)
func caja(w: float, h: float) -> Panel:
	var p := Panel.new(); p.size = Vector2(w, h); p.add_theme_stylebox_override("panel", caja_de(Color(TINTA, .95), 16, Color(HUESO, .14))); p.visible = false; p.modulate.a = 0; p.mouse_filter = Control.MOUSE_FILTER_IGNORE; raiz.add_child(p); paneles.append(p); return p
func elige(p: Node, y: float, tit: String, ops: Array, cual: Callable, pon: Callable) -> void: # fila de opciones
	texto(p, tit, 24, y, 15, false, GRIS); segmento(p, Rect2(20, y + 25, 340, 48), ops, cual, pon)
func segmento(p: Node, r: Rect2, ops: Array, cual: Callable, pon: Callable) -> void:
	var w := (r.size.x - 8.0) / ops.size(); var f := Panel.new(); f.position = r.position; f.size = r.size; f.add_theme_stylebox_override("panel", caja_de(Color(HUESO, .08), 12, Color(0, 0, 0, 0), 0)); f.mouse_filter = Control.MOUSE_FILTER_IGNORE; p.add_child(f); var L: Array[Boton] = []
	for i in ops.size():
		var b := boton(f, ops[i][0], Rect2(4 + i * w, 4, w, r.size.y - 8.0), Callable()); b.grupo = true; b.tam = 17 if ops.size() < 5 else 16; b.activo = cual.call() == ops[i][1]; L.append(b)
		b.accion = func(): pon.call(ops[i][1]); for o in L: o.activo = o == b; o.queue_redraw()
func barra_de(p: Node, r: Rect2, v: float, letra: Callable, pone: Callable) -> Boton: # se arrastra con el dedo; v va de 0 a 1
	var b := boton(p, "", r, Callable()); b.hondo = 1.0; b.d = {"v": v, "viva": false, "letra": letra, "pon": pone}; b.pinta = _barra; b.arrastra = _arrastra.bind(b); b.toque = _viva.bind(b, true); b.suelto = _viva.bind(b, false); return b
func _arrastra(q: Vector2, b: Control) -> void:
	var k := clampf((q.x - b.global_position.x - 14.0) / (b.size.x - 92.0), 0.0, 1.0); if k != b.d.v: b.d.v = k; b.d.pon.call(k); b.queue_redraw()
func _viva(b: Control, si: bool) -> void:
	b.d.viva = si; b.queue_redraw(); if not si: j.guarda_ajustes()
func _barra(b: Control) -> void:
	var y := b.size.y * .5; var a := b.size.x - 92.0; var x: float = 14.0 + a * b.d.v; b.draw_style_box(caja_de(Color(HUESO, .16), 3, Color(0, 0, 0, 0), 0), Rect2(14, y - 3, a, 6)); b.draw_style_box(caja_de(HUESO, 3, Color(0, 0, 0, 0), 0), Rect2(14, y - 3, x - 14.0, 6))
	if b.d.viva: b.draw_circle(Vector2(x, y), 20.0, Color(HUESO, .16), true, -1, true)
	b.draw_circle(Vector2(x, y), 12.0, HUESO, true, -1, true); derecha(b, f7, b.d.letra.call(b.d.v), Vector2(b.size.x - 2, y + 6), 16, HUESO)
# ---------------------------------------------------------------- ventanas
func anima(p: Panel, si: bool) -> void:
	if tw.has(p) and tw[p]: tw[p].kill()
	var t := create_tween().set_parallel().set_trans(Tween.TRANS_QUINT).set_ease(Tween.EASE_OUT); tw[p] = t; p.set_meta("abierta", si)
	if si: p.visible = true; p.pivot_offset = Vector2(p.size.x, 0) if p == panel else p.size * .5; if p.modulate.a < .05: p.scale = Vector2(.97, .97)
	t.tween_property(p, "modulate:a", 1.0 if si else 0.0, .22 if si else .15); t.tween_property(p, "scale", Vector2.ONE if si else Vector2(.98, .98), .22 if si else .15)
	if not si: t.chain().tween_callback(func(): p.visible = false)
	oscurece()
func oscurece() -> void: # con una ventana abierta, el juego queda atrás y más oscuro
	if not sombra: return
	if tw_s: tw_s.kill()
	var si := de_arriba() != null and de_arriba() != resul and not de_arriba().has_meta("limpia"); sombra.visible = true; tw_s = create_tween(); tw_s.set_trans(Tween.TRANS_QUINT).set_ease(Tween.EASE_OUT).tween_property(sombra, "color:a", .6 if si else 0.0, .2 if si else .15)
	if not si: tw_s.tween_callback(func(): sombra.visible = false)
func abierta(p: Panel) -> bool: return p != null and p.get_meta("abierta", false)
func de_arriba() -> Panel: # la ventana abierta que está encima
	for i in range(paneles.size() - 1, -1, -1): if abierta(paneles[i]): return paneles[i]
	return null
func toca_boton(p: Vector2) -> Boton:
	var tapa := de_arriba(); var mejor: Boton = null; var md := 12.0
	for b in botones:
		if not b.is_visible_in_tree() or b.nada: continue
		if tapa and not tapa.is_ancestor_of(b): continue
		if not tapa and paneles.any(func(q): return q.is_ancestor_of(b)): continue
		var r := b.get_global_rect(); var q := b.get_parent().get_parent() if b.get_parent() else null
		if q is Rueda: r = r.intersection(q.get_global_rect()); if r.size.y < 4.0: continue
		var d := maxf(0.0, (p - r.get_center()).length() - r.size.x * .5) if b.redondo else (p - p.clamp(r.position, r.end)).length(); if d < md: md = d; mejor = b
	return mejor
func rueda_en(p: Vector2, n: Node) -> Rueda:
	for c in n.get_children():
		if c is Rueda and c.is_visible_in_tree() and c.get_global_rect().has_point(p): return c
		var q := rueda_en(p, c) if c is Control else null
		if q: return q
	return null
func toca_fuera(_p: Panel) -> void: pass # tocar fuera de la ventana
# ---------------------------------------------------------------- dedos: cada uno recuerda qué está tocando {b: botón, r: lista, q: "mando" | "mira" | "nada"}
func _input(e: InputEvent) -> void:
	if not j or not j.listo or (en_prueba and not j.peli) or tapado: return
	if e is InputEventScreenTouch:
		if e.pressed: _baja(e.index, e.position)
		else: _sube(e.index, e.position, e.canceled)
	elif e is InputEventScreenDrag: _mueve(e.index, e.position, e.relative)
func _baja(i: int, p: Vector2) -> void:
	var b := toca_boton(p); var tapa := de_arriba(); var D := {"p": p, "q": "nada"}; dedos[i] = D
	if tapa: D.r = rueda_en(p, tapa)
	if b:
		D.b = b; D.q = "mira" if b.mira else "nada"; b.aprieta(true); if b.arrastra.is_valid(): D.q = "barra"; D.erase("r"); b.arrastra.call(p)
		if b.toque.is_valid(): b.toque.call()
		return
	if en_prueba: return
	if tapa:
		if tapa.has_meta("plano") and tapa.get_meta("plano").get_global_rect().has_point(p): D.q = "plano"; D.pl = tapa.get_meta("plano"); D.pl.baja(i, p)
		elif not tapa.get_global_rect().has_point(p): D.fuera = tapa
	elif p.x < raiz.size.x * .42 and not dedos.values().any(func(o): return o != D and o.q == "mando"): D.q = "mando"; mando.vivo = true; mando.centro = p.clamp(Vector2(mando.R + 8, mando.R + 8), raiz.size - Vector2(mando.R + 8, mando.R + 8)); mando.perilla = Vector2.ZERO; mando.queue_redraw()
	else: D.q = "mira"
func _sube(i: int, p: Vector2, cancelado: bool) -> void:
	if not dedos.has(i): return
	var D: Dictionary = dedos[i]; dedos.erase(i); var b: Boton = D.get("b") if is_instance_valid(D.get("b")) else null
	if D.get("desliza"): D.r.suelta(); return
	if D.q == "mando": suelta()
	elif D.q == "plano": D.pl.sube(i)
	if b:
		b.aprieta(false); if b.suelto.is_valid(): b.suelto.call()
		if not cancelado and b.accion.is_valid() and b.get_global_rect().grow(26).has_point(p): b.accion.call()
	elif D.has("fuera") and not cancelado and not D.fuera.get_global_rect().has_point(p): toca_fuera(D.fuera)
func _mueve(i: int, p: Vector2, r: Vector2) -> void:
	if not dedos.has(i): return
	var D: Dictionary = dedos[i]
	if D.q == "barra":
		if is_instance_valid(D.b): D.b.arrastra.call(p)
		return
	if D.get("r"):
		if not D.get("desliza") and absf(p.y - D.p.y) > 10.0 and D.r.tope() > 0.0: D.desliza = true; if is_instance_valid(D.get("b")): D.b.aprieta(false)
		if D.get("desliza"): D.r.mueve(-r.y)
	elif D.q == "mando":
		var d: Vector2 = (p - mando.centro) / mando.R; if d.length() > 1.0: mando.centro += (d - d.normalized()) * mando.R * .55
		mando.perilla = ((p - mando.centro) / mando.R).limit_length(1.0); palanca = mando.perilla; mando.queue_redraw()
	elif D.q == "plano": D.pl.mueve(i, p, r)
	elif D.q == "mira": mirada += r * .0048 * j.sens
func suelta() -> void: palanca = Vector2.ZERO; mando.vivo = false; mando.perilla = Vector2.ZERO; mando.centro = mando.base; mando.queue_redraw()
func suelta_todo() -> void:
	for D in dedos.values(): if is_instance_valid(D.get("b")): D.b.aprieta(false); if D.b.suelto.is_valid(): D.b.suelto.call()
	dedos.clear(); if mando: suelta()
func _notification(w: int) -> void: if w == NOTIFICATION_APPLICATION_FOCUS_OUT and mando: suelta_todo()
# ---------------------------------------------------------------- medidor y tabla de resultados
func mide(dt: float) -> void:
	med.ms.append(dt); med.t += dt
	if med.t >= .5: pinta_medidor()
func pinta_medidor() -> void:
	var s := 0.0; var p := 0.0
	for x in med.ms: s += x; p = maxf(p, x)
	med.fps = med.ms.size() / maxf(s, .001); med.peor = 1.0 / maxf(p, .001); med.ms.clear(); med.t = 0.0; med.queue_redraw()
func avance_prueba(q: String, k: float) -> void: dice(aviso, "%s · %d %%" % [q, roundi(k * 100)])
func resultado(r: Array, juego: Node3D) -> void:
	borra_botones(resul); texto(resul, "Qué le pesa a tu tablet", 28, 18, 25, true); texto(resul, "Toma una captura de esta pantalla y mándala por el chat.", 28, 54, 16, false, GRIS); var X := [28, 262, 372, 478, 590]; var base: float = r[0].ms
	for i in 5: texto(resul, ["", "Cuadros", "Milisegundos", "Diferencia", "Gráficos"][i], X[i], 86, 13, false, GRIS)
	for k in r.size():
		var q: Dictionary = r[k]; var y := 106 + k * minf(28.0, 306.0 / r.size())
		if q.q == "En el bosque": base = q.ms
		var c: Color = Color("9fd39a") if q.fps >= 50 else (Color("e6d27a") if q.fps >= 30 else Color("e58a80")); texto(resul, q.q, X[0], y, 17, k == 0); texto(resul, "%.0f" % q.fps, X[1], y, 17, true, c); texto(resul, "%.1f" % q.ms, X[2], y, 17); texto(resul, "" if q.ms == base else "%+.1f" % (q.ms - base), X[3], y, 17, true); texto(resul, "%.1f" % q.gpu if q.gpu > .01 else "sin dato", X[4], y, 17)
	var v := Vector2(DisplayServer.window_get_size()); var e := get_viewport().scaling_3d_scale; texto(resul, "%s · %s (%s) · calidad %s %d · imagen %d × %d de %d × %d · %d dibujos · %d mil triángulos%s" % [OS.get_model_name(), RenderingServer.get_video_adapter_name(), "Vulkan" if RenderingServer.get_current_rendering_method() == "mobile" else "OpenGL", juego.calidad, juego.cal.nivel, v.x * e, v.y * e, v.x, v.y, r[0].dib, r[0].tri / 1000, "" if juego.cierre == "" else " · la vez pasada se cerró en: " + juego.cierre], 28, 420, 13, false, GRIS, 644)
	boton(resul, "Cerrar", Rect2(28, 478, 150, 46), func(): anima(resul, false)).activo = true; boton(resul, "Repetir", Rect2(190, 478, 150, 46), func(): anima(resul, false); juego.empieza_prueba()); print("RESULTADO ", JSON.stringify(r)); anima(resul, true)
