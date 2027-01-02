class_name Cuenta extends Node
# La cuenta (opcional): correo, contraseña y nombre de jugador. La partida siempre se guarda en el aparato; con cuenta, también en la nube.
# Usa por su dirección web el mismo Firebase del juego anterior. Si la app no trae servidor.dat, las cuentas están apagadas y nada sale del aparato.
# La contraseña no se guarda en ningún lado: solo el permiso de sesión que da el servidor, cifrado con la seña de este aparato.
const SES := "user://sesion.dat"; const MARCA := "user://nube.dat"; const DOC := "godot"; const DOC_R := "godot-r"; const TOPE := 880000; const CADA := 180.0; const JUEGO := "refugio-godot"
const DICE := {"EMAIL_EXISTS": "Ese correo ya tiene una cuenta. Toca «Entrar».", "INVALID_EMAIL": "Ese correo no es válido.", "MISSING_EMAIL": "Escribe tu correo.", "MISSING_PASSWORD": "Escribe tu contraseña.", "WEAK_PASSWORD": "Usa al menos 8 caracteres, con letras y números.", "PASSWORD_DOES_NOT_MEET_REQUIREMENTS": "Usa al menos 8 caracteres, con letras y números.",
	"INVALID_LOGIN_CREDENTIALS": "El correo o la contraseña no coinciden.", "INVALID_PASSWORD": "El correo o la contraseña no coinciden.", "EMAIL_NOT_FOUND": "El correo o la contraseña no coinciden.", "TOO_MANY_ATTEMPTS_TRY_LATER": "Demasiados intentos. Espera unos minutos y vuelve a probar.", "USER_DISABLED": "Esta cuenta está desactivada.",
	"red": "Sin conexión. Revisa tu internet e intenta otra vez.", "tomado": "Ese nombre de jugador ya está en uso. Elige otro.", "nombre": "El nombre lleva de 3 a 16 letras, números o guion bajo (_), sin espacios.", "servidor": "El servidor de cuentas no está listo. Puedes jugar sin cuenta.", "caduca": "Tu sesión se cerró. Vuelve a entrar con tu contraseña.", "": "Algo salió mal. Intenta otra vez."}
signal cambio
static var de_prueba := {} # solo lo usan las pruebas del taller
var j: Node3D; var S := {}; var uid := ""; var correo := ""; var nombre := ""; var estado := "" # estado de la nube: "", ok, red, grande, negado
var tok := ""; var vence := 0; var ref := ""; var leida := false; var rev := 0; var hora := ""; var vieja := ""; var subio := 0; var sube_t := -1.0e9; var subiendo := false; var marca := {"uid": "", "rev": 0, "sucia": true}; var mal := 0; var hasta := 0; var t := 0.0; var pide := {}
func _init(juego: Node3D) -> void:
	j = juego; process_mode = Node.PROCESS_MODE_ALWAYS; S = _servidor()
	var f := FileAccess.open(MARCA, FileAccess.READ); var m = f.get_var() if f else null; if m is Dictionary: marca.merge(m, true)
	if hay(): _recuerda()
static func _servidor() -> Dictionary: # {clave, proyecto, id, tok, datos}; las pruebas ponen su propio servidor de mentira
	if de_prueba or not FileAccess.file_exists("res://servidor.dat"): return de_prueba
	var d = JSON.parse_string(Pieza.bytes("res://servidor.dat").get_string_from_utf8()); if not d is Dictionary or str(d.get("clave", "")) == "" or str(d.get("proyecto", "")) == "": return {}
	var r := {"id": "https://identitytoolkit.googleapis.com/v1/accounts", "tok": "https://securetoken.googleapis.com/v1/token", "datos": "https://firestore.googleapis.com/v1"}; r.merge(d, true); return r
