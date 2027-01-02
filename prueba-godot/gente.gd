class_name Gente extends Node3D
# Los vecinos del refugio: quiénes son, qué dicen, qué hacen a cada hora y cómo caminan.
const LISTA := [
	{"id": "raul", "n": "Raúl", "r": "exmilitar", "job": "guardia", "cuerpo": "n1", "dia": 3, "edad": 47, "radio": "Aquí Raúl, exmilitar. Estoy atrincherado {w}. Se me acaba la munición…", "une": "Raúl: \"Gracias. Yo vigilo la entrada; tú no bajes la guardia.\"", "ayuda": "traigo más munición cuando salgo a buscar",
		"cuento": ["Raúl: \"Veinte años en el ejército. Me retiré hace dos… pensé que ya había visto lo peor.\"", "Raúl: \"Cuando empezó, mi unidad intentó contener el brote en la base. Duramos tres días.\"", "Raúl: \"Mi hermano vivía en el norte de la ciudad. Algún día iré a buscarlo. Hoy no.\""],
		"dice": ["Raúl: \"De noche se oyen más. Si vienen en grupo, apunta a la cabeza.\"", "Raúl: \"Los de la base eran soldados. Aguantan más tiros, ten cuidado allá.\""]},
	{"id": "ana", "n": "Ana", "r": "médica", "f": true, "job": "medica", "cuerpo": "n3", "dia": 5, "edad": 34, "radio": "¿Alguien me escucha? Soy Ana, soy médica. Estoy {w}, rodeada…", "une": "Ana: \"Si te muerden o te hieren, ven conmigo. Tengo vendas.\"", "ayuda": "conmigo los heridos se recuperan el doble de rápido",
		"cuento": ["Ana: \"Trabajaba en urgencias del hospital central. Turnos de treinta horas.\"", "Ana: \"Los primeros mordidos llegaron con fiebre. Nadie sabía qué era. Yo les tomé la temperatura…\"", "Ana: \"Me encerré en la farmacia dos semanas. Por eso sé qué medicinas sirven y cuáles no.\""],
		"dice": ["Ana: \"Duerme cuando puedas. El cansancio mata tanto como ellos.\"", "Ana: \"Si alguien vuelve herido, tráemelo.\""]},
	{"id": "lucia", "n": "Lucía", "r": "niña, 8 años", "f": true, "nino": true, "job": "nino", "cuerpo": "k1", "dia": 8, "edad": 8, "radio": "(voz de niña, llorando) …¿hola? Me llamo Lucía… estoy escondida {w}. Tengo miedo…", "une": "Lucía: \"¿Aquí no entran los monstruos? …Me quedo cerca de la fogata.\"", "ayuda": "levanto el ánimo de los demás",
		"cuento": ["Lucía: \"Me gusta dibujar. Dibujé la fogata y a todos. Tú eres el de la mochila.\"", "Lucía: \"Mi papá me dijo que me escondiera en el clóset y no saliera. Esperé mucho.\"", "Lucía: \"Ya no lloro de noche. Bueno… a veces. Ana dice que está bien llorar.\""],
		"dice": ["Lucía: \"Diego dice que tú eres el más valiente.\"", "Lucía: \"¿Cuándo va a volver todo a como era antes?\"", "Lucía: \"Ana me enseñó a poner vendas.\""]},
	{"id": "tomas", "n": "Tomás", "r": "carpintero", "job": "lena", "cuerpo": "h5", "dia": 10, "edad": 52, "radio": "Soy Tomás, carpintero. Estoy {w}. Si me sacan de aquí les corto toda la leña que quieran.", "une": "Tomás: \"Dame un hacha y no les faltará leña.\"", "ayuda": "reparo la cerca yo solo con la leña de la pila",
		"cuento": ["Tomás: \"Tenía un taller de muebles. Mesas, sillas, cunas… treinta años de oficio.\"", "Tomás: \"Atranqué mi taller con mis propias puertas. Aguantó un mes.\"", "Tomás: \"Mi esposa se fue antes de todo esto, por una enfermedad. Hoy casi me alegro de que no lo viera.\""],
		"dice": ["Tomás: \"Hay {p} de leña en la pila.\"", "Tomás: \"Esa cerca aguanta, pero hay que repararla después de cada ataque.\""]},
	{"id": "elena", "n": "Elena", "r": "agricultora", "f": true, "job": "cocina", "cuerpo": "h3", "dia": 13, "edad": 41, "radio": "Me llamo Elena. Tenía una granja… ahora estoy sola {w}. Sé cultivar y cocinar.", "une": "Elena: \"Con unas semillas armo un huerto. Comida no nos va a faltar.\"", "ayuda": "cocino para todos y a veces dejo latas en la mesa",
		"cuento": ["Elena: \"Teníamos maíz, frijol y unas gallinas al sur del río. Vida tranquila.\"", "Elena: \"Los infectados llegaron siguiendo la carretera. Escapé en la camioneta y se acabó la gasolina.\"", "Elena: \"Guardé semillas en los bolsillos. Mientras haya tierra, hay comida.\""],
		"dice": ["Elena: \"Cuando llueve se ponen raros. A veces corren, a veces se quedan quietos.\"", "Elena: \"Con más semillas podría plantar maíz.\""]},
	{"id": "diego", "n": "Diego", "r": "niño, 6 años", "nino": true, "job": "nino", "cuerpo": "k2", "dia": 16, "edad": 6, "radio": "(se oye a un niño) …mi mamá no regresó… estoy {w}…", "une": "Diego: \"¿Puedo dormir con Lucía? …¿tienen algo de comer?\"", "ayuda": "levanto el ánimo de los demás",
		"cuento": ["Diego: \"Tengo seis. Bueno, casi siete. ¿Aquí hay pastel en los cumpleaños?\"", "Diego: \"Mi mamá fue por agua y me dijo que contara hasta mil. Conté muchas veces.\"", "Diego: \"Cuando sea grande voy a ser como Raúl. O como tú.\""],
		"dice": ["Diego: \"¡Mira, junté piedras para la fogata!\"", "Diego: \"Tomás dice que cuando sea grande me enseña a usar el hacha.\"", "Diego: \"No me gusta la noche…\""]},
	{"id": "marcos", "n": "Marcos", "r": "mecánico", "job": "lena", "cuerpo": "n6", "dia": 19, "edad": 38, "radio": "Habla Marcos, mecánico. Estoy {w}. Si alguien tiene un refugio, sé arreglar lo que sea.", "une": "Marcos: \"Ese camión del ejército… a lo mejor lo hago andar algún día.\"", "ayuda": "refuerzo la cerca: los infectados la dañan menos",
		"cuento": ["Marcos: \"Taller mecánico en la avenida. Arreglaba de todo: autos, motos, bombas de agua.\"", "Marcos: \"Vi el embotellamiento desde la azotea. La gente dejaba los autos con el motor prendido.\"", "Marcos: \"Si consigo piezas, ese camión del ejército vuelve a andar. Y entonces podemos irnos lejos.\""],
		"dice": ["Marcos: \"Hay {p} de leña en la pila.\"", "Marcos: \"En la carretera hay una fila de autos que nunca salió. Algo útil habrá.\""]},
	{"id": "sofia", "n": "Sofía", "r": "exbombera", "f": true, "job": "guardia", "cuerpo": "f", "dia": 23, "edad": 36, "radio": "Aquí Sofía, era bombera. Estoy {w}. Puedo ayudar a defender un refugio.", "une": "Sofía: \"Me turno con Raúl en la guardia.\"", "ayuda": "cuido la fogata: la leña rinde más",
		"cuento": ["Sofía: \"Bombera doce años. Sé apagar incendios… y prender los que hagan falta.\"", "Sofía: \"Mi estación quedó junto al aeropuerto. Ayudamos a evacuar hasta que ya no hubo a quién.\"", "Sofía: \"Perdí a mi equipo en una noche. No pienso perder a este.\""],
		"dice": ["Sofía: \"Vi gente armada en las afueras. No todos los vivos son amigos.\"", "Sofía: \"Todo tranquilo en la cerca. Por ahora.\""]}]
