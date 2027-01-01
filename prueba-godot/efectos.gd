class_name Efectos extends Node3D
# Sangre, balazos, polvo, fogonazo y estela de las balas. Todo existe desde la carga, para no dar tirones a media pelea.
static var una: Efectos
class Nube:
	var p: Vector3; var v: Vector3; var t := 9.0; var vida := 1.0; var g := 0.0; var tam := 1.0; var col: Color; var c := 0.0; var gi := 0.0
class Charco:
	var i := 0; var p: Vector3; var t := 0.0; var m := 1.0; var b: Basis
const HOYOS := 90; const SANGRE := 80; const NUBES := 72; const ESTELAS := 10
var hoyos := MultiMeshInstance3D.new(); var sangre := MultiMeshInstance3D.new(); var nubes := MultiMeshInstance3D.new(); var estelas := MultiMeshInstance3D.new(); var fogon := MeshInstance3D.new(); var luz := OmniLight3D.new()
var ih := 0; var isa := 0; var N: Array[Nube] = []; var in_ := 0; var vivas := 0; var crecen: Array[Charco] = []; var est := PackedFloat32Array(); var ie := 0; var tf := 0.0; var piso := Callable(); var cara := Callable(); var nada := Transform3D(Basis.from_scale(Vector3.ONE * .0001), Vector3(0, -50, 0))
func _malla(o: MultiMeshInstance3D, n: int, s: String, t: String, color := false) -> void:
	var q := MultiMesh.new(); q.transform_format = MultiMesh.TRANSFORM_3D; q.use_custom_data = true; q.use_colors = color; var m := QuadMesh.new(); m.size = Vector2.ONE; q.mesh = m; q.instance_count = n
	for i in n: q.set_instance_transform(i, nada)
	var r := ShaderMaterial.new(); r.shader = load("res://sombreado/%s.gdshader" % s); r.set_shader_parameter("hoja", load("res://tex/" + t)); o.multimesh = q; o.material_override = r; o.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; o.custom_aabb = AABB(Vector3(-4000, -60, -4000), Vector3(8000, 400, 8000)); add_child(o)
func _init() -> void:
	una = self; _malla(hoyos, HOYOS, "mancha", "manchas.png"); _malla(sangre, SANGRE, "mancha", "manchas.png"); _malla(nubes, NUBES, "nube", "humo.png", true); nubes.material_override.render_priority = 2
	for i in NUBES: N.append(Nube.new())
	var q := MultiMesh.new(); q.transform_format = MultiMesh.TRANSFORM_3D; q.use_colors = true; var b := BoxMesh.new(); b.size = Vector3(.012, .012, 1); q.mesh = b; q.instance_count = ESTELAS; est.resize(ESTELAS)
	for i in ESTELAS: q.set_instance_transform(i, nada); q.set_instance_color(i, Color.BLACK)
	var m := StandardMaterial3D.new(); m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; m.blend_mode = BaseMaterial3D.BLEND_MODE_ADD; m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA; m.vertex_color_use_as_albedo = true; m.albedo_color = Color(1, .82, .5); estelas.multimesh = q; estelas.material_override = m; estelas.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; estelas.custom_aabb = hoyos.custom_aabb; add_child(estelas)
	# fogonazo: tres cuadros cruzados a lo largo del cañón
	var st := SurfaceTool.new(); st.begin(Mesh.PRIMITIVE_TRIANGLES)
	for k in 3:
		var e: Vector3 = [Vector3.RIGHT, Vector3.UP, Vector3.RIGHT][k]; var f: Vector3 = Vector3.BACK if k < 2 else Vector3.UP; var o := Vector3(0, 0, .30) if k < 2 else Vector3(0, 0, .02); var esq := [o - e * .5 - f * .5, o + e * .5 - f * .5, o + e * .5 + f * .5, o - e * .5 + f * .5]; var uv := [Vector2(0, 1), Vector2(0, 0), Vector2(1, 0), Vector2(1, 1)]
		for i in [0, 1, 2, 0, 2, 3]: st.set_uv(uv[i]); st.add_vertex(esq[i])
	fogon.mesh = st.commit(); var mf := StandardMaterial3D.new(); mf.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; mf.blend_mode = BaseMaterial3D.BLEND_MODE_ADD; mf.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA; mf.cull_mode = BaseMaterial3D.CULL_DISABLED; mf.albedo_texture = load("res://tex/fogonazo.png"); mf.albedo_color = Color(1, .9, .72); mf.disable_fog = true; fogon.material_override = mf; fogon.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; add_child(fogon); fogon.scale = Vector3.ONE * .001
	luz.light_color = Color(1, .74, .42); luz.omni_range = .02; luz.light_energy = 0.0; luz.shadow_enabled = false; luz.light_specular = .4; add_child(luz)
static func _cara(n: Vector3, g: float, t: float) -> Basis: var y := Vector3.UP if absf(n.y) < .9 else Vector3.BACK; var x := y.cross(n).normalized(); return Basis(x, n.cross(x), n) * Basis(Vector3.BACK, g) * Basis.from_scale(Vector3(t, t, 1))
func hoyo(p: Vector3, n: Vector3, metal: bool) -> void:
	var q := hoyos.multimesh; q.set_instance_transform(ih, Transform3D(_cara(n, randf() * TAU, randf_range(.13, .2) * (.75 if metal else 1.0)), p + n * .012)); q.set_instance_custom_data(ih, Color(randi_range(13, 15) if metal else randi_range(10, 12), 1, 0)); ih = (ih + 1) % HOYOS
