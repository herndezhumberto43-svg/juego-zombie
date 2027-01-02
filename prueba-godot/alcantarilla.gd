class_name Alcantarilla extends Node3D
# La alcantarilla de Nueva Aurora: seis colectores que se cruzan, muy por debajo de la ciudad. Se baja y se sube por las coladeras.
# Mismas medidas, lugares y reglas que el juego original. Está a 300 m de profundidad: así la cámara nunca alcanza a dibujar la ciudad.
const PISO := -300.0; const HONDO := -150.0; const A := 2.2; const ALTO := 3.5; const MURO := 2.1; const CANAL := .75; const FONDO := -.34; const AGUA := -.16; const VE := 118.0
const LARGO := [[909.3333, 2590.6667], [-2558.0, -1826.0]]; const AVE := [-2558.0, -2192.0, -1826.0]; const CALLE := [1103.3333, 1750.0, 2396.6667] # los tres colectores a lo largo y los tres a lo ancho
const LAD := [[-2553.5, 971.5], [-2553.5, 1105.8333], [-2553.5, 1170.5], [-2553.5, 1364.5]] # lo llena alcantarilla.dat
const LADRILLO := [41, Color(.215, .165, .125), .8, 0.0, 1.8]; const ARCO := [3, Color(.185, .175, .155), .85, 0.0, 1.6]; const LOSA := [3, Color(.20, .19, .17), .8, 0.0, 2.6]; const BORDE := [1, Color(.235, .225, .20), .7, 0.0, 1.4]; const TUBO := [13, Color(.15, .07, .04), .7, .35, 1.1]; const TUBITO := [14, Color(.085, .095, .09), .55, .5, .9]; const NEGRO := [0, Color(.006, .007, .007), .9, 0.0, 2.0]; const TIRO := [3, Color(.095, .09, .08), .9, 0.0, 1.3]; const VIDRIO := [0, Color(1, 1, 1), .4, 0.0, 2.0, 1]; const FIERRO := [13, Color(.10, .055, .035), .65, .5, .6]; const CUERO := [15, Color(.11, .055, .03), .6, 0.0, .5]
const CLASES := ["boxes", "body", "barrel", "toolbox", "crate", "suitcase", "body", "boxes"]
class Luz:
	var p := Vector2.ZERO; var base := 1.0; var v := 0.0; var fria := 0.0; var tipo := 0; var t := 0.0; var en := [] # tipo: 0 fija, 1 parpadea, 2 fundida, 3 cruce (luz de la calle), 4 escalera; en: los tramos que alumbra
class Tramo:
	var k := ""; var p := Vector2.ZERO; var t := Transform3D(); var luces: Array[Luz] = []; var nodo: Node3D; var run := -1; var agua := true; var que := ""; var semilla := 0
class Escala:
	var calle := Vector2.ZERO; var p := Vector2.ZERO; var run := 0
var j: Node3D; var abajo := false; var T: Array[Tramo] = []; var L: Array[Luz] = []; var E: Array[Escala] = []; var mallas := {}; var formas := {}; var cajas: Array[Mundo.Caja] = []; var canales: Array[Rect2] = []; var halos := MultiMeshInstance3D.new(); var vivas := PackedInt32Array(); var omni: Array[OmniLight3D] = []; var turno := 0; var mat: ShaderMaterial; var mat_agua: ShaderMaterial; var mat_haz: ShaderMaterial; var telon := ColorRect.new(); var eco: AudioEffectReverb; var rio := AudioStreamPlayer.new(); var gota := 3.0; var ocupado := false; var n_lugares := 0; var bruma := 0.0; var cuerpos := {}; var dia := 1.0
func _init(juego: Node3D) -> void: j = juego
# ---------------------------------------------------------------- el trazo
static func azar(x: float, z: float) -> float: var s := sin(x * 12.9898 + z * 78.233) * 43758.5453; return s - floorf(s)
func _luz(p: Vector2, tipo := -1) -> Luz:
	var l := Luz.new(); l.p = p; var h := azar(roundf(p.x), roundf(p.y)); l.tipo = tipo if tipo >= 0 else 2 if h < .20 else 1 if h < .36 else 0; l.fria = 1.0 if tipo >= 3 else 0.0; l.base = lerpf(.75, 1.15, azar(p.y, p.x)); l.t = h * 9.0; L.append(l); return l
