extends SceneTree
# Taller: cuerpos de los vecinos del refugio. Sus movimientos se calculan una vez con el mismo esqueleto del jugador (postura, manos al arma,
# sentarse, talar, martillar…) y se guardan ya hechos, para que en el juego los mueva la tarjeta gráfica como a los infectados.
var T: Node; var ref := {}
const ARMA := {"p_n1": "ak", "p_f": "franco", "p_n4": "ak", "p_n8": "ak", "p_r1": "ak"}; const LENA := ["p_h5", "p_n6"]; const NINO := ["p_k1", "p_k2"]; const ELLAS := ["p_f", "p_n3", "p_h3", "p_k1"]
func _init() -> void:
	ResourceLoader.add_resource_format_loader(Pieza.new()); T = load("res://taller/taller.gd").new(); var que := OS.get_cmdline_user_args(); var J = load("res://taller/jugador.gd")
	if "mallas" in que: for id in ["p_n1", "p_n3", "p_h5", "p_h3", "p_n6", "p_k1", "p_k2"]: malla(id)
	if "movs" in que: movs()
	if "mas" in que: mas()
	T.free(); quit()
func js(f: String) -> Dictionary: return JSON.parse_string(FileAccess.get_file_as_string(T.GEO + f))
func malla(id: String) -> void:
	var j: Dictionary = T.lee(id); var I := ImporterMesh.new(); var fl := (Mesh.ARRAY_CUSTOM_RGBA8_UNORM << Mesh.ARRAY_FORMAT_CUSTOM0_SHIFT) | (Mesh.ARRAY_CUSTOM_RGBA8_UNORM << Mesh.ARRAY_FORMAT_CUSTOM1_SHIFT)
	for i in j.sup.size():
		var s: Dictionary = j.sup[i]; var a: Array = T.arreglos(s, j.b); a[Mesh.ARRAY_CUSTOM0] = j.b.slice(int(s.datos.j[0]), int(s.datos.j[0] + s.datos.j[1])); a[Mesh.ARRAY_CUSTOM1] = j.b.slice(int(s.datos.w[0]), int(s.datos.w[0] + s.datos.w[1])); a[Mesh.ARRAY_COLOR] = null; var m := ShaderMaterial.new(); m.shader = load("res://sombreado/%s.gdshader" % ("pelo" if s.mat.alfa == "MASK" else "persona"))
		for k in {"tc": "c", "tn": "n", "to": "o"}:
			var q: String = {"tc": "c", "tn": "n", "to": "o"}[k]
			if s.mat.has(q): m.set_shader_parameter(k, T.tex(s.mat[q]))
		I.add_surface(Mesh.PRIMITIVE_TRIANGLES, a, [], {}, T.guarda(m, "res://mat/%s_%d.res" % [id, i]), "s%d" % i, fl)
	I.generate_lods(60, 25, []); var r: ArrayMesh = I.get_mesh(); r.custom_aabb = AABB(Vector3(-1.1, -.2, -1.3), Vector3(2.2, 2.5, 2.6)); var h := js(id + ".hueso.json"); r.set_meta("hueso", {"s": float(h.s), "bind": PackedFloat32Array(h.bind)}); T.guarda(r, "res://malla/%s.res" % id); print(id, " superficies ", r.get_surface_count())