func hay() -> bool: return not S.is_empty()
func entro() -> bool: return uid != ""
# ---------------------------------------------------------------- hablar con el servidor: {cod, err, d}
func _pide(u: String, cuerpo = null, con_tok := "", met := HTTPClient.METHOD_POST) -> Dictionary:
	var h := HTTPRequest.new(); h.timeout = 15.0; h.use_threads = true; add_child(h); var forma := cuerpo is String
	var cab := PackedStringArray(["Content-Type: " + ("application/x-www-form-urlencoded" if forma else "application/json"), "X-Firebase-Locale: " + ("en" if Idioma.en else "es")]); if con_tok != "": cab.append("Authorization: Bearer " + con_tok)
	if h.request(u, cab, met, "" if cuerpo == null else cuerpo if forma else JSON.stringify(cuerpo)) != OK: h.queue_free(); return {"cod": 0, "err": "red", "d": {}}
	var r: Array = await h.request_completed; h.queue_free(); if r[0] != HTTPRequest.RESULT_SUCCESS: return {"cod": 0, "err": "red", "d": {}}
	var d = JSON.parse_string((r[3] as PackedByteArray).get_string_from_utf8()); if d is Array and d.size(): d = d[0]
	if not d is Dictionary: d = {}
	if r[1] >= 200 and r[1] < 300: return {"cod": r[1], "err": "", "d": d}
	var e = d.get("error", {}); var q := str(e.get("message", "") if e is Dictionary else e).get_slice(":", 0).strip_edges(); if e is Dictionary and str(e.get("status", "")) in ["PERMISSION_DENIED", "NOT_FOUND", "ALREADY_EXISTS", "FAILED_PRECONDITION", "RESOURCE_EXHAUSTED", "UNAUTHENTICATED", "ABORTED"]: q = e.status
	return {"cod": r[1], "err": q if q != "" else "error", "d": d}
func _id(que: String, cuerpo: Dictionary) -> Dictionary: return await _pide("%s:%s?key=%s" % [S.id, que, S.clave], cuerpo)
static func dice(e: String) -> String:
	if e == "": return ""
	return DICE[e] if DICE.has(e) else DICE.servidor if e.contains("API") or e in ["CONFIGURATION_NOT_FOUND", "OPERATION_NOT_ALLOWED", "PERMISSION_DENIED"] else DICE[""]
func permiso() -> String: # el permiso dura una hora; aquí se renueva
	if ref == "": return ""
	if Time.get_unix_time_from_system() < vence - 60: return tok
	var r := await _pide("%s?key=%s" % [S.tok, S.clave], "grant_type=refresh_token&refresh_token=" + ref.uri_encode())
	if r.err == "": tok = str(r.d.get("id_token", "")); ref = str(r.d.get("refresh_token", ref)); vence = int(Time.get_unix_time_from_system()) + int(str(r.d.get("expires_in", "3600"))); _anota(); return tok
	if r.cod >= 400 and r.cod < 500 and r.err != "TOO_MANY_ATTEMPTS_TRY_LATER": _olvida(); j.aviso(DICE.caduca, 5.0); cambio.emit() # cambió su contraseña o borró la cuenta en otro lado
	else: estado = "red"
	return ""
# ---------------------------------------------------------------- la sesión en este aparato
func _llave() -> String: return "refugio:" + OS.get_unique_id()
func _anota() -> void: var f := FileAccess.open_encrypted_with_pass(SES, FileAccess.WRITE, _llave()); if f: f.store_var({"uid": uid, "correo": correo, "nombre": nombre, "ref": ref})
func _recuerda() -> void:
	if not FileAccess.file_exists(SES): return
	var f := FileAccess.open_encrypted_with_pass(SES, FileAccess.READ, _llave()); var d = f.get_var() if f else null
	if d is Dictionary and str(d.get("ref", "")) != "": uid = str(d.uid); correo = str(d.correo); nombre = str(d.nombre); ref = str(d.ref)
func _olvida() -> void:
	uid = ""; correo = ""; nombre = ""; tok = ""; ref = ""; vence = 0; leida = false; rev = 0; hora = ""; vieja = ""; subio = 0; estado = ""; pide = {}
	var d := DirAccess.open("user://"); if d.file_exists(SES): d.remove(SES)
