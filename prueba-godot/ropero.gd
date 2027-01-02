class_name Ropero extends Node3D
# La ropa de la tienda: cambia el color de la camisa y del pantalón sin perder la tela, y cuelga gorra, casco, lentes y chaleco a la medida de cada cuerpo.
# color: [camisa, pantalón, contraste]
const COLOR := {"lenador": [0x67402c, 0x4a3a2a, .6], "granjero": [0x4c6a42, 0x6a5638, 1.0], "harapos": [0x7c6c50, 0x544a38, .7], "deportivo": [0xb0302a, 0x26262b, .45], "estudiante": [0x34479a, 0x34425e, .5], "moto": [0x1d1d20, 0x222226, .5], "mecanico": [0x2c548e, 0x2c4c7e, .5], "vaquero": [0x5f83b8, 0x34425e, 1.0], "policia": [0x24345a, 0x1a2236, .5], "militar": [0x454c31, 0x42462f, .55]}
# medidas: orilla de la camisa, orilla de la bota y brillo medio de cada tela
const TELA := {"m": {"h": 1.02, "b": .19, "lt": .055, "lp": .08}, "f": {"h": 1.0, "b": .375, "lt": .026, "lp": .062}}
const PINT := {"skin1": [0x5d6b45, .8], "skin2": [0x202024, .85], "skin3": [0xbfa878, .8], "skin4": [0xd8dce0, .9]}
static var med := {}; static var mt_liso: ShaderMaterial; static var ropas := {}; static var armas_mt := {}
var pj: Persona; var cosas: Array = [] # [nodo, hueso]
func _init(p: Persona) -> void: pj = p
static func lin(h: int) -> Vector3: var c := Color.hex((h << 8) | 255).srgb_to_linear(); return Vector3(c.r, c.g, c.b) # como Vector3: un Color se convertiría dos veces
static func liso() -> ShaderMaterial:
	if mt_liso == null: mt_liso = ShaderMaterial.new(); mt_liso.shader = load("res://sombreado/liso.gdshader")
	return mt_liso
func pon(k: String, acc: Array) -> void:
	var s := pj.set_
	if not COLOR.has(k): pj.malla.set_surface_override_material(0, null)
	else:
		var n := s + k
		if not ropas.has(n):
			var b: ShaderMaterial = pj.malla.mesh.surface_get_material(0); var m := ShaderMaterial.new(); m.shader = load("res://sombreado/persona_ropa.gdshader"); var c: Array = COLOR[k]; var T: Dictionary = TELA[s]
			for u: String in ["tc", "tn", "to", "relieve"]: m.set_shader_parameter(u, b.get_shader_parameter(u))
			m.set_shader_parameter("arriba", lin(c[0])); m.set_shader_parameter("abajo", lin(c[1])); m.set_shader_parameter("contraste", c[2]); m.set_shader_parameter("tela", Vector4(T.h, T.b, T.lt, T.lp)); m.set_shader_parameter("mujer", s == "f"); m.set_shader_parameter("zona", _zonas()); m.set_shader_parameter("esc", pj.esc); ropas[n] = m
		ropas[n].set_shader_parameter("paleta", Esqueleto.tx); pj.malla.set_surface_override_material(0, ropas[n])
	for q in cosas: q[0].queue_free()
	cosas.clear(); if acc.size(): _ponte(acc)
func _zonas() -> PackedInt32Array: # de cada hueso: 1 brazo, 2 tronco, 4 pierna
	var z := PackedInt32Array(); z.resize(128); var H := Esqueleto.HU
	for n: String in ["L_UpperArm", "L_Forearm", "L_Hand", "R_UpperArm", "R_Forearm", "R_Hand"] + (["Neck"] if pj.set_ == "m" else []): z[H[n]] = 1
	for n: String in ["Pelvis", "Spine", "Spine1", "Spine2", "L_Clavicle", "R_Clavicle"]: z[H[n]] = 2
	for n: String in ["L_Thigh", "L_Calf", "R_Thigh", "R_Calf"]: z[H[n]] = 4
	for a in pj.art:
		for i in 3: if a.h + i < 128: z[a.h + i] = z[a.c]
		if a.t > 0: for i in 4: if a.tw + i < 128: z[a.tw + i] = z[a.c]
	return z
