class_name Portada
# Pantalla de inicio: el menú a la izquierda y, a la derecha, tu personaje de frente en el lugar donde te quedaste. El juego espera.
static var directo := false # después de "Partida nueva" se entra jugando
var ui: Hud; var p: Panel; var menu := Control.new(); var abierta := false; var t := 0.0; var foco := Vector3.ZERO; var az := 0.0; var lejos := 3.5; var alto := .06; var lado := .6; var antes := {}; var con_auto := false; var tw: Tween; var luz := OmniLight3D.new()
func arma(h: Hud) -> void:
	ui = h; luz.light_color = Color(1, .93, .84); luz.omni_range = 7.0; luz.omni_attenuation = .8; luz.shadow_enabled = false; luz.light_specular = .2; luz.visible = false; ui.j.add_child(luz); p = ui.caja(100, 100); p.add_theme_stylebox_override("panel", StyleBoxEmpty.new()); p.set_meta("limpia", true)
	var g := Gradient.new(); g.set_color(0, Color(.024, .027, .035, .9)); g.set_color(1, Color(.024, .027, .035, 0.0)); g.add_point(.38, Color(.024, .027, .035, .62)); var gt := GradientTexture2D.new(); gt.gradient = g; gt.width = 256; gt.height = 4
	var f := TextureRect.new(); f.texture = gt; f.expand_mode = TextureRect.EXPAND_IGNORE_SIZE; f.set_anchors_preset(Control.PRESET_FULL_RECT); f.mouse_filter = Control.MOUSE_FILTER_IGNORE; p.add_child(f); menu.mouse_filter = Control.MOUSE_FILTER_IGNORE; p.add_child(menu)
func acomoda(iz: float) -> void: p.position = Vector2.ZERO; p.size = ui.raiz.size; menu.position.x = maxf(64.0, iz + 30.0); if abierta: _menu()
func abre() -> void:
	var j := ui.j; var yo: Jugador = j.yo; abierta = true; j.pausado = true; t = 0.0; ui.suelta_todo(); ui.oculta(true); con_auto = yo.auto != null or j.guardado.en_auto != ""
	antes = {"rumbo": yo.rumbo}; for n: Node3D in _otros(): antes[n] = n.visible; n.visible = false
	_menu(); menu.modulate.a = 1.0; p.visible = true; p.scale = Vector2.ONE; p.modulate.a = 1.0; p.set_meta("abierta", true); encuadra(); paso(0.0); print("PORTADA ", (_principal().get_global_rect().get_center() * Vector2(DisplayServer.window_get_size()) / ui.raiz.size).round())
func _otros() -> Array: var j := ui.j; return [j.zombies, j.colonia.gente, j.saq, j.fauna, j.perro] # en la portada nada se mueve: los demás no salen congelados
func _principal() -> Interfaz.Boton:
	for c in menu.get_children(): if c is Interfaz.Boton and c.activo: return c
	return null
func _menu() -> void:
	var j := ui.j; ui.borra_botones(menu); var hay: bool = j.guardado.hay; var v := ui.raiz.size; var cu: bool = j.cuenta.hay(); var H := (446.0 if hay else 470.0) + (60.0 if cu else 0.0); var y := maxf(20.0, (v.y - H) * .5)
	ui.texto(menu, "Último", 0, y, 60, true); ui.texto(menu, "Refugio", 0, y + 58, 60, true); y += 142.0
	if hay: ui.texto(menu, "Día %d · %s · %s" % [j.tiempo.n_dia(), j.tiempo.reloj(), _donde()], 2, y, 17, false, Color(Interfaz.HUESO, .8)); y += 48.0
	else: ui.texto(menu, "Día 1 después del brote. Estás solo en una plaza abandonada. Despéjala y conviértela en tu refugio.", 2, y, 16, false, Color(Interfaz.HUESO, .8), 350); y += 84.0
	ui.boton(menu, "Continuar" if hay else "Jugar", Rect2(0, y, 320, 60), entra).activo = true; y += 72.0
	if not hay: ui.segmento(menu, Rect2(0, y, 320, 50), [["Hombre", "m"], ["Mujer", "f"]], func(): return j.yo.sexo, func(s): j.personaje(s)); y += 62.0
	for q: Array in ([["Partida nueva", _nueva]] if hay else []) + ([["Crear cuenta o entrar" if not j.cuenta.entro() else "Cuenta: %s" % j.cuenta.nombre, func(): ui.ajustes.abre(true, 3) if j.cuenta.entro() else ui.registro.abre("crea")]] if cu else []) + [["Ajustes", func(): ui.ajustes.abre(true)], ["Créditos", func(): ui.anima(ui.credi, true)]]: ui.boton(menu, q[0], Rect2(0, y, 320, 50), q[1]).sec = true; y += 60.0
