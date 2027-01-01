class_name Interfaz extends CanvasLayer
# Controles táctiles, medidor y opciones. Todo se toca con varios dedos a la vez, por eso los botones son propios.
const TINTA := Color("17150f"); const HUESO := Color("ece6d8"); const GRIS := Color(.925, .902, .847, .62)
var palanca := Vector2.ZERO; var mirada := Vector2.ZERO; var corre := false; var f5: FontVariation; var f7: FontVariation
var j: Node3D; var raiz := Control.new(); var mando: Mando; var botones: Array[Boton] = []; var dedos := {}; var panel: Panel; var resul: Panel; var credi: Panel; var velo: ColorRect; var barra: ColorRect; var l_carga: Label; var b_correr: Boton; var b_op: Boton; var med: Medidor; var en_prueba := false; var aviso: Label; var tw := {}
class Boton extends Control:
	var texto := ""; var icono: Texture2D; var accion: Callable; var redondo := false; var activo := false; var ui: Interfaz; var k := 1.0; var tb: Tween; var grupo := false; var tam := 19
	func aprieta(si: bool) -> void:
		if tb: tb.kill()
		tb = create_tween(); tb.set_trans(Tween.TRANS_QUINT).set_ease(Tween.EASE_OUT).tween_method(func(v: float): k = v; queue_redraw(), k, .96 if si else 1.0, .1 if si else .16)
	func _draw() -> void:
		draw_set_transform(size * .5 * (1.0 - k), 0, Vector2(k, k)); var s := StyleBoxFlat.new(); s.bg_color = Interfaz.HUESO if activo else Color(Interfaz.TINTA, .0 if grupo else .66); s.set_corner_radius_all(int(size.y / 2) if redondo else 9); s.anti_aliasing = true
		if not activo and not grupo: s.set_border_width_all(1); s.border_color = Color(Interfaz.HUESO, .22)
		if redondo: draw_circle(size * .5, size.y * .5, s.bg_color, true, -1, true); draw_arc(size * .5, size.y * .5 - .5, 0, TAU, 64, Color(Interfaz.HUESO, .0 if activo else .22), 1.0, true)
		else: draw_style_box(s, Rect2(Vector2.ZERO, size))
		var c := Interfaz.TINTA if activo else Interfaz.HUESO
		if icono: var l := size.y * .56; var r := icono.get_size(); var e := l / maxf(r.x, r.y); draw_texture_rect(icono, Rect2(size * .5 - r * e * .5, r * e), false, c)
		if texto != "": var w := ui.f7.get_string_size(texto, HORIZONTAL_ALIGNMENT_LEFT, -1, tam).x; draw_string(ui.f7, Vector2((size.x - w) * .5, size.y * .5 + tam * .35), texto, HORIZONTAL_ALIGNMENT_LEFT, -1, tam, c)
class Mando extends Control: # palanca: aparece donde cae el dedo
	var centro := Vector2.ZERO; var base := Vector2.ZERO; var perilla := Vector2.ZERO; var vivo := false; const R := 74.0
	func _draw() -> void:
		var a := 1.0 if vivo else .55; draw_circle(centro, R, Color(Interfaz.TINTA, .34 * a)); draw_arc(centro, R, 0, TAU, 72, Color(Interfaz.HUESO, .42 * a), 1.5, true); draw_circle(centro + perilla * R, 31, Color(Interfaz.HUESO, .78 * a), true, -1, true)
