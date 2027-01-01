class_name Caminos extends Node3D
# Carreteras, brechas y vía. Cada tramo se arma al acercarse. También dice a qué altura queda el camino en un punto.
class Tramo:
	var r := Rect2(); var i := 0; var malla: ArrayMesh; var inst := RID()
var d := {}; var L: Array[Tramo] = []; var mat := ShaderMaterial.new(); var esc := RID(); var sub := PackedFloat32Array(); var ini := PackedInt32Array(); var li := PackedInt32Array(); var b := PackedByteArray(); var turno := 0; var lejos := 1100.0
func _init() -> void:
	var f := FileAccess.open_compressed("res://campo/caminos.dat", FileAccess.READ, FileAccess.COMPRESSION_ZSTD); d = f.get_var(); b = d.b; sub = _p("sub").to_float32_array(); ini = _p("ini").to_int32_array(); li = _p("li").to_int32_array(); mat.shader = load("res://sombreado/camino.gdshader")
	for q in [["tinte", "campo_color.png"], ["ruido", "ruido.png"], ["tc", "ciudad_c.webp"], ["tn", "ciudad_n.png"]]: mat.set_shader_parameter(q[0], load("res://tex/" + q[1]))
	for i in d.tramos.size(): var t := Tramo.new(); var r: Array = d.tramos[i].r; t.i = i; t.r = Rect2(r[0], r[1], r[2] - r[0], r[3] - r[1]); L.append(t)
func _enter_tree() -> void: esc = get_world_3d().scenario
func _p(k: String, a := 0, n := -1) -> PackedByteArray: var o: int = d.partes[k][0]; return b.slice(o + a, o + (int(d.partes[k][1]) if n < 0 else a + n))
func malla(i: int) -> ArrayMesh:
	var t: Dictionary = d.tramos[i]; var v: int = t.v[0]; var n: int = t.v[1]; var A := []; A.resize(Mesh.ARRAY_MAX); A[Mesh.ARRAY_VERTEX] = _p("v", v * 12, n * 12).to_vector3_array(); A[Mesh.ARRAY_NORMAL] = _p("n", v * 12, n * 12).to_vector3_array(); A[Mesh.ARRAY_TEX_UV] = _p("u", v * 8, n * 8).to_vector2_array(); A[Mesh.ARRAY_TEX_UV2] = _p("u2", v * 8, n * 8).to_vector2_array(); A[Mesh.ARRAY_INDEX] = _p("ix", int(t.i[0]) * 4, int(t.i[1]) * 4).to_int32_array()
	var m := ArrayMesh.new(); m.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, A); m.surface_set_material(0, mat); m.custom_aabb = m.get_aabb().grow(12.0); return m
func paso(p: Vector3, ya := false) -> void:
	turno += 1; var c := Vector2(p.x, p.z); var n := 1 if ya else 12; var nuevos := 0
	for i in range(turno % n, L.size(), n):
		var t := L[i]; var k := Ciudad.dist(t.r, c)
		if t.malla == null and k < lejos and (ya or nuevos < 1): t.malla = malla(t.i); nuevos += 1; t.inst = RenderingServer.instance_create2(t.malla.get_rid(), esc); RenderingServer.instance_geometry_set_cast_shadows_setting(t.inst, RenderingServer.SHADOW_CASTING_SETTING_OFF)
		elif t.malla and k > lejos + 150.0: RenderingServer.free_rid(t.inst); t.inst = RID(); t.malla = null
func alto(p: Vector2) -> float: # -1000 si ahí no hay camino
	var a := int((p.x + 3200.0) / 20.0); var k := int((p.y + 3200.0) / 20.0); if a < 0 or k < 0 or a > 319 or k > 319: return -1000.0
	var ce := k * 320 + a; var m := -1000.0; var x := -1000.0; var xe := 1e9 # m = de los tramos que tienes a un lado; x = la punta más cercana, para las curvas
	for j in range(ini[ce], ini[ce + 1]):
		var o := li[j] * 7; var q := Vector2(sub[o], sub[o + 1]); var v := Vector2(sub[o + 2], sub[o + 3]) - q; var t := (p - q).dot(v) / maxf(v.length_squared(), 1e-6); var u := clampf(t, 0.0, 1.0); var e := (p - q - v * u).length(); var h := sub[o + 6]
		if e >= h + 1.1: continue
		var y := lerpf(sub[o + 4], sub[o + 5], u) - maxf(e - h, 0.0) * .5
		if t == u: m = maxf(m, y)
		elif e < xe: xe = e; x = y
	return m if m > -999.0 else x
func _exit_tree() -> void: for t in L: if t.inst.is_valid(): RenderingServer.free_rid(t.inst); t.inst = RID()
