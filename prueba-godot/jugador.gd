class_name Jugador extends Node3D
# El protagonista: camina, salta, apunta, dispara, golpea, recarga, come y se cura, con los números del juego original.
const SWING := .45
class Tarea:
	var k := ""; var t := 0.0; var dur := 1.0; var texto := ""; var son := []; var i := 0; var fin := Callable(); var quieto := false; var mira := Vector2.ZERO
var j: Node3D; var pj: Persona; var sexo := "m"; var armas := {}; var lata: MeshInstance3D; var botella: MeshInstance3D
# estado
var p := Vector3.ZERO; var vel := Vector2.ZERO; var vy := 0.0; var suelo := 0.0; var rumbo := PI; var cy := 0.0; var cp := -.10; var vivo := true; var pie := 0; var corriendo := false; var hs := 0.0; var apunta := false; var apB := 0.0; var pieK := [0.0, 0.0]; var cansado := false
var hp := 100.0; var comida := 80.0; var agua := 80.0; var energia := 100.0; var bajas := 0; var inmune := 0.0
# lo que traes
var arma := "pistol"; var tuyas := {}; var dur := {}; var carg := {}; var balas := {"pistol": 0, "rifle": 0, "shells": 0, "bolts": 0}; var bolsa := {}; var cupo := 30; var cupo0 := 30 # cupo0: la mochila sola; cupo: con lo que carga el perro
# combate
var cd := 0.0; var recarga := 0.0; var golpe := 0.0; var aprieta := 0.0; var sw := -1.0; var pego := true; var blanco: Zombies.Zombi = null; var acerto := 0.0; var acerto_cab := false; var sola := -1.0; var dolor_r := 0.0; var dolor_dir := 0.0
var auto: Autos.Auto = null; var b_gas := false; var b_freno := false; var quieta := 9.0 # manejando: pedales y cuánto hace que no mueves la cámara
var tarea: Tarea = null; var cuesta := 1.0; var cima := INF; var coyote := 0.0; var quiere_salto := 0.0; var prep := -1.0; var aire := 0.0; var aire_c := 0.0; var cae := 0.0; var cae_t := 9.0; var en_aire := false; var pasos := 0.0; var latido := 0.0
# botones
var b_fuego := false; var b_apunta := false; var b_corre := false; var palanca := Vector2.ZERO; var mirada := Vector2.ZERO
# cámara
var camd := 3.3; var ojo := 1.62; var alza := 0.0
# cuerpo
var e_dolor := 0.0; var e_vivo := true; var e_sw := -1.0; var e_pie := 0; var pt := 0.0; var pw := 0.0; var pm := 28; var pe := 0.0; var cargT := -1.0; var cargV := 1.0; var punos := {}; var jab := [Esqueleto.Meta.new()]; var boca := [Esqueleto.Meta.new(), Esqueleto.Meta.new()]
func _init(juego: Node3D) -> void: j = juego
func prepara(s: String) -> void: # carga el cuerpo elegido y todas las armas
	for k in Persona.DE: armas[k] = Arma.new(Persona.DE[k])
	lata = MeshInstance3D.new(); lata.mesh = load("res://malla/c_lata.res"); botella = MeshInstance3D.new(); botella.mesh = load("res://malla/c_botella.res"); viste(s)
func viste(s: String) -> void: # "m" o "f"; se puede cambiar jugando
	sexo = s; var nuevo := Persona.new(); nuevo.viste(load("res://malla/p_%s.res" % s), s); nuevo.prev = _cierra; nuevo.tras_brazos = _muneca
	for o: Node3D in armas.values() + [lata, botella]:
		if o.get_parent(): o.get_parent().remove_child(o)
		nuevo.add_child(o); o.visible = false
	if pj: pj.queue_free()
	pj = nuevo; pj.visible = auto == null; add_child(pj); cargT = -1.0; pj.base({s + ".idle": 1.0}, 0); pj.pose(); ropero = null
	if j.tienda: ropa(j.tienda.ropa, j.tienda.acc.keys())
var ropero: Ropero = null
func ropa(k: String, acc: Array) -> void: # ropa de la tienda y accesorios
	if ropero == null: ropero = Ropero.new(pj); pj.add_child(ropero)
	ropero.pon(k, acc)
func pinta_armas(k: String) -> void:
	for n in armas: Ropero.pinta(armas[n], k)
func suya(k: String) -> Dictionary: # los números del arma con lo que le compraste
	var w: Dictionary = Armas.W[k]; if j.tienda == null: return w
	if k == "pistol" and j.tienda.tiene("silencer"): w = w.duplicate(); w.ruido = 12.0; w["calla"] = true
	elif k in ["rifle", "sniper"] and j.tienda.tiene("scope"): w = w.duplicate(); w.abre = [w.abre[0] * .45, w.abre[1]]; w["mira"] = true
	return w
# ---------------------------------------------------------------- lo que traes
func estado(k: String) -> float: return dur.get(k, 100.0)
func lleva(c: String) -> Array: return Armas.ORDEN.filter(func(k): return tuyas.has(k) and Armas.clase(k) == c)
func conmigo() -> Array: return lleva("larga") + lleva("corta") + lleva("golpe") + ["mano"]
func sale(k: String) -> String: # la que dejarías para tomar otra de la misma clase
	var c := Armas.clase(k); var l := lleva(c); return "" if l.size() < Armas.CUPO[c] else (arma if arma in l else l[-1])
func peso() -> float:
	var w := 0.0
	for k in bolsa: w += Armas.peso(k) * bolsa[k]
	return roundf(w * 10.0) / 10.0
func cabe(k: String) -> int: return maxi(0, floori((cupo - peso()) / Armas.peso(k) + 1e-6))
func tengo(k: String) -> int: return bolsa.get(k, 0)
func pon(k: String, n: int) -> void:
	bolsa[k] = tengo(k) + n; if bolsa[k] <= 0: bolsa.erase(k)
func hay(k: String) -> int: return tengo(k) + (j.colonia.guardado(k) if j.colonia and j.colonia.aqui() else 0) # en el refugio también cuenta lo de la bodega
func gasta(k: String, n: int) -> int: # primero lo de la bodega
	var d := 0; if j.colonia and j.colonia.aqui(): d = mini(n, j.colonia.guardado(k)); if d: j.colonia.mete(k, -d)
	var r := mini(n - d, tengo(k)); if r: pon(k, -r)
	return d + r
func reserva(k := arma) -> int: return balas[Armas.W[k].bala] if not Armas.golpea(k) else 0
func equipa(k: String) -> void:
	arma = k; recarga = 0.0; cargT = -1.0; cd = .35; sola = -1.0; Sonidos.una.toca("cambio", 14.0); if pj.rec_t >= 0.0: pj.rec_t = -1.0; pj.recarga_f = Callable()
	if pj.acc and pj.acc.solo == "brazos": pj.acc = null
	j.hud.sucio = true
func cambia(k := "") -> void:
	if not vivo or tarea or auto: return
	var l := conmigo(); if l.size() < 2: j.aviso("No llevas armas. Búscalas en la calle."); return
	var q: String = k if k in l else l[(l.find(arma) + 1) % l.size()]; if q != arma: equipa(q)
