class_name Persona extends Esqueleto
# Posturas del cuerpo con cualquier arma, recarga, disparo y armas guardadas (lo mismo que gente.js del juego original)
const DE := {"pistol": "pistola", "revolver": "revolver", "rifle": "ak", "sniper": "franco", "shotgun": "escopeta", "crossbow": "ballesta", "bow": "arco", "machete": "machete", "axe": "hacha", "bat": "bate"}
const CORTA := ["pistola", "revolver"]; const GOLPE := ["machete", "hacha", "bate", "barreta", "martillo", "llave"]; const DOS := ["hacha", "bate"]
const CARGA := {"pistola": [Vector3(.03, -.13, -.02), 1], "revolver": [Vector3(.045, -.02, .1), 1], "franco": [Vector3(.055, .03, .12), 1], "escopeta": [Vector3(.06, -.03, .13), 3], "recortada": [Vector3(.06, -.03, .13), 2], "ballesta": [Vector3(.05, .09, .18), 1], "rifle": [Vector3(.055, -.02, .12), 1], "carabina": [Vector3(.05, -.08, .12), 1], "subfusil": [Vector3(.05, -.12, .1), 1]}
static var Q := {} # orientaciones de las armas guardadas
var ap_s := 0.0; var tiro_t := 9.0; var rec_t := -1.0; var rec_d := 1.0; var rec := {}; var m_arco := [Meta.new(), Meta.new()]; var arco_on := false; var arco_o := {}; var tala_x := 0.0
static func base3(z: Vector3, x: Vector3) -> Quaternion: z = z.normalized(); var y := z.cross(x).normalized(); return Basis(y.cross(z).normalized(), y, z).get_rotation_quaternion()
static func prepara_q() -> void:
	if Q.size(): return
	var y := Vector3(.5, .86, 0).normalized(); var z := Vector3(-y.y, y.x, 0); Q = {"esp": base3(Vector3(.42, -.9, .02), Vector3(0, 0, -1)), "esp2": base3(Vector3(-.42, -.9, .02), Vector3(0, 0, -1)), "bal": base3(Vector3(.35, -.92, .02), Vector3(-.92, -.35, 0)), "arc": Basis(y.cross(z), y, z).get_rotation_quaternion(), "cad": base3(Vector3(0, -1, .12), Vector3(-1, 0, 0)), "mac": base3(Vector3(.05, -1, -.22), Vector3(1, 0, 0))}
	var x := Vector3(.1, -1, .25).normalized(); z = x.cross(Vector3(-1, -.1, .1)).normalized(); Q["cin"] = Basis(x, z.cross(x), z).get_rotation_quaternion() # mano en el cinturón: palma hacia la cadera, dedos hacia abajo
# dónde va un arma que no se está usando: largas a la espalda, cortas en la cadera
func guardada(g: Arma, n: int) -> Transform3D:
	prepara_q(); var k := g.modelo; var f := .94 if set_ == "f" else 1.0; var lx := -.03 if n % 2 else .03
	if k in CORTA: return colgado("Pelvis", Vector3(-.185 * f, -.07, .01), Q.cad, g.cen)
	if k == "machete": return colgado("Pelvis", Vector3(.2 * f, -.17, -.02), Q.mac, g.cen)
	if k == "ballesta": return colgado("Spine2", Vector3(lx, 0, -.118 * f - g.tam.y / 2 - n * .06), Q.bal, g.cen)
	if k == "arco": return colgado("Spine2", Vector3(0, -.05, -.15 * f - n * .06), Q.arc, g.cen)
	return colgado("Spine2", Vector3(lx, 0, -.118 * f - g.tam.x / 2 - n * .06), Q.esp2 if n % 2 else Q.esp, g.cen)
func empuna(k: String, g: Arma) -> void:
	if arma == g and tipo == k: return
	if g == null: rec_t = -1.0; recarga_f = Callable(); arma = null; tipo = ""; return
	arma = g; tipo = k
