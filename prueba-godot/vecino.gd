class_name Vecino extends Cuerpo
# Cuerpo de un vecino: cambia de un movimiento a otro sin brincos y lleva en la mano lo que toque (rifle, hacha o martillo)
var armas := {}; var ap: PackedVector3Array; var aq: PackedVector4Array; var dura := .22; var pend := ""; var una_vez := false; var toca_a := ""
func viste(m: Mesh) -> void:
	super(m); ap = m.get_meta("ap"); aq = m.get_meta("aq")
	for k in clips:
		var n: String = clips[k].arma; if n == "" or armas.has(n): continue
		var g := Arma.new(n); g.visible = false; armas[n] = g; add_child(g); for q in g.piezas: q.visibility_range_end = 60.0
# pide un movimiento; si ya va hacia él no hace nada, y si venía de ahí da la vuelta desde donde va
func haz(k: String, en := .22) -> void:
	if not clips.has(k): k = "quieto"
	if b == "":
		if a == k: pend = ""; return
		b = k; tb = 0.0; w = 0.0; dura = en; pend = ""
	elif b == k: pend = ""
	elif a == k: var x := a; a = b; b = x; var y := t; t = tb; tb = y; w = 1.0 - w; pend = ""
	else: pend = k
func otra_vez(k: String) -> void: # disparo: empieza de nuevo aunque ya esté disparando
	if not clips.has(k): return
	a = b if b != "" and w > .5 else a; b = k; tb = 0.0; w = 0.0; dura = .06; pend = ""
func vive(dt: float, vel: float) -> void:
	avanza(dt, vel)
	if b != "":
		w += dt / dura
		if w >= 1.0: a = b; t = tb; b = ""; w = 0.0; if pend != "": var k := pend; pend = ""; haz(k)
	elif clips[a].lazo == 0 and t >= clips[a].d: haz("apunta" if a == "tira" else "quieto")
func _tr(k: String, tt: float) -> Transform3D:
	var x := cuadro(k, tt); var i := int(x.x); var j := int(x.y); var p := aq[i]; var q := aq[j]; return Transform3D(Basis(Quaternion(p.x, p.y, p.z, p.w).slerp(Quaternion(q.x, q.y, q.z, q.w), x.z)), ap[i].lerp(ap[j], x.z))
func manos() -> void: # el arma sigue a la mano que calculó el taller
	var A: String = clips[a].arma; var B: String = clips[b].arma if b != "" else A; var n := B if b != "" and w > .5 else A
	if toca_a != n and toca_a != "": armas[toca_a].visible = false
	toca_a = n; if n == "": return
	var g: Arma = armas[n]; g.visible = true
	if b == "" or A != B: g.transform = _tr(b, tb) if b != "" and w > .5 else _tr(a, t)
	else: g.transform = _tr(a, t).interpolate_with(_tr(b, tb), w)