func da_arma(k: String, d := 100.0, nueva := true) -> void: # si ya la tienes, su munición; si no cabe, la de esa clase queda en el suelo
	var w: Dictionary = Armas.W[k]; var nom: String = w.n.to_lower()
	if tuyas.has(k):
		if w.has("golpe"): dur[k] = 100.0; j.aviso("Ya tenías %s: quedó como nueva." % nom); return
		var n: int = 6 if k == "shotgun" else 5 if w.bala == "bolts" or k == "sniper" else 15; balas[w.bala] += n; j.aviso("Ya tenías %s: +%d %s" % [nom, n, w.balas]); return
	var s := sale(k); if s != "": suelta(s)
	tuyas[k] = true; dur[k] = d
	if not w.has("golpe") and not carg.has(k): carg[k] = w.cargador if nueva else 0
	if nueva and not w.has("golpe"): balas[w.bala] += 8 if k == "shotgun" else 10 if w.bala == "bolts" or k == "sniper" else 18 if k == "revolver" else 30
	j.aviso("¡%s! %s" % [w.n, "Dejaste tu %s en el suelo." % Armas.W[s].n.to_lower() if s != "" else "Toca tus armas, arriba a la derecha, para cambiar."], 4.0); equipa(k)
func suelta(k: String) -> void:
	if not tuyas.has(k): return
	tuyas.erase(k); j.cosas.tira(self, {}, [{"k": k, "d": roundf(estado(k))}]); if arma == k: equipa("mano")
func gasta_arma(k: String) -> void:
	var w: Dictionary = Armas.W[k]; if w.gasta <= 0.0: return
	var antes := estado(k); dur[k] = maxf(0.0, antes - w.gasta); var nom: String = w.n.to_lower()
	if antes >= 25.0 and dur[k] < 25.0: j.aviso("Tu %s está muy gastada. Repárala pronto con un kit." % nom, 3.0)
	if antes > 0.0 and dur[k] <= 0.0: j.aviso("¡Se rompió tu %s!" % nom, 3.0)
func usa(k: String, solo_eso := false) -> void: # comer, beber y curarse llevan su tiempo; correr, disparar o apuntar lo interrumpe
	if auto: j.aviso("Bájate del vehículo para hacer eso."); return
	if not vivo or tarea: return
	if k == "can" and hay("cooked") and not (solo_eso and hay("can")): k = "cooked"
	if not hay(k): j.aviso("No traes " + ("comida" if k == "can" else Armas.COSAS[k].to_lower())); return
	var T := Tarea.new(); T.k = k
	match k:
		"can", "cooked":
			if comida > 95.0: j.aviso("No tienes hambre"); return
			var mas := 50 if k == "cooked" else 40; T.dur = 2.1; T.texto = "Comiendo carne asada" if k == "cooked" else "Comiendo"; T.son = [[.45, "come"], [1.25, "come"]]; T.fin = func(): comida = minf(100.0, comida + mas); gasta(k, 1); j.aviso("%s  +%d hambre" % ["Comiste carne asada" if k == "cooked" else "Comiste una lata", mas])
		"water":
			if agua > 95.0: j.aviso("No tienes sed"); return
			T.dur = 1.9; T.texto = "Tomando agua"; T.son = [[.6, "bebe"]]; T.fin = func(): agua = minf(100.0, agua + 45.0); gasta(k, 1); j.aviso("Bebiste agua  +45 sed")
		"med":
			if hp > 95.0: j.aviso("Estás sano"); return
			T.dur = 3.0; T.texto = "Vendándote"; T.son = [[.3, "venda"], [1.5, "venda"]]; T.fin = func(): hp = minf(100.0, hp + 50.0); gasta(k, 1); j.aviso("Te vendaste  +50 salud")
		_: return
	tarea = T
func repara(k: String) -> void:
	if hay("kit") and estado(k) < 100.0: gasta("kit", 1); dur[k] = 100.0; Sonidos.una.toca("martillo", 4.0); j.aviso("Tu %s quedó como nueva." % Armas.W[k].n.to_lower())
# ---------------------------------------------------------------- combate
func golpeado(n: int, de := "") -> void:
	if not vivo or inmune > 0.0: return
	if auto and de != "choque": # adentro te alcanzan menos
		if absf(auto.v) > 2.5: return
		n = ceili(n * .5)
	hp -= n; dolor_r = 1.0; Sonidos.una.toca("dolor", 15.0); if j.vibra: Input.vibrate_handheld(70 if n > 12 else 40)
	golpe += .03; Efectos.una.salpica(p.x + randf_range(-.5, .5), p.z + randf_range(-.5, .5), randf_range(.4, .7))
	if e_dolor <= 0.0 and vivo and hp > 0.0: e_dolor = .7; if not pj.acc and pj.rec_t < 0.0: pj.accion(sexo + ".hit", {"solo": "arriba", "vel": 1.35, "ent": .06, "sal": .2})
	if hp <= 0.0: muere("Caíste desde muy alto." if de == "caida" else "Te mataste en un choque." if de == "choque" else "Te mataron unos saqueadores." if de == "saqueador" else ("Te mató un %s." % Fauna.E[de].n) if Fauna.E.has(de) else "Te alcanzaron los infectados.")
func muere(t: String) -> void:
	if auto: j.autos.baja(true)
	vivo = false; hp = 0.0; tarea = null; b_fuego = false; b_apunta = false; b_corre = false; j.muerte(t)
func levanta() -> void:
	vivo = true; hp = 100.0; inmune = 6.0; pie = 0; comida = maxf(comida, 40.0); agua = maxf(agua, 40.0); energia = maxf(energia, 50.0)
	for z in j.zombies.zs: var d: Vector2 = z.p - Vector2(p.x, p.z); if d.length() < 4.0: z.p += d.normalized() * 3.0; z.duele = .6
func lleva_a(q: Vector3) -> void: p = q; suelo = q.y; vel = Vector2.ZERO; vy = 0.0; cima = INF; alza = q.y; en_aire = false
func municion(mucha := false) -> String: # balas para una de las armas que llevas; devuelve qué fue
	var G := Armas.ORDEN.filter(func(x): return tuyas.has(x) and not Armas.golpea(x)); var g: String = G.pick_random() if G.size() else "pistol"; var r: Array = ([4, 9] if g == "shotgun" else [8, 18] if g == "pistol" else [12, 30]) if mucha else ([3, 7] if g == "shotgun" else [6, 14] if g == "pistol" else [10, 24])
	var n := Armas.balas(g, randi_range(r[0], r[1])); balas[Armas.W[g].bala] += n; j.hud.sucio = true; return "%d %s" % [n, Armas.W[g].balas]
func aborda(v: Autos.Auto) -> void: # el cuerpo ya no se dibuja: los vidrios son oscuros
	auto = v; tarea = null; recarga = 0.0; cargT = -1.0; sw = -1.0; pie = 0; prep = -1.0; b_fuego = false; b_apunta = false; b_corre = false; b_gas = false; b_freno = false; aprieta = 0.0; quieta = 9.0; pj.visible = false; p = j.autos.asiento(v); suelo = p.y; vy = 0.0; vel = Vector2.ZERO; cima = INF; j.hud.maneja(true)