func _sangre(p: Vector3, n: Vector3, t: float, c: int, g: float, a := .95) -> int:
	var q := sangre.multimesh; var i := isa; q.set_instance_transform(i, Transform3D(_cara(n, g, t), p + n * (.012 + .0006 * (i % 9)))); q.set_instance_custom_data(i, Color(c, a, 0)); isa = (isa + 1) % SANGRE
	for k in crecen: if k.i == i: crecen.erase(k); break
	return i
func salpica(x: float, z: float, t := 1.0) -> void: _sangre(Vector3(x, piso.call(Vector2(x, z)), z), cara.call(Vector2(x, z)) if cara.is_valid() else Vector3.UP, .9 * t, randi() % 4, randf() * TAU)
func pared(p: Vector3, n: Vector3, t := 1.0) -> void:
	_sangre(p, n, 1.1 * t, 6 + randi() % 2, randf() * TAU)
	if randf() < .5 and p.y > .9 and absf(n.y) < .3: _sangre(p + Vector3(0, -.35, 0), n, 1.0 * t, 8 + randi() % 2, 0)
func charco(x: float, z: float) -> void:
	var k := Charco.new(); k.p = Vector3(x, piso.call(Vector2(x, z)), z); k.m = randf_range(1.5, 2.3); var n: Vector3 = cara.call(Vector2(x, z)) if cara.is_valid() else Vector3.UP; k.b = _cara(n, randf() * TAU, 1.0); k.i = _sangre(k.p, n, .05, 4 + randi() % 2, 0); crecen.append(k)
func nube(p: Vector3, col: Color, n: int, tam: float, fuerza: float, g: float, gotas := false) -> void:
	for i in n:
		var q := N[in_]; in_ = (in_ + 1) % NUBES; q.p = p; q.v = Vector3(randf_range(-1, 1), randf_range(.2, 1.4), randf_range(-1, 1)) * fuerza; q.t = 0.0; q.vida = randf_range(.3, .65); q.g = g; q.tam = tam * randf_range(.7, 1.3); q.col = col; q.c = (2 if gotas else 0) + randi() % 2; q.gi = randf() * TAU
	vivas = 1
func sangra(p: Vector3, d: Vector3, cabeza: bool) -> void: nube(p, Color(.34, .02, .015, .95), 5 if cabeza else 3, .42 if cabeza else .3, .9, 3.0, true); nube(p + d * .25, Color(.26, .015, .012, .6), 3, .34, 1.4, 4.0)
func polvo(p: Vector3, n: Vector3) -> void: nube(p + n * .05, Color(.62, .58, .5, .5), 3, .26, .55, .6)
func fogonazo(p: Vector3, d: Vector3, t: float) -> void:
	tf = .05; fogon.transform = Transform3D(Basis.looking_at(-d, Vector3.UP if absf(d.y) < .95 else Vector3.RIGHT) * Basis(Vector3.BACK, randf() * TAU) * Basis.from_scale(Vector3.ONE * t * randf_range(.8, 1.2)), p); luz.position = p + d * .25 + Vector3(0, .1, 0); luz.omni_range = 9.0; luz.light_energy = 2.6 * t / .5
func estela(a: Vector3, b: Vector3) -> void:
	var d := b - a; var l := d.length(); if l < 2.0: return
	d /= l; var ini := a + d * minf(1.0, l * .2); estelas.multimesh.set_instance_transform(ie, Transform3D(Basis.looking_at(-d, Vector3.UP if absf(d.y) < .95 else Vector3.RIGHT) * Basis.from_scale(Vector3(1, 1, (b - ini).length())), (ini + b) * .5)); est[ie] = .07; estelas.multimesh.set_instance_color(ie, Color(.55, .55, .55)); ie = (ie + 1) % ESTELAS
func paso(dt: float) -> void:
	if tf > 0.0:
		tf -= dt; if tf <= 0.0: fogon.scale = Vector3.ONE * .001
	if luz.light_energy > 0.0:
		luz.light_energy = lerpf(luz.light_energy, 0.0, 1.0 - exp(-32.0 * dt)); if luz.light_energy < .05: luz.light_energy = 0.0; luz.omni_range = .02
	for i in ESTELAS: if est[i] > 0.0: est[i] -= dt; var k := clampf(est[i] / .07, 0, 1) * .55; estelas.multimesh.set_instance_color(i, Color(k, k, k)); if est[i] <= 0.0: estelas.multimesh.set_instance_transform(i, nada)
	for i in range(crecen.size() - 1, -1, -1):
		var k := crecen[i]; k.t += dt; var u := 1.0 - pow(1.0 - clampf(k.t / 9.0, 0, 1), 3); sangre.multimesh.set_instance_transform(k.i, Transform3D(k.b * Basis.from_scale(Vector3(k.m * u + .02, k.m * u + .02, 1)), k.p + Vector3(0, .012 + .0006 * (k.i % 9), 0))); if k.t > 9.0: crecen.remove_at(i)
	if vivas == 0: return
	vivas = 0; var m := nubes.multimesh
	for i in NUBES:
		var q := N[i]; if q.t >= q.vida: continue
		q.t += dt; if q.t >= q.vida: m.set_instance_transform(i, nada); continue
		vivas += 1; q.v.y -= q.g * dt; q.v *= exp(-2.2 * dt); q.p += q.v * dt; var k := q.t / q.vida; m.set_instance_transform(i, Transform3D(Basis(), q.p)); m.set_instance_custom_data(i, Color(q.c, q.gi, q.tam * (.55 + .9 * sqrt(k)), 0)); m.set_instance_color(i, Color(q.col, q.col.a * (1.0 - k)))
