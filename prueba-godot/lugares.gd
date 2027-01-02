class_name Lugares extends RefCounted
# Lugares que se revisan (cajones, refrigeradores, botiquines, cajuelas…) y las escotillas de las azoteas. Mismos números que el juego original.
# tipo: [texto del botón, segundos, mínimo, máximo, hay que agacharse, qué puede salir y cada cuánto ("nada" = intento vacío)]
const TIPO := {
	"fridge": ["Revisar el refrigerador", 2, 1, 2, false, {"can":4,"water":5,"cobre":1,"nada":3}],
	"kitchen": ["Revisar los cajones de la cocina", 2.5, 1, 2, true, {"can":5,"water":2,"cinta":2,"tornillos":2,"alambre":1,"bateria":2,"med":1,"nada":2}],
	"night": ["Revisar el buró", 1.8, 0, 2, true, {"med":3,"bateria":3,"cinta":1,"electro":1,"ammo":1,"nada":2}],
	"wardrobe": ["Revisar el ropero", 2.5, 1, 2, false, {"tela":5,"med":1,"ammo":1,"bateria":1,"nada":2}],
	"tv": ["Desarmar la tele", 4, 1, 3, false, {"electro":5,"cobre":4,"tornillos":3,"metal":2}],
	"shelf": ["Revisar el librero", 2, 0, 2, false, {"bateria":2,"cinta":2,"tornillos":1,"med":1,"nada":3}],
	"medcab": ["Revisar el botiquín", 1.5, 1, 2, false, {"med":6,"tela":2,"nada":1}],
	"toolbox": ["Revisar la caja de herramientas", 2.5, 2, 3, true, {"herram":4,"tornillos":5,"cinta":4,"alambre":4,"cobre":1}],
	"register": ["Revisar la caja registradora", 2, 0, 2, false, {"bateria":2,"electro":2,"ammo":1,"med":1,"nada":2}],
	"shopShelf": ["Revisar los estantes", 3, 1, 3, true, {"can":5,"water":5,"bateria":2,"cinta":1,"nada":2}],
	"pharmacy": ["Revisar los estantes de la farmacia", 3, 1, 3, true, {"med":6,"water":2,"tela":1,"nada":1}],
	"hardware": ["Revisar los estantes de la ferretería", 3, 2, 4, true, {"herram":3,"tornillos":5,"cinta":4,"alambre":5,"cobre":3,"bateria":2}],
	"shopFridge": ["Revisar el refrigerador de bebidas", 2, 1, 2, false, {"water":6,"can":2,"cobre":1,"nada":1}],
	"desk": ["Revisar el escritorio", 2, 0, 2, true, {"bateria":3,"electro":3,"cinta":2,"tornillos":1,"cobre":1,"med":1,"water":1,"nada":3}],
	"computer": ["Desarmar la computadora", 4, 1, 3, false, {"electro":6,"cobre":3,"tornillos":3,"metal":1}],
	"filing": ["Revisar el archivero", 2, 0, 2, false, {"metal":2,"tornillos":2,"cinta":1,"bateria":1,"nada":4}],
	"boxes": ["Revisar las cajas", 2.5, 0, 2, true, {"can":2,"tela":2,"cinta":2,"tornillos":2,"electro":1,"nada":3}],
	"trunk": ["Revisar la cajuela", 3, 1, 3, false, {"metal":3,"herram":2,"gasolina":3,"tela":1,"water":1,"can":1,"bateria":2,"cobre":1,"alambre":1,"nada":2}],
	"police": ["Revisar la patrulla", 3, 1, 3, false, {"ammo":5,"med":2,"bateria":2,"electro":2,"cobre":1}],
	"amb": ["Revisar la ambulancia", 3, 2, 3, false, {"med":7,"tela":2,"bateria":1,"electro":1}],
	"army": ["Revisar el camión militar", 3.5, 2, 4, false, {"ammo":6,"med":2,"can":2,"herram":2,"gasolina":2,"alambre":1}],
	"wreck": ["Desarmar el carro quemado", 4, 1, 2, true, {"metal":5,"cobre":2,"tornillos":2,"alambre":1}],
	"body": ["Revisar el cuerpo", 2.5, 1, 2, true, {"can":2,"water":2,"med":2,"ammo":2,"bateria":1,"tela":1,"nada":3}],
	"soldier": ["Revisar al soldado", 2.5, 1, 3, true, {"ammo":6,"med":2,"can":1,"bateria":1}],
	"bin": ["Revisar el bote de basura", 1.8, 0, 2, false, {"can":2,"metal":2,"tela":1,"bateria":1,"cobre":1,"nada":4}],
	"dumpster": ["Revisar el contenedor de basura", 3, 1, 3, false, {"metal":4,"cobre":2,"alambre":2,"tela":2,"can":1,"electro":2,"tornillos":2,"nada":2}],
	"pile": ["Revisar la basura", 2.5, 0, 2, true, {"metal":3,"cobre":1,"alambre":2,"tela":2,"can":1,"electro":1,"nada":3}],
	"suitcase": ["Revisar la maleta", 2, 1, 2, true, {"tela":5,"med":2,"bateria":1,"can":1,"water":1,"electro":1}],
	"barrel": ["Revisar el tambo", 2, 0, 1, false, {"gasolina":3,"metal":1,"nada":3}],
	"locker": ["Revisar los casilleros", 2.5, 1, 3, false, {"ammo":4,"med":2,"tela":2,"bateria":1,"can":1}],
	"crate": ["Revisar las cajas militares", 3, 2, 3, true, {"ammo":6,"med":2,"herram":2,"metal":1,"can":1}],
	"radio": ["Desarmar los radios", 4, 2, 4, false, {"electro":6,"cobre":4,"bateria":4,"alambre":2}],
	"pump": ["Sacar gasolina de la bomba", 4, 1, 2, true, {"gasolina":6,"nada":1}],
	"tractor": ["Revisar el tractor", 3.5, 1, 3, false, {"gasolina":4,"herram":3,"metal":3,"cobre":1,"tornillos":2}],
	"cache": ["Abrir el escondite", 3, 5, 7, false, {"ammo":4,"med":3,"can":3,"water":3,"herram":2,"electro":2,"bateria":2,"gasolina":2,"cobre":2}],
	"counter": ["Revisar el mostrador", 2, 0, 2, false, {"bateria":2,"electro":2,"water":2,"can":1,"nada":2}]
}
const CUANTO := {"metal": [1, 3], "cobre": [1, 2], "tornillos": [3, 9], "cinta": [1, 1], "alambre": [1, 3], "bateria": [1, 2], "electro": [1, 2], "gasolina": [2, 6], "herram": [1, 1], "tela": [1, 3]}
# cómo se dice lo que encontraste: [uno, varios]
const DICE := {"kit": ["1 kit de reparación", "%d kits de reparación"], "metal": ["chatarra", "%d de chatarra"], "cobre": ["cobre", "%d de cobre"], "tornillos": ["1 tornillo", "%d tornillos"], "cinta": ["cinta", "%d de cinta"], "alambre": ["alambre", "%d de alambre"], "bateria": ["1 batería", "%d baterías"], "electro": ["1 pieza electrónica", "%d piezas electrónicas"], "gasolina": ["1 bidón de gasolina", "%d bidones de gasolina"], "herram": ["1 herramienta", "%d herramientas"], "tela": ["tela", "%d de tela"], "piel": ["1 piel", "%d pieles"], "can": ["1 lata", "%d latas"], "water": ["1 botella de agua", "%d botellas de agua"], "med": ["1 botiquín", "%d botiquines"]}
const C := 8.0
class Lugar:
	var k := ""; var n := 0; var p := Vector3.ZERO; var r := 1.5; var ya := false; var va := Vector3.ZERO # va = a dónde te lleva (escotillas)
