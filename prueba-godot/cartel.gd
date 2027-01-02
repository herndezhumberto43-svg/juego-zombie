class_name Cartel extends Control
# Letrero grande al empezar y al terminar una misión: [línea de arriba, estrellas, título, detalle, color]
var ui: Interfaz; var q := ["", 0, "", "", Color.WHITE]; var tb: Tween; var queda := 0.0; var y0 := 164.0
const W := 560.0
func _init() -> void: mouse_filter = MOUSE_FILTER_IGNORE; visible = false; modulate.a = 0.0
func di(x: Array, s: float) -> void:
	q = x; var h := 30.0 + _alto(q[2], 27, ui.f7); if q[3] != "": h += 4.0 + _alto(q[3], 15, ui.f5)
	size = Vector2(W, h + 22.0); queda = s; acomoda(); queue_redraw(); _mueve(true)
func _alto(t: String, tam: int, f: Font) -> float: return f.get_multiline_string_size(Idioma.t(t), HORIZONTAL_ALIGNMENT_CENTER, W - 56.0, tam).y
func acomoda() -> void: position.x = roundf((ui.raiz.size.x - W) * .5); pivot_offset = size * .5; y0 = _lugar()
func _lugar() -> float: # debajo de la lista de objetivos si se encimarían
	var o: Control = ui.obj; return 164.0 if not o.is_visible_in_tree() or o.position.x + o.size.x + 10.0 < position.x else maxf(164.0, o.position.y + o.size.y + 10.0)
func paso(dt: float) -> void:
	if queda <= 0.0: return
	queda -= dt; if queda <= 0.0: _mueve(false); return
	if absf(_lugar() - y0) > 1.0: y0 = _lugar(); _mueve(true) # la lista creció o se encogió
func _mueve(si: bool) -> void:
	if tb: tb.kill()
	if si and not visible: modulate.a = 0.0; position.y = y0 - 8.0
	visible = true; tb = create_tween().set_parallel().set_trans(Tween.TRANS_QUINT).set_ease(Tween.EASE_OUT); tb.tween_property(self, "modulate:a", 1.0 if si else 0.0, .26 if si else .18); tb.tween_property(self, "position:y", y0 if si else y0 - 8.0, .26 if si else .18)
	if not si: tb.chain().tween_callback(func(): visible = false)
static func estrella(n: CanvasItem, c: Vector2, r: float, col: Color) -> void:
	var P := PackedVector2Array(); for i in 10: P.append(c + Vector2.from_angle(-PI * .5 + i * PI / 5.0) * (r if i % 2 == 0 else r * .44))
	n.draw_colored_polygon(P, col)
func _draw() -> void:
	draw_style_box(ui.caja_de(Color(.047, .05, .055, .74), 16, Color(1, 1, 1, .12)), Rect2(Vector2.ZERO, size)); var t: String = q[0]; var w := ui.f7.get_string_size(Idioma.t(t), HORIZONTAL_ALIGNMENT_LEFT, -1, 12).x; var e: int = q[1]; var an := w + (10.0 + e * 15.0 if e else 0.0); var x := (W - an) * .5
	draw_string(ui.f7, Vector2(x, 27), Idioma.t(t), HORIZONTAL_ALIGNMENT_LEFT, -1, 12, q[4]); x += w + 17.0
	for i in e: estrella(self, Vector2(x + i * 15.0, 22.6), 6.0, q[4])
	var y := 34.0; draw_multiline_string(ui.f7, Vector2(28, y + ui.f7.get_ascent(27)), Idioma.t(q[2]), HORIZONTAL_ALIGNMENT_CENTER, W - 56.0, 27, -1, Interfaz.CLARO); y += _alto(q[2], 27, ui.f7) + 4.0
	if q[3] != "": draw_multiline_string(ui.f5, Vector2(28, y + ui.f5.get_ascent(15)), Idioma.t(q[3]), HORIZONTAL_ALIGNMENT_CENTER, W - 56.0, 15, -1, Color(Interfaz.HUESO, .86))
