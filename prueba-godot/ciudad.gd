class_name Ciudad extends Node3D
# La ciudad entera por zonas. Lo lejano es una versión sencilla que siempre está; lo cercano, la mercancía, los interiores y los
# modelos se leen de fondo al acercarse y se sueltan al alejarse. Todo va directo al servidor de dibujo, sin nodos.
# Cerca de ti también están las superficies exactas contra las que pegan las balas.
const CAR := "res://ciudad/"; var ori := -420.0; var car := CAR; var lado := 60.0; var clases := CLASES; var hasta := 152.0; var tope := 150.0 # el campo usa otras medidas (Sitios)
# clase: [medida de la zona, se ve hasta, se empieza a leer a, se suelta a, superficie para balas a]
const CLASES := {"g": [60.0, 64.0, 92.0, 130.0, 70.0], "d": [30.0, 40.0, 62.0, 90.0, 36.0], "p": [30.0, 15.0, 34.0, 60.0, 0.0], "v": [60.0, 95.0, 110.0, 150.0, 0.0], "c": [60.0, 62.0, 80.0, 110.0, 0.0], "i": [0.0, 24.0, 40.0, 70.0, 24.0]}
class Zona:
	var nom := ""; var cl := ""; var r := Rect2(); var malla: Mesh; var inst := RID(); var ve := false; var forma: Shape3D; var cuerpo := RID(); var dura := false; var ce: Celda
class Celda:
	var r := Rect2(); var zs: Array[Zona] = []; var g: Zona; var l: Zona; var m: Zona; var viva := false
class Puesto:
	var i := 0; var t := Transform3D(); var p := Vector2(); var id := 0; var inst := RID(); var som := RID(); var niv := -1; var lejos := 90.0; var casa := -1; var pint := Vector3.ONE; var grande := 1.0; var cuerpo := RID(); var lote: Lote; var li := 0
class Lote: # edificios iguales de una misma parte del mapa, vistos de muy lejos: un solo dibujo para todos
	var r := Rect2(); var mm: MultiMesh; var inst := RID(); var qs: Array[Puesto] = []; var ve := false
	func quita(q: Puesto, si: bool) -> void: mm.set_instance_transform(q.li, Transform3D(Basis.from_scale(Vector3.ZERO), q.t.origin) if si else q.t)
class Grupo:
	var r := Rect2(); var qs: Array[Puesto] = []; var hasta := 0.0; var viva := false
var dat := {}; var cuadros: Array[Celda] = []; var fijas: Array[Zona] = []; var siluetas: Array[Zona] = []; var lotes: Array[Lote] = []; var casas := {}; var grupos: Array[Grupo] = []; var esc := RID(); var espacio := RID(); var mallas := {}; var usada := {}; var formas := {}; var metales := {}; var P := Vector2(1e9, 1e9); var turno := 0; var alcance := 1.0; var pidiendo := {}; var ids: PackedStringArray; var nuevas := 0
var fogatas := MultiMeshInstance3D.new(); var luz := OmniLight3D.new(); var fuegos: Array[Vector4] = []
static func lee() -> Dictionary: return Pieza.dato(CAR + "ciudad.dat")
func _enter_tree() -> void: esc = get_world_3d().scenario; espacio = get_world_3d().space
func inst(m: Mesh, t := Transform3D()) -> RID:
	var q := RenderingServer.instance_create2(m.get_rid(), esc); RenderingServer.instance_set_transform(q, t); RenderingServer.instance_geometry_set_cast_shadows_setting(q, RenderingServer.SHADOW_CASTING_SETTING_OFF); return q
static var mapas := []
static func pon_mapas() -> void: # los mapas de luz se leen con la pantalla de carga ya puesta, no antes
	if mapas: return
	for q: Array in [["mapa_sombra", "sombra_a"], ["mapa_luz", "luz_ciudad"], ["campo_luz", "campo_luz"]]: var t: Texture2D = load("res://tex/%s.png" % q[1]); mapas.append(t); RenderingServer.global_shader_parameter_set(q[0], t)