# ---------------------------------------------------------------- medidas de la cabeza y del pecho, en la postura de descanso
func _mide() -> Dictionary:
	var s := pj.set_; if med.has(s): return med[s]
	var A: Array = pj.malla.mesh.surface_get_arrays(0); var V: PackedVector3Array = A[Mesh.ARRAY_VERTEX]; var B: PackedByteArray = A[Mesh.ARRAY_CUSTOM0]; var W: PackedByteArray = A[Mesh.ARRAY_CUSTOM1]; var H: int = Esqueleto.HU.Head; var h := pj.bp[H]; var cara := PackedVector3Array(); var t := AABB(); var hay := false; var nw := W.size() / V.size()
	for i in V.size():
		var b := 0; var w := -1
		if nw == 4:
			for k in 4: if W[i * 4 + k] > w: w = W[i * 4 + k]; b = B[i * 4 + k]
		else: b = B[i * 4]
		if b == H: cara.append(V[i])
		elif b >= 1 and b <= 3 and V[i].y > 1.1 and V[i].y < 1.42:
			if hay: t = t.expand(V[i])
			else: t = AABB(V[i], Vector3.ZERO); hay = true
	var an := AABB(); hay = false; var top := 0.0; var ojo := -9.0; var sien := 0.0
	for q in cara:
		top = maxf(top, q.y); var y := q.y - h.y; var x := absf(q.x - h.x)
		if y > .1 and y < .17:
			if hay: an = an.expand(q)
			else: an = AABB(q, Vector3.ZERO); hay = true
		if y > .06 and y < .1 and x > .02 and x < .045: ojo = maxf(ojo, q.z)
		if y > .07 and y < .1 and q.z > h.z + .03: sien = maxf(sien, x)
	med[s] = {"h": h, "t": t, "an": an, "top": top, "ojo": ojo, "sien": sien, "n": cara.size()}; return med[s]
func _cuelga(L: Liso, hueso: String) -> void: # el dibujo está en la postura de descanso: se mueve con su hueso
	var n := MeshInstance3D.new(); n.mesh = L.malla(); n.material_override = liso(); pj.add_child(n); cosas.append([n, Esqueleto.HU[hueso]])
func sigue() -> void: # después de acomodar el cuerpo
	for q in cosas:
		if q[1] < 0: continue # va pegado a la piel
		var i: int = q[1]; var r := pj.wq[i] * pj.bqi[i]; q[0].transform = Transform3D(Basis(r) * pj.esc, (pj.wp[i] - r * pj.bp[i]) * pj.esc); q[0].visible = pj.malla.visible
