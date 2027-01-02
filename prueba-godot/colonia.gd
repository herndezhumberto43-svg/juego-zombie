class_name Colonia extends Node3D
# Las reglas del refugio: limpiar la plaza, la fogata, la cerca, la leña, la bodega, los rescates, las hordas y las decisiones. Mismos números que el juego original.
const DIA := 1440.0; const LENA := 15; const PRENDER := 3; const LADO := 5; const TRONCO := 240.0 # leña que puedes cargar, la de la primera fogata, la de cada lado de la cerca, y cuánto dura un leño
const SE_QUEDA := ["can", "water", "med", "cooked", "kit", "gasolina", "herram"] # esto no se guarda solo en la bodega al llegar
var j: Node3D; var plaza: Plaza; var gente: Gente; var obra: Obra
var etapa := 0; var lena := 0; var pila := 0; var lumbre := 0.0; var fuego := false; var prendio := false; var cerca := [false, false, false, false]; var vida := [100.0, 100.0, 100.0, 100.0]
var sigue := 0; var rescate := -1e9; var llegada := INF; var pendiente: Gente.Uno = null; var habla := {}; var mesa := {"can": 0, "water": 0, "med": 0, "ammo": 0}; var bodega := {}; var armero := []
var horda := false; var horda_en := -1.0; var horda_fin := 0.0; var evento_en := -1.0; var cambia := {}; var perdidos := []; var guiso := 0.0; var hora_ := -1; var dia_ := -1; var adentro := true; var minuto := -1.0
var luego_ := []; var t_rev := 0.0; var aviso_t := 0.0
func _init(juego: Node3D) -> void: j = juego
func prepara(d: Dictionary) -> void:
	plaza = Plaza.new(j); add_child(plaza); plaza.prepara(d); gente = Gente.new(j, self); add_child(gente); gente.prepara(); obra = Obra.new(j, self); llegada = _cuando(0); minuto = j.tiempo.min_; mundo_al_dia()
func nueva(n := 5) -> void: # partida nueva: hay algunos infectados entre los escombros
	for q: Vector2 in [Vector2(-16, -12), Vector2(14, -20), Vector2(22, 10), Vector2(-24, 22), Vector2(-30, -10)].slice(0, n):
		var p: Vector2 = j.mundo.empuja(plaza.o + q + Vector2(randf_range(-2, 2), randf_range(-2, 2)), .45, j.mundo.base(plaza.o + q)); var z: Zombies.Zombi = j.zombies.crea(p); z.fijo = true; z.sigue = false
# ---------------------------------------------------------------- lo que los demás preguntan
func en_plaza(p: Vector2, m := 0.0) -> bool: return absf(p.x - plaza.o.x) < Plaza.R + m and absf(p.y - plaza.o.y) < Plaza.R + m
func yo2() -> Vector2: return Vector2(j.yo.p.x, j.yo.p.z)
func aqui() -> bool: return en_plaza(yo2())
func cercado() -> bool: return cerca[0] and cerca[1] and cerca[2] and cerca[3]
func zombis() -> int:
	var n := 0; for z: Zombies.Zombi in j.zombies.zs: if en_plaza(z.p, -1.0): n += 1
	return n
func luego(s: float, f: Callable) -> void: luego_.append([s, f])
func escombros() -> int:
	var n := 0; for i in Plaza.ESCOMBROS.size(): if plaza.hay_escombro(i): n += 1
	return n
func horas(hasta: float) -> String: var h := maxi(1, ceili((hasta - j.tiempo.min_) / 60.0)); return "1 hora" if h == 1 else "%d horas" % h
static func donde(p: Vector2, o: Vector2) -> String:
	var d := p - o; return "en la ciudad, al " + (("este" if d.x > 0.0 else "oeste") if absf(d.x) > absf(d.y) else ("sur" if d.y > 0.0 else "norte")) + " de la plaza"
# ---------------------------------------------------------------- la bodega
func guardado(k: String) -> int: return bodega.get(k, 0)
func mete(k: String, n: int) -> void:
	bodega[k] = guardado(k) + n; if bodega[k] <= 0: bodega.erase(k)
func _al_llegar() -> void: # los materiales se guardan solos; la comida, el agua y lo demás se quedan contigo
	var w := 0.0; var yo: Jugador = j.yo
	for k: String in yo.bolsa.keys(): if not k in SE_QUEDA: w += Armas.peso(k) * yo.tengo(k); mete(k, yo.tengo(k)); yo.bolsa.erase(k)
	if w > 0.0: j.aviso("Guardaste los materiales que traías (%d) en la bodega del refugio." % maxi(1, floori(w)), 3.4); j.hud.sucio = true
func lo_basico() -> void: # lo que conviene traer al salir
	var yo: Jugador = j.yo; var B := {"can": 5, "water": 5, "med": 3, "cooked": 4, "kit": 1}
	for k: String in B: var n := mini(mini(B[k] - yo.tengo(k), guardado(k)), yo.cabe(k)); if n > 0: yo.pon(k, n); mete(k, -n)
func guarda_arma(k: String) -> void:
	var yo: Jugador = j.yo; if not yo.tuyas.has(k): return
	armero.append({"k": k, "d": roundf(yo.estado(k))}); yo.tuyas.erase(k); if yo.arma == k: yo.equipa("mano")
func saca_arma(k: String) -> void:
	for i in armero.size():
		if armero[i].k != k: continue
		var d: float = armero[i].d; armero.remove_at(i); var s: String = "" if j.yo.tuyas.has(k) else j.yo.sale(k); if s != "": guarda_arma(s)
		j.yo.da_arma(k, d, false); return
# ---------------------------------------------------------------- lo que se ve según el avance
func mundo_al_dia(ya := false) -> void:
	plaza.prende(fuego); plaza.pon("bancas", prendio); plaza.pila(pila)
	for i in 4: plaza.cerca(i, cerca[i])
	var n := gente.casa().size(); plaza.pon("provisiones", cercado() or n >= 2 or mesa.values().any(func(v): return v > 0)); plaza.en_la_mesa(mesa); plaza.pon("huerto", gente.hay("elena") != null); obra.al_dia()
	j.hud.sucio = true
func pon_pila(n: int) -> void: pila = maxi(0, n); plaza.pila(pila)
func marcas() -> Array: # lo que se señala en los mapas
	if pendiente == null: return []
	return [{"p": pendiente.p, "n": "Rescata a " + pendiente.d.n, "c": Color("ffd36a")}] if pendiente.est == "espera" else [{"p": plaza.o, "n": "Lleva a %s a la plaza" % pendiente.d.n, "c": Color("9fd39a")}]
