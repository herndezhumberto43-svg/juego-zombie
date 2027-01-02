class_name Guardado extends Node
# La partida: dónde estás, lo que traes, la hora, los vehículos, lo que ya revisaste y lo que hay en el suelo.
# Se escribe primero en un archivo aparte y luego se cambia por el bueno: si la app se cierra a la mitad, no se pierde nada.
const ARCH := "user://partida.dat"; const TEMP := "user://partida.nueva"; const ANTES := "user://partida.antes"; const RESP := "user://respaldo.dat"; const VER := 1
var j: Node3D; var t := 45.0; var nota := ""; var activo := true; var cuando := 0; var hay := false; var en_auto := ""
var recarga := func() -> void: j.get_tree().reload_current_scene()
func _init(juego: Node3D) -> void: j = juego
func paso(dt: float) -> void: # cada 45 segundos, mientras no te vengan persiguiendo de cerca
	t -= dt; if t > 0.0: return
	var yo: Jugador = j.yo
	if yo.vivo and not j.zombies.zs.any(func(z: Zombies.Zombi): return z.sigue and z.p.distance_to(Vector2(yo.p.x, yo.p.z)) < 20.0): t = 45.0; guarda()
	else: t = 4.0
func datos() -> Dictionary:
	var yo: Jugador = j.yo; var p := yo.p; var su := []
	for m: Cosas.Monton in j.cosas.mios: su.append([m.n, snappedf(m.p.x, .01), snappedf(m.p.y, .01), snappedf(m.p.z, .01), m.it, m.w])
	return {"ver": VER, "p": [snappedf(p.x, .01), snappedf(p.y, .01), snappedf(p.z, .01)], "rumbo": snappedf(yo.rumbo, .01), "cy": snappedf(yo.cy, .01), "hp": yo.hp if yo.vivo else 60.0, "comida": yo.comida, "agua": yo.agua, "energia": yo.energia, "bajas": yo.bajas, "sexo": yo.sexo, "tuyas": yo.tuyas, "dur": yo.dur, "carg": yo.carg, "balas": yo.balas, "bolsa": yo.bolsa, "arma": yo.arma, "auto": yo.auto.k if yo.auto else "", "tiempo": j.tiempo.guarda(), "autos": j.autos.guarda(), "revisado": j.lugares.hechos, "refugio": j.colonia.guarda(), "misiones": j.misiones.guarda(), "bastion": j.bastion.datos(), "saq": j.saq.datos(), "rescate": j.rescate.guarda(), "tienda": j.tienda.guarda(), "habil": j.habil.guarda(), "cazados": j.fauna.cazados, "idos": PackedInt32Array(j.cosas.idos.keys()), "suelo": su, "n": [j.lugares.n, j.cosas.n]}
func guarda(ya := false) -> bool: # ya: la pidió la persona
	if not activo or not j.listo or j.prueba or j.peli or (j.arg.size() > 0 and not j.arg.has("sigue")) or not j.yo.vivo or (not ya and Time.get_ticks_msec() - cuando < 700): return false
	cuando = Time.get_ticks_msec(); var f := FileAccess.open_compressed(TEMP, FileAccess.WRITE, FileAccess.COMPRESSION_ZSTD); if f == null: return false
	f.store_var(datos()); var mal := f.get_error() != OK; f.close(); if mal: return false
	var d := DirAccess.open("user://"); if d.file_exists(ARCH): d.rename(ARCH, ANTES)
	hay = d.rename(TEMP, ARCH) == OK or hay; if j.cuenta: j.cuenta.ensucia()
	return hay
static func lee(r: String) -> Dictionary: # vacío si no hay o está dañado
	if not FileAccess.file_exists(r): return {}
	var f := FileAccess.open_compressed(r, FileAccess.READ, FileAccess.COMPRESSION_ZSTD); if f == null: return {}
	var d = f.get_var(); f.close(); return d if d is Dictionary and sirve(d) else {}
static func sirve(d: Dictionary) -> bool: return d.get("ver", 0) is int and d.get("ver", 0) >= 1 and d.get("p") is Array and d.p.size() == 3 and d.get("bolsa") is Dictionary and d.has("tuyas") and d.has("balas") and d.has("carg") and d.has("arma")
static func escribe(r: String, d: Dictionary) -> bool:
	var f := FileAccess.open_compressed(TEMP, FileAccess.WRITE, FileAccess.COMPRESSION_ZSTD); if f == null: return false
	f.store_var(d); var ok := f.get_error() == OK; f.close(); return ok and DirAccess.open("user://").rename(TEMP, r) == OK
