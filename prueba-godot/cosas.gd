class_name Cosas extends Node3D
# Lo que hay en el suelo: comida, agua, botiquines, munición, armas y los montones que dejas.
class Monton:
	var n := -1; var p: Vector3; var it := {}; var w := []; var nodo: Node3D = null
var j: Node3D; var L: Array[Monton] = []; var cel := {}; var mallas := {}; var vistos: Array[Monton] = []; var turno := 0; var n := 0; var siembra := true; var semilla := []; var idos := {}; var mios := {} # para guardar: los que ya no están, y los que dejaste o cambiaste
func _init(juego: Node3D) -> void: j = juego
func malla(k: String) -> Mesh:
	if not mallas.has(k): mallas[k] = load("res://malla/c_%s.res" % k)
	return mallas[k]
func pon(p: Vector3, it: Dictionary, w := []) -> Monton:
	var m := Monton.new(); m.p = p; m.it = it; m.w = w; L.append(m)
	if siembra: m.n = n; n += 1; semilla.append([p, it.duplicate(), w.size() > 0])
	else: mios[m] = true
	if p.distance_to(j.yo.p) < 40.0: vistos.append(m); pinta(m)
	return m
func repone(I, S: Array, igual: bool) -> void: # al continuar: fuera lo que te llevaste, y de vuelta lo que dejaste
	var por := {}; for m in L: if m.n >= 0: por[m.n] = m
	for i: int in I: if por.has(i): quita(por[i])
	for s: Array in S:
		var m: Monton = por.get(int(s[0])) if igual and s[0] >= 0 else null
		if m:
			m.it = s[4]; m.w = s[5]; mios[m] = true
			if m.nodo: pinta(m)
		elif s[0] < 0: pon(Vector3(s[1], s[2], s[3]), s[4], s[5])
func vuelve(p: Vector3, k: float) -> void:
	for i: int in idos.keys():
		if i >= semilla.size() or semilla[i][2] or randf() > k or semilla[i][0].distance_to(p) < 150.0: continue
		idos.erase(i); var m := Monton.new(); m.n = i; m.p = semilla[i][0]; m.it = semilla[i][1].duplicate(); L.append(m)
func quita(m: Monton) -> void:
	if m.n >= 0: idos[m.n] = true
	mios.erase(m); L.erase(m); vistos.erase(m); borra(m)
func borra(m: Monton) -> void: if m.nodo: m.nodo.queue_free(); m.nodo = null
func paso(p: Vector3) -> void: # solo lo cercano se dibuja; la lista completa se recorre de a poco
	turno += 1; var k := 24
	for i in range((turno % k) * L.size() / k, mini((turno % k + 1) * L.size() / k, L.size())):
		var m := L[i]; var d := m.p.distance_to(p)
		if m.nodo == null and d < 42.0: vistos.append(m); pinta(m)
		elif m.nodo and d > 52.0: borra(m); vistos.erase(m)
func pinta(m: Monton) -> void:
	if m.it.is_empty() and m.w.is_empty(): quita(m); return
	borra(m); m.nodo = Node3D.new(); m.nodo.position = m.p; add_child(m.nodo)
	var otros: bool = m.it.keys().any(func(k): return not k in ["can", "water", "med", "ammo"]); var i := 0; var junto: bool = m.it.size() + m.w.size() > 1
	if otros: _pieza(m, "bulto", Transform3D(Basis(Vector3.UP, m.p.x * 7.0), Vector3.ZERO))
	for k in ["can", "water", "med", "ammo"]:
		for n in mini(2, m.it.get(k, 0)): var a := i * 2.4 + m.p.x; i += 1; _pieza(m, k, Transform3D(Basis(Vector3.UP, a * 3.0), Vector3(sin(a), 0, cos(a)) * (.42 if junto or otros else 0.0)))
	for n in m.w.size(): # acostada en el piso (o sobre la mochila)
		var g := Arma.new(Persona.DE[m.w[n].k]); var b := Basis(Vector3.UP, n * 1.3 + m.p.z * 5.0) * Basis(Vector3.BACK, PI / 2); var an: float = n * 2.4 + m.p.z; g.transform = Transform3D(b, Vector3(sin(an) * .16 * n, g.tam.x * .5 + .008 + (.24 if otros and n == 0 else 0.0), cos(an) * .16 * n) - b * g.cen); m.nodo.add_child(g)
