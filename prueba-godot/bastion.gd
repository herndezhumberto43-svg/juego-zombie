class_name Bastion extends Node3D
# Los ocho sobrevivientes de El Bastión: dónde está cada quien, qué dice y qué ofrece.
const C := Vector2(-2375, 1394.33); const MEDIO := Vector2(50, 25) # el centro y hasta dónde llegan las murallas
const LISTA := [ # pasea: puntos entre los que camina; tono: para que no se confunda con alguien del refugio que usa el mismo cuerpo
	{"id": "aurelio", "n": "Don Aurelio", "r": "comerciante", "cuerpo": "h4", "en": Vector2(-12, 6)},
	{"id": "ines", "n": "Dra. Inés", "r": "médica", "cuerpo": "n3", "en": Vector2(10, 8), "tono": Vector3(1.06, 1.06, 1.1)},
	{"id": "bruno", "n": "Bruno", "r": "vigía", "cuerpo": "n4", "en": Vector2(-35, -18), "pasea": [Vector2(-35, -18), Vector2(-20, -19), Vector2(-38, -8)]},
	{"id": "chava", "n": "Chava", "r": "mecánico", "cuerpo": "n6", "en": Vector2(28, -8), "tono": Vector3(.82, .92, 1.08)},
	{"id": "carmen", "n": "Abuela Carmen", "r": "cocinera", "cuerpo": "h3", "en": Vector2(3, -4), "tono": Vector3(1.05, .93, 1.0)},
	{"id": "nico", "n": "Nico", "r": "niño, 10 años", "cuerpo": "k2", "alto": 1.12, "en": Vector2(-4, 9), "pasea": [Vector2(-4, 9), Vector2(4, 14), Vector2(-9, 15), Vector2(-2, 3)], "tono": Vector3(1.06, 1.0, .86)},
	{"id": "valeria", "n": "Valeria", "r": "exploradora", "cuerpo": "f", "en": Vector2(-22, 2), "pasea": [Vector2(-22, 2), Vector2(-28, 9), Vector2(-17, -6)], "tono": Vector3(.92, .9, .95)},
	{"id": "profe", "n": "El Profe", "r": "radioaficionado", "cuerpo": "h2", "en": Vector2(17, 13)}]
const HOLA := {
	"aurelio": ["Aquí todo tiene precio. Tráeme chatarra, cobre, lo que sea, y hacemos trato.", "Antes vendía telas en el centro. Ahora vendo esperanza… en latas."],
	"ines": ["Si tienes heridas, siéntate. Si no, no me hagas perder tiempo.", "Trabajé doce años en el Hospital Metropolitano. Nunca vi nada parecido."],
	"bruno": ["Desde la torre veo toda la avenida. Si viene una horda, te aviso.", "No te acerques mucho a la Gran Vía de noche. Se juntan."],
	"chava": ["¿Se te rompió algo? Con piezas te armo lo que quieras.", "Estos contenedores los traje yo, uno por uno, con una grúa que encontré."],
	"carmen": ["Siéntate, que hace días que no comes bien. Se te nota.", "Aquí nadie se va a la cama sin comer. Mientras yo viva."],
	"nico": ["¿Es cierto que vienes de afuera de la ciudad? ¿Hay árboles de verdad allá?", "Yo sé muchos secretos. Pregúntame."],
	"valeria": ["Conozco cada azotea de esta ciudad. Si quieres trabajo, tengo.", "No me gusta quedarme quieta. Quieta te muerden."],
	"profe": ["…aquí estación Bastión, ¿alguien escucha? …Ah, hola. Pasa, pasa.", "Daba física en la preparatoria. Ahora escucho la radio todo el día."]}
const SECRETOS := ["dicen que en la farmacia del Barrio Alto todavía hay medicinas en la trastienda.", "en la Comisaría del Distrito 4 dejaron casilleros con munición. Pero está llena de ellos.", "el Supermercado La Canasta tiene estantes que nadie ha vaciado del todo.", "en la Estación Central se oyen golpes por las noches. Algo quedó encerrado en los andenes.", "por las coladeras se baja a la alcantarilla. Allá abajo hay cosas que la gente escondió… y otras cosas.", "en el Motel El Descanso, en el Periférico, se quedó gente encerrada en los cuartos.", "la Catedral de San Gabriel sirvió de refugio la primera semana. Luego entraron.", "en la Torre Aurora hay oficinas con computadoras. Sirven para sacar piezas."]
const RADIO := ["Una señal repite coordenadas de la base militar. Nadie contesta.", "Hay gente en Bahía Serena. Se oyen pescadores por las mañanas.", "El ejército tenía un retén en la carretera del norte. Lo abandonaron.", "Alguien en San Isidro pide medicinas. No sé si siguen vivos."]
const META := 15 # los que pide Valeria
class Uno:
	var d: Dictionary; var i := 0; var c: Vecino = null; var p := Vector2.ZERO; var y := 0.0; var ry := 0.0; var v := 0.0; var va := 0; var pausa := 0.0; var clip := "quieto"; var saludo := 0.0; var atora := 0.0; var P: Array[Vector2] = []
