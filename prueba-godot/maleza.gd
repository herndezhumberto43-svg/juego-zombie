class_name Maleza extends Node3D
# Pasto seco, hojas caídas y papeles, solo alrededor de quien juega. Cada lugar sale de su posición: al volver a una calle todo sigue
# donde estaba. Se calcula aparte, en otro hilo, para no dar tirones; no estorba ni choca.
const PASO := 1.5; const N := 1536; const TOPE := [1100, 1000] # hojas y papeles, matas
var M: Mundo; var tipo := PackedByteArray(); var arb: Array = []; var capas: Array[MultiMesh] = []; var P := Vector2(1e9, 1e9); var tarea := -1; var sale: Array = []; var cuenta := [0, 0]; var alcance := 1.0; var n := [0, 0]; var bh := PackedFloat32Array(); var bm := PackedFloat32Array()
func _init(m: Mundo, d: Dictionary) -> void:
	M = m; tipo = d.maleza; arb = d.arboles
	for i in 2:
		var mt := ShaderMaterial.new(); mt.shader = load("res://sombreado/maleza.gdshader"); mt.set_shader_parameter("tc", load(["res://tex/hojas.webp", "res://tex/pasto.webp"][i])); mt.set_shader_parameter("mata", float(i))
		var mm := MultiMesh.new(); mm.transform_format = MultiMesh.TRANSFORM_3D; mm.use_colors = true; mm.mesh = _hoja() if i == 0 else _mata(); mm.instance_count = TOPE[i]; mm.visible_instance_count = 0; mm.custom_aabb = AABB(Vector3(-400, -1, -400), Vector3(800, 8, 800)); capas.append(mm)
		var nd := MultiMeshInstance3D.new(); nd.multimesh = mm; nd.material_override = mt; nd.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; add_child(nd)
func _hoja() -> Mesh: # una hoja un poco doblada, acostada
	var s := SurfaceTool.new(); s.begin(Mesh.PRIMITIVE_TRIANGLES)
	for v: Vector2 in [Vector2(0, 0), Vector2(1, 0), Vector2(1, 1), Vector2(0, 0), Vector2(1, 1), Vector2(0, 1)]: s.set_uv(v); s.set_normal(Vector3.UP); s.add_vertex(Vector3(v.x - .5, .12 if v.x != v.y else .0, v.y - .5))
	s.index(); return s.commit()
func _mata() -> Mesh: # tres láminas cruzadas con la foto
	var s := SurfaceTool.new(); s.begin(Mesh.PRIMITIVE_TRIANGLES)
	for k in 3:
		var b := Basis(Vector3.UP, k * PI / 3 + .2); var v0 := .5 if k == 1 else .0
		for v: Vector2 in [Vector2(0, 0), Vector2(1, 0), Vector2(1, 1), Vector2(0, 0), Vector2(1, 1), Vector2(0, 1)]: s.set_uv(Vector2(v.x, v0 + v.y * .495)); s.set_normal(Vector3.UP); s.add_vertex(b * Vector3((v.x - .5) * .95 + (k - 1) * .05, .32 - v.y * .33, 0))
	s.index(); return s.commit()
static func az(i: int, j: int, k: int) -> float: var h := (i * 374761393 + j * 668265263 + k * 1440662683) & 0xffffffff; h = ((h ^ (h >> 13)) * 1274126177) & 0xffffffff; return float((h ^ (h >> 16)) & 0xffffff) / 16777216.0
func hay(x: float, z: float) -> int: # clase de piso * 32 + distancia a la pared en octavos de metro
	if maxf(absf(x), absf(z)) > 373.0: return 0
	var i := int((x + 384.0) * 2.0); var k := int((z + 384.0) * 2.0); return tipo[k * N + i] if i >= 0 and k >= 0 and i < N and k < N else 0
func paso(p: Vector3, ya := false) -> void:
	if tarea >= 0 and (ya or WorkerThreadPool.is_task_completed(tarea)):
		WorkerThreadPool.wait_for_task_completion(tarea); tarea = -1
		for i in 2: capas[i].buffer = sale[i]; capas[i].visible_instance_count = cuenta[i]
	if tarea < 0 and P.distance_to(Vector2(p.x, p.z)) > 3.0: P = Vector2(p.x, p.z); tarea = WorkerThreadPool.add_task(calcula.bind(P, alcance), true); if ya: paso(p, true)
