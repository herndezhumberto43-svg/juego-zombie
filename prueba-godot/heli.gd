class_name Heli extends Node3D
# El helicóptero de rescate: el cuerpo, las aspas con su disco y la luz roja que parpadea. Su nariz mira hacia +X.
const EJE := 1.151 # dónde está el eje de las aspas
var eje := Node3D.new(); var disco := MeshInstance3D.new(); var foco := MeshInstance3D.new(); var cuerpo := MeshInstance3D.new(); var aspas := MeshInstance3D.new(); var g := 0.0; var t := 0.0; var fuerza := 1.0; var ver := ""; var mallas := {}; var radio := 5.6
static func rojo() -> StandardMaterial3D: var m := StandardMaterial3D.new(); m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; m.albedo_color = Color(4.5, .55, .3); m.disable_fog = true; return m
static func de_aspas() -> ShaderMaterial: var m := ShaderMaterial.new(); m.shader = load("res://sombreado/aspas.gdshader"); return m
func _init() -> void:
	for k: String in "abc": mallas[k] = [load("res://malla/c/v20_0%s.zm" % k), load("res://malla/c/v20_1%s.zm" % k)]
	add_child(cuerpo); add_child(eje); eje.position.x = EJE; eje.add_child(aspas); aspas.position.x = -EJE; detalle("a"); var b: AABB = mallas.c[1].get_aabb(); radio = maxf(b.size.x, b.size.z) * .5
	var q := PlaneMesh.new(); q.size = Vector2.ONE * radio * 2.0; disco.mesh = q; disco.material_override = de_aspas(); disco.position = Vector3(EJE, b.end.y - .04, 0); disco.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; add_child(disco)
	var s := SphereMesh.new(); s.radius = .07; s.height = .14; s.radial_segments = 8; s.rings = 4; foco.mesh = s; foco.material_override = rojo(); foco.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; var c: AABB = mallas.c[0].get_aabb(); foco.position = Vector3(c.position.x + .45, c.end.y + .02, 0); add_child(foco)
func detalle(k: String) -> void:
	if k == ver: return
	ver = k; cuerpo.mesh = mallas[k][0]; aspas.mesh = mallas[k][1]
func paso(dt: float, cam: Vector3) -> void:
	t += dt; g = fmod(g + dt * 27.0 * fuerza, TAU); eje.rotation.y = g; disco.set_instance_shader_parameter("giro", g * .31); disco.set_instance_shader_parameter("fuerza", fuerza); foco.visible = fmod(t, 1.1) < .16; var d := cam.distance_to(global_position); detalle("a" if d < 34.0 else "b" if d < 90.0 else "c")
func rumbo() -> Vector3: return Vector3(cos(rotation.y), 0, -sin(rotation.y))