# ---- recarga: la mano izquierda va al arma, al cinturón y de regreso
func recarga(k: String, dur: float) -> void:
	prepara_q(); var S: Dictionary = agarres[set_].get(k, {}); if not S.has("L") or not CARGA.has(k): return
	var K: Array = CARGA[k]; var n: int = K[1]; var U := [[0.0, 0]]; var L := .78 / n
	for i in n: var a := .12 + L * i; U.append_array([[a, 1 if i else 0], [a + L * .22, 1], [a + L * .55, 2], [a + L * .66, 2], [a + L * .92, 1]])
	U.append([1.0, 0]); rec = {"U": U, "L": S.L, "pm": S.R[0] + K[0], "qm": S.L[1] if k in CORTA else agarres[set_].ak.M[1], "M": Meta.new()}; rec_t = 0.0; rec_d = dur; recarga_f = _recarga
func _rec_pt(k: int, q: Quaternion, p: Vector3) -> Array:
	if k == 2: var c := wq[0] * bqi[0]; return [wp[0] + c * Vector3(.2, .02, .1), c * Q.cin]
	return [p + q * ((rec.pm if k else rec.L[0]) / esc), q * (rec.qm if k else rec.L[1])]
func _recarga(q: Quaternion, p: Vector3, _s: float) -> Meta:
	var u := clampf(rec_t / rec_d, 0, 1); var U: Array = rec.U; var j := 0
	while j < U.size() - 2 and u > U[j + 1][0]: j += 1
	var e := ez((u - U[j][0]) / maxf(1e-4, U[j + 1][0] - U[j][0])); var A := _rec_pt(U[j][1], q, p); var B := _rec_pt(U[j + 1][1], q, p); var M: Meta = rec.M; M.p = A[0].lerp(B[0], e); if U[j][1] != U[j + 1][1]: M.p.y -= .035 * sin(e * PI)
	M.q = (A[1] as Quaternion).slerp(B[1], e); M.con_q = true; return M
# ---- disparo: retroceso y, según el arma, bombeo o cerrojo
func tiro(k: String) -> void:
	ret = minf(1.8, ret + (1.7 if k in ["escopeta", "recortada", "franco"] else 1.3 if k == "revolver" else .35 if k in ["ballesta", "arco"] else .8)); tiro_t = 0.0
	if k == "escopeta": accion(set_ + ".pump", {"solo": "brazos", "desde": .05, "ent": .16, "sal": .16})
	elif k == "franco" or k == "rifle": accion(set_ + ".bolt", {"solo": "brazos", "desde": .02, "ent": .2, "sal": .2})
