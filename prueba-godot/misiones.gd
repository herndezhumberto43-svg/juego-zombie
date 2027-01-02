class_name Misiones extends Node3D
# Las misiones: la historia, una tras otra, y la secundaria que elijas. Mismos textos, reglas y premios que el juego original.
const MAX := 40 # infectados de misión vivos a la vez
const AMBAR := Color("ffd36a"); const VERDE := Color("7fe0b4")
class Cofre extends Node3D: # la caja que hay que usar, con su haz de luz para verla de lejos
	var caja := MeshInstance3D.new(); var haz := MeshInstance3D.new(); var p := Vector2.ZERO; var y := 0.0
	func _init(c: Color) -> void:
		var q := CylinderMesh.new(); q.top_radius = .2; q.bottom_radius = .42; q.height = 60.0; q.radial_segments = 14; q.rings = 1; q.cap_top = false; q.cap_bottom = false
		haz.mesh = q; var m := ShaderMaterial.new(); m.shader = load("res://sombreado/haz.gdshader"); m.set_shader_parameter("color", c); haz.material_override = m; haz.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; add_child(caja); add_child(haz)
	func pon(a: Vector2, h: float, giro: float, c: Color) -> void: # la caja se arma en su lugar del mundo, con la misma luz que lo demás
		p = a; y = h; var b := Molde.new(); var t := Molde.de(Molde.ACERO, Color(c.r * .42, c.g * .42, c.b * .42)); var o := Basis(Vector3.UP, giro); var v := func(x: float, al: float, z: float) -> Vector3: return Vector3(a.x, h + al, a.y) + o * Vector3(x, 0, z)
		b.caja(v.call(0, .235, 0), Vector3(.82, .47, .5), Molde.TABLA, giro, .92); b.caja(v.call(0, .5, 0), Vector3(.88, .07, .56), t, giro)
		for s: float in [-1.0, 1.0]: b.caja(v.call(.3 * s, .24, 0), Vector3(.06, .485, .525), Molde.ACERO, giro)
		b.caja(v.call(0, .4, .27), Vector3(.11, .13, .03), Molde.OSCURO, giro); caja.mesh = b.malla(); haz.position = Vector3(a.x, h + 30.0, a.y); visible = true
class Pista: # una de las dos filas de misiones
	var sec := false; var cur := 0; var paso := 0; var va := false; var t := 0.0; var pt := 0.0; var base := {}; var cofre: Cofre; var puesto := false; var firme := false; var vio := -1; var salio := false; var salen: Array[Zombies.Zombi] = []; var pend := ""; var queda := -1.0; var ola := 0.0; var espera := 2.0; var cerca := 0; var hp0 := 100.0; var auto0 := -1.0; var mato := false; var zonas := {}; var sigue_en := 0
var j: Node3D; var H := Pista.new(); var S := Pista.new(); var P := [H, S]; var cuenta := {}; var hechas := {}; var fallas := 0; var aviso_t := 0.0; var viales := 0; var calla := false # calla: las pruebas que no son de misiones
func _init(juego: Node3D) -> void: j = juego
func prepara() -> void:
	S.sec = true; S.cur = -1
	for t: Pista in P: t.cofre = Cofre.new(VERDE if t.sec else AMBAR); add_child(t.cofre); var p := Vector2(-63, 55) if t.sec else Vector2(-63, 53); t.cofre.pon(p, j.mundo.base(p), .3, VERDE if t.sec else AMBAR) # a la vista durante la carga, para que su material ya esté listo
func esconde() -> void: for t: Pista in P: t.cofre.visible = t.puesto
# ---------------------------------------------------------------- lo que los demás preguntan
func de(t: Pista) -> Dictionary:
	if t.sec: return Historia.D[t.cur] if t.cur >= 0 else {}
	return Historia.H[t.cur] if t.cur < Historia.H.size() else {}
