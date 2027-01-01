class_name Campo extends Node3D
# El campo: árboles completos cerca, láminas de lejos, y un mapa fino de sombras que se dibuja alrededor de quien juega.
# Los cálculos van en otro hilo para no dar tirones.
const CUADRO := 160.0; const MITAD := 3200.0; const LEJOS := 640.0; const CLASE := ["pin0_0", "pin1_0", "arb0_0", "arb1_0"]; const TOPE := [[10, 260], [10, 260], [6, 40], [6, 40]]; const SOL := Vector2(.42262, -.90631); const LADO := 256.0
class Cuadro:
	var i := 0; var r := Rect2(); var mm: MultiMesh; var inst := RID(); var n := 0
var T: Terreno; var esc := RID(); var ini := PackedInt32Array(); var b := PackedByteArray(); var cu := {}; var hoja: Mesh; var cer := []; var P := Vector2(1e9, 1e9); var S := Vector2(1e9, 1e9); var tarea := -1; var sale := {}; var turno := 0; var alcance := 1.0
var vp := SubViewport.new(); var somb := MultiMesh.new(); var fondo := Node2D.new(); var so := PackedByteArray(); var hojas := {}; var tinta := ShaderMaterial.new() # sombras ya hechas de casas y piedras, una hoja por cuadro
func _init(t: Terreno) -> void: T = t
func _enter_tree() -> void: esc = get_world_3d().scenario
func prepara(avance: Callable) -> void:
	var f := FileAccess.get_file_as_bytes("res://campo/arboles.dat"); ini = f.slice(0, 1601 * 4).to_int32_array(); b = f.slice(1601 * 4); so = FileAccess.get_file_as_bytes("res://campo/sombras.dat"); tinta.shader = load("res://sombreado/hoja_sombra.gdshader")
	var m := ShaderMaterial.new(); m.shader = load("res://sombreado/arbol_lejos.gdshader"); m.set_shader_parameter("tc", load("res://tex/arbol_lejos.webp")); m.set_shader_parameter("hasta", LEJOS); var q := QuadMesh.new(); q.material = m; hoja = q
	for k in 4:
		var L := []
		for a in 2:
			var mm := MultiMesh.new(); mm.transform_format = MultiMesh.TRANSFORM_3D; mm.use_colors = true; mm.mesh = load("res://malla/c/%s%s.res" % [CLASE[k], "ab"[a]]); mm.instance_count = TOPE[k][a]; mm.visible_instance_count = 0; mm.custom_aabb = AABB(Vector3(-3300, -20, -3300), Vector3(6600, 400, 6600)); L.append(mm)
			var nd := MultiMeshInstance3D.new(); nd.multimesh = mm; nd.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; nd.visible = false; add_child(nd); mm.set_meta("nodo", nd)
		cer.append(L)
	avance.call(.5); mapa_fino()
func mapa_fino() -> void: # un dibujo visto desde arriba: 1024 puntos para 256 metros
	vp.size = Vector2i(1024, 1024); vp.render_target_update_mode = SubViewport.UPDATE_DISABLED; vp.render_target_clear_mode = SubViewport.CLEAR_MODE_ALWAYS; vp.disable_3d = true; vp.transparent_bg = false; var c := ColorRect.new(); c.color = Color.WHITE; c.size = Vector2(1024, 1024); vp.add_child(c); vp.add_child(fondo); fondo.scale = Vector2(4, 4)
	var A := []; A.resize(Mesh.ARRAY_MAX); A[Mesh.ARRAY_VERTEX] = PackedVector2Array([Vector2(0, 0), Vector2(1, 0), Vector2(1, 1), Vector2(0, 1)]); A[Mesh.ARRAY_TEX_UV] = A[Mesh.ARRAY_VERTEX]; A[Mesh.ARRAY_INDEX] = PackedInt32Array([0, 1, 2, 0, 2, 3]); var q := ArrayMesh.new(); q.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, A)
	somb.transform_format = MultiMesh.TRANSFORM_2D; somb.use_custom_data = true; somb.mesh = q; somb.instance_count = 1400; somb.visible_instance_count = 0; var n := MultiMeshInstance2D.new(); n.multimesh = somb; n.texture = load("res://tex/arbol_sombra.png"); n.texture_filter = CanvasItem.TEXTURE_FILTER_LINEAR_WITH_MIPMAPS; var m := ShaderMaterial.new(); m.shader = load("res://sombreado/arbol_sombra.gdshader"); n.material = m; fondo.add_child(n); add_child(vp)
	RenderingServer.global_shader_parameter_set("campo_cerca", vp.get_texture())
