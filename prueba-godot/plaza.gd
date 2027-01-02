class_name Plaza extends Node3D
# Lo que se ve y lo que estorba en la plaza del refugio: escombros, fogata, bancas, leña, cerca con sus rejas, carpas, provisiones,
# huerto y lo que se construye. Aquí no hay reglas: Colonia dice qué hay y Plaza lo pone o lo quita.
const R := 44.0; const PUERTA := 5.0; const NOMBRE := ["norte", "sur", "oeste", "este"]; const HACIA := [Vector2(0, -1), Vector2(0, 1), Vector2(-1, 0), Vector2(1, 0)]
const FOCOS := [0xff5a4a, 0x4ad0ff, 0xffd34a, 0x7dff6a, 0xff7ad9]; const ASTAS := [Vector2(-30, -41), Vector2(30, -41), Vector2(-30, 41), Vector2(30, 41), Vector2(-41, -12), Vector2(41, -12), Vector2(-41, 14), Vector2(41, 14)]
const ESCOMBROS := [Vector2(-13, -9), Vector2(11, -17), Vector2(19, 7), Vector2(-21, 18), Vector2(5, 21), Vector2(-29, -5)]
const CARPAS := [[-22.0, -20.0, .3, "o05_0"], [-14.0, -26.0, -.2, "o06_0"], [14.5, -25.0, -.5, "o05_0"], [26.0, -12.0, .2, "o05_0"], [-26.0, 14.0, 1.5, "o06_0"], [15.0, 27.5, -2.7, "o05_0"], [-8.0, 26.0, 2.85, "o05_0"]]
const CAJAS := [Vector2(8, -14), Vector2(9.1, -14), Vector2(8.5, -12.9), Vector2(-10, 10), Vector2(-10, 11.1), Vector2(14, 12)]
const OBRA := {"tower": Vector2(-37, 37), "lights": Vector2(36, -37), "tank": Vector2(0, -39), "beds": Vector2(-20, 28), "garden": Vector2(10, -31)}; const MESA := Vector2(-9, -7); const PILA := Vector2(5, -4.55); const TABLA := Vector2(6, 6); const HUERTO := Vector2(26, 21); const FAROLES := [Vector2(-20, -20), Vector2(20, -20), Vector2(-20, 20), Vector2(20, 20)]
class Lado:
	var i := 0; var on := false; var d := Vector2.ZERO; var s := Vector2.ZERO; var nodo: Node3D; var mms: Array[MultiMeshInstance3D] = []; var cajas: Array[Mundo.Caja] = []; var cuerpos: Array[RID] = []; var hojas: Array[Node3D] = []; var reja: Array[Mundo.Caja] = []; var abre := 0.0; var quiere := 0.0; var cerca := false
class Pieza3: # un conjunto que aparece y desaparece completo
	var nodos: Array[Node] = []; var puestos: Array[Ciudad.Puesto] = []; var cajas: Array[Mundo.Caja] = []
class Arbol:
	var i := 0; var p := Vector2.ZERO; var q: Ciudad.Puesto; var caja: Mundo.Caja; var caido := false
var j: Node3D; var o := Vector2(-60, 60); var lados: Array[Lado] = []; var arboles: Array[Arbol] = []; var celdas := {}; var hay := {}; var escombros: Array = []; var asientos := []; var cayendo := []; var tocones := MeshInstance3D.new(); var m_toc: Molde = null; var lumbre: Node3D; var chispas: CPUParticles3D; var fuego := false; var manchas := MultiMeshInstance3D.new(); var n_manchas := 0; var acero: ShaderMaterial; var malla_mt: Material; var n_pila := -1; var focos: Array[OmniLight3D] = []; var foco_mt: ShaderMaterial; var luces := false; var turno := 0; var en_mesa: Array[Node3D] = []
func _init(juego: Node3D) -> void: j = juego
func v3(q: Vector2, y := 0.0) -> Vector3: var p := o + q; return Vector3(p.x, j.mundo.base(p) + y, p.y)
func prepara(d: Dictionary) -> void:
	o = j.refugio; var M: Mundo = j.mundo; var C: Ciudad = j.ciudad; acero = ShaderMaterial.new(); acero.shader = load("res://sombreado/acero.gdshader"); malla_mt = load("res://mat/c_malla.res"); add_child(tocones)
	var mm := MultiMesh.new(); mm.transform_format = MultiMesh.TRANSFORM_3D; var q := PlaneMesh.new(); q.size = Vector2.ONE; mm.mesh = q; mm.instance_count = 96; mm.visible_instance_count = 0; manchas.multimesh = mm; manchas.material_override = j.zombies.sombras.material_override; manchas.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; manchas.custom_aabb = AABB(Vector3(o.x - 60, -2, o.y - 60), Vector3(120, 6, 120)); add_child(manchas)
	# los escombros y los árboles ya están puestos en la ciudad: aquí se apuntan para poder quitarlos
	for e: Vector2 in ESCOMBROS:
		var P := Pieza3.new(); var c := o + e
		for g in C.grupos: if Ciudad.dist(g.r, c) < 3.0: for w in g.qs: if w.p.distance_to(c) < 1.9 and C.ids[w.id] in ["e24_0", "o35_0", "o15_0", "o08_0"]: P.puestos.append(w)
		for k: Mundo.Caja in M.cerca(c): if k.c.distance_to(c) < .3: P.cajas.append(k)
		escombros.append(P)
	for g in C.grupos:
		for w in g.qs:
			if not C.ids[w.id].begins_with("arb"): continue
			var a := Arbol.new(); a.i = arboles.size(); a.p = w.p; a.q = w; arboles.append(a); var ce := Vector2i(floori(a.p.x / 8.0), floori(a.p.y / 8.0))
			for k: Mundo.Caja in M.cerca(a.p): if k.c.distance_to(a.p) < .35 and k.h.x < .6 and k.y1 > 3.0: a.caja = k; break
			if not celdas.has(ce): celdas[ce] = []
			celdas[ce].append(a)
	for i in 4: var l := Lado.new(); l.i = i; l.d = HACIA[i]; l.s = Vector2(1, 0) if l.d.x == 0.0 else Vector2(0, 1); lados.append(l)
	# siempre están: el círculo de piedras con ceniza y la mesa de trabajo
	var m := Molde.new(); var f := v3(Vector2.ZERO)
	for i in 9: var w := TAU * i / 9 + .2; m.piedra(f + Vector3(cos(w) * .92, .09, sin(w) * .92), Vector3(.24, .17, .2), Molde.de(Molde.PIEDRA, Color(.24, .225, .205) * (.75 + .1 * (i * 5 % 6))), i * 3)
	m.tubo(f + Vector3(0, -.05, 0), f + Vector3(0, .035, 0), .84, .7, Molde.CENIZA, 14); nodo(m, 90.0); mancha(Vector2.ZERO, Vector2(3.0, 3.0)); M.agrega(o.x, o.y, .5, .5, .4, -1.0, f.y + 1.15)
	var b := v3(MESA); C.agrega("o02_0", Transform3D(Basis.from_scale(Vector3(1.06, 1, 1.25)), b)); C.agrega("o24_0", Transform3D(Basis(Vector3.UP, .3) * Basis.from_scale(Vector3.ONE * .9), b + Vector3(.78, .86, .12)), 45.0); mancha(MESA, Vector2(3.2, 2.0))
	lumbre = Node3D.new(); lumbre.position = f; lumbre.visible = false; add_child(lumbre)
	for w in [[Vector3(0, .1, 0), 1.35], [Vector3(.17, .08, .1), .9], [Vector3(-.19, .08, -.06), .82]]: var n := MeshInstance3D.new(); n.mesh = C.fogatas.multimesh.mesh; n.material_override = C.fogatas.material_override; n.transform = Transform3D(Basis.from_scale(Vector3.ONE * w[1]), w[0]); n.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; n.visibility_range_end = 220.0; lumbre.add_child(n)
	chispas = CPUParticles3D.new(); chispas.amount = 14; chispas.lifetime = 2.2; chispas.local_coords = true; chispas.emission_shape = CPUParticles3D.EMISSION_SHAPE_SPHERE; chispas.emission_sphere_radius = .25; chispas.direction = Vector3.UP; chispas.spread = 14; chispas.gravity = Vector3(.15, .35, 0); chispas.initial_velocity_min = .5; chispas.initial_velocity_max = 1.3; chispas.scale_amount_min = .5; chispas.scale_amount_max = 1.2
	var cq := QuadMesh.new(); cq.size = Vector2(.022, .022); var s := StandardMaterial3D.new(); s.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; s.blend_mode = BaseMaterial3D.BLEND_MODE_ADD; s.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA; s.billboard_mode = BaseMaterial3D.BILLBOARD_PARTICLES; s.albedo_color = Color(1, .55, .2, .9); cq.material = s; chispas.mesh = cq; chispas.position = Vector3(0, .5, 0); chispas.visibility_range_end = 40.0; chispas.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; chispas.emitting = false; lumbre.add_child(chispas)
	for q2: Array in [[Vector2(-2.6, 0), Vector2(0, 1)], [Vector2(2.6, 0), Vector2(0, 1)], [Vector2(0, 2.6), Vector2(1, 0)]]: # dos lugares por banca, mirando al fuego
		for e: float in [-.55, .55]: var h: Vector2 = q2[0].normalized(); var p2: Vector2 = q2[0] + q2[1] * e + h * .04; asientos.append({"p": o + p2, "pie": o + p2 - h * .78, "ry": atan2(-h.x, -h.y), "de": null})
