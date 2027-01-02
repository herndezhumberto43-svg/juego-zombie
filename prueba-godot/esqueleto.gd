class_name Esqueleto extends Node3D
# Cuerpo movido por el procesador: mezcla animaciones, apunta el pecho, pega las manos al arma y dobla brazos y piernas.
# Son las mismas cuentas del juego original (cuerpo.js), para que cada movimiento aprobado se vea igual.
const NB := 52; const LH := 9; const RH := 28; const ANCHO := 360; const FILAS := 16
const HU := {"Pelvis": 0, "Spine": 1, "Spine1": 2, "Spine2": 3, "Neck": 4, "Head": 5, "L_Clavicle": 6, "L_UpperArm": 7, "L_Forearm": 8, "L_Hand": 9, "R_Clavicle": 25, "R_UpperArm": 26, "R_Forearm": 27, "R_Hand": 28, "L_Thigh": 44, "L_Calf": 45, "L_Foot": 46, "L_Toe0": 47, "R_Thigh": 48, "R_Calf": 49, "R_Foot": 50, "R_Toe0": 51}
const SUELTO := {1: 1, 6: 2, 25: 3, 44: 4, 48: 5} # huesos cuyo punto de unión se mueve un poco (columna, clavículas, muslos)
static var clips := {}; static var gQ: PackedVector4Array; static var gP: PackedVector3Array; static var PAR: PackedInt32Array; static var agarres := {}; static var poses := {}
static var V := PackedVector4Array(); static var hoja: Image; static var tx: ImageTexture; static var libres: Array[int] = []
var fila := 0; var set_ := "m"; var esc := 1.0; var bq: Array[Quaternion] = []; var bqi: Array[Quaternion] = []; var bp := PackedVector3Array(); var off := PackedVector3Array(); var art := []; var malla := MeshInstance3D.new()
var AQ := PackedVector4Array(); var AP := PackedVector3Array(); var BQ := PackedVector4Array(); var BP := PackedVector3Array(); var wq: Array[Quaternion] = []; var wp := PackedVector3Array()
var pesos := {}; var sumaP := 1.0; var brazos := {}; var sumaB := 0.0; var fase := randf(); var t := randf() * 5.0; var acc: Accion = null
var arma: Node3D = null; var tipo := ""; var solo := ""; var mano := ""; var lado_r := false; var ret := 0.0; var iz := 1.0; var gq := Quaternion.IDENTITY; var gp := Vector3.ZERO
var fw := 0.0; var fq := Quaternion.IDENTITY; var fpecho := Quaternion.IDENTITY; var fcabeza := Quaternion.IDENTITY; var fn := ""
var prev := Callable(); var tras_brazos := Callable(); var metas := Callable(); var recarga_f := Callable(); var X: Extra = null; var junta := 0.0; var junta_de := "" # junta: la izquierda no suelta el mango durante el golpe
class Accion:
	var n: String; var c: Dictionary; var t := 0.0; var v := 1.0; var w := 0.0; var ent := .1; var sal := .18; var solo := "todo"; var queda := false
class Extra:
	var wL := 0.0; var wBL := 0.0; var wBR := 0.0; var pL := [Vector3.DOWN, Vector3.DOWN]; var pR := [Vector3.DOWN, Vector3.DOWN]; var bL := [Vector3.DOWN, Vector3.DOWN]; var bR := [Vector3.DOWN, Vector3.DOWN]; var incl := 0.0; var giro := 0.0; var alto := -1.0; var z := 0.0
class Meta:
	var h := 0; var p := Vector3.ZERO; var q := Quaternion.IDENTITY; var con_q := false; var w := 1.0
static func lee() -> void: # una sola vez: todas las animaciones
	if not clips.is_empty(): return
	var r: Resource = load("res://malla/pasos.res"); clips = r.get_meta("clips"); gQ = r.get_meta("q"); gP = r.get_meta("p"); PAR = r.get_meta("par"); agarres = r.get_meta("agarres"); V.resize(ANCHO * FILAS); hoja = Image.create_from_data(ANCHO, FILAS, false, Image.FORMAT_RGBAF, V.to_byte_array()); tx = ImageTexture.create_from_image(hoja)
	for i in FILAS: libres.append(FILAS - 1 - i)