func prepara(d: Dictionary, avance: Callable) -> void: # lo que siempre está: piso, silueta lejana y los modelos en su versión más ligera
	pon_mapas()
	dat = d; ids = d.ids; var n := 0; var total: int = d.zonas.size(); var t := Time.get_ticks_msec(); var C := {}
	for k: String in d.zonas:
		n += 1; var w := k.split("_")
		if k[0] == "t": continue
		var z := Zona.new(); z.nom = k; z.cl = k[0]; z.dura = d.zonas.has("t" + k)
		if k[0] == "i": casas[int(w[1])] = z; continue
		var m: float = 420.0 if k[0] == "s" else (320.0 if clases.has("l") else 240.0) if k[0] == "m" else (clases[k[0]][0] if clases.has(k[0]) else lado); z.r = Rect2(ori + int(w[1]) * m, ori + int(w[2]) * m, m, m)
		if k[0] in ["s", "l"] and not clases.has(k[0]): z.malla = load(car + k + ".zm"); z.inst = inst(z.malla); z.ve = true; fijas.append(z)
		if k[0] == "m": z.malla = load(car + k + ".zm"); z.inst = inst(z.malla); RenderingServer.instance_set_visible(z.inst, false); fijas.append(z); siluetas.append(z); continue
		if k[0] != "s": _celda(C, z)
		if Time.get_ticks_msec() - t > 30: avance.call(.5 * n / total); await get_tree().process_frame; t = Time.get_ticks_msec()
	for e in d.edificios: if casas.has(e.id): var z: Zona = casas[e.id]; z.r = Rect2(e.x - e.w * .5, e.z - e.d * .5, e.w, e.d); _celda(C, z)
	for c in cuadros: for z in siluetas: if z.r.has_point(c.r.get_center()): c.m = z
	for i in ids.size():
		mallas[ids[i] + "c"] = load("res://malla/c/%sc.zm" % ids[i])
		if Time.get_ticks_msec() - t > 30: avance.call(.5 + .3 * i / ids.size()); await get_tree().process_frame; t = Time.get_ticks_msec()
	var mt: PackedFloat32Array = d.mt; var G := {}
	for i: int in d.mi.size():
		var o := i * 12; var q := Puesto.new(); q.i = i; q.id = d.mi[i]; q.t = Transform3D(Vector3(mt[o], mt[o + 1], mt[o + 2]), Vector3(mt[o + 3], mt[o + 4], mt[o + 5]), Vector3(mt[o + 6], mt[o + 7], mt[o + 8]), Vector3(mt[o + 9], mt[o + 10], mt[o + 11])); q.p = Vector2(mt[o + 9], mt[o + 11]); q.lejos = alcanza(ids[q.id], d.mm[i]); q.casa = d.mb[i]
		q.pint = Vector3(d.mc[i * 3], d.mc[i * 3 + 1], d.mc[i * 3 + 2])
		var b: AABB = mallas[ids[q.id] + "c"].get_aabb(); q.grande = clampf(b.size.length() * q.t.basis.get_scale().x / 2.2, .45, 2.2); var ce := Vector2i(floori(q.p.x / 30.0), floori(q.p.y / 30.0))
		if not G.has(ce): var g := Grupo.new(); g.r = Rect2(ce.x * 30.0, ce.y * 30.0, 30, 30); G[ce] = g; grupos.append(g)
		G[ce].qs.append(q); G[ce].hasta = maxf(G[ce].hasta, q.lejos)
		if i % 400 == 399: avance.call(.8 + .2 * i / d.mi.size()); await get_tree().process_frame
	_lotes(); _fuegos(d.fuegos); avance.call(1.0)
# piezas que aparecen o se quitan jugando (refugio, árboles talados)
func agrega(id: String, t: Transform3D, lejos := 120.0) -> Puesto:
	if not mallas.has(id + "c"): mallas[id + "c"] = load("res://malla/c/%sc.zm" % id)
	var q := Puesto.new(); q.i = -1; q.id = ids.find(id); q.t = t; q.p = Vector2(t.origin.x, t.origin.z); q.lejos = lejos
	if q.id < 0: q.id = ids.size(); ids.append(id)
	q.grande = clampf(mallas[id + "c"].get_aabb().size.length() * t.basis.get_scale().x / 2.2, .45, 2.2); var g := grupo(q.p)
	if g == null: g = Grupo.new(); g.r = Rect2(floorf(q.p.x / 30.0) * 30.0, floorf(q.p.y / 30.0) * 30.0, 30, 30); grupos.append(g)
	g.qs.append(q); g.hasta = maxf(g.hasta, lejos)
	if g.viva: modelo(q)
	return q
func grupo(p: Vector2) -> Grupo:
	for g in grupos: if g.r.has_point(p): return g
	return null
func quita(q: Puesto) -> void:
	suelta(q); var g := grupo(q.p); if g: g.qs.erase(q)