# ---------------------------------------------------------------- herramientas
func nodo(m: Molde, hasta := 110.0, sombra := true) -> MeshInstance3D:
	var n := MeshInstance3D.new(); n.mesh = m.malla(); n.visibility_range_end = hasta; n.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON if sombra else GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; add_child(n); return n
func mancha(c: Vector2, t: Vector2, giro := 0.0) -> void: # sombra de contacto
	if n_manchas >= 96: return
	manchas.multimesh.set_instance_transform(n_manchas, Transform3D(Basis(Vector3.UP, giro) * Basis.from_scale(Vector3(t.x, 1, t.y)), v3(c, .014))); n_manchas += 1; manchas.multimesh.visible_instance_count = n_manchas
func caja(P: Pieza3, c: Vector2, h: Vector2, giro: float, alto: float, y0 := 0.0) -> void: var b: float = j.mundo.base(o + c); P.cajas.append(j.mundo.agrega(o.x + c.x, o.y + c.y, h.x, h.y, giro, b + y0 - .5 * float(y0 == 0.0), b + alto))
func puesto(P: Pieza3, id: String, t: Transform3D, lejos := 120.0) -> void: P.puestos.append(j.ciudad.agrega(id, t, lejos))
func nueva(k: String) -> Pieza3: var P := Pieza3.new(); hay[k] = P; return P
func borra(P: Pieza3) -> void:
	for q in P.puestos: j.ciudad.quita(q)
	for k in P.cajas: j.mundo.quita(k)
	for n in P.nodos: n.queue_free()
	P.puestos.clear(); P.cajas.clear(); P.nodos.clear()
func pon(k: String, si: bool) -> void: # fogata, bancas, provisiones, huerto, carpa3, tower…
	if si == hay.has(k): return
	if not si: borra(hay[k]); hay.erase(k); return
	var P := nueva(k)
	if k.begins_with("carpa"): _carpa(P, int(k.substr(5))); return
	match k:
		"bancas": _bancas(P)
		"provisiones": _provisiones(P)
		"huerto": _huerto(P)
		"tower": puesto(P, "o03_0", Transform3D(Basis.from_scale(Vector3.ONE * 1.12), v3(OBRA.tower)), 150.0); caja(P, OBRA.tower, Vector2(1.6, 1.5), 0.0, 7.3); mancha(OBRA.tower, Vector2(5.4, 5.4))
		"lights": _luces(P)
		"tank": _tinaco(P)
		"beds": _catres(P)
		"garden": _verduras(P)
		"flags": _banderas(P)
		"sofas": _sala(P)
		"strings": _series(P)
		"radio": puesto(P, "o09_0", Transform3D(Basis.from_scale(Vector3.ONE * .95), v3(MESA) + Vector3(-.2, .87, -.13)), 45.0)