func capitulo() -> int: return Historia.H[H.cur].ch if H.cur < Historia.H.size() else 7
func lugar(k: String) -> Vector2: return Historia.LUGAR[k]
func abierta(i: int) -> String: # "" si se puede jugar; si no, por qué
	var m: Dictionary = Historia.D[i]
	if m.req > capitulo(): return "Se abre en el capítulo %d" % m.req
	if m.get("prev") != null and not hechas.has(Historia.D[m.prev].id): return "Después de «%s»" % Historia.D[m.prev].name
	return ""
func cumple(c: String) -> bool: # las condiciones de la historia, con el nombre que les puso historia.py
	var col: Colonia = j.colonia; var yo: Jugador = j.yo; var q := c.split(" ")
	match q[0]:
		"etapa1", "etapa2", "etapa3": return col.etapa >= int(c.right(1))
		"hora": var h: float = j.tiempo.hora(); return h >= float(q[1]) or h < float(q[2])
		"hecho": return col.obra.hecho.has(q[1])
		"todo": return ["tower", "lights", "tank", "beds", "armor"].all(func(k): return col.obra.hecho.has(k))
		"salio": return col.gente.afuera().size() > 0
		"maneja": return yo.auto != null
		"agua5": return yo.agua > 5.0
		"alto": return yo.p.y > 30.0
		"radio": return col.obra.radio >= 1
		"perro": return j.con_perro()
		"cita", "bengala", "rescatado": return j.rescate_va(c)
		"coleccion": return Historia.D.all(func(m): return hechas.has(m.id) or not m.name in ["Cómics", "Grabadora 1", "Grabadora 2", "Grabadora 3"])
	return false
func tienes(k: String) -> int: # lo que traes más lo de la bodega
	k = k.trim_prefix("mat."); var n: int = j.yo.tengo(k) + j.colonia.guardado(k); return n + (j.yo.tengo("cooked") + j.colonia.guardado("cooked") if k == "can" else 0)
# ---------------------------------------------------------------- lo que va pasando: baja, revisa, tala, destaza, asa, habla
func ev(k: String, quien := "") -> void:
	cuenta[k] = cuenta.get(k, 0) + 1
	if quien != "": cuenta[k + ":" + quien] = cuenta.get(k + ":" + quien, 0) + 1
func baja(z: Zombies.Zombi, cabeza := false, golpe := false) -> void: baja_en(z.p, z.mil, cabeza, golpe)
func baja_en(p: Vector2, mil := false, cabeza := false, golpe := false) -> void: # eliminaste a uno
	j.yo.bajas += 1; ev("kill")
	if mil: ev("killMil")
	if golpe: ev("killMelee")
	if cabeza: ev("killHead")
	if j.yo.bajas % 25 == 0: gana(10, "")
	for t: Pista in P:
		if not t.va: continue
		t.mato = true; var s: Dictionary = de(t).steps[t.paso]
		if s.k == "kill" and s.has("at") and p.distance_to(lugar(s.at)) < s.get("r", 60): t.cerca += 1
func gana(n: int, por: String) -> void:
	viales += n; if por != "": j.aviso("+%d Viales · %s" % [n, por], 3.0)
	j.hud.sucio = true
func _clave(s: Dictionary) -> String: return "killMelee" if s.get("melee") else "killHead" if s.get("head") else "killMil" if s.get("mil") else "kill"
func van(t: Pista, s: Dictionary) -> int: # cuánto llevas de lo que se cuenta
	match s.k:
		"kill": return t.cerca if s.has("at") else cuenta.get(_clave(s), 0) - t.base.get(_clave(s), 0)
		"search": return cuenta.get("search", 0) - t.base.get("search", 0)
		"ev": return cuenta.get(s.e, 0) - t.base.get(s.e, 0)
		"have": return tienes(s.what)
		"zones": return t.zonas.size()
	return 0
