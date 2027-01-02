class_name Afuera extends Node3D
# Todo lo que hay fuera de la ciudad: suelo, caminos, agua, árboles, construcciones, piedras y hierba. También lo que estorba
# (paredes y troncos), que se pone al acercarse y se quita al alejarse.
const BORDE := 373.0; const LIM := Rect2(-2985, -2985, 5970, 5970)
const AGUA := -.42; const FONDO := -1.3; const CUADRO := 160.0; const MITAD := 3200.0
class Bloque:
	var ce := 0; var r := Rect2(); var L: Array[Mundo.Caja] = []; var i := 0; var n := 0; var nc := 0; var c := PackedFloat32Array(); var sale := false
var M: Mundo; var T: Terreno; var K: Caminos; var C: Campo; var Z: Sitios; var Q: Matas; var H: Pasto; var agua := MeshInstance3D.new(); var bloques := {}; var turno := 0; var nombres := {}; var fuera := 0.0; var nb := PackedByteArray(); var no := Vector2(); var np := 2.0; var nw := 0; var nh := 0 # el piso de Nueva Aurora en cuadritos
func _init(m: Mundo) -> void: M = m
func prepara(avance: Callable) -> void:
	T = Terreno.new(); add_child(T); avance.call(.1); await get_tree().process_frame
	K = Caminos.new(); add_child(K); C = Campo.new(T); add_child(C); await C.prepara(func(_x): pass); avance.call(.2); await get_tree().process_frame
	Z = Sitios.new(); add_child(Z); await Z.prepara(Sitios.lee(), func(x: float): avance.call(.2 + .6 * x)); Q = Matas.new(); add_child(Q); Q.prepara(); avance.call(.9); await get_tree().process_frame
	H = Pasto.new(T); add_child(H); agua.mesh = load("res://campo/agua.res"); var w := ShaderMaterial.new(); w.shader = load("res://sombreado/agua.gdshader"); w.set_shader_parameter("ondas", load("res://tex/ondas.png")); agua.material_override = w; agua.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; add_child(agua)
	nombres = Pieza.dato("res://campo/nombres.dat"); var a: Dictionary = Pieza.dato("res://campo/aurora.dat"); nb = a.b; no = Vector2(a.x, a.z); np = 1.0 / a.p; nw = a.w; nh = a.h; _fuente(); avance.call(1.0)
func _fuente() -> void: # la fuente del parque de Nueva Aurora: el borde de cantera, y que no se pueda caminar sobre el agua (las balas sí pasan)
	var c := Vector3(-2131, 3.18, 1588.33); var m := Molde.new(); m.aro(c, [[9.16, -.5], [9.16, .74], [9.3, .8], [9.3, .98], [8.28, .98], [8.28, .6]], Molde.CANTERA); var n := MeshInstance3D.new(); n.mesh = m.malla(); n.visibility_range_end = 180.0; n.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; add_child(n)
	for a: float in [15.0, 45.0, 75.0]: var k := M.agrega(c.x, c.z, cos(deg_to_rad(a)) * 9.2, sin(deg_to_rad(a)) * 9.2, 0.0, c.y, c.y + 4.5); k.reja = true
# ---------------------------------------------------------------- el suelo que se pisa
func alto(p: Vector2, y := 1e9) -> float: # el fondo del agua llega a la cintura; el puente solo cuenta si estás a su altura
	var t := maxf(T.alto(p), FONDO); if p.x < -1420.0 and p.y > 620.0: t = maxf(t, losa(p))
	var c := K.alto(p); return c if c > t and (c < t + 1.5 or c < y + .7) else t
func losa(p: Vector2) -> float: # calle, banqueta, pórtico o cuarto de Nueva Aurora; muy abajo si ahí no hay piso hecho
	var i := int((p.x - no.x) * np); var k := int((p.y - no.y) * np); if i < 0 or k < 0 or i >= nw or k >= nh: return -99.0
	var v := nb[k * nw + i]; return 2.9 + v * .004 if v else -99.0
func normal(p: Vector2, y := 1e9) -> Vector3:
	if p.x < -1420.0 and p.y > 620.0 and losa(p) > 0.0: return Vector3.UP
	return Vector3(alto(p - Vector2(.5, 0), y) - alto(p + Vector2(.5, 0), y), 1.0, alto(p - Vector2(0, .5), y) - alto(p + Vector2(0, .5), y)).normalized()