func prepara() -> void:
	for v in 6: # el agua: un canal al centro de cada colector
		var c: float = AVE[v] if v < 3 else CALLE[v - 3]; var g: Array = LARGO[0 if v < 3 else 1]; canales.append(Rect2(c - CANAL, g[0] - A, CANAL * 2.0, g[1] - g[0] + A * 2.0) if v < 3 else Rect2(g[0], c - CANAL, g[1] - g[0], CANAL * 2.0))
	var cruces := {}
	for a in 3: for b in 3:
		var p := Vector2(AVE[a], CALLE[b]); var t := Tramo.new(); t.k = "cruce%d" % a; t.p = p; t.t = Transform3D(Basis(), Vector3(p.x, PISO, p.y)); var l := _luz(p, 3); t.luces.append(l); l.en.append(t); cruces[Vector2i(a, b)] = t; T.append(t)
	for v in 6:
		var lar := v < 3; var c: float = AVE[v] if lar else CALLE[v - 3]; var g: Array = LARGO[0 if lar else 1]; var cortes: Array = CALLE if lar else AVE
		var ini: float = g[0] - A if lar else g[0] + A; var antes: Tramo = null if lar else cruces[Vector2i(0, v - 3)]
		for i in (4 if lar else 2):
			var cru: Tramo = (cruces[Vector2i(v, i)] if i < 3 else null) if lar else cruces[Vector2i(i + 1, v - 3)]; var fin: float = (cortes[i] - A if i < 3 else g[1] + A) if lar else cortes[i + 1] - A
			var n := roundi((fin - ini) / 24.0); var l := (fin - ini) / n; var fila: Array[Tramo] = []
			for k in n:
				var m := ini + l * (k + .5); var t := Tramo.new(); t.run = v; t.semilla = k; t.k = "recto" + "ab"[k % 2]; t.p = Vector2(c, m) if lar else Vector2(m, c)
				t.t = Transform3D((Basis() if lar else Basis(Vector3.UP, -PI / 2)) * Basis.from_scale(Vector3(1, 1, l / 24.0)), Vector3(t.p.x, PISO, t.p.y)); var z := _luz(t.p) # la pieza mide 24 m; se estira o se encoge hasta 1 %
				; t.luces.append(z); z.en.append(t); fila.append(t); T.append(t)
			for k in n: # las lámparas de al lado también lo alcanzan
				for q: Tramo in [fila[k - 1] if k else antes, fila[k + 1] if k < n - 1 else cru]: if q: fila[k].luces.append(q.luces[0]); q.luces[0].en.append(fila[k])
			if antes: antes.luces.append(fila[0].luces[0]); fila[0].luces[0].en.append(antes)
			if cru: cru.luces.append(fila[n - 1].luces[0]); fila[n - 1].luces[0].en.append(cru)
			if lar and i == 0: _tope(Vector2(c, ini), 0.0, fila[0])
			if lar and i == 3: _tope(Vector2(c, fin), PI, fila[n - 1])
			antes = cru; if i < 3: ini = cortes[i if lar else i + 1] + A
	for q in Pieza.dato("res://campo/alcantarilla.dat"):
		var e := Escala.new(); e.calle = Vector2(q[0], q[1]); e.p = Vector2(q[2], q[3]); var bd := 9.0; E.append(e)
		for v in 6: var d := absf((e.p.x - AVE[v]) if v < 3 else (e.p.y - CALLE[v - 3])); if absf(d - 1.4) < bd: bd = absf(d - 1.4); e.run = v
		var t := Tramo.new(); t.k = "escala"; t.p = e.p; t.run = e.run; t.agua = false; t.t = Transform3D(Basis() if e.run < 3 else Basis(Vector3.UP, -PI / 2), Vector3(e.p.x, PISO, e.p.y)); var l := _luz(e.p, 4); t.luces.append(l); var c := _tramo_en(e.p); T.append(t)
		if c: t.luces.append(c.luces[0]); c.luces[0].en.append(t); if c.luces.size() < 5: c.luces.append(l); l.en.append(c)
		l.en.append(t)
	_cosas(); _arma(); for t in T: if t.luces.size() > 5: t.luces.resize(5)
func _tope(p: Vector2, giro: float, de: Tramo) -> void: var t := Tramo.new(); t.k = "tope"; t.p = p; t.run = de.run; t.agua = false; t.t = Transform3D(Basis(Vector3.UP, giro), Vector3(p.x, PISO, p.y)); t.luces.append(de.luces[0]); de.luces[0].en.append(t); T.append(t)
func _tramo_en(p: Vector2) -> Tramo:
	var b: Tramo = null; var bd := 15.0
	for t in T: if t.k.begins_with("recto") or t.k.begins_with("cruce"): var q := t.p - p; var d := maxf(absf(q.x), absf(q.y)); if d < bd and minf(absf(q.x), absf(q.y)) < A + .1: bd = d; b = t
	return b
func _cosas() -> void: # lo que se puede revisar allá abajo: una cosa cada 95 m
	var i := 0
	for v in 6:
		var lar := v < 3; var c: float = AVE[v] if lar else CALLE[v - 3]; var g: Array = LARGO[0 if lar else 1]; var k: float = g[0] + 40.0
		while k < g[1] - 20.0:
			var m := k
			while (CALLE if lar else AVE).any(func(x: float) -> bool: return absf(x - m) < 4.5) or E.any(func(e: Escala) -> bool: return e.run == v and absf((e.p.y if lar else e.p.x) - m) < 2.0): m += 2.5
			var p := Vector2(c + 1.62, m) if lar else Vector2(m, c + 1.62); var u := p - (Vector2(.62, 0) if lar else Vector2(0, .62)); var t := Tramo.new(); t.k = "cosa"; t.que = CLASES[i % 8]; t.semilla = i; t.p = p; t.run = v; t.agua = false; t.t = Transform3D(Basis() if lar else Basis(Vector3.UP, -PI / 2), Vector3(p.x, PISO, p.y)); T.append(t)
			j.lugares.agrega({"k": t.que, "x": u.x, "y": PISO, "z": u.y, "r": 1.5}); n_lugares += 1; i += 1; k += 95.0
# ---------------------------------------------------------------- lo que se pisa
func base(p: Vector2) -> float: # banqueta o fondo del canal
	for r in canales: if r.has_point(p): return PISO + FONDO
	return PISO
func _caja(x0: float, x1: float, z0: float, z1: float, y0: float, y1: float) -> void: cajas.append(j.mundo.agrega((x0 + x1) * .5, (z0 + z1) * .5, (x1 - x0) * .5, (z1 - z0) * .5, 0.0, PISO + y0, PISO + y1))
func _muros(si: bool) -> void:
	if not si: for k in cajas: j.mundo.quita(k)
	if not si: cajas.clear(); return
	for v in 6:
		var lar := v < 3; var c: float = AVE[v] if lar else CALLE[v - 3]; var g: Array = LARGO[0 if lar else 1]; var cortes: Array = CALLE if lar else AVE
		for s: float in [-1.0, 1.0]:
			var ini: float = g[0] - A; var C := []
			for x: float in cortes: if (not lar) or not ((v == 0 and s < 0.0) or (v == 2 and s > 0.0)): C.append([ini, x - A]); ini = x + A
			C.append([ini, g[1] + A])
			for q in C: if q[1] - q[0] > .2: _pared(lar, c + s * A, c + s * (A + 1.0), q[0], q[1], -1.0, ALTO + 1.0)
			for w in [[1.25, 1.8, 3.08], [1.8, 2.2, 2.62]]: _pared(lar, c + s * w[0], c + s * w[1], g[0] - A, g[1] + A, w[2], ALTO + 1.0) # la curva de la bóveda
		_pared(lar, c - A, c + A, g[0] - A, g[1] + A, ALTO, ALTO + 1.0)
		if lar: for s: float in [g[0] - A - 1.0, g[1] + A]: _caja(c - A, c + A, s, s + 1.0, -1.0, ALTO + 1.0)
	for t in T: if t.k == "cosa" and t.que != "body": _caja(t.p.x - .36, t.p.x + .36, t.p.y - .36, t.p.y + .36, 0.0, .9 if t.que == "barrel" else .5)
