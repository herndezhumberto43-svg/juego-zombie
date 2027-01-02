class_name Molde extends RefCounted
# Arma piezas sencillas (tablas, postes, troncos, lonas, tierra) con las mismas fotos de la ciudad. Las medidas van en metros,
# ya en el lugar del mundo donde quedan: así les toca la misma luz y la misma sombra que a los edificios.
# material: [foto, color, aspereza, metal, metros que cubre la foto, brilla]
const TABLA := [6, Color(.30, .19, .105), .85, 0.0, 1.5]; const VIGA := [6, Color(.17, .105, .06), .88, 0.0, 1.5]; const CORTEZA := [6, Color(.125, .085, .055), .95, 0.0, .8]; const CORTE := [7, Color(.50, .35, .20), .9, 0.0, 1.0]
const ACERO := [14, Color(.105, .11, .115), .55, .45, 1.6]; const OSCURO := [14, Color(.05, .052, .056), .6, .3, 1.6]; const PLASTICO := [0, Color(.022, .023, .025), .55, 0.0, 2.0]; const LONA := [15, Color(.045, .13, .24), .8, 0.0, .9]; const MANTA := [15, Color(.20, .19, .14), .95, 0.0, .6]
const CANTERA := [3, Color(.50, .46, .40), .9, 0.0, 2.4]; const TIERRA := [19, Color(.085, .055, .035), 1.0, 0.0, 1.6]; const CENIZA := [19, Color(.10, .095, .09), 1.0, 0.0, 1.0]; const PIEDRA := [32, Color(.24, .225, .205), .95, 0.0, 1.1]; const HOJA := [35, Color(.10, .19, .045), .8, 0.0, .5]; const VERDE := [35, Color(.17, .26, .06), .8, 0.0, .5]; const TOMATE := [0, Color(.52, .05, .02), .45, 0.0, 1.0]
var V := PackedVector3Array(); var N := PackedVector3Array(); var T := PackedFloat32Array(); var U := PackedVector2Array(); var C := PackedColorArray(); var K := PackedByteArray(); var I := PackedInt32Array(); var t := Transform3D() # t: dónde va lo que sigue
static func de(m: Array, c: Color) -> Array: var q := m.duplicate(); q[1] = c; return q
func _v(p: Vector3, n: Vector3, g: Vector3, h: Vector3, uv: Vector2, m: Array, ao: float) -> void: # g: hacia donde crece u; h: hacia donde crece v
	var q := t * p; var b := t.basis; n = (b * n).normalized(); g = (b * g).normalized(); h = (b * h).normalized(); V.append(q); N.append(n); T.append_array([g.x, g.y, g.z, 1.0 if n.cross(g).dot(-h) > 0.0 else -1.0]); U.append(uv)
	var c: Color = m[1]; C.append(Color(sqrt(c.r), sqrt(c.g), sqrt(c.b), ao)); K.append_array([m[0], int(m[2] * 255), int(m[3] * 255), 255 if m.size() > 5 else 0])
func cara(a: Vector3, g: Vector3, h: Vector3, m: Array, ao := 1.0, ao2 := -1.0) -> void: # un rectángulo desde la esquina a; la veta va a lo largo de h
	var n := g.cross(h).normalized(); var e: float = m[4]; var o := Vector2(fposmod(a.x * .37 + a.z * .71 + a.y * .13, 1.0), fposmod(a.z * .53 + a.y * .29, 1.0)); var gu := g.length() / e; var hv := h.length() / e; var k := V.size(); if ao2 < 0.0: ao2 = ao
	for q in [[0.0, 0.0], [1.0, 0.0], [1.0, 1.0], [0.0, 1.0]]: _v(a + g * q[0] + h * q[1], n, g, h, o + Vector2(gu * q[0], hv * q[1]), m, lerpf(ao, ao2, q[1]))
	for i: int in [0, 2, 1, 0, 3, 2]: I.append(k + i) # Godot mira las caras al revés que las cuentas