# ---------------------------------------------------------------- poner cosas en el mundo
func alto(p: Vector2) -> float: # el piso de verdad: dentro de una casa va más arriba que el terreno, y en el muelle se pisa sobre las tablas
	var b: float = j.mundo.base(p); var y: float = j.mundo.piso(p, b + .7)
	for k: Mundo.Caja in j.mundo.cerca(p): if k.y1 > y and k.y1 < b + 1.2 and minf(k.h.x, k.h.y) > 1.2: var d := p - k.c; if absf(d.dot(k.u)) < k.h.x and absf(d.dot(k.v)) < k.h.y: y = k.y1
	return y
func sitio(c: Vector2) -> Vector2: # cerca de ahí, donde quepas y no esté en el agua
	var r := 0.0; var M: Mundo = j.mundo
	while r < 34.0:
		for k in (10 if r > 0.0 else 1):
			var p := c + Vector2.from_angle(k / 10.0 * TAU + r) * r; var y := alto(p)
			if M.empuja(p, .75, y, .3).distance_to(p) < .02 and not M.dentro(Vector3(p.x, y + .75, p.y), .1) and not M.mojado(Vector3(p.x, y, p.y)): return p
		r += 2.5
	return c
func salen(t: Pista, c: Vector2, n: int, r0: float, r1: float, corre := false, mil := false) -> void:
	var M: Mundo = j.mundo; var hay := 0
	for z: Zombies.Zombi in H.salen + S.salen: if z.vivo and j.zombies.zs.has(z): hay += 1
	for i in n:
		if hay >= MAX or Paleta.una.libres.size() < 30: return
		for k in 40: # en un puente o en la orilla casi todo es agua: hay que buscar más
			var p := c + Vector2.from_angle(randf() * TAU) * randf_range(r0, r1); var y := M.base(p)
			if M.empuja(p, .5, y).distance_to(p) > .01 or M.dentro(Vector3(p.x, y + .8, p.y), .1) or M.mojado(Vector3(p.x, y, p.y)) or (k < 6 and p.distance_to(j.colonia.yo2()) < 12.0) or (j.colonia.cercado() and j.colonia.en_plaza(p, 1.5)): continue
			var z: Zombies.Zombi = j.zombies.crea(p, mil); z.fijo = true; z.rumbo = atan2(c.x - p.x, c.y - p.y)
			if corre: z.corre = true; z.hp = minf(z.hp, 70.0)
			t.salen.append(z); hay += 1; break
func quita_cofre(t: Pista) -> void: t.puesto = false; t.cofre.visible = false
# ---------------------------------------------------------------- empezar, avanzar, terminar
func _empieza_paso(t: Pista) -> void:
	var s: Dictionary = de(t).steps[t.paso]; quita_cofre(t); t.pt = 0.0; t.salen.clear(); t.queda = -1.0; t.ola = 0.0; t.cerca = 0; t.salio = false; t.pend = s.get("spawnAt", ""); t.zonas.clear(); t.base = cuenta.duplicate(); t.base["casa"] = j.colonia.gente.casa().size(); t.base["min"] = j.tiempo.min_
	if s.k == "rescue" and j.colonia.pendiente == null and j.colonia.sigue < Gente.LISTA.size(): j.colonia.luego(3.0, func(): if j.colonia.pendiente == null: j.colonia.pide_ayuda())
	if s.k == "use": t.puesto = true; t.firme = false; _pon_cofre(t, s)
func _pon_cofre(t: Pista, s: Dictionary) -> void:
	var p := sitio(lugar(s.at)); var y := alto(p); if t.cofre.visible and t.cofre.p.distance_to(p) < .05 and absf(t.cofre.y - y) < .03: return
	t.cofre.pon(p, y, fposmod(p.x * 1.7 + p.y, TAU), VERDE if t.sec else AMBAR)