# ---------------------------------------------------------------- lo que se compra en la tienda
func liso(P: Pieza3, L: Ropero.Liso, hasta := 120.0) -> MeshInstance3D: var n := MeshInstance3D.new(); n.mesh = L.malla(); n.material_override = Ropero.liso(); n.visibility_range_end = hasta; add_child(n); P.nodos.append(n); return n
func _verduras(P: Pieza3) -> void: # tres camas de tierra con jitomate, lechuga y maíz
	var m := Molde.new(); var c: Vector2 = OBRA.garden
	for i in 3:
		var q := c + Vector2(0, -1.6 + i * 1.6); m.t = Transform3D(Basis(), v3(q)); m.caja(Vector3(0, .13, 0), Vector3(5.9, .26, .82), Molde.TIERRA); caja(P, q, Vector2(3.0, .45), 0.0, .3); mancha_de("g%d" % i, q, Vector2(7.0, 1.7))
		for s: float in [-1, 1]: m.caja(Vector3(0, .15, s * .43), Vector3(6.06, .3, .05), Molde.TABLA); m.caja(Vector3(s * 3.0, .15, 0), Vector3(.05, .3, .82), Molde.TABLA)
		for x in 6:
			var v := Vector3(-2.5 + x, .26, .06 * sin(x * 2.3 + i))
			if i == 1: m.mata(v, .27 + .03 * (x % 3), Molde.VERDE, x * 5); continue
			m.tubo(v, v + Vector3(.02, 1.0, 0), .014, .012, Molde.TABLA, 5)
			for h in 3: m.mata(v + Vector3(.04 * sin(h * 4.0 + x), .12 + h * .26, .04 * cos(h * 4.0 + x)), .24 - h * .04, Molde.HOJA, x + h * 7 + i * 31)
			if i == 0: for h in 3: var a := h * 2.2 + x; m.piedra(v + Vector3(cos(a) * .17, .25 + h * .17, sin(a) * .17), Vector3.ONE * .05, Molde.TOMATE, h + x)
	m.t = Transform3D(Basis(), v3(c)); var E := [Vector3(-3.5, 0, -2.5), Vector3(3.5, 0, -2.5), Vector3(3.5, 0, 2.5), Vector3(-3.5, 0, 2.5)]
	for i in 4:
		m.tubo(E[i], E[i] + Vector3(0, .95, 0), .045, .04, Molde.VIGA, 7, Molde.CORTE); if i == 2: continue # por ese lado se entra
		for y: float in [.5, .82]: m.tubo(E[i] + Vector3(0, y, 0), E[(i + 1) % 4] + Vector3(0, y, 0), .012, .012, Molde.MANTA, 4)
	P.nodos.append(nodo(m, 110.0))
func _banderas(P: Pieza3) -> void:
	var L := Ropero.Liso.new(); var M: Mundo = j.mundo
	for i in ASTAS.size():
		var q := M.empuja(o + ASTAS[i], .5) - o; var b := v3(q); L.tinta(0xb9bcc0, .45, .6); L.palo(b, b + Vector3(0, 4.5, 0), .035, .025); L.esfera(b + Vector3(0, 4.53, 0), Vector3.ONE * .05, false, 8); L.tinta([0xc0392b, 0x2e86c1, 0xf1c40f, 0x27ae60][i % 4], .95); L.tela(b + Vector3(.03, 4.42, 0), Vector3(1.1, 0, 0), Vector3(0, -.7, 0)); caja(P, q, Vector2(.05, .05), 0.0, 4.5); mancha_de("b%d" % i, q, Vector2(.7, .7))
	liso(P, L, 160.0)
func _sala(P: Pieza3) -> void: # dos sillones viejos y una mesita, cerca del fuego
	for s: float in [-1, 1]: var c := Vector2(s * 1.3, -4.8); puesto(P, "o11_0", Transform3D(Basis(Vector3.UP, -s * .35) * Basis.from_scale(Vector3.ONE * 1.05), v3(c)), 80.0); caja(P, c, Vector2(.95, .5), -s * .35, .7); mancha_de("s%d" % int(s), c, Vector2(2.9, 1.9), -s * .35)
	var m := Molde.new(); var t := Vector2(0, -3.75); m.t = Transform3D(Basis(Vector3.UP, .12), v3(t)); m.caja(Vector3(0, .4, 0), Vector3(1.0, .05, .6), Molde.TABLA); for x: float in [-.44, .44]: for z: float in [-.24, .24]: m.caja(Vector3(x, .19, z), Vector3(.06, .38, .06), Molde.VIGA)
	m.tubo(Vector3(-.2, .425, .08), Vector3(-.2, .53, .08), .04, .04, Molde.ACERO, 10); m.tubo(Vector3(.22, .425, -.1), Vector3(.22, .54, -.1), .035, .035, Molde.PLASTICO, 10); P.nodos.append(nodo(m, 60.0)); caja(P, t, Vector2(.5, .3), .12, .43); mancha_de("sm", t, Vector2(1.7, 1.2), .12)
var fiesta_mt: ShaderMaterial
func _series(P: Pieza3) -> void: # foquitos de colores entre cuatro postes, alrededor de la fogata
	var E := [Vector2(-12, -12), Vector2(12, -12), Vector2(12, 12), Vector2(-12, 12)]; var L := Ropero.Liso.new()
	for i in 4:
		var a := v3(E[i]); var b := v3(E[(i + 1) % 4]); L.luz = Vector2.ZERO; L.tinta(0x5a4632, .9); L.palo(a, a + Vector3(0, 3.6, 0), .06, .045); caja(P, E[i], Vector2(.07, .07), 0.0, 3.6); mancha_de("f%d" % i, E[i], Vector2(.9, .9)); var antes := a + Vector3(0, 3.5, 0)
		for k in 16:
			var u := (k + 1) / 16.0; var q := a.lerp(b, u) + Vector3(0, 3.5 - .9 * sin(PI * u), 0); L.luz = Vector2.ZERO; L.tinta(0x15161a, .8); L.palo(antes, q, .012, .012, 4); antes = q
			if k < 15: L.palo(q, q - Vector3(0, .05, 0), .018, .018, 5); L.tinta(FOCOS[(k + i * 3) % 5], .3); L.luz = Vector2(1, 0); L.esfera(q - Vector3(0, .095, 0), Vector3(.04, .05, .04), false, 8)
	var n := liso(P, L, 120.0); fiesta_mt = ShaderMaterial.new(); fiesta_mt.shader = Ropero.liso().shader; n.material_override = fiesta_mt; n.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; fiesta_mt.set_shader_parameter("prende", 3.2 if de_noche else 0.0)