func dos(a: Vector3, g: Vector3, h: Vector3, m: Array) -> void: cara(a, g, h, m); cara(a + g, -g, h, m) # se ve por los dos lados
func caja(c: Vector3, s: Vector3, m: Array, giro := 0.0, ao := 1.0) -> void:
	var b := Basis(Vector3.UP, giro); var l := 0 if s.x >= s.y and s.x >= s.z else 1 if s.y >= s.z else 2
	for e in 3:
		var f := (e + 1) % 3; var g := (e + 2) % 3; if f == l: f = g; g = l # la veta, a lo largo
		for w: float in [-1.0, 1.0]:
			if e == 1 and w < 0.0 and c.y - s.y * .5 < .02: continue # lo que da al suelo no se ve
			var n := Vector3.ZERO; n[e] = w; var F := Vector3.ZERO; F[f] = s[f]; var G := Vector3.ZERO; G[g] = s[g]; if F.cross(G).dot(n) < 0.0: F = -F
			cara(c + b * (n * s[e] * .5 - F * .5 - G * .5), b * F, b * G, m, ao * (.75 if e == 1 and w < 0.0 else 1.0))
func tubo(a: Vector3, b: Vector3, r0: float, r1: float, m: Array, lados := 8, tapa: Array = []) -> void:
	var d := b - a; var L := d.length(); d /= L; var x := d.cross(Vector3.UP if absf(d.y) < .9 else Vector3.RIGHT).normalized(); var z := x.cross(d); var k := V.size(); var e: float = m[4]; var vu := maxf(1.0, roundf(TAU * maxf(r0, r1) / e * 2.0)) * .5; var o := fposmod(a.x * .37 + a.z * .71, 1.0)
	for i in lados + 1:
		var w := TAU * i / lados; var n := x * cos(w) + z * sin(w); var g := z * cos(w) - x * sin(w); _v(a + n * r0, n, g, d, Vector2(o + vu * i / lados, 0), m, 1.0); _v(b + n * r1, n, g, d, Vector2(o + vu * i / lados, L / e), m, 1.0)
	for i in lados: for q: int in ([0, 2, 1, 1, 2, 3] if x.cross(z).dot(d) < 0.0 else [0, 1, 2, 1, 3, 2]): I.append(k + i * 2 + q)
	for s in 2:
		var tp := tapa if tapa.size() else m; var c := b if s else a; var n := d if s else -d; var r := r1 if s else r0; if r < .01: continue
		k = V.size(); e = tp[4]; _v(c, n, x, z, Vector2(o, o), tp, 1.0)
		for i in lados + 1: var w := TAU * i / lados; var p := Vector2(cos(w), sin(w)) * r; _v(c + x * p.x + z * p.y, n, x, z, Vector2(o, o) + p / e, tp, 1.0)
		for i in lados: I.append_array([k, k + 1 + i, k + 2 + i] if (x.cross(z).dot(n) < 0.0) else [k, k + 2 + i, k + 1 + i])
func aro(c: Vector3, perfil: Array, m: Array, lados := 20) -> void: # un borde redondo: el perfil son puntos [radio, alto] de afuera hacia adentro
	for i in lados:
		var a := TAU * i / lados; var b := TAU * (i + 1) / lados; var u := Vector3(cos(a), 0, sin(a)); var w := Vector3(cos(b), 0, sin(b)); var l := 0.0
		for k in perfil.size() - 1:
			var p: Array = perfil[k]; var q: Array = perfil[k + 1]; var largo := Vector2(q[0] - p[0], q[1] - p[1]).length(); var P := [c + u * p[0] + Vector3(0, p[1], 0), c + w * p[0] + Vector3(0, p[1], 0), c + w * q[0] + Vector3(0, q[1], 0), c + u * q[0] + Vector3(0, q[1], 0)]
			var g: Vector3 = P[1] - P[0]; var h: Vector3 = (P[3] + P[2] - P[0] - P[1]) * .5; var j := V.size(); var e: float = m[4]; var n := Vector3(0, q[0] - p[0], 0); n = (Vector3(0, 1, 0) * (p[0] - q[0]) + (u + w).normalized() * (q[1] - p[1])).normalized(); var x0 := a * 9.0 / e; var x1 := b * 9.0 / e
			for v: int in 4: _v(P[v], n, g, h, Vector2(x0 if v == 0 or v == 3 else x1, (l if v < 2 else l + largo) / e), m, 1.0)
			var s := g.cross(h).dot(n) > 0.0; for o: int in ([0, 2, 1, 0, 3, 2] if s else [0, 1, 2, 0, 2, 3]): I.append(j + o)
			l += largo