class Liso: # formas de un solo color, con su brillo; todo lo de una prenda queda en un solo dibujo
	var s := SurfaceTool.new(); var c := Color.WHITE; var uv := Vector2(.8, 0); var luz := Vector2.ZERO; var n := 0 # luz: x = alumbra cuando se prende, y = cuánto lo mueve el viento
	func _init() -> void: s.begin(Mesh.PRIMITIVE_TRIANGLES)
	func tinta(h: int, r: float, m := 0.0) -> void: c = Color.hex((h << 8) | 255).srgb_to_linear(); uv = Vector2(r, m)
	func pon(m: Mesh, t: Transform3D, doble := false) -> void:
		var A := m.surface_get_arrays(0); var V: PackedVector3Array = A[Mesh.ARRAY_VERTEX]; var N: PackedVector3Array = A[Mesh.ARRAY_NORMAL]; var I: PackedInt32Array = A[Mesh.ARRAY_INDEX]; var nb := t.basis.inverse().transposed(); var flip := t.basis.determinant() < 0.0
		for lado in (2 if doble else 1):
			for i in V.size(): s.set_color(c); s.set_uv(uv); s.set_uv2(luz); s.set_normal((nb * N[i]).normalized() * (-1.0 if lado else 1.0)); s.add_vertex(t * V[i])
			for i in range(0, I.size(), 3):
				for k: int in ([0, 2, 1] if flip != (lado == 1) else [0, 1, 2]): s.add_index(n + I[i + k])
			n += V.size()
	func palo(a: Vector3, b: Vector3, r0: float, r1: float, an := 7) -> void: # de un punto a otro
		var y := (b - a).normalized(); var x := y.cross(Vector3.BACK if absf(y.z) < .9 else Vector3.RIGHT).normalized(); tubo((a + b) * .5, r1, r0, a.distance_to(b), Basis(x, y, x.cross(y)), true, false, an)
	func tela(a: Vector3, g: Vector3, h: Vector3, nx := 6) -> void: # bandera: g a lo largo, h hacia abajo; se mueve más en la punta
		var nn := g.cross(h).normalized()
		for lado in 2:
			for i in nx + 1: for k in 2: s.set_color(c); s.set_uv(uv); s.set_uv2(Vector2(0, float(i) / nx)); s.set_normal(nn * (-1.0 if lado else 1.0)); s.add_vertex(a + g * i / nx + h * k)
			for i in nx:
				var q := n + i * 2; for w: int in ([0, 1, 2, 1, 3, 2] if lado == 0 else [0, 2, 1, 1, 2, 3]): s.add_index(q + w)
			n += (nx + 1) * 2
	func _cara(P: Array, N: Array, nx: int, fondo: bool) -> void: # una rejilla de puntos, nx + 1 por renglón
		for i in P.size(): s.set_color(c); s.set_uv(uv); s.set_uv2(luz); s.set_normal(N[i] * (-1.0 if fondo else 1.0)); s.add_vertex(P[i])
		for y in P.size() / (nx + 1) - 1:
			for x in nx: var q := n + y * (nx + 1) + x; for w: int in ([0, 1, nx + 1, 1, nx + 2, nx + 1] if fondo else [0, nx + 1, 1, 1, nx + 1, nx + 2]): s.add_index(q + w)
		n += P.size()
	func gorra(p: Vector3, r: Vector3) -> void: # copa de seis gajos con el frente alto, y visera curva
		var copa := func(a: float, t: float) -> Vector3: var k := pow(cos(t * PI / 2), .78); var f := maxf(0.0, cos(a)); return Vector3(sin(a) * r.x * k, r.y * (sin(t * PI / 2) + .07 * f * sin(t * PI)), cos(a) * r.z * (k + .03 * f * sin(t * PI)))
		for g in 6: # los dos de adelante, claros
			var a0 := PI / 3 * g - PI / 3 + (0.0 if g < 2 else 0.0); tinta(0xcfc4a6 if g < 2 else 0x7d2a22, .95); var P := []; var N := []
			for y in 9:
				for x in 7:
					var a := a0 + PI / 3 * x / 6.0; var t := y / 8.0; var q: Vector3 = copa.call(a, t); var da: Vector3 = copa.call(a + .02, t) - copa.call(a - .02, t); var dt: Vector3 = copa.call(a, minf(1.0, t + .02)) - copa.call(a, maxf(0.0, t - .02)); var nn := dt.cross(da) * -1.0; if nn.length() < 1e-9 or t > .98: nn = Vector3.UP
					nn = nn.normalized(); if nn.dot(q - Vector3(0, r.y * .1, 0)) < 0.0: nn = -nn
					P.append(p + q - nn * (.0012 if x == 0 or x == 6 else 0.0)); N.append(nn)
			_cara(P, N, 6, false)
		tinta(0x7d2a22, .95); esfera(p + Vector3(0, r.y + .001, 0), Vector3(.008, .004, .008), false, 8)
		for lado in 2: # la visera: nace en la frente, se adelanta 7 cm y cae a los lados
			tinta(0x7d2a22 if lado == 0 else 0x6a2a22, .95); var P := []; var N := []
			for y in 6:
				for x in 13:
					var u := x / 6.0 - 1.0; var v := y / 5.0; var a := u * 1.0; var e := .088 * sqrt(maxf(0.0, 1.0 - u * u * .90)); P.append(p + Vector3(sin(a) * (r.x + .001) * (1.0 - .05 * v * absf(u)), .004 - .016 * u * u * (.3 + .7 * v) - .010 * v - .0022 * lado, cos(a) * (r.z + .001) + e * v)); N.append(Vector3(u * .45, 1.0, .2).normalized())
			_cara(P, N, 12, lado == 1)
	func malla() -> ArrayMesh: return s.commit()
	func esfera(p: Vector3, r: Vector3, media := false, an := 28) -> void: var m := SphereMesh.new(); m.radius = 1.0; m.height = 1.0 if media else 2.0; m.is_hemisphere = media; m.radial_segments = an; m.rings = 7 if media else 12; pon(m, Transform3D(Basis.from_scale(r), p))
	func cubo(p: Vector3, t: Vector3, b := Basis()) -> void: var m := BoxMesh.new(); m.size = t; pon(m, Transform3D(b, p))
	func aro(p: Vector3, r: float, g: float, b := Basis()) -> void: var m := TorusMesh.new(); m.inner_radius = r - g; m.outer_radius = r + g; m.rings = 28; m.ring_segments = 8; pon(m, Transform3D(b, p))
	func tubo(p: Vector3, r0: float, r1: float, h: float, b := Basis(), tapas := true, doble := false, an := 28) -> void: var m := CylinderMesh.new(); m.top_radius = r0; m.bottom_radius = r1; m.height = h; m.radial_segments = an; m.rings = 1; m.cap_top = tapas; m.cap_bottom = tapas; pon(m, Transform3D(b, p), doble)
	func banda(p: Vector3, r: Vector2, y0: float, y1: float, a0: float, a1: float, n_ := 16) -> void: # pedazo de cilindro, por fuera y por dentro; el ángulo 0 mira hacia adelante
		for lado in 2:
			for i in n_ + 1:
				var a := lerpf(a0, a1, float(i) / n_); var d := Vector3(sin(a) * r.x, 0, cos(a) * r.y); var nn := Vector3(sin(a) / r.x, 0, cos(a) / r.y).normalized()
				for y: float in [y0, y1]: s.set_color(c); s.set_uv(uv); s.set_uv2(luz); s.set_normal(nn * (-1.0 if lado else 1.0)); s.add_vertex(p + d + Vector3(0, y, 0))
			for i in n_:
				var k := n + i * 2; for q: int in ([0, 1, 2, 1, 3, 2] if lado else [0, 2, 1, 1, 2, 3]): s.add_index(k + q)
			n += (n_ + 1) * 2