static func sube() -> void: if tx: hoja.set_data(ANCHO, FILAS, false, Image.FORMAT_RGBAF, V.to_byte_array()); tx.update(hoja)
static func mez(a: Quaternion, b: Quaternion, w: float) -> Quaternion: return (a * (1.0 - w) + b * (-w if a.dot(b) < 0.0 else w)).normalized()
static func arco(a: Vector3, b: Vector3) -> Quaternion:
	a = a.normalized(); b = b.normalized(); var d := a.dot(b); if d < -.9999: return Quaternion(1, 0, 0, 0)
	var c := a.cross(b); return Quaternion(c.x, c.y, c.z, 1.0 + d).normalized()
static func damp(a: float, b: float, k: float, dt: float) -> float: return b + (a - b) * exp(-k * dt)
static func ez(x: float) -> float: x = clampf(x, 0, 1); return x * x * (3.0 - 2.0 * x)
func viste(m: ArrayMesh, s: String) -> void:
	lee(); set_ = s; fila = libres.pop_back(); var d: Dictionary = m.get_meta("hueso"); esc = d.s; var B: PackedFloat32Array = d.bind; bp.resize(NB); off.resize(NB); wp.resize(NB); AQ.resize(NB); BQ.resize(NB); AP.resize(6); BP.resize(6)
	for i in NB: bp[i] = Vector3(B[i * 7], B[i * 7 + 1], B[i * 7 + 2]); var q := Quaternion(B[i * 7 + 3], B[i * 7 + 4], B[i * 7 + 5], B[i * 7 + 6]).normalized(); bq.append(q); bqi.append(q.inverse()); wq.append(q)
	for i in range(1, NB): off[i] = bqi[PAR[i]] * (bp[i] - bp[PAR[i]])
	var h := NB
	for l in ["L_", "R_"]:
		for a in [["UpperArm", "Clavicle", "Forearm", 1], ["Forearm", "UpperArm", "Hand", 2], ["Hand", "Forearm", "", 0], ["Thigh", "", "Calf", 1], ["Calf", "Thigh", "Foot", 2], ["Foot", "Calf", "", 0]]:
			var r := Codo.new(); r.c = HU[l + a[0]]; r.p = HU[l + a[1]] if a[1] != "" else 0; r.n = HU[l + a[2]] if a[2] != "" else -1; r.t = a[3]; r.h = h; h += 3; if r.t > 0: r.tw = h; h += 4
			r.rest = bqi[r.p] * bq[r.c]; if r.n >= 0: r.nri = (bqi[r.c] * bq[r.n]).inverse()
			art.append(r)
	for r in art: for o in art: if o.c == r.p: r.pj = o
	malla.mesh = m; malla.gi_mode = GeometryInstance3D.GI_MODE_DYNAMIC; malla.set_instance_shader_parameter("fila", float(fila)); add_child(malla)
	for s2 in m.get_surface_count(): (m.surface_get_material(s2) as ShaderMaterial).set_shader_parameter("paleta", tx)
class Codo:
	var c := 0; var p := 0; var n := -1; var t := 0; var h := 0; var tw := 0; var rest: Quaternion; var nri: Quaternion; var an := 0.0; var pj: Codo = null
func _notification(q: int) -> void: if q == NOTIFICATION_PREDELETE and not art.is_empty(): libres.append(fila)
# ---- pesos: cambian poco a poco y las marchas comparten la fase del paso
func base(o: Dictionary, dt: float, k := 9.0) -> void: sumaP = _pesa(pesos, o, dt, k); if sumaP == 0.0: sumaP = 1.0
func base_brazos(o: Dictionary, dt: float, k := 11.0) -> void: sumaB = _pesa(brazos, o, dt, k)
func _pesa(m: Dictionary, o: Dictionary, dt: float, k: float) -> float:
	for n in o: if not m.has(n): m[n] = 0.0 if m.size() else 1.0
	var s := 0.0
	for n in m.keys():
		var v := damp(m[n], o.get(n, 0.0), k, dt)
		if v < .004 and o.get(n, 0.0) == 0.0: m.erase(n)
		else: m[n] = v; s += v
	return s
func accion(n: String, o := {}) -> Accion:
	if not clips.has(n): return null
	var a := Accion.new(); a.n = n; a.c = clips[n]; a.t = o.get("desde", 0.0); a.v = o.get("vel", 1.0); a.ent = o.get("ent", .1); a.sal = o.get("sal", .18); a.solo = o.get("solo", "todo"); a.queda = o.get("queda", false); acc = a; return a