func _pon(k: int, x: float, y: float, z: float, giro: float, t: Vector3, caido: float, col: Color) -> void:
	if n[k] >= TOPE[k]: return
	var b := Basis(Vector3.UP, giro) * Basis(Vector3.RIGHT, caido) * Basis.from_scale(t); var o: int = n[k] * 16; n[k] += 1; var w := [b.x.x, b.y.x, b.z.x, x, b.x.y, b.y.y, b.z.y, y, b.x.z, b.y.z, b.z.z, z, col.r, col.g, col.b, col.a]
	if k == 0:
		for i in 16: bh[o + i] = w[i]
	else:
		for i in 16: bm[o + i] = w[i]
func calcula(c: Vector2, al: float) -> void:
	n = [0, 0]; bh = PackedFloat32Array(); bm = PackedFloat32Array(); bh.resize(TOPE[0] * 16); bm.resize(TOPE[1] * 16)
	var R := 24.0 * al; var q := ceili(R / PASO); var i0 := roundi(c.x / PASO); var j0 := roundi(c.y / PASO); var A := arb.filter(func(a): return Vector2(a[0], a[1]).distance_to(c) < R + 7.0)
	# por anillos: si se llena el cupo, lo que falta es lo más lejano
	for an in q + 1: for jj in range(-an, an + 1): for ii in range(-an, an + 1):
		if maxi(absi(ii), absi(jj)) != an: continue
		var i := i0 + ii; var j := j0 + jj; var h := az(i, j, 201); var x := i * PASO + (h - .5) * 1.3; var z := j * PASO + (az(i, j, 202) - .5) * 1.3; var d := Vector2(x, z).distance_to(c); if d > R: continue
		var v := hay(x, z); var cl := v >> 5; var muro := (v & 31) * .125; if cl == 0 or muro < .2: continue
		var y := M.calle(Vector2(x, z)); var k := az(i, j, 203); var t := minf(1.0, (R - d) / 5.0); var copa := 0.0
		for a in A: copa = maxf(copa, 1.0 - Vector2(x - a[0], z - a[1]).length() / (5.5 * a[2]))
		# hojas y papeles: se juntan contra las paredes, las banquetas y debajo de los árboles
		var junto: float = [0.0, .10, .2, .22, .1, .14][cl] + (.3 if muro < 1.4 else 0.0) + copa * .9
		if k < junto:
			for u in 1 + floori(az(i, j, 204) * (2.0 + junto * 5.0)):
				var a := az(i, j, 210 + u); var b := az(i, j, 220 + u); var hx := x + (a - .5) * 1.3; var hz := z + (b - .5) * 1.3; var w := hay(hx, hz); if (w & 31) == 0 or w >> 5 != cl: continue
				var m := (.07 + a * .08) * t; var g := .7 + .5 * az(i, j, 230 + u); _pon(0, hx, y + .012 + b * .012, hz, a * 40.0, Vector3(m, m, m), (b - .5) * .5, Color(g, g * .97, g * .9, floorf(b * 4.999) + (0.0 if b < .6 else 1.0)))
		if k > .975 and cl != 3: var g := .6 + h * .35; _pon(0, x, y + .012, z, h * 50.0, Vector3(.22, .05, .3) if h < .7 else Vector3(.42, .08, .36), 0.0, Color(g, g, g, 3.0 if h < .7 else 6.0))
		# pasto: en la tierra; en banquetas y patios solo junto a las paredes y en las grietas
		var g2 := .75 + h * .4; var w2 := az(i, j, 205)
		if cl == 3:
			var man := sin(x * .21 + 1.3) * cos(z * .17) + sin((x + z) * .083)
			if w2 < .6 + man * .3:
				for u in 1 + floori(h * 2.6):
					var a := az(i, j, 240 + u); var b := az(i, j, 250 + u); var px := x + (a - .5) * 1.4; var pz := z + (b - .5) * 1.4; var q2 := hay(px, pz); if q2 >> 5 != 3: continue
					var e := minf((.8 + b * .85) * t, (q2 & 31) * .125 / .48); if e > .3 * t and e > .1: _pon(1, px, y - .02, pz, a * 6.3, Vector3(e, e * (.8 + a * .5), e), 0.0, Color(g2 * 1.1, g2, g2 * .85, 1.0))
		elif cl in [2, 5] and ((muro < .9 and w2 < .42) or (cl == 5 and w2 > .955)): _pon(1, x, y - .02, z, h * 6.3, Vector3(.55, .8, .55) * t, 0.0, Color(g2, g2, g2 * .85, 1.0))
	sale = [bh, bm]; cuenta = n
func _exit_tree() -> void: if tarea >= 0: WorkerThreadPool.wait_for_task_completion(tarea)