func _abre(d: Dictionary, c: String) -> void: _olvida(); uid = str(d.localId); correo = c; nombre = str(d.get("displayName", "")).left(16); tok = str(d.idToken); ref = str(d.refreshToken); vence = int(Time.get_unix_time_from_system()) + int(str(d.get("expiresIn", "3600"))); _anota()
# ---------------------------------------------------------------- crear, entrar, salir, borrar. Devuelven "" si salió bien, o la clave de DICE
static func vale_nombre(n: String) -> bool: var x := RegEx.create_from_string("^[A-Za-z0-9_ÁÉÍÓÚÜÑáéíóúüñ]{3,16}$"); return x.search(n) != null
static func vale_pase(p: String) -> bool: return p.length() >= 8 and p.length() <= 128 and RegEx.create_from_string("[A-Za-zÁÉÍÓÚÜÑáéíóúüñ]").search(p) != null and RegEx.create_from_string("[0-9]").search(p) != null
static func vale_correo(c: String) -> bool: return RegEx.create_from_string("^[^@\\s]+@[^@\\s]+\\.[^@\\s]{2,}$").search(c) != null
static func apodo(n: String) -> String: # el nombre sin acentos y en minúsculas: así no hay dos que se vean iguales
	var r := n.to_lower(); var a := "áéíóúüñ"; for i in a.length(): r = r.replace(a[i], "aeiouun"[i])
	return r
func _ruta(x: String) -> String: return "projects/%s/databases/(default)/documents/%s" % [S.proyecto, x]
func _compromete(w: Array, tk: String) -> Dictionary: return await _pide("%s/projects/%s/databases/(default)/documents:commit" % [S.datos, S.proyecto], {"writes": w}, tk)
func crea(c: String, p: String, n: String) -> String:
	c = c.strip_edges(); n = n.strip_edges(); if not vale_nombre(n): return "nombre"
	if not vale_correo(c): return "INVALID_EMAIL"
	if not vale_pase(p): return "WEAK_PASSWORD"
	var k := apodo(n); var r := await _pide("%s/%s" % [S.datos, _ruta("usernames/" + k)], null, "", HTTPClient.METHOD_GET); if r.err == "": return "tomado"
	if r.cod != 404: return r.err
	r = await _id("signUp", {"email": c, "password": p, "returnSecureToken": true}); if r.err != "": return r.err
	_abre(r.d, c); var q := {"update": {"name": _ruta("users/" + uid), "fields": {"name": {"stringValue": n}, "key": {"stringValue": k}}}, "updateTransforms": [{"fieldPath": "created", "setToServerValue": "REQUEST_TIME"}], "currentDocument": {"exists": false}}
	r = await _compromete([q, {"update": {"name": _ruta("usernames/" + k), "fields": {"uid": {"stringValue": uid}}}, "currentDocument": {"exists": false}}], tok)
	if r.err != "": await _id("delete", {"idToken": tok}); _olvida(); return "tomado" if r.err in ["ALREADY_EXISTS", "FAILED_PRECONDITION"] else r.err # sin nombre no queda la cuenta a medias
	nombre = n; _anota(); _id("update", {"idToken": tok, "displayName": n, "returnSecureToken": false}); _id("sendOobCode", {"requestType": "VERIFY_EMAIL", "idToken": tok}); cambio.emit(); return ""
func falta() -> int: return maxi(0, ceili((hasta - Time.get_ticks_msec()) / 1000.0)) # segundos de pausa tras varios intentos fallidos
func entra(c: String, p: String) -> String:
	c = c.strip_edges(); if not vale_correo(c): return "INVALID_EMAIL"
	if p == "": return "MISSING_PASSWORD"
	if falta() > 0: return "TOO_MANY_ATTEMPTS_TRY_LATER"
	var r := await _id("signInWithPassword", {"email": c, "password": p, "returnSecureToken": true})
	if r.err != "":
		if r.err in ["INVALID_LOGIN_CREDENTIALS", "INVALID_PASSWORD", "EMAIL_NOT_FOUND"]: mal += 1; if mal >= 5: hasta = Time.get_ticks_msec() + mini(300, 30 << (mal - 5)) * 1000
		return r.err
	mal = 0; hasta = 0; _abre(r.d, c)
	if nombre == "": r = await _pide("%s/%s" % [S.datos, _ruta("users/" + uid)], null, tok, HTTPClient.METHOD_GET); nombre = str(r.d.get("fields", {}).get("name", {}).get("stringValue", "")).left(16); _anota()
	cambio.emit(); return ""
func olvido(c: String) -> String: # el correo para cambiar la contraseña
	c = c.strip_edges(); if not vale_correo(c): return "INVALID_EMAIL"
	var r := await _id("sendOobCode", {"requestType": "PASSWORD_RESET", "email": c}); return "" if r.err == "EMAIL_NOT_FOUND" else r.err # no se dice si ese correo tiene cuenta o no