func premio(m: Dictionary) -> String:
	var rw: Dictionary = m.rw; var L: PackedStringArray = []; var yo: Jugador = j.yo; var B := false
	if rw.get("v", 0): viales += rw.v; L.append("+%d Viales" % rw.v)
	var C := {}
	for k: String in ["med", "can", "water"]: if rw.has(k): C[k] = rw[k]
	for k: String in rw.get("mat", {}): C[k] = rw.mat[k]
	for k: String in C:
		var n: int = C[k]; var c := mini(n, yo.cabe(k)); L.append(Lugares.dice(k, n)); if c > 0: yo.pon(k, c)
		if n > c: j.colonia.mete(k, n - c); B = true
	for k: String in rw.get("ammo", {}): yo.balas[k] = yo.balas.get(k, 0) + rw.ammo[k]; L.append("%d %s" % [rw.ammo[k], {"pistol": "balas de pistola", "rifle": "balas de rifle", "shells": "cartuchos", "bolts": "virotes"}[k]])
	if rw.has("weapon"): yo.da_arma(rw.weapon); L.append(Armas.W[rw.weapon].n.to_lower())
	j.hud.sucio = true; return " · ".join(L) + (" · lo que no cupo está en la bodega" if B else "")
func _completa(t: Pista) -> void:
	var m := de(t); quita_cofre(t); _alumbra(m); hechas[m.id] = true; var s := premio(m); Sonidos.una.toca("toma", 6.0); j.hud.cartel.di(["SECUNDARIA COMPLETADA" if t.sec else "MISIÓN COMPLETADA", 0, m.name, s, VERDE if t.sec else Color("9ad66a")], 5.0)
	if t.sec: t.cur = -1
	else: t.cur += 1
	t.paso = 0; t.va = false; t.espera = 4.5; j.guardado.guarda()
var porque := ""
func _falla(t: Pista, por: String) -> void:
	porque = por; var m := de(t); quita_cofre(t); _alumbra(m); _lluvia(t, false); j.hud.cartel.di(["SECUNDARIA FALLIDA" if t.sec else "MISIÓN FALLIDA", 0, m.name, (por + " Vuelve a intentarlo.").strip_edges(), Interfaz.ROJO], 4.5); fallas += 1; t.paso = 0; t.va = false; t.espera = 5.0
func _lluvia(t: Pista, si: bool) -> void:
	if si: t.sigue_en = 1; j.tiempo.pon_lluvia(true, "agit", false)
	elif t.sigue_en: t.sigue_en = 0; j.tiempo.pon_lluvia(false, "", false)
func juega(i: int) -> bool: # empezar una secundaria
	if hechas.has(Historia.D[i].id) or abierta(i) != "": return false
	deja(); S.cur = i; S.espera = .3; return true
func _alumbra(m: Dictionary) -> void: if m.get("nolight"): j.tiempo.apagada = false
func deja() -> void: _alumbra(de(S)); quita_cofre(S); _lluvia(S, false); S.cur = -1; S.va = false; S.paso = 0; S.sigue_en = 0
func visto() -> bool: # alguno te viene persiguiendo de cerca
	var p: Vector2 = j.colonia.yo2(); return j.zombies.zs.any(func(z): return z.sigue and z.p.distance_to(p) < 40.0)
# ---------------------------------------------------------------- cada cuadro
func paso(dt: float) -> void:
	if calla: return
	aviso_t -= dt; for t: Pista in P: _vive(t, dt)