# ---- posturas de trabajo del juego original: f = al frente, l = a su izquierda, a = hacia arriba
func d(f: float, l: float, a: float) -> Vector3: return Vector3(l, a, f).normalized()
func trabajo(X: Esqueleto.Extra, modo: String, t: float) -> void:
	X.wL = 0.0; X.wBL = 0.0; X.wBR = 0.0; X.incl = 0.0; X.giro = 0.0; X.alto = -1.0; X.z = 0.0
	match modo:
		"sienta":
			X.wL = 1.0; X.wBL = 1.0; X.wBR = 1.0; X.incl = .3; X.alto = .5; X.pL = [d(1, .12, -.08), d(.12, 0, -1)]; X.pR = [d(1, -.12, -.08), d(.12, 0, -1)]
			var k := .05 * sin(t * TAU / 2.73); X.bL = [d(.7, .25, -.7 + k), d(1, -.35, .1 + k)]; X.bR = [d(.7, -.25, -.7 + k), d(1, .35, .1 + k)]
		"arma":
			X.wBL = 1.0; X.wBR = 1.0; X.incl = .28; var k := maxf(0.0, sin(t * 9.0)); X.bL = [d(.9, .2, -.6), d(1, -.3, -.2)]; X.bR = [d(.8, -.3, -.4 + k * .5), d(.6, 0, -.8 + k * 1.6)]
		"atiende":
			X.wBL = 1.0; X.wBR = 1.0; X.incl = .34; var k := sin(t * 2.0) * .15; X.bL = [d(.8, .2, -.75 + k), d(1, -.25, -.35 - k)]; X.bR = [d(.8, -.2, -.75 + k), d(1, .25, -.35 - k)]
		"saluda":
			X.wBR = 1.0; var k := sin(t * 9.0) * .35; X.bR = [d(.2, -.6, 1), d(.15, -.25 + k, 1)]
func movs() -> void:
	Esqueleto.lee(); for s in ["m", "f"]: ref[s] = (load("res://malla/p_%s.res" % s).get_meta("hueso"))
	var viejo: Texture2DArray = load("res://malla/movs.res"); var capas: Dictionary = viejo.get_meta("capas").duplicate(); var ims: Array[Image] = []; var nuevos := {}; var alto := viejo.get_height()
	for k in capas.keys(): if not String(k).begins_with("p_z"): capas.erase(k)
	for i in capas.size(): ims.append(viejo.get_layer_data(i))
	for id in ["p_n1", "p_n3", "p_h5", "p_h3", "p_n6", "p_f", "p_k1", "p_k2"]: nuevos[id] = hornea(id); alto = maxi(alto, nuevos[id].size() / 360)
	for id in nuevos:
		var V: PackedVector4Array = nuevos[id]; V.resize(360 * alto); var im := Image.create_from_data(360, alto, false, Image.FORMAT_RGBAF, V.to_byte_array()); im.convert(Image.FORMAT_RGBAH); capas[id] = ims.size(); ims.append(im)
	for i in ims.size(): if ims[i].get_height() != alto: var g := Image.create_empty(360, alto, false, Image.FORMAT_RGBAH); g.blit_rect(ims[i], Rect2i(Vector2i.ZERO, ims[i].get_size()), Vector2i.ZERO); ims[i] = g
	var a := Texture2DArray.new(); a.create_from_images(ims); a.set_meta("capas", capas); print("MOVS ", ResourceSaver.save(a, "res://malla/movs.res", ResourceSaver.FLAG_COMPRESS), " alto ", alto, " ", capas)
const MAS := [[["p_h4", "p_h2", "p_n4"], ["quieto", "anda", "sienta", "saluda"]], [["p_n8", "p_r1"], ["quieto", "anda", "corre", "apunta", "tira", "cae", "dolor"]]] # la gente de El Bastión en una hoja y los saqueadores en otra
func mas() -> void:
	for g in MAS: for id in g[0]: malla(id)
	Esqueleto.lee(); for s in ["m", "f"]: ref[s] = (load("res://malla/p_%s.res" % s).get_meta("hueso"))
	var viejo: Texture2DArray = load("res://malla/movs.res"); var capas: Dictionary = viejo.get_meta("capas").duplicate(); var ims: Array[Image] = []; var alto := viejo.get_height(); var quedan := 0
	capas.erase("p_h7")
	for g in MAS: for id in g[0]: capas.erase(id)
	for k in capas: quedan = maxi(quedan, int(capas[k]) + 1)
	for i in quedan:
		var q := viejo.get_layer_data(i); if q == null or q.is_empty(): printerr("sin tarjeta gráfica no se puede leer: usar xvfb"); return
		ims.append(q)
	for g in MAS:
		var V := PackedVector4Array()
		for id in g[0]: capas[id] = ims.size(); V.append_array(hornea(id, g[1], V.size() / 360))
		if V.size() / 360 > alto: printerr("no caben: ", V.size() / 360); return
		V.resize(360 * alto); var im := Image.create_from_data(360, alto, false, Image.FORMAT_RGBAF, V.to_byte_array()); im.convert(Image.FORMAT_RGBAH); ims.append(im)
	var a := Texture2DArray.new(); a.create_from_images(ims); a.set_meta("capas", capas); print("MOVS ", ResourceSaver.save(a, "res://malla/movs.res", ResourceSaver.FLAG_COMPRESS), " alto ", alto, " ", capas)
