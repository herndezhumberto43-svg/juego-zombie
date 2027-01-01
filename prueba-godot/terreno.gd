class_name Terreno extends Node3D
# El terreno de todo el mundo (6.4 km de lado): un mapa de alturas cada 2.5 m. Se dibuja con cuadros más finos cerca y más grandes lejos;
# el cambio de uno a otro es gradual (lo hace el sombreado) para que no brinque.
const N := 2561; const MITAD := 3200.0; const PASO := 2.5; const LADO := 40.0; const NIV := 4; const TOPE := [220, 260]
var b := PackedByteArray(); var mat := ShaderMaterial.new(); var mm: Array[MultiMesh] = []; var nodos: Array[MultiMeshInstance3D] = []; var C := Vector2(1e9, 1e9); var L: Array[Vector4] = []; var cardan := 120.0; var vista := 1500.0; var ult := Vector3(1e9, 0, 0)
func _init() -> void:
	var im := Image.new(); im.load_png_from_buffer(FileAccess.get_file_as_bytes("res://campo/alturas.dat")); if im.get_format() != Image.FORMAT_L8: im.convert(Image.FORMAT_L8)
	b = im.get_data(); mat.shader = load("res://sombreado/terreno.gdshader"); im.convert(Image.FORMAT_R8); mat.set_shader_parameter("alturas", ImageTexture.create_from_image(im)); for q in [["mezcla", "campo_mezcla.png"], ["tinte", "campo_color.png"], ["relieve", "campo_n.png"], ["ruido", "ruido.png"], ["tc", "ciudad_c.webp"], ["tn", "ciudad_n.png"]]: mat.set_shader_parameter(q[0], load("res://tex/" + q[1]))
	var h := FileAccess.get_file_as_bytes("res://campo/alturas5.dat"); RenderingServer.global_shader_parameter_set("campo_alto", ImageTexture.create_from_image(Image.create_from_data(1281, 1281, false, Image.FORMAT_RH, h)))
	for k in 2:
		var q := MultiMesh.new(); q.transform_format = MultiMesh.TRANSFORM_3D; q.mesh = _cuadro(16 if k == 0 else 8); q.instance_count = TOPE[k]; q.visible_instance_count = 0; q.custom_aabb = AABB(Vector3(-3300, -20, -3300), Vector3(6600, 400, 6600)); mm.append(q)
		var nd := MultiMeshInstance3D.new(); nd.multimesh = q; nd.material_override = mat; nd.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; nd.ignore_occlusion_culling = true; add_child(nd); nodos.append(nd)
	var f := MeshInstance3D.new(); var pl := PlaneMesh.new(); pl.size = Vector2(1112, 1946); f.mesh = pl; f.position = Vector3(-2130, 2.55, 1750); var mf := ShaderMaterial.new(); mf.shader = load("res://sombreado/fondo.gdshader"); f.material_override = mf; f.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; add_child(f) # debajo de Nueva Aurora, para que entre pieza y pieza no se asome el cielo
func _cuadro(n: int) -> Mesh:
	var v := PackedVector3Array(); var ix := PackedInt32Array(); for j in n + 1: for i in n + 1: v.append(Vector3(i / 16.0, 0, j / 16.0))
	for j in n:
		for i in n: var a := j * (n + 1) + i; ix.append_array([a, a + 1, a + n + 2, a, a + n + 2, a + n + 1])
	var A := []; A.resize(Mesh.ARRAY_MAX); A[Mesh.ARRAY_VERTEX] = v; A[Mesh.ARRAY_INDEX] = ix; var m := ArrayMesh.new(); m.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, A); return m
func _h(i: int, k: int) -> float: var o := k * N * 2 + i; return (b[o] * 256 + b[o + N]) * .01 - 8.0
func alto(p: Vector2) -> float: # igual que la malla más fina: dos triángulos por cuadrito
	var x := clampf((p.x + MITAD) / PASO, 0.0, N - 1.001); var z := clampf((p.y + MITAD) / PASO, 0.0, N - 1.001); var i := int(x); var k := int(z); x -= i; z -= k; var a := _h(i, k); var d := _h(i + 1, k + 1)
	if x > z: var c := _h(i + 1, k); return a + (c - a) * x + (d - c) * z
	var e := _h(i, k + 1); return a + (e - a) * z + (d - e) * x