func _vive(t: Pista, dt: float) -> void:
	if t.espera > 0.0: t.espera -= dt; return
	var m := de(t); if m.is_empty(): return
	var yo: Jugador = j.yo
	if not t.va:
		if not yo.vivo or j.hud.ocupada(): return
		t.va = true; t.t = 0.0; t.mato = false; t.hp0 = yo.hp; t.auto0 = -1.0; if m.get("nolight"): j.tiempo.apagada = true # empieza con la linterna apagada
		j.hud.cartel.di([("SECUNDARIA · " + String(Historia.CLASES[m.cat]).to_upper()) if t.sec else "CAPÍTULO %d · MISIÓN %d" % [m.ch, t.cur + 1], m.stars, m.name, m.desc, VERDE if t.sec else AMBAR], 6.0); _empieza_paso(t)
	t.t += dt; t.pt += dt; var s: Dictionary = m.steps[t.paso]; var yo2: Vector2 = j.colonia.yo2(); var h: float = j.tiempo.hora()
	if t.pend != "" and not j.alcan.abajo and yo2.distance_to(lugar(t.pend)) < 70.0: salen(t, lugar(t.pend), s.get("spawnN", 6), 15, 40); t.pend = ""
	if m.get("nocrash") and yo.auto and t.auto0 < 0.0: t.auto0 = yo.auto.hp
	var mal := ""
	if not yo.vivo: mal = "Caíste."
	elif m.has("limit") and t.t > m.limit: mal = "Se acabó el tiempo."
	elif m.get("stealth") and visto(): mal = "Te vieron."
	elif m.get("nohit") and yo.hp < t.hp0 - .5: mal = "Te hirieron."
	elif m.get("nokill") and t.mato: mal = "Eliminaste a alguien."
	elif m.get("nolight") and not j.tiempo.apagada: mal = "Prendiste la linterna."
	elif m.get("nocrash") and yo.auto and yo.auto.hp < t.auto0 - 1.0: mal = "Chocaste."
	elif s.has("keep") and not cumple(s.keep): mal = s.get("fail", "")
	elif s.has("before") and h >= s.before and h < s.before + 1 and t.pt > 5.0: mal = "Oscureció."
	if mal != "" or not yo.vivo: _falla(t, mal); return
	t.hp0 = maxf(t.hp0, yo.hp) if m.get("nohit") else t.hp0
	if not _cumplido(t, s, yo2, dt): return
	if s.has("after"): j.aviso(s.after, 7.0)
	if t.queda >= 0.0: _lluvia(t, false)
	t.paso += 1
	if t.paso >= m.steps.size(): _completa(t)
	else: Sonidos.una.toca("toma", -2.0); _empieza_paso(t)
func _cumplido(t: Pista, s: Dictionary, yo2: Vector2, dt: float) -> bool:
	var yo: Jugador = j.yo; var c: Vector2 = lugar(s.at) if s.has("at") else yo2; var d := yo2.distance_to(c) if not j.alcan.abajo or not s.has("at") else 1e6; var r: float = s.get("r", 30) # por debajo de un lugar no es estar ahí
	match s.k:
		"go":
			if s.has("run") and not t.salio: t.salio = true; salen(t, yo2, s.run, 25, 40, true)
			return d < s.get("r", 15) and (not s.get("drive") or yo.auto != null)
		"kill": return van(t, s) >= s.n and (not s.get("dog") or cumple("perro"))
		"clear":
			if d < r + 45.0 and t.salen.is_empty(): var en: bool = j.colonia.en_plaza(c); salen(t, c, s.n, Plaza.R + 3.0 if en else 8.0, maxf(r - 1.0, Plaza.R + 8.0) if en else r * .8, false, s.get("mil", false)) # en el refugio salen por fuera de la cerca
			var V := t.salen.filter(func(z): return z.vivo)
			if V.size() and not V.any(func(z): return j.zombies.zs.has(z)): t.salen.clear(); return false # te fuiste y se quitaron: vuelven a salir
			return t.salen.size() > 0 and V.is_empty() and not j.zombies.zs.any(func(z): return z.p.distance_to(c) < r)
		"use":
			if t.puesto and j.cuadro % 10 == 0 and (not t.firme or t.vio != j.mundo.n_cajas): # de lejos el lugar aún no tiene sus muebles ni su piso: al acercarte se acomoda la caja, y otra vez si después llegó algo que faltaba
				var dc := yo2.distance_to(t.cofre.p); if dc < 60.0 and (dc > 2.5 or not t.firme or j.mundo.dentro(Vector3(t.cofre.p.x, t.cofre.y + .75, t.cofre.p.y), .1)): t.vio = j.mundo.n_cajas; _pon_cofre(t, s); t.firme = t.firme or dc < 14.0
			if t.puesto and s.has("spawnN") and not t.salio and not j.alcan.abajo and yo2.distance_to(t.cofre.p) < 45.0: t.salio = true; salen(t, t.cofre.p, s.spawnN, 18, 35)
			return not t.puesto
		"hold":
			if t.queda < 0.0: t.queda = s.sec; if s.get("rain"): _lluvia(t, true)
			if d < r: t.queda -= dt
			elif aviso_t <= 0.0: aviso_t = 4.0; j.aviso("Regresa: tienes que aguantar ahí.")
			t.ola -= dt
			if t.ola <= 0.0: t.ola = s.get("every", 10); salen(t, c, s.get("n", 3), 40, 60, true); j.zombies.ruido(Vector3(c.x, j.mundo.base(c), c.y), 120.0)
			if t.queda <= 0.0: t.queda = 0.0; return true
			return false
		"until": return cumple(s.f)
		"search", "ev", "have": return van(t, s) >= s.n
		"zones":
			if j.zona != "": t.zonas[j.zona] = true
			return t.zonas.size() >= s.n
		"talk": for k: String in cuenta: if k.begins_with("habla:") and k.contains(s.who) and cuenta[k] > t.base.get(k, 0): return true
		"rescue": return j.colonia.gente.casa().size() - t.base.casa >= s.n or (j.colonia.pendiente == null and j.colonia.sigue >= Gente.LISTA.size())
		"wait": return j.tiempo.min_ - t.base.min >= s.min
	return false