func avanza(dt: float, vel := 0.0, atras := false) -> void:
	t += dt; var v := 0.0; var w := 0.0
	for n in pesos: var c: Dictionary = clips[n]; if c.v > 0.0: v += c.v * pesos[n]; w += pesos[n]
	if w > .01: fase += (-1.0 if atras else 1.0) * minf(vel, 9.0) * dt / maxf(.3, v / w * esc)
	fase -= floorf(fase)
	if acc: acc.t += dt * acc.v; acc.w = clampf(minf(acc.t / acc.ent if acc.ent > 0 else 1.0, 1.0 if acc.queda else (acc.c.d - acc.t) / maxf(acc.sal * acc.v, .01)), 0, 1); if acc.t >= acc.c.d and not acc.queda: acc = null
	ret = damp(ret, 0, 11, dt)
# suma un cuadro de la animación con peso w
func _suma(c: Dictionary, tt: float, w: float, aq: PackedVector4Array, ap: PackedVector3Array, de := 0, a := NB) -> void:
	var N: int = c.f - 1; var u := 0.0; if N > 0: u = (fposmod(tt / c.d, 1.0) if c.loop else clampf(tt / c.d, 0, 1)) * N
	var i := mini(N, int(u)); var f := u - i; var A: int = c.o + i; var B := A + 1 if i < N else A; var w0 := w * (1.0 - f); var w1 := w * f
	if de == 0: for k in 6: ap[k] += gP[A * 6 + k] * w0 + gP[B * 6 + k] * w1
	A *= NB; B *= NB
	for j in range(de, a): var v := gQ[A + j] * w0 + gQ[B + j] * w1; var o := aq[j]; aq[j] = o - v if o.dot(v) < 0.0 else o + v
static func pecho_de(n: String) -> Dictionary: # orientación del pecho y la cabeza en una postura quieta: para apuntar sin que el arma baile
	if poses.has(n): return poses[n]
	if not clips.has(n): return {}
	var o: int = clips[n].o * NB; var q: Array[Quaternion] = []; var w: Array[Quaternion] = []
	for i in NB: var v := gQ[o + i].normalized(); q.append(Quaternion(v.x, v.y, v.z, v.w)); w.append(q[0] if i == 0 else w[PAR[i]] * q[i])
	poses[n] = {"pecho": w[3], "cuello": w[4], "cabeza": w[5], "q": q}; return poses[n]
func _fk(i: int) -> void:
	var v := AQ[i]; var p := PAR[i]; var q := wq[p]; wq[i] = q * Quaternion(v.x, v.y, v.z, v.w); wp[i] = wp[p] + q * (AP[SUELTO[i]] if SUELTO.has(i) else off[i])