class Que: # lo que está haciendo
	var k := ""; var p := Vector2.ZERO; var dur := 0.0; var t := 0.0; var en := false; var anda := 0.0; var mira := Vector2.ZERO; var banca = null; var carpa := -1; var arbol: Plaza.Arbol = null; var ya := false; var horda := false; var son := 0
class Uno:
	var d: Dictionary; var i := 0; var c: Vecino = null; var p := Vector2.ZERO; var y := 0.0; var ry := 0.0; var v := 0.0; var est := "espera"; var q: Que = null; var oculto := false; var carpa := -1; var herido := 0.0; var animo := 70.0; var cuento := 0; var aislado := false; var hasta := 0.0; var sale := false; var reja := Vector2.ZERO; var sale_t := 0.0
	var atora := 0.0; var ult := Vector2.ZERO; var rodeo := 0.0; var rodeo_d := 1.0; var tiro := 0.0; var ve: Zombies.Zombi = null; var noche := -1; var cercaron := false; var lleva := 0; var acum := 0.0; var pide := 0.0; var baja := Vector2.INF; var arriba := false; var clip := "quieto"; var alza := 0.0
	func nino() -> bool: return d.has("nino")
var j: Node3D; var K: Colonia; var L: Array[Uno] = []; var mallas := {}; var manchas := MultiMeshInstance3D.new(); var torre_y := 5.6
func _init(juego: Node3D, colonia: Colonia) -> void: j = juego; K = colonia
func prepara() -> void:
	var mm := MultiMesh.new(); mm.transform_format = MultiMesh.TRANSFORM_3D; mm.mesh = (j.zombies.sombras.multimesh as MultiMesh).mesh; mm.instance_count = 12; mm.visible_instance_count = 0; manchas.multimesh = mm; manchas.material_override = j.zombies.sombras.material_override; manchas.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; manchas.custom_aabb = j.zombies.sombras.custom_aabb; add_child(manchas)