func objetivo() -> Dictionary: # lo que dice la pantalla
	var t := "UN LUGAR SEGURO"; var L := []; var e := escombros()
	match etapa:
		0: var z := zombis(); L.append(["Elimina a los infectados de la plaza" + (" (%d)" % z if z else ""), z == 0]); L.append(["Retira los escombros (%d de 6)" % (6 - e), e == 0])
		1: L.append(["Tala árboles: leña %d de %d" % [mini(lena, PRENDER), PRENDER], lena >= PRENDER]); L.append(["Enciende la fogata en el centro", false])
		2: L.append(["Levanta la cerca: %d de 4 lados (%d de leña cada uno)" % [cerca.count(true), LADO], false])
		_: t = "ZONA SEGURA"; L.append(["Mantén la fogata encendida", fuego and lumbre >= 120.0])
	var A := []
	if horda: A.append("¡Una horda ataca la zona segura!")
	if etapa >= 2 and not fuego: A.append("La fogata se apagó: enciéndela otra vez (1 de leña)")
	elif fuego and lumbre < 120.0: A.append("La fogata se está apagando: échale leña")
	for i in 4: if cerca[i] and vida[i] < 70.0: A.append("Repara la cerca del lado %s (%d%%)" % [Plaza.NOMBRE[i], roundi(vida[i])])
	if mesa.values().any(func(v): return v > 0): L.append(["Hay provisiones en la mesa", null])
	for u in gente.afuera(): L.append(["%s salió a buscar recursos" % u.d.n, null])
	if pendiente: L.append([("Rescata a %s: está en el mapa" if pendiente.est == "espera" else "Lleva a %s a la plaza") % pendiente.d.n, null])
	return {"t": t, "L": L, "A": A, "lena": lena, "pila": pila, "h": ceili(lumbre / 60.0) if fuego else 0, "aqui": en_plaza(yo2(), 30.0)}
# ---------------------------------------------------------------- qué puedes hacer aquí: {t: letrero, tarea | ya: función | dice: aviso}
func que(p3: Vector3) -> Dictionary: # si hay alguien y también algo que usar, gana la persona solo si la tienes enfrente y cerca
	var p := Vector2(p3.x, p3.z); var f := -Vector2(sin(j.yo.cy), cos(j.yo.cy)); var u: Gente.Uno = null; var bn := INF; var de_frente := false
	for o in gente.L:
		if o.oculto or o.arriba or o.est == "fuera" or absf(o.y - p3.y) > 1.5: continue
		var l := o.p.distance_to(p); if l > 2.5: continue
		var an := absf(f.angle_to(o.p - p)) if l > .05 else 0.0; if l + an < bn: bn = l + an; u = o; de_frente = an < .5 and l < 1.8
	if u and (de_frente or u.est != "casa"): return _con(u)
	var c := cosa(p3); if c.is_empty(): c = obra.que(p3)
	return c if not c.is_empty() or u == null else _con(u)
func _con(u: Gente.Uno) -> Dictionary:
	if u.est == "espera": return {"t": "Hablar con " + u.d.n, "ya": rescata.bind(u)}
	if u.est == "sigue": return {"t": "%s te sigue" % u.d.n, "dice": "%s: \"Vamos, te sigo. Llévame a un lugar seguro.\"" % u.d.n}
	return {"t": "Hablar con %s (%s)" % [u.d.n, String(u.d.r).get_slice(",", 0)], "ya": platica.bind(u)}
func cosa(p3: Vector3) -> Dictionary:
	var p := Vector2(p3.x, p3.z); var P := plaza; var O := P.o
	if en_plaza(p, 8.0):
		var q := p - O
		if q.length() < 2.6 and etapa >= 1:
			if not fuego:
				var c := 1 if prendio else PRENDER
				return {"t": "Encender la fogata (%d de leña)" % c, "tarea": ["fuego", 3.0, "Encendiendo la fogata", O, _prende.bind(c)]} if lena >= c else {"t": "Necesitas %d de leña para la fogata" % c, "dice": "Tala árboles para conseguir leña (tienes %d)." % lena}
			if lena > 0 and lumbre < DIA - TRONCO: return {"t": "Echar leña a la fogata (+4 h)", "tarea": ["fuego", 1.2, "Echando leña", O, _echa]}
		if (pila > 0 or (prendio and lena > 0)) and Vector2(maxf(0.0, absf(q.x - Plaza.PILA.x) - .7), maxf(0.0, absf(q.y - Plaza.PILA.y - .55) - .7)).length() < 1.4:
			var m := menu_pila(); return {"t": "Pila de leña (%d)" % pila, "ya": func(): j.hud.charla.abre(menu_pila)} if m.opts.size() > 1 else {"t": m.opts[0].una, "ya": m.opts[0].act}
		if _en_mesa() and q.distance_to(Plaza.TABLA) < 2.4: return {"t": "Tomar provisiones (%s)" % que_hay(), "ya": _toma_mesa}
		for i in 4:
			if cerca[i] and vida[i] < 99.0 and _junto(q, i): return {"t": "Reparar la cerca del lado %s (%d%%, 1 de leña)" % [Plaza.NOMBRE[i], roundi(vida[i])], "tarea": ["arma", 4.0, "Reparando la cerca", O + Plaza.HACIA[i] * 200.0, _repara.bind(i)]} if lena >= 1 else {"t": "Cerca del lado %s al %d%%: necesitas 1 de leña" % [Plaza.NOMBRE[i], roundi(vida[i])], "dice": "Tala un árbol para conseguir leña y repararla."}
		for i in Plaza.ESCOMBROS.size():
			var e: Vector2 = Plaza.ESCOMBROS[i]; if plaza.hay_escombro(i) and Vector2(maxf(0.0, absf(e.x - q.x) - 1.75), maxf(0.0, absf(e.y - q.y) - 1.75)).length() < 1.1: return {"t": "Retirar escombros", "tarea": ["cava", 3.5, "Retirando escombros", O + e, _limpia.bind(i)]}
		if etapa >= 2: for i in 4:
			if not cerca[i] and _junto(q, i): return {"t": "Levantar la cerca del lado %s (%d de leña)" % [Plaza.NOMBRE[i], LADO], "tarea": ["arma", 6.0, "Levantando la cerca", O + Plaza.HACIA[i] * 200.0, _levanta.bind(i)]} if lena >= LADO else {"t": "Cerca del lado %s: necesitas %d de leña" % [Plaza.NOMBRE[i], LADO], "dice": "Tienes %d de leña. Tala árboles cerca de la plaza." % lena}
	var a := P.arbol(p, 2.3)
	if a and absf(p3.y - j.mundo.base(p)) < 1.0: return {"t": "Ya no puedes cargar más leña", "dice": "Llevas %d de leña: úsala o déjala en la pila." % lena} if lena >= LENA else {"t": "Talar el árbol (+3 de leña)", "tarea": ["tala", 2.75 if j.yo.tuyas.has("axe") or (aqui() and armero.any(func(w): return w.k == "axe")) else 5.5, "Talando", a.p, _tala.bind(a)]}
	return {}