func _donde() -> String: var j := ui.j; return "Alcantarilla" if j.alcan.abajo else j.afuera.nombre(Vector2(j.yo.p.x, j.yo.p.z))
func _nueva() -> void: ui.pregunta("¿Empezar de nuevo?", "Tu partida del día %d se guarda como respaldo. La puedes recuperar en Ajustes, en la pestaña Partida." % ui.j.tiempo.n_dia(), "Empezar", func(): ui.j.guardado.nueva())
func entra() -> void: # se apaga la pantalla, la cámara vuelve atrás del personaje y empieza el juego
	if not abierta or ui.tapado: return
	await ui.telon(); cierra(); ui.sube_telon(); ui.j.guardado.saluda()
func cierra() -> void:
	var yo: Jugador = ui.j.yo; abierta = false; yo.rumbo = antes.rumbo; for n: Node3D in _otros(): n.visible = antes.get(n, true)
	luz.visible = false; p.visible = false; p.set_meta("abierta", false); ui.oculta(false); ui.j.cam.fov = 62.0; ui.j.pausado = false; ui.oscurece(); print("JUGANDO")
# con otra ventana encima, el menú se aparta para que no se encimen los textos
func aparta(si: bool) -> void:
	if tw: tw.kill()
	tw = ui.create_tween(); tw.set_trans(Tween.TRANS_QUINT).set_ease(Tween.EASE_OUT).tween_property(menu, "modulate:a", 0.0 if si else 1.0, .15 if si else .22)
# ---------------------------------------------------------------- la toma
func encuadra() -> void: # busca por dónde cabe la cámara, con el sol de lado y algo que ver atrás
	var j := ui.j; var M: Mundo = j.mundo; var yo: Jugador = j.yo; var a: Autos.Auto = yo.auto
	if j.guardado.en_auto != "": for q: Autos.Auto in j.autos.L: if q.k == j.guardado.en_auto: a = q; break
	foco = (a.p if a else yo.p) + Vector3(0, 1.0 if con_auto else 1.4, 0); var lo := 7.4 if con_auto else 2.25; var de := 3.0 if con_auto else .3; var mejor := -1e9; var sol := Vector2(j.sol.global_basis.z.x, j.sol.global_basis.z.z).normalized()
	for i in 24:
		var b := i * TAU / 24.0; var d := Vector3(sin(b), 0, cos(b)); var r := Vector3(d.z, 0, -d.x); var l := minf(lo, M.rayo(foco + d * de, d, lo) + de - .25); if l < 1.2: continue
		var s := minf(.17 * l, M.rayo(foco + d * l, -r, 1.6) - .25); if s < 0.0: continue
		var n := l * 2.0 + s * 3.0 + minf(M.rayo(foco - d * de, -d, 60.0), 60.0) * .03 + (.9 - absf(Vector2(d.x, d.z).dot(sol) - .55)) * .9; if M.afuera and not Mundo.es_ciudad(Vector2(foco.x, foco.z)): n -= maxf(0.0, M.base(Vector2(foco.x + d.x * l, foco.z + d.z * l)) - foco.y + 1.0) * 4.0
		if n > mejor: mejor = n; az = b; lejos = l; lado = s
	if not con_auto: yo.rumbo = az - .32
func paso(dt: float) -> void:
	var j := ui.j; var yo: Jugador = j.yo; t += dt; var b := az + sin(t * .14) * .05; var d := Vector3(sin(b), 0, cos(b)); var l := lejos - .08 + sin(t * .11) * .06; var c := foco + d * l + Vector3(d.z, 0, -d.x) * -lado; c.y = maxf(foco.y + alto, j.mundo.base(Vector2(c.x, c.z), foco.y) + .35)
	j.cam.position = c; j.cam.basis = Basis.looking_at(-d + Vector3(0, -.03, 0)); j.cam.fov = 36.0 if not con_auto else 42.0
	luz.visible = true; luz.position = c + Vector3(-d.z, 0, d.x) * .9 + Vector3(0, .7, 0); luz.light_energy = lerpf(1.5, .7, j.tiempo.dia) * (3.0 if con_auto else 1.0) # una luz suave para que se le vea la cara, aunque esté a contraluz o de noche
	yo.visible = not con_auto; if yo.visible: yo.dibuja(dt)
	j.cosas.paso(yo.p); j.afuera.paso(yo.p, j.cam.global_transform, 62.0); if maxf(absf(yo.p.x), absf(yo.p.z)) < 640.0 and not j.alcan.abajo: j.ciudad.paso(yo.p); j.maleza.paso(yo.p)
	if dt > 0.0: j.ambiente.paso(dt); j.efec.paso(dt)
	Paleta.una.sube(); Esqueleto.sube(); j.ciudad.arde(j.cuadro)