class Medidor extends Control:
	var ui: Interfaz; var fps := 0.0; var peor := 0.0; var sub := ""; var ms: Array[float] = []; var t := 0.0
	func _draw() -> void:
		var s := StyleBoxFlat.new(); s.bg_color = Color(Interfaz.TINTA, .6); s.set_corner_radius_all(11); draw_style_box(s, Rect2(Vector2.ZERO, size)); var c := Color("9fd39a") if fps >= 50 else (Color("e6d27a") if fps >= 30 else Color("e58a80"))
		draw_string(ui.f7, Vector2(14, 43), "%d" % roundi(fps), HORIZONTAL_ALIGNMENT_LEFT, -1, 38, c); draw_string(ui.f5, Vector2(78, 27), "cuadros por segundo", HORIZONTAL_ALIGNMENT_LEFT, -1, 14, Interfaz.HUESO); draw_string(ui.f5, Vector2(78, 46), "peor momento %d" % roundi(peor), HORIZONTAL_ALIGNMENT_LEFT, -1, 14, Interfaz.GRIS); draw_string(ui.f5, Vector2(14, 67), sub, HORIZONTAL_ALIGNMENT_LEFT, -1, 13, Interfaz.GRIS)
func _init() -> void:
	layer = 5; var tn := TextServerManager.get_primary_interface().name_to_tag("tnum")
	f5 = FontVariation.new(); f5.base_font = load("res://ui/letra.woff2"); f5.opentype_features = {tn: 1}; f5.fallbacks = [load("res://ui/letra-ext.woff2")]; f7 = FontVariation.new(); f7.base_font = load("res://ui/letra-fuerte.woff2"); f7.opentype_features = {tn: 1}
	raiz.set_anchors_preset(Control.PRESET_FULL_RECT); raiz.mouse_filter = Control.MOUSE_FILTER_IGNORE; add_child(raiz)
func texto(p: Node, t: String, x: float, y: float, tam: int, fuerte := false, col := HUESO, ancho := 0.0) -> Label:
	var l := Label.new(); l.text = t; l.position = Vector2(x, y); l.add_theme_font_override("font", f7 if fuerte else f5); l.add_theme_font_size_override("font_size", tam); l.add_theme_color_override("font_color", col); l.mouse_filter = Control.MOUSE_FILTER_IGNORE
	p.add_child(l)
	if ancho > 0: l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART; l.custom_minimum_size.x = ancho; l.size = Vector2(ancho, 0)
	return l
func carga(t: String) -> void:
	velo = ColorRect.new(); velo.color = Color("0b0c0e"); velo.set_anchors_preset(Control.PRESET_FULL_RECT); raiz.add_child(velo); var c := Control.new(); c.set_anchors_preset(Control.PRESET_CENTER); velo.add_child(c); texto(c, "Refugio Prueba", -160, -46, 34, true); l_carga = texto(c, t, -160, 0, 17, false, GRIS)
	var f := ColorRect.new(); f.color = Color(HUESO, .16); f.position = Vector2(-160, 40); f.size = Vector2(320, 3); c.add_child(f); barra = ColorRect.new(); barra.color = HUESO; barra.position = f.position; barra.size = f.size; barra.scale.x = .02; c.add_child(barra)
func avance(k: float, t := "") -> void:
	barra.scale.x = maxf(.02, k); if t != "": l_carga.text = t
func fin_carga() -> void: var t := create_tween(); t.tween_property(velo, "modulate:a", 0.0, .35); t.tween_callback(velo.queue_free)
func boton(p: Node, t: String, r: Rect2, acc: Callable, red := false) -> Boton:
	var b := Boton.new(); b.ui = self; b.texto = t; b.position = r.position; b.size = r.size; b.accion = acc; b.redondo = red; b.mouse_filter = Control.MOUSE_FILTER_IGNORE; p.add_child(b); botones.append(b); return b
func caja(w: float, h: float) -> Panel:
	var p := Panel.new(); p.size = Vector2(w, h); var s := StyleBoxFlat.new(); s.bg_color = Color(TINTA, .93); s.set_corner_radius_all(16); s.set_border_width_all(1); s.border_color = Color(HUESO, .14); p.add_theme_stylebox_override("panel", s); p.visible = false; p.modulate.a = 0; p.mouse_filter = Control.MOUSE_FILTER_IGNORE; raiz.add_child(p); return p