func piedra(c: Vector3, r: Vector3, m: Array, semilla := 0, na := 7, nb := 4) -> void: # una bola dispareja
	var k := V.size(); var e: float = m[4]
	for j in nb + 1:
		for i in na + 1:
			var w := TAU * (i % na) / na; var q := PI * j / nb - PI * .5; var n := Vector3(cos(q) * cos(w), sin(q), cos(q) * sin(w)); var f := 1.0 + .16 * sin(n.x * 5.0 + semilla) * cos(n.z * 4.0 + semilla * 1.7) + .08 * sin(n.y * 7.0 + semilla * 2.3)
			_v(c + n * r * f, n, Vector3(-sin(w), 0, cos(w)), Vector3(-sin(q) * cos(w), cos(q), -sin(q) * sin(w)), Vector2(TAU * i / na * r.x / e + semilla * .31, q * r.y / e), m, lerpf(.55, 1.0, clampf(n.y + .8, 0, 1)))
	for j in nb: for i in na: var a := k + j * (na + 1) + i; I.append_array([a, a + 1, a + na + 1, a + 1, a + na + 2, a + na + 1])
func mata(c: Vector3, r: float, m: Array, semilla := 0) -> void: # planta de hojas anchas
	for i in 9:
		var w := i * 2.4 + semilla; var d := Vector3(cos(w), 0, sin(w)); var s := Vector3(-sin(w), 0, cos(w)); var fu := i >= 5; var l := r * (.62 if fu else 1.0); var al := r * (1.05 if fu else .55); var a0 := c + d * r * .08; var p1 := c + d * l * .55 + Vector3(0, al * .8, 0); var p2 := c + d * l + Vector3(0, al * (.95 if fu else .55), 0); var an := r * (.24 if fu else .34)
		for lado in 2: # las dos caras
			var k := V.size(); var n := ((p1 - a0).cross(s) * (1.0 if lado else -1.0)).normalized(); if lado == 0: n = (n + Vector3.UP).normalized()
			_v(a0, n, s, d, Vector2(.1 * i, 0), m, .55); _v(p1 - s * an * .5, n, s, d, Vector2(.1 * i, .4), m, .9); _v(p1 + s * an * .5, n, s, d, Vector2(.1 * i + .3, .4), m, .9); _v(p2, n, s, d, Vector2(.1 * i + .15, .8), m, 1.0)
			I.append_array([k, k + 1, k + 2, k + 1, k + 3, k + 2] if (V[k + 1] - V[k]).cross(V[k + 2] - V[k]).dot(N[k]) < 0.0 else [k, k + 2, k + 1, k + 1, k + 2, k + 3])
func malla() -> ArrayMesh:
	var a := []; a.resize(Mesh.ARRAY_MAX); a[Mesh.ARRAY_VERTEX] = V; a[Mesh.ARRAY_NORMAL] = N; a[Mesh.ARRAY_TANGENT] = T; a[Mesh.ARRAY_TEX_UV] = U; a[Mesh.ARRAY_COLOR] = C; a[Mesh.ARRAY_CUSTOM0] = K; a[Mesh.ARRAY_INDEX] = I
	var m := ArrayMesh.new(); m.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, a, [], {}, Mesh.ARRAY_CUSTOM_RGBA8_UNORM << Mesh.ARRAY_FORMAT_CUSTOM0_SHIFT); m.surface_set_material(0, load("res://mat/c_mundo.res")); return m