static func de(id: String) -> Dictionary:
	for d in LISTA: if d.id == id: return d
	return {}
func nuevo(id: String, p: Vector2) -> Uno:
	var u := Uno.new(); u.d = de(id); u.i = L.size(); u.p = p; u.ult = p; u.y = j.mundo.piso(p, j.mundo.base(p) + .5); u.ry = randf() * TAU; u.pide = 1.0; L.append(u); return u
func quita(u: Uno) -> void:
	suelta_banca(u); L.erase(u); if u.c: u.c.queue_free(); u.c = null
func casa() -> Array: return L.filter(func(u: Uno): return u.est == "casa")
func hay(id: String, sano := false) -> Uno: # quien ya vive aquí
	for u in L: if u.d.id == id and u.est == "casa" and not (sano and (u.aislado or u.herido > j.tiempo.min_)): return u
	return null
func afuera() -> Array: return L.filter(func(u: Uno): return u.est == "fuera")
func suelta_banca(u: Uno) -> void: for b in K.plaza.asientos: if b.de == u: b.de = null
func banca(u: Uno) -> Variant:
	for b in K.plaza.asientos: if b.de == null or b.de == u: b.de = u; return b
	return null
func anima(u: Uno, n: float) -> void: u.animo = clampf(u.animo + n, 0.0, 100.0)
func anima_a_todos(n: float, ninos := 0.0) -> void: for u in casa(): anima(u, n + (ninos if u.nino() else 0.0))
# ---------------------------------------------------------------- el cuerpo: se carga solo cuando hace falta
func _malla(u: Uno) -> Mesh:
	var k: String = u.d.cuerpo; if k == "f" and j.yo.sexo == "f": k = "h3" # que no se parezca a ti
	return cuerpo(k)
func cuerpo(k: String) -> Mesh: # se lee solo, en segundo plano; null mientras no esté
	if mallas.has(k): return mallas[k] if mallas[k] is Mesh else null
	var r := "res://malla/p_%s.res" % k; var e := ResourceLoader.load_threaded_get_status(r)
	if e == ResourceLoader.THREAD_LOAD_LOADED: mallas[k] = ResourceLoader.load_threaded_get(r); return mallas[k]
	if e != ResourceLoader.THREAD_LOAD_IN_PROGRESS: ResourceLoader.load_threaded_request(r)
	return null
func olvida_cuerpos() -> void: for u in L: if u.c: u.c.queue_free(); u.c = null # al cambiar de personaje
func _dibuja(u: Uno, dt: float, dc: float) -> void:
	if u.oculto or dc > 140.0:
		if u.c: u.c.queue_free(); u.c = null
		return
	if u.c == null:
		var m := _malla(u); if m == null: return
		u.c = Vecino.new(); u.c.viste(m); add_child(u.c); u.c.a = u.clip if u.c.clips.has(u.clip) else "quieto"; u.c.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON
	var k := u.clip if u.v < .15 else "corre" if u.v > 2.5 else "anda"; if k != "apunta" or not "tira" in [u.c.a, u.c.b]: u.c.haz(k, .3)
	u.c.position = Vector3(u.p.x, u.y + u.alza, u.p.y); u.c.rotation.y = u.ry; u.c.vive(dt, u.v); u.c.manos(); u.c.escribe()
