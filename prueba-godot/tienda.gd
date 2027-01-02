class_name Tienda extends RefCounted
# La tienda: Viales (la moneda del juego, solo se ganan jugando), ropa, armas, el perro y mejoras. Nada es al azar: cada cosa dice qué es y cuánto cuesta.
# u: se compra una vez · sel: se elige entre varias · acc: se pone y se quita · pide: necesita tener otra cosa. Lo demás se compra las veces que quieras.
const PEST := [["viales", "Viales"], ["ropa", "Ropa"], ["armas", "Armas"], ["perro", "Perro"], ["base", "Base"], ["carros", "Carros"], ["comodo", "Comodidad"], ["sumi", "Suministros"]]
const GANA := [["Entrar cada día", "50, y +10 por cada día seguido (hasta 120)"], ["Terminar misiones", "de 20 a 150, según la misión"], ["Rescatar a un sobreviviente", "40"], ["Aguantar una horda en el refugio", "75"], ["Cada 25 infectados eliminados", "10"]]
const PINTA := {"p_red": 0x8a1a14, "p_black": 0x141416, "p_army": 0x4b5236, "p_blue": 0x1f3a66}
static var COSAS: Array[Dictionary] = _lista()
static func _lista() -> Array[Dictionary]:
	var L: Array[Dictionary] = []; var F := {"u": true, "sel": "ropa"}; var A := {"u": true, "acc": true}; var S := {"u": true, "sel": "pintura"}; var R := {"u": true, "sel": "raza", "pide": "dog"}; var U := {"u": true}; var P := {"u": true, "pide": "dog"}
	for q: Array in [
		["normal", "ropa", "Ropa de siempre", "La ropa con la que empezó todo.", 0, F],
		["lenador", "ropa", "Leñador", "Camisa café y pantalón de trabajo.", 500, F],
		["granjero", "ropa", "Granjero", "Camisa verde y pantalón de trabajo.", 500, F],
		["harapos", "ropa", "Sobreviviente", "Ropa gastada de quien lleva meses afuera.", 500, F],
		["deportivo", "ropa", "Deportivo", "Rojo y pantalón oscuro.", 600, F],
		["estudiante", "ropa", "Estudiante", "Azul y mezclilla.", 600, F],
		["moto", "ropa", "Motociclista", "Toda negra.", 700, F],
		["mecanico", "ropa", "Mecánico", "Azul de taller de pies a cabeza.", 700, F],
		["vaquero", "ropa", "Vaquero", "Camisa de mezclilla clara.", 800, F],
		["policia", "ropa", "Policía", "Uniforme azul marino.", 900, F],
		["militar", "ropa", "Militar", "Uniforme verde olivo.", 1200, F],
		["acc_cap", "ropa", "Gorra", "Se pone encima de cualquier ropa.", 150, A],
		["acc_glasses", "ropa", "Lentes oscuros", "Se ponen con cualquier ropa.", 150, A],
		["acc_helmet", "ropa", "Casco", "Casco táctico para cualquier ropa.", 250, A],
		["acc_vest", "ropa", "Chaleco táctico", "Chaleco encima de cualquier ropa.", 300, A],
		["revolver", "armas", "Revólver", "Seis tiros que pegan fuerte. Usa balas de pistola.", 900, U],
		["bow", "armas", "Arco", "Silencioso y rápido de recargar. Usa flechas. Trae 10.", 1000, U],
		["crossbow", "armas", "Ballesta", "Casi no hace ruido y un tiro a la cabeza basta. Usa flechas. Trae 10.", 1500, U],
		["sniper", "armas", "Rifle de francotirador", "Muy preciso y de lejos, pero hace mucho ruido. 5 tiros, usa balas de rifle.", 2200, U],
		["axe", "armas", "Hacha", "Golpea fuerte y tala los árboles en la mitad del tiempo.", 700, U],
		["bat", "armas", "Bate con clavos", "Golpes rápidos cuerpo a cuerpo.", 500, U],
		["bolts", "armas", "10 flechas", "Para el arco y la ballesta.", 120, {}],
		["scope", "armas", "Mira telescópica", "Para el rifle y el francotirador: acerca más la vista y es más precisa al apuntar.", 600, U],
		["silencer", "armas", "Silenciador", "Para la pistola: casi no hace ruido ni destello.", 700, U],
		["skin0", "armas", "Pintura original", "Tus armas como vienen.", 0, S],
		["skin1", "armas", "Pintura camuflaje", "Verde militar para todas tus armas.", 300, S],
		["skin2", "armas", "Pintura negro mate", "Todas tus armas en negro.", 300, S],
		["skin3", "armas", "Pintura desierto", "Color arena para todas tus armas.", 300, S],
		["skin4", "armas", "Pintura cromada", "Metal brillante para todas tus armas.", 500, S],
		["dog", "perro", "Perro compañero", "Te sigue, ladra cuando hay infectados cerca y muerde a los que se acercan. No muere.", 2500, U],
		["criollo", "perro", "Raza: callejero", "Tu perro de siempre, fiel y valiente.", 0, R],
		["pastor", "perro", "Raza: pastor alemán", "Grande y de orejas paradas.", 800, R],
		["husky", "perro", "Raza: husky", "Gris y blanco, de cola esponjada.", 800, R],
		["xolo", "perro", "Raza: xoloitzcuintle", "El perro mexicano: delgado y oscuro.", 1000, R],
		["d_vest", "perro", "Chaleco para el perro", "Muerde más fuerte y no lo avientan.", 700, P],
		["d_nose", "perro", "Olfato entrenado", "Te marca en el mapa redondo los lugares sin revisar que están cerca.", 900, P],
		["d_bags", "perro", "Alforjas", "El perro carga cosas por ti: +20 de espacio en la mochila.", 600, P],
		["garden", "base", "Huerto grande", "En la plaza crecen verduras: una comida cada 8 horas (hasta 4).", 900, U],
		["bigtank", "base", "Tinaco grande", "Junta el doble de agua y guarda hasta 10 botellas. Si no tienes tinaco, lo trae.", 700, U],
		["flags", "base", "Banderas", "Banderas de colores alrededor de la plaza.", 200, U],
		["sofas", "base", "Sala junto a la fogata", "Sillones y una mesa para descansar.", 300, U],
		["strings", "base", "Luces de colores", "Series de foquitos que se prenden de noche.", 350, U],
		["p_red", "carros", "Pintura roja", "Pinta el carro en el que vas, o el último que manejaste.", 80, {}],
		["p_black", "carros", "Pintura negro mate", "Pinta el carro en el que vas, o el último que manejaste.", 80, {}],
		["p_army", "carros", "Pintura verde militar", "Pinta el carro en el que vas, o el último que manejaste.", 80, {}],
		["p_blue", "carros", "Pintura azul", "Pinta el carro en el que vas, o el último que manejaste.", 80, {}],
		["fuel", "carros", "Bidón de gasolina", "Llena la mitad del tanque del carro en el que vas, o el último que manejaste.", 60, {}],
		["engine", "carros", "Kit de motor", "Deja el motor como nuevo.", 120, {}],
		["bag1", "comodo", "Mochila mediana", "Cargas 55 en vez de 30. También se fabrica en la mesa de trabajo.", 400, U],
		["bag2", "comodo", "Mochila grande", "Cargas 85.", 900, U],
		["revive", "comodo", "Segunda oportunidad", "Si caes, te levantas ahí mismo sin perder tu mochila.", 300, {}],
		["kit", "comodo", "Kit de reparación", "Deja un arma como nueva. También se fabrica en la mesa de trabajo.", 100, {}],
		["lamp", "comodo", "Linterna potente", "Alumbra el doble de lejos y más ancho de noche.", 350, U],
		["xp2", "comodo", "Doble experiencia", "Tus habilidades suben el doble de rápido durante un día del juego.", 250, {}],
		["treasure", "comodo", "Mapa del tesoro", "Marca en el mapa un escondite lleno de cosas, lejos de aquí.", 200, {}],
		["ammo", "sumi", "Caja de munición", "Balas para todas las armas que tienes.", 150, {}],
		["meds", "sumi", "3 botiquines", "Para curarte cuando más lo necesitas.", 120, {}],
		["food", "sumi", "Despensa", "5 latas y 5 botellas de agua.", 100, {}],
		["mats", "sumi", "Materiales", "Chatarra, tornillos, cinta, alambre, cobre y tela para construir.", 200, {}]]:
		var d := {"id": q[0], "pest": q[1], "n": q[2], "d": q[3], "v": q[4]}; d.merge(q[5]); L.append(d)
	return L