func _en(p: Vector2) -> int: return clampi(int((p.y + MITAD) / 20.0), 0, 319) * 320 + clampi(int((p.x + MITAD) / 20.0), 0, 319)
func nombre(p: Vector2) -> String: return nombres.n[nombres.z[_en(p)]]
func peligro(p: Vector2) -> float: return nombres.m[_en(p)] * .01 # cuántos infectados hay comparado con la ciudad
# ---------------------------------------------------------------- cada cuadro
func paso(p: Vector3, c: Transform3D, fov := 62.0, ya := false) -> void:
	turno += 1; var q := Vector2(p.x, p.z); fuera = maxf(absf(q.x), absf(q.y)); T.paso(c, fov, ya); K.paso(p, ya); C.paso(p, ya); Z.paso(p, ya); var v := fuera > 300.0
	if v != Q.visible or ya: Q.visible = v; H.visible = v
	if v: Q.paso(p, ya); H.paso(p, ya)
	if ya or turno % 12 == 0: _cuales(q)
	var k := 1000000 if ya else 50
	for ce: int in bloques.keys():
		var b: Bloque = bloques[ce]
		if b.sale:
			while b.L.size() and k > 0: M.quita(b.L.pop_back()); k -= 1
			if b.L.is_empty(): bloques.erase(ce)
		elif b.i < b.n: k -= _pon(b, k)
		if k <= 0: break
func _cuales(q: Vector2) -> void:
	var i0 := floori((q.x - 75.0 + MITAD) / CUADRO); var i1 := floori((q.x + 75.0 + MITAD) / CUADRO); var k0 := floori((q.y - 75.0 + MITAD) / CUADRO); var k1 := floori((q.y + 75.0 + MITAD) / CUADRO)
	for k in range(maxi(k0, 0), mini(k1, 39) + 1): for i in range(maxi(i0, 0), mini(i1, 39) + 1):
		var ce := k * 40 + i
		if bloques.has(ce):
			if not bloques[ce].sale: continue
			if bloques[ce].L.size(): bloques[ce].sale = false; bloques[ce].i = bloques[ce].n; if bloques[ce].L.size() < bloques[ce].n: _rehace(bloques[ce])
			continue
		var b := Bloque.new(); b.ce = ce; b.r = Rect2(i * CUADRO - MITAD, k * CUADRO - MITAD, CUADRO, CUADRO); b.c = Z.dat.cajas.get(ce, PackedFloat32Array()); b.nc = b.c.size() / 6; b.n = b.nc + C.ini[ce + 1] - C.ini[ce]; bloques[ce] = b
	for ce: int in bloques: if Ciudad.dist(bloques[ce].r, q) > 125.0: bloques[ce].sale = true
func _rehace(b: Bloque) -> void: # volviste mientras se estaba quitando
	while b.L.size(): M.quita(b.L.pop_back())
	b.i = 0
func _pon(b: Bloque, tope: int) -> int:
	var k := 0
	while b.i < b.n and k < tope:
		if b.i < b.nc: var o := b.i * 6; var c := b.c; b.L.append(M.agrega((c[o] + c[o + 1]) * .5, (c[o + 2] + c[o + 3]) * .5, absf(c[o + 1] - c[o]) * .5, absf(c[o + 3] - c[o + 2]) * .5, 0.0, c[o + 5], c[o + 4]))
		else:
			var o := (C.ini[b.ce] + b.i - b.nc) * 8; var x := C.b.decode_u16(o) * .1 - MITAD; var z := C.b.decode_u16(o + 2) * .1 - MITAD; var r := .28 * C.b[o + 4] / 128.0; var h := T.alto(Vector2(x, z)); var a := M.agrega(x, z, r, r, 0.0, h - 1.0, h + 7.0); a.tronco = true; b.L.append(a)
		b.i += 1; k += 1
	return k
func leyendo() -> int: return Z.leyendo()
func partes() -> Array[RID]: # lo que está a la vista, para la carga
	var L := Z.partes()
	for t in K.L: if t.inst.is_valid(): L.append(t.inst)
	for i in C.cu: L.append(C.cu[i].inst)
	return L
func muestras() -> Array: # una malla de cada clase de material
	var L := [[0, K.malla(0), null], [0, C.hoja, null], [0, H.mm.mesh, H.nodo.material_override], [0, agua.mesh, agua.material_override], [0, T.mm[1].mesh, T.mat]]
	for k in C.cer: for m: MultiMesh in k: L.append([0, m.mesh, null])
	for k in Q.mm: for m: MultiMesh in k: L.append([0, m.mesh, null])
	for f: String in Z.dat.muestra: L.append([0, load(f), null])
	return L
