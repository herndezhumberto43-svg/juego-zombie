class_name Autos extends Node3D
# Vehículos que se manejan: gastan gasolina, hacen ruido, atropellan, chocan y se descomponen. Mismos números que el juego original.
# tipo: a acelera, max velocidad (m/s), rev reversa, gira, gasta, L largo, W ancho, n cómo se dice, m modelos
const TIPO := {
	"sedan": {"a": 6.5, "max": 30.0, "rev": 7.0, "gira": .6, "gasta": 1.0, "L": 4.5, "W": 1.78, "n": "el carro", "m": ["v01", "v02", "v03"]},
	"hatch": {"a": 6.8, "max": 27.0, "rev": 7.0, "gira": .62, "gasta": .85, "L": 3.9, "W": 1.7, "n": "el carro", "m": ["v02", "v03", "v01"]},
	"suv": {"a": 6.0, "max": 28.0, "rev": 7.0, "gira": .55, "gasta": 1.25, "L": 4.7, "W": 1.92, "n": "la camioneta", "m": ["v08", "v09"]},
	"pickup": {"a": 6.0, "max": 27.0, "rev": 7.0, "gira": .55, "gasta": 1.3, "L": 5.3, "W": 1.92, "n": "la camioneta", "m": ["v06", "v07"]},
	"van": {"a": 5.0, "max": 24.0, "rev": 6.0, "gira": .52, "gasta": 1.3, "L": 4.9, "W": 1.92, "n": "la camioneta", "m": ["v10", "v10", "v14"]},
	"taxi": {"a": 6.5, "max": 30.0, "rev": 7.0, "gira": .6, "gasta": 1.0, "L": 4.5, "W": 1.78, "n": "el taxi", "m": ["v02"]},
	"police": {"a": 7.5, "max": 34.0, "rev": 8.0, "gira": .6, "gasta": 1.15, "L": 4.5, "W": 1.78, "n": "la patrulla", "m": ["v04", "v05"]},
	"amb": {"a": 5.0, "max": 26.0, "rev": 6.0, "gira": .5, "gasta": 1.4, "L": 5.7, "W": 2.02, "n": "la ambulancia", "m": ["v11"]},
}
const COLOR := [0xe4e4e2, 0xe4e4e2, 0xdedcd6, 0x1a1a1c, 0x1a1a1c, 0x8a8d92, 0x8a8d92, 0x5c6066, 0xa8acb0, 0x7a1612, 0x1f3a66, 0x2a4a38, 0xb8a27a, 0x6a2c1c, 0xc8c0a8, 0x30363e]
const CALLEJEROS := ["sedan", "hatch", "suv", "pickup", "taxi", "police", "van", "sedan", "hatch", "suv", "amb", "pickup"]
class Auto:
	var k := ""; var t := ""; var col := 0; var id := ""; var p := Vector3.ZERO; var ry := 0.0; var gas := .3; var hp := 100.0; var v := 0.0; var vira := 0.0
	var L := 4.5; var W := 1.8; var H := 1.5; var esc := 1.0; var sube := 0.0; var ladea := 0.0; var balan := 0.0; var cabec := 0.0; var caja: Mundo.Caja = null
	var nodo: Node3D = null; var malla: MeshInstance3D; var som: MeshInstance3D; var niv := 0; var cuerpo := RID(); var d := 1e9; var aviso := false; var golpe_t := 0.0; var ruido_t := 0.0
	func dir() -> Vector2: return Vector2(cos(ry), -sin(ry)) # hacia dónde apunta el cofre
	func lado() -> Vector2: return Vector2(sin(ry), cos(ry)) # la derecha
	func en(x: float, z: float) -> Vector2: return Vector2(p.x, p.z) + dir() * x + lado() * z
	func suyo(q: Vector2) -> Vector2: var a := q - Vector2(p.x, p.z); return Vector2(a.dot(dir()), a.dot(lado()))