var de_noche := false
func fiesta(si: bool) -> void: # las series se prenden de noche
	if si == de_noche: return
	de_noche = si; if fiesta_mt: fiesta_mt.set_shader_parameter("prende", 3.2 if si else 0.0)
# ---------------------------------------------------------------- escombros, fuego y leña
func quita_escombro(i: int) -> void: borra(escombros[i])
func hay_escombro(i: int) -> bool: return escombros[i].cajas.size() > 0 or escombros[i].puestos.size() > 0
func prende(si: bool) -> void:
	if si == fuego: return
	fuego = si; lumbre.visible = si; chispas.emitting = si; var v := Vector4(lumbre.position.x, lumbre.position.y, lumbre.position.z, 1.5)
	if si: j.ciudad.prende(v)
	else: j.ciudad.apaga(v)
	pon("troncos", si)
	if si: puesto(hay.troncos, "o07_0", Transform3D(Basis(Vector3.UP, .4) * Basis.from_scale(Vector3.ONE * .95), lumbre.position), 90.0)
func pila(n: int) -> void: # leña apilada en hileras de seis
	n = mini(24, n * 2); if n == n_pila: return
	n_pila = n; pon("pila", false); if n <= 0: return
	var P := nueva("pila"); var m := Molde.new(); var b := v3(PILA + Vector2(0, .55))
	for i in n:
		var f := i / 6; var c := i % 6 - f * .5; var r := .1 + .014 * sin(i * 7.3); var p := b + Vector3(.03 * sin(i * 5.1), .12 + f * .19, -1.1 + c * .23 + f * .225); m.tubo(p - Vector3(.65, 0, 0), p + Vector3(.65, .012 * sin(i * 3.0), 0), r, r * .95, Molde.de(Molde.CORTEZA, Color(.125, .085, .055) * (.8 + .5 * fposmod(i * .37, 1.0))), 7, Molde.CORTE)
	P.nodos.append(nodo(m, 80.0)); var hil := (n - 1) / 6 + 1; caja(P, PILA + Vector2(0, -.54 + (mini(6, n) - 1) * .115), Vector2(.68, .14 + (mini(6, n) - 1) * .115), 0.0, maxf(.6, .24 + (hil - 1) * .21)); mancha_de("pila", PILA, Vector2(2.0, 1.9))
var de := {}
func mancha_de(k: String, c: Vector2, t: Vector2, giro := 0.0) -> void: if not de.has(k): de[k] = true; mancha(c, t, giro) # una sola vez aunque se vuelva a armar
func _bancas(P: Pieza3) -> void:
	var m := Molde.new()
	for q in [[Vector2(-2.6, 0), 1], [Vector2(2.6, 0), 1], [Vector2(0, 2.6), 0]]:
		var c: Vector2 = q[0]; var largo := Vector3(2.2, .07, .2) if q[1] == 0 else Vector3(.2, .07, 2.2); var s := Vector3(0, 0, 1) if q[1] == 0 else Vector3(1, 0, 0); var l := Vector3(1, 0, 0) if q[1] == 0 else Vector3(0, 0, 1)
		for e: float in [-.11, .11]: m.caja(v3(c, .42) + s * e, largo, Molde.de(Molde.TABLA, Color(.30, .19, .105) * (.95 + e)), 0.0, 1.0)
		for e: float in [-.78, .78]: m.tubo(v3(c) + l * e, v3(c, .385) + l * e, .17, .16, Molde.CORTEZA, 9, Molde.CORTE)
		caja(P, c, Vector2(1.1, .225) if q[1] == 0 else Vector2(.225, 1.1), 0.0, .45); mancha(c, Vector2(2.9, 1.0) if q[1] == 0 else Vector2(1.0, 2.9))
	P.nodos.append(nodo(m, 90.0))
# ---------------------------------------------------------------- carpas, provisiones y huerto
func puerta(i: int) -> Vector2: var c: Array = CARPAS[i]; return o + Vector2(c[0], c[1]) + Vector2(sin(c[2]), cos(c[2])) * 2.6
func _carpa(P: Pieza3, i: int) -> void:
	var c: Array = CARPAS[i]; var chica: bool = c[3] == "o05_0"; var b := Basis(Vector3.UP, c[2] - PI / 2) * Basis.from_scale(Vector3.ONE * 1.3) if chica else Basis(Vector3.UP, c[2]) * Basis.from_scale(Vector3(.62, .74, .44)); var p := Vector2(c[0], c[1]); puesto(P, c[3], Transform3D(b, v3(p)), 130.0); caja(P, p, Vector2(1.55, 1.6), c[2], 2.0); mancha(p, Vector2(5.0, 5.0), c[2])
func _provisiones(P: Pieza3) -> void:
	for i in CAJAS.size():
		for k in 3: puesto(P, "o17_0", Transform3D(Basis(Vector3.UP, [-.025, .13, -.14, .13, -.19, -.02][i] + k * .125) * Basis.from_scale(Vector3(1.2, 1.12, 1.7)), v3(CAJAS[i], k * .33)), 70.0)
		caja(P, CAJAS[i], Vector2(.55, .55), 0.0, 1.0); mancha(CAJAS[i], Vector2(1.7, 1.7))
	var m := Molde.new(); var t := Transform3D(Basis(Vector3.UP, .4), v3(TABLA)); m.t = t
	for k in 5: m.caja(Vector3(0, .78, -.4 + k * .2), Vector3(1.8, .05, .19), Molde.de(Molde.TABLA, Color(.33, .21, .12) * (.85 + .07 * (k * 3 % 5))))
	for x: float in [-.78, .78]:
		for z: float in [-.4, .4]: m.caja(Vector3(x, .38, z), Vector3(.08, .76, .08), Molde.VIGA)
		m.caja(Vector3(x, .68, 0), Vector3(.05, .1, .78), Molde.VIGA)
	m.t = Transform3D(Basis(), v3(Vector2(-30, -30))) # tanque de agua sobre una base
	m.caja(Vector3(0, .12, 0), Vector3(2.5, .24, 2.5), [1, Color(.25, .25, .24), .9, 0.0, 2.5]); m.tubo(Vector3(0, .24, 0), Vector3(0, 2.35, 0), 1.12, 1.12, Molde.de(Molde.PLASTICO, Color(.028, .05, .085)), 20)
	for y: float in [.6, 1.15, 1.7, 2.2]: m.tubo(Vector3(0, y, 0), Vector3(0, y + .07, 0), 1.16, 1.16, Molde.de(Molde.PLASTICO, Color(.022, .04, .07)), 20)
	m.tubo(Vector3(0, 2.35, 0), Vector3(0, 2.6, 0), 1.12, .5, Molde.de(Molde.PLASTICO, Color(.028, .05, .085)), 20); m.tubo(Vector3(0, 2.6, 0), Vector3(0, 2.72, 0), .36, .36, Molde.OSCURO, 14); m.tubo(Vector3(1.1, .45, 0), Vector3(1.38, .45, 0), .035, .035, Molde.ACERO, 6)
	P.nodos.append(nodo(m)); caja(P, TABLA, Vector2(.9, .5), .4, .8); caja(P, Vector2(-30, -30), Vector2(1.25, 1.25), 0.0, 2.7); mancha(TABLA, Vector2(2.6, 1.7), .4); mancha(Vector2(-30, -30), Vector2(4, 4)); puesto(P, "o01_0", Transform3D(Basis(Vector3.UP, .2) * Basis.from_scale(Vector3.ONE * 1.7), v3(Vector2(30, -30))), 110.0); caja(P, Vector2(30, -30), Vector2(.75, .55), .2, 1.0); mancha(Vector2(30, -30), Vector2(2.4, 1.8), .2)