func _ponte(acc: Array) -> void:
	var D := _mide(); var h: Vector3 = D.h; var A: AABB = D.an; var w := A.size.x * .5; var d := minf(.112, A.size.z * .5); var cx := A.get_center().x; var cz := A.end.z - d; var y0 := h.y + .108; var mujer := pj.set_ == "f"; var hd := clampf(D.top - y0, .08, .1 if mujer else .13); var o := Vector3(cx, y0, cz)
	if "acc_helmet" in acc:
		var L := Liso.new(); var p := o + Vector3(0, .008, -.004); L.tinta(0x3c4230, .8); L.esfera(p, Vector3(w + .018, hd + .02, d + .02), true); L.banda(p, Vector2(w + .018, d + .02), -.026, .002, -PI, PI, 30); L.tinta(0x23251d, .7); L.pon(_toro(1.0, .045), Transform3D(Basis.from_scale(Vector3(w + .018, .12, d + .02)), p + Vector3(0, -.022, 0)))
		for s: float in [1, -1]: L.cubo(p + Vector3(s * (w + .006), -.075, .012), Vector3(.006, .13, .014), Basis.from_euler(Vector3(-.35, 0, s * -.16)))
		_cuelga(L, "Head")
	elif "acc_cap" in acc:
		var L := Liso.new(); L.gorra(o + Vector3(0, .002, -.002), Vector3(w + .006, hd + .010, d + .008)); _cuelga(L, "Head")
	if "acc_glasses" in acc:
		var L := Liso.new(); var p := Vector3(cx, h.y + .083, D.ojo + .011); var k := Basis(Vector3.RIGHT, PI / 2); var S: float = D.sien
		for s: float in [1, -1]:
			L.tinta(0x10151a, .12, .4); L.tubo(p + Vector3(s * .031, 0, 0), .0265, .0265, .003, k, true, false, 18); L.tinta(0x141414, .4, .3); L.aro(p + Vector3(s * .031, 0, .001), .0255, .0022, k)
			L.cubo(p + Vector3(s * (S + .001), .004, -d * .53), Vector3(.003, .004, d * 1.05)); L.cubo(p + Vector3(s * (.057 + (S - .057) * .5), .004, -.002), Vector3(maxf(.004, S - .056), .003, .003))
		L.cubo(p + Vector3(0, .004, .001), Vector3(.012, .003, .003)); _cuelga(L, "Head")
	if "acc_vest" in acc: _chaleco()
	sigue()