var j: Node3D; var L: Array[Uno] = []; var manchas := MultiMeshInstance3D.new(); var puestos := false; var cerca := false
var vuelve := {}; var trabajo := 0; var desde := 0 # cuándo vuelve a atender cada quien; el trabajo de Valeria y cuántos llevabas al aceptarlo
func _init(juego: Node3D) -> void: j = juego
func prepara() -> void:
	var mm := MultiMesh.new(); mm.transform_format = MultiMesh.TRANSFORM_3D; mm.mesh = (j.zombies.sombras.multimesh as MultiMesh).mesh; mm.instance_count = LISTA.size(); mm.visible_instance_count = 0; manchas.multimesh = mm; manchas.material_override = j.zombies.sombras.material_override; manchas.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; manchas.custom_aabb = j.zombies.sombras.custom_aabb; add_child(manchas)
	for d in LISTA: var u := Uno.new(); u.d = d; u.i = L.size(); u.p = C + d.en; u.ry = atan2(-d.en.x, -d.en.y); L.append(u)
static func adentro(p: Vector2, m := 0.0) -> bool: return absf(p.x - C.x) < MEDIO.x + m and absf(p.y - C.y) < MEDIO.y + m
func _planta() -> void: # ya con las murallas y los muebles leídos: a cada quien, el lugar libre más cercano al suyo
	puestos = true
	for u in L:
		for q: Vector2 in u.d.get("pasea", [u.d.en]): u.P.append(j.misiones.sitio(C + q))
		u.p = u.P[0]; u.y = j.mundo.piso(u.p, j.mundo.base(u.p) + .6); u.pausa = randf_range(2.0, 9.0)
func paso(dt: float) -> void:
	var yo := Vector2(j.yo.p.x, j.yo.p.z); var D := yo.distance_to(C); var ya := D < 170.0 # con la neblina de la ciudad no se ven más lejos
	if ya != cerca:
		cerca = ya; manchas.visible = ya
		if not ya: for u in L: if u.c: u.c.queue_free(); u.c = null
	if not ya: return
	if not puestos:
		if D > 110.0 or j.ciudad.leyendo() + j.afuera.leyendo() > 0: return
		_planta()
	var n := 0; var mm := manchas.multimesh
	for u in L: _vive(u, dt, yo); _dibuja(u, dt, yo.distance_to(u.p)); mm.set_instance_transform(n, Transform3D(Basis(), Vector3(u.p.x, u.y + .012, u.p.y))); n += 1
	mm.visible_instance_count = n
func _gira(u: Uno, an: float, dt: float) -> void: u.ry += angle_difference(u.ry, an) * minf(1.0, dt * 3.5)
func _vive(u: Uno, dt: float, yo: Vector2) -> void:
	var d := yo - u.p; u.clip = "quieto"; u.saludo = maxf(0.0, u.saludo - dt)
	if d.length() < 6.0: # se detiene, te mira y, si hace rato que no te ve, saluda
		u.v = lerpf(u.v, 0.0, minf(1.0, dt * 8.0)); _gira(u, atan2(d.x, d.y), dt)
		if u.saludo <= 0.0 and u.d.id != "bruno": u.saludo = 90.0
		if u.saludo > 88.0: u.clip = "saluda"
		return
	if u.P.size() < 2: u.v = 0.0; _gira(u, atan2(C.x - u.p.x, C.y - u.p.y), dt); return
	if u.pausa > 0.0: u.pausa -= dt; u.v = lerpf(u.v, 0.0, minf(1.0, dt * 8.0)); return
	var w := u.P[u.va] - u.p; var ve := 1.15 if u.d.id != "nico" else 1.0
	if w.length() < .35: u.va = (u.va + 1) % u.P.size(); u.pausa = randf_range(6.0, 18.0); return
	_gira(u, atan2(w.x, w.y), dt); var q: Vector2 = j.mundo.empuja(u.p + Vector2(sin(u.ry), cos(u.ry)) * ve * dt, .33, u.y, .45); u.atora = u.atora + dt if q.distance_to(u.p) < ve * dt * .3 else 0.0; u.p = q; u.y = j.mundo.piso(q, u.y + .45); u.v = lerpf(u.v, ve, minf(1.0, dt * 6.0))
	if u.atora > 1.5: u.atora = 0.0; u.va = (u.va + 1) % u.P.size()