func en_la_mesa(st: Dictionary) -> void: # lo que trajeron los que salieron, a la vista sobre la mesa
	for n in en_mesa: n.queue_free()
	en_mesa.clear(); var i := 0
	for k: String in ["can", "water", "med", "ammo"]:
		for n in (mini(4, st[k]) if k != "ammo" else mini(3, ceili(st[k] / 24.0))):
			var x := MeshInstance3D.new(); x.mesh = j.cosas.malla(k); x.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; x.visibility_range_end = 40.0; x.transform = Transform3D(Basis(Vector3.UP, .4), v3(TABLA)) * Transform3D(Basis(Vector3.UP, i * 1.9), Vector3(-.68 + .22 * (i % 7), .806, (-.2 if i < 7 else .14) + .05 * sin(i * 4.0))); add_child(x); en_mesa.append(x); i += 1
func _huerto(P: Pieza3) -> void:
	var m := Molde.new()
	for i in 4:
		var c := Vector2(28, 18 + i * 2); m.t = Transform3D(Basis(), v3(c)); m.caja(Vector3(0, .15, 0), Vector3(1.88, .3, 1.08), Molde.TIERRA)
		for s: float in [-1, 1]: m.caja(Vector3(0, .17, s * .57), Vector3(2.06, .34, .06), Molde.TABLA); m.caja(Vector3(s * 1.0, .17, 0), Vector3(.06, .34, 1.1), Molde.TABLA)
		for x in 4:
			for z in 2:
				var q := Vector3(-.72 + x * .48, .3, -.27 + z * .54)
				if i % 2: m.mata(q, .2 + .03 * ((x * 3 + z) % 3), Molde.VERDE, x + z * 3 + i) # lechugas
				else: # jitomates con su estaca
					m.caja(q + Vector3(.03, .42, 0), Vector3(.025, .84, .025), Molde.VIGA)
					for y in 3: m.mata(q + Vector3(0, .05 + y * .22, 0), .2 - y * .03, Molde.HOJA, x + y * 2 + z)
					for y in 2: m.piedra(q + Vector3(.1 * cos(x + y * 2.0), .2 + y * .24, .1 * sin(x * 2.0 + y)), Vector3.ONE * .034, Molde.TOMATE, 0, 5, 3)
		caja(P, c, Vector2(1.03, .6), 0.0, .34); mancha(c, Vector2(2.7, 1.7))
	P.nodos.append(nodo(m, 80.0))
# ---------------------------------------------------------------- lo que se construye
func _luces(P: Pieza3) -> void:
	puesto(P, "o01_0", Transform3D(Basis.from_scale(Vector3.ONE * 1.7), v3(OBRA.lights)), 110.0); caja(P, OBRA.lights, Vector2(.8, .5), 0.0, 1.0); mancha(OBRA.lights, Vector2(2.4, 1.8)); var s := SurfaceTool.new(); s.begin(Mesh.PRIMITIVE_TRIANGLES); var fo := SurfaceTool.new(); fo.begin(Mesh.PRIMITIVE_TRIANGLES)
	for q: Vector2 in FAROLES:
		var c := v3(q); var h := -q.normalized(); var a := Vector3(h.x, 0, h.y); _tubito(s, c, c + Vector3(0, 5, 0), .07, .05); _tubito(s, c + Vector3(0, 4.9, 0), c + Vector3(0, 5.05, 0) + a * .9, .03, .03); _tubito(s, c + Vector3(0, 5.06, 0) + a * .9, c + Vector3(0, 4.9, 0) + a * .9, .05, .17); _tubito(fo, c + Vector3(0, 4.9, 0) + a * .9, c + Vector3(0, 4.84, 0) + a * .9, .13, .1); caja(P, q, Vector2(.08, .08), 0.0, 5.0); mancha(q, Vector2(.9, .9))
	var n := MeshInstance3D.new(); n.mesh = s.commit(); n.material_override = acero; n.visibility_range_end = 130.0; add_child(n); P.nodos.append(n)
	foco_mt = ShaderMaterial.new(); foco_mt.shader = acero.shader; foco_mt.set_shader_parameter("color", Color(.8, .78, .7)); n = MeshInstance3D.new(); n.mesh = fo.commit(); n.material_override = foco_mt; n.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; n.visibility_range_end = 200.0; add_child(n); P.nodos.append(n); focos.clear()
	for q: Vector2 in FAROLES: var l := OmniLight3D.new(); l.light_color = Color(1, .8, .58); l.omni_range = 26.0; l.omni_attenuation = 1.0; l.light_energy = 0.0; l.shadow_enabled = false; l.visible = false; l.light_specular = .3; l.position = v3(q * .955, 4.7); l.distance_fade_enabled = true; l.distance_fade_begin = 55.0; l.distance_fade_length = 20.0; add_child(l); focos.append(l); P.nodos.append(l)
	luces = false
func alumbra(si: bool) -> void:
	if si == luces or not hay.has("lights"): return
	luces = si; foco_mt.set_shader_parameter("brilla", 2.6 if si else 0.0); for l in focos: l.visible = si; l.light_energy = 11.0 if si else 0.0
