class_name Obra extends RefCounted
# La mesa de trabajo: lo que se construye en la plaza y lo que se fabrica con los materiales de la mochila y la bodega. Mismos costos que el juego original.
const CONS := {
	"tower": {"n": "Torre de vigilancia", "c": {"metal": 6, "tornillos": 4, "herram": 1}, "que": "Alguien del grupo vigila desde arriba y dispara a los infectados que se acercan."},
	"lights": {"n": "Generador y luces", "c": {"bateria": 2, "cobre": 3, "electro": 2, "gasolina": 2}, "que": "La plaza queda iluminada de noche."},
	"tank": {"n": "Tinaco para juntar lluvia", "c": {"metal": 3, "cinta": 2, "tela": 2}, "que": "Junta una botella de agua cada 6 horas, más rápido cuando llueve."},
	"beds": {"n": "Catres bajo una lona", "c": {"tela": 4, "tornillos": 2, "metal": 2}, "que": "Duermes hasta la mañana y recuperas toda la energía."},
	"armor": {"n": "Lámina para reforzar la cerca", "c": {"metal": 8, "alambre": 4, "tornillos": 4}, "que": "La cerca aguanta el doble de golpes."}}
const FAB := {
	"ammo": {"n": "Fabricar munición", "c": {"metal": 2, "tornillos": 1}, "que": "Balas para tus armas de fuego."},
	"kit": {"n": "Hacer un kit de reparación", "c": {"metal": 2, "tornillos": 3, "cinta": 1}, "que": "Deja un arma como nueva."},
	"bag": {"n": "Coser una mochila mediana", "c": {"tela": 6, "cinta": 2, "alambre": 2, "piel": 1}, "que": "Cargas 55 en vez de 30."},
	"med": {"n": "Hacer un botiquín", "c": {"tela": 2, "cinta": 1}, "que": "Vendas con lo que tienes."}}
var j: Node3D; var K: Colonia; var hecho := {}; var agua := 0.0; var radio := 0; var luces := false
func _init(juego: Node3D, colonia: Colonia) -> void: j = juego; K = colonia
func cerca() -> float: return .5 if hecho.has("armor") else 1.0 # qué tanto daño recibe la cerca
func al_dia() -> void:
	for k: String in ["tower", "lights", "tank", "beds"]: K.plaza.pon(k, hecho.has(k))
func alcanza(c: Dictionary) -> bool:
	for k: String in c: if j.yo.hay(k) < c[k]: return false
	return true
func paga(c: Dictionary) -> void:
	for k: String in c: j.yo.gasta(k, c[k])
func menu() -> Dictionary:
	var L := []
	for k: String in CONS:
		var d: Dictionary = CONS[k]
		if hecho.has(k): L.append({"label": d.n, "sub": "Ya está construido", "hecho": true, "no": true})
		else: L.append({"label": "Construir: " + d.n, "sub": d.que, "c": d.c, "no": not alcanza(d.c), "act": construye.bind(k)})
	for k: String in FAB:
		var d: Dictionary = FAB[k]
		if k == "bag" and j.yo.cupo >= 55: L.append({"label": d.n, "sub": "Ya la tienes", "hecho": true, "no": true})
		else: L.append({"label": d.n, "sub": d.que, "c": d.c, "no": not alcanza(d.c), "act": fabrica.bind(k)})
	return {"n": "Mesa de trabajo", "r": "Construir y fabricar", "dice": "Aquí usas los materiales que juntas revisando cosas. Cuentan los de tu mochila y los de la bodega.", "opts": L, "adios": "Cerrar"}
func construye(k: String) -> Variant:
	var d: Dictionary = CONS[k]; if hecho.has(k) or not alcanza(d.c): return null
	paga(d.c); hecho[k] = true; K.mundo_al_dia(); Sonidos.una.toca("martillo", 4.0); j.guardado.guarda(); return "Construiste: %s. %s" % [d.n, d.que]
func fabrica(k: String) -> Variant:
	var d: Dictionary = FAB[k]; if not alcanza(d.c): return null
	paga(d.c); j.hud.sucio = true; Sonidos.una.toca("martillo" if k in ["ammo", "kit"] else "venda", 4.0)
	match k:
		"ammo":
			var G: Array = Armas.ORDEN.filter(func(x): return j.yo.tuyas.has(x) and not Armas.golpea(x)); var g: String = G.pick_random() if G.size() else "pistol"
			var n := Armas.balas(g, randi_range(5, 8) if g == "shotgun" else randi_range(10, 16) if g == "pistol" else randi_range(14, 22)); j.yo.balas[Armas.W[g].bala] += n; return "Fabricaste %d %s." % [n, Armas.W[g].balas]
		"kit": K.recibe("kit", 1); return "Hiciste un kit de reparación. Úsalo desde tu mochila."
		"bag": j.yo.cupo = 55; return "Cosiste una mochila mediana: ahora cargas 55."
		"med": K.recibe("med", 1); return "Hiciste un botiquín."
	return null
func que(p3: Vector3) -> Dictionary:
	var q := Vector2(p3.x, p3.z) - K.plaza.o; var O := Plaza.OBRA
	if q.distance_to(Plaza.MESA) < 2.3: return {"t": "Usar la mesa de trabajo", "ya": func(): j.hud.charla.abre(menu)}
	if hecho.has("tank") and q.distance_to(O.tank) < 2.2:
		var n := floori(agua); return {"t": "Tomar agua del tinaco (%d %s)" % [n, "botella" if n == 1 else "botellas"], "ya": _bebe} if n > 0 else {"t": "El tinaco está juntando agua", "dice": "Todavía no hay agua. Junta una botella cada 6 horas, más rápido si llueve."}
	if hecho.has("beds") and q.distance_to(O.beds) < 4.0: return {"t": "Dormir hasta la mañana", "ya": K.duerme} if K.puede_dormir() else {"t": "Catres", "dice": "Solo puedes dormir de noche (de 8 de la noche a 5 de la mañana) y sin infectados cerca."}
	return {}
func _bebe() -> void: var n := floori(agua); agua -= n; K.recibe("water", n); Sonidos.una.toca("toma", 4.0); j.aviso("Tomaste %d %s de agua del tinaco." % [n, "botella" if n == 1 else "botellas"])
func paso(_dt: float, gm: float) -> void:
	if hecho.has("tank"): agua = minf(4.0, agua + gm / 360.0 * (2.0 if j.tiempo.lluvia > .3 else 1.0))
	var h: float = j.tiempo.hora(); var si: bool = hecho.has("lights") and (h < 6.2 or h >= 19.5); if si != luces: luces = si; K.plaza.alumbra(si)
func guarda() -> Dictionary: return {"hecho": hecho.keys(), "agua": snappedf(agua, .01), "radio": radio, "cupo": j.yo.cupo}
func carga(d: Dictionary) -> void:
	hecho = {}; for k: String in d.get("hecho", []): hecho[k] = true
	agua = d.get("agua", 0.0); radio = d.get("radio", 0); j.yo.cupo = d.get("cupo", j.yo.cupo)