func _junto(q: Vector2, i: int) -> bool: var d: Vector2 = Plaza.HACIA[i]; var al := absf(q.dot(d.orthogonal())); var ac := q.dot(d); return al < Plaza.R and ac > Plaza.R - 6.0 and ac < Plaza.R + 3.0
func letrero(yo: Jugador) -> String: return que(yo.p).get("t", "")
func usa(yo: Jugador) -> void:
	var q := que(yo.p)
	if q.is_empty() or yo.tarea or not yo.vivo or yo.p.y > yo.suelo + .05: return
	if q.has("ya"): yo.b_apunta = false; yo.b_corre = false; q.ya.call(); return
	if q.has("dice"): j.aviso(q.dice, 3.0); return
	var T := Jugador.Tarea.new(); var L: Array = q.tarea; T.k = L[0]; T.dur = L[1]; T.texto = L[2]; T.quieto = true; T.mira = L[3] - Vector2(yo.p.x, yo.p.z); T.fin = L[4]; yo.b_apunta = false; yo.b_corre = false; yo.postura(0); var g: Array = {"cava": [.3, .85, "escombro"], "arma": [.35, .62, "martillo"], "tala": [.45, .92, "hachazo"], "fuego": [.3, 9.0, "venda"]}[L[0]]; var s: float = g[0]
	while s < T.dur - .1: T.son.append([s, g[2]]); s += g[1]
	yo.tarea = T
# ---------------------------------------------------------------- trabajos
func _prende(c: int) -> void:
	lena -= c; fuego = true; lumbre = 3.0 * TRONCO if c == PRENDER else TRONCO; var una := not prendio; prendio = true; Sonidos.una.toca("fogata-prende", 2.0)
	if una: etapa = 2; j.aviso("La fogata está encendida. La plaza ya es una zona segura: aquí no aparecen infectados. Ahora levanta la cerca.", 6.0)
	else: j.aviso("Volviste a encender la fogata.")
	mundo_al_dia(); j.guardado.guarda()
func _echa() -> void:
	if lena < 1: return
	lena -= 1; lumbre += TRONCO; Sonidos.una.toca("fogata-prende", -2.0); j.aviso("La fogata tiene leña para %d horas" % ceili(lumbre / 60.0)); j.hud.sucio = true
func _repara(i: int) -> void:
	if lena < 1: return
	lena -= 1; vida[i] = 100.0; j.aviso("Cerca del lado %s reparada" % Plaza.NOMBRE[i]); j.hud.sucio = true
func _levanta(i: int) -> void:
	if lena < LADO or cerca[i]: return
	lena -= LADO; cerca[i] = true; vida[i] = 100.0; mundo_al_dia(); var n: int = cerca.count(true); _afuera(i)
	if n == 4:
		for z: Zombies.Zombi in j.zombies.zs: if en_plaza(z.p, -3.0): z.adentro = true # los que se quedaron encerrados
	if n == 4: etapa = 3; j.aviso("¡La cerca está completa! Los infectados ya no pueden entrar a la zona segura.", 6.0)
	else: j.aviso("Cerca del lado %s terminada (%d de 4)" % [Plaza.NOMBRE[i], n])
	j.guardado.guarda()
func _afuera(i: int) -> void: # que nadie quede metido en la cerca recién puesta
	var yo: Jugador = j.yo; var d: Vector2 = Plaza.HACIA[i]; var q := yo2() - plaza.o; var ac := q.dot(d); if absf(ac - Plaza.R) < 1.6 and absf(q.dot(d.orthogonal())) < Plaza.R + 1.0: q += d * (Plaza.R - 1.7 - ac); yo.p.x = plaza.o.x + q.x; yo.p.z = plaza.o.y + q.y
func _limpia(i: int) -> void:
	if not plaza.hay_escombro(i): return
	plaza.quita_escombro(i); Sonidos.una.toca("cae", 2.0); if lena < LENA: lena += 1; j.aviso("+1 de leña (llevas %d)" % lena)
	revisa(); j.hud.sucio = true
func _tala(a: Plaza.Arbol) -> void:
	if a.caido: return
	plaza.tumba(a, yo2()); j.misiones.ev("chop"); lena = mini(LENA, lena + 3); j.aviso("+3 de leña (llevas %d)" % lena); j.zombies.ruido(Vector3(a.p.x, 1, a.p.y), 40.0); revisa(); j.hud.sucio = true
func revisa() -> void: if etapa == 0 and escombros() == 0 and zombis() == 0: etapa = 1; j.aviso("Plaza despejada. Ahora consigue leña talando árboles y enciende la fogata.", 5.0); j.hud.sucio = true
func menu_pila() -> Dictionary:
	var L := []; var n := maxi(0, mini(pila, LENA - lena))
	var toma := func() -> Variant: var k := maxi(0, mini(pila, LENA - lena)); pon_pila(pila - k); lena += k; Sonidos.una.toca("toma", 4.0); j.aviso("Tomaste %d de leña. En la pila quedan %d." % [k, pila]); j.hud.sucio = true; return null
	var deja := func() -> Variant: var k := lena; pon_pila(pila + k); lena = 0; Sonidos.una.toca("toma", 4.0); j.aviso("Dejaste %d de leña. En la pila hay %d." % [k, pila]); j.hud.sucio = true; return null
	if n: L.append({"label": "Tomar %d de leña" % n, "una": "Tomar leña de la pila (%d)" % n, "cierra": true, "act": toma})
	if lena: L.append({"label": "Dejar mis %d de leña" % lena, "una": "Dejar tu leña en la pila (%d)" % lena, "cierra": true, "act": deja})
	if L.is_empty(): L.append({"label": "Ya no puedes cargar más leña", "una": "Ya no puedes cargar más leña", "cierra": true, "act": func() -> Variant: return null})
	return {"n": "Pila de leña", "r": "Hay %d · llevas %d de %d" % [pila, lena, LENA], "dice": "¿Qué quieres hacer?", "opts": L, "adios": "Cerrar"}