func _tinaco(P: Pieza3) -> void:
	var m := Molde.new(); m.t = Transform3D(Basis(), v3(OBRA.tank))
	for x: float in [-.8, .8]: for z: float in [-.8, .8]: m.caja(Vector3(x, .8, z), Vector3(.1, 1.6, .1), Molde.ACERO)
	for z: float in [-.8, .8]: m.caja(Vector3(0, .7, z), Vector3(1.6, .07, .05), Molde.ACERO); m.caja(Vector3(z, .7, 0), Vector3(.05, .07, 1.6), Molde.ACERO)
	m.caja(Vector3(0, 1.64, 0), Vector3(1.9, .1, 1.9), Molde.TABLA); m.tubo(Vector3(0, 1.69, 0), Vector3(0, 3.12, 0), .8, .84, Molde.PLASTICO, 20)
	for y: float in [2.0, 2.4, 2.8]: m.tubo(Vector3(0, y, 0), Vector3(0, y + .06, 0), .87, .87, Molde.PLASTICO, 20)
	m.tubo(Vector3(0, 3.12, 0), Vector3(0, 3.4, 0), .84, .45, Molde.PLASTICO, 20)
	for k in 4: # lona que junta la lluvia
		var b := Basis(Vector3.UP, k * PI / 2); var a := b * Vector3(-1.15, 4.0, -1.15); var c := b * Vector3(1.15, 4.0, -1.15); var e := b * Vector3(-.22, 3.42, -.22); var f := b * Vector3(.22, 3.42, -.22); m.caja(b * Vector3(-1.15, 2.85, -1.15), Vector3(.06, 2.3, .06), Molde.VIGA)
		for z in 2:
			var u := m.V.size(); var n := (c - a).cross(e - a).normalized() * (1.0 if z else -1.0); for v: Vector3 in [a, c, e, f]: m._v(v, n, (c - a).normalized(), (e - a).normalized(), Vector2(v.dot(b.x), v.dot(b.z)), Molde.LONA, 1.0)
			m.I.append_array([u, u + 1, u + 2, u + 1, u + 3, u + 2] if z == 0 else [u, u + 2, u + 1, u + 1, u + 2, u + 3])
	m.tubo(Vector3(.6, 1.95, .7), Vector3(.6, 1.95, 1.0), .03, .03, Molde.ACERO, 6); m.tubo(Vector3(.6, 1.97, .96), Vector3(.6, 1.8, .96), .03, .025, Molde.ACERO, 6); P.nodos.append(nodo(m)); caja(P, OBRA.tank, Vector2(1, 1), 0.0, 3.4); mancha(OBRA.tank, Vector2(3.4, 3.4))
func _catres(P: Pieza3) -> void:
	var m := Molde.new(); var c: Vector2 = OBRA.beds; m.t = Transform3D(Basis(), v3(c)); var col := [Color(.16, .055, .035), Color(.05, .07, .10), Color(.11, .11, .05)]
	for i in 3:
		var x := -2.2 + i * 2.2; puesto(P, "o10_0", Transform3D(Basis.from_scale(Vector3(1, .95, 1.04)), v3(c + Vector2(x, 0))), 70.0); m.caja(Vector3(x, .56, 0), Vector3(.84, .15, 1.9), Molde.MANTA); m.caja(Vector3(x, .68, -.72), Vector3(.5, .1, .32), Molde.de(Molde.MANTA, Color(.45, .42, .36))); m.caja(Vector3(x, .65, .3), Vector3(.88, .05, 1.2), Molde.de(Molde.MANTA, col[i])); caja(P, c + Vector2(x, 0), Vector2(.45, 1.0), 0.0, .66); mancha(c + Vector2(x, 0), Vector2(1.5, 2.8))
	for x: float in [-3.6, 3.6]: for z: float in [-1.6, 1.6]: m.tubo(Vector3(x, 0, z), Vector3(x, 2.66, z), .055, .05, Molde.VIGA, 7); caja(P, c + Vector2(x, z), Vector2(.06, .06), 0.0, 2.6)
	for z: float in [-1.6, 1.6]: m.tubo(Vector3(-3.7, 2.62, z), Vector3(3.7, 2.62, z), .035, .035, Molde.VIGA, 6)
	for a in 8: for b in 4: # la lona, un poco vencida entre los postes
		var F := func(x: int, z: int) -> Vector3: var u := x / 8.0; var w := z / 4.0; return Vector3(-3.8 + 7.6 * u, 2.68 - .2 * sin(PI * u) * sin(PI * w), -1.9 + 3.8 * w)
		var p: Vector3 = F.call(a, b); m.dos(p, F.call(a + 1, b) - p, F.call(a, b + 1) - p, Molde.LONA)
	P.nodos.append(nodo(m)); mancha(c, Vector2(9.0, 5.0))
# ---------------------------------------------------------------- cerca: barreras de concreto, postes con alambrada, costales y una reja corrediza en cada entrada
static func _tubito(s: SurfaceTool, a: Vector3, b: Vector3, r0: float, r1: float, n := 6) -> void:
	var d := (b - a).normalized(); var x := d.cross(Vector3.UP if absf(d.y) < .9 else Vector3.RIGHT).normalized(); var z := x.cross(d)
	for i in n:
		var w0 := TAU * i / n; var w1 := TAU * (i + 1) / n; var n0 := x * cos(w0) + z * sin(w0); var n1 := x * cos(w1) + z * sin(w1)
		for q in [[a + n0 * r0, n0], [a + n1 * r0, n1], [b + n0 * r1, n0], [b + n0 * r1, n0], [a + n1 * r0, n1], [b + n1 * r1, n1]]: s.set_normal(q[1]); s.add_vertex(q[0])
		if r1 > .04: for q in [b, b + n0 * r1, b + n1 * r1]: s.set_normal(d); s.add_vertex(q)
static func _tela(s: SurfaceTool, a: Vector3, g: Vector3, h: Vector3) -> void: # alambrada por los dos lados
	var gl := g.length() * 1.15; var hl := h.length() * 1.15; var n := g.cross(h).normalized()
	for k in 2:
		for q: int in ([0, 2, 1, 0, 3, 2] if k == 0 else [0, 1, 2, 0, 2, 3]): var u: Vector2 = [Vector2(0, 0), Vector2(1, 0), Vector2(1, 1), Vector2(0, 1)][q]; s.set_normal(n if k == 0 else -n); s.set_uv(Vector2(u.x * gl, u.y * hl)); s.add_vertex(a + g * u.x + h * u.y)