func carga() -> void:
	var d := lee(ARCH); if d.is_empty(): d = lee(ANTES)
	if d.is_empty(): return
	pon(d); nota = "Día %d. Continúas donde te quedaste." % j.tiempo.n_dia()
func pon(d: Dictionary) -> void:
	var yo: Jugador = j.yo; j.tiempo.carga(d.get("tiempo", {})); j.autos.carga(d.get("autos", [])); if d.get("sexo", yo.sexo) != yo.sexo: j.sexo = d.sexo; yo.viste(d.sexo)
	for k in ["hp", "comida", "agua", "energia", "bajas"]: yo.set(k, d.get(k, yo.get(k)))
	yo.tuyas = d.tuyas; yo.dur = d.get("dur", {}); yo.carg = d.carg; yo.balas = d.balas; yo.bolsa = d.bolsa; yo.arma = d.arma if d.arma in yo.conmigo() else yo.conmigo()[0]
	# el suelo: se quita lo que ya te llevaste y se pone lo que dejaste
	var N: Array = d.get("n", [0, 0]) # si una versión nueva cambió el mapa, los números ya no son los mismos
	if N[0] in [j.lugares.n, j.lugares.n - j.alcan.n_lugares]: j.lugares.marca(d.get("revisado", PackedInt32Array()))
	j.cosas.repone(d.get("idos", []) if N[1] == j.cosas.n else [], d.get("suelo", []), N[1] == j.cosas.n)
	var q := Vector3(d.p[0], d.p[1], d.p[2]); yo.lleva_a(Vector3(q.x, maxf(q.y, j.mundo.base(Vector2(q.x, q.z), q.y + .5)), q.z)); yo.rumbo = d.get("rumbo", 0.0); yo.cy = d.get("cy", 0.0)
	en_auto = d.get("auto", "")
	if d.has("refugio"): j.colonia.carga(d.refugio); hay = true
	j.fauna.cazados = d.get("cazados", {})
	j.rescate.carga(d.get("rescate", {}))
	if d.has("misiones"): j.misiones.carga(d.misiones)
	else: j.misiones.ponte_al_dia()
	j.habil.carga(d.get("habil", {})); j.tienda.carga(d.get("tienda", {})); j.bastion.carga(d.get("bastion", {})); j.saq.carga(d.get("saq", {}))
func saluda() -> void: # ya con la pantalla puesta
	if en_auto != "":
		for v: Autos.Auto in j.autos.L: if v.k == en_auto: j.autos.estreno = false; j.autos.sube(v); break
	en_auto = ""; var hay_nota := nota != ""; if hay_nota: j.aviso(nota, 4.0); nota = ""
	if j.arg.is_empty() or j.arg.has("sigue"): j.colonia.luego(4.6 if hay_nota else 12.0, j.tienda.regalo)
func respaldo() -> Dictionary: # {dia, fecha} de la partida de respaldo, o vacío
	var d := lee(RESP); if d.is_empty(): return {}
	return {"dia": Cuenta.dia_de(d), "fecha": fecha(FileAccess.get_modified_time(RESP))}
static func fecha(u: int) -> String: var f := Time.get_datetime_dict_from_unix_time(u + Time.get_time_zone_from_system().bias * 60); return "%d %s %d" % [f.day, Idioma.t(["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"][f.month - 1]), f.year]
func respalda(d: Dictionary) -> void: escribe(RESP, d)
func cambia(d: Dictionary) -> void: # seguir con otra partida (la de la cuenta); la de aquí queda de respaldo
	guarda(true); activo = false; var q := DirAccess.open("user://"); if q.file_exists(ARCH): q.rename(ARCH, RESP)
	if q.file_exists(ANTES): q.remove(ANTES)
	escribe(ARCH, d); recarga.call()
func nueva() -> void: # la partida actual queda de respaldo y se empieza otra
	guarda(true); var d := DirAccess.open("user://"); if d.file_exists(ARCH): d.rename(ARCH, RESP)
	borra(); Portada.directo = true; j.get_tree().reload_current_scene()
func recupera() -> void: # cambia la partida actual por la de respaldo
	guarda(true); activo = false; var d := DirAccess.open("user://"); if not d.file_exists(RESP): return
	var x := "user://cambio.dat"; if d.file_exists(ARCH): d.rename(ARCH, x)
	d.rename(RESP, ARCH); if d.file_exists(x): d.rename(x, RESP)
	for a in [TEMP, ANTES]: if d.file_exists(a): d.remove(a)
	Portada.directo = true; j.get_tree().reload_current_scene()
func borra() -> void:
	activo = false; var d := DirAccess.open("user://")
	for a in [ARCH, TEMP, ANTES]: if d.file_exists(a): d.remove(a)
