class_name Cuerpo extends MeshInstance3D
# un cuerpo animado por la tarjeta gráfica: mezcla dos animaciones y escribe dónde va cada una
var clips: Dictionary; var a := "quieto"; var b := ""; var w := 0.0; var fase := 0.0; var t := 0.0
func viste(m: Mesh) -> void: mesh = m; clips = m.get_meta("clips"); gi_mode = GeometryInstance3D.GI_MODE_DYNAMIC; fase = randf(); t = randf() * 6.0
func fila(k: String) -> Vector4:
	var c: Dictionary = clips[k]; var u: float = (fase if c.paso > 0.0 else t / c.d); u = (u - floorf(u)) * c.n; var i := mini(int(u), int(c.n) - 1); return Vector4(c.y + i, c.y + (i + 1) % int(c.n), u - i, 0)
func escribe() -> void:
	var x := fila(a); x.w = w if b != "" else 0.0; set_instance_shader_parameter("ka", x)
	if x.w > 0.001: set_instance_shader_parameter("kb", fila(b))
# avanza el paso según los metros andados, para que los pies no resbalen
func avanza(dt: float, vel: float) -> void:
	t += dt; var p := 0.0
	if b != "" and w > 0.5 and clips[b].paso > 0.0: p = clips[b].paso
	elif clips[a].paso > 0.0: p = lerpf(clips[a].paso, clips[b].paso, w) if b != "" and clips[b].paso > 0.0 else clips[a].paso
	elif b != "": p = clips[b].paso
	if p > 0.0: fase = fposmod(fase + vel * dt / p, 1.0)