static func de(id: String) -> Dictionary:
	for d in COSAS: if d.id == id: return d
	return {}
static func mil(n: int) -> String: # 2500 → 2,500
	var s := str(absi(n)); var r := ""
	while s.length() > 3: r = "," + s.right(3) + r; s = s.left(-3)
	return ("-" if n < 0 else "") + s + r
var j: Node3D; var es := {"normal": true, "skin0": true, "criollo": true}; var ropa := "normal"; var pintura := "skin0"; var raza := "criollo"; var acc := {}
var dia := 0; var racha := 0; var rev := 0; var xp2 := 0.0; var tesoro := []; var lugar: Lugares.Lugar = null; var x_: Node3D = null; var t_huele := 0.0; var huele: Array[Vector2] = []
func _init(juego: Node3D) -> void: j = juego
func tiene(id: String) -> bool: return es.has(id)
func viales() -> int: return j.misiones.viales
# ---------------------------------------------------------------- Viales
static func hoy() -> int: var t := Time.get_datetime_dict_from_system(); t.hour = 12; t.minute = 0; t.second = 0; return int(Time.get_unix_time_from_datetime_dict(t) / 86400) # el día de hoy, con la hora del aparato
func regalo(t := hoy()) -> void: # cada día que entras; la primera vez, el de bienvenida
	if t <= dia: return
	var primera := dia == 0; racha = racha + 1 if dia == t - 1 else 1; dia = t; var n := mini(120, 50 + 10 * (racha - 1))
	if primera: j.misiones.gana(300 + n, "Regalo de bienvenida")
	else: j.misiones.gana(n, "Regalo del día · %d días seguidos" % racha if racha > 1 else "Regalo del día")