var j: Node3D; var celdas := {}; var n := 0; var hechos := PackedInt32Array() # los que ya revisaste
func _init(juego: Node3D) -> void: j = juego
func prepara(d: Dictionary) -> void:
	for s in d.revisa: agrega(s)
	for e in d.edificios:
		for s in e.revisa: agrega(s)
		if not e.escalerilla: continue
		var a := Vector3(e.escalerilla.x, 4.6, e.escalerilla.z); var b := Vector3(e.azotea.x, e.azotea.y, e.azotea.z); _pon("sube", a, 1.5).va = b; _pon("baja", b, 1.6).va = a
func campo(d: Dictionary) -> void: for s in d.revisa: agrega({"k": s[0], "x": s[1], "y": s[2], "z": s[3], "r": s[4]})
func agrega(s: Dictionary) -> void: if TIPO.has(s.k): _pon(s.k, Vector3(s.x, s.y, s.z), s.r)
func _pon(k: String, p: Vector3, r: float) -> Lugar:
	var l := Lugar.new(); l.k = k; l.p = p; l.r = r; l.n = n; var c := Vector2i(floori(p.x / C), floori(p.z / C)); n += 1
	if not celdas.has(c): celdas[c] = []
	celdas[c].append(l); return l
func pon_suelto(k: String, p: Vector3, r: float) -> Lugar: # uno aparte, que no se cuenta ni se guarda con los demás
	var l := _pon(k, p, r); n -= 1; l.n = -1; return l
func quita_suelto(l: Lugar) -> void:
	for c in celdas: if celdas[c].has(l): celdas[c].erase(l); return