func desciende(q: Vector3, v: Autos.Auto) -> void: auto = null; b_gas = false; b_freno = false; lleva_a(q); rumbo = atan2(q.x - v.p.x, q.z - v.p.z); camd = 3.3; pj.visible = true; j.hud.maneja(false)
func recargar() -> void:
	if auto: return
	var w: Dictionary = Armas.W[arma]; if w.has("golpe") or not vivo or recarga > 0.0 or carg[arma] >= w.cargador: return
	if reserva() <= 0: j.aviso("Sin " + w.balas); Sonidos.una.toca("vacia", 20.0); return
	recarga = w.recarga; Sonidos.una.toca("recarga", 8.0); pj.tiro_t = 9.0; pj.acc = null; var m: String = Persona.DE[arma]
	if m == "ak": cargT = 0.0; cargV = 3.7 / w.recarga; pj.accion(sexo + ".reload.ak", {"solo": "brazos", "vel": cargV, "ent": .12, "sal": .16})
	else: pj.recarga(m, w.recarga)
func dispara() -> void:
	var w := suya(arma); if estado(arma) <= 0.0: cd = .6; Sonidos.una.toca("vacia", 20.0); j.aviso("Tu %s está rota. Repárala con un kit de reparación." % w.n.to_lower(), 3.2); return
	if w.has("golpe"): machetea(); return
	if recarga > 0.0: return
	if carg[arma] <= 0:
		Sonidos.una.toca("vacia", 20.0); cd = .3; if reserva() > 0: recargar()
		return
	carg[arma] -= 1; cd = w.cd; gasta_arma(arma); golpe = minf(golpe + w.patada * j.habil.patada(), .22); aprieta = .6; Sonidos.una.toca("tiro-" + w.son, -14.0 if arma == "pistol" and w.has("calla") else 2.0); toco_a = 0; pj.tiro(Persona.DE[arma]); j.zombies.ruido(p, w.ruido); var cam: Camera3D = j.cam; var o := cam.global_position; var d0 := -cam.global_basis.z; var g: Arma = armas[arma]; var boca_ := g.boca(); var sp: float = (w.abre[0] if apB > .5 else w.abre[1]) * j.habil.abre(); var toco := false; var M := MultiplicaDano(arma)
	for k: int in w.perdigones: var d := (d0 + Vector3(randf_range(-sp, sp), randf_range(-sp, sp), randf_range(-sp, sp))).normalized(); toco = _bala(w, o, d, boca_, k < 3, M) or toco
	if toco_a: j.habil.suma("pun", 6.0 if toco_a == 2 else 3.0)
	if not w.has("calla"): j.fauna.asusta(p, 90.0); j.saq.oye(p)
	if not w.has("calla"): Efectos.una.fogonazo(boca_, g.global_basis.z, randf_range(.35, .55) * (1.5 if w.perdigones > 1 else .7 if arma == "pistol" else 1.0))
	if w.cargador == 1 and reserva() > 0: sola = .35
	j.hud.sucio = true
var toco_a := 0 # a qué le dio el último tiro: 1 cuerpo, 2 cabeza
func MultiplicaDano(k: String) -> float: return (.75 if estado(k) < 25.0 else 1.0) * (j.habil.golpe() if Armas.golpea(k) else 1.0)
func _bala(w: Dictionary, o: Vector3, d: Vector3, de: Vector3, estela: bool, mul: float) -> bool:
	var mx: float = w.alcance; var salto := o.distance_to(p + Vector3(0, 1.5, 0)) * .9; var r := superficie(o, d, salto, mx); var pared: float = o.distance_to(r.position) if r else mx
	var h: Dictionary = j.zombies.rayo(o, d, pared, 1.3)
	if h.is_empty() and apB > .5 and w.perdigones == 1: h = j.zombies.rayo(o, d, minf(pared, 35.0), 2.0); if h: h.cabeza = false # ayuda de puntería táctil
	var pecho := p + Vector3(0, ojo - .3, 0); var c: Dictionary = j.zombies.rayo(pecho - d * .35, d, .35 + minf(1.9, j.mundo.rayo(pecho, d, 1.9)), 1.25) # a quemarropa la mira pasa por un lado del que tienes encima: cuenta lo que está justo delante del cañón
	if c and (h.is_empty() or h.t <= salto or (h.z != c.z and c.t < 1.4)): h = c; h.t = salto + .05 + c.t
	var s: Dictionary = j.saq.rayo(o, d, minf(pared, h.t) if h else pared, 1.25)
	if s and s.t > salto:
		toco_a = maxi(toco_a, 2 if s.cabeza else 1); Efectos.una.sangra(s.p, d, s.cabeza); Sonidos.una.en("splat", s.p, 10.0); acerto = .25; acerto_cab = s.cabeza; _detras(s.p, d); j.saq.dana(s.r, randf_range(w.dano[0], w.dano[1]) * mul, s.cabeza, d)
		if estela: Efectos.una.estela(de, s.p)
		return true
	var f: Dictionary = j.fauna.rayo(o, d, minf(pared, h.t) if h else pared)
	if f and f.t > salto:
		toco_a = maxi(toco_a, 2 if f.cabeza else 1); Efectos.una.sangra(f.p, d, false); Sonidos.una.en("splat", f.p, 8.0); acerto = .25; acerto_cab = f.cabeza; _detras(f.p, d); j.fauna.dana(f.a, randf_range(w.dano[0], w.dano[1]) * mul * (2.0 if f.cabeza else 1.0), d)
		if estela: Efectos.una.estela(de, f.p)
		return true
	if h and h.t > salto:
		toco_a = maxi(toco_a, 2 if h.cabeza else 1); var z: Zombies.Zombi = h.z; var muerto: bool = j.zombies.dana(z, randf_range(w.dano[0], w.dano[1]) * mul, h.cabeza, d); Efectos.una.sangra(h.p, d, h.cabeza); Sonidos.una.en("splat", h.p, 10.0); acerto = .25; acerto_cab = h.cabeza; _detras(h.p, d)
		if muerto: j.misiones.baja(z, h.cabeza); Efectos.una.charco(z.p.x + d.x * .8, z.p.y + d.z * .8)
		if estela: Efectos.una.estela(de, h.p)
		return true
	var fin: Vector3 = r.position if r else o + d * mx
	if r:
		var metal: bool = r.metal
		Efectos.una.hoyo(fin, r.normal, metal); Efectos.una.polvo(fin, r.normal); if pared < 60.0 and randf() < (.6 if metal else .25): Sonidos.una.en("rebote", fin, 16.0)
	if estela: Efectos.una.estela(de, fin)
	return false