# ---------------------------------------------------------------- comprar
func estado(d: Dictionary) -> Dictionary: # {t: lo que dice el botón, act: compra | pon | ""; on, falta}
	if d.has("pide") and not es.has(d.pide): return {"t": "Necesitas el perro", "act": "", "falta": true}
	var mio := es.has(d.id)
	if d.has("sel") and mio:
		var si: bool = get(d.sel) == d.id; var q: bool = d.sel == "ropa"; return {"t": ("Puesta" if d.sel != "raza" else "Elegida") if si else ("Ponerme" if q else "Poner" if d.sel == "pintura" else "Elegir"), "act": "" if si else "pon", "on": si}
	if d.has("acc") and mio: return {"t": "Quitarme" if acc.has(d.id) else "Ponerme", "act": "pon", "on": acc.has(d.id)}
	if d.id == "bag1" and (es.has("bag2") or j.yo.cupo0 >= 55): return {"t": "Ya lo tienes", "act": "", "on": true}
	if d.has("u") and mio: return {"t": "Ya lo tienes", "act": "", "on": true}
	if viales() < d.v: return {"t": "Te faltan %s" % mil(d.v - viales()), "act": "", "falta": true}
	return {"t": mil(d.v), "act": "compra", "precio": true}
func compra(d: Dictionary) -> String: # cobra, entrega y dice qué pasó
	if estado(d).act != "compra": return ""
	var antes: int = j.misiones.viales; j.misiones.viales -= d.v
	if d.has("u"): es[d.id] = true
	if d.has("sel"): set(d.sel, d.id)
	if d.has("acc"): acc[d.id] = true
	var t := _da(d); if t.begins_with("!"): j.misiones.viales = antes; t = t.substr(1) + " No se te cobró."
	else: Sonidos.una.toca("toma", 4.0)
	j.hud.sucio = true; j.guardado.guarda(); return t
func ponte(d: Dictionary) -> void: # cambiar de ropa, pintura, raza o accesorio que ya tienes
	if d.has("sel"): set(d.sel, d.id)
	elif acc.has(d.id): acc.erase(d.id)
	else: acc[d.id] = true
	al_dia(); Sonidos.una.toca("venda" if d.pest == "ropa" else "cambio", 6.0); j.guardado.guarda()