func _pieza(m: Monton, k: String, t: Transform3D) -> void: var o := MeshInstance3D.new(); o.mesh = malla(k); o.transform = t; o.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; m.nodo.add_child(o)
func cerca(p: Vector3, r := 2.3) -> Monton:
	var b: Monton = null; var bd := r
	for m in vistos: var d := Vector2(m.p.x - p.x, m.p.z - p.z).length(); if d < bd and absf(m.p.y - p.y) < 1.6: bd = d; b = m
	return b
func tira(yo: Jugador, it: Dictionary, w := []) -> void: # al montón de al lado, o uno nuevo al frente
	var b := cerca(yo.p)
	if b == null:
		var q := yo.p
		for a in [0.0, .9, -.9, 1.8, -1.8, PI]: var d := Vector3(sin(yo.rumbo + a), 0, cos(yo.rumbo + a)); if j.mundo.rayo(yo.p + Vector3(0, .9, 0), d, 1.1) >= 1.1: q += d * .75; break
		q.y = j.mundo.piso(Vector2(q.x, q.z), yo.p.y + .5); pon(q, it.duplicate(), w.duplicate()); return
	for k in it: if it[k] > 0: b.it[k] = b.it.get(k, 0) + it[k]
	b.w.append_array(w); mios[b] = true; pinta(b)
# qué se puede hacer aquí con USAR
func letrero(yo: Jugador) -> String:
	var b := cerca(yo.p, 2.0); if b == null: return ""
	if b.w.size() == 1 and b.it.is_empty(): var k: String = b.w[0].k; var s := "" if yo.tuyas.has(k) else yo.sale(k); return "Cambiar tu %s por %s" % [Armas.W[s].n.to_lower(), Armas.W[k].n.to_lower()] if s != "" else "Recoger " + Armas.W[k].n.to_lower()
	if b.w.is_empty() and b.it.size() == 1 and b.it.keys()[0] in ["can", "water", "med", "ammo"]: return "Recoger " + {"can": "lata de comida", "water": "botella de agua", "med": "botiquín", "ammo": "caja de munición"}[b.it.keys()[0]]
	return "Ver lo que hay en el suelo"
func usa(yo: Jugador) -> void:
	var b := cerca(yo.p, 2.0); if b == null or yo.tarea: return
	if b.w.size() == 1 and b.it.is_empty(): toma_arma(yo, b, b.w[0].k); return
	if not (b.w.is_empty() and b.it.size() == 1 and b.it.keys()[0] in ["can", "water", "med", "ammo"]): j.hud.inventario(true); return
	var k: String = b.it.keys()[0]
	if k != "ammo":
		if yo.cabe(k) < 1: j.aviso("Tu mochila está llena. Ábrela y deja algo para hacer espacio.", 3.4); return
		lleva(yo, b, k, b.it[k]); j.aviso("Recogiste " + {"can": "lata de comida", "water": "botella de agua", "med": "botiquín"}[k]); return
	caja_balas(yo, b)
func lleva(yo: Jugador, b: Monton, k: String, n: int) -> int:
	n = mini(mini(n, b.it.get(k, 0)), yo.cabe(k)); if n <= 0: return 0
	mios[b] = true; b.it[k] -= n; if b.it[k] <= 0: b.it.erase(k)
	yo.pon(k, n); Sonidos.una.toca("toma", 4.0); pinta(b); j.hud.sucio = true; return n
func toma_arma(yo: Jugador, b: Monton, k: String) -> void:
	for i in b.w.size(): if b.w[i].k == k: var d: float = b.w[i].d; var nueva: bool = b.w[i].has("nueva"); b.w.remove_at(i); mios[b] = true; pinta(b); Sonidos.una.toca("toma", 4.0); yo.da_arma(k, d, nueva); return
func caja_balas(yo: Jugador, b: Monton) -> void: # munición para una de las armas que llevas
	var t := yo.municion(true); Sonidos.una.toca("toma", 4.0); j.aviso("+" + t); b.it.erase("ammo"); mios[b] = true; pinta(b); j.hud.sucio = true