func normal(p: Vector2) -> Vector3: return Vector3(alto(p - Vector2(1.5, 0)) - alto(p + Vector2(1.5, 0)), 3.0, alto(p - Vector2(0, 1.5)) - alto(p + Vector2(0, 1.5))).normalized()
func paso(c: Transform3D, fov := 62.0, ya := false) -> void:
	var P := Vector2(c.origin.x, c.origin.z); var q := (P / 4.0).round() * 4.0
	if q != C: C = q; L.clear(); mat.set_shader_parameter("centro", C); mat.set_shader_parameter("cardan", cardan); _reparte(); ult = Vector3(1e9, 0, 0)
	var f := -c.basis.z; var r := atan2(f.x, f.z); var m := Vector3(P.x, r, P.y); if not ya and absf(angle_difference(ult.y, r)) < .07 and absf(ult.x - m.x) + absf(ult.z - m.z) < 3.0: return
	ult = m; var hacia := Vector2(f.x, f.z).normalized(); var baja := absf(f.y) > .5; var med := tan(deg_to_rad(fov * .5)) * 2.3 + .16; var n := [0, 0]; var lado := Vector2(-hacia.y, hacia.x) # cono de la vista con margen
	for t in L:
		var s := absf(t.z); var e := Vector2(t.x + s * .5, t.y + s * .5) - P; var ra := s * .71; var ad := e.dot(hacia)
		if not baja and e.length() > ra + 24.0 and (ad < -ra or absf(e.dot(lado)) > ad * med + ra * sqrt(1.0 + med * med)): continue
		var k := 0 if t.z > 0.0 else 1; if n[k] >= TOPE[k]: continue
		var w := s if k == 0 else s * 2.0; mm[k].set_instance_transform(n[k], Transform3D(Vector3(w, 0, 0), Vector3(0, 1, 0), Vector3(0, 0, w), Vector3(t.x, 0, t.y))); n[k] += 1
	for k in 2: mm[k].visible_instance_count = n[k]; nodos[k].visible = n[k] > 0
func _lejos(x: float, z: float, s: float) -> float: return Vector2(maxf(maxf(x - C.x, C.x - x - s), 0.0), maxf(maxf(z - C.y, C.y - z - s), 0.0)).length()
func _reparte() -> void:
	var s := LADO * pow(2, NIV); var n := int(MITAD * 2 / s)
	for k in n: for i in n: if _lejos(i * s - MITAD, k * s - MITAD, s) < vista: _baja(i * s - MITAD, k * s - MITAD, NIV)
func _dentro(x: float, z: float, s: float) -> bool: return (x >= -371.0 and z >= -371.0 and x + s <= 371.0 and z + s <= 371.0) or (x >= -2686.0 and z >= 777.0 and x + s <= -1574.0 and z + s <= 2723.0) # las dos ciudades tienen su propio piso
func _baja(x: float, z: float, n: int) -> void:
	var s := LADO * pow(2, n); if _dentro(x, z, s): return
	if n == 0: L.append(Vector4(x, z, s, n)); return
	var h := s * .5; var r := cardan * pow(2, n - 1); var hijos := []; var v := 0
	for k in 4: var c := _lejos(x + (k & 1) * h, z + (k >> 1) * h, h) < r; hijos.append(c); v += int(c)
	if v == 0: L.append(Vector4(x, z, s, n)); return
	for k in 4:
		var a := x + (k & 1) * h; var d := z + (k >> 1) * h
		if hijos[k]: _baja(a, d, n - 1)
		elif not _dentro(a, d, h): L.append(Vector4(a, d, -h, n)) # solo ese cuarto