func _malla(p: Node3D, tubos: SurfaceTool, tela: SurfaceTool, t := Transform3D()) -> void:
	for k in 2: var n := MeshInstance3D.new(); n.mesh = (tubos if k == 0 else tela).commit(); n.material_override = acero if k == 0 else malla_mt; n.transform = t; n.visibility_range_end = 150.0 if k == 0 else 90.0; n.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON if k == 0 else GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; p.add_child(n)
func cerca(i: int, si: bool) -> void:
	var l := lados[i]; if l.on == si: return
	l.on = si; var M: Mundo = j.mundo; var C: Ciudad = j.ciudad
	if not si:
		l.nodo.queue_free(); l.nodo = null; l.mms.clear(); l.hojas.clear()
		for k in l.cajas + l.reja: M.quita(k)
		l.cajas.clear(); l.reja.clear(); for r in l.cuerpos: PhysicsServer3D.free_rid(r)
		l.cuerpos.clear(); return
	l.nodo = Node3D.new(); add_child(l.nodo); l.abre = 0.0; l.cerca = false; var c := l.d * R; var g := 0.0 if l.d.x == 0.0 else PI / 2; var S := Vector3(l.s.x, 0, l.s.y); var mb: Mesh = C.mallas["o33_0c"]
	var mm := MultiMesh.new(); mm.transform_format = MultiMesh.TRANSFORM_3D; mm.mesh = mb; mm.instance_count = 52; mm.custom_aabb = AABB(v3(c), Vector3.ZERO).expand(v3(c + l.s * 44.0, 1.2)).expand(v3(c - l.s * 44.0)).grow(1.0) # las dos mitades van juntas: la tarjeta gráfica trabaja menos
	var tub := SurfaceTool.new(); tub.begin(Mesh.PRIMITIVE_TRIANGLES); var tel := SurfaceTool.new(); tel.begin(Mesh.PRIMITIVE_TRIANGLES)
	for w: float in [-1.0, 1.0]:
		for k in 26: var q := c + l.s * w * (5.75 + 1.5 * k); mm.set_instance_transform(k + (26 if w > 0.0 else 0), Transform3D(Basis(Vector3.UP, g + (PI if k % 2 else 0.0)) * Basis.from_scale(Vector3(.97, .95, 1.1)), v3(q)))
		var a := c + l.s * w * 5.05; var b := c + l.s * w * 43.95
		for k in 14: var q := c + l.s * w * minf(5.05 + 3.0 * k, 43.95); _tubito(tub, v3(q, .95 if k else 0.0), v3(q, 3.25), .04, .04)
		for y: float in [1.1, 3.18]: _tubito(tub, v3(a, y), v3(b, y), .024, .024, 5)
		for k in 13: var q := c + l.s * w * (5.05 + 3.0 * k); var e := minf(3.0, 38.9 - 3.0 * k); _tela(tel, v3(q, 1.08), S * w * e, Vector3(0, 2.1, 0))
		var m := c + l.s * w * 24.5; var h := Vector2(19.5, .24) if g == 0.0 else Vector2(.24, 19.5); l.cajas.append(M.agrega(o.x + m.x, o.y + m.y, h.x, h.y, 0.0, -1.0, M.base(o + m) + 1.06)); var k2 := M.agrega(o.x + m.x, o.y + m.y, h.x if h.x > 1.0 else .1, h.y if h.y > 1.0 else .1, 0.0, .9, 3.4); k2.reja = true; l.cajas.append(k2)
		_cuerpo(l, v3(m, .53), Vector3(h.x * 2, 1.06, h.y * 2)); mancha_de("c%d%d" % [i, w], m, Vector2(41, 1.5) if g == 0.0 else Vector2(1.5, 41))
	_malla(l.nodo, tub, tel); var nb := MultiMeshInstance3D.new(); nb.multimesh = mm; nb.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; nb.visibility_range_end = 190.0; l.nodo.add_child(nb); l.mms.append(nb)
	var ms := MultiMesh.new(); ms.transform_format = MultiMesh.TRANSFORM_3D; ms.mesh = C.mallas["o04_0c"]; ms.instance_count = 4
	for k in 4: var q := c + l.d * 1.5 + l.s * (6.0 if k % 2 else -6.0); ms.set_instance_transform(k, Transform3D(Basis(Vector3.UP, g + PI / 2 + (PI if k > 1 else 0.0)) * Basis.from_scale(Vector3(1.1, .92, 1.08 if k < 2 else .98)), v3(q, .43 if k > 1 else 0.0)))
	var ns := MultiMeshInstance3D.new(); ns.multimesh = ms; ns.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; ns.visibility_range_end = 110.0; l.nodo.add_child(ns); l.mms.append(ns)
	for w: float in [-6.0, 6.0]: var q := c + l.d * 1.5 + l.s * w; var h := Vector2(1.08, .44) if g == 0.0 else Vector2(.44, 1.08); l.cajas.append(M.agrega(o.x + q.x, o.y + q.y, h.x, h.y, 0.0, -1.0, M.base(o + q) + .86)); _cuerpo(l, v3(q, .43), Vector3(h.x * 2, .86, h.y * 2)); mancha_de("s%d%d" % [i, w], q, Vector2(3.0, 1.5) if g == 0.0 else Vector2(1.5, 3.0))
	for w: float in [-1.0, 1.0]: # las dos hojas corren por dentro, a lo largo de la cerca
		var tu := SurfaceTool.new(); tu.begin(Mesh.PRIMITIVE_TRIANGLES); var te := SurfaceTool.new(); te.begin(Mesh.PRIMITIVE_TRIANGLES); var H := Node3D.new(); H.position = v3(c - l.d * .5 + l.s * w * 2.52); l.nodo.add_child(H); l.hojas.append(H)
		for x: float in [-2.5, 0.0, 2.5]: _tubito(tu, S * x + Vector3(0, .1, 0), S * x + Vector3(0, 2.6, 0), .035, .035)
		for y: float in [.12, 1.35, 2.58]: _tubito(tu, S * -2.5 + Vector3(0, y, 0), S * 2.5 + Vector3(0, y, 0), .03, .03)
		for x: float in [-1.9, 1.9]: _tubito(tu, S * x + Vector3(l.d.x, 0, l.d.y) * -.03 + Vector3(0, .06, 0), S * x + Vector3(l.d.x, 0, l.d.y) * .03 + Vector3(0, .06, 0), .06, .06, 8)
		_tela(te, S * -2.5 + Vector3(0, .12, 0), S * 5.0, Vector3(0, 2.46, 0)); _malla(H, tu, te)
	_cierra(l, true); _nivel(l, true)
