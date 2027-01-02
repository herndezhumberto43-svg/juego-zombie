class_name Calidad extends RefCounted
# Calidad de imagen. En "auto" mide la velocidad y sube o baja un escalón; los escalones solo cambian cosas que no
# obligan a la tarjeta gráfica a preparar programas nuevos (eso se sentiría como un tirón).
# alto de la imagen 3D, distancia de sombras, detalle de mallas (más = menos detalle)
const ESCALONES := [[480, 14.0, 7.0], [560, 18.0, 5.5], [640, 22.0, 4.5], [720, 26.0, 3.5], [860, 30.0, 2.8], [1080, 38.0, 1.8]]
const ALCANCE := [.7, .78, .86, .93, 1.0, 1.0] # hasta dónde se ven los detalles
const FIJA := {"baja": 1, "media": 3, "alta": 5}
const INICIO := 2
var j: Node3D; var nivel := INICIO; var techo := ESCALONES.size() - 1; var s := 0.0; var n := 0; var malas := 0; var buenas := 0; var espera := 3.0
func _init(juego: Node3D) -> void: j = juego
func prepara() -> void: # lo que se decide una sola vez, antes de dibujar nada
	var vp: Viewport = j.get_viewport(); var simple: bool = j.calidad == "baja" or j.seguro; vp.msaa_3d = Viewport.MSAA_DISABLED if simple else Viewport.MSAA_2X; j.amb.glow_enabled = not simple
	j.sol.directional_shadow_mode = DirectionalLight3D.SHADOW_ORTHOGONAL; j.sol.shadow_enabled = not j.alcan.abajo; RenderingServer.directional_shadow_atlas_set_size(1024 if simple else 2048, true)
func aplica() -> void:
	prepara(); if j.calidad != "auto": nivel = FIJA[j.calidad]
	elif j.seguro: nivel = 0
	pon()
func pon() -> void:
	var e: Array = ESCALONES[nivel]; var vp: Viewport = j.get_viewport(); vp.scaling_3d_scale = clampf(e[0] / maxf(DisplayServer.window_get_size().y, 1.0), .2, 1.0); j.sol.directional_shadow_max_distance = e[1] if j.sombras else .5; j.get_tree().root.mesh_lod_threshold = e[2]; for o in [j.ciudad, j.maleza, j.afuera.Z, j.afuera.C, j.afuera.Q, j.afuera.H]: o.alcance = ALCANCE[nivel]
	s = 0.0; n = 0; espera = 1.0
func mide(dt: float) -> void: # cada 2 segundos decide
	if j.calidad != "auto" or j.prueba: return
	if espera > 0.0: espera -= dt; return
	s += dt; n += 1; if s < 2.0: return
	var fps := n / s; s = 0.0; n = 0
	if fps < 31.0:
		malas += 1; buenas = 0
		if (malas >= 2 or fps < 22.0) and nivel > 0: techo = maxi(0, nivel - 1); nivel = techo; malas = 0; pon(); j.guarda_ajustes()
	elif fps > 48.0:
		buenas += 1; malas = 0
		if buenas >= 30 and nivel == techo: techo = mini(techo + 1, ESCALONES.size() - 1); buenas = 4 # un minuto sobrada: se vuelve a intentar
		if buenas >= 4 and nivel < techo: nivel += 1; buenas = 0; pon(); j.guarda_ajustes()
	else: malas = 0; buenas = 0