func _pared(lar: bool, a0: float, a1: float, b0: float, b1: float, y0: float, y1: float) -> void:
	if a0 > a1: var x := a0; a0 = a1; a1 = x
	if lar: _caja(a0, a1, b0, b1, y0, y1)
	else: _caja(b0, b1, a0, a1, y0, y1)
# ---------------------------------------------------------------- bajar y subir
func cerca(p: Vector3) -> Escala: # la coladera o la escalera que tienes enfrente
	var q := Vector2(p.x, p.z)
	for e in E: if (e.p if abajo else e.calle).distance_to(q) < 1.6 and (abajo or absf(p.y - j.mundo.base(e.calle)) < 1.2): return e
	return null
func letrero(yo: Jugador) -> String: return "" if cerca(yo.p) == null else "Subir a la calle" if abajo else "Bajar a la alcantarilla"
func usa(yo: Jugador) -> void:
	var e := cerca(yo.p); if e == null or ocupado or yo.tarea or not yo.vivo or yo.p.y > yo.suelo + .05: return
	var t := Jugador.Tarea.new(); var d := Vector2(1, 0) if e.run < 3 else Vector2(0, 1); t.k = "escala" if abajo else "revisa_bajo"; t.quieto = true; t.mira = d if abajo else e.calle - Vector2(yo.p.x, yo.p.z); t.dur = 1.8; t.texto = "Subiendo a la calle" if abajo else "Bajando a la alcantarilla"; t.son = [[.1, "martillo"], [.6, "paso"], [1.0, "paso"], [1.4, "paso"]]; yo.b_apunta = false; yo.b_corre = false; yo.tarea = t
	t.fin = func(): pasa(e)
func pasa(e: Escala) -> void:
	var yo: Jugador = j.yo; var sube := abajo; ocupado = true; telon.visible = true; telon.modulate.a = 1.0
	if sube:
		var y: float = j.mundo.base(e.calle); yo.lleva_a(Vector3(e.calle.x, j.mundo.piso(e.calle, y + .6), e.calle.y)); cambia(false); yo.camara(j.cam, 1.0); j.pausado = true; await j.cerca(yo.p, 6.0); j.pausado = false; j.aviso("Saliste por una coladera.", 3.0); j.misiones.ev("habla", "Subir a la calle")
	else:
		yo.lleva_a(Vector3(e.p.x, PISO, e.p.y)); cambia(true); _mira(e); yo.camara(j.cam, 1.0); j.aviso("Bajaste a la alcantarilla. Huele a muerte… no hagas ruido.", 4.0); j.misiones.ev("habla", "Bajar a la alcantarilla")
	yo.inmune = maxf(yo.inmune, 1.6); ocupado = false
func _mira(e: Escala) -> void: # de frente al lado más largo del túnel, no contra la pared
	var yo: Jugador = j.yo; var v := e.run; var m := e.p.y if v < 3 else e.p.x; var g: Array = LARGO[0 if v < 3 else 1]; var s := 1.0 if g[1] - m > m - g[0] else -1.0; var d := Vector2(0, s) if v < 3 else Vector2(s, 0); yo.cy = atan2(-d.x, -d.y); yo.cp = -.06; yo.rumbo = atan2(d.x, d.y)
func cambia(si: bool) -> void: # todo lo que es distinto allá abajo
	if si == abajo: return
	abajo = si; visible = si; if not si and bruma != 0.0: j.amb.fog_height_density = bruma
	_muros(si); var z: Zombies = j.zombies; z.limpia(); z.vuelven.clear()
	for o in z.zs.duplicate(): if (o.y < HONDO) != si and not o.horda and not o.fijo or (not si and o.y < HONDO): z.quita(o)
	if si:
		j.cam.far = 130.0; _cerca(true); if eco == null: eco = AudioEffectReverb.new(); eco.room_size = .62; eco.damping = .45; eco.wet = .16; eco.dry = 1.0; eco.hipass = .12; eco.predelay_msec = 38.0; AudioServer.add_bus_effect(0, eco, 0) # los túneles retumban
	else:
		j.fuera = -1.0; j.al_campo(0.0); rio.stop(); RenderingServer.global_shader_parameter_set("luz_calle", Vector3.ZERO); for t in T: _suelta(t)
		for o in omni: o.visible = false
	if eco: AudioServer.set_bus_effect_enabled(0, 0, si)
	j.sol.shadow_enabled = not si; j.tiempo._pinta(true); var falta: int = j.zombis_aqui() - z.zs.filter(func(o): return not o.horda and not o.fijo).size()
	if not z.quietos: for i in falta: z.crea(sitio(26.0, 80.0) if si else j.sitio(24.0, false), false, si)
func sitio(lejos: float, mas := 50.0) -> Vector2: # un punto de los túneles a esa distancia; si se puede, donde no lo veas aparecer
	var P := Vector2(j.yo.p.x, j.yo.p.z); var S: Array[Vector2] = []
	for i in 10:
		var r := randf_range(lejos, lejos + mas)
		for v in 6:
			var lar := v < 3; var c: float = AVE[v] if lar else CALLE[v - 3]; var g: Array = LARGO[0 if lar else 1]; var d := c - (P.x if lar else P.y); if absf(d) > r: continue
			for s: float in [-1.0, 1.0]: var m := (P.y if lar else P.x) + s * sqrt(r * r - d * d); if m > g[0] + 1.0 and m < g[1] - 1.0: var w := c + randf_range(1.0, 1.35) * (-1.0 if randf() < .7 else 1.0); S.append(Vector2(w, m) if lar else Vector2(m, w))
	S.shuffle()
	for q in S: if j.mundo.empuja(q, .5, PISO).distance_to(q) < .01 and not j.a_la_vista(q): return q
	for q in S: if q.distance_to(P) > minf(lejos, 40.0) and j.mundo.empuja(q, .5, PISO).distance_to(q) < .01: return q
	return S[0] if S.size() else P