func prende(v: Vector4) -> void: if not fuegos.has(v): fuegos.append(v) # una lumbre nueva: aquí solo su luz
func apaga(v: Vector4) -> void: fuegos.erase(v)
func en_lote(_id: String) -> bool: return false
func _lotes() -> void:
	var L := {}
	for g in grupos:
		for q in g.qs:
			if not en_lote(ids[q.id]): continue
			var k := Vector3i(floori(q.p.x / 480.0), floori(q.p.y / 480.0), q.id)
			if not L.has(k): L[k] = Lote.new(); lotes.append(L[k])
			q.lote = L[k]; q.li = q.lote.qs.size(); q.lote.qs.append(q)
	for l in lotes:
		var nom := ids[l.qs[0].id]; l.mm = MultiMesh.new(); l.mm.transform_format = MultiMesh.TRANSFORM_3D; l.mm.mesh = load("res://malla/c/%sd.zm" % nom); l.mm.instance_count = l.qs.size(); var b := l.mm.mesh.get_aabb(); var t := l.qs[0].t * b
		for q in l.qs: l.mm.set_instance_transform(q.li, q.t); t = t.merge(q.t * b)
		l.mm.custom_aabb = t; l.r = Rect2(t.position.x, t.position.z, t.size.x, t.size.z); l.inst = RenderingServer.instance_create2(l.mm.get_rid(), esc); RenderingServer.instance_geometry_set_cast_shadows_setting(l.inst, RenderingServer.SHADOW_CASTING_SETTING_OFF); RenderingServer.instance_set_visible(l.inst, false)
func _celda(C: Dictionary, z: Zona) -> void:
	var c := z.r.get_center(); var k := Vector2i(floori((c.x - ori) / lado), floori((c.y - ori) / lado)); var q: Celda = C.get(k)
	if q == null: q = Celda.new(); q.r = Rect2(ori + k.x * lado, ori + k.y * lado, lado, lado); C[k] = q; cuadros.append(q)
	if z.cl == "l" and not clases.has("l"): q.l = z
	else:
		q.zs.append(z); z.ce = q; if z.cl == "g": q.g = z
func alcanza(_id: String, d: float) -> float: return minf(d, 150.0) if d > 0.0 else 120.0 # hasta dónde se dibuja un modelo
static func dist(r: Rect2, p: Vector2) -> float: return Vector2(maxf(maxf(r.position.x - p.x, p.x - r.end.x), 0.0), maxf(maxf(r.position.y - p.y, p.y - r.end.y), 0.0)).length()
func pide(f: String, cola := 8) -> Resource: # leer de fondo; devuelve el recurso cuando ya está
	if not pidiendo.has(f):
		if pidiendo.size() > cola: return null
		pidiendo[f] = turno; ResourceLoader.load_threaded_request(f, "", false); return null
	pidiendo[f] = turno; var s := ResourceLoader.load_threaded_get_status(f)
	if s == ResourceLoader.THREAD_LOAD_IN_PROGRESS: return null
	pidiendo.erase(f); nuevas += 1; return ResourceLoader.load_threaded_get(f) if s == ResourceLoader.THREAD_LOAD_LOADED else null
func _olvidadas(cuanto: int) -> void: # lo que se pidió y ya no hizo falta (te alejaste antes): si no se recoge, ocupa un lugar en la fila para siempre
	for f: String in pidiendo.keys():
		if turno - pidiendo[f] <= cuanto or ResourceLoader.load_threaded_get_status(f) == ResourceLoader.THREAD_LOAD_IN_PROGRESS: continue
		pidiendo.erase(f); if ResourceLoader.load_threaded_get_status(f) == ResourceLoader.THREAD_LOAD_LOADED: ResourceLoader.load_threaded_get(f)
# ---------------------------------------------------------------- cada cuadro
func paso(p: Vector3, todo := false) -> void: # se reparte en varios cuadros; cada cuadro estrena pocas cosas, para no dar tirones
	P = Vector2(p.x, p.z); turno += 1; nuevas = -100000 if todo else 0; var n := 1 if todo else 10
	for z in siluetas: # muy lejos queda una sola pieza por cada 16 cuadros
		var v := dist(z.r, P) > 300.0 * maxf(alcance, .8) * (.95 if z.ve else 1.0)
		if v != z.ve:
			z.ve = v; RenderingServer.instance_set_visible(z.inst, v)
			for c in cuadros: if c.m == z and c.l: c.l.ve = not v and not (c.g and c.g.ve); RenderingServer.instance_set_visible(c.l.inst, c.l.ve)
	for i in range(turno % n, cuadros.size(), n):
		var c := cuadros[i]; var d := dist(c.r, P)
		if d < hasta:
			c.viva = true; for z in c.zs: zona(z)
		elif c.viva:
			c.viva = false; for z in c.zs: suelta_zona(z)
		if c.l: var v := not (c.g and c.g.ve) and not (c.m and c.m.ve); if v != c.l.ve: c.l.ve = v; RenderingServer.instance_set_visible(c.l.inst, v)
	for i in range(turno % n, lotes.size(), n): var l := lotes[i]; var v := dist(l.r, P) < 700.0 * alcance; if v != l.ve: l.ve = v; RenderingServer.instance_set_visible(l.inst, v)
	for i in range(turno % n, grupos.size(), n):
		var g := grupos[i]; var d := dist(g.r, P)
		if d < minf(g.hasta * alcance, tope) * 1.06:
			g.viva = true; for q in g.qs: modelo(q)
		elif g.viva:
			g.viva = false; for q in g.qs: suelta(q)
	if turno % 240 == 0: limpia()
	if todo: _olvidadas(3)
	elif turno % 30 == 0: _olvidadas(90)