func superficie(o: Vector3, d: Vector3, de: float, mx: float) -> Dictionary: # lo primero que toca la bala: la superficie exacta si está cerca; más lejos, las cajas
	var r := get_world_3d().direct_space_state.intersect_ray(PhysicsRayQueryParameters3D.create(o + d * de, o + d * mx, 2)); var M: Mundo = j.mundo; var t: float = o.distance_to(r.position) if r else mx
	if r: r["metal"] = j.ciudad.metales.has(r.rid) or (j.afuera != null and j.afuera.Z.metales.has(r.rid))
	var adentro := M.cuarto(Vector2(p.x, p.z), p.y) != null; var ini := de if adentro else maxf(de, 34.0)
	if ini < t: var h := M.rayo(o + d * ini, d, t - ini) + ini; if h < t - .25: t = h; r = {"position": o + d * h, "normal": M.normal, "metal": false}
	if M.afuera and not Mundo.es_ciudad(Vector2(p.x, p.z)): # troncos y lomas
		M.filtro = true; var h := M.rayo(o + d * de, d, minf(t, 90.0)) + de; M.filtro = false; if h < minf(t, 90.0) - .01: t = h; r = {"position": o + d * h, "normal": M.normal, "metal": false}
		h = M.tierra(o, d, t); if h > de and h < t - .05: var q := o + d * h; r = {"position": q, "normal": M.incl(Vector2(q.x, q.z), q.y).y, "metal": false}
	elif d.y < -.001: # el piso
		var y := M.base(Vector2(o.x, o.z))
		for i in 3: var k := (y - o.y) / d.y; y = M.base(Vector2(o.x + d.x * k, o.z + d.z * k))
		var h := (y - o.y) / d.y; if h > de and h < t: r = {"position": o + d * h, "normal": Vector3.UP, "metal": false}
	return r
func _detras(q: Vector3, d: Vector3) -> void: # la sangre sale por detrás: mancha la pared cercana o el piso
	var r := superficie(q, d, 0.0, 3.2)
	if r and r.normal.y < .6: Efectos.una.pared(r.position, r.normal, randf_range(.7, 1.2))
	else: var s := randf_range(.6, 1.8); Efectos.una.salpica(q.x + d.x * s, q.z + d.z * s, randf_range(.6, 1.2))
func _a_quien(dir: Vector2, alcance: float, cos_min: float) -> Zombies.Zombi: # lo más cerca y más al frente, al mismo nivel y sin pared de por medio
	var mejor: Zombies.Zombi = null; var bs := 1e9; var P := Vector2(p.x, p.z)
	for z: Zombies.Zombi in j.zombies.zs:
		var a := z.p - P; var d := a.length(); if d > alcance or absf(z.y - p.y) > 1.6: continue
		var c := 1.0 if d < .5 else a.dot(dir) / d; if c < cos_min or d * (1.6 - c) >= bs: continue
		if d > .6 and j.mundo.rayo(p + Vector3(0, 1.15, 0), Vector3(a.x / d, 0, a.y / d), d) < d - .45: continue
		bs = d * (1.6 - c); mejor = z
	return mejor
func machetea() -> void:
	cd = Armas.W[arma].cd; sw = 0.0; pego = false; Sonidos.una.toca("swish", 18.0); var al := .7 if arma == "mano" else 1.0; blanco = _a_quien(-Vector2(sin(cy), cos(cy)), 2.9 * al, .2)
	if blanco == null: blanco = _a_quien(Vector2(sin(rumbo), cos(rumbo)), 2.6 * al, .35)
	if blanco: rumbo = atan2(blanco.p.x - p.x, blanco.p.y - p.z)
	else:
		var s: Saqueadores.Uno = j.saq.cerca(Vector2(p.x, p.z), -Vector2(sin(cy), cos(cy)), 2.9 * al, .2); var a: Fauna.Animal = j.fauna.cerca(Vector2(p.x, p.z), -Vector2(sin(cy), cos(cy)), 2.6 * al, .2) if s == null else null
		if s: rumbo = atan2(s.p.x - p.x, s.p.y - p.z)
		elif a: rumbo = atan2(a.p.x - p.x, a.p.y - p.z)
func conecta() -> void: # el golpe llega a los 0.17 s del movimiento
	pego = true; if not vivo or not Armas.golpea(arma): return
	var f := Vector2(sin(rumbo), cos(rumbo)); var P := Vector2(p.x, p.z); var z := blanco if blanco and blanco.vivo else null; var puno := arma == "mano"; blanco = null
	if z and z.p.distance_to(P) > (2.2 if puno else 3.1): z = null
	if z == null: z = _a_quien(f, 1.8 if puno else 2.4, .5)
	if z == null:
		var s: Saqueadores.Uno = j.saq.cerca(P, f, 1.8 if puno else 2.4, .4)
		if s:
			j.habil.suma("fue", 4.0); var cb := randf() < (.2 if pie else .35); var g: Dictionary = Armas.W[arma]; var q := Vector3(s.p.x, s.y + (1.6 if cb else 1.2), s.p.y); Sonidos.una.en("slash", q, 22.0); Sonidos.una.en("splat", q, 8.0); Efectos.una.sangra(q, Vector3(f.x, 0, f.y), cb and not puno); acerto = .25; acerto_cab = cb; j.saq.dana(s, randf_range(g.dano[0], g.dano[1]) * MultiplicaDano(arma), cb and not puno, Vector3(f.x, 0, f.y), true); gasta_arma(arma); golpe = minf(golpe + .02, .22)
			return
		var a: Fauna.Animal = j.fauna.cerca(P, f, 1.5 if puno else 2.2, .4)
		if a:
			j.habil.suma("fue", 4.0); var g: Dictionary = Armas.W[arma]; var q := Vector3(a.p.x, a.y + minf(1.1, a.e.r + .2), a.p.y); Sonidos.una.en("slash", q, 18.0); Sonidos.una.en("splat", q, 8.0); Efectos.una.sangra(q, Vector3(f.x, 0, f.y), false); acerto = .25; acerto_cab = false; j.fauna.dana(a, randf_range(g.dano[0], g.dano[1]) * MultiplicaDano(arma), Vector3(f.x, 0, f.y)); gasta_arma(arma); golpe = minf(golpe + .02, .22)
		return
	j.habil.suma("fue", 4.0); var cab := randf() < (.2 if pie else .35); var q := Vector3(z.p.x, z.y + (1.6 if cab else 1.2), z.p.y); var w: Dictionary = Armas.W[arma]; var D := Vector3(f.x, 0, f.y); Sonidos.una.en("slash", q, 22.0); Sonidos.una.en("splat", q, 8.0); Efectos.una.sangra(q - D * .15, D, cab and not puno); acerto = .25; acerto_cab = cab; j.zombies.ruido(p, 8.0)
	if not puno: Efectos.una.salpica(q.x + f.x * .6, q.z + f.y * .6, randf_range(.5, 1.0))
	var mul := MultiplicaDano(arma); gasta_arma(arma); golpe = minf(golpe + .02, .22)
	if j.zombies.dana(z, randf_range(w.dano[0], w.dano[1]) * mul, cab, D): j.misiones.baja(z, cab, true); Efectos.una.charco(z.p.x + f.x * .8, z.p.y + f.y * .8)