func salidas() -> Array: # las tres más cercanas, para el mapa
	if not abajo: return []
	var P := Vector2(j.yo.p.x, j.yo.p.z); var S := E.duplicate(); S.sort_custom(func(a, b): return a.p.distance_squared_to(P) < b.p.distance_squared_to(P)); return S.slice(0, 3).map(func(e): return {"p": e.calle, "n": "Salida a la calle", "c": Color("9fd0ff")})
func coladera(P: Vector2) -> Vector2: # la más cercana, para señalarla en una misión
	var b := Vector2.INF; for e in E: if b == Vector2.INF or e.calle.distance_squared_to(P) < b.distance_squared_to(P): b = e.calle
	return b
# ---------------------------------------------------------------- cada cuadro
func paso(dt: float) -> void:
	if not ocupado and (j.yo.p.y < HONDO) != abajo: cambia(not abajo) # al continuar una partida, o si despiertas en el refugio
	var ta: Jugador.Tarea = j.yo.tarea; if ta and ta.texto in ["Subiendo a la calle", "Bajando a la alcantarilla"]: telon.visible = true; telon.modulate.a = smoothstep(ta.dur - .45, ta.dur - .05, ta.t)
	elif telon.visible and not ocupado: telon.modulate.a = Esqueleto.damp(telon.modulate.a, 0.0, 6.0, dt); telon.visible = telon.modulate.a > .01
	if not abajo: return
	turno += 1; var P: Vector3 = j.yo.p; var q := Vector2(P.x, P.z); dia = clampf(j.tiempo.dia * (1.0 - .5 * j.tiempo.lluvia), .05, 1.0); RenderingServer.global_shader_parameter_set("luz_calle", Vector3(.58, .78, 1.0) * dia + Vector3.ONE * j.tiempo.rayo)
	for i in vivas:
		var l := L[i]; var v := l.base
		match l.tipo:
			1: l.t += dt; var f := fposmod(l.t * .31, 1.0); v *= 1.0 if f < .55 else (.12 if sin(l.t * 31.0) + sin(l.t * 17.3) > .2 else .9) if f < .8 else .05
			2: v = 0.0
			3: v = .95 * dia + .35 * j.tiempo.rayo
			4: v = .62 * dia + .25 * j.tiempo.rayo
		if absf(v - l.v) > .015 or (v == 0.0 and l.v != 0.0): l.v = v; for t: Tramo in l.en: _alumbra(t)
		if l.tipo < 4: halos.multimesh.set_instance_color(i, (Color(1, .74, .40) if l.fria == 0.0 else Color(.58, .78, 1.0) * .5) * l.v)
	if turno % 10 == 0: _cerca()
	_omnis(q); _suena(dt)
func _omnis(q: Vector2) -> void: # a los cuerpos y las cosas los alumbran luces de verdad, en las lámparas más cercanas
	var S: Array[Luz] = []; for i in vivas: var l := L[i]; if l.v > .04 and l.p.distance_squared_to(q) < 784.0: S.append(l)
	S.sort_custom(func(a, b): return a.p.distance_squared_to(q) < b.p.distance_squared_to(q))
	for i in omni.size():
		var o := omni[i]; if i >= S.size(): o.visible = false; continue
		var l := S[i]; o.visible = true; o.position = Vector3(l.p.x, PISO + 3.1, l.p.y); o.light_color = Color(1, .87, .66) if l.fria == 0.0 else Color(.78, .89, 1); o.light_energy = 5.2 * l.v * clampf(1.4 - l.p.distance_to(q) / 24.0, 0.0, 1.0)
func _suena(dt: float) -> void:
	gota -= dt
	if gota <= 0.0: gota = randf_range(.8, 3.4); var P: Vector3 = j.yo.p; var v := Vector2.from_angle(randf() * TAU) * randf_range(3, 14); Sonidos.una.en("gota", Vector3(P.x + v.x, PISO, P.z + v.y), randf_range(-16, -7), .85, 1.2)
	if not rio.playing: rio.play(randf() * 3.0)
func _alumbra(t: Tramo) -> void:
	if t.nodo == null or t.k == "cosa": return
	for h in t.nodo.get_children(): if h is MeshInstance3D and h.material_override == null or h.has_meta("agua"): _luces(h, t)
func _luces(h: GeometryInstance3D, t: Tramo) -> void: for i in t.luces.size(): var l := t.luces[i]; h.set_instance_shader_parameter("l%d" % i, Vector4(l.p.x, l.p.y, l.v, l.fria))
func _cerca(todo := false) -> void: # lo que alcanzas a ver: tu túnel, y las entradas de los otros cuando estás en un cruce
	var P := Vector2(j.yo.p.x, j.yo.p.z); var hoy := 0; vivas.clear(); for i in L.size(): if L[i].p.distance_squared_to(P) < 16900.0: vivas.append(i)
	for t in T:
		var q := t.p - P; var d := maxf(absf(q.x), absf(q.y)); var lado := minf(absf(q.x), absf(q.y)); var si := d < (VE if t.k != "cosa" else 60.0) + (6.0 if t.nodo else 0.0) and (lado < 5.0 or d < 36.0 or (lado < 34.0 and d < 70.0))
		if si and t.nodo == null and (todo or hoy < 2 or d < 40.0): hoy += 1; _pon(t)
		if not si and t.nodo: _suelta(t)