# ---------------------------------------------------------------- caminar
func _pasa(u: Uno, a: Vector2) -> Vector2: # para entrar o salir de la plaza con cerca: por la reja más cercana
	var O := K.plaza.o; var q := u.p - O; var w := a - O; var R := Plaza.R; var den := maxf(absf(q.x), absf(q.y)) < R; var den2 := maxf(absf(w.x), absf(w.y)) < R; if den == den2 or not K.cerca.has(true): return a
	var b: Plaza.Lado = null; var bd := 1e9
	for l in K.plaza.lados: var g := l.d * R; var s := q.distance_to(g) + g.distance_to(w); if s < bd: bd = s; b = l
	var al := absf(q.dot(b.s)); var de_ := -1.0 if den else 1.0; var ac := q.dot(b.d); var junto := al < 3.2 and absf(ac - R) < 7.0
	return O + b.d * (R + 3.4 * (-de_ if junto else de_))
func camina(u: Uno, a: Vector2, vel: float, dt: float, hasta := .5) -> bool: # devuelve si ya llegó
	if u.p.distance_to(a) < hasta: u.v = 0.0; return true
	var w := _pasa(u, a); var d := w - u.p; var quiere := atan2(d.x, d.y); if u.rodeo > 0.0: u.rodeo -= dt; quiere += u.rodeo_d
	u.ry += angle_difference(u.ry, quiere) * minf(1.0, dt * 6.0); var v := minf(vel, u.p.distance_to(a) * 2.0 + .25); var antes := u.p; var q := u.p + Vector2(sin(u.ry), cos(u.ry)) * v * dt
	for o in L: if o != u and not o.oculto and not o.arriba: var s := q - o.p; var l := s.length(); if l < .55: q += (s / l if l > .01 else Vector2.RIGHT.rotated(u.i)) * (.55 - l) * .5
	u.p = j.mundo.empuja(q, .33, u.y, .45); u.v = lerpf(u.v, minf(v, antes.distance_to(u.p) / maxf(dt, .001) + .2), minf(1.0, dt * 8.0)); u.atora += dt
	if u.atora > 1.0: if u.p.distance_to(u.ult) < .3 * vel: u.rodeo = 1.6; u.rodeo_d = (-1.0 if u.rodeo_d > 0.0 else 1.0) * 1.45
	if u.atora > 1.0: u.atora = 0.0; u.ult = u.p
	return false
func gira(u: Uno, an: float, dt: float) -> void: u.ry += angle_difference(u.ry, an) * minf(1.0, dt * 3.0)
func mira_a(u: Uno, q: Vector2, dt: float) -> void: gira(u, atan2(q.x - u.p.x, q.y - u.p.y), dt)
# ---------------------------------------------------------------- qué le toca hacer
func _que(k: String, p: Vector2, dur: float) -> Que: var q := Que.new(); q.k = k; q.p = p; q.dur = dur; return q
func _sentado(u: Uno, dur: float) -> Que:
	var b = banca(u); if b == null: return null
	var q := _que("sienta", b.pie, dur); q.banca = b; return q