func paso(p: Vector3, ya := false) -> void:
	turno += 1; var c := Vector2(p.x, p.z)
	if tarea >= 0 and (ya or WorkerThreadPool.is_task_completed(tarea)): WorkerThreadPool.wait_for_task_completion(tarea); tarea = -1; aplica()
	if tarea < 0 and (P.distance_to(c) > 7.0 or S.distance_to(c) > 32.0): P = c; var som := S.distance_to(c) > 32.0; if som: S = (c / 8.0).round() * 8.0
	if tarea < 0 and P == c: tarea = WorkerThreadPool.add_task(calcula.bind(c, S, sale.get("S") != S, alcance)); if ya: WorkerThreadPool.wait_for_task_completion(tarea); tarea = -1; aplica()
	lejanos(c, ya)
func aplica() -> void:
	for k in 4: for a in 2: var mm: MultiMesh = cer[k][a]; var n: int = sale.n[k][a]; mm.buffer = sale.b[k][a]; mm.visible_instance_count = n; mm.get_meta("nodo").visible = n > 0
	RenderingServer.global_shader_parameter_set("arbol_ahi", sale.ahi)
	for ce: int in sale.get("im", {}): var q := Sprite2D.new(); q.centered = false; q.texture = ImageTexture.create_from_image(sale.im[ce]); q.scale = Vector2(.5, .5 / 3.0); q.position = Vector2(ce % 40, ce / 40) * CUADRO - Vector2(MITAD, MITAD); q.material = tinta; q.texture_filter = CanvasItem.TEXTURE_FILTER_LINEAR; fondo.add_child(q); hojas[ce] = q
	sale.erase("im")
	for ce: int in hojas.keys(): if Ciudad.dist(Rect2(hojas[ce].position, Vector2(CUADRO, CUADRO)), S) > 300.0: hojas[ce].queue_free(); hojas.erase(ce)
	if sale.has("s"): somb.buffer = sale.s; somb.visible_instance_count = sale.ns; fondo.position = -(sale.S - Vector2(LADO, LADO) * .5) * 4.0; vp.render_target_update_mode = SubViewport.UPDATE_ONCE; var e: Vector2 = sale.S - Vector2(LADO, LADO) * .5; RenderingServer.global_shader_parameter_set("campo_ahi", Vector4(e.x, e.y, 1.0 / LADO, 0)); sale.erase("s")
static func tono(i: int) -> Color: var h := Maleza.az(i, 7, 91); var g := .78 + .42 * Maleza.az(i, 3, 92); return Color(g * (1.0 + .16 * h), g, g * (1.0 - .12 * h), 1.0)
func calcula(c: Vector2, s: Vector2, som: bool, al: float) -> void: # en otro hilo
	var R := [58.0 * al, 58.0 * al, 34.0 * al, 34.0 * al]; var A := [13.0 * al, 13.0 * al, 10.0 * al, 10.0 * al]; var B := []; var n := []
	for k in 4:
		var w := []; n.append([0, 0]); B.append(w)
		for a in 2: var x := PackedFloat32Array(); x.resize(TOPE[k][a] * 16); w.append(x)
	var sb := PackedFloat32Array(); var ns := 0; if som: sb.resize(1400 * 12)
	var m := 165.0 if som else 60.0; var pe := Vector2(-SOL.y, SOL.x); var o := c if not som else s; var i0 := clampi(int((o.x - m + MITAD) / CUADRO), 0, 39); var i1 := clampi(int((o.x + m + MITAD) / CUADRO), 0, 39); var k0 := clampi(int((o.y - m + MITAD) / CUADRO), 0, 39); var k1 := clampi(int((o.y + m + MITAD) / CUADRO), 0, 39)
	for kz in range(k0, k1 + 1): for kx in range(i0, i1 + 1):
		var ce := kz * 40 + kx
		for i in range(ini[ce], ini[ce + 1]):
			var q := i * 8; var p := Vector2(b.decode_u16(q) * .1 - MITAD, b.decode_u16(q + 2) * .1 - MITAD); var d := p.distance_to(c); var t := b[q + 7]; var sx := b[q + 4] / 128.0; var sy := b[q + 5] / 128.0
			if d < R[t]:
				var a := 0 if d < A[t] and n[t][0] < TOPE[t][0] else 1
				if n[t][a] < TOPE[t][a]:
					var g := (b[q + 6] / 255.0 * 2.0 - 1.0) * PI; var cs := cos(g) * sx; var sn := sin(g) * sx; var co := tono(i); var j: int = n[t][a] * 16; n[t][a] += 1; var V := [cs, 0.0, sn, p.x, 0.0, sy, 0.0, T.alto(p) - .08, -sn, 0.0, cs, p.y, co.r, co.g, co.b, 1.0]; var x: PackedFloat32Array = B[t][a]; for w in 16: x[j + w] = V[w]
					B[t][a] = x
			if som and ns < 1400 and absf(p.x - s.x) < m and absf(p.y - s.y) < m:
				var x := pe * 12.0 * sx; var y := -SOL * 24.0 * sy; var z := p - x * .5 - y / 6.0; var j := ns * 12; ns += 1; var V := [x.x, y.x, 0.0, z.x, x.y, y.y, 0.0, z.y, float(t), sqrt(sy), 0.0, 0.0]; for w in 12: sb[j + w] = V[w]
	sale = {"b": B, "n": n, "ahi": Vector4(c.x, c.y, R[0], R[2]), "S": s}
	if som:
		sale.s = sb; sale.ns = ns; var M := {}; var r := LADO * .5 + 4.0
		for kz in range(clampi(int((s.y - r + MITAD) / CUADRO), 0, 39), clampi(int((s.y + r + MITAD) / CUADRO), 0, 39) + 1): for kx in range(clampi(int((s.x - r + MITAD) / CUADRO), 0, 39), clampi(int((s.x + r + MITAD) / CUADRO), 0, 39) + 1):
			var ce := kz * 40 + kx; var n1 := so.decode_s32(ce * 8 + 4); if n1 == 0 or hojas.has(ce): continue
			var im := Image.new(); im.load_webp_from_buffer(so.slice(12800 + so.decode_s32(ce * 8), 12800 + so.decode_s32(ce * 8) + n1)); im.convert(Image.FORMAT_L8); M[ce] = im
		sale.im = M