func _suelta(t: Tramo) -> void:
	if t.nodo == null: return
	t.nodo.queue_free(); t.nodo = null; if cuerpos.has(t): PhysicsServer3D.free_rid(cuerpos[t]); cuerpos.erase(t)
func _pon(t: Tramo) -> void:
	t.nodo = Node3D.new(); t.nodo.transform = t.t; add_child(t.nodo)
	if t.k == "cosa": _cosa(t); return
	var m: Array = _malla(t.k); var n := MeshInstance3D.new(); n.mesh = m[0]; n.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; n.layers = 2; t.nodo.add_child(n)
	if m[1]: var a := MeshInstance3D.new(); a.mesh = m[1]; a.material_override = mat_agua; a.set_meta("agua", true); a.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; a.layers = 2; t.nodo.add_child(a)
	if m[2]: var h := MeshInstance3D.new(); h.mesh = m[2]; h.material_override = mat_haz; h.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; h.layers = 2; t.nodo.add_child(h)
	_alumbra(t); if t.k != "escala": cuerpos[t] = j.ciudad.solido(m[3], t.t.orthonormalized(), false)
func _cosa(t: Tramo) -> void:
	var g := azar(t.semilla, 3.0) * TAU
	match t.que:
		"body":
			var c := Cuerpo.new(); c.viste(j.zombies.mallas[Zombies.ID[t.semilla % 6]]); var k := "cae2" if t.semilla % 3 else "cae"; c.a = k; c.b = ""; c.t = c.clips[k].d; c.rotation.y = (0.0 if t.semilla % 2 else PI) + randf_range(-.2, .2); c.position = Vector3(-.15, 0, 0); c.set_instance_shader_parameter("tinte", Vector3(.62, .6, .56)); t.nodo.add_child(c); c.escribe()
		"suitcase": var m := Molde.new(); m.caja(Vector3(0, .15, 0), Vector3(.72, .24, .48), CUERO, .3); m.caja(Vector3(0, .15, 0), Vector3(.735, .03, .495), FIERRO, .3); m.caja(Vector3(-.08, .17, .262), Vector3(.2, .04, .05), NEGRO, .3); var n := MeshInstance3D.new(); n.mesh = m.malla(); t.nodo.add_child(n)
		"barrel": _modelo(t, "o08_0", Transform3D(Basis(Vector3.UP, g), Vector3.ZERO))
		"toolbox": _modelo(t, "o24_0", Transform3D(Basis(Vector3.UP, PI / 2 + .2).scaled(Vector3.ONE * 1.4), Vector3.ZERO))
		_:
			_modelo(t, "o17_0", Transform3D(Basis(Vector3.UP, .25), Vector3(.05, 0, -.3))); _modelo(t, "o17_1", Transform3D(Basis(Vector3.UP, -.4 - g * .05), Vector3(0, 0, .36)))
			if t.que == "crate": _modelo(t, "o17_1", Transform3D(Basis(Vector3.UP, .9).scaled(Vector3.ONE * .8), Vector3(.05, _modelo_alto("o17_0"), -.3)))
func _modelo_alto(id: String) -> float: return (load("res://malla/c/%sb.zm" % id) as Mesh).get_aabb().end.y
func _modelo(t: Tramo, id: String, x: Transform3D) -> void: var n := MeshInstance3D.new(); n.mesh = load("res://malla/c/%sb.zm" % id); n.transform = x; n.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; t.nodo.add_child(n)
func luz_de(a: Environment, s: DirectionalLight3D) -> void: # sin sol ni cielo: un verde muy oscuro y neblina negra
	s.light_energy = 0.0; a.background_energy_multiplier = .01; a.ambient_light_sky_contribution = 0.0; a.ambient_light_color = Color(.55, .62, .52); a.ambient_light_energy = .27; a.fog_light_color = Color(.30, .34, .24); a.fog_light_energy = .035; a.fog_density = .021; a.fog_aerial_perspective = 0.0; a.fog_sun_scatter = 0.0; if a.fog_height_density != 0.0: bruma = a.fog_height_density; a.fog_height_density = 0.0 # la bruma del suelo taparía todo aquí abajo
	for q in [["luz_sol", Vector3.ZERO], ["luz_sombra", Vector3(.020, .023, .018)], ["cielo_tono", Vector3.ZERO], ["mojado", 0.0], ["nublado", 0.0], ["noche", 1.0]]: RenderingServer.global_shader_parameter_set(q[0], q[1])
# ---------------------------------------------------------------- las piezas
func _arma() -> void:
	mat = ShaderMaterial.new(); mat.shader = load("res://sombreado/tunel.gdshader"); var c: ShaderMaterial = load("res://mat/c_mundo.res"); for k in ["tc", "tn", "ruido"]: mat.set_shader_parameter(k, c.get_shader_parameter(k))
	mat_agua = ShaderMaterial.new(); mat_agua.shader = load("res://sombreado/tunel_agua.gdshader"); mat_agua.set_shader_parameter("ondas", load("res://tex/ondas.png")); mat_haz = ShaderMaterial.new(); mat_haz.shader = load("res://sombreado/haz.gdshader"); mat_haz.set_shader_parameter("ruido", load("res://tex/ruido.png"))
	var mm := MultiMesh.new(); mm.transform_format = MultiMesh.TRANSFORM_3D; mm.use_colors = true; var q := QuadMesh.new(); q.size = Vector2(1, 1); mm.mesh = q; mm.instance_count = L.size()
	for i in L.size(): mm.set_instance_transform(i, Transform3D(Basis(), Vector3(L[i].p.x, PISO + 3.2, L[i].p.y) if L[i].tipo < 4 else Vector3(0, -900, 0))); mm.set_instance_color(i, Color.BLACK)
	var m := ShaderMaterial.new(); m.shader = load("res://sombreado/halo.gdshader"); halos.multimesh = mm; halos.material_override = m; halos.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; halos.custom_aabb = AABB(Vector3(-2600, PISO, 880), Vector3(820, 6, 1740)); halos.layers = 2; add_child(halos)
	for i in 3: var o := OmniLight3D.new(); o.omni_range = 17.0; o.omni_attenuation = 1.25; o.shadow_enabled = false; o.light_specular = .5; o.light_cull_mask = 1; o.visible = false; add_child(o); omni.append(o)
	var cl := CanvasLayer.new(); cl.layer = 3; add_child(cl); telon.color = Color("050606"); telon.set_anchors_preset(Control.PRESET_FULL_RECT); telon.mouse_filter = Control.MOUSE_FILTER_IGNORE; telon.visible = false; cl.add_child(telon)
	rio.stream = load("res://sonido/tunel0.wav"); rio.volume_db = -19.0; add_child(rio); visible = false; for k in ["rectoa", "rectob", "cruce0", "cruce1", "cruce2", "tope", "escala"]: _malla(k)