func piensa(u: Uno, h: float) -> Que:
	var P := K.plaza; var O := P.o; var ad := not u.nino(); var job: String = u.d.job; var noche := (h >= 22.0 or h < 6.0) if ad else (h >= 21.0 or h < 7.5); suelta_banca(u); var libre := func(k: String) -> bool: return not L.any(func(o: Uno): return o != u and o.q != null and o.q.k == k)
	if job == "guardia" and K.obra.hecho.has("tower") and u.herido <= j.tiempo.min_ and libre.call("torre"): return _que("torre", O + Plaza.OBRA.tower + Vector2(0, 2.3), randf_range(90, 160))
	if K.horda and job == "guardia": var l: Plaza.Lado = P.lados.pick_random(); var q := _que("guardia", O + l.d * (Plaza.R - 5.0) + Vector2(randf_range(-4, 4), randf_range(-4, 4)), randf_range(20, 40)); q.mira = l.d; return q
	if u.herido > j.tiempo.min_: var q := _sentado(u, randf_range(40, 80)); if q: return q
	if (noche or K.horda) and job != "guardia":
		var t := u.carpa if u.carpa >= 0 and P.hay.has("carpa%d" % u.carpa) else -1
		if t < 0 and not ad: for i in 7: if P.hay.has("carpa%d" % i): t = i; break
		if t >= 0: var q := _que("duerme", P.puerta(t), 0.0); q.carpa = t; q.horda = K.horda; return q
		var q := _sentado(u, 9999.0); if q: return q
	if ad and K.fuego and K.lumbre < 180.0 and K.pila > 0 and libre.call("leña"): return _que("leña", O + Vector2(1.5, -.7), 4.0)
	if ad and u.carpa >= 0 and not P.hay.has("carpa%d" % u.carpa) and K.pila >= 2 and libre.call("carpa"): var q := _que("carpa", P.puerta(u.carpa), 18.0); q.carpa = u.carpa; return q
	if job == "lena" and K.pila < 12 and not noche:
		var sirve := func(a: Plaza.Arbol) -> bool: return a.p.distance_to(O) < 120.0 and not L.any(func(o: Uno): return o.q != null and o.q.arbol == a)
		var a := P.arbol(u.p, 50.0, sirve); if a == null: a = P.arbol(O, 120.0, sirve)
		if a: var q := _que("tala", a.p + (O - a.p).normalized() * 1.15, 22.0); q.arbol = a; return q
	if job == "guardia": var l: Plaza.Lado = P.lados.pick_random(); var q := _que("guardia", O + l.d * (Plaza.R - 3.0) + Vector2(randf_range(-3, 3), randf_range(-3, 3)), randf_range(15, 30)); q.mira = l.d; return q
	if job == "cocina" and randf() < .6:
		if P.hay.has("huerto") and randf() < .5: var q := _que("atiende", O + Plaza.HUERTO + Vector2(0, randf_range(-2, 2)), randf_range(20, 35)); q.mira = Vector2(1, 0); return q
		return _que("atiende", O + Vector2(-1.5, 1.25), randf_range(15, 25))
	if job == "medica" and randf() < .5: return _que("parado", O + Plaza.TABLA + Vector2(randf_range(-1, 1), 1.2), randf_range(20, 40))
	if job == "nino" and randf() < .55: return _que("juega", O + Vector2.from_angle(randf() * TAU) * randf_range(3.2, 9.0), randf_range(4, 9))
	if K.prendio: var q := _sentado(u, randf_range(25, 60)); if q: return q
	return _que("parado", O + Vector2.from_angle(randf() * TAU) * 6.0, randf_range(10, 20))
# los guardias disparan a los infectados que se acercan
func _dispara(u: Uno, dt: float) -> bool:
	u.tiro -= dt; var M: Mundo = j.mundo; var O := K.plaza.o; var alto := u.y + 1.5; var al := 58.0 if u.arriba else 32.0; var b: Zombies.Zombi = null; var bd := al
	for z: Zombies.Zombi in j.zombies.zs: var d := z.p.distance_to(u.p); if d < bd and z.p.distance_to(O) < Plaza.R + 40.0: bd = d; b = z
	u.ve = b; if b == null: return false
	if u.tiro <= 0.0:
		u.tiro = 2.2 if u.arriba else randf_range(1.1, 2.2) * (1.5 if u.animo < 30.0 else 1.0); var o := Vector3(u.p.x, alto, u.p.y); var a := Vector3(b.p.x, b.y + 1.25, b.p.y); var d := (a - o).normalized(); o += d * .6
		if not M.libre(o, a - d * .5): u.tiro = .5; return true
		var boca := o; if u.c: u.c.otra_vez("tira"); if u.c.toca_a != "": boca = (u.c.armas[u.c.toca_a] as Arma).boca()
		Sonidos.una.en("tiro-otro", o, 3.0, .92, 1.08, 170.0); Efectos.una.fogonazo(boca, d, randf_range(.35, .5)); Efectos.una.estela(boca, a); j.zombies.ruido(o, 50.0)
		if randf() < (.7 if u.arriba else .55): var cab := randf() < (.35 if u.arriba else .3); Efectos.una.sangra(a, d, cab); j.zombies.dana(b, (60.0 if randf() < .35 else 40.0) if u.arriba else randf_range(30, 40), cab, d)
	return true