# ---------------------------------------------------------------- moverse
func _practica(dt: float) -> void: # lo que se aprende caminando, corriendo y pasando agachado junto a ellos
	if corriendo: j.habil.suma("res", dt)
	elif hs > .8: j.habil.suma("res", dt * .25)
	if pie > 0 and hs > .3:
		var P := Vector2(p.x, p.z)
		for z: Zombies.Zombi in j.zombies.zs: if z.vivo and not z.sigue and z.p.distance_squared_to(P) < 625.0: j.habil.suma("sig", dt * 1.2); break
func postura(q: int) -> void:
	if not vivo or auto or p.y > suelo + .05: return
	if q and j.mundo.mojado(p): return
	pie = q; if q: b_corre = false
func salta() -> void:
	if not vivo: return
	if auto: j.autos.claxon(); return
	if pie > 0: postura(0); return
	if prep >= 0.0: return
	if p.y > suelo + .05 and coyote <= 0.0: quiere_salto = .12; return
	if vel.length() < 1.5 and p.y <= suelo + .05: prep = 0.0; return
	_despega()
func _despega() -> void:
	prep = -1.0; en_aire = true; aire_c = clampf((hs - 1.2) / 3.4, 0, 1); vy = 5.2 - .25 * aire_c; if hs > 1.0: vel *= 1.0 + .1 * aire_c
	coyote = 0.0; quiere_salto = 0.0; cima = p.y; Sonidos.una.toca("paso", 14.0)
func _conduce(dt: float, mueve: bool) -> void: # pedales o palanca: arriba acelera, abajo frena y luego va de reversa
	quieta = 0.0 if mueve else quieta + dt; var g := -palanca.y; g = 0.0 if absf(g) < .25 else signf(g) * (absf(g) - .25) / .75
	if b_gas or b_freno: g = (1.0 if b_gas else 0.0) - (1.0 if b_freno else 0.0)
	j.autos.maneja(dt, g if vivo else 0.0, palanca.x if vivo else 0.0)
	if auto == null: return
	p = j.autos.asiento(auto); suelo = p.y; vel = Vector2.ZERO; vy = 0.0; hs = 0.0; corriendo = false; apunta = false; aire = 0.0; cima = INF; apB = Esqueleto.damp(apB, 0.0, 14.0, dt); pieK = [0.0, 0.0]; rumbo = auto.ry + PI / 2; if vivo: _cuerpo_vive(dt)
func paso(dt: float) -> void:
	var mirada_antes := mirada; var e := palanca; var mag := minf(1.0, e.length()); var s := .55 if b_apunta else 1.0; cy = wrapf(cy - mirada.x * s, -PI, PI); cp = clampf(cp - mirada.y * s, -1.0, .7); mirada = Vector2.ZERO; inmune = maxf(0.0, inmune - dt); acerto = maxf(0.0, acerto - dt); dolor_r = maxf(0.0, dolor_r - dt * 1.6)
	if auto: _conduce(dt, mirada_antes != Vector2.ZERO); return
	if tarea and (b_fuego or b_apunta or (b_corre and mag > .2) or (tarea.quieto and mag > .25)): tarea = null; j.aviso("Dejaste lo que estabas haciendo")
	apunta = vivo and (b_apunta or aprieta > 0.0 or (b_fuego and not Armas.golpea(arma))); if b_corre and pie > 0 and mag > .2: postura(0)
	var M: Mundo = j.mundo; var moja := M.mojado(p); if moja and pie > 0: pie = 0
	corriendo = vivo and b_corre and mag > .2 and energia > 1.0 and not apunta and pie == 0 and not moja
	if energia <= 1.0 and b_corre and mag > .2 and not cansado: cansado = true; j.aviso("Estás agotado")
	if energia > 20.0: cansado = false
	var dir := e.rotated(-cy); var v := 0.0
	if vivo and mag > .1: v = (.86 if hp < 25.0 else 1.0) * (5.4 if corriendo else (2.0 if apunta else 2.6) * ([1.0, .55, .28][pie] as float) * (.5 if tarea else 1.0) * (.45 + .55 * mag)) * (.55 if moja else 1.0) * cuesta
	var ctl := 1.4 if p.y > suelo + .05 else 10.0; vel = vel.lerp(dir.normalized() * v if mag > .1 else Vector2.ZERO, 1.0 - exp(-ctl * dt)); var sube := .45 if vy == 0.0 else .05; var P := M.empuja(Vector2(p.x, p.z) + vel * dt, .38, p.y, sube, [1.7, 1.2, .6][pie]); var real := P.distance_to(Vector2(p.x, p.z)) / maxf(dt, 1e-4); p.x = P.x; p.z = P.y
	if prep >= 0.0:
		prep += dt
		if not vivo or pie > 0: prep = -1.0
		elif prep >= .12: _despega()
	suelo = M.piso(P, p.y + sube - .05)
	if M.afuera: var u := clampf((suelo - p.y) / maxf(real * dt, .01), 0.0, 3.0) if real > .5 and vy == 0.0 else 0.0; cuesta = lerpf(cuesta, clampf(1.2 - .55 * u, .3, 1.0), minf(1.0, dt * 6.0)) # de subida se avanza menos
	if vy == 0.0 and p.y > suelo and p.y - suelo < .45: p.y = suelo
	if vy != 0.0 or p.y > suelo:
		cima = p.y if cima == INF else maxf(cima, p.y); vy = maxf(vy - (15.0 if vy > 0.0 else 21.0) * dt, -30.0); p.y += vy * dt
		if p.y <= suelo:
			var q := sqrt(24.0 * maxf(0.0, cima - suelo)); p.y = suelo; vy = 0.0; cima = INF; coyote = .12; en_aire = false; cae = clampf((q - 2.0) / 7.0, .3, 1.0); cae_t = 0.0
			if q > 3.0: Sonidos.una.toca("corre", 12.0)
			if q > 11.5: golpeado(roundi((q - 10.5) * 7.0), "caida")
			if q > 9.0: vel *= .35
			if quiere_salto > 0.0 and vivo and pie == 0: _despega()
	else: p.y = suelo; cima = INF; coyote = .12
	coyote = maxf(0.0, coyote - dt); quiere_salto = maxf(0.0, quiere_salto - dt); hs = vel.length(); var vola := p.y > suelo + .05
	if vola and not en_aire and aire < .05: aire_c = clampf((hs - 1.2) / 3.4, 0, 1)
	aire = Esqueleto.damp(aire, 1.0 if vola else 0.0, 22.0 if vola else 30.0, dt); cae_t += dt; hs = minf(hs, maxf(real, hs * .3)) if not vola else hs
	var meta := rumbo
	if apunta: meta = cy + PI
	elif tarea and tarea.mira.length() > .2: meta = atan2(tarea.mira.x, tarea.mira.y)
	elif vel.length() > .3: meta = atan2(vel.x, vel.y)
	if sw >= 0.0 and sw < .3: meta = rumbo
	if vivo: rumbo += angle_difference(rumbo, meta) * minf(1.0, dt * (18.0 if apunta else 10.0))
	apB = Esqueleto.damp(apB, 1.0 if apunta else 0.0, 14.0, dt); pieK[0] = Esqueleto.damp(pieK[0], 1.0 if pie == 1 else 0.0, 10.0, dt); pieK[1] = Esqueleto.damp(pieK[1], 1.0 if pie == 2 else 0.0, 8.0, dt)
	if vivo: _cuerpo_vive(dt)
	dibuja(dt)