func muestras() -> Array: return [[mallas.cruce1[0], null], [mallas.cruce1[1], mat_agua], [mallas.cruce1[2], mat_haz], [halos.multimesh.mesh, halos.material_override]] # una de cada clase, para preparar los gráficos al abrir
static func perfil(off: float, lados := 12) -> Array: # el contorno por dentro, de abajo a la derecha, por la bóveda, a abajo a la izquierda: [punto, normal, largo recorrido, luz]
	var a := A - off; var h := ALTO - MURO - off; var P := [[Vector2(a, 0), Vector2(-1, 0), .62], [Vector2(a, .5), Vector2(-1, 0), .95]]
	for i in lados + 1: var w := PI * i / lados; P.append([Vector2(cos(w) * a, MURO + sin(w) * h), -Vector2(cos(w) / a, sin(w) / h).normalized(), 1.0])
	P.append([Vector2(-a, .5), Vector2(1, 0), .95]); P.append([Vector2(-a, 0), Vector2(1, 0), .62]); var s := 0.0
	for i in P.size(): s += P[i][0].distance_to(P[maxi(i - 1, 0)][0]); P[i].append(s)
	return P
static func tira(m: Molde, P: Array, z0: float, z1: float, que: Array, desde := 0, hasta := 999) -> void: # la pared y la bóveda entre dos cortes
	var k := m.V.size(); var e: float = que[4]; var n := mini(P.size(), hasta); var c := 0
	for i in range(desde, n):
		var q: Array = P[i]; var p: Vector2 = q[0]; var no := Vector3(q[1].x, q[1].y, 0); var arr := Vector3(0, 0, 1).cross(no); c += 1
		for z: float in [z0, z1]: m._v(Vector3(p.x, p.y, z), no, Vector3(0, 0, 1), -arr, Vector2(z / e, q[3] / e), que, q[2])
	for i in c - 1: for x: int in [0, 3, 1, 0, 2, 3]: m.I.append(k + i * 2 + x)
static func costado(m: Molde, P: Array, Q: Array, z: float, s: float, que: Array) -> void: # el canto de un arco, hacia s
	for i in P.size() - 1:
		var k := m.V.size(); var e: float = que[4]; for q: Vector2 in [P[i][0], P[i + 1][0], Q[i + 1][0], Q[i][0]]: m._v(Vector3(q.x, q.y, z), Vector3(0, 0, s), Vector3(1, 0, 0), Vector3(0, 1, 0), q / e, que, .9)
		for x: int in ([0, 1, 2, 0, 2, 3] if s > 0.0 else [0, 2, 1, 0, 3, 2]): m.I.append(k + x)
static func arco(m: Molde, z0: float, z1: float, off: float, que: Array) -> void: var P := perfil(0.0); var Q := perfil(off); tira(m, Q, z0, z1, que); costado(m, P, Q, z0, -1.0, que); costado(m, P, Q, z1, 1.0, que)
static func piso_de(m: Molde, x0: float, x1: float, z0: float, z1: float, que: Array, ao := 1.0) -> void: m.cara(Vector3(x0, 0, z0), Vector3(0, 0, z1 - z0), Vector3(x1 - x0, 0, 0), que, ao)
static func agua(R: Array) -> ArrayMesh:
	var V := PackedVector3Array(); var N := PackedVector3Array(); var I := PackedInt32Array()
	for r in R:
		var k := V.size(); for q in [[r[0], r[2]], [r[1], r[2]], [r[1], r[3]], [r[0], r[3]]]: V.append(Vector3(q[0], AGUA, q[1])); N.append(Vector3.UP)
		for x: int in [0, 1, 2, 0, 2, 3]: I.append(k + x)
	var a := []; a.resize(Mesh.ARRAY_MAX); a[Mesh.ARRAY_VERTEX] = V; a[Mesh.ARRAY_NORMAL] = N; a[Mesh.ARRAY_INDEX] = I; var m := ArrayMesh.new(); m.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, a); return m
static func haz(x: float, y0: float, r0: float, y1: float, r1: float) -> ArrayMesh: # de y0 (arriba) a y1
	var V := PackedVector3Array(); var N := PackedVector3Array(); var U := PackedVector2Array(); var I := PackedInt32Array()
	for i in 17: var w := TAU * i / 16; var d := Vector3(cos(w), 0, sin(w)); V.append(Vector3(x, y0, 0) + d * r0); V.append(Vector3(x, y1, 0) + d * r1); N.append(d); N.append(d); U.append(Vector2(0, 1)); U.append(Vector2(0, 0))
	for i in 16: for q: int in [0, 1, 2, 1, 3, 2]: I.append(i * 2 + q)
	var a := []; a.resize(Mesh.ARRAY_MAX); a[Mesh.ARRAY_VERTEX] = V; a[Mesh.ARRAY_NORMAL] = N; a[Mesh.ARRAY_TEX_UV] = U; a[Mesh.ARRAY_INDEX] = I; var m := ArrayMesh.new(); m.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, a); return m