func marca(H: PackedInt32Array) -> void: # al continuar una partida
	hechos = H; var ya := {}; for i in H: ya[i] = true
	for c in celdas: for l: Lugar in celdas[c]: l.ya = ya.has(l.n)
func cerca(p: Vector3) -> Lugar: # el más cercano sin revisar, a tu altura
	var b: Lugar = null; var bd := 9.0; var c := Vector2i(floori(p.x / C), floori(p.z / C))
	for i in 3: for k in 3: for l: Lugar in celdas.get(c + Vector2i(i - 1, k - 1), []):
		if l.ya or absf(l.p.y - p.y) > (.6 if l.va else 1.25): continue
		var d := Vector2(l.p.x - p.x, l.p.z - p.z).length() / l.r; if d < 1.0 and d < bd: bd = d; b = l
	return b
func vuelve(p: Vector3, k: float) -> void: # cada día, unos cuantos de los ya revisados y lejanos tienen algo otra vez
	var de := {}; for c in celdas: for l: Lugar in celdas[c]: de[l.n] = l
	var H := PackedInt32Array()
	for i in hechos:
		var l: Lugar = de.get(i); if l and randf() < k and l.p.distance_to(p) > 150.0: l.ya = false
		else: H.append(i)
	hechos = H
func letrero(yo: Jugador) -> String:
	var l := cerca(yo.p); if l == null: return ""
	return "Subir a la azotea" if l.k == "sube" else "Bajar por la escotilla" if l.k == "baja" else String(TIPO[l.k][0])
func usa(yo: Jugador) -> void:
	var l := cerca(yo.p); if l == null or yo.tarea or not yo.vivo or yo.p.y > yo.suelo + .05: return
	var T := Jugador.Tarea.new(); T.quieto = true; T.mira = Vector2(l.p.x - yo.p.x, l.p.z - yo.p.z); yo.b_apunta = false; yo.b_corre = false
	if l.va:
		var sube := l.k == "sube"; T.k = "escala"; T.dur = 2.2 if sube else 1.6; T.texto = "Subiendo a la azotea" if sube else "Bajando por la escotilla"; T.son = [[.3, "paso"], [.8, "paso"], [1.3, "paso"]]; T.fin = func(): yo.lleva_a(l.va); j.aviso("Estás en la azotea. Desde aquí ves lejos y los infectados no te alcanzan." if sube else "Bajaste al primer piso", 3.5)
	else:
		var t: Array = TIPO[l.k]; var s: String = t[0]; T.k = "revisa_bajo" if t[4] else "revisa"; T.dur = t[1]
		for q in [["Revisar", "Revisando"], ["Desarmar", "Desarmando"], ["Sacar", "Sacando"], ["Abrir", "Abriendo"]]: if s.begins_with(q[0]): s = q[1] + s.substr(q[0].length()); break
		T.texto = s; var u := .25
		while u < T.dur - .2: T.son.append([u, "cambio" if l.k in ["tv", "computer", "radio", "wreck"] else "venda"]); u += .85
		T.fin = func(): termina(yo, l)
	yo.tarea = T
func termina(yo: Jugador, l: Lugar) -> void:
	l.ya = true; j.misiones.ev("search")
	if l.n >= 0: hechos.append(l.n)
	else: j.tienda.abre_tesoro()
	var h := saca(l.k); var di: PackedStringArray = []; var no := {}; var no_d: PackedStringArray = []
	for k: String in h:
		if k == "ammo":
			for i: int in h.ammo: di.append(yo.municion())
			continue
		var c := mini(h[k], yo.cabe(k)); if c > 0: yo.pon(k, c); di.append(dice(k, c))
		if c < h[k]: no[k] = h[k] - c; no_d.append(dice(k, h[k] - c))
	if di.size() or no.size(): Sonidos.una.toca("toma", 4.0)
	if no.size(): j.cosas.tira(yo, no); j.aviso(("Encontraste: %s. " % ", ".join(di) if di.size() else "") + "No cupo en la mochila: %s. Quedó en el suelo." % ", ".join(no_d), 4.5)
	else: j.aviso("Encontraste: " + ", ".join(di) if di.size() else "No había nada útil.", 3.4 if di.size() else 2.2)
	j.hud.sucio = true
static func dice(k: String, c: int) -> String: return DICE[k][0] if c == 1 else DICE[k][1] % c
static func saca(k: String) -> Dictionary:
	var t: Array = TIPO[k]; var o := {}; var W: Dictionary = t[5]; var tot := 0.0
	for q in W: tot += W[q]
	for i in randi_range(t[2], t[3]):
		var r := randf() * tot; var cual := "nada"
		for q in W: r -= W[q]; if r <= 0.0: cual = q; break
		if cual == "nada": continue
		var c: Array = CUANTO.get(cual, [1, 1]); o[cual] = o.get(cual, 0) + randi_range(c[0], c[1])
	return o