var j: Node3D; var M: Mundo; var L: Array[Auto] = []; var act: Auto = null; var ultimo: Auto = null; var mallas := {}; var pid := {}; var turno := 0; var motor := AudioStreamPlayer.new(); var nivel := 0.0; var prende := 0.0; var estreno := true
var cerca_: Array[Mundo.Caja] = []; var normal := Vector2.ZERO; var mancha: StandardMaterial3D
func _init(juego: Node3D) -> void: j = juego; M = j.mundo
func prepara() -> void: # los que siempre están y los callejeros, que cambian de lugar en cada partida
	var s: AudioStreamWAV = load("res://sonido/motor0.wav"); motor.stream = s; motor.volume_db = -80.0; add_child(motor)
	mancha = StandardMaterial3D.new(); mancha.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; mancha.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA; mancha.albedo_texture = load("res://tex/mancha.png"); mancha.disable_receive_shadows = true
	var d: Dictionary = Pieza.dato("res://campo/vivos.dat")
	for o: Vector2 in [Vector2.ZERO, Vector2(0, 5), Vector2(0, -5), Vector2(-4, 0), Vector2(4, 0), Vector2(0, 10), Vector2(0, -10), Vector2(-7, 0), Vector2(0, 16), Vector2(0, -16)]: # el de siempre, junto al refugio
		var q: Vector2 = j.refugio + Vector2(-34, -8) + o; if cabe("pickup", q, PI / 2): nuevo("safe", "pickup", q, PI / 2, .3); break
	for c in d.carros: nuevo(c[0], c[1], Vector2(c[2], c[3]), c[4], c[5], int(c[6]))
	var n := 0
	for i in 240:
		if n >= CALLEJEROS.size(): break
		var a := -Mundo.MITAD + randi_range(0, 6) * Mundo.CUADRA + randf_range(-8.0, 8.0); var b := randf_range(-Mundo.MITAD, Mundo.MITAD); var q := Vector2(b, a) if i % 2 else Vector2(a, b); var ry := (0.0 if i % 2 else PI / 2) + (PI if randf() < .5 else 0.0) + randf_range(-.15, .15)
		if q.distance_to(j.refugio) < 52.0 or not cabe(CALLEJEROS[n], q, ry): continue
		nuevo("city%d" % n, CALLEJEROS[n], q, ry, 0.0 if randf() < .3 else randf_range(.08, .4)); n += 1
static func color(t: String) -> int:
	match t:
		"police": return 0x15192a if randf() < .5 else 0xe8e8e8
		"amb": return 0xf0efea
		"taxi": return 0xe0aa18
	return COLOR.pick_random()
func nuevo(k: String, t: String, q: Vector2, ry: float, gas: float, col := -1) -> Auto:
	var v := Auto.new(); v.k = k; v.t = t; v.ry = ry; v.gas = gas; v.col = col if col >= 0 else color(t); var h := 7
	for c in k.to_utf8_buffer(): h = (h * 31 + c) % 99991
	var T: Dictionary = TIPO[t]; v.id = "%s_0" % T.m[h % T.m.size()]; var b: AABB = lejos(v.id).get_aabb(); v.esc = clampf((T.L + .12) / b.size.x, .86, 1.06)
	v.L = b.size.x * v.esc - .1; v.W = minf(b.size.z * v.esc, T.W + .16); v.H = b.size.y * v.esc; v.p = Vector3(q.x, M.piso(q, M.base(q) + .5), q.y); L.append(v); nivela(v); estaciona(v); return v
func tinta(v: Auto, col: int) -> void: # pintura nueva
	v.col = col; if v.malla: var c := Color.hex((col << 8) | 255).srgb_to_linear(); v.malla.set_instance_shader_parameter("pintura", Vector3(c.r, c.g, c.b))
func lejos(id: String) -> Mesh: # la versión ligera: siempre a la mano
	var n := id + "c"; if not mallas.has(n): mallas[n] = load("res://malla/c/%s.zm" % n)
	return mallas[n]