func _en_mesa() -> bool: return mesa.can + mesa.water + mesa.med + mesa.ammo > 0
func que_hay() -> String:
	var L: PackedStringArray = []
	if mesa.can: L.append("%d %s" % [mesa.can, "lata" if mesa.can == 1 else "latas"])
	if mesa.water: L.append("%d de agua" % mesa.water)
	if mesa.med: L.append("%d %s" % [mesa.med, "botiquín" if mesa.med == 1 else "botiquines"])
	if mesa.ammo: L.append("%d balas" % mesa.ammo)
	return ", ".join(L) if L.size() else "nada"
func _toma_mesa() -> void: # lo que no cabe en la mochila va a la bodega
	var yo: Jugador = j.yo; var t := que_hay(); var resto := false
	for k: String in ["can", "water", "med"]:
		var n := mini(mesa[k], yo.cabe(k)); if n: yo.pon(k, n)
		if mesa[k] > n: mete(k, mesa[k] - n); resto = true
		mesa[k] = 0
	balas(mesa.ammo); mesa.ammo = 0; plaza.en_la_mesa(mesa); Sonidos.una.toca("toma", 4.0); j.hud.sucio = true; j.aviso("Tomaste: " + t + (". Lo que no te cupo quedó en la bodega." if resto else ""), 3.2)
func balas(n: int) -> String: # balas para el arma de fuego que traes en la mano, o la primera que lleves
	if n <= 0: return ""
	var yo: Jugador = j.yo; var g := yo.arma; if Armas.golpea(g): g = ""; for k in yo.conmigo(): if not Armas.golpea(k): g = k; break
	if g == "": g = "pistol"
	n = Armas.balas(g, n); yo.balas[Armas.W[g].bala] += n; j.hud.sucio = true; return "%d %s" % [n, Armas.W[g].balas]
# ---------------------------------------------------------------- cada cuadro
func paso(dt: float) -> void:
	var m: float = j.tiempo.min_; var gm := clampf(m - minuto, 0.0, 3.0); minuto = m; var yo: Jugador = j.yo; var P := yo2()
	for i in range(luego_.size() - 1, -1, -1): luego_[i][0] -= dt; if luego_[i][0] <= 0.0: var f: Callable = luego_[i][1]; luego_.remove_at(i); f.call()
	if fuego:
		lumbre -= gm * (.75 if gente.hay("sofia") else 1.0)
		if lumbre <= 0.0: lumbre = 0.0; fuego = false; mundo_al_dia(); j.aviso("La fogata se apagó. La zona ya no es segura hasta que la vuelvas a encender.", 5.0)
	t_rev -= dt
	if t_rev <= 0.0: # dos veces por segundo alcanza
		t_rev = .5; revisa(); var a := aqui(); if a and not adentro and yo.vivo and yo.auto == null: _al_llegar()
		if yo.auto == null or not a: adentro = a
		if pendiente == null and m >= llegada and sigue < Gente.LISTA.size(): pide_ayuda()
		_horda(m, P); _cambia(m); _evento(m, P); var d := floori(m / DIA); if dia_ < 0: dia_ = d
		if d > dia_: dia_ = d; j.repone_dia()
		if j.hud.j: j.hud.objetivo(j.misiones.junta(objetivo()))
	var h := floori(m / 60.0); if hora_ >= 0 and h != hora_: _cada_hora(m)
	hora_ = h
	obra.paso(dt, gm); var C := gente.paso(dt); plaza.paso(dt, C)
# ---------------------------------------------------------------- rescates
func _cuando(i: int) -> float: return INF if i >= Gente.LISTA.size() else maxf((Gente.LISTA[i].dia - 1) * DIA + 480.0 + randi_range(0, 7) * 60.0, rescate + 2.0 * DIA)
func _lugar() -> Vector2: # libre, en la calle, lejos de la plaza y a la vista del cielo
	for i in 120:
		var p := plaza.o + Vector2.from_angle(randf() * TAU) * randf_range(170, 310); var y: float = j.mundo.base(p)
		if maxf(absf(p.x), absf(p.y)) < 370.0 and j.mundo.cuarto(p, y + .1) == null and j.mundo.empuja(p, 1.1, y).distance_to(p) < .01: return p
	return plaza.o + Vector2(0, 200)
func pide_ayuda() -> void:
	var p := _lugar(); var u := gente.nuevo(Gente.LISTA[sigue].id, p); pendiente = u; Sonidos.una.toca("radio", 2.0); j.aviso("RADIO · " + String(u.d.radio).replace("{w}", donde(p, plaza.o)), 7.0); j.hud.sucio = true
func suelta_zombis(p: Vector2, n: int, r0: float, r1: float) -> void:
	var k := 0
	for i in 30:
		if k >= n: return
		var q := p + Vector2.from_angle(randf() * TAU) * randf_range(r0, r1); var y: float = j.mundo.base(q); if j.mundo.cuarto(q, y + .1) or j.mundo.empuja(q, .5, y).distance_to(q) > .01: continue
		var z: Zombies.Zombi = j.zombies.crea(q); z.fijo = true; z.rumbo = atan2(p.x - q.x, p.y - q.y); k += 1
func rescata(u: Gente.Uno) -> void: u.est = "sigue"; Sonidos.una.toca("toma", 2.0); j.aviso("%s: \"¡Gracias! Te sigo, sácame de aquí.\"" % u.d.n, 3.5); j.hud.sucio = true
func llega(u: Gente.Uno) -> void:
	u.est = "casa"; u.q = null; pendiente = null; sigue += 1; rescate = j.tiempo.min_; llegada = _cuando(sigue)
	if not u.nino():
		var usan := gente.L.map(func(o): return o.carpa if o != u else -1)
		for i in Plaza.CARPAS.size(): if not i in usan: u.carpa = i; break
	j.misiones.gana(40, ""); j.aviso(u.d.une + " +40 Viales.", 5.0)
	if u.d.id == "raul":
		luego(5.3, func(): j.aviso("Raúl: \"Toma mi rifle de repuesto. Con esa pistola no vas a llegar lejos.\"" if not j.yo.tuyas.has("rifle") else "Raúl: \"Ya traes rifle. Toma: balas es lo que te va a faltar.\"", 4.0))
		luego(9.5, func(): j.yo.da_arma("rifle"))
	if not fuego: luego(5.2, func(): j.aviso("%s: \"Esta plaza todavía no es segura… necesitamos la fogata encendida.\"" % u.d.n, 4.0))
	mundo_al_dia(); j.guardado.guarda()