func elige(p: Node, y: float, tit: String, ops: Array, cual: Callable, pon: Callable) -> void: # fila de opciones
	texto(p, tit, 24, y, 15, false, GRIS); var w := 332.0 / ops.size(); var f := Panel.new(); f.position = Vector2(20, y + 25); f.size = Vector2(340, 48); var s := StyleBoxFlat.new(); s.bg_color = Color(HUESO, .08); s.set_corner_radius_all(12); f.add_theme_stylebox_override("panel", s); f.mouse_filter = Control.MOUSE_FILTER_IGNORE; p.add_child(f); var L: Array[Boton] = []
	for i in ops.size():
		var b := boton(f, ops[i][0], Rect2(4 + i * w, 4, w, 40), Callable()); b.grupo = true; b.tam = 17; b.activo = cual.call() == ops[i][1]; L.append(b); b.accion = func(): pon.call(ops[i][1]); for o in L: o.activo = o == b; o.queue_redraw()
func arma(juego: Node3D) -> void:
	j = juego; mando = Mando.new(); mando.set_anchors_preset(Control.PRESET_FULL_RECT); mando.mouse_filter = Control.MOUSE_FILTER_IGNORE; raiz.add_child(mando); med = Medidor.new(); med.ui = self; med.size = Vector2(232, 78); med.mouse_filter = Control.MOUSE_FILTER_IGNORE; raiz.add_child(med)
	b_correr = boton(raiz, "", Rect2(0, 0, 92, 92), func(): corre = not corre; b_correr.activo = corre; b_correr.queue_redraw(), true); b_correr.icono = load("res://ui/correr.png"); b_op = boton(raiz, "Opciones", Rect2(0, 0, 124, 50), func(): abre_panel(not panel.visible or panel.modulate.a < .5))
	panel = caja(380, 452); texto(panel, "Opciones", 24, 18, 23, true); boton(panel, "Cerrar", Rect2(276, 14, 84, 44), func(): abre_panel(false)).tam = 16
	elige(panel, 74, "Zombies en la calle", [["10", 10], ["25", 25], ["50", 50], ["100", 100], ["150", 150]], func(): return j.n_zombis, func(v): j.pon_zombis(v); j.guarda_ajustes()); elige(panel, 162, "Calidad de imagen", [["Auto", "auto"], ["Baja", "baja"], ["Media", "media"], ["Alta", "alta"]], func(): return j.calidad, func(v): j.calidad = v; j.aplica()); elige(panel, 250, "Sombras", [["Con sombras", true], ["Sin sombras", false]], func(): return j.sombras, func(v): j.sombras = v; j.aplica())
	boton(panel, "Ver qué le pesa a la tablet", Rect2(20, 350, 340, 52), func(): abre_panel(false); j.empieza_prueba()).activo = true; texto(panel, "Dura medio minuto. Al final ves la tabla.", 24, 416, 14, false, GRIS); boton(panel, "Créditos", Rect2(276, 408, 84, 36), func(): anima(panel, false); anima(credi, true)).tam = 14
	credi = caja(760, 560); texto(credi, "Créditos", 28, 20, 25, true); texto(credi, Creditos.T, 28, 64, 14, false, Color(HUESO, .8), 704); boton(credi, "Cerrar", Rect2(28, 500, 150, 44), func(): anima(credi, false)).activo = true
	resul = caja(700, 542); aviso = texto(raiz, "", 0, 0, 17, true); aviso.add_theme_constant_override("outline_size", 6); aviso.add_theme_color_override("font_outline_color", Color(TINTA, .8)); acomoda(); get_viewport().size_changed.connect(acomoda)