func malla(n: String) -> Mesh: # lo demás se lee de fondo
	if mallas.has(n): return mallas[n]
	var f := "res://malla/c/%s.zm" % n
	if not pid.has(n): pid[n] = true; ResourceLoader.load_threaded_request(f, "", false); return null
	var s := ResourceLoader.load_threaded_get_status(f); if s == ResourceLoader.THREAD_LOAD_IN_PROGRESS: return null
	pid.erase(n); mallas[n] = ResourceLoader.load_threaded_get(f) if s == ResourceLoader.THREAD_LOAD_LOADED else null; return mallas[n]
# ---------------------------------------------------------------- choques: la carrocería contra las cajas de alrededor
func estaciona(v: Auto) -> void: # quieto también estorba
	if v.caja == null: v.caja = M.agrega(v.p.x, v.p.z, v.L * .5 - .05, v.W * .5 - .03, v.ry, v.p.y - .2, v.p.y + v.H * .9)
func suelta(v: Auto) -> void: if v.caja: M.quita(v.caja); v.caja = null
func junta(p: Vector3, r: float) -> void: # lo que estorba a esa altura
	cerca_.clear(); M.sello += 1; var s := M.sello
	for a in range(floori((p.x - r) / Mundo.C), floori((p.x + r) / Mundo.C) + 1):
		for b in range(floori((p.z - r) / Mundo.C), floori((p.z + r) / Mundo.C) + 1):
			for k: Mundo.Caja in M.cubos.get(Vector2i(a, b), []):
				if k.s == s: continue
				k.s = s; if k.y1 > p.y + .5 and k.y0 < p.y + 1.6: cerca_.append(k)
func hunde(c: Vector2, ry: float, hl: float, hw: float) -> float: # cuánto se mete en lo más hondo (0 = nada); en "normal" queda hacia dónde salir
	var u := Vector2(cos(ry), -sin(ry)); var w := Vector2(sin(ry), cos(ry)); var hondo := 0.0
	for k in cerca_:
		var d := c - k.c; var uu := absf(k.u.dot(u)); var uw := absf(k.u.dot(w)); var vu := absf(k.v.dot(u)); var vw := absf(k.v.dot(w))
		var a := d.dot(u); var m := hl + k.h.x * uu + k.h.y * vu - absf(a); if m <= 0.0: continue
		var n := u * signf(a); a = d.dot(w); var o := hw + k.h.x * uw + k.h.y * vw - absf(a); if o <= 0.0: continue
		if o < m: m = o; n = w * signf(a)
		a = d.dot(k.u); o = k.h.x + hl * uu + hw * uw - absf(a); if o <= 0.0: continue
		if o < m: m = o; n = k.u * signf(a)
		a = d.dot(k.v); o = k.h.y + hl * vu + hw * vw - absf(a); if o <= 0.0: continue
		if o < m: m = o; n = k.v * signf(a)
		if m > hondo: hondo = m; normal = n
	var l := M.lim; for q in [[l.position.x + 2.0 - c.x, Vector2.RIGHT], [c.x - l.end.x + 2.0, Vector2.LEFT], [l.position.y + 2.0 - c.y, Vector2.DOWN], [c.y - l.end.y + 2.0, Vector2.UP]]: if q[0] > hondo: hondo = q[0]; normal = q[1]
	return hondo
func cabe(t: String, q: Vector2, ry: float) -> bool: # ¿hay lugar para uno aquí?
	var T: Dictionary = TIPO[t]; junta(Vector3(q.x, M.base(q), q.y), T.L); if hunde(q, ry, T.L * .5 + .3, T.W * .5 + .3) > 0.0: return false
	return L.all(func(o: Auto): return Vector2(o.p.x, o.p.z).distance_to(q) > (o.L + T.L) * .5 + 1.0)