# ---------------------------------------------------------------- platicar
const PIDE := {"raul": ["Pedir munición", 120.0, "Raúl: \"Toma 30 balas. No las desperdicies.\""], "ana": ["Pedir que te cure", 120.0, "Ana: \"Quédate quieto… listo, te curé las heridas.\""], "elena": ["Pedir comida", 360.0, "Elena: \"Te guardé un plato de comida. Llévatelo.\""]}
static func humor(v: float) -> String: return "animado" if v >= 75.0 else "tranquilo" if v >= 45.0 else "desanimado" if v >= 25.0 else "muy mal"
func platica(u: Gente.Uno) -> void:
	j.misiones.ev("habla", u.d.n)
	if u.q and u.q.k != "sienta": u.q.ya = true
	var m: float = j.tiempo.min_; var dice: String = "%s: \"Me lastimé allá afuera… necesito descansar unas horas.\"" % u.d.n if u.herido > m else ("%s: \"%s\"" % [u.d.n, "Tengo miedo… ¿y si vienen otra vez?" if u.nino() else "No sé cuánto más vamos a aguantar así."]) if u.animo < 30.0 else String((u.d.dice as Array).pick_random()).replace("{p}", str(pila))
	j.hud.charla.abre(menu_de.bind(u, dice))
func menu_de(u: Gente.Uno, dice: String) -> Dictionary:
	var L := []; var m: float = j.tiempo.min_; var yo: Jugador = j.yo; var ni := u.nino(); var mal := u.herido > m; var id: String = u.d.id; var nom: String = u.d.n
	if PIDE.has(id):
		var w: float = habla.get(id, 0.0); var ya := w > m; var S: Array = PIDE[id]
		L.append({"label": S[0], "sub": "Está con una herida" if mal else "Vuelve en " + horas(w) if ya else "", "no": mal or ya, "act": _sirve.bind(u)})
	if not ni:
		var sin := u.animo < 25.0; var dos := gente.afuera().size() >= 2
		L.append({"label": "Mandar a buscar recursos", "sub": "Está con una herida" if mal else "No tiene ánimo para salir" if sin else "Ya hay dos afuera" if dos else "Regresa en 6 a 10 horas · puede volver con heridas", "no": mal or sin or dos or horda, "cierra": true, "act": _manda.bind(u)})
	var n := yo.hay("can"); L.append({"label": "Darle una lata de comida", "sub": ("Te queda 1" if n == 1 else "Te quedan %d" % n) + " · le levanta el ánimo" if n else "No tienes latas", "no": n == 0, "act": _regala.bind(u)})
	var C: Array = u.d.cuento; var fin := u.cuento >= C.size(); L.append({"label": "Su historia" if fin else "Seguir escuchando su historia" if u.cuento else "Conocer su historia", "sub": "Ya te lo contó todo" if fin else "%d de %d" % [u.cuento + 1, C.size()], "no": fin, "act": _cuenta.bind(u)})
	L.append({"label": "¿En qué nos ayudas?", "act": func() -> Variant: return "%s: \"%s.\"" % [nom, String(u.d.ayuda).left(1).to_upper() + String(u.d.ayuda).substr(1)]}); L.append({"label": "¿Cómo va todo?", "act": _informe.bind(u)})
	return {"n": nom, "r": u.d.r + ("" if ni else " · %d años" % u.d.edad) + " · ánimo: " + humor(u.animo) + (" · con heridas" if mal else ""), "dice": dice, "opts": L, "adios": "Hasta luego"}
func _sirve(u: Gente.Uno) -> Variant:
	var id: String = u.d.id; var yo: Jugador = j.yo; habla[id] = j.tiempo.min_ + PIDE[id][1] * (2.0 if u.animo < 30.0 else .75 if u.animo >= 75.0 else 1.0); j.hud.sucio = true
	match id:
		"raul": balas(30); Sonidos.una.toca("recarga", 4.0)
		"ana": yo.hp = 100.0; Sonidos.una.toca("venda", 4.0)
		"elena": recibe("can", 1); Sonidos.una.toca("toma", 4.0)
	return PIDE[id][2]
func recibe(k: String, n: int) -> void:
	var c := mini(n, j.yo.cabe(k)); if c > 0: j.yo.pon(k, c)
	if n > c: mete(k, n - c)
	j.hud.sucio = true
func _regala(u: Gente.Uno) -> Variant:
	if j.yo.gasta("can", 1) < 1: return null
	gente.anima(u, 20.0 if u.nino() else 15.0); Sonidos.una.toca("come", 2.0); j.hud.sucio = true; return "%s: \"%s\"" % [u.d.n, "¡Gracias! …¿Me puedo comer todo?" if u.nino() else "Gracias. Hacía días que no comía bien."]
func _cuenta(u: Gente.Uno) -> Variant: u.cuento += 1; gente.anima(u, 3.0); return u.d.cuento[u.cuento - 1]
func _informe(u: Gente.Uno) -> Variant:
	var L: PackedStringArray = ["Hay %d de leña en la pila" % pila]; var F: PackedStringArray = []; var A: PackedStringArray = []
	if fuego: L.append("la fogata aguanta %d h" % ceili(lumbre / 60.0))
	for i in 4: if cerca[i] and vida[i] < 60.0: F.append(Plaza.NOMBRE[i])
	for o in gente.afuera(): A.append(o.d.n)
	if F.size(): L.append("la cerca del lado %s está dañada" % " y ".join(F))
	if A.size(): L.append("%s %s a buscar cosas" % [" y ".join(A), "salieron" if A.size() > 1 else "salió"])
	return "%s: \"%s.\"" % [u.d.n, ", ".join(L)]