func acomoda() -> void:
	var v := get_viewport().get_visible_rect().size; var ws := Vector2(DisplayServer.window_get_size()); var sa := DisplayServer.get_display_safe_area(); var e := v.x / maxf(ws.x, 1.0); var iz := 26.0; var de := 26.0; var ab := 26.0; var ar := 20.0
	if OS.has_feature("mobile"): iz = maxf(iz, sa.position.x * e + 10); de = maxf(de, (ws.x - sa.end.x) * e + 10); ab = maxf(ab, (ws.y - sa.end.y) * e + 10); ar = maxf(ar, sa.position.y * e + 10)
	med.position = Vector2(iz, ar); b_op.position = Vector2(v.x - de - 124, ar); b_correr.position = Vector2(v.x - de - 110, v.y - ab - 130); mando.base = Vector2(iz + 118, v.y - ab - 112); if not mando.vivo: mando.centro = mando.base
	mando.queue_redraw(); panel.position = Vector2(v.x - de - 380, maxf(ar, minf(ar + 62, v.y - 452 - 12))); resul.position = ((v - resul.size) * .5).round(); credi.position = ((v - credi.size) * .5).round(); aviso.position = Vector2(v.x * .5 - 150, v.y - ab - 60)
func anima(p: Panel, si: bool) -> void:
	if tw.has(p) and tw[p]: tw[p].kill()
	var t := create_tween().set_parallel().set_trans(Tween.TRANS_QUINT).set_ease(Tween.EASE_OUT); tw[p] = t; if si: p.visible = true; p.pivot_offset = Vector2(p.size.x, 0) if p == panel else p.size * .5; if p.modulate.a < .05: p.scale = Vector2(.97, .97)
	t.tween_property(p, "modulate:a", 1.0 if si else 0.0, .22 if si else .15); t.tween_property(p, "scale", Vector2.ONE if si else Vector2(.98, .98), .22 if si else .15); if not si: t.chain().tween_callback(func(): p.visible = false)
func abre_panel(si: bool) -> void: anima(panel, si)
func cierra_algo() -> bool:
	for p in [resul, credi, panel]: if p and p.visible and p.modulate.a > .5: anima(p, false); return true
	return en_prueba
func toca_boton(p: Vector2) -> Boton:
	var tapa: Panel = null; var mejor: Boton = null; var md := 14.0
	for q in [panel, credi, resul]: if q.visible and q.modulate.a > .5: tapa = q
	for b in botones:
		if not b.is_visible_in_tree(): continue
		var en: Panel = null
		for q in [panel, credi, resul]: if q.is_ancestor_of(b): en = q
		if en != tapa and (en or tapa != panel): continue
		if tapa and not tapa.is_ancestor_of(b) and tapa.get_global_rect().has_point(p): continue
		var r := b.get_global_rect(); var d := (p - p.clamp(r.position, r.end)).length(); if d < md: md = d; mejor = b
	return mejor
func _input(e: InputEvent) -> void:
	if not j or not j.listo or en_prueba: return
	if e is InputEventScreenTouch:
		if e.pressed:
			var b := toca_boton(e.position)
			if b: dedos[e.index] = b; b.aprieta(true); return
			for p in [panel, credi, resul]: if p.visible and p.modulate.a > .5 and (p != panel or p.get_global_rect().has_point(e.position)): dedos[e.index] = "nada"; return
			if e.position.x < raiz.size.x * .42 and not dedos.values().has("mando"): dedos[e.index] = "mando"; mando.vivo = true; mando.centro = e.position.clamp(Vector2(mando.R + 8, mando.R + 8), raiz.size - Vector2(mando.R + 8, mando.R + 8)); mando.perilla = Vector2.ZERO; mando.queue_redraw()
			elif not dedos.values().has("mira"): dedos[e.index] = "mira"
		else:
			var q = dedos.get(e.index); dedos.erase(e.index)
			if q is Boton:
				q.aprieta(false)
				if not e.canceled and q.get_global_rect().grow(26).has_point(e.position): q.accion.call()
			elif q is String and q == "mando": suelta()
	elif e is InputEventScreenDrag:
		var q = dedos.get(e.index)
		if q is String and q == "mando": var d: Vector2 = (e.position - mando.centro) / mando.R; if d.length() > 1.0: mando.centro += (d - d.normalized()) * mando.R * .55; d = d.normalized()
		if q is String and q == "mando": mando.perilla = ((e.position - mando.centro) / mando.R).limit_length(1.0); palanca = mando.perilla; mando.queue_redraw()
		elif q is String and q == "mira": mirada += e.relative * .0048