# ---------------------------------------------------------------- usar la caja de la misión
func cofre_cerca(yo: Jugador) -> Pista:
	var q := Vector2(yo.p.x, yo.p.z)
	for t: Pista in P: if t.va and t.puesto and q.distance_to(t.cofre.p) < 2.2 and absf(yo.p.y - t.cofre.y) < 1.6: return t
	return null
func letrero(yo: Jugador) -> String: var t := cofre_cerca(yo); return de(t).steps[t.paso].label if t else ""
func usa(yo: Jugador) -> void:
	var t := cofre_cerca(yo); if t == null or yo.tarea or not yo.vivo or yo.p.y > yo.suelo + .05: return
	var s: Dictionary = de(t).steps[t.paso]; var T := Jugador.Tarea.new(); T.k = "revisa_bajo"; T.dur = s.get("dur", 2); T.texto = s.label; T.quieto = true; T.mira = t.cofre.p - Vector2(yo.p.x, yo.p.z); yo.b_apunta = false; yo.b_corre = false; var u := .25
	while u < T.dur - .2: T.son.append([u, "venda"]); u += .85
	T.fin = func():
		if t.puesto: quita_cofre(t)
		ev("use")
	yo.tarea = T
# ---------------------------------------------------------------- lo que se ve: el recuadro y los mapas
static func lejos(d: float) -> String: return ("%.1f km" % (d / 1000.0)).replace(".0 ", " ") if d >= 1000.0 else "%d m" % (roundi(d / 10.0) * 10)
func seccion(t: Pista) -> Dictionary:
	var m := de(t); if m.is_empty() or not t.va or t.espera > 0.0: return {}
	var L := []; var yo2: Vector2 = j.colonia.yo2()
	for i in t.paso: L.append([m.steps[i].txt, true])
	var s: Dictionary = m.steps[t.paso]; var x: String = s.txt
	if s.k in ["kill", "search", "have", "zones"] or (s.k == "ev" and s.n > 1): x += " (%d de %d)" % [mini(s.n, van(t, s)), s.n]
	elif s.k == "wait": x += " · %d h" % maxi(0, ceili((s.min - (j.tiempo.min_ - t.base.min)) / 60.0))
	elif s.k == "clear" and t.salen.size(): x += " (quedan %d)" % t.salen.filter(func(z): return z.vivo).size()
	elif s.k == "hold" and t.queda >= 0.0: x += " · %d s" % ceili(t.queda)
	var q := marca(t); var d := yo2.distance_to(q.p) if q else 0.0
	if d > 40.0 and s.k != "kill": x += " · " + lejos(d)
	L.append([x, false])
	if m.has("limit"): L.append(["Te quedan %d s" % maxi(0, ceili(m.limit - t.t)), "regla"])
	for r in [["stealth", "Que no te vean"], ["nohit", "Sin recibir daño"], ["nokill", "Sin eliminar a nadie"], ["nolight", "Sin linterna"], ["nocrash", "Sin chocar"]]: if m.get(r[0]): L.append([r[1], "regla"])
	return {"t": m.name.to_upper() if t.sec else "%d · %s" % [t.cur + 1, m.name.to_upper()], "c": VERDE if t.sec else AMBAR, "L": L}