func _manda(u: Gente.Uno) -> Variant:
	u.est = "fuera"; u.sale = true; u.sale_t = 0.0; u.hasta = j.tiempo.min_ + randf_range(360, 600); gente.suelta_banca(u); u.q = null; var b := 1e9
	for l in plaza.lados: var g := plaza.o + l.d * Plaza.R; if g.distance_to(u.p) < b: b = g.distance_to(u.p); u.reja = g
	j.aviso("%s: \"Voy a ver qué encuentro. Vuelvo antes de que oscurezca… espero.\"" % u.d.n, 3.5); j.hud.sucio = true; return null
func vuelve(u: Gente.Uno) -> void:
	var m: float = j.tiempo.min_; var id: String = u.d.id; var k := 1.3 if u.animo >= 75.0 else .7 if u.animo < 35.0 else 1.0; u.est = "casa"; u.oculto = false; u.q = null; u.p = j.mundo.empuja(u.reja if u.reja != Vector2.ZERO else plaza.o + Vector2(0, 30), .4, 0.0); u.y = j.mundo.base(u.p); u.rodeo = 0.0
	var g := {"can": floori(randf_range(0, 3.99) * k) + (2 if id == "elena" else 0), "water": floori(randf_range(0, 2.99) * k), "med": 1 if randf() < (.7 if id == "ana" else .35) else 0, "ammo": roundi(randf_range(6, 36) * k * (1.6 if id in ["raul", "sofia"] else 1.0))}; for q: String in g: mesa[q] += g[q]
	var l := floori(randf_range(0, 3.99)); pila += l; var mord := cambia.is_empty() and randf() < .12; var mal := not mord and randf() < .15
	if mal: u.herido = m + (360.0 if gente.hay("ana") else 720.0); gente.anima(u, -10.0)
	var L: PackedStringArray = []
	if g.can: L.append("%d latas" % g.can if g.can > 1 else "1 lata")
	if g.water: L.append("%d de agua" % g.water)
	if g.med: L.append("1 botiquín")
	L.append("%d balas" % g.ammo); if l: L.append("%d de leña" % l)
	Sonidos.una.toca("radio", 2.0); j.aviso("RADIO · %s volvió a la zona segura%s con: %s. Está en la mesa de provisiones." % [u.d.n, " con una herida" if mal else "", ", ".join(L)], 5.5); gente.anima(u, 4.0); mundo_al_dia()
	if mord: luego(6.5, _mordida.bind(u))
# ---------------------------------------------------------------- cada hora del juego
func _cada_hora(m: float) -> void:
	var H := gente.casa(); var ninos := H.any(func(u): return u.nino())
	for u: Gente.Uno in H:
		var d := .5 if fuego else -1.5
		if horda: d -= 1.0
		if ninos and not u.nino(): d += .3
		if u.herido > m: d -= .4
		gente.anima(u, d * .3 if u.animo > 80.0 and d > 0.0 else d)
	if gente.hay("tomas", true) and pila > 0:
		var w := -1; for i in 4: if cerca[i] and vida[i] < 90.0 and (w < 0 or vida[i] < vida[w]): w = i
		if w >= 0: vida[w] = minf(100.0, vida[w] + 20.0); pon_pila(pila - 1)
	if gente.hay("elena", true) and m >= guiso: guiso = m + 720.0; gente.anima_a_todos(2.0); if randf() < .5: mesa.can += 1; mundo_al_dia()
# ---------------------------------------------------------------- decisiones difíciles
func _evento(m: float, P: Vector2) -> void:
	if evento_en < 0.0: evento_en = m + randf_range(1.1, 2.0) * DIA; return
	var h: float = j.tiempo.hora(); if m < evento_en or etapa < 2 or horda or h < 9.0 or h > 18.0 or P.distance_to(plaza.o) > Plaza.R + 20.0 or not j.yo.vivo or j.hud.ocupada() or j.yo.auto: return
	var n := gente.casa().size(); if n == 0: return
	evento_en = m + randf_range(1.1, 2.0) * DIA; var L := [] if cambia else ["extrano"]
	if n >= 2 and mesa.can == 0: L.append("comida"); L.append("comida")
	if L.is_empty(): return
	if L.pick_random() == "extrano": _extrano()
	else: _comida()
func _extrano() -> void:
	Sonidos.una.toca("radio", 2.0); var si: bool = await j.hud.charla.decide({"t": "Alguien desconocido en la cerca", "dice": "Un hombre herido golpea la cerca: \"¡Por favor, déjenme entrar! Me vienen siguiendo.\" Tiene el brazo envuelto en un trapo con sangre. Dice que se cortó con un vidrio… pero podría ser una mordida.", "pues": ["Si entra y está infectado, se convertirá dentro del refugio.", "Si no le abres, tu grupo lo verá irse solo."], "si": "DEJARLO ENTRAR", "no": "NO ABRIR"})
	if not si:
		gente.anima_a_todos(-5.0, -6.0); var n := gente.casa().filter(func(u): return u.nino()); j.aviso("%s: \"¿Por qué no lo dejaste entrar? …Se veía asustado.\"" % n[0].d.n if n.size() else "El desconocido se aleja cojeando. Nadie habla en un buen rato.", 5.0); return
	if randf() < .7: mesa.can += 2; mesa.ammo += 12; gente.anima_a_todos(6.0); mundo_al_dia(); j.aviso("Decía la verdad: era un corte. Antes de seguir su camino dejó 2 latas y 12 balas en la mesa. El grupo está orgulloso de ti.", 6.0)
	else: cambia = {"k": "extrano", "en": j.tiempo.min_ + randf_range(90, 200)}; j.aviso("El desconocido entra, da las gracias y se sienta junto a la fogata. No deja de sudar…", 5.0)
func _comida() -> void:
	var si: bool = await j.hud.charla.decide({"t": "Se acaba la comida", "dice": "Las provisiones del refugio están casi vacías. Esta noche no alcanza para que todos coman bien.", "pues": ["Tú comes menos: pasas mucha hambre, pero el grupo come completo.", "Racionar: todos comen menos y el ánimo baja."], "si": "YO COMO MENOS", "no": "RACIONAR A TODOS"})
	if si: j.yo.comida = maxf(0.0, j.yo.comida - 35.0); gente.anima_a_todos(8.0); j.aviso("Le diste tu parte al grupo. Tienes más hambre, pero te lo agradecen.", 5.0)
	else: gente.anima_a_todos(-7.0, -3.0); j.aviso("Todos comen un poco menos. Hay caras largas alrededor de la fogata.", 5.0)