func sale() -> void:
	if marca.sucia and leida: await sube(true)
	_olvida(); cambio.emit()
func borra(p: String) -> String: # partida, nombre y la cuenta misma; pide la contraseña otra vez
	var c := correo; var n := nombre; var r := await _id("signInWithPassword", {"email": c, "password": p, "returnSecureToken": true}); if r.err != "": return r.err
	_abre(r.d, c); nombre = n; var w := []; for x in ["save", "backup", "prefs", DOC, DOC_R]: w.append({"delete": _ruta("users/%s/data/%s" % [uid, x])})
	r = await _pide("%s/%s" % [S.datos, _ruta("users/" + uid)], null, tok, HTTPClient.METHOD_GET); var k := str(r.d.get("fields", {}).get("key", {}).get("stringValue", "")); if r.err != "" and r.cod != 404: return r.err
	if k != "": w.append({"delete": _ruta("usernames/" + k)})
	w.append({"delete": _ruta("users/" + uid)}); r = await _compromete(w, tok); if r.err != "": return r.err
	r = await _id("delete", {"idToken": tok}); if r.err != "": return r.err
	_olvida(); _pon_marca("", 0, true); cambio.emit(); return ""
# ---------------------------------------------------------------- la partida en la nube
func _pon_marca(u: String, r: int, s: bool) -> void: marca = {"uid": u, "rev": r, "sucia": s}; var f := FileAccess.open(MARCA, FileAccess.WRITE); if f: f.store_var(marca)
func ensucia() -> void: if not marca.sucia: _pon_marca(marca.uid, marca.rev, true) # lo del aparato ya va más adelante que lo de la nube
static func dia_de(d: Dictionary) -> int: var q: Dictionary = d.get("tiempo", {}); return floori(float(q.get("min", q.get("min_", 0.0))) / 1440.0) + 1
static func empaca(d: Dictionary, r: int) -> String: var b := var_to_bytes(d); var z := Marshalls.raw_to_base64(b.compress(FileAccess.COMPRESSION_ZSTD)); return JSON.stringify({"juego": JUEGO, "v": 1, "rev": r, "at": int(Time.get_unix_time_from_system()), "dia": dia_de(d), "n": b.size(), "suma": z.md5_text(), "z": z})
static func desempaca(s: String) -> Dictionary: # {rev, at, dia, d}, o vacío si llegó dañado. Nunca se ejecuta nada de lo que trae
	var q = JSON.parse_string(s); if not q is Dictionary or str(q.get("juego", "")) != JUEGO or int(q.get("v", 0)) != 1: return {}
	var z := str(q.get("z", "")); var n := int(q.get("n", 0)); if z.md5_text() != str(q.get("suma", "")) or n <= 0 or n > 16000000: return {}
	var d = bytes_to_var(Marshalls.base64_to_raw(z).decompress(n, FileAccess.COMPRESSION_ZSTD)); if not d is Dictionary or not Guardado.sirve(d): return {}
	return {"rev": int(q.rev), "at": int(q.get("at", 0)), "dia": dia_de(d), "d": d}
func _doc(x: String, tk: String) -> Dictionary: return await _pide("%s/%s" % [S.datos, _ruta("users/%s/data/%s" % [uid, x])], null, tk, HTTPClient.METHOD_GET)
# compara la nube con lo de aquí. Devuelve "" (ya está al día o se subió), "baja" (la de la nube es la buena), "elige" (las dos avanzaron) o "pasa" (la de aquí era de otra cuenta); los datos quedan en `pide`
func revisa() -> String:
	pide = {}; var tk := await permiso(); if tk == "": return ""
	var r := await _doc(DOC, tk); if r.err != "" and r.cod != 404: _falla(r.err); return ""
	var txt := str(r.d.get("fields", {}).get("rec", {}).get("stringValue", "")); var n := desempaca(txt) if r.err == "" else {}; hora = str(r.d.get("updateTime", "")); leida = true; estado = "ok"
	if r.err == "" and n.is_empty(): # llegó dañada: la de respaldo
		r = await _doc(DOC_R, tk); if r.err == "": n = desempaca(str(r.d.get("fields", {}).get("rec", {}).get("stringValue", "")))
	else: vieja = txt
	rev = n.get("rev", 0); var aqui: bool = j.guardado.hay; var mia: bool = marca.uid == uid
	if n.is_empty():
		if aqui and marca.uid != "" and not mia: return "pasa"
		if aqui: await sube(true)
		return ""
	if mia and marca.rev == rev:
		if marca.sucia and aqui: await sube(true)
		return ""
	pide = n; if not aqui or (mia and not marca.sucia): return "baja"
	return "elige"