static func bombeo(x: float) -> float: x -= .42; return 0.0 if x < 0 else ez(x / .2) if x < .2 else 1.0 if x < .28 else 1.0 - ez((x - .28) / .2)
func piezas(g: Arma) -> void: if g.modelo == "escopeta": g.piezas[1].position = g.p0[1] - Vector3(0, 0, .085 * bombeo(tiro_t))
# ---- postura. o: k arma o "", v m/s, atras, pie 0/1/2, ap 0-1, yaw, pitch, corre 0-1, herido, aire, aire_corre, cae, rodilla
func postura(o: Dictionary, dt: float) -> void:
	var g := set_ + "."; var k: String = o.get("k", ""); var mel := k in GOLPE; var L := "" if k == "" or mel else ("P" if k in CORTA else "L"); var v: float = o.get("v", 0.0); var cor: float = o.get("corre", 0.0); var ap: float = o.get("ap", 0.0); var pie: int = o.get("pie", 0); ap_s = damp(ap_s, ap, 13, dt)
	var mov := clampf(v / .9, 0, 1); var anda := mov * (1.0 - cor); var qui := 1.0 - mov; var b := {}; var br := {}; var kd := 9.0; var ref := ""; var A := g + "A." + ("ballesta" if k == "arco" else k) + "."; var herido: bool = o.get("herido", false)
	if o.get("rodilla", false): b = {"L.knee": 1.0}; kd = 7.0
	elif pie == 2:
		kd = 6.0
		if mov > .15 or L == "": b = {"crawl": 1.0}
		else: ref = L + ".prone"; b = {ref: 1.0}; br = {A + "prone": 1.0}
	elif pie == 1:
		if L != "": b = {L + ".low": qui * (1.0 - ap), L + ".lowW": mov * (1.0 - ap), L + ".knee": qui * ap, L + ".lowaimW": mov * ap}; br = {A + "low": 1.0 - ap, A + ("aim" if mov > .5 else "knee"): ap}; ref = L + (".aim" if mov > .5 else ".knee")
		else: b = {"M.low": qui, "L.lowW": mov}; br = {g + "M.low": 1.0}
	elif herido and ap == 0.0: b = {"hidle": qui, "hwalk": anda, "hrun": mov * cor}
	elif L != "": b = {L + ".ready": qui * (1.0 - ap), L + ".readyW": anda * (1.0 - ap), L + ".runW": mov * cor * (1.0 - ap), L + ".aim": qui * ap, L + ".aimW": mov * ap}; br = {A + "ready": (1.0 - ap) * (1.0 - mov * cor), A + "run": (1.0 - ap) * mov * cor, A + "aim": ap}; ref = L + ".aim"
	else:
		b = {"idle": qui * (1.0 - ap), "walk": anda * (1.0 - ap), "run": mov * cor * (1.0 - ap)}
		if ap > 0.0: b["M.guard"] = qui * ap; b["L.aimW"] = mov * ap; if mov * ap > .3: br[g + "M.guard"] = 1.0
		if k != "" and ap == 0.0: br[g + "A." + k + ".hand"] = 1.0
	lado_r = mel and ap == 0.0 and pie != 1; var aire: float = o.get("aire", 0.0); var cae: float = o.get("cae", 0.0)
	if aire > .02: for x in b: b[x] *= 1.0 - aire
	if aire > .02: b["airrun" if o.get("aire_corre", 0.0) > .5 else "air"] = aire; kd = 20.0
	if cae > .02: for x in b: b[x] *= 1.0 - cae
	if cae > .02: b["land"] = cae; kd = 20.0
	if ap > .5 or ap_s > .4: kd = maxf(kd, 13.0)
	solo = "R" if mel and not (ap > 0 and k in DOS) else ""
	var B := {}; for x in b: if b[x] > .001: B[g + x] = b[x]
	for x in br.keys(): if br[x] <= .001: br.erase(x)
	base(B, dt, kd); base_brazos(br, dt, 12); avanza(dt, v, o.get("atras", false)); tiro_t += dt
	if rec_t >= 0.0: rec_t += dt; if rec_t >= rec_d: rec_t = -1.0; recarga_f = Callable()
	if L != "" and ref != "" and ap_s > .02: mira(g + ref, ez(ap_s), o.get("yaw", 0.0), o.get("pitch", 0.0))
	else: mira("", 0)
	if k == "arco" and pie != 2: arco_o = o; metas = _arco; arco_on = true
	elif arco_on: arco_on = false; metas = Callable()
	mano = "L" if k == "arco" or ((k == "franco" or k == "rifle") and acc and acc.n.ends_with(".bolt")) else ""
# arco: la izquierda lo sostiene al frente y la derecha jala la cuerda (más tensa mientras más se apunta)
func _arco(_c: Esqueleto) -> Array:
	var G: Array = agarres[set_].arco.L; var H: Array = agarres[set_].arco.R; var e := ez(ap_s); var d := 0.0 if tiro_t < .5 else 1.0; var ga := Basis.from_euler(Vector3(-(-.75 + (.75 + arco_o.get("pitch", 0.0)) * e), arco_o.get("yaw", 0.0) + .25 * (1.0 - e), (1.0 - e) * .5), EULER_ORDER_YXZ).get_rotation_quaternion()
	var l := wp[7] + ga * Vector3(0, 0, (.42 + .13 * e) / esc) - Vector3(0, .02 * e, 0); var M: Meta = m_arco[0]; M.h = LH; M.p = l; M.q = ga * G[1]; M.con_q = true; M.w = 1.0
	var R: Meta = m_arco[1]; R.h = RH; R.p = l + ga * ((H[0] - G[0] - Vector3(0, 0, .36 * e * d)) / esc); R.q = ga * H[1]; R.con_q = true; R.w = e; return m_arco