func combate(dt: float) -> void: # después de acomodar la cámara: la bala sale por el centro de la mira
	cd -= dt; aprieta -= dt; if auto: return
	if vivo and b_fuego and cd <= 0.0 and not tarea and (apB > .55 or Armas.golpea(arma)): dispara()
	if sw >= 0.0:
		sw += dt; if not pego and sw >= .17: conecta()
		if sw > SWING: sw = -1.0
	if recarga > 0.0:
		recarga -= dt; if recarga <= 0.0: var n: int = mini(Armas.W[arma].cargador - carg[arma], reserva()); carg[arma] += n; balas[Armas.W[arma].bala] -= n; j.hud.sucio = true
	if sola > 0.0:
		sola -= dt; if sola <= 0.0 and not Armas.golpea(arma) and carg[arma] == 0: recargar()
func _cuerpo_vive(dt: float) -> void: # hambre, sed, cansancio, pasos y trabajos con tiempo
	comida = maxf(0.0, comida - dt * .5 * 100.0 / 2880.0); agua = maxf(0.0, agua - dt * .5 * 100.0 / 1600.0); var mal := comida <= 0.0 or agua <= 0.0; energia = clampf(energia + dt * (-11.0 * j.habil.cansa() if corriendo else (3.0 if hs > .5 else 7.0) * j.habil.repone()), 0, 100); _practica(dt)
	if mal:
		if energia > 40.0: energia = maxf(40.0, energia - dt * 9.0)
		hp -= dt * .15; if hp <= 0.0: muere("Moriste de sed." if agua <= 0.0 else "Moriste de hambre."); return
	if hp < 30.0:
		latido -= dt; if latido < 0.0: latido = .55 if hp < 15.0 else .85; Sonidos.una.toca("latido", -3.0, 1.0, 1.0)
	if hs > .6 and p.y <= suelo + .05:
		pasos -= dt * hs / (2.6 if corriendo else 1.5); if pasos <= 0.0: pasos = .5; Sonidos.una.toca(("corre" if corriendo else "paso") + ("-in" if j.mundo.cuarto(Vector2(p.x, p.z), p.y) != null else ""), (9.0 if corriendo else 11.0) - 5.0 * pie)
	if tarea:
		tarea.t += dt / (j.habil.trabajo() if tarea.k in ["tala", "cava", "arma"] else 1.0)
		while tarea.i < tarea.son.size() and tarea.t >= tarea.son[tarea.i][0]: Sonidos.una.toca(tarea.son[tarea.i][1], 14.0); tarea.i += 1
		if tarea.t >= tarea.dur:
			var f := tarea.fin; if tarea.k in ["tala", "cava", "arma"]: j.habil.suma("fue", 12.0 if tarea.k == "tala" else 5.0)
			tarea = null; f.call(); j.hud.sucio = true
# ---------------------------------------------------------------- cuerpo
static func _curva(t: float) -> float: return 1.0 - (1.0 - t / .15) ** 2 if t < .15 else 1.0 if t < .2 else 1.0 - clampf((t - .2) / .22, 0, 1) ** .8
func dibuja(dt: float) -> void:
	var c := pj; c.position = p; c.rotation = Vector3(0, rumbo, 0); e_dolor -= dt; var s := sexo + "."
	if not vivo:
		if e_vivo: e_vivo = false; c.X = null; c.metas = Callable(); c.recarga_f = Callable(); c.rec_t = -1.0; c.empuna("", null); c.brazos.clear(); c.sumaB = 0.0; c.mira("", 0); pw = 0.0; cargT = -1.0; c.accion(s + "die", {"queda": true, "ent": .16}); for o: Node3D in armas.values() + [lata, botella]: o.visible = false
		c.avanza(dt, 0); c.pose(); if ropero: ropero.sigue()
		return
	if not e_vivo: e_vivo = true; c.acc = null
	var k: String = Persona.DE.get(arma, ""); var mel := k in Persona.GOLPE; var herido := hp < 25.0; var libre := tarea != null or (herido and not apunta and not pie and not mel and c.rec_t < 0.0 and cargT < 0.0 and sw < 0.0) or (pie == 2 and mel); var g: Arma = armas.get(arma) if not libre else null
	for x: String in herr: herr[x].visible = false
	if tarea and tarea.k in ["tala", "arma"]: k = "hacha" if tarea.k == "tala" else "martillo"; libre = false; g = _herramienta(k)
	c.empuna("" if libre else k, g); if g: g.visible = true
	if pie == 2 and e_pie != 2: c.accion(s + "drop", {"solo": "todo", "desde": .45 if e_pie == 1 else .1, "vel": 1.7, "ent": .12, "sal": .22})
	elif pie != 2 and c.acc and c.acc.n.ends_with(".drop"): c.acc = null
	e_pie = pie; var pu := arma == "mano" and not tarea and sw >= 0.0 and sw < .42; if pu and (e_sw < 0.0 or sw < e_sw): pm = 9 if pm == 28 else 28
	pt = .7 if pu else pt - dt; pw = Esqueleto.damp(pw, 1.0 if pt > 0.0 and not tarea else 0.0, 14.0, dt); pe = _curva(sw) if pu else 0.0
	if tarea and tarea.k == "tala" and tarea.i < tarea.son.size() and tarea.t >= tarea.son[tarea.i][0] - .17 and golpe_i != tarea.i: golpe_i = tarea.i; c.accion(s + "slash.hacha", {"desde": .17, "ent": .07, "sal": .25, "solo": "todo"})
	elif not tarea: golpe_i = -1
	c.junta = Esqueleto.damp(c.junta, 1.0 if tarea and tarea.k == "tala" else 0.0, 12.0, dt); c.junta_de = s + "M.guard"
	if sw >= 0.0 and (e_sw < 0.0 or sw < e_sw) and mel: c.accion(s + ("slash." + k if k in Persona.DOS else "slash"), {"desde": .17 + sw, "ent": .07, "sal": .25, "solo": "arriba" if hs > .6 or pie else "todo"})
	e_sw = sw; var atras := apunta and vel.dot(Vector2(sin(rumbo), cos(rumbo))) < -.4; var prepW := clampf(prep / .09, 0, 1) if prep >= 0.0 else 0.0
	c.postura({"k": "" if libre else k, "v": hs, "atras": atras, "pie": 1 if tarea and tarea.k in ["revisa_bajo", "fuego"] else pie, "ap": (1.0 if tarea.k == "tala" else 0.0) if tarea else maxf(1.0 if apunta else 0.0, pw if arma == "mano" and pie != 2 else 0.0), "yaw": angle_difference(rumbo, cy + PI), "pitch": cp + .035, "corre": clampf((hs - 2.6) / 2.0, 0, 1) if corriendo else 0.0, "herido": herido, "aire": 0.0 if pie == 2 else aire, "aire_corre": aire_c, "cae": 0.0 if pie == 2 else maxf(cae * maxf(0.0, 1.0 - cae_t / (.16 + .22 * cae)), prepW) * (1.0 - aire)}, dt)
	_trabaja(dt)
	if tarea and tarea.k != "tala": c.metas = _come
	elif pu: c.metas = _jab
	elif c.metas == _come or c.metas == _jab: c.metas = Callable()
	c.rotation.y = rumbo + pe * (.34 if pm == 28 else -.34); c.pose(); if ropero: ropero.sigue()
	if g: c.piezas(g)
	carA = Esqueleto.damp(carA, 1.0 if cargT > .8 and cargT < 2.9 else 0.0, 14.0, dt)
	if cargT >= 0.0: _cargador(armas.rifle, dt)
	var nb := 0
	if tarea and g and herr.has(k): for x in armas: armas[x].visible = false
	for x in armas: # las demás, guardadas: largas a la espalda, cortas y machete en la cintura
		var o: Arma = armas[x]; if o == g: continue
		if not tuyas.has(x): o.visible = false; continue
		var larga: bool = not o.modelo in ["pistola", "revolver", "machete"]; o.visible = not larga or nb < 2; if o.visible: o.transform = c.guardada(o, nb)
		if larga: nb += 1
	_sostiene()