func hornea(id: String, solo := [], y0 := 0) -> PackedVector4Array:
	var m: ArrayMesh = load("res://malla/%s.res" % id); var s := "f" if id in ELLAS else "m"; var P := Persona.new(); P.viste(m, s); var X := Esqueleto.Extra.new(); P.X = X; var nino := id in NINO; var g := s + "."
	var B: PackedFloat32Array = ref[s].bind; var bp := PackedVector3Array(); var of := {}; var raz := 1.0
	for i in 52: bp.append(Vector3(B[i * 7], B[i * 7 + 1], B[i * 7 + 2]))
	for i in Esqueleto.SUELTO: var q := Quaternion(B[Esqueleto.PAR[i] * 7 + 3], B[Esqueleto.PAR[i] * 7 + 4], B[Esqueleto.PAR[i] * 7 + 5], B[Esqueleto.PAR[i] * 7 + 6]).normalized(); of[i] = q.inverse() * (bp[i] - bp[Esqueleto.PAR[i]])
	if nino: # otras proporciones: la cadera baja a la altura de sus piernas y cada unión se queda en su lugar
		raz = (P.off[45].length() + P.off[46].length() + P.bp[46].y) / (bp[45].distance_to(bp[44]) + bp[46].distance_to(bp[45]) + bp[46].y)
	P.prev = func(e: Esqueleto) -> void:
		if nino:
			e.AP[0] *= raz; for i in Esqueleto.SUELTO: var k: int = Esqueleto.SUELTO[i]; e.AP[k] = e.off[i] + (e.AP[k] - of[i]) * raz
		if e.has_meta("resp"): var q := Quaternion(0, 0, sin(e.get_meta("resp")), cos(e.get_meta("resp"))); var v := e.AQ[2]; var w := Quaternion(v.x, v.y, v.z, v.w) * q; e.AQ[2] = Vector4(w.x, w.y, w.z, w.w)
	var largo: String = ARMA.get(id, ""); var A := {}; for k in [largo, "hacha", "martillo"]: if k != "": A[k] = Arma.new(k)
	# nombre, postura, segundos, cuadros, arma en la mano
	var L := [["quieto", {"k": largo}, 2.73, 41, largo], ["anda", {"k": largo, "v": 1.2}, 1.2, 30, largo], ["corre", {"k": largo, "v": 3.9, "corre": 1.0}, .73, 20, largo], ["sienta", {}, 2.73, 30, ""], ["saluda", {}, TAU / 9.0, 20, ""]]
	if not nino: L.append_array([["arma", {"rodilla": true}, TAU / 9.0, 20, "martillo"], ["atiende", {"rodilla": true}, PI, 32, ""]])
	if id in LENA: L.append(["tala", {}, 1.0 / .75, 40, "hacha"])
	if largo != "": L.append_array([["apunta", {"k": largo, "ap": 1.0}, 2.73, 21, largo], ["tira", {"k": largo, "ap": 1.0}, .6 if largo == "ak" else 1.6, 18 if largo == "ak" else 48, largo]])
	if "cae" in solo: for q in [["cae", "die", 22.0], ["dolor", "hit", 30.0]]: var du: float = Esqueleto.clips[g + q[1]].d; L.append([q[0], {"k": largo}, du, ceili(du * q[2]), largo if q[0] == "dolor" else ""])
	if solo.size(): L = L.filter(func(c): return c[0] in solo)
	var V := PackedVector4Array(); var clips := {}; var pts := PackedVector3Array(); var ap := PackedVector3Array(); var aq := PackedVector4Array(); var y := y0; pts.resize(y0 * 3); ap.resize(y0); aq.resize(y0)
	var info := ""
	for c in L:
		var n: int = c[3]; var dur: float = c[2]; var o: Dictionary = c[1]; P.acc = null; P.tala_x = 0.0; P.ret = 0.0; P.tiro_t = 9.0; P.arma = null; P.tipo = ""; P.recarga_f = Callable(); P.pesos = {}; P.brazos = {}; P.fn = ""; P.ap_s = 0.0; P.remove_meta("resp")
		if c[4] != "": P.empuna(c[4], A[c[4]])
		for k in 60: P.t = 0.0; P.postura(o, .1)
		trabajo(X, c[0], 0.0); P.ret = 0.0; var paso := 0.0; var W := 0.0; var sube := 0.0; var desde := V.size()
		for k in P.pesos: var q: Dictionary = Esqueleto.clips[k]; if q.v > 0.0: paso += q.v * P.pesos[k] * (q.d if absf(q.d - dur) < .2 else dur); W += P.pesos[k]
		paso = paso / W * P.esc * raz if W > .01 else 0.0; var bajo := 9.0
		if c[0] == "tala": for k in 80: P.t = 0.0; talar(P, k / 60.0 * 1.0); P.avanza(1.0 / 60.0)
		if c[0] == "tira": P.tiro(largo)
		if c[0] == "cae": P.accion(g + "die", {"queda": true, "ent": .001})
		if c[0] == "dolor": P.accion(g + "hit", {"solo": "arriba", "ent": .06, "sal": .12})
		for i in n:
			var t := dur * i / n; P.fase = float(i) / n
			if c[0] in ["quieto", "sienta"] and largo == "" or c[0] == "sienta": P.t = Esqueleto.clips[g + "idle"].d * i / n
			else: P.t = 0.0
			if largo != "" and c[0] in ["quieto", "apunta"]: P.set_meta("resp", .009 * sin(TAU * i / n))
			if c[0] == "tala":
				if i == 0: pass
				else: for h in 2: P.t = 0.0; talar(P, 80 / 60.0 + t + (h - 1) * dur / n * .5); P.avanza(dur / n * .5); P.t = 0.0
			if c[0] == "tira": if i > 0: P.postura(o, dur / n); P.t = 0.0
			if c[0] in ["cae", "dolor"]: if i > 0: P.avanza(dur / n); P.t = 0.0
			trabajo(X, c[0], t); P.pose(); if P.arma and P.tipo == largo: P.piezas(P.arma)
			for k in 360: V.append(Esqueleto.V[P.fila * 360 + k])
			for h in [5, 3, 0]: pts.append((P.wp[h] + (P.wq[h] * Vector3(.07, 0, 0) if h == 5 else Vector3.ZERO)) * P.esc)
			var tr: Transform3D = P.arma.transform if P.arma else Transform3D(); var qt := tr.basis.get_rotation_quaternion(); ap.append(tr.origin); aq.append(Vector4(qt.x, qt.y, qt.z, qt.w))
			for h in [46, 47, 50, 51]: bajo = minf(bajo, (P.wp[h].y - P.bp[h].y) * P.esc)
		if nino and c[0] != "sienta": # la planta toca el piso
			for i in n: for h in 120: V[desde + i * 360 + h * 3 + 1].w -= bajo
			for i in n: for h in 3: pts[(y + i) * 3 + h].y -= bajo
		clips[c[0]] = {"y": y, "n": n, "d": dur, "lazo": 0 if c[0] in ["tira", "cae", "dolor"] else 1, "paso": paso, "arma": c[4]}; y += n; info += " %s %d (paso %.2f, pies %.3f)" % [c[0], n, paso, bajo]
	m.set_meta("clips", clips); m.set_meta("pts", pts); m.set_meta("ap", ap); m.set_meta("aq", aq); print(id, " ", y, " cuadros, piernas ", snappedf(raz, .01), info, " guarda ", ResourceSaver.save(m, "res://malla/%s.res" % id, ResourceSaver.FLAG_COMPRESS))
	for k in A: A[k].free()
	P.free(); return V
func talar(P: Persona, t: float) -> void:
	var n := P.set_ + ".slash.hacha"; var ph := fposmod(t * .75, 1.0); var x := fposmod(ph - .705, 1.0) / .75
	if P.acc == null or P.acc.n != n or x < P.tala_x: P.accion(n, {"desde": x, "ent": .12, "sal": .12})
	P.tala_x = x