func hondo(q: Vector2, y: float) -> bool: return not Mundo.es_ciudad(q) and M.base(q, y + .5) < Afuera.AGUA - .6 # ahí ya no pasa: el agua cubre las llantas
# ---------------------------------------------------------------- manejar: gas -1..1 (freno o reversa .. acelerador), vira -1..1 (derecha positiva)
func maneja(dt: float, gas: float, vira: float) -> void:
	var v := act; var T: Dictionary = TIPO[v.t]; var muerto := v.hp <= 0.0; var seco := v.gas <= 0.0
	if muerto or seco:
		if absf(gas) > .3 and not v.aviso: v.aviso = true; j.aviso("El motor no prende: está descompuesto. Repáralo con herramientas y chatarra." if muerto else "Se acabó la gasolina. Bájate y échale gasolina (la sacas de las bombas de las gasolineras).", 3.5)
		gas = 0.0
	else: v.aviso = false
	var moja := M.mojado(v.p); var mx: float = T.max * (.25 if moja else 1.0) * (.6 if v.hp < 30.0 else 1.0); var v0 := v.v
	if gas > .05:
		if v.v < -.3: v.v = minf(0.0, v.v + 14.0 * gas * dt)
		else: v.v += T.a * gas * dt * maxf(0.0, 1.0 - v.v / mx)
	elif gas < -.05:
		if v.v > .3: v.v = maxf(0.0, v.v + 14.0 * gas * dt)
		else: v.v = maxf(-T.rev, v.v + T.a * .7 * gas * dt)
	else: v.v = move_toward(v.v, 0.0, (1.4 + absf(v.v) * .06) * dt)
	if moja: v.v *= maxf(0.0, 1.0 - 1.5 * dt)
	var ac := (v.v - v0) / maxf(dt, .001); v.vira = Esqueleto.damp(v.vira, vira * T.gira * (1.0 - minf(.65, absf(v.v) / 45.0)), 6.0, dt); v.golpe_t -= dt
	if not muerto and not seco: v.gas = maxf(0.0, v.gas - dt * T.gasta * (.0002 + absf(v.v) * .00028)) # un tanque lleno alcanza para unos 2 km
	var pasos := clampi(ceili(absf(v.v) * dt / .35), 1, 12); junta(v.p, v.L * .5 + v.W * .5 + absf(v.v) * dt + .6)
	for i in pasos: if not avanza(v, dt / pasos): break
	nivela(v, dt); v.balan = Esqueleto.damp(v.balan, clampf(-v.v * v.v / (v.L * .6) * tan(v.vira) * .006 * signf(v.v), -.055, .055), 6.0, dt); v.cabec = Esqueleto.damp(v.cabec, clampf(ac * .0035, -.035, .03), 7.0, dt)
	atropella(v, dt); j.fauna.atropella(v, dt); var sp := absf(v.v); v.ruido_t -= dt
	if v.ruido_t <= 0.0 and not muerto and not seco: v.ruido_t = .8; j.zombies.ruido(v.p, 16.0 + sp * 2.6) # el motor se oye: los de cerca vienen
	nivel = -1.0 if muerto or seco else clampf(sp / T.max, 0.0, 1.0) * .85 + absf(gas) * .15
func avanza(v: Auto, h: float) -> bool: # falso si el choque lo paró
	var hl := v.L * .5; var hw := v.W * .5 - .05; var o := Vector2(v.p.x, v.p.z); var oy := v.ry; var antes := hunde(o, oy, hl, hw); v.ry = wrapf(v.ry - v.v / (v.L * .6) * tan(v.vira) * h, -PI, PI); var q := o + v.dir() * v.v * h
	if hondo(q + v.dir() * hl * signf(v.v), v.p.y): v.ry = oy; v.v *= -.1; return false
	var b := hunde(q, v.ry, hl, hw)
	if b > .01 and b > antes + .001:
		var n := normal; var m := v.dir() * v.v; var vn := -m.dot(n); var raz := vn / maxf(absf(v.v), .01)
		if vn > .05: choca(v, vn, raz)
		if raz > .6: # de frente: rebota
			if hunde(o, v.ry, hl, hw) > antes + .001: v.ry = oy
			v.v *= -.25; return false
		q += n * (b + .005) # de lado: se raspa y se endereza
		v.v *= 1.0 - clampf(raz, 0.0, 1.0) * .25
		if raz > .02: var e := -v.lado() * signf(v.v); v.ry += signf(e.dot(n)) * minf(asin(raz), 2.2 * h)
		if hunde(q, v.ry, hl, hw) > maxf(antes, .02): v.ry = oy; q = o if hunde(o, oy, hl, hw) <= maxf(antes, .02) else q; v.v *= .5; v.p.x = q.x; v.p.z = q.y; return false
	v.p.x = q.x; v.p.z = q.y; return true