func _mordida(u: Gente.Uno) -> void:
	if u.est != "casa" or cambia or not j.yo.vivo: return
	if j.hud.ocupada(): luego(3.0, _mordida.bind(u)); return
	var n: String = u.d.n; var si: bool = await j.hud.charla.decide({"t": "%s volvió con una herida" % n, "dice": "%s trae una herida en la pierna. \"Fue un alambre de púas, lo juro.\" Nadie más lo vio pasar." % n, "pues": ["Aislar: pasa la noche a solas en su tienda, lejos del grupo.", "Confiar: se queda con todos, como siempre."], "si": "AISLAR", "no": "CONFIAR"})
	var m: float = j.tiempo.min_; u.herido = m + (420.0 if gente.hay("ana") else 600.0); cambia = {"k": "mordida", "id": u.d.id, "solo": si, "inf": randf() < .3, "en": m + randf_range(240, 420)}
	if si: u.aislado = true; gente.suelta_banca(u); gente.anima(u, -8.0); j.aviso("%s se encierra en su tienda sin decir nada." % n, 4.0)
	else: gente.anima(u, 6.0); j.aviso("%s: \"Gracias por confiar en mí.\"" % n, 4.0)
func _cambia(m: float) -> void:
	if cambia.is_empty() or m < cambia.en: return
	var c := cambia; cambia = {}
	if c.k == "extrano": _se_convierte(plaza.o + Vector2(randf_range(-3, 3), 3.4)); gente.anima_a_todos(-12.0); j.aviso("¡El desconocido se convirtió junto a la fogata! Estaba infectado.", 5.5); return
	var u := gente.hay(c.id); if u == null: return
	u.aislado = false; u.oculto = false; var n: String = u.d.n
	if not c.inf:
		u.herido = 0.0; gente.anima(u, -4.0 if c.solo else 8.0); if c.solo: gente.anima_a_todos(2.0)
		j.aviso("%s amaneció bien: solo era un rasguño.%s" % [n, " Te lo reprocha un poco, pero entiende." if c.solo else ""], 5.0); return
	var p := u.p; gente.quita(u); perdidos.append(c.id); _se_convierte(p)
	if not c.solo: for o: Gente.Uno in gente.casa(): if not o.nino(): o.herido = m + 600.0; gente.anima(o, -10.0); break
	gente.anima_a_todos(-15.0 if c.solo else -25.0, -5.0); j.aviso("%s tenía la infección y se convirtió en su tienda. Aislar salvó al grupo, pero duele." % n if c.solo else "¡%s se convirtió en medio del refugio! Tenía la infección." % n, 6.0); mundo_al_dia()
func _se_convierte(p: Vector2) -> void:
	var z: Zombies.Zombi = j.zombies.crea(j.mundo.empuja(p, .4, j.mundo.base(p))); z.adentro = true; z.fijo = true; z.sigue = true; j.zombies.ruido(Vector3(p.x, 1, p.y), 30.0); Sonidos.una.toca("radio", 2.0)
# ---------------------------------------------------------------- hordas de noche
func planea(m: float) -> void: horda_en = maxf(6.0, floori(m / DIA) + 2 + randi_range(0, 1)) * DIA + 1380.0 + randi_range(0, 179)
func _horda(m: float, P: Vector2) -> void:
	if etapa < 2 or gente.casa().is_empty(): return
	if horda_en < 0.0: planea(m)
	if not horda and m >= horda_en: _ataca(m, P)
	elif horda:
		var n := 0; for z: Zombies.Zombi in j.zombies.zs: if z.horda and z.p.distance_to(plaza.o) < 160.0: n += 1
		if (n == 0 and m > horda_en + 5.0) or m > horda_fin:
			horda = false; planea(m); j.misiones.gana(75, ""); j.aviso("La horda terminó: +75 Viales. Revisa la cerca y repárala con leña.", 4.5); j.hud.sucio = true
			for z: Zombies.Zombi in j.zombies.zs: z.horda = false
func _ataca(m: float, P: Vector2) -> void:
	var n := mini(18, 7 + floori((floori(m / DIA) + 1) / 4.0)); var A := gente.casa().filter(func(u): return not u.nino()); var G := A.filter(func(u): return u.d.job == "guardia"); var quien: String = G[0].d.n if G.size() else A[0].d.n if A.size() else ""
	if P.distance_to(plaza.o) < 230.0:
		var a := randi() % 4; var S := [a] if randf() < .5 else [a, (a + 1 + randi() % 3) % 4]; var k := 0
		for i in 120:
			if k >= n: break
			var d: Vector2 = Plaza.HACIA[S[i % S.size()]]; var q := plaza.o + d * randf_range(70, 100) + d.orthogonal() * randf_range(-35, 35); var y: float = j.mundo.base(q); if j.mundo.cuarto(q, y + .1) or j.mundo.empuja(q, .5, y).distance_to(q) > .01: continue
			var z: Zombies.Zombi = j.zombies.crea(q); z.horda = true; z.asalta = true; z.yaw = atan2(-d.x, -d.y); k += 1
		horda = true; horda_en = m; horda_fin = m + 300.0; Sonidos.una.toca("radio", 3.0); j.aviso("RADIO · %s\"¡Viene una horda por el %s! ¡Todos a la cerca!\"" % [quien + ": " if quien != "" else "", " y por el ".join(S.map(func(i): return Plaza.NOMBRE[i]))], 6.0)
		for u in gente.casa(): if u.q: u.q.ya = true
	else: # estás lejos: te lo cuentan por radio
		var R: PackedStringArray = []
		for i in 4:
			if not cerca[i]: continue
			vida[i] -= randf_range(15, 55) * (.55 if G.size() else 1.0) * n / 12.0 * obra.cerca(); if vida[i] <= 0.0: vida[i] = 0.0; cerca[i] = false; R.append(Plaza.NOMBRE[i])
		if R.size() and etapa > 2: etapa = 2
		pila -= mini(pila, randi_range(0, 3)); mundo_al_dia(); Sonidos.una.toca("radio", 3.0); j.aviso("RADIO · %s: \"Anoche nos atacó una horda. %s%s. Hay que reparar la cerca.\"" % [quien if quien != "" else "Alguien", "La guardia los contuvo" if G.size() else "Apenas los contuvimos", ", pero rompieron la cerca del lado " + " y ".join(R) if R.size() else ""], 7.0); planea(m)
