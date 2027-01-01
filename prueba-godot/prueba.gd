class_name Prueba extends RefCounted
# prueba automática: la cámara recorre la calle sola con 25, 50, 100 y 150 zombies y anota la velocidad
const TANDAS := [25, 50, 100, 150]
const DUR := 11.0
var j: Node3D; var i := -1; var t := 0.0; var ms: Array[float] = []; var gpu := 0.0; var cpu := 0.0; var res := []; var antes := 25; var tot := 0.0
func empieza(juego: Node3D) -> void: j = juego; antes = j.n_zombis; RenderingServer.viewport_set_measure_render_time(j.get_viewport().get_viewport_rid(), true); j.ui.modo_prueba(true); sigue()
func sigue() -> void:
	if i >= 0: res.append(cuenta())
	i += 1; t = 0.0; ms.clear(); gpu = 0.0; cpu = 0.0
	if i >= TANDAS.size(): j.pon_zombis(antes); RenderingServer.viewport_set_measure_render_time(j.get_viewport().get_viewport_rid(), false); j.ui.modo_prueba(false); j.fin_prueba(res); return
	j.pon_zombis(TANDAS[i])
func cuenta() -> Dictionary:
	ms.sort(); var s := 0.0; var p := 0.0; if ms.is_empty(): ms.append(1000.0)
	var q := maxi(1, ms.size() / 100)
	for x in ms: s += x
	for k in q: p += ms[ms.size() - 1 - k]
	return {"n": TANDAS[i], "fps": ms.size() * 1000.0 / maxf(s, 1.0), "peor": 1000.0 * q / maxf(p, .1), "gpu": gpu / ms.size(), "cpu": cpu / ms.size()}
func paso(dt: float) -> void:
	t += dt; tot += dt; var v := j.get_viewport().get_viewport_rid()
	if t > 1.5: ms.append(dt * 1000.0); gpu += RenderingServer.viewport_get_measured_render_time_gpu(v); cpu += RenderingServer.viewport_get_measured_render_time_cpu(v) + RenderingServer.get_frame_setup_time_cpu()
	j.ui.avance_prueba(TANDAS[i], (i + minf(t / DUR, 1.0)) / TANDAS.size()); var z := lerpf(33.0, -34.0, smoothstep(0.0, 1.0, t / DUR)); j.pos = Vector2(0.0, z - 7.0)
	if t >= DUR: sigue()
func camara(c: Camera3D) -> void:
	var u := clampf(t / DUR, 0, 1); var z := lerpf(36.0, -30.0, smoothstep(0.0, 1.0, u)); c.position = Vector3(sin(u * 7.0) * 1.1, 2.3 + .7 * sin(u * 5.0), z); c.look_at(Vector3(sin(u * 4.0 + 1.0) * 2.0, 1.1, z - 9.0)); j.yo.visible = false
