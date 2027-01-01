class_name Cuerpo extends MeshInstance3D
# un cuerpo animado por la tarjeta gráfica: mezcla dos animaciones (a y b, con peso w para b) y escribe dónde va cada una
var clips: Dictionary; var pts: PackedVector3Array; var a := "quieto"; var b := ""; var w := 0.0; var fase := 0.0; var t := 0.0; var tb := 0.0; var fila := -1; var capa := 0.0
func viste(m: Mesh) -> void:
	mesh = m; clips = m.get_meta("clips"); pts = m.get_meta("pts"); gi_mode = GeometryInstance3D.GI_MODE_DYNAMIC; fase = randf(); t = randf() * 6.0; var p := Paleta.una; fila = p.toma(); capa = p.capas[m.resource_path.get_file().get_basename()]; set_instance_shader_parameter("fila", float(fila))
	for s in m.get_surface_count(): (m.surface_get_material(s) as ShaderMaterial).set_shader_parameter("paleta", p.get_texture())
func _notification(q: int) -> void:
	if q == NOTIFICATION_PREDELETE and fila >= 0 and is_instance_valid(Paleta.una): Paleta.una.suelta(fila)
func cuadro(k: String, tt: float) -> Vector4:
	var c: Dictionary = clips[k]; var n: int = c.n
	if c.lazo == 0: var v := clampf(tt / c.d, 0.0, 1.0) * (n - 1); var k0 := mini(int(v), n - 1); return Vector4(c.y + k0, c.y + mini(k0 + 1, n - 1), v - k0, 0) # de una vez: se queda en el último cuadro
	var u: float = (fase if c.paso > 0.0 else tt / c.d); u = (u - floorf(u)) * n; var i := mini(int(u), n - 1); return Vector4(c.y + i, c.y + (i + 1) % n, u - i, 0)
func escribe() -> void:
	var x := cuadro(a, t); x.w = w if b != "" else 0.0; var y := cuadro(b, tb) if x.w > .001 else Vector4.ZERO; y.w = capa; Paleta.una.pon(fila, x, y)
# avanza el paso según los metros andados, para que los pies no resbalen; vb = velocidad de la segunda animación
func avanza(dt: float, vel: float, vb := 1.0) -> void:
	t += dt; tb += dt * vb; var p := 0.0
	if b != "" and w > 0.5 and clips[b].paso > 0.0: p = clips[b].paso
	elif clips[a].paso > 0.0: p = lerpf(clips[a].paso, clips[b].paso, w) if b != "" and clips[b].paso > 0.0 else clips[a].paso
	elif b != "": p = clips[b].paso
	if p > 0.0: fase = fposmod(fase + vel * dt / p, 1.0)
# dónde van la cabeza (0), el pecho (1) y la cadera (2) en este momento, en el mundo
func punto(i: int) -> Vector3:
	var x := cuadro(a, t); var q := pts[int(x.x) * 3 + i].lerp(pts[int(x.y) * 3 + i], x.z)
	if b != "" and w > .001: var y := cuadro(b, tb); q = q.lerp(pts[int(y.x) * 3 + i].lerp(pts[int(y.y) * 3 + i], y.z), w)
	return transform * q
