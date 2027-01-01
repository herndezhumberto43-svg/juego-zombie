class_name Cuerpo extends MeshInstance3D
# un cuerpo animado por la tarjeta gráfica: mezcla dos animaciones y escribe dónde va cada una
var clips: Dictionary; var a := "quieto"; var b := ""; var w := 0.0; var fase := 0.0; var t := 0.0; var fila := -1; var capa := 0.0
func viste(m: Mesh) -> void:
	mesh = m; clips = m.get_meta("clips"); gi_mode = GeometryInstance3D.GI_MODE_DYNAMIC; fase = randf(); t = randf() * 6.0; var p := Paleta.una; fila = p.toma(); capa = p.capas[m.resource_path.get_file().get_basename()]; set_instance_shader_parameter("fila", float(fila))
	for s in m.get_surface_count(): (m.surface_get_material(s) as ShaderMaterial).set_shader_parameter("paleta", p.get_texture())
func _notification(q: int) -> void:
	if q == NOTIFICATION_PREDELETE and fila >= 0 and is_instance_valid(Paleta.una): Paleta.una.suelta(fila)
func cuadro(k: String) -> Vector4:
	var c: Dictionary = clips[k]; var u: float = (fase if c.paso > 0.0 else t / c.d); u = (u - floorf(u)) * c.n; var i := mini(int(u), int(c.n) - 1); return Vector4(c.y + i, c.y + (i + 1) % int(c.n), u - i, 0)
func escribe() -> void:
	var x := cuadro(a); x.w = w if b != "" else 0.0; var y := cuadro(b) if x.w > .001 else Vector4.ZERO; y.w = capa; Paleta.una.pon(fila, x, y)
# avanza el paso según los metros andados, para que los pies no resbalen
func avanza(dt: float, vel: float) -> void:
	t += dt; var p := 0.0
	if b != "" and w > 0.5 and clips[b].paso > 0.0: p = clips[b].paso
	elif clips[a].paso > 0.0: p = lerpf(clips[a].paso, clips[b].paso, w) if b != "" and clips[b].paso > 0.0 else clips[a].paso
	elif b != "": p = clips[b].paso
	if p > 0.0: fase = fposmod(fase + vel * dt / p, 1.0)