# puños cerrados al pegar: los dedos se doblan y el pulgar queda como al agarrar un mango
func _punos(s: String) -> Array:
	if punos.has(s): return punos[s]
	var re := Esqueleto.pecho_de(s + ".idle"); var L := []
	for q in [["slash.bate", 10], ["A.barreta.hand", 29]]:
		var P := Esqueleto.pecho_de(s + "." + q[0])
		for i in 15: var h: int = q[1] + i; var n := i % 3; var r: Quaternion = (P.q[h] if P else re.q[h]) if i < 3 else (re.q[h] * Quaternion(Vector3.BACK, deg_to_rad(52)) if n == 0 else Quaternion(Vector3.BACK, deg_to_rad(98 if n == 1 else 62))); L.append([h, Vector4(r.x, r.y, r.z, r.w)])
	punos[s] = L; return L
var carA := 0.0 # dedos de la izquierda alrededor del cargador
func _cierra(x: Esqueleto) -> void:
	if pw < .02 and carA < .02: return
	var L := _punos(x.set_)
	for i in L.size(): # los primeros 15 son los dedos de la izquierda
		var w := maxf(pw, carA * .6 if i < 15 else 0.0); if w < .02: continue
		var q: Array = L[i]; var a: Vector4 = x.AQ[q[0]]; var b: Vector4 = q[1]; x.AQ[q[0]] = (a * (1.0 - w) + b * (-w if a.dot(b) < 0.0 else w)).normalized()
func _muneca(x: Esqueleto) -> void: # la muñeca en línea con el antebrazo
	var w := pw * clampf(pe * 2.5, 0, 1); if w > .02: x.wq[pm] = x.wq[pm].slerp(x.wq[pm - 1] * x.bqi[pm - 1] * x.bq[pm], w)
func _jab(x: Esqueleto) -> Array: # puñetazo: sale desde la guardia hasta el frente del hombro y regresa
	var M: Esqueleto.Meta = jab[0]; var H := x.wp[pm]; var S := x.wp[pm - 2]; M.h = pm; M.w = clampf(pe * 4.0, 0, 1); M.p = H.lerp(Vector3(S.x * .45, S.y + .02, S.z + .56 / x.esc), pe); return jab
# el cargador del rifle va en la mano izquierda mientras recarga
func _cargador(g: Arma, dt: float) -> void:
	cargT += dt * cargV; var o := g.piezas[1]; var c := pj
	if cargT > 3.0 or not c.acc or not c.acc.n.ends_with("reload.ak"): cargT = -1.0; g.acomoda(); return
	if cargT < .98: return
	o.visible = not (cargT > 1.45 and cargT < 1.8); var G: Array = Esqueleto.agarres[c.set_].ak.M; var qi := c.gq.inverse(); var hq := qi * c.wq[Esqueleto.LH]; var hp_ := qi * ((c.wp[Esqueleto.LH] - c.gp) * c.esc); var mq: Quaternion = (hq * (G[1] as Quaternion).inverse()).normalized(); var mp: Vector3 = hp_ - mq * (G[0] as Vector3); o.transform = Transform3D(Basis(mq), mq * (g.p0[1] as Vector3) + mp)
# comer, beber y vendarse: los brazos van a su lugar y la mano llega de verdad a la boca
var herr := {}; var golpe_i := -1
func _herramienta(k: String) -> Arma: # las que se usan para talar y construir
	if not herr.has(k): var g := Arma.new(k); herr[k] = g; pj.add_child(g)
	return herr[k]
func _trabaja(dt: float) -> void:
	var c := pj; if not tarea and not c.X: return
	if not c.X: c.X = Esqueleto.Extra.new()
	var D := func(x: float, y: float, z: float) -> Vector3: return Vector3(x, y, z).normalized()
	var X := c.X; var q := tarea.k if tarea else ""; var busca := q.begins_with("revisa") or q == "escala"; X.wBL = Esqueleto.damp(X.wBL, 1.0 if busca or q in ["can", "med", "cava", "arma", "fuego"] else 0.0, 9.0, dt); X.wBR = Esqueleto.damp(X.wBR, 1.0 if tarea and q != "tala" else 0.0, 9.0, dt); X.incl = Esqueleto.damp(X.incl, .0 if q == "tala" else .85 if q == "cava" else .1 if q == "arma" else .26 if q == "revisa" else .2 if q == "med" else .06 if tarea else 0.0, 9.0, dt)
	if tarea:
		var b := _a_boca(); var t := tarea.t
		match q:
			"can": X.bL = [D.call(.16, -.92, .3), D.call(-.38, .22, .9)]; X.bR = [D.call(-.22, -.88, .42).lerp(D.call(-.3, -.72, .62), b), D.call(.5, .2, .84).lerp(D.call(.42, .88, .25), b)]
			"med": var a := t * 5.5; X.bL = [D.call(.18, -.8, .55), D.call(-.78, .18, .6)]; X.bR = [D.call(-.2, -.84 + .05 * sin(a), .5), D.call(.66, .18 + .2 * sin(a), .7 + .14 * cos(a))]
			"revisa", "revisa_bajo": var a := t * 5.2; X.bL = [D.call(.2, -.78 + .07 * sin(a), .6), D.call(-.18 + .2 * sin(a * .7), -.05 + .16 * cos(a), .97)]; X.bR = [D.call(-.2, -.78 + .07 * sin(a + 2.1), .6), D.call(.18 + .2 * sin(a * .7 + 1.4), -.05 + .16 * cos(a + 2.1), .97)]
			"cava": var a := t * 7.4; X.bL = [D.call(.2, -.8 + .1 * sin(a), .55), D.call(-.1 + .3 * sin(a), -.62 + .36 * cos(a), .72)]; X.bR = [D.call(-.2, -.8 + .1 * sin(a + PI), .55), D.call(.1 + .3 * sin(a + PI), -.62 + .36 * cos(a + PI), .72)]
			"fuego": var a := t * 9.0; X.bL = [D.call(.16, -.72, .66), D.call(-.34, -.3 + .05 * sin(a), .9)]; X.bR = [D.call(-.16, -.72, .66), D.call(.34, -.3 + .09 * sin(a + 2.0), .9)]
			"arma": var f := fposmod((t - .35) / .62, 1.0); var u := smoothstep(0.0, .55, f) * (1.0 - smoothstep(.76, 1.0, f)); X.bL = [D.call(.14, -.62, .76), D.call(-.3, .12, .95)]; X.bR = [D.call(-.26, -.66, .7).lerp(D.call(-.5, -.1, .55), u), D.call(.2, .1, .97).lerp(D.call(.05, .96, -.1), u)]
			"escala": var a := t * 6.0; X.bL = [D.call(.2, .35 + .4 * sin(a), .8), D.call(0, .9, .42)]; X.bR = [D.call(-.2, .35 - .4 * sin(a), .8), D.call(0, .9, .42)]
			_: X.bR = [D.call(-.2, -.9, .38).lerp(D.call(-.34, -.66, .66), b), D.call(.2, .3, .93).lerp(D.call(.44, .88, .2), b)]
	elif maxf(X.wBL, X.wBR) < .01 and absf(X.incl) < .01: c.X = null