func _da(d: Dictionary) -> String:
	var id: String = d.id; var yo: Jugador = j.yo; var v: Autos.Auto = yo.auto if yo.auto else j.autos.ultimo
	if d.has("sel") or d.has("acc"):
		al_dia(); var s: String = d.get("sel", ""); return "Tus armas ahora tienen %s." % d.n.to_lower() if s == "pintura" else "Tu perro ahora es %s." % Perro.RAZA[id].n if s == "raza" else "Te pusiste: %s." % d.n.to_lower()
	if Armas.W.has(id):
		if yo.auto: j.colonia.armero.append({"k": id, "d": 100.0}); return "%s: está en la bodega del refugio." % d.n
		var s: String = "" if yo.tuyas.has(id) else yo.sale(id); if s != "": j.colonia.guarda_arma(s) # la que ya no cabe contigo se va a la bodega
		yo.da_arma(id); return "¡%s! Ya está en tus manos.%s" % [d.n, " Tu %s quedó en la bodega del refugio." % Armas.W[s].n.to_lower() if s != "" else ""]
	if d.pest == "base": al_dia(); return "Listo: %s en la plaza del refugio." % d.n.to_lower()
	if d.pest == "carros":
		if v == null: return "!Primero maneja un carro: esto es para el carro en el que vas o el último que manejaste."
		if PINTA.has(id): j.autos.tinta(v, PINTA[id]); return "Pintaste tu carro: %s." % d.n.to_lower().trim_prefix("pintura ")
		if id == "fuel": v.gas = minf(1.0, v.gas + .5); return "Le echaste gasolina a tu carro: ahora tiene %d%%." % roundi(v.gas * 100.0)
		v.hp = 100.0; return "El motor de tu carro quedó como nuevo."
	match id:
		"bolts": yo.balas.bolts += 10; return "+10 flechas"
		"scope": return "Mira puesta: apunta con el rifle o el francotirador para ver más de cerca."
		"silencer": return "Silenciador puesto en la pistola: casi no hace ruido."
		"dog": al_dia(); return "Tu perro ya está contigo: te sigue y te avisa cuando hay infectados cerca."
		"d_vest": al_dia(); return "Tu perro trae chaleco: muerde más fuerte."
		"d_nose": return "Tu perro olfatea: los puntos verdes del mapa redondo son lugares sin revisar."
		"d_bags", "bag1", "bag2": al_dia(); return "Ahora cargas %d." % yo.cupo
		"revive": rev += 1; return "Tienes %d %s. Si caes, tócala para levantarte ahí mismo." % [rev, "segunda oportunidad" if rev == 1 else "segundas oportunidades"]
		"kit": return _mete({"kit": 1}) + ". Abre tu mochila, toca un arma y repárala."
		"lamp": return "Linterna potente: de noche alumbra el doble de lejos."
		"xp2": xp2 = maxf(xp2, j.tiempo.min_) + 1440.0; return "Doble experiencia durante un día del juego."
		"treasure": return "Mapa del tesoro: el escondite está marcado con una X en los mapas." if esconde() else "!No encontré dónde esconderlo."
		"ammo":
			var D := {"pistol": 24, "revolver": 12, "rifle": 40, "sniper": 8, "shotgun": 12, "crossbow": 6, "bow": 6}; var L: PackedStringArray = []
			for k: String in D: if yo.tuyas.has(k) or j.colonia.armero.any(func(q): return q.k == k): yo.balas[Armas.W[k].bala] += D[k]; L.append("%d %s" % [D[k], Armas.W[k].balas])
			return "Caja de munición: " + ", ".join(L) + "." if L.size() else "!No tienes armas de fuego."
		"meds": return _mete({"med": 3})
		"food": return _mete({"can": 5, "water": 5})
		"mats": return _mete({"metal": 6, "tornillos": 12, "cinta": 2, "alambre": 4, "cobre": 3, "tela": 4})
	return ""
func _mete(C: Dictionary) -> String: # a la mochila lo que quepa; lo demás, a la bodega
	var yo: Jugador = j.yo; var L: PackedStringArray = []; var B := false
	for k: String in C:
		var n: int = C[k]; var c := mini(n, yo.cabe(k)); L.append(Lugares.dice(k, n)); if c > 0: yo.pon(k, c)
		if n > c: j.colonia.mete(k, n - c); B = true
	return "Recibiste " + ", ".join(L) + (". Lo que no cupo está en la bodega" if B else "")
func al_dia() -> void: # que se vea y sirva todo lo que tienes
	var yo: Jugador = j.yo; yo.cupo0 = 85 if es.has("bag2") else 55 if es.has("bag1") or yo.cupo0 >= 55 else 30; yo.cupo = yo.cupo0 + (20 if es.has("dog") and es.has("d_bags") else 0)
	yo.ropa(ropa, acc.keys()); yo.pinta_armas(pintura)
	if es.has("dog"): j.perro.pon(raza); j.perro.chaleco = es.has("d_vest")
	else: j.perro.quita()
	var O: Obra = j.colonia.obra; if es.has("bigtank"): O.hecho["tank"] = true
	O.tope = 10.0 if es.has("bigtank") else 4.0; O.huerto = es.has("garden")
	for k: String in ["garden", "flags", "sofas", "strings"]: j.colonia.plaza.pon(k, es.has(k))
	j.colonia.mundo_al_dia()