func _dibuja(u: Uno, dt: float, lejos: float) -> void:
	if u.c == null:
		var k: String = u.d.cuerpo; if k == "f" and j.yo.sexo == "f": k = "h3" # que no se parezca a ti
		var m: Mesh = j.colonia.gente.cuerpo(k); if m == null or Paleta.una.libres.size() < 4: return
		u.c = Vecino.new(); u.c.viste(m); add_child(u.c); u.c.a = "quieto"; u.c.t = randf() * 2.0; u.c.scale = Vector3.ONE * u.d.get("alto", 1.0); u.c.set_instance_shader_parameter("tinte", u.d.get("tono", Vector3.ONE))
	u.c.haz(u.clip if u.v < .15 else "anda", .3); u.c.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON if lejos < 30.0 else GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	u.c.position = Vector3(u.p.x, u.y, u.p.y); u.c.rotation.y = u.ry
	if lejos < 80.0: u.c.vive(dt, u.v / u.d.get("alto", 1.0)); u.c.manos(); u.c.escribe()
# ---------------------------------------------------------------- platicar
func quien(p: Vector3) -> Uno:
	if not puestos or not cerca: return null
	var b: Uno = null; var bd := 2.4
	for u in L: if u.c and absf(u.y - p.y) < 2.0: var d := u.p.distance_to(Vector2(p.x, p.z)); if d < bd: bd = d; b = u
	return b
func letrero(yo: Jugador) -> String: var u := quien(yo.p); return "" if u == null else "Hablar con %s (%s)" % [u.d.n, String(u.d.r).get_slice(",", 0)]
func usa(yo: Jugador) -> void:
	var u := quien(yo.p); if u == null or yo.tarea or not yo.vivo or yo.p.y > yo.suelo + .05: return
	yo.b_apunta = false; yo.b_corre = false; j.misiones.ev("habla", u.d.n); j.hud.charla.abre(menu_de.bind(u, dijo(u, HOLA[u.d.id].pick_random())))
func dijo(u: Uno, t: String) -> String: return "%s: \"%s\"" % [u.d.n, t]
func falta(id: String) -> float: return maxf(0.0, vuelve.get(id, 0.0) - j.tiempo.min_)
func junta() -> int: # todos los materiales que traes
	var n := 0
	for k: String in Lugares.CUANTO: n += j.yo.tengo(k)
	return n
func paga(n: int) -> bool: # cobra empezando por lo que más tienes
	if junta() < n: return false
	for i in n:
		var b := ""
		for k: String in Lugares.CUANTO: if j.yo.tengo(k) > 0 and (b == "" or j.yo.tengo(k) > j.yo.tengo(b)): b = k
		j.yo.pon(b, -1)
	j.hud.sucio = true; return true
func _cambio(L2: Array, u: Uno, t: String, cuesta: int, k: String, dice: String) -> void:
	var n := junta(); var lleno: bool = k != "" and j.yo.cabe(k) < 1 and n < 1
	L2.append({"label": t, "sub": "No te cabe nada más" if lleno else "Cuesta %d materiales de los que sean · traes %d" % [cuesta, n], "no": lleno or n < cuesta, "act": func() -> Variant:
		if not paga(cuesta): return dijo(u, "No te alcanza.")
		if k == "": j.yo.balas["pistol"] = int(j.yo.balas.get("pistol", 0)) + Armas.balas("pistol", 12)
		else: j.colonia.recibe(k, 1)
		j.hud.sucio = true; Sonidos.una.toca("recarga" if k == "" else "toma", 4.0); return dijo(u, dice)})