func zona(z: Zona) -> void:
	var c: Array = clases[z.cl]; var d := dist(z.r, P)
	if z.malla == null:
		if d < c[2] and nuevas < 2: z.malla = pide(car + z.nom + ".zm", 30 if z.cl == "i" or z.cl == "g" else 12); if z.malla: z.inst = inst(z.malla); z.ve = true
		if z.malla == null: return
	if d > c[3]: suelta_zona(z); return
	var v: bool = d < c[1] * (alcance if z.cl != "g" and z.cl != "i" else 1.0)
	if z.cl == "l" or z.cl == "h": v = v and not (z.ce.g and z.ce.g.ve) # la versión de lejos descansa mientras se ve la de cerca
	if v != z.ve: z.ve = v; RenderingServer.instance_set_visible(z.inst, v)
	if not z.dura: return
	if z.forma == null:
		if d < c[4] and nuevas < 2: z.forma = pide(car + "t" + z.nom + ".zm", 12); if z.forma: z.cuerpo = solido(z.forma, Transform3D(), false)
	elif d > c[4] + 25.0: PhysicsServer3D.free_rid(z.cuerpo); z.cuerpo = RID(); z.forma = null
func suelta_zona(z: Zona) -> void:
	if z.inst.is_valid(): RenderingServer.free_rid(z.inst); z.inst = RID()
	if z.cuerpo.is_valid(): PhysicsServer3D.free_rid(z.cuerpo); z.cuerpo = RID()
	z.malla = null; z.forma = null; z.ve = false
func solido(f: Shape3D, t: Transform3D, metal: bool) -> RID: # superficie exacta para las balas
	var b := PhysicsServer3D.body_create(); PhysicsServer3D.body_set_mode(b, PhysicsServer3D.BODY_MODE_STATIC); PhysicsServer3D.body_add_shape(b, f.get_rid(), t); PhysicsServer3D.body_set_collision_layer(b, 2); PhysicsServer3D.body_set_collision_mask(b, 0); PhysicsServer3D.body_set_space(b, espacio)
	if metal: metales[b] = true
	return b
func suelta(q: Puesto) -> void:
	if q.lote and q.niv >= 0: q.lote.quita(q, false)
	if q.inst.is_valid(): RenderingServer.free_rid(q.inst); q.inst = RID()
	if q.som.is_valid(): RenderingServer.free_rid(q.som); q.som = RID()
	if q.cuerpo.is_valid(): metales.erase(q.cuerpo); PhysicsServer3D.free_rid(q.cuerpo); q.cuerpo = RID()
	q.niv = -1
func modelo(q: Puesto) -> void:
	var d := q.p.distance_to(P); var hay := q.niv
	if d > q.lejos * alcance * (1.06 if hay >= 0 else 1.0) or (q.casa >= 0 and not (casas[q.casa].ve and casas[q.casa].malla)):
		if hay >= 0: suelta(q)
		return
	var h := 1.12; var g := q.grande * alcance; var k := 3
	if d < 6.0 * g * alcance * (h if hay == 1 else 1.0): k = 1
	elif d < 20.0 * g * (h if hay in [1, 2] else 1.0): k = 2
	var nom := ids[q.id]; var m: Mesh = malla(nom, k)
	if m == null: k = hay if hay >= 1 else 3; m = mallas[nom + "xabc"[k]]
	if d < 34.0 and not q.cuerpo.is_valid():
		var f := forma(nom); if f: q.cuerpo = solido(f, q.t, nom[0] == "v" or nom.begins_with("o3") or nom.begins_with("o08"))
	elif d > 46.0 and q.cuerpo.is_valid(): metales.erase(q.cuerpo); PhysicsServer3D.free_rid(q.cuerpo); q.cuerpo = RID()
	if k == hay: return
	if not q.inst.is_valid():
		if q.lote: q.lote.quita(q, true)
		q.inst = inst(m, q.t); if q.pint != Vector3.ONE: RenderingServer.instance_geometry_set_shader_parameter(q.inst, "pintura", q.pint)
	else: RenderingServer.instance_set_base(q.inst, m.get_rid())
	q.niv = k; var s := k <= 2 and q.casa < 0 and mallas.has(nom + "b") and not nom.begins_with("arb") # la sombra de los árboles ya viene en el mapa
	if s and not q.som.is_valid(): q.som = inst(mallas[nom + "b"], q.t); RenderingServer.instance_geometry_set_cast_shadows_setting(q.som, RenderingServer.SHADOW_CASTING_SETTING_SHADOWS_ONLY)
	elif not s and q.som.is_valid(): RenderingServer.free_rid(q.som); q.som = RID()