# ---------------------------------------------------------------- cada cuadro
func paso(dt: float) -> Array: # devuelve los que andan cerca de las rejas
	var cam: Vector3 = j.cam.position; var C := Vector2(cam.x, cam.z); var cu: int = j.cuadro; var mm := manchas.multimesh; var n := 0; var cerca := []
	for u in L:
		u.acum += dt; var dc := u.p.distance_to(C); var cada := 1 if dc < 45.0 else 2 if dc < 100.0 else 6 if dc < 250.0 else 30
		if (cu + u.i) % cada == 0: var h := minf(u.acum, 1.0); u.acum = 0.0; _vive(u, h); _dibuja(u, h, dc)
		if u.oculto or u.arriba: continue
		if u.v > .1: cerca.append(u.p)
		if n < 12 and dc < 70.0: mm.set_instance_transform(n, Transform3D(Basis.from_scale(Vector3.ONE * (.75 if u.nino() else 1.0)), Vector3(u.p.x, u.y + .012, u.p.y))); n += 1
	mm.visible_instance_count = n; return cerca
func _vive(u: Uno, dt: float) -> void:
	var yo: Jugador = j.yo; var P := Vector2(yo.p.x, yo.p.z); var d := P.distance_to(u.p); var M: Mundo = j.mundo; var ni := u.nino(); var anda := 1.15 if ni else 1.4; var corre := 3.4 if ni else 4.1; u.clip = "quieto"; var va := false
	match u.est:
		"espera":
			if d < 50.0:
				mira_a(u, P, dt); u.clip = "saluda"; u.pide -= dt
				if u.pide <= 0.0 and d > 6.0: u.pide = randf_range(8, 13); j.aviso("%s: \"%s\"" % [u.d.n, "¡Aquí! ¡Ayuda, por favor!" if ni else "¡Aquí! ¡Ayúdenme!"], 2.6)
			if not u.cercaron and d < 90.0: u.cercaron = true; K.suelta_zombis(u.p, 3, 9.0, 16.0)
		"sigue":
			if d > 45.0: var b := P + Vector2(sin(yo.cy), cos(yo.cy)) * 4.0; if M.empuja(b, .35, yo.p.y).distance_to(b) < .01: u.p = b; u.y = M.piso(b, yo.p.y + .5)
			if d > 2.8: va = true; camina(u, P, corre if d > 7.0 else anda, dt, 2.5)
			else: mira_a(u, P, dt)
			if K.en_plaza(u.p, -3.0): K.llega(u)
		"fuera":
			if u.sale:
				va = true; u.sale_t += dt; if camina(u, K.plaza.o + (u.reja - K.plaza.o) * 1.4, anda * 1.3, dt, .9) or u.sale_t > 40.0: u.sale = false; u.oculto = true
			elif j.tiempo.min_ >= u.hasta: K.vuelve(u)
		"casa": va = _en_casa(u, dt, anda, corre, d, P)
	if not va: u.v = move_toward(u.v, 0.0, dt * 6.0)
	if not u.arriba: # sentado no está parado sobre la banca: los pies quedan en el suelo
		var bajo := u.baja != Vector2.INF or (u.q != null and u.q.k == "sienta" and u.q.en); u.y = lerpf(u.y, M.base(u.p) if bajo else M.piso(u.p, u.y + .45), 1.0 - exp(-14.0 * dt))
	if d < .65 and d > .01 and not u.oculto and not u.arriba and absf(yo.p.y - u.y) < 1.5 and yo.auto == null and (u.q == null or u.q.k != "sienta"): var s := (u.p - P) / d; u.p = M.empuja(P + s * .65, .33, u.y, .45) # se hacen a un lado para no estorbarte