func junta(o: Dictionary) -> Dictionary: # el recuadro completo: avisos del refugio, historia, secundaria y leña
	var X := []; var a := seccion(H); var b := seccion(S); var r := {"t": o.t, "c": Interfaz.HUESO, "L": o.L.filter(func(l): return not (l[1] is bool and l[1]))}
	if a:
		var s: Dictionary = de(H).steps[H.paso]
		if s.k == "until" and String(s.f).begins_with("etapa"): a.L = a.L.slice(0, -1) + r.L # esta misión es el trabajo del refugio: se ve paso por paso
		elif s.k == "rescue" or String(s.get("f", "")) == "salio": a.L += o.L.filter(func(l): return l[1] == null)
		X.append(a)
	elif r.L.size(): X.append(r)
	if b: X.append(b)
	var u: Dictionary = j.rescate.objetivo(); if u: X = [u] + (X if j.rescate.fase == "cita" else []) # lo más urgente va primero; en la pista, solo eso
	o["X"] = X; return o
func marca(t: Pista) -> Dictionary:
	var m := de(t); if m.is_empty() or not t.va or t.espera > 0.0: return {}
	var s: Dictionary = m.steps[t.paso]; var q := {"n": m.name, "c": VERDE if t.sec else AMBAR}
	if t.puesto: q["p"] = t.cofre.p; return q
	if s.k in ["go", "clear", "hold", "kill"] and s.has("at"): q["p"] = lugar(s.at); return q
	if s.k == "talk" and s.get("who", "") == "Bajar a la alcantarilla" and not j.alcan.abajo: q["p"] = j.alcan.coladera(j.colonia.yo2()); return q # la coladera más cercana
	if s.k == "talk" and s.has("near"): q["p"] = lugar(s.near); return q
	return {}
func marcas() -> Array: return P.map(marca).filter(func(q): return not q.is_empty())
# ---------------------------------------------------------------- guardar
func guarda() -> Dictionary: return {"c": H.cur, "p": _p(H), "s": S.cur, "sp": _p(S), "h": PackedStringArray(hechas.keys()), "f": fallas, "v": viales}
func _p(t: Pista) -> int: # en las que tienen reglas o reloj se vuelve a empezar
	var m := de(t); return 0 if m.is_empty() or ["limit", "stealth", "nohit", "nokill", "nolight", "nocrash"].any(func(k): return m.has(k)) else t.paso
func carga(d: Dictionary) -> void:
	hechas.clear(); for k: String in d.get("h", []): hechas[k] = true
	H.cur = clampi(d.get("c", 0), 0, Historia.H.size()); S.cur = clampi(d.get("s", -1), -1, Historia.D.size() - 1); fallas = d.get("f", 0); viales = d.get("v", 0); H.paso = d.get("p", 0); S.paso = d.get("sp", 0)
	for t: Pista in P: t.va = false; t.espera = 2.0; var m := de(t); if m.is_empty() or t.paso >= m.steps.size(): t.paso = 0
func ponte_al_dia() -> void: # una partida de antes de las misiones: se saltan, sin premio, las que ya estaban cumplidas
	while H.cur < Historia.H.size():
		var m: Dictionary = Historia.H[H.cur]; if not m.steps.all(func(s): return s.k == "until" and cumple(s.f)): break
		hechas[m.id] = true; H.cur += 1