func menu_de(u: Uno, dice: String) -> Dictionary:
	var M := []; var id: String = u.d.id; var yo: Jugador = j.yo; var w := falta(id); var en: String = "Vuelve en " + j.colonia.horas(vuelve.get(id, 0.0))
	match id:
		"aurelio":
			_cambio(M, u, "Cambiar por una lata de comida", 3, "can", "Frijoles. Buenos frijoles. Trato hecho."); _cambio(M, u, "Cambiar por una botella de agua", 3, "water", "Agua hervida y filtrada. La mejor de El Bastión.")
			_cambio(M, u, "Cambiar por un botiquín", 7, "med", "Ese me costó caro. Úsalo bien."); _cambio(M, u, "Cambiar por 12 balas de pistola", 8, "", "Doce tiros. Cuéntalos.")
			var c := yo.tengo("can"); M.append({"label": "Venderle una lata por 2 de chatarra", "sub": "Traes %d" % c if c else "No traes latas", "no": c < 1, "act": func() -> Variant: yo.pon("can", -1); j.colonia.recibe("metal", 2); Sonidos.una.toca("toma", 4.0); return dijo(u, "Te doy dos de chatarra. No te quejes.")})
		"ines":
			var mal := yo.hp < 95.0; M.append({"label": "Que te cure", "sub": "Está descansando · " + en.to_lower() if w > 0.0 else "Te deja la salud al máximo" if mal else "No tienes heridas", "no": w > 0.0 or not mal, "act": func() -> Variant: yo.hp = 100.0; vuelve[id] = j.tiempo.min_ + 600.0; j.hud.sucio = true; Sonidos.una.toca("venda", 4.0); return dijo(u, "Listo. Y cuidado con las mordidas, ¿eh?")})
		"bruno":
			M.append({"label": "Pedirle munición", "sub": en if w > 0.0 else "Una vez al día", "no": w > 0.0, "act": func() -> Variant: yo.balas["pistol"] = int(yo.balas.get("pistol", 0)) + 8; vuelve[id] = j.tiempo.min_ + 1440.0; j.hud.sucio = true; Sonidos.una.toca("recarga", 4.0); return dijo(u, "Ocho balas. Si las tiras al aire, no te doy más.")})
			M.append({"label": "¿Qué has visto?", "act": func() -> Variant: var h: float = j.tiempo.hora(); return dijo(u, "De noche salen más. Por la Gran Vía pasa una manada cada rato. Quédate adentro." if h > 19.0 or h < 6.0 else "Hay un grupo en la Plaza Luminosa, junto a los anuncios. Y en la Estación Central se oyen golpes.")})
		"chava":
			_cambio(M, u, "Que te arme un kit de reparación", 6, "kit", "Ahí está. Con eso arreglas la cerca o lo que se te rompa.")
			M.append({"label": "¿Hay coches que sirvan?", "act": func() -> Variant: return dijo(u, "La mayoría están sin batería o quemados. Pero en las cajuelas la gente dejó de todo. Revísalas.")})
		"carmen":
			M.append({"label": "Pedirle un plato de comida", "sub": "Está cocinando · " + en.to_lower() if w > 0.0 else "Gratis · te quita el hambre", "no": w > 0.0, "act": func() -> Variant: yo.comida = 100.0; yo.agua = minf(100.0, yo.agua + 30.0); vuelve[id] = j.tiempo.min_ + 480.0; j.hud.sucio = true; Sonidos.una.toca("come", 2.0); return dijo(u, "Caldito de pollo… bueno, de lo que hubo. Cómetelo todo.")})
		"nico": M.append({"label": "Pedirle un secreto", "act": func() -> Variant: return dijo(u, "Oye, " + SECRETOS.pick_random())})
		"valeria":
			var van: int = yo.bajas - desde
			if trabajo == 0: M.append({"label": "Pedirle trabajo", "sub": "Eliminar a %d infectados" % META, "act": func() -> Variant: trabajo = 1; desde = yo.bajas; return dijo(u, "Limpia la zona: elimina a %d de esos y vuelve. Te pago bien." % META)})
			elif van < META: M.append({"label": "El trabajo", "sub": "Llevas %d de %d" % [maxi(0, van), META], "no": true})
			else: M.append({"label": "Cobrar el trabajo", "sub": "15 balas de pistola, un botiquín y 40 Viales", "act": func() -> Variant: trabajo = 0; yo.balas["pistol"] = int(yo.balas.get("pistol", 0)) + 15; j.colonia.recibe("med", 1); j.misiones.gana(40, ""); Sonidos.una.toca("recarga", 4.0); return dijo(u, "Buen trabajo. Toma, te lo ganaste. Cuando quieras, hay más.")})
		"profe":
			M.append({"label": "¿Qué se oye en la radio?", "act": func() -> Variant: return dijo(u, RADIO.pick_random())})
			M.append({"label": "Preguntar por la alcantarilla", "act": func() -> Variant: return dijo(u, "Las coladeras de las esquinas bajan a los colectores. Es un laberinto, pero conecta la ciudad entera. Lleva luz… y no hagas ruido.")})
	M.append({"label": "¿Qué es El Bastión?", "act": func() -> Variant: return dijo(u, "Es nuestra casa. Los grandes pusieron los contenedores para que no entren." if id == "nico" else "Lo levantamos entre todos con contenedores y coches. Aquí no entran. Puedes descansar cuando quieras.")})
	return {"n": u.d.n, "r": u.d.r, "dice": dice, "opts": M, "adios": "Hasta luego"}
func datos() -> Dictionary: return {"vuelve": vuelve, "trabajo": trabajo, "desde": desde}
func carga(d: Dictionary) -> void: vuelve = d.get("vuelve", {}); trabajo = d.get("trabajo", 0); desde = d.get("desde", 0)