func lejanos(c: Vector2, ya: bool) -> void:
	var R := LEJOS * alcance; var n := ceili(R / CUADRO); var i0 := floori((c.x + MITAD) / CUADRO); var k0 := floori((c.y + MITAD) / CUADRO); var hechos := 0
	if ya or turno % 10 == 0:
		for i: int in cu.keys(): if Ciudad.dist(cu[i].r, c) > R + 90.0: RenderingServer.free_rid(cu[i].inst); cu.erase(i)
	if not ya and turno % 3 != 0: return
	for an in n + 1: for dz in range(-an, an + 1): for dx in range(-an, an + 1):
		if maxi(absi(dx), absi(dz)) != an: continue
		var i := i0 + dx; var k := k0 + dz; if i < 0 or k < 0 or i > 39 or k > 39: continue
		var ce := k * 40 + i; if cu.has(ce) or ini[ce + 1] == ini[ce]: continue
		var r := Rect2(i * CUADRO - MITAD, k * CUADRO - MITAD, CUADRO, CUADRO); if Ciudad.dist(r, c) > R: continue
		cu[ce] = nuevo(ce, r); hechos += 1; if not ya and hechos > 0: return
func nuevo(ce: int, r: Rect2) -> Cuadro:
	var q := Cuadro.new(); q.i = ce; q.r = r; q.n = ini[ce + 1] - ini[ce]; var x := PackedFloat32Array(); x.resize(q.n * 16); var y0 := 1e9; var y1 := -1e9; var o := 0
	for i in range(ini[ce], ini[ce + 1]):
		var w := i * 8; var px := b.decode_u16(w) * .1 - MITAD; var pz := b.decode_u16(w + 2) * .1 - MITAD; var sx := b[w + 4] / 128.0; var h := T.alto(Vector2(px, pz)); var c := tono(i); y0 = minf(y0, h); y1 = maxf(y1, h); x[o] = sx if i & 2 else -sx; x[o + 3] = px; x[o + 5] = b[w + 5] / 128.0; x[o + 7] = h; x[o + 10] = sx; x[o + 11] = pz; x[o + 12] = c.r; x[o + 13] = c.g; x[o + 14] = c.b; x[o + 15] = 1.0 if b[w + 7] > 1 else 0.0; o += 16
	var mm := MultiMesh.new(); mm.transform_format = MultiMesh.TRANSFORM_3D; mm.use_colors = true; mm.mesh = hoja; mm.instance_count = q.n; mm.buffer = x; mm.custom_aabb = AABB(Vector3(r.position.x - 8, y0 - 1, r.position.y - 8), Vector3(CUADRO + 16, y1 - y0 + 17, CUADRO + 16)); q.mm = mm
	q.inst = RenderingServer.instance_create2(mm.get_rid(), esc); RenderingServer.instance_geometry_set_cast_shadows_setting(q.inst, RenderingServer.SHADOW_CASTING_SETTING_OFF); return q
func leyendo() -> int: return 0
func _exit_tree() -> void:
	if tarea >= 0: WorkerThreadPool.wait_for_task_completion(tarea)
	for i in cu: RenderingServer.free_rid(cu[i].inst)
	cu.clear()