func _malla(k: String) -> Array: # [piedra, agua, haz de luz, forma exacta para las balas]
	if mallas.has(k): return mallas[k]
	var m := Molde.new(); var ag: ArrayMesh = null; var hz: ArrayMesh = null
	if k.begins_with("recto"): var l := 24.0; _recto(m, l, k.ends_with("b")); ag = agua([[-CANAL, CANAL, -l / 2, l / 2]])
	elif k.begins_with("cruce"):
		var ab := [k != "cruce0", k != "cruce2"]; _cruce(m, ab); var R := [[-CANAL, CANAL, -A, A]]; if ab[0]: R.append([-A, -CANAL, -CANAL, CANAL])
		if ab[1]: R.append([CANAL, A, -CANAL, CANAL])
		ag = agua(R); hz = haz(0.0, 3.46, .34, .05, 1.0)
	elif k == "tope": _pared_final(m)
	else: _escala(m); hz = haz(.28, 2.84, .39, .05, .62)
	var f := m.malla(); f.surface_set_material(0, mat); mallas[k] = [f, ag, hz, f.create_trimesh_shape()]; return mallas[k]
func _recto(m: Molde, l: float, b: bool) -> void:
	var h := l / 2; var P := perfil(0.0); tira(m, P, -h, h, LADRILLO)
	for s: float in [-1.0, 1.0]:
		piso_de(m, minf(s * .95, s * A), maxf(s * .95, s * A), -h, h, LOSA); piso_de(m, minf(s * CANAL, s * .95), maxf(s * CANAL, s * .95), -h, h, BORDE); m.cara(Vector3(s * CANAL, FONDO, -h * s), Vector3(0, 0, l * s), Vector3(0, -FONDO, 0), BORDE, .5, .9)
	for z: float in [-h, -h / 3.0, h / 3.0]: arco(m, z - .2 if z > -h else z, z + .2, .1, ARCO)
	# tubería, del lado donde no están las escaleras
	m.tubo(Vector3(-1.95, 2.24, -h), Vector3(-1.95, 2.24, h), .115, .115, TUBO, 9); m.tubo(Vector3(-2.07, 1.94, -h), Vector3(-2.07, 1.94, h), .04, .04, TUBITO, 6); m.tubo(Vector3(2.13, 2.34, -h), Vector3(2.13, 2.34, h), .022, .022, NEGRO, 5)
	for z: float in [-h * .74, h * .05, h * .7]: m.tubo(Vector3(-1.95, 2.24, z - .05), Vector3(-1.95, 2.24, z + .05), .165, .165, TUBO, 9); m.caja(Vector3(-2.08, 2.06, z + .5), Vector3(.26, .05, .07), FIERRO)
	# la lámpara
	m.caja(Vector3(0, 3.39, 0), Vector3(.24, .06, 1.16), FIERRO); m.caja(Vector3(0, 3.335, 0), Vector3(.13, .06, 1.04), VIDRIO); for z: float in [-.36, .36]: m.tubo(Vector3(0, 3.4, z), Vector3(0, 3.5, z), .016, .016, FIERRO, 4)
	for z: float in [-.46, -.23, 0.0, .23, .46]: m.caja(Vector3(0, 3.30, z), Vector3(.19, .014, .014), FIERRO)
	# un desagüe que escurre, y escombro junto a la pared
	var z := h * (.5 if b else -.42); var y := .95 if b else .7; var r := .26 if b else .2; var s := -1.0
	m.tubo(Vector3(s * 2.25, y, z), Vector3(s * 2.0, y, z), r, r, ARCO, 12, NEGRO); m.cara(Vector3(-2.188, 0, z + r * .8), Vector3(0, 0, -r * 1.6), Vector3(0, y - r * .6, 0), [41, Color(.05, .055, .035), .3, 0.0, 1.8], .8)
	var az := RandomNumberGenerator.new(); az.seed = 7 if b else 3
	for i in (9 if b else 5): var q := az.randf_range(.04, .13); m.piedra(Vector3((A - q * 1.1 - az.randf() * .3) * (1.0 if az.randf() < .5 else -1.0), q * .35, az.randf_range(-h * .9, h * .9)), Vector3(q, q * .6, q * az.randf_range(.8, 1.5)), [41, Color(.17, .12, .09), .9, 0.0, .5] if az.randf() < .6 else ARCO, i, 6, 3)
	if b: m.tubo(Vector3(2.13, 2.34, h * .2), Vector3(1.96, 1.62, h * .2 + .5), .02, .02, NEGRO, 5); m.tubo(Vector3(1.96, 1.62, h * .2 + .5), Vector3(2.1, 1.2, h * .2 + .62), .02, .016, NEGRO, 5) # un cable suelto