func _en_casa(u: Uno, dt: float, anda: float, corre: float, d: float, P: Vector2) -> bool:
	if u.aislado: u.oculto = true; u.q = null; return false
	if u.baja != Vector2.INF: # se levanta de la banca antes de ir a otro lado
		u.p = u.p.move_toward(u.baja, dt * 1.5); u.alza = move_toward(u.alza, 0.0, dt); if u.p.distance_to(u.baja) < .02: u.baja = Vector2.INF
		return false
	if u.d.job == "guardia" and not u.oculto and u.v < 3.0 and _dispara(u, dt): u.clip = "apunta"; if u.ve: gira(u, atan2(u.ve.p.x - u.p.x, u.ve.p.y - u.p.y), dt * 3.0)
	if u.ve: u.ve = null; return false
	var h: float = j.tiempo.hora(); var no := int((h >= 21.0 or h < 7.5) if u.nino() else (h >= 22.0 or h < 6.0))
	if u.noche >= 0 and no != u.noche and u.q and not u.q.k in ["leña", "carpa", "carga"]: u.q.ya = true
	u.noche = no
	if u.q and u.q.ya: _deja(u)
	if u.q == null:
		if u.baja != Vector2.INF: return false
		u.q = piensa(u, h)
	var k := u.q; if u.oculto and k.k != "duerme": u.oculto = false
	if not k.en:
		var lejos := k.p.distance_to(u.p) > 25.0; if camina(u, k.p, corre * .7 if lejos and k.k != "juega" else anda, dt, .3 if k.k in ["tala", "sienta"] else .5): k.en = true
		k.anda += dt; if k.anda > 75.0: k.ya = true
		return true
	k.t += dt; var O := K.plaza.o
	match k.k:
		"duerme": u.oculto = true; if (not K.horda) if k.horda else (h >= 6.5 and h < 21.0): k.ya = true
		"sienta":
			u.clip = "sienta"; gira(u, k.banca.ry, dt * 2.0); u.p = u.p.move_toward(k.banca.p, dt * 1.5); u.alza = move_toward(u.alza, 0.0, dt); if k.t > k.dur or (k.dur > 9000.0 and h >= 6.0 and h < 21.0): k.ya = true
		"leña": u.clip = "atiende"; mira_a(u, O, dt); if k.t > k.dur: k.ya = true; if K.pila > 0: K.pon_pila(K.pila - 1); K.lumbre += Colonia.TRONCO
		"carpa":
			u.clip = "arma"; var c: Array = Plaza.CARPAS[k.carpa]; mira_a(u, O + Vector2(c[0], c[1]), dt); _golpes(u, k, .62, "martillo", d)
			if k.t > k.dur: k.ya = true; if K.pila >= 2 and not K.plaza.hay.has("carpa%d" % k.carpa): K.pon_pila(K.pila - 2); K.plaza.pon("carpa%d" % k.carpa, true); if d < 60.0: j.aviso("%s armó su tienda de campaña" % u.d.n)
		"tala":
			if k.arbol.caido: k.ya = true; return false
			u.clip = "tala"; mira_a(u, k.arbol.p, dt); _golpes(u, k, 1.333, "hachazo", d)
			if k.t > k.dur: K.plaza.tumba(k.arbol, u.p); u.lleva = 3; u.q = _que("carga", O + Plaza.PILA + Vector2(-1.5, .3), 1.0)
		"carga": if k.t > k.dur: k.ya = true; K.pon_pila(K.pila + u.lleva); u.lleva = 0
		"guardia": gira(u, atan2(k.mira.x, k.mira.y), dt); if k.t > k.dur: k.ya = true
		"torre":
			if not u.arriba: u.arriba = true; u.p = O + Plaza.OBRA.tower + Vector2(0, .3); u.y = j.mundo.base(u.p) + torre_y
			gira(u, atan2(u.p.x - O.x, u.p.y - O.y) + sin(k.t * .12) * 1.6, dt * .4); if k.t > k.dur: k.ya = true
		"atiende": u.clip = "atiende"; if k.mira != Vector2.ZERO: gira(u, atan2(k.mira.x, k.mira.y), dt)
		_: if d < 5.0: mira_a(u, P, dt)
	if k.k == "atiende" and k.mira == Vector2.ZERO: mira_a(u, O, dt)
	if k.k in ["atiende", "juega", "parado"] and k.t > k.dur: k.ya = true
	return false
func _deja(u: Uno) -> void: # termina lo que hacía
	var k := u.q; u.q = null; suelta_banca(u)
	if k.k == "sienta" and k.en: u.baja = k.banca.pie
	if u.arriba: u.arriba = false; u.p = k.p; u.y = j.mundo.base(u.p)
func _golpes(u: Uno, k: Que, cada: float, s: String, d: float) -> void: # el sonido cae con el golpe
	var n := floori((k.t + cada * .35) / cada); if n > k.son: k.son = n; if d < 60.0: Sonidos.una.en(s, Vector3(u.p.x, u.y + 1.1, u.p.y), 4.0)