func _cuerpo(l: Lado, c: Vector3, t: Vector3) -> void: var f := BoxShape3D.new(); f.size = t; l.cuerpos.append(j.ciudad.solido(f, Transform3D(Basis(), c), false)); formas.append(f)
var formas := [] # las formas de las balas viven mientras viva el cuerpo
func _cierra(l: Lado, si: bool) -> void:
	if si == (l.reja.size() > 0): return
	if not si:
		for k in l.reja: j.mundo.quita(k)
		l.reja.clear(); return
	var c := l.d * (R - .5); var k: Mundo.Caja = j.mundo.agrega(o.x + c.x, o.y + c.y, 5.0 if l.s.x else .1, 5.0 if l.s.y else .1, 0.0, -1.0, 2.7); k.reja = true; l.reja.append(k)
func _nivel(l: Lado, ya := false) -> void: # de cerca, la barrera detallada y con sombra
	var yo := Vector2(j.yo.p.x, j.yo.p.z) - o; var d := absf(yo.dot(l.d) - R); var n := d < (26.0 if l.cerca else 22.0) and absf(yo.dot(l.s)) < R + 24.0; if n == l.cerca and not ya: return
	var C: Ciudad = j.ciudad; var mb: Mesh = C.malla("o33_0", 2) if n else C.mallas["o33_0c"]; var ms: Mesh = C.malla("o04_0", 2) if n else C.mallas["o04_0c"]; if mb == null or ms == null: return # todavía se está leyendo
	l.cerca = n
	for k in l.mms.size(): l.mms[k].multimesh.mesh = mb if k < 1 else ms; l.mms[k].cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON if n else GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
# ---------------------------------------------------------------- árboles
func arbol(p: Vector2, r: float, sirve := Callable()) -> Arbol: # el árbol en pie más cercano
	var b: Arbol = null; var bd := r; var n := ceili(r / 8.0); var c := Vector2i(floori(p.x / 8.0), floori(p.y / 8.0))
	for x in range(-n, n + 1): for z in range(-n, n + 1): for a: Arbol in celdas.get(c + Vector2i(x, z), []):
		if a.caido: continue
		var d := a.p.distance_to(p); if d < bd and (not sirve.is_valid() or sirve.call(a)): bd = d; b = a
	return b
func tumba(a: Arbol, desde: Vector2, ya := false) -> void: # cae hacia el otro lado de quien lo taló
	if a.caido: return
	a.caido = true; var C: Ciudad = j.ciudad; var t := a.q.t; var nom := C.ids[a.q.id]; var pint := a.q.pint; C.quita(a.q); if a.caja: j.mundo.quita(a.caja); a.caja = null
	if m_toc == null: m_toc = Molde.new()
	var e := t.basis.get_scale().y; var b := t.origin; m_toc.tubo(b - Vector3(0, .08, 0), b + Vector3(0, .36 * e, 0), .25 * e, .2 * e, Molde.CORTEZA, 9, Molde.CORTE); mancha_de("toc%d" % a.i, a.p - o, Vector2.ONE * 1.2) if a.p.distance_to(o) < 60.0 else null; if not ya: _tocones()
	if ya: return
	var g := MeshInstance3D.new(); g.mesh = C.mallas.get(nom + "b", C.mallas[nom + "c"]); g.transform = t; g.set_instance_shader_parameter("pintura", pint); g.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON; add_child(g); var d := (a.p - desde).normalized(); if d == Vector2.ZERO: d = Vector2.RIGHT
	cayendo.append({"n": g, "t": t, "eje": Vector3(d.y, 0, -d.x), "a": .02, "w": 0.0, "s": 0.0}); Sonidos.una.en("arbol", b + Vector3(0, 2, 0), 8.0)
func _tocones() -> void: if m_toc: tocones.mesh = m_toc.malla()
# ---------------------------------------------------------------- cada cuadro
func paso(dt: float, cerca_de: Array) -> void: # cerca_de: los vecinos que andan por ahí, para las rejas
	turno += 1; var P := Vector2(j.yo.p.x, j.yo.p.z) - o
	for i in range(cayendo.size() - 1, -1, -1):
		var c: Dictionary = cayendo[i]; c.s += dt
		if c.a < 1.5:
			c.w += dt * 4.2 * sin(c.a + .1); c.a = minf(1.5, c.a + c.w * dt); if c.a >= 1.5 and not c.has("toco"): c.toco = true; Sonidos.una.en("cae", c.n.position, 8.0, .6, .75)
		var t: Transform3D = c.t; c.n.transform = Transform3D(Basis(c.eje, c.a) * t.basis, t.origin + Vector3(0, .25 * minf(1.0, c.a) - maxf(0.0, c.s - 9.0) * .4, 0)); if c.s > 12.0: c.n.queue_free(); cayendo.remove_at(i)
	if P.length() > 190.0: return
	if turno % 12 == 0: _nivel(lados[turno / 12 % 4], false) if lados[turno / 12 % 4].on else null
	var va: bool = j.yo.auto != null
	for l in lados:
		if not l.on: continue
		if (turno + l.i) % 6 == 0:
			var c := l.d * R; var ab := P.distance_to(c) < (20.0 if va else 7.5); if not ab: for q: Vector2 in cerca_de: if (q - o).distance_to(c) < 5.0: ab = true; break
			if float(ab) != l.quiere: l.quiere = float(ab); Sonidos.una.en("puerta", v3(c, 1.0), 2.0, .6, .7)
		if l.abre == l.quiere: continue
		l.abre = move_toward(l.abre, l.quiere, dt / .8); var e := l.abre * l.abre * (3.0 - 2.0 * l.abre); var c := l.d * (R - .5)
		for k in 2: var w := -1.0 if k == 0 else 1.0; l.hojas[k].position = v3(c + l.s * w * (2.52 + 4.9 * e))
		_cierra(l, l.abre < .3)
func _exit_tree() -> void: for l in lados: for r in l.cuerpos: PhysicsServer3D.free_rid(r)