func choca(v: Auto, imp: float, raz: float) -> void:
	if imp < 2.0 or v.golpe_t > 0.0: return
	v.golpe_t = .4; Sonidos.una.toca("choque", clampf(-14.0 + imp * 1.1, -12.0, 4.0)); j.yo.golpe = minf(.22, j.yo.golpe + minf(.12, imp * .006)); if j.vibra: Input.vibrate_handheld(clampi(int(imp * 7.0), 20, 130))
	var P := v.en(v.L * .5 * signf(v.v), 0.0); Efectos.una.nube(Vector3(P.x, v.p.y + .6, P.y) , Color(.6, .57, .52, .5), 4, .4, 1.2, .8); j.zombies.ruido(v.p, 20.0 + imp * 3.0)
	if imp <= 4.0: return
	var tenia := v.hp > 0.0; v.hp = maxf(0.0, v.hp - (imp - 4.0) * (2.2 if raz > .6 else 1.2)); j.hud.sucio = true
	if imp > 14.0: j.yo.golpeado(roundi((imp - 14.0) * 2.5), "choque")
	if tenia and v.hp <= 0.0: j.aviso("¡El motor se descompuso por el choque!", 3.0)
func nivela(v: Auto, dt := 1.0) -> void: # altura e inclinación según el suelo
	var hl := v.L * .4; var hw := v.W * .5 - .05; var y := v.p.y + .5; var c := M.piso(Vector2(v.p.x, v.p.z), y); var f := M.piso(v.en(hl, 0.0), y); var b := M.piso(v.en(-hl, 0.0), y); var i := M.piso(v.en(0.0, -hw), y); var d := M.piso(v.en(0.0, hw), y)
	v.p.y = Esqueleto.damp(v.p.y, maxf(c, (f + b) * .5), 14.0, dt); v.sube = Esqueleto.damp(v.sube, atan2(f - b, hl * 2.0), 10.0, dt); v.ladea = Esqueleto.damp(v.ladea, atan2(i - d, v.W), 10.0, dt)
func atropella(v: Auto, dt: float) -> void:
	var sp := absf(v.v); var s := signf(v.v) if v.v != 0.0 else 1.0; var hl := v.L * .5; var hw := v.W * .5
	for z: Zombies.Zombi in j.zombies.zs.duplicate():
		var q := v.suyo(z.p); if absf(q.x) > hl + 2.0 + sp * dt or absf(q.y) > hw + .4 or absf(z.y - v.p.y) > 2.0: continue
		var al := q.x * s; if al > hl + .35 or al < -hl - .35 - sp * dt: continue
		if sp > 3.5:
			if z.duele > .05 and z.emp != Vector2.ZERO: continue # a este ya le pegó
			var D := v.dir() * s; z.emp = D * sp * .75; var P := Vector3(z.p.x, z.y + 1.0, z.p.y); Sonidos.una.toca("atropella", clampf(-8.0 + sp * .5, -6.0, 2.0)); Sonidos.una.en("splat", P, 8.0); Efectos.una.sangra(P, Vector3(D.x, .2, D.y), false); Efectos.una.salpica(z.p.x, z.p.y, randf_range(.6, 1.0)); v.v *= .88; v.hp = maxf(0.0, v.hp - .7); j.yo.golpe = minf(.22, j.yo.golpe + .025)
			if j.zombies.dana(z, sp * 18.0, false, Vector3(D.x, 0, D.y)): j.misiones.baja(z); Efectos.una.charco(z.p.x + D.x * sp * .25, z.p.y + D.y * sp * .25)
		else: z.p = v.en(q.x, (1.0 if q.y >= 0.0 else -1.0) * (hw + .45)) if absf(q.x) < hl else v.en(signf(q.x) * (hl + .4), q.y)