func _chaleco() -> void: # la misma tela del pecho, un poco más afuera: se dobla con el cuerpo; la orilla la recorta el sombreado
	var s := pj.set_; var H := Esqueleto.HU; var ne := pj.bp[H.Neck]; var br := pj.bp[H.L_UpperArm]; var ax := absf(br.x - ne.x); var ab: float = pj.bp[H.Spine].y
	if not med.has("v" + s):
		var A: Array = pj.malla.mesh.surface_get_arrays(0); var V: PackedVector3Array = A[Mesh.ARRAY_VERTEX]; var N: PackedVector3Array = A[Mesh.ARRAY_NORMAL]; var I: PackedInt32Array = A[Mesh.ARRAY_INDEX]; var T := PackedInt32Array(); var q := PackedInt32Array(); q.resize(V.size()); q.fill(-1); var n := 0; var v2 := PackedVector3Array(); var n2 := PackedVector3Array(); var c0 := PackedByteArray(); var c1 := PackedByteArray(); var B: PackedByteArray = A[Mesh.ARRAY_CUSTOM0]; var W: PackedByteArray = A[Mesh.ARRAY_CUSTOM1]
		for t in range(0, I.size(), 3):
			var va := true
			for k in 3: var u := V[I[t + k]]; va = va and u.y > ab - .03 and u.y < br.y + .09 and absf(u.x - ne.x) < ax * 1.12
			if not va: continue
			for k in 3:
				var e := I[t + k]
				if q[e] < 0: q[e] = n; n += 1; v2.append(V[e] + N[e] * .015); n2.append(N[e]); c0.append_array(B.slice(e * 4, e * 4 + 4)); c1.append_array(W.slice(e * 4, e * 4 + 4))
				T.append(q[e])
		var R := []; R.resize(Mesh.ARRAY_MAX); R[Mesh.ARRAY_VERTEX] = v2; R[Mesh.ARRAY_NORMAL] = n2; R[Mesh.ARRAY_CUSTOM0] = c0; R[Mesh.ARRAY_CUSTOM1] = c1; R[Mesh.ARRAY_INDEX] = T
		var tg := PackedFloat32Array(); tg.resize(n * 4); var tu := PackedVector2Array(); tu.resize(n)
		for k in n: tg[k * 4] = 1.0; tg[k * 4 + 3] = 1.0
		R[Mesh.ARRAY_TANGENT] = tg; R[Mesh.ARRAY_TEX_UV] = tu; var m := ArrayMesh.new(); m.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, R, [], {}, (Mesh.ARRAY_CUSTOM_RGBA8_UNORM << Mesh.ARRAY_FORMAT_CUSTOM0_SHIFT) | (Mesh.ARRAY_CUSTOM_RGBA8_UNORM << Mesh.ARRAY_FORMAT_CUSTOM1_SHIFT)); m.custom_aabb = pj.malla.mesh.get_aabb()
		var mt := ShaderMaterial.new(); mt.shader = load("res://sombreado/persona_chaleco.gdshader"); mt.set_shader_parameter("corte", Vector4(ne.x, ax, ab, br.y)); m.surface_set_material(0, mt); med["v" + s] = m
		var F := {} # hasta dónde sale el pecho en el lugar de cada bolsa
		for x: float in [-.075, 0, .075]:
			var z := -9.0
			for u in v2: if absf(u.x - ne.x - x) < .03 and absf(u.y - ab - .13) < .06: z = maxf(z, u.z)
			F[x] = z
		med["b" + s] = F
	var M: ArrayMesh = med["v" + s]; M.surface_get_material(0).set_shader_parameter("paleta", Esqueleto.tx); var n3 := MeshInstance3D.new(); n3.mesh = M; pj.malla.add_child(n3); cosas.append([n3, -1])
	for u: String in ["fila", "tinte"]: var va: Variant = pj.malla.get_instance_shader_parameter(u); if va != null: n3.set_instance_shader_parameter(u, va)
	var L := Liso.new(); var F2: Dictionary = med["b" + s]
	for x: float in F2:
		var g := Basis(Vector3.UP, x * 2.6); var c := Vector3(ne.x + x, ab + .125, F2[x] + .008); L.tinta(0x4c5238, .9); L.cubo(c, Vector3(.062, .105, .03), g); L.tinta(0x3d422d, .9); L.cubo(c + g * Vector3(0, .034, .003), Vector3(.065, .042, .031), g); L.tinta(0x1d1f18, .5); L.cubo(c + g * Vector3(0, .016, .0195), Vector3(.012, .012, .003), g)
	_cuelga(L, "Spine1")
static func _toro(r: float, g: float) -> TorusMesh: var m := TorusMesh.new(); m.inner_radius = r - g; m.outer_radius = r + g; m.rings = 32; m.ring_segments = 8; return m
# ---------------------------------------------------------------- pintura de armas: conserva el desgaste y los relieves
static func pinta(a: Arma, k: String) -> void:
	for o in a.piezas:
		if not PINT.has(k): o.set_surface_override_material(0, null); continue
		var b: ShaderMaterial = o.mesh.surface_get_material(0); var n := b.resource_path + k
		if not armas_mt.has(n):
			var m := ShaderMaterial.new(); m.shader = load("res://sombreado/arma_pinta.gdshader"); var c: Array = PINT[k]
			for u: String in ["tc", "tn", "to", "relieve", "metal", "rugoso"]: m.set_shader_parameter(u, b.get_shader_parameter(u))
			m.set_shader_parameter("pinta", lin(c[0])); m.set_shader_parameter("cuanto", c[1]); m.set_shader_parameter("cromo", 1.0 if k == "skin4" else 0.0); armas_mt[n] = m
		o.set_surface_override_material(0, armas_mt[n])