func lado_de(p: Vector2) -> int:
	var b := 0; var bd := -1e9; for i in 4: var d := (p - plaza.o).dot(Plaza.HACIA[i]); if d > bd: bd = d; b = i
	return b
func golpea(p: Vector2, dt: float) -> bool: # un infectado le pega a la cerca; devuelve si sigue en pie
	var i := lado_de(p); if not cerca[i]: return false
	var a: float = vida[i]; vida[i] -= dt * .5 * obra.cerca() * (.7 if gente.hay("marcos") else 1.0)
	if a >= 50.0 and vida[i] < 50.0: j.aviso("¡La cerca del lado %s está cediendo!" % Plaza.NOMBRE[i], 3.0)
	if vida[i] > 0.0: return true
	vida[i] = 0.0; cerca[i] = false; if etapa > 2: etapa = 2
	mundo_al_dia(); Sonidos.una.en("choque", Vector3(p.x, 1, p.y), 6.0); j.aviso("¡Rompieron la cerca del lado %s! Detenlos y vuelve a levantarla (%d de leña)." % [Plaza.NOMBRE[i], LADO], 5.0); return false
# ---------------------------------------------------------------- dormir y despertar
func puede_dormir() -> bool: var h: float = j.tiempo.hora(); return (h >= 20.0 or h < 5.0) and not horda and not j.zombies.zs.any(func(z): return z.p.distance_to(yo2()) < 30.0)
func duerme() -> void:
	var yo: Jugador = j.yo; await j.hud.telon(); var h: float = j.tiempo.hora(); var mas := fposmod(7.0 - h, 24.0) * 60.0; j.tiempo.min_ += mas; yo.energia = 100.0; yo.hp = minf(100.0, yo.hp + 25.0); yo.comida = maxf(5.0, yo.comida - mas / 60.0 * 1.6); yo.agua = maxf(5.0, yo.agua - mas / 60.0 * 2.2)
	minuto = j.tiempo.min_; j.tiempo._pinta(true); j.hud.sube_telon(); j.aviso("Dormiste hasta las 7 de la mañana. Recuperaste tu energía.", 4.0); j.hud.sucio = true; j.guardado.guarda()
func despierta() -> void: # caíste: alguien te trajo; lo de la mochila se quedó allá
	var yo: Jugador = j.yo; await j.hud.telon(); if yo.bolsa.size(): j.cosas.tira(yo, yo.bolsa.duplicate())
	yo.bolsa = {}; j.tiempo.min_ += 360.0; minuto = j.tiempo.min_; yo.levanta(); yo.hp = 60.0; yo.inmune = 5.0; var q: Vector2 = j.mundo.empuja(plaza.o + Vector2(3, 8), .4, 0.0); yo.lleva_a(Vector3(q.x, j.mundo.piso(q, j.mundo.base(q) + .5), q.y)); yo.cy = 0.0; yo.rumbo = PI; adentro = true
	for z: Zombies.Zombi in j.zombies.zs.duplicate(): if z.p.distance_to(plaza.o) < 30.0: j.zombies.quita(z)
	await j.cerca(yo.p); j.tiempo._pinta(true); j.hud.sube_telon(); j.aviso("Despertaste en el refugio. Tus cosas se quedaron donde caíste.", 5.0); j.hud.sucio = true; j.guardado.guarda()
# ---------------------------------------------------------------- guardar y continuar
func guarda() -> Dictionary:
	var S := []; for u in gente.L: S.append([u.d.id, u.est, snappedf(u.p.x, .1), snappedf(u.p.y, .1), u.carpa, roundi(u.herido), roundi(u.animo), u.cuento, u.aislado, roundi(u.hasta), u.cercaron])
	var T := []; for a in plaza.arboles: if a.caido: T.append(a.i)
	var E := []; for i in Plaza.ESCOMBROS.size(): if not plaza.hay_escombro(i): E.append(i)
	var K := []; for i in Plaza.CARPAS.size(): if plaza.hay.has("carpa%d" % i): K.append(i)
	return {"etapa": etapa, "lena": lena, "pila": pila, "lumbre": snappedf(lumbre, .1), "fuego": fuego, "prendio": prendio, "cerca": cerca, "vida": vida, "sigue": sigue, "rescate": rescate, "llegada": llegada, "habla": habla, "mesa": mesa, "bodega": bodega, "armero": armero, "horda_en": horda_en, "evento_en": evento_en, "cambia": cambia, "perdidos": perdidos, "guiso": guiso, "gente": S, "talados": T, "limpios": E, "carpas": K, "obra": obra.guarda(), "horda": horda, "quedan": zombis() if etapa == 0 else 0}
func carga(d: Dictionary) -> void:
	for k: String in ["etapa", "lena", "pila", "lumbre", "fuego", "prendio", "cerca", "vida", "sigue", "rescate", "llegada", "habla", "mesa", "bodega", "armero", "horda_en", "evento_en", "cambia", "perdidos", "guiso"]: if d.has(k): set(k, d[k])
	if d.get("horda", false): planea(j.tiempo.min_)
	for i: int in d.get("limpios", []): if plaza.hay_escombro(i): plaza.quita_escombro(i)
	for i: int in d.get("carpas", []): plaza.pon("carpa%d" % i, true)
	for i: int in d.get("talados", []): if i < plaza.arboles.size(): plaza.tumba(plaza.arboles[i], Vector2.ZERO, true)
	plaza._tocones()
	while gente.L.size(): gente.quita(gente.L[0])
	pendiente = null
	for s: Array in d.get("gente", []):
		var u := gente.nuevo(s[0], Vector2(s[2], s[3])); u.est = s[1]; u.carpa = s[4]; u.herido = s[5]; u.animo = s[6]; u.cuento = s[7]; u.aislado = s[8]; u.hasta = s[9]; u.cercaron = s[10]
		if u.est == "fuera": u.oculto = true; u.reja = plaza.o + Plaza.HACIA[0] * Plaza.R
		elif u.est == "casa": u.p = j.mundo.empuja(u.p, .4, 0.0)
		else: pendiente = u; if u.est == "sigue": u.p = yo2() + Vector2(1.5, 1.5)
	if etapa == 0 and d.get("quedan", 0) > 0: nueva(d.quedan)
	obra.carga(d.get("obra", {})); minuto = j.tiempo.min_; hora_ = -1; adentro = aqui(); mundo_al_dia()