func toma() -> void: # seguir con la de la cuenta; la de aquí queda de respaldo
	var d: Dictionary = pide.d; rev = pide.rev; pide = {}; j.guardado.cambia(d); _pon_marca(uid, rev, false)
func deja() -> void: # seguir con la de aquí; la de la cuenta queda de respaldo
	var d: Dictionary = pide.d; pide = {}; j.guardado.respalda(d); _pon_marca(uid, rev, true); sube(true)
func _falla(e: String) -> void: estado = "red" if e in ["red", "error", "ABORTED"] else "lleno" if e == "RESOURCE_EXHAUSTED" else "negado"; cambio.emit()
func sube(ya := false) -> bool:
	if not entro() or not leida or subiendo or not j.guardado.hay or not pide.is_empty(): return false # pide: falta elegir con cuál partida seguir
	if not ya and t - sube_t < 20.0: return false
	subiendo = true; var ok := await _sube(); subiendo = false; cambio.emit(); return ok
func _sube() -> bool:
	if t - sube_t < 1.3: await get_tree().create_timer(1.3).timeout # las reglas piden un segundo entre escrituras
	sube_t = t; var tk := await permiso(); if tk == "": return false
	var d := Guardado.lee(Guardado.ARCH); if d.is_empty(): return false
	_pon_marca(marca.uid, marca.rev, false); var txt := empaca(d, rev + 1); if txt.length() > TOPE: estado = "grande"; _pon_marca(marca.uid, marca.rev, true); return false
	var w := [_escribe(DOC, txt, {"exists": false} if hora == "" else {"updateTime": hora})]; if vieja != "": w.append(_escribe(DOC_R, vieja, {})) # la que había al empezar queda de respaldo en la nube, una vez por sesión
	var r := await _compromete(w, tk)
	if r.err != "":
		_pon_marca(marca.uid, marca.rev, true); _falla(r.err); if r.err in ["FAILED_PRECONDITION", "ALREADY_EXISTS", "NOT_FOUND"] or r.cod == 409: leida = false; estado = "otra" # otro aparato escribió primero: se revisa al volver a abrir
		return false
	rev += 1; vieja = ""; hora = str(r.d.get("writeResults", [{}])[0].get("updateTime", r.d.get("commitTime", ""))); subio = int(Time.get_unix_time_from_system()); estado = "ok"; _pon_marca(uid, rev, marca.sucia); return true
func _escribe(x: String, txt: String, si: Dictionary) -> Dictionary:
	var r := {"update": {"name": _ruta("users/%s/data/%s" % [uid, x]), "fields": {"rec": {"stringValue": txt}, "at": {"integerValue": str(int(Time.get_unix_time_from_system() * 1000.0))}}}, "updateTransforms": [{"fieldPath": "t", "setToServerValue": "REQUEST_TIME"}]}
	if si: r.currentDocument = si
	return r
func _process(dt: float) -> void: # mientras juegas, cada tres minutos
	t += dt; if hay() and j.listo: j.hud.registro.paso()
	if entro() and leida and marca.sucia and not subiendo and t - sube_t > CADA and j.listo and not j.pausado: sube()
func letrero() -> String: # cómo va la copia de la nube
	if estado == "red": return "Sin conexión: se sube al volver"
	if estado == "lleno": return "El servidor está lleno por hoy"
	if estado == "negado": return "El servidor no aceptó la copia"
	if estado == "grande": return "La partida no cabe en la nube"
	if estado == "otra": return "Jugaste en otro aparato: vuelve a abrir el juego"
	if subiendo: return "Subiendo…"
	if not pide.is_empty(): return "Hay otra partida en tu cuenta"
	if subio == 0: return "Al día" if leida else "Revisando…"
	var m := int((Time.get_unix_time_from_system() - subio) / 60.0); return "Subida hace un momento" if m < 1 else "Subida hace %d min" % m if m < 90 else "Subida hace %d h" % roundi(m / 60.0)