func _a_boca() -> float: # 0 = abajo, 1 = en la boca
	var t := tarea.t; var q := tarea.k
	if q == "water": return Esqueleto.ez(t / .45) * (1.0 - Esqueleto.ez((t - 1.45) / .4))
	if q in ["med", "cava", "fuego", "arma", "tala"]: return 0.0
	return maxf(Esqueleto.ez((t - .15) / .35) * (1.0 - Esqueleto.ez((t - .7) / .3)), Esqueleto.ez((t - 1.0) / .3) * (1.0 - Esqueleto.ez((t - 1.55) / .35)))
func _come(x: Esqueleto) -> Array:
	var M: Esqueleto.Meta = boca[0]; M.h = Esqueleto.RH; M.w = 0.0; if not tarea: return [M]
	var b := _a_boca(); var cab := x.wq[5] * x.bqi[5]; M.p = x.wp[5] + cab * (Vector3(-.045, -.075, .175) if tarea.k == "water" else Vector3(-.05, -.07, .15)) / x.esc; M.w = b * .92; return [M]
func _sostiene() -> void: # lata en la izquierda o botella en la derecha
	var q := tarea.k if tarea else ""; lata.visible = q == "can" and tarea.t > .1; botella.visible = q == "water" and tarea.t > .05; var c := pj
	if lata.visible: var d := (c.wp[9] - c.wp[8]).normalized(); lata.position = c.wp[9] * c.esc + d * .085 + Vector3(-.01, -.03, .02); lata.basis = Basis.IDENTITY
	if botella.visible: var b := _a_boca(); var d := (c.wp[28] - c.wp[27]).normalized(); var B := Basis(Vector3.RIGHT, -1.9 * b) * Basis(Vector3.BACK, .25 * b); botella.basis = B; botella.position = c.wp[28] * c.esc + d * .085 - B * Vector3(0, .085, 0)
# ---------------------------------------------------------------- cámara sobre el hombro, con choque contra paredes
func _tras_auto(cam: Camera3D, dt: float) -> void: # por encima y detrás; si no la mueves, se acomoda sola
	var M: Mundo = j.mundo; var v := auto
	if quieta > 1.2 and absf(v.v) > .6: cy = wrapf(cy + angle_difference(cy, v.ry - PI / 2) * minf(1.0, dt * 2.5), -PI, PI); cp = Esqueleto.damp(cp, -.22, 2.0, dt)
	camd = Esqueleto.damp(camd, v.L * .9 + 3.2, 6.0, dt); alza = Esqueleto.damp(alza, v.p.y, 12.0, dt) if absf(alza - v.p.y) < 2.0 else v.p.y; var b := Basis(Vector3.UP, cy) * Basis(Vector3.RIGHT, cp); var piv := Vector3(v.p.x, alza + v.H + .7, v.p.z); var at := b.z; var q := camd; var l := M.rayo(piv, at, q + .3); if l < q + .3: q = maxf(.8, l - .3)
	for i in 6: var t := q * (i + 1) / 6.0; var z := piv + at * t; if z.y < M.base(Vector2(z.x, z.z), alza + 1.0) + .35: q = maxf(.8, t - q / 6.0); break
	cam.position = piv + at * q; cam.basis = b * Basis(Vector3.RIGHT, golpe * .5); golpe = Esqueleto.damp(golpe, 0.0, 9.0, dt); cam.fov = Esqueleto.damp(cam.fov, 62.0 + 9.0 * clampf((absf(v.v) - 6.0) / 22.0, 0.0, 1.0), 3.0, dt)
func camara(cam: Camera3D, dt: float) -> void:
	if auto: _tras_auto(cam, dt); return
	var M: Mundo = j.mundo; camd = Esqueleto.damp(camd, 1.7 if apB > .5 else 3.3, 6.0, dt); ojo = 1.62 - .55 * pieK[0] - 1.1 * pieK[1]; alza = Esqueleto.damp(alza, p.y, 18.0, dt) if absf(alza - p.y) < .6 and vy == 0.0 else p.y; var b := Basis(Vector3.UP, cy) * Basis(Vector3.RIGHT, cp); var cabeza := Vector3(p.x, alza + ojo, p.z); var der := Vector3(cos(cy), 0, -sin(cy)); var h := (.45 + .15 * apB) * minf(1.0, camd / 1.6); var l := M.rayo(cabeza, der, h + .2); if l < h + .2: h = maxf(0.0, l - .22)
	var piv := cabeza + der * h; var at := b.z; var q := camd + golpe * 2.0; l = M.rayo(piv, at, q + .3); if l < q + .3: q = maxf(.35, l - .3)
	if at.y < 0.0: var bajo := (piv.y - suelo - .35) / -at.y; if bajo < q: q = maxf(.35, bajo)
	if M.afuera and not Mundo.es_ciudad(Vector2(p.x, p.z)): # que una loma no tape la vista
		for i in 6: var t := q * (i + 1) / 6.0; var z := piv + at * t; if z.y < M.base(Vector2(z.x, z.z), alza + 1.0) + .28: q = maxf(.35, t - q / 6.0); break
	cam.position = piv + at * q; cam.basis = b * Basis(Vector3.RIGHT, golpe * .6); golpe = Esqueleto.damp(golpe, 0.0, 9.0, dt); var w := suya(arma); cam.fov = Esqueleto.damp(cam.fov, 62.0 - ((32.0 if w.has("mira") else 12.0) if apB > .5 and not Armas.golpea(arma) else 0.0), 10.0, dt); pj.malla.visible = q > .55