func _pos(i: int) -> void: var p := PAR[i]; wp[i] = wp[p] + wq[p] * (AP[SUELTO[i]] if SUELTO.has(i) else off[i])
func pose() -> void:
	AQ.fill(Vector4.ZERO); AP.fill(Vector3.ZERO)
	for n in pesos: var c: Dictionary = clips[n]; _suma(c, fase * c.d if c.v > 0.0 else (t if c.loop else 0.0), pesos[n] / sumaP, AQ, AP)
	for i in NB: AQ[i] = AQ[i].normalized()
	if not brazos.is_empty() and sumaB > .01:
		BQ.fill(Vector4.ZERO); for n in brazos: _suma(clips[n], 0, brazos[n], BQ, BP, 6, 44)
		_mezcla(25 if lado_r else 6, 44, minf(1.0, sumaB))
	var a := acc; var ab := 0.0; var aw := 0.0
	if a and a.w > 0.0:
		BQ.fill(Vector4.ZERO); BP.fill(Vector3.ZERO); _suma(a.c, a.t, 1.0, BQ, BP); aw = a.w; var e := a.w * a.w * (3.0 - 2.0 * a.w); _mezcla({"todo": 0, "arriba": 1, "brazos": 6}[a.solo], NB if a.solo == "todo" else 44, e)
		if a.solo == "todo": for k in 6: AP[k] = AP[k].lerp(BP[k], e)
		if a.solo != "arriba": ab = e
		else: for s in ["reload", "pump", "bolt", "slash", "drop", "die"]: if a.n.contains(s): ab = e
	if junta > .01 and clips.has(junta_de): BQ.fill(Vector4.ZERO); _suma(clips[junta_de], 0, 1.0, BQ, BP, 10, 25); _mezcla(10, 25, junta) # dedos cerrados en el mango
	if prev.is_valid(): prev.call(self)
	if X and X.wL > .01: # piernas dobladas: la cadera baja hasta que los pies tocan el piso
		var l1 := off[45].length(); var l2 := off[46].length(); var b: float = maxf(-X.pL[0].y * l1 - X.pL[1].y * l2, -X.pR[0].y * l1 - X.pR[1].y * l2) + bp[46].y + bp[0].y - bp[44].y; var y := X.alto / esc if X.alto >= 0 else b; AP[0] = Vector3(AP[0].x * (1.0 - X.wL), lerpf(AP[0].y, y, X.wL), lerpf(AP[0].z, X.z / esc, X.wL))
	# tronco
	wp[0] = AP[0]; var q0 := AQ[0]; wq[0] = Quaternion(q0.x, q0.y, q0.z, q0.w); var F := fw * (1.0 - (aw if a and a.solo == "todo" else 0.0)) if fn != "" else 0.0
	for i in range(1, 4): _fk(i); if X and i < 3: wq[i] = Quaternion(Vector3.UP, X.giro * .5) * Quaternion(Vector3.RIGHT, X.incl * .5) * wq[i]
	if F > .01: # pecho hacia donde se apunta, repartido en la columna
		var m := fq * fpecho
		for i in range(1, 4):
			var d := mez(Quaternion.IDENTITY, m * wq[3].inverse(), [0.0, .34, .5, 1.0][i] * F); for j in range(i, 4): wq[j] = d * wq[j]
			for j in range(i + 1, 4): _pos(j)
	_fk(4); _fk(5)
	if F > .01: var m := fq * fcabeza; wq[4] = mez(Quaternion.IDENTITY, m * wq[5].inverse(), .5 * F) * wq[4]; _pos(5); wq[5] = mez(wq[5], m, F)
	for i in range(6, 10): _fk(i)
	for i in range(25, 29): _fk(i)
	if X and X.wBL > .01: dirige(7, 8, 9, X.bL, X.wBL)
	if X and X.wBR > .01: dirige(26, 27, 28, X.bR, X.wBR)
	if metas.is_valid(): for M in metas.call(self): if M.w > .01: ik(M.h, M.p, M.q, M.con_q, M.w)
	if arma: _manos(1.0 - ab)
	elif tras_brazos.is_valid(): tras_brazos.call(self)
	for i in range(10, 25): _fk(i)
	for i in range(29, 52): _fk(i)
	if X and X.wL > .01: dirige(44, 45, 46, X.pL, X.wL, 47); dirige(48, 49, 50, X.pR, X.wL, 51)
	_escribe()
func _mezcla(de: int, a: int, w: float) -> void:
	var u := 1.0 - w; for i in range(de, a): var b := BQ[i].normalized(); var o := AQ[i]; AQ[i] = (o * u + b * (-w if o.dot(b) < 0.0 else w)).normalized()
# lleva un miembro a dos direcciones dadas; pies: la planta queda pareja con el piso
func dirige(a: int, b: int, c: int, d: Array, w: float, dedo := 0) -> void:
	var g := mez(Quaternion.IDENTITY, arco(wp[b] - wp[a], d[0]), w); wq[a] = g * wq[a]; wq[b] = g * wq[b]; wq[c] = g * wq[c]; _pos(b); _pos(c)
	g = mez(Quaternion.IDENTITY, arco(wp[c] - wp[b], d[1]), w); wq[b] = g * wq[b]; wq[c] = g * wq[c]; _pos(c)
	if dedo: wq[c] = mez(wq[c], bq[c], w); _pos(dedo); wq[dedo] = mez(wq[dedo], bq[dedo], w)
# lleva la muñeca a un punto moviendo codo y hombro lo mínimo
func ik(h: int, T: Vector3, q: Quaternion, con_q: bool, w: float) -> void:
	if w <= .001: return
	var f := h - 1; var u := h - 2; var S := wp[u]; var E := wp[f]; var H := wp[h]; var g := H.lerp(T, w); var l1 := E.distance_to(S); var l2 := H.distance_to(E); var d := g - S; var L := clampf(d.length(), .08, (l1 + l2) * .998); d = d.normalized()
	var q1 := arco(H - S, d); var v := q1 * (E - S); var p := (v - d * v.dot(d)).normalized(); var ca := clampf((l1 * l1 + L * L - l2 * l2) / (2.0 * l1 * L), -1, 1); var e := d * l1 * ca + p * l1 * sqrt(1.0 - ca * ca)
	wq[u] = arco(v, e) * q1 * wq[u]; var r := d * L - e; wq[f] = arco(q1 * (H - E), r) * q1 * wq[f]; wp[f] = S + e; wp[h] = wp[f] + r; if con_q: wq[h] = mez(wq[h], q, w)
