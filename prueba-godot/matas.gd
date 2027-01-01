class_name Matas extends Node3D
# Piedras, troncos caídos, arbustos, nopales y flores del campo: 67 mil, dibujados por tipo y solo alrededor de quien juega.
# Se eligen en otro hilo.
const CUADRO := 80.0; const MITAD := 3200.0; const TOPE := [70, 420]
var ids: Array = []; var ini := PackedInt32Array(); var ti := PackedByteArray(); var t := PackedFloat32Array(); var mm := []; var P := Vector2(1e9, 1e9); var tarea := -1; var sale := {}; var alcance := 1.0; var hasta := PackedFloat32Array()
func prepara() -> void:
	var f := FileAccess.open_compressed("res://campo/matas.dat", FileAccess.READ, FileAccess.COMPRESSION_ZSTD); var d: Dictionary = f.get_var(); var b: PackedByteArray = d.b; ids = d.ids; ini = b.slice(0, 6401 * 4).to_int32_array(); var n := ini[6400]; ti = b.slice(6401 * 4, 6401 * 4 + n); t = b.slice(6401 * 4 + n).to_float32_array()
	for k: String in ids:
		var L := []; hasta.append({"n09": 190.0, "n10": 230.0, "sag": 240.0, "nop": 120.0, "n11": 60.0, "mag": 80.0}.get(k.substr(0, 3), 84.0))
		for a in 2:
			var m := MultiMesh.new(); m.transform_format = MultiMesh.TRANSFORM_3D; m.mesh = load("res://malla/c/%s%s.res" % [k, ("ab" if not k[0] == "n" or k.begins_with("nop") or k.begins_with("n08") else "bc")[a]]); m.instance_count = TOPE[a]; m.visible_instance_count = 0; m.custom_aabb = AABB(Vector3(-3300, -20, -3300), Vector3(6600, 400, 6600)); L.append(m)
			var q := MultiMeshInstance3D.new(); q.multimesh = m; q.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; q.visible = false; add_child(q); m.set_meta("nodo", q)
		mm.append(L)
func paso(p: Vector3, ya := false) -> void:
	var c := Vector2(p.x, p.z)
	if tarea >= 0 and (ya or WorkerThreadPool.is_task_completed(tarea)): WorkerThreadPool.wait_for_task_completion(tarea); tarea = -1; aplica()
	if tarea < 0 and P.distance_to(c) > 5.0: P = c; tarea = WorkerThreadPool.add_task(calcula.bind(c, alcance)); if ya: WorkerThreadPool.wait_for_task_completion(tarea); tarea = -1; aplica()
func aplica() -> void:
	for j in sale.n.size():
		var m: MultiMesh = mm[j >> 1][j & 1]; var n: int = sale.n[j]
		if n > 0: m.buffer = sale.b[j]
		m.visible_instance_count = n; m.get_meta("nodo").visible = n > 0
func calcula(c: Vector2, al: float) -> void: # en otro hilo
	var R := 240.0 * al; var i0 := clampi(int((c.x - R + MITAD) / CUADRO), 0, 79); var i1 := clampi(int((c.x + R + MITAD) / CUADRO), 0, 79); var k0 := clampi(int((c.y - R + MITAD) / CUADRO), 0, 79); var k1 := clampi(int((c.y + R + MITAD) / CUADRO), 0, 79); var dentro := 16.0 * al; var S := []; var B := []; var n := []
	for j in ids.size() * 2: S.append(PackedInt32Array())
	for kz in range(k0, k1 + 1): for kx in range(i0, i1 + 1):
		var ce := kz * 80 + kx
		for i in range(ini[ce], ini[ce + 1]):
			var d := Vector2(t[i * 12 + 3], t[i * 12 + 11]).distance_to(c); var k := ti[i]; if d > hasta[k] * al: continue
			var j := k * 2 + (0 if d < dentro and S[k * 2].size() < TOPE[0] else 1); if S[j].size() < TOPE[j & 1]: S[j].append(i)
	for j in S.size():
		var L: PackedInt32Array = S[j]; n.append(L.size()); var x := PackedFloat32Array(); if L.size(): x.resize(TOPE[j & 1] * 12)
		var q := 0
		for i in L:
			var o := i * 12; var e := clampf((hasta[j >> 1] * al - Vector2(t[o + 3], t[o + 11]).distance_to(c)) / 14.0, .05, 1.0) # al alejarse se encogen: no aparecen de golpe
			for w in 3: x[q] = t[o] * e; x[q + 1] = t[o + 1] * e; x[q + 2] = t[o + 2] * e; x[q + 3] = t[o + 3]; q += 4; o += 4
		B.append(x)
	sale = {"b": B, "n": n}
func _exit_tree() -> void: if tarea >= 0: WorkerThreadPool.wait_for_task_completion(tarea)