func malla(nom: String, k: int) -> Mesh:
	var c: String = nom + "xabc"[k]; usada[c] = turno; if k == 1: usada[nom + "b"] = turno
	if mallas.has(c): return mallas[c]
	if k == 1 and not mallas.has(nom + "b"): malla(nom, 2)
	if nuevas > 2: return null
	var m: Mesh = pide("res://malla/c/%s.zm" % c); if m: mallas[c] = m
	return m
func forma(nom: String) -> Shape3D:
	var c := nom + "t"; usada[c] = turno; if formas.has(c): return formas[c]
	if nuevas > 2: return null
	var f: Shape3D = pide("res://malla/c/%s.zm" % c); if f: formas[c] = f
	return f
func limpia() -> void: # lo que nadie usa desde hace rato se olvida
	for c: String in usada.keys():
		if c.ends_with("c") or turno - usada[c] < 1500: continue
		usada.erase(c); mallas.erase(c); formas.erase(c)
func leyendo() -> int: return pidiendo.size()
# ---------------------------------------------------------------- fogatas
func _fuegos(L: Array) -> void:
	var mm := MultiMesh.new(); mm.transform_format = MultiMesh.TRANSFORM_3D; var q := QuadMesh.new(); q.size = Vector2(.95, 1.35); q.center_offset = Vector3(0, .62, 0); mm.mesh = q; mm.instance_count = L.size(); var m := ShaderMaterial.new(); m.shader = load("res://sombreado/fuego.gdshader"); m.set_shader_parameter("ruido", load("res://tex/ruido.png"))
	for i in L.size(): var f: Array = L[i]; fuegos.append(Vector4(f[0], f[1], f[2], f[3])); mm.set_instance_transform(i, Transform3D(Basis.from_scale(Vector3.ONE * f[3]), Vector3(f[0], f[1], f[2])))
	fogatas.multimesh = mm; fogatas.material_override = m; fogatas.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; add_child(fogatas); luz.light_color = Color(1, .55, .24); luz.omni_range = 9.0; luz.shadow_enabled = false; luz.light_energy = 0.0; add_child(luz)
func arde(k: int) -> void: # una sola luz: la de la fogata más cercana
	if k % 15 == 0:
		var b := 34.0; var h := Vector4.ZERO
		for f in fuegos: var d := Vector2(f.x, f.z).distance_to(P); if d < b: b = d; h = f
		luz.visible = h != Vector4.ZERO; if luz.visible: luz.position = Vector3(h.x, h.y + .9, h.z); luz.omni_range = 9.0 if h.w < 1.4 else 15.0
	luz.light_energy = 2.3 + .55 * sin(k * .31) * sin(k * .17) + randf() * .25
# ---------------------------------------------------------------- para la carga y el diagnóstico
func partes(q := "") -> Array[RID]: # "calle", "objetos" o todo lo que está a la vista
	var L: Array[RID] = []
	if q != "objetos": for z in fijas: if z.ve: L.append(z.inst)
	if q != "calle": for l in lotes: if l.ve: L.append(l.inst)
	for c in cuadros: for z in c.zs: if z.ve and z.inst.is_valid() and (q == "" or (z.cl == "p") == (q == "objetos")): L.append(z.inst)
	if q != "calle":
		for g in grupos: for p in g.qs:
			if p.inst.is_valid(): L.append(p.inst)
			if p.som.is_valid(): L.append(p.som)
	return L
func _exit_tree() -> void:
	for z in fijas: if z.inst.is_valid(): RenderingServer.free_rid(z.inst); z.inst = RID()
	for l in lotes: RenderingServer.free_rid(l.inst)
	for c in cuadros: for z in c.zs: suelta_zona(z)
	for g in grupos: for q in g.qs: suelta(q)