# ---------------------------------------------------------------- subir, bajar, gasolina y motor
func asiento(v: Auto) -> Vector3: var q := v.en(.2, -.38); return Vector3(q.x, v.p.y + .1, q.y)
func cerca(p: Vector3) -> Auto:
	var m: Auto = null; var md := 1.6
	for v in L:
		if v.d > 20.0: continue
		var q := v.suyo(Vector2(p.x, p.z)); var d := Vector2(maxf(0.0, absf(q.x) - v.L * .5), maxf(0.0, absf(q.y) - v.W * .5)).length(); if d < md and absf(p.y - v.p.y) < 1.6: md = d; m = v
	return m
func parte(v: Auto, p: Vector3) -> String: var x := v.suyo(Vector2(p.x, p.z)).x; return "atras" if x < -v.L * .5 + .35 else "frente" if x > v.L * .5 - .35 else "lado"
func que(yo: Jugador) -> Array: # qué se puede hacer junto al vehículo: [acción, vehículo, letrero]
	var v := cerca(yo.p); if v == null: return []
	var n: String = TIPO[v.t].n; var al := "al " + n.substr(3) if n.begins_with("el ") else "a " + n; var z := parte(v, yo.p); var arregla := v.hp <= 0.0 and yo.tengo("herram") > 0 and yo.tengo("metal") >= 2; var llena := v.gas < .97 and yo.tengo("gasolina") > 0; var g := roundi(v.gas * 100.0)
	if z == "frente" and arregla: return ["repara", v, "Reparar el motor de %s (1 herramienta, 2 de chatarra)" % n]
	if z == "atras" and llena: return ["llena", v, "Echar gasolina %s (tiene %d%%, traes %d)" % [al, g, yo.tengo("gasolina")]]
	var s := " · gasolina: atrás · reparar: adelante" if llena and arregla else " · para echar gasolina ve atrás" if llena else " · para reparar ve al cofre" if arregla else " · trae 1 herramienta y 2 chatarras para repararlo" if v.hp <= 0.0 else ""
	return ["sube", v, "Subir %s · gasolina %d%%%s%s" % [al, g, " · descompuesto" if v.hp <= 0.0 else " · dañado" if v.hp < 40.0 else "", s]]
func letrero(yo: Jugador) -> String: var q := que(yo); return q[2] if q else ""
func usa(yo: Jugador) -> void:
	var q := que(yo); if q.is_empty() or yo.tarea or not yo.vivo or yo.p.y > yo.suelo + .05: return
	var v: Auto = q[1]; if q[0] == "sube": sube(v); return
	var t := Jugador.Tarea.new(); t.quieto = true; t.mira = Vector2(v.p.x - yo.p.x, v.p.z - yo.p.z); yo.b_apunta = false; yo.b_corre = false
	if q[0] == "llena":
		t.k = "revisa"; t.dur = 2.5; t.texto = "Echando gasolina"; t.son = [[.1, "gas"]]
		t.fin = func(): var n := mini(yo.tengo("gasolina"), ceili((1.0 - v.gas) / .25 - .01)); yo.pon("gasolina", -n); v.gas = minf(1.0, v.gas + n * .25); j.aviso("Le echaste %d %s de gasolina: ahora tiene %d%%." % [n, "bidón" if n == 1 else "bidones", roundi(v.gas * 100.0)], 3.0)
	else:
		t.k = "revisa"; t.dur = 6.0; t.texto = "Reparando el motor"; t.son = [[.4, "martillo"], [1.3, "cambio"], [2.1, "martillo"], [3.0, "cambio"], [3.8, "martillo"], [4.7, "martillo"], [5.4, "cambio"]]
		t.fin = func(): yo.pon("herram", -1); yo.pon("metal", -2); v.hp = 100.0; j.aviso("Reparaste el motor. Ya prende.", 3.0)
	yo.tarea = t