# ---------------------------------------------------------------- caer y levantarse ahí mismo
func puede_revivir() -> String: return "Segunda oportunidad (te %s %d)" % ["queda" if rev == 1 else "quedan", rev] if rev > 0 else "Segunda oportunidad · 300 Viales" if viales() >= 300 else ""
func revive() -> void:
	if rev > 0: rev -= 1
	elif viales() >= 300: j.misiones.viales -= 300
	else: return
	j.yo.levanta(); j.hud.sucio = true; j.aviso("¡Segunda oportunidad! Levántate y corre.", 3.5); j.guardado.guarda()
# ---------------------------------------------------------------- el tesoro
func esconde(at := []) -> bool:
	var p: Vector3
	if at.size() == 3: p = Vector3(at[0], at[1], at[2])
	else:
		var P: Vector3 = j.yo.p; var L: Array[Vector3] = []
		for c: Vector2i in j.lugares.celdas: for l: Lugares.Lugar in j.lugares.celdas[c]: if not l.va and not l.ya and l.p.y > Alcantarilla.HONDO: var d := l.p.distance_to(P); if d > 260.0 and d < 900.0: L.append(l.p)
		if L.is_empty(): return false
		p = Vector3.ZERO
		for i in 40: # junto a uno de ellos, al aire libre y donde quepas
			var q: Vector3 = L.pick_random(); var s: Vector2 = j.misiones.sitio(Vector2(q.x + 1.6, q.z + 1.6)); var y: float = j.mundo.base(s); if j.mundo.cuarto(s, y + .4) == null and not j.mundo.mojado(Vector3(s.x, y, s.y)) and not j.mundo.dentro(Vector3(s.x, y + .6, s.y), .2): p = Vector3(s.x, y, s.y); break
		if p == Vector3.ZERO: return false
	quita_tesoro(); tesoro = [snappedf(p.x, .01), snappedf(p.y, .01), snappedf(p.z, .01)]; lugar = j.lugares.pon_suelto("cache", p, 1.9)
	var m := Molde.new(); m.t = Transform3D(Basis(Vector3.UP, p.x), p); m.caja(Vector3(0, .2, 0), Vector3(.86, .4, .52), Molde.de(Molde.TABLA, Color(.2, .12, .06))); m.caja(Vector3(0, .43, 0), Vector3(.9, .07, .56), Molde.VIGA)
	for s: float in [-.28, .28]: m.caja(Vector3(s, .235, 0), Vector3(.05, .48, .57), Molde.OSCURO)
	m.caja(Vector3(0, .36, .275), Vector3(.1, .12, .03), Molde.ACERO); x_ = j.colonia.plaza.nodo(m, 90.0); return true
func abre_tesoro() -> void: # se queda la caja vacía, sin marca
	if lugar: j.lugares.quita_suelto(lugar); lugar = null
	tesoro = []
func quita_tesoro() -> void:
	if lugar: j.lugares.quita_suelto(lugar); lugar = null
	if x_: x_.queue_free(); x_ = null
	tesoro = []
func marcas() -> Array: return [{"n": "Tesoro", "p": Vector2(tesoro[0], tesoro[2]), "c": Color("ffb35a"), "x": true}] if tesoro.size() == 3 else []
func paso(dt: float) -> void: # el olfato del perro
	t_huele -= dt; if t_huele > 0.0: return
	t_huele = 1.5; huele.clear(); if not (es.has("dog") and es.has("d_nose")): return
	var P: Vector3 = j.yo.p; var c := Vector2i(floori(P.x / Lugares.C), floori(P.z / Lugares.C))
	for a in range(-6, 7): for b in range(-6, 7): for l: Lugares.Lugar in j.lugares.celdas.get(c + Vector2i(a, b), []): if not l.ya and not l.va and absf(l.p.y - P.y) < 100.0: huele.append(Vector2(l.p.x, l.p.z))
# ---------------------------------------------------------------- guardar
func guarda() -> Dictionary: return {"es": PackedStringArray(es.keys()), "ropa": ropa, "pintura": pintura, "raza": raza, "acc": PackedStringArray(acc.keys()), "dia": dia, "racha": racha, "rev": rev, "xp2": xp2, "tesoro": tesoro}
func carga(d: Dictionary) -> void:
	es = {"normal": true, "skin0": true, "criollo": true}; acc = {}
	for k: String in d.get("es", []): if not de(k).is_empty(): es[k] = true
	for k: String in ["ropa", "pintura", "raza"]: if es.has(d.get(k, "")): set(k, d[k])
	for k: String in d.get("acc", []): if es.has(k): acc[k] = true
	quita_tesoro(); dia = d.get("dia", 0); racha = d.get("racha", 0); rev = d.get("rev", 0); xp2 = d.get("xp2", 0.0); var q: Array = d.get("tesoro", []); if q.size() == 3: esconde(q)
	al_dia()