func suelta() -> void: palanca = Vector2.ZERO; mando.vivo = false; mando.perilla = Vector2.ZERO; mando.centro = mando.base; mando.queue_redraw()
func _notification(w: int) -> void:
	if w == NOTIFICATION_APPLICATION_FOCUS_OUT and mando: dedos.clear(); suelta()
func mide(dt: float) -> void:
	med.ms.append(dt); med.t += dt
	if med.t >= .5: pinta_medidor()
func pinta_medidor() -> void:
	var s := 0.0; var p := 0.0
	for x in med.ms: s += x; p = maxf(p, x)
	med.fps = med.ms.size() / maxf(s, .001); med.peor = 1.0 / maxf(p, .001); med.ms.clear(); med.t = 0.0; var v := Vector2(DisplayServer.window_get_size()) * get_viewport().scaling_3d_scale; med.sub = "%d zombies · imagen %d × %d" % [j.n_zombis, v.x, v.y]; med.queue_redraw()
func modo_prueba(si: bool) -> void:
	en_prueba = si; dedos.clear(); suelta(); for c in [mando, b_correr, b_op]: c.visible = not si
	if not si: aviso.text = ""
func avance_prueba(q: String, k: float) -> void: aviso.text = "%s · %d %%" % [q, roundi(k * 100)]
func resultado(r: Array, juego: Node3D) -> void:
	for c in resul.get_children(): if c is Boton: botones.erase(c)
	for c in resul.get_children(): c.queue_free()
	texto(resul, "Qué le pesa a tu tablet", 28, 18, 25, true); texto(resul, "Toma una captura de esta pantalla y mándala por el chat.", 28, 54, 16, false, GRIS); var X := [28, 262, 372, 478, 590]; var base: float = r[0].ms
	for i in 5: texto(resul, ["", "Cuadros", "Milisegundos", "Diferencia", "Gráficos"][i], X[i], 86, 13, false, GRIS)
	for k in r.size():
		var q: Dictionary = r[k]; var y := 106 + k * 28; var c: Color = Color("9fd39a") if q.fps >= 50 else (Color("e6d27a") if q.fps >= 30 else Color("e58a80")); texto(resul, q.q, X[0], y, 17, k == 0); texto(resul, "%.0f" % q.fps, X[1], y, 17, true, c); texto(resul, "%.1f" % q.ms, X[2], y, 17); texto(resul, "" if k == 0 else "%+.1f" % (q.ms - base), X[3], y, 17, true); texto(resul, "%.1f" % q.gpu if q.gpu > .01 else "sin dato", X[4], y, 17)
	var v := Vector2(DisplayServer.window_get_size()); var e := get_viewport().scaling_3d_scale; texto(resul, "%s · %s (%s) · calidad %s %d · imagen %d × %d de %d × %d · %d dibujos · %d mil triángulos%s" % [OS.get_model_name(), RenderingServer.get_video_adapter_name(), "Vulkan" if RenderingServer.get_current_rendering_method() == "mobile" else "OpenGL", juego.calidad, juego.cal.nivel, v.x * e, v.y * e, v.x, v.y, r[0].dib, r[0].tri / 1000, "" if juego.cierre == "" else " · la vez pasada se cerró en: " + juego.cierre], 28, 420, 13, false, GRIS, 644)
	boton(resul, "Cerrar", Rect2(28, 478, 150, 46), func(): anima(resul, false)).activo = true; boton(resul, "Repetir", Rect2(190, 478, 150, 46), func(): anima(resul, false); juego.empieza_prueba()); print("RESULTADO ", JSON.stringify(r)); anima(resul, true)