func sube(v: Auto) -> void:
	var yo: Jugador = j.yo; if act or yo.tarea: return
	act = v; ultimo = v; suelta(v); v.v = 0.0; v.vira = 0.0; v.aviso = false; yo.aborda(v); var va := v.hp > 0.0 and v.gas > 0.0; prende = .95 if va else 0.0; Sonidos.una.toca("arranca" if va else "vacia", 0.0 if va else 18.0); nivel = -1.0; malla(v.id + "a")
	if estreno: estreno = false; j.aviso("Acelera y frena con los botones o con la palanca; a los lados giras. El claxon y el motor atraen infectados.", 6.0)
func baja(a_fuerza := false) -> bool: # por la puerta del conductor, la otra, atrás o adelante
	var v := act; if v == null: return false
	var yo: Jugador = j.yo; var q := Vector2.INF
	for s: Vector2 in [Vector2(.3, -v.W * .5 - .55), Vector2(.3, v.W * .5 + .55), Vector2(-v.L * .5 - .7, 0), Vector2(v.L * .5 + .7, 0)]:
		var c := v.en(s.x, s.y); var y := M.piso(c, v.p.y + .6); if absf(y - v.p.y) > 1.2 or M.empuja(c, .36, y, .45).distance_to(c) > .02 or (M.mojado(Vector3(c.x, y, c.y)) and hondo(c, v.p.y)): continue
		if M.rayo(v.p + Vector3(0, 1.0, 0), Vector3(c.x - v.p.x, 0, c.y - v.p.z).normalized(), Vector2(c.x - v.p.x, c.y - v.p.z).length()) < Vector2(c.x - v.p.x, c.y - v.p.z).length() - .05: continue
		q = c; break
	if q == Vector2.INF:
		if not a_fuerza: j.aviso("No hay por dónde bajarte"); return false
		q = v.en(.3, -v.W * .5 - .55)
	act = null; v.v = 0.0; v.balan = 0.0; v.cabec = 0.0; nivel = -1.0; estaciona(v); pinta(v); yo.desciende(Vector3(q.x, M.piso(q, v.p.y + .6), q.y), v); if not a_fuerza: Sonidos.una.toca("cambio", 10.0)
	return true
func claxon() -> void: if act: Sonidos.una.toca("claxon", 2.0, 1.0, 1.0); j.zombies.ruido(act.p, 90.0)
# ---------------------------------------------------------------- cada cuadro: dibujo y sonido del motor
func paso(dt: float) -> void:
	turno += 1; var P: Vector3 = j.yo.p
	if turno % 6 == 1 or L.is_empty():
		for v in L: v.d = Vector2(v.p.x - P.x, v.p.z - P.z).length(); _mira(v)
	if act: act.d = 0.0; pinta(act)
	prende -= dt; var suena := act != null and nivel >= 0.0 and prende <= 0.0
	if suena: # cuatro marchas: el motor sube, cambia y vuelve a subir
		var c := 0; while c < 3 and nivel > [.2, .42, .68][c]: c += 1
		var a: float = [0.0, .2, .42, .68][c]; var b: float = [.2, .42, .68, 1.0][c]; var tono := .82 + .14 * c + (1.0 + .05 * c) * clampf((nivel - a) / (b - a), 0.0, 1.0) * .78
		if not motor.playing: motor.pitch_scale = .8; motor.play()
		motor.pitch_scale = Esqueleto.damp(motor.pitch_scale, tono, 7.0, dt)
	motor.volume_db = move_toward(motor.volume_db, -15.0 + 6.0 * nivel if suena else -80.0, dt * (160.0 if suena and motor.volume_db < -30.0 else 40.0 if suena else 120.0)); if motor.playing and motor.volume_db <= -79.0: motor.stop()
