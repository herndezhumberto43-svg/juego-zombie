class_name Pasto extends Node3D
# Hierba y sembradíos del campo alrededor de quien juega. Cada mata sale de su posición, así que al volver todo sigue igual.
# Se calcula en otro hilo. No crece en caminos, losas ni dentro de las casas.
const TOPE := 3000; const SURCO := PI * 2.0 / 6.98 # los surcos pintados en el suelo van a esta distancia
var T: Terreno; var b := PackedByteArray(); var mm := MultiMesh.new(); var nodo := MultiMeshInstance3D.new(); var P := Vector2(1e9, 1e9); var tarea := -1; var sale := PackedFloat32Array(); var n := 0; var alcance := 1.0; var x := PackedFloat32Array()
func _init(t: Terreno) -> void:
	T = t; var f := FileAccess.open_compressed("res://campo/pasto.dat", FileAccess.READ, FileAccess.COMPRESSION_ZSTD); b = f.get_var().b; var m := ShaderMaterial.new(); m.shader = load("res://sombreado/pasto.gdshader"); m.set_shader_parameter("tc", load("res://tex/hierba_campo.webp")); m.set_shader_parameter("tinte", load("res://tex/campo_color.png"))
	var s := SurfaceTool.new(); s.begin(Mesh.PRIMITIVE_TRIANGLES)
	for k in 3:
		var g := Basis(Vector3.UP, k * PI / 3 + .2)
		for v: Vector2 in [Vector2(0, 0), Vector2(1, 0), Vector2(1, 1), Vector2(0, 0), Vector2(1, 1), Vector2(0, 1)]: s.set_uv(v); s.set_uv2(Vector2(k, 0)); s.set_normal(Vector3.UP); s.add_vertex(g * Vector3(v.x - .5, 1.0 - v.y, (k - 1) * .16))
	s.index(); mm.transform_format = MultiMesh.TRANSFORM_3D; mm.use_colors = true; mm.mesh = s.commit(); mm.instance_count = TOPE; mm.visible_instance_count = 0; mm.custom_aabb = AABB(Vector3(-3300, -20, -3300), Vector3(6600, 400, 6600)); nodo.multimesh = mm; nodo.material_override = m; nodo.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; nodo.visible = false; add_child(nodo)
func tapado(px: float, pz: float) -> bool: var i := int(px + 3200.0); var k := int(pz + 3200.0); return (b[1638400 + k * 800 + (i >> 3)] >> (i & 7)) & 1 == 1
func paso(p: Vector3, ya := false) -> void:
	var c := Vector2(p.x, p.z)
	if tarea >= 0 and (ya or WorkerThreadPool.is_task_completed(tarea)): WorkerThreadPool.wait_for_task_completion(tarea); tarea = -1; aplica()
	if tarea < 0 and P.distance_to(c) > 3.5: P = c; tarea = WorkerThreadPool.add_task(calcula.bind(c, alcance)); if ya: WorkerThreadPool.wait_for_task_completion(tarea); tarea = -1; aplica()
func aplica() -> void: mm.buffer = sale; mm.visible_instance_count = n; nodo.visible = n > 0
func _pon(px: float, pz: float, giro: float, w: float, h: float, g: float, k: int) -> void:
	if n >= TOPE or tapado(px, pz): return
	var o := n * 16; n += 1; var cs := cos(giro) * w; var sn := sin(giro) * w; x[o] = cs; x[o + 2] = sn; x[o + 3] = px; x[o + 5] = h; x[o + 7] = T.alto(Vector2(px, pz)) - .03; x[o + 8] = -sn; x[o + 10] = cs; x[o + 11] = pz; x[o + 12] = g; x[o + 13] = g; x[o + 14] = g; x[o + 15] = k / 3.0
func calcula(c: Vector2, al: float) -> void: # en otro hilo; por anillos, para que si se llena falte lo más lejano
	n = 0; x = PackedFloat32Array(); x.resize(TOPE * 16); var R := 32.0 * al; var RM := 62.0 * al; var RT := 40.0 * al; var i0 := int((c.x + 3200.0) / 5.0); var k0 := int((c.y + 3200.0) / 5.0)
	for an in ceili(RM / 5.0) + 1: for dz in range(-an, an + 1): for dx in range(-an, an + 1):
		if maxi(absi(dx), absi(dz)) != an: continue
		var i := i0 + dx; var k := k0 + dz; if i < 0 or k < 0 or i > 1279 or k > 1279: continue
		var v := b[k * 1280 + i]; if v & 31 == 0: continue
		var ax := i * 5.0 - 3200.0; var az := k * 5.0 - 3200.0; var d := Vector2(ax + 2.5, az + 2.5).distance_to(c); var t := v >> 5
		if t == 1 or t == 2: _surcos(ax, az, d, t, v & 31, c, RM if t == 1 else RT)
		elif d < R + 3.0:
			var m := (v & 31) / 31.0 * (1.0 if t == 0 else .8) * 17.0; var q := int(m); if Maleza.az(i, k, 300) < m - q: q += 1
			for u in q:
				var px := ax + Maleza.az(i, k, 310 + u) * 5.0; var pz := az + Maleza.az(i, k, 330 + u) * 5.0; var e := clampf((R - Vector2(px, pz).distance_to(c)) / 7.0, 0.0, 1.0); if e < .06: continue
				var h := Maleza.az(i, k, 350 + u); var g := Maleza.az(i, k, 370 + u); _pon(px, pz, g * 6.3, (.55 + .45 * h) * e, (.34 + .46 * h * g) * e * (.8 if t == 4 else 1.0), .85 + .3 * g, 1 if h > .55 else 0)
	sale = x
func _surcos(ax: float, az: float, d: float, t: int, s: int, c: Vector2, R: float) -> void:
	if d > R + 3.0: return
	var ralo := 1 if d < R * .46 else 2; var a0 := az if s == 2 else ax; var l0 := ax if s == 2 else az; var fil := ceili((a0 - SURCO * .25) / SURCO); var sep := (1.35 if t == 1 else 1.0) * ralo # s = 2: las filas corren a lo largo de x
	while fil * SURCO + SURCO * .25 < a0 + 5.0:
		if fil % ralo == 0:
			for w in range(ceili(l0 / sep), ceili((l0 + 5.0) / sep)):
				var h := Maleza.az(fil, w, 401); var g := Maleza.az(fil, w, 402); if h < .06: continue
				var a := fil * SURCO + SURCO * .25 + (g - .5) * .2; var l := w * sep + (h - .5) * .5; var px := l if s == 2 else a; var pz := a if s == 2 else l; var e := clampf((R - Vector2(px, pz).distance_to(c)) / 9.0, 0.0, 1.0); if e < .06: continue
				if t == 1: _pon(px, pz, g * 6.3, 1.5 * (1.0 if ralo == 1 else 1.7), (1.85 + .55 * h) * e, .8 + .35 * g, 2)
				else: _pon(px, pz, g * 6.3, 1.15 * (1.0 if ralo == 1 else 1.7), (.78 + .25 * h) * e, .85 + .3 * g, 3)
		fil += 1
func _exit_tree() -> void: if tarea >= 0: WorkerThreadPool.wait_for_task_completion(tarea)