# arma en la mano derecha (o en la izquierda con el cerrojo o el arco) y la otra mano a su agarre
func _manos(w: float) -> void:
	var G: Dictionary = agarres[set_].get(tipo, {}); if not G.has("R"): return
	var der := (mano if mano != "" else ("L" if solo == "L" else "R")) == "R"; var g: Array = G.R if der else G.L; var h := RH if der else LH; gq = wq[h] * (g[1] as Quaternion).inverse(); gp = wp[h] - gq * (g[0] / esc)
	var r := ret * w
	if r > .002 and der: gp += gq * Vector3(0, .004 * r, -.024 * r) / esc; gq = Quaternion(gq * Vector3.RIGHT, -.045 * r) * gq; ik(RH, gp + gq * (G.R[0] / esc), gq * G.R[1], true, 1.0)
	if recarga_f.is_valid() and der: var M: Meta = recarga_f.call(gq, gp, esc); ik(LH, M.p, M.q, true, M.w)
	elif G.has("L") and der and solo != "R" and maxf(iz * w, junta) > .01: ik(LH, gp + gq * (G.L[0] / esc), gq * G.L[1], true, maxf(iz * w, junta))
	arma.transform = Transform3D(Basis(gq), gp * esc)
func toma(k: String, g: Node3D) -> void:
	if arma and arma != g and arma.get_parent() == self: remove_child(arma)
	arma = g; tipo = k
	if g and g.get_parent() != self: if g.get_parent(): g.get_parent().remove_child(g)
	if g and g.get_parent() == null: add_child(g)
func _pon(j: int, c: int, q: Quaternion) -> void:
	var b := Basis(q * bqi[c]); var o := wp[c] - b * bp[c]; var k := fila * ANCHO + j * 3; V[k] = Vector4(b.x.x, b.y.x, b.z.x, o.x) * esc; V[k + 1] = Vector4(b.x.y, b.y.y, b.z.y, o.y) * esc; V[k + 2] = Vector4(b.x.z, b.y.z, b.z.z, o.z) * esc
static func _ejex(a: float) -> Quaternion: return Quaternion(sin(a), 0, 0, cos(a))
func _escribe() -> void:
	for i in NB: _pon(i, i, wq[i])
	for a: Codo in art: if a.t: _codo(a)
	for a: Codo in art: if not a.t: _codo(a)
func _codo(a: Codo) -> void: # el giro del hueso se reparte a lo largo del brazo o la pierna para que la piel no se tuerza
	var c := wq[a.c]; var b := wq[a.p] * a.rest; var c0 := c
	if a.t:
		var q := b.inverse() * c if a.t == 1 else c.inverse() * wq[a.n] * a.nri; var x := q.x; var w := q.w; var l := sqrt(x * x + w * w)
		if l < 1e-5: x = 0.0; w = 1.0
		else: x /= l; w /= l
		if w < 0.0: x = -x; w = -w
		a.an = 2.0 * atan2(x, w); if a.t == 1: c0 = c * Quaternion(-x, 0, 0, w)
		for i in 4: _pon(a.tw + i, a.c, c * _ejex((-(1.0 - i / 3.0) if a.t == 1 else i / 3.0) * a.an * .5))
	elif a.pj: b = wq[a.p] * _ejex(a.pj.an * .5) * a.rest
	for i in 3: _pon(a.h + i, a.c, mez(b, c0, (i + 1) / 4.0))
# apuntar: yaw (+ a su izquierda) y pitch (+ hacia arriba) respecto al frente del cuerpo; n = postura quieta de referencia
func mira(n: String, w: float, yaw := 0.0, pitch := 0.0) -> void:
	if n == "" or w <= .01: fn = ""; return
	var r := pecho_de(n); if r.is_empty(): fn = ""; return
	if fn == "": fpecho = r.pecho; fcabeza = r.cabeza
	fn = n; fpecho = mez(fpecho, r.pecho, .16); fcabeza = mez(fcabeza, r.cabeza, .16); fq = Quaternion(Vector3.UP, yaw) * Quaternion(Vector3.RIGHT, -pitch); fw = w
func punto(h: String) -> Vector3: return global_transform * (wp[HU[h]] * esc)
# transform (en el cuerpo) de algo colgado de un hueso: p y q medidos en la postura base
func colgado(h: String, p: Vector3, q: Quaternion, cen := Vector3.ZERO) -> Transform3D: var i: int = HU[h]; var g := wq[i] * bqi[i]; return Transform3D(Basis(g * q), wp[i] * esc + g * (p - q * cen))