static func techo(s: float) -> float: return MURO + (ALTO - MURO) * sqrt(maxf(0.0, 1.0 - s * s / (A * A)))
func _cruce(m: Molde, ab: Array) -> void: # dos bóvedas que se atraviesan
	var n := 14; var e: float = LADRILLO[4]; var X := []; for i in n + 1: X.append(-A * cos(PI * i / n))
	var arc := func(s: float) -> float: return asin(clampf(s / A, -1.0, 1.0)) * 1.84
	for a in n: for b in n: for l in 2: # cada cuadro en dos triángulos, cortados por donde se juntan las dos bóvedas
		var k := m.V.size(); var Q: Array = ([[a, b], [a + 1, b], [a + 1, b + 1]] if l == 0 else [[a, b], [a + 1, b + 1], [a, b + 1]]) if a + b != n - 1 else ([[a, b], [a + 1, b], [a, b + 1]] if l == 0 else [[a + 1, b], [a + 1, b + 1], [a, b + 1]])
		var cx: float = (X[Q[0][0]] + X[Q[1][0]] + X[Q[2][0]]) / 3.0; var cz: float = (X[Q[0][1]] + X[Q[1][1]] + X[Q[2][1]]) / 3.0; var ancho: bool = (ab[1] if cx > 0.0 else ab[0]) and techo(cz) > techo(cx)
		for q in Q:
			var x: float = X[q[0]]; var z: float = X[q[1]]; var s := z if ancho else x; var y := techo(s); var w := asin(clampf(s / A, -1.0, 1.0)); var no := -Vector3(0, cos(w) / (ALTO - MURO), sin(w) / A).normalized() if ancho else -Vector3(sin(w) / A, cos(w) / (ALTO - MURO), 0).normalized()
			var lar := Vector3(1, 0, 0) if ancho else Vector3(0, 0, 1); m._v(Vector3(x, y, z), no, lar, no.cross(lar), Vector2((x if ancho else z) / e, arc.call(s) / e), LADRILLO, .95)
		for x: int in [0, 2, 1]: m.I.append(k + x)
	for s: float in [-1.0, 1.0]:
		var abre: bool = ab[1] if s > 0.0 else ab[0]; var x0 := minf(s * CANAL, s * A); var x1 := maxf(s * CANAL, s * A)
		if abre:
			for z: float in [-1.0, 1.0]: piso_de(m, x0, x1, minf(z * CANAL, z * A), maxf(z * CANAL, z * A), LOSA); m.cara(Vector3(s * CANAL, FONDO, z * 1.475 - .725 * s), Vector3(0, 0, 1.45 * s), Vector3(0, -FONDO, 0), BORDE, .5, .9); m.cara(Vector3(1.475 * s + .725 * z, FONDO, z * CANAL), Vector3(-1.45 * z, 0, 0), Vector3(0, -FONDO, 0), BORDE, .5, .9)
		else:
			piso_de(m, x0, x1, -A, A, LOSA); m.cara(Vector3(s * CANAL, FONDO, -A * s), Vector3(0, 0, 2 * A * s), Vector3(0, -FONDO, 0), BORDE, .5, .9); m.cara(Vector3(s * A, 0, -A * s), Vector3(0, 0, 2 * A * s), Vector3(0, MURO, 0), LADRILLO, .7, 1.0); m.caja(Vector3(s * 2.13, 1.5, 0), Vector3(.05, .5, .9), [14, Color(.09, .10, .09), .5, .4, 1.0])
	for q in [[0.0, true], [PI, true], [PI / 2, ab[1]], [-PI / 2, ab[0]]]: if q[1]: m.t = Transform3D(Basis(Vector3.UP, q[0]), Vector3.ZERO); arco(m, A, A + .34, .15, ARCO)
	m.t = Transform3D(); m.tubo(Vector3(0, 3.475, 0), Vector3(0, 3.6, 0), .34, .34, ARCO, 16, VIDRIO); m.caja(Vector3(0, 3.44, 0), Vector3(.05, .05, .78), FIERRO) # la rejilla de la calle
	for i in 4: m.caja(Vector3(0, 3.45, -.24 + .16 * i), Vector3(.74, .035, .035), FIERRO)
	for i in 12: var w := TAU * i / 12.0; m.caja(Vector3(cos(w) * .39, 3.45, sin(w) * .39), Vector3(.11, .09, .215), FIERRO, -w)
func _pared_final(m: Molde) -> void: # al final del colector, un tubo grande con reja
	var P := perfil(0.0); var e: float = LADRILLO[4]; var k := m.V.size(); m._v(Vector3(0, 1.2, 0), Vector3(0, 0, 1), Vector3(1, 0, 0), Vector3(0, 1, 0), Vector2(0, 1.2 / e), LADRILLO, 1.0)
	for q in P: m._v(Vector3(q[0].x, q[0].y, 0), Vector3(0, 0, 1), Vector3(1, 0, 0), Vector3(0, 1, 0), q[0] / e, LADRILLO, .9)
	for i in P.size(): m.I.append_array([k, k + 1 + (i + 1) % P.size(), k + 1 + i])
	m.cara(Vector3(-CANAL, FONDO, 0), Vector3(2 * CANAL, 0, 0), Vector3(0, -FONDO, 0), LADRILLO, .5); m.tubo(Vector3(0, .62, -.1), Vector3(0, .62, .22), .95, .95, ARCO, 18, ARCO); m.tubo(Vector3(0, .62, .1), Vector3(0, .62, .235), .78, .78, NEGRO, 18)
	for i in 6: var x := -.6 + .24 * i; var h := sqrt(.64 - x * x); m.tubo(Vector3(x, .62 - h, .27), Vector3(x, .62 + h, .27), .022, .022, FIERRO, 6)
	m.caja(Vector3(0, .9, .28), Vector3(1.5, .05, .03), FIERRO)
func _escala(m: Molde) -> void: # del lado de la pared (+x), con el tiro que sube a la coladera
	for z: float in [-.23, .23]: m.tubo(Vector3(.5, 0, z), Vector3(.5, 3.4, z), .024, .024, FIERRO, 6); for y: float in [.35, 1.5]: m.caja(Vector3(.65, y, z), Vector3(.3, .035, .035), FIERRO)
	for i in 11: m.tubo(Vector3(.5, .28 + i * .3, -.23), Vector3(.5, .28 + i * .3, .23), .016, .016, FIERRO, 5)
	var c := Vector3(.28, 0, 0); m.tubo(c + Vector3(0, 2.86, 0), c + Vector3(0, 3.6, 0), .5, .5, TIRO, 18, NEGRO); var k := m.V.size()
	for i in 17: # el hueco por dentro y el labio de abajo
		var w := TAU * i / 16; var d := Vector3(cos(w), 0, sin(w)); var g := Vector3(-sin(w), 0, cos(w))
		m._v(c + d * .5 + Vector3(0, 2.856, 0), Vector3.DOWN, g, d, Vector2(w * .3, 0), TIRO, 1.0); m._v(c + d * .4 + Vector3(0, 2.856, 0), Vector3.DOWN, g, d, Vector2(w * .3, .08), TIRO, 1.0)
	for i in 16: m.I.append_array([k + i * 2, k + i * 2 + 1, k + i * 2 + 2, k + i * 2 + 1, k + i * 2 + 3, k + i * 2 + 2])
	m.tubo(c + Vector3(0, 2.844, 0), c + Vector3(0, 2.85, 0), .4, .4, VIDRIO, 16); pass