func _mira(v: Auto) -> void:
	var al: float = j.ciudad.alcance; if v.d > 210.0 * al + 10.0: if v.nodo: v.nodo.queue_free(); v.nodo = null; v.niv = 0
	if v.cuerpo.is_valid() and (v.d > 50.0 or v == act): j.ciudad.metales.erase(v.cuerpo); PhysicsServer3D.free_rid(v.cuerpo); v.cuerpo = RID()
	if v.d > 200.0 * al: return
	if v.nodo == null:
		v.nodo = Node3D.new(); v.malla = MeshInstance3D.new(); v.som = MeshInstance3D.new(); var b := Basis.from_scale(Vector3.ONE * v.esc); var m := MeshInstance3D.new(); var q := PlaneMesh.new(); q.size = Vector2(v.L * 1.12, v.W * 1.5); m.mesh = q; m.material_override = mancha; m.position.y = .03
		for o: MeshInstance3D in [v.malla, v.som, m]: o.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; v.nodo.add_child(o)
		v.malla.basis = b; v.som.basis = b; v.som.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_SHADOWS_ONLY; add_child(v.nodo); pinta(v)
	var k := 1 if v == act or v.d < 8.0 * al + (1.5 if v.niv == 1 else 0.0) else 2 if v.d < 28.0 * al + (3.0 if v.niv == 2 else 0.0) else 3
	if k != v.niv:
		var m: Mesh = lejos(v.id) if k == 3 else malla(v.id + "ab"[k - 1])
		if m == null: if v.niv: return
		v.malla.mesh = m if m else lejos(v.id); v.niv = k if m else 0; var c := Color.hex((v.col << 8) | 255).srgb_to_linear(); v.malla.set_instance_shader_parameter("pintura", Vector3(c.r, c.g, c.b))
	v.som.visible = k < 3; if k < 3 and v.som.mesh == null: v.som.mesh = malla(v.id + "b")
	if v.d < 40.0 and v != act and not v.cuerpo.is_valid():
		var f := _forma(v.id); if f: v.cuerpo = j.ciudad.solido(f, v.nodo.transform * v.malla.transform, true)
var formas := {}
func _forma(id: String) -> Shape3D:
	if formas.has(id): return formas[id]
	var f := "res://malla/c/%st.zm" % id
	if not pid.has(f): pid[f] = true; ResourceLoader.load_threaded_request(f, "", false); return null
	var s := ResourceLoader.load_threaded_get_status(f); if s == ResourceLoader.THREAD_LOAD_IN_PROGRESS: return null
	pid.erase(f); formas[id] = ResourceLoader.load_threaded_get(f) if s == ResourceLoader.THREAD_LOAD_LOADED else null; return formas[id]
func pinta(v: Auto) -> void: if v.nodo: v.nodo.transform = Transform3D(Basis(Vector3.UP, v.ry) * Basis(Vector3.RIGHT, v.ladea + v.balan) * Basis(Vector3.BACK, v.sube + v.cabec), v.p)
func _exit_tree() -> void: for v in L: if v.cuerpo.is_valid(): PhysicsServer3D.free_rid(v.cuerpo); v.cuerpo = RID()
# ---------------------------------------------------------------- para guardar la partida
func guarda() -> Array: return L.map(func(v: Auto): return [v.k, v.t, v.col, snappedf(v.p.x, .01), snappedf(v.p.z, .01), snappedf(v.ry, .001), snappedf(v.gas, .001), roundi(v.hp)])
func carga(D: Array) -> void:
	for a: Array in D:
		if not TIPO.has(a[1]): continue
		var v: Auto = null; for o in L: if o.k == a[0]: v = o
		if v == null: nuevo(a[0], a[1], Vector2(a[3], a[4]), a[5], a[6], int(a[2])).hp = a[7]; continue
		suelta(v); v.col = int(a[2]); v.ry = a[5]; v.gas = a[6]; v.hp = a[7]; v.v = 0.0; var q := Vector2(a[3], a[4]); v.p = Vector3(q.x, M.base(q), q.y); nivela(v); estaciona(v); if v.nodo: v.nodo.queue_free(); v.nodo = null; v.niv = 0
