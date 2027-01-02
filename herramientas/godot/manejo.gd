extends "res://taller/fuera.gd"
# pruebas de los vehículos: subir, manejar, chocar, atropellar, gasolina, reparar y bajarse
var A: Autos
func prep() -> void: F = F.replace("pel_", "aut_"); A = j.autos
func junto(v: Autos.Auto, x := .3, z := 9.0) -> void: # parado junto al vehículo, viéndolo
	var q := v.en(x, -v.W * .5 - .7 if z == 9.0 else z); await j.cerca(Vector3(q.x, v.p.y, q.y), 40.0); j.ve(q.x, q.y, 0, -8, v.p.y + .6); var d := Vector2(v.p.x, v.p.z) - q; yo.cy = atan2(-d.x, -d.y); yo.vy = 0.0; await esp(.3)
func pista(v: Autos.Auto, x: float, z: float, ry: float) -> void: # lo lleva a un tramo despejado
	await j.cerca(Vector3(x, j.mundo.base(Vector2(x, z)), z), 40.0); A.suelta(v); v.p = Vector3(x, j.mundo.base(Vector2(x, z)), z); v.ry = ry; v.v = 0.0; v.vira = 0.0; A.nivela(v); if v != A.act: A.estaciona(v)
func libre_en(x: float, z0: float, z1: float, hw := 1.3) -> float: # carril sin estorbos sobre la avenida: devuelve el desvío o 99
	for i in 15:
		var q := (i - 7) * 1.0; var bien := true; A.junta(Vector3(x + q, 0.1, (z0 + z1) * .5), absf(z1 - z0) * .5 + 4.0); if A.hunde(Vector2(x + q, (z0 + z1) * .5), PI / 2, absf(z1 - z0) * .5, hw) > 0.0: bien = false
		if bien: return q
	return 99.0
func carril(largo: float) -> Array: # el primer tramo recto de la ciudad con esa distancia libre: [x, z de salida]
	for c in 7:
		var x := -360.0 + c * 120.0; var z := 340.0
		while z - largo > -340.0:
			var d := libre_en(x, z, z - largo); if d < 90.0: return [x + d, z]
			z -= 10.0
	return []
func parte1() -> void: # dónde están, caber en su lugar, subirse y bajarse
	prep(); ok("%d vehículos, %d en la ciudad" % [A.L.size(), A.L.filter(func(v): return v.k.begins_with("city")).size()], A.L.size() == 31); var mal := 0
	for v in A.L:
		if not Mundo.es_ciudad(Vector2(v.p.x, v.p.z)): continue
		A.suelta(v); A.junta(v.p, 5.0); var m := A.hunde(Vector2(v.p.x, v.p.z), v.ry, v.L * .5, v.W * .5); A.estaciona(v); if m > .05: mal += 1; print("   ", v.k, " ", v.t, " metido %.2f" % m, " en ", v.p)
	ok("los de la ciudad no están encimados", mal == 0); var s: Autos.Auto = A.L[0]; await junto(s); await esp(.5); ok("letrero: «%s»" % j.letrero(), j.letrero().begins_with("Subir a la camioneta · gasolina 30%")); await foto("junto"); var q0 := yo.p; h.palanca = Vector2(0, -1); await esp(1.5); h.palanca = Vector2.ZERO; ok("estacionado no se atraviesa (avanza %.2f m)" % yo.p.distance_to(q0), yo.p.distance_to(q0) < .9)
	await pica(h.b_usar); await esp(.6); ok("se sube", yo.auto == s and not yo.pj.visible and s.caja == null); ok("botones: %s, %s; armas fuera: %s" % [h.b_salta.texto, h.b_usar.texto, not h.b_fuego.visible], h.b_salta.texto == "CLAXON" and h.b_gas.visible and h.b_freno.visible and h.tablero.visible and not h.b_fuego.visible and not h.armas[0].visible and not h.b_agacha.visible); await esp(1.2); await foto("adentro"); ok("suena el motor (%.0f dB, tono %.2f)" % [A.motor.volume_db, A.motor.pitch_scale], A.motor.playing and A.motor.volume_db > -30.0)
	yo.usa("can"); ok("comer manejando: no", yo.tarea == null); yo.cambia("rifle"); ok("cambiar de arma manejando: no", yo.arma == "pistol"); await pica(h.b_usar); await esp(.4); ok("se baja junto a la puerta (a %.1f m)" % Vector2(yo.p.x - s.p.x, yo.p.z - s.p.z).length(), yo.auto == null and yo.pj.visible and s.caja != null and h.b_fuego.visible and not h.b_gas.visible and j.mundo.empuja(Vector2(yo.p.x, yo.p.z), .36, yo.p.y).distance_to(Vector2(yo.p.x, yo.p.z)) < .02); await esp(.8); await foto("bajado"); ok("el motor se calla", not A.motor.playing)
	A.sube(s); await esp(1.6); j.hud.pausa(true); await vista(.4); var g := s.gas; ok("en pausa calla el motor", A.motor.stream_paused); j.hud.pausa(false); await esp(.3); ok("y vuelve", not A.motor.stream_paused); j.personaje("f"); await esp(.2); ok("cambiar de personaje adentro no lo deja afuera", not yo.pj.visible); j.personaje("m")
func parte2() -> void: # acelerar, frenar, reversa, girar
	prep(); var c := carril(190.0); print("   carril ", c); var v: Autos.Auto = A.L[0]; v.gas = 1.0; await pista(v, c[0], c[1], PI / 2); A.sube(v); await esp(1.0); var z0 := v.p.z; yo.b_gas = true; var t := 0.0; var m := []
	while t < 6.0: await esp(1.0); t += 1.0; m.append("%.0f" % (v.v * 3.6)); if t == 3.0: await foto("acelera")
	yo.b_gas = false; var d := z0 - v.p.z; ok("de 0 a 6 s (km/h): %s; recorrió %.0f m" % [m, d], v.v > 17.0 and v.v < 27.0 and d > 60.0); ok("sigue derecho (x %.2f de %.2f) y sin daño (%d%%)" % [v.p.x, c[0], v.hp], absf(v.p.x - c[0]) < .3 and v.hp == 100.0); ok("gasolina gastada %.1f%% en %.0f m" % [(1.0 - v.gas) * 100.0, d], (1.0 - v.gas) > .005 and (1.0 - v.gas) < .08); var vi := v.v; z0 = v.p.z; yo.b_freno = true; t = 0.0
	while v.v > .05 and t < 6.0: await esp(1.0 / 30); t += 1.0 / 30
	yo.b_freno = false; ok("frena de %.0f km/h en %.1f s y %.0f m" % [vi * 3.6, t, z0 - v.p.z], t < 2.6); await esp(.5); z0 = v.p.z; h.palanca = Vector2(0, 1); await esp(3.0); ok("reversa con la palanca: %.0f km/h, %.1f m" % [v.v * 3.6, v.p.z - z0], v.v < -3.0 and v.v >= -7.1 and v.p.z > z0 + 4.0); h.palanca = Vector2.ZERO; yo.b_gas = true; await esp(.8); yo.b_gas = false
	var r0 := v.ry; yo.b_gas = true; h.palanca = Vector2(1, 0); await esp(1.6); var giro := angle_difference(r0, v.ry); ok("a la derecha gira a la derecha (%.0f°)" % rad_to_deg(giro), giro < -.25); await foto("gira"); yo.b_gas = false; h.palanca = Vector2.ZERO; await esp(2.0); ok("la cámara se acomoda detrás (a %.0f°)" % rad_to_deg(angle_difference(yo.cy, v.ry - PI / 2)), absf(angle_difference(yo.cy, v.ry - PI / 2)) < .5)
func parte3() -> void: # choques: de frente, de lado, con pocos cuadros por segundo; nunca se mete en las paredes
	prep(); var v: Autos.Auto = A.L[0]; v.gas = 1.0; var P := Vector2(-94, 90); await j.cerca(Vector3(P.x, 0, P.y), 40.0); A.sube(v); var mx := 0.0
	for caso in [[30, 22.0], [30, 9.0], [10, 26.0], [6, 30.0]]: # [cuadros por segundo, velocidad]
		var k: Mundo.Caja = null; var c := carril(60.0); var q := Vector2(c[0], c[1]); await pista(v, q.x, q.y, PI / 2); k = j.mundo.agrega(q.x, q.y - 45.0, 4.0, .3, 0.0, 0.0, 3.0); v.hp = 100.0; yo.hp = 100.0; yo.inmune = 0.0; v.v = caso[1]; var n := 0; yo.b_gas = false; var vmax := 0.0
		while n < 400:
			A.maneja(1.0 / caso[0], .6, 0.0); n += 1; A.junta(v.p, 5.0); mx = maxf(mx, A.hunde(Vector2(v.p.x, v.p.z), v.ry, v.L * .5, v.W * .5 - .05)); vmax = maxf(vmax, v.v)
			if v.v < 0.0 or v.p.z < q.y - 50.0: break
		ok("a %d cuadros/s y %.0f km/h contra una pared: se para en %.1f m de 45 (motor %.0f%%, salud %.0f)" % [caso[0], vmax * 3.6, q.y - v.p.z, v.hp, yo.hp], v.p.z > q.y - 45.0 + v.L * .5 - .1 and v.hp < 100.0); j.mundo.quita(k); await esp(.5)
	ok("lo más que se metió en algo: %.3f m" % mx, mx < .06)
	for g in [.15, .35, .6]: # rozando
		var c := carril(90.0); await pista(v, c[0], c[1], PI / 2); var k: Mundo.Caja = j.mundo.agrega(c[0] + 5.0, c[1] - 60.0, .3, 60.0, 0.0, 0.0, 3.0); v.hp = 100.0; v.v = 15.0; v.ry = PI / 2 - g; var n := 0; var peor := 0.0
		while n < 90: A.maneja(1.0 / 30, .5, 0.0); n += 1; A.junta(v.p, 5.0); peor = maxf(peor, A.hunde(Vector2(v.p.x, v.p.z), v.ry, v.L * .5, v.W * .5 - .05)); if v.v < 0.0: break
		ok("roza una barda a %.0f°: sigue a %.0f km/h, motor %.0f%%, metido %.3f, avanzó %.0f m" % [rad_to_deg(g), v.v * 3.6, v.hp, peor, c[1] - v.p.z], v.v > 4.0 and peor < .08 and v.p.x < c[0] + 5.0); j.mundo.quita(k)
	# a lo loco por toda la ciudad: 90 s girando al azar; nunca debe quedar adentro de algo ni atorarse para siempre
	var c := carril(60.0); await pista(v, c[0], c[1], PI / 2); v.hp = 100.0; seed(7); var gas := 1.0; var vi := 0.0; var t := 0.0; var tope := 0.0; var rec := 0.0; var ult := v.p; var quieto := 0.0; var mq := 0.0; var us := 0
	for i in 2700:
		if i % 20 == 0: vi = randf_range(-1, 1) * (1.0 if randf() < .6 else .2); gas = 1.0 if randf() < .75 else -1.0
		v.hp = 100.0; yo.hp = 100.0; yo.inmune = 9.0; v.gas = 1.0; var u := Time.get_ticks_usec(); A.maneja(1.0 / 30, gas, vi); us = maxi(us, Time.get_ticks_usec() - u); A.junta(v.p, 5.0); tope = maxf(tope, A.hunde(Vector2(v.p.x, v.p.z), v.ry, v.L * .5, v.W * .5 - .05)); rec += v.p.distance_to(ult); quieto = quieto + 1.0 / 30 if v.p.distance_to(ult) < .01 else 0.0; mq = maxf(mq, quieto); ult = v.p
		if i % 300 == 0: await get_tree().process_frame
	ok("90 s a lo loco: %.0f m recorridos, lo más metido %.3f m, lo más parado contra una pared %.1f s (la parte 12 revisa que siempre pueda salir), el cuadro más caro %.2f ms" % [rec, tope, mq, us / 1000.0], rec > 100.0 and tope < .12); await esp(.5); await foto("loco") # volantazos al azar: a veces choca mucho y avanza poco; lo que importa es que no se meta en las paredes
func parte4() -> void: # atropellar, que te ataquen adentro, claxon
	prep(); var v: Autos.Auto = A.L[0]; v.gas = 1.0; var c := carril(120.0); await pista(v, c[0], c[1], PI / 2); A.sube(v); await esp(.4); var b0 := yo.bajas
	for i in 3: var z := zombi(0.0, 0.0); z.p = Vector2(c[0] + (i - 1) * .7, c[1] - 30.0 - i * 4.0); z.y = j.mundo.piso(z.p, 1.0); z.sigue = false
	v.v = 14.0; yo.b_gas = true; await esp(1.9); await foto("atropella"); await esp(1.4); yo.b_gas = false; ok("atropella a 3 a %.0f km/h: %d caídos, motor %.1f%%" % [v.v * 3.6, yo.bajas - b0, v.hp], yo.bajas - b0 == 3 and v.hp < 100.0 and v.hp > 90.0); ok("salieron aventados", j.zombies.muertos.any(func(z): return z.p.distance_to(Vector2(c[0], c[1] - 30.0)) > 6.0 or z.p.y < c[1] - 42.0)); v.v = 0.0; await esp(1.0)
	var z := zombi(0.0, 0.0); z.p = v.en(0.0, v.W * .5 + 3.0); z.y = v.p.y; z.sigue = true; yo.hp = 100.0; yo.inmune = 0.0; await esp(5.0); ok("parado adentro sí te alcanzan, a la mitad (salud %.0f)" % yo.hp, yo.hp < 100.0 and yo.hp > 60.0); ok("el infectado no se mete al vehículo", absf(v.suyo(z.p).y) > v.W * .5 + .2 or absf(v.suyo(z.p).x) > v.L * .5 + .2); await foto("ataca")
	var l := zombi(0.0, 0.0); l.p = Vector2(v.p.x, v.p.z) + Vector2(0, 60); l.sigue = false; await pica(h.b_salta); await esp(.1); ok("el claxon se oye a 60 m", l.sigue); yo.hp = 5.0; yo.inmune = 0.0; yo.golpeado(40); ok("si te matan adentro, sales del vehículo", yo.auto == null and not yo.vivo and yo.pj.visible); await esp(1.0); await foto("muere")
func parte5() -> void: # gasolina, motor descompuesto, puertas tapadas
	prep(); var v: Autos.Auto = A.L[0]; v.gas = .0; v.hp = 100.0; await junto(v); yo.bolsa = {"gasolina": 2}; ok("«%s»" % j.letrero(), "gasolina 0%" in j.letrero() and "ve atrás" in j.letrero()); A.sube(v); yo.b_gas = true; await esp(1.0); ok("sin gasolina no anda y avisa: «%s»" % h.toast.t, v.v == 0.0 and h.toast.t.begins_with("Se acabó la gasolina")); yo.b_gas = false; A.baja(); await junto(v, -v.L * .5 - .8, 0.0); ok("atrás: «%s»" % j.letrero(), j.letrero() == "Echar gasolina a la camioneta (tiene 0%, traes 2)"); j.usa(); await esp(1.2); await foto("gasolina"); await esp(1.8); ok("queda con %.0f%%, trae %d" % [v.gas * 100.0, yo.tengo("gasolina")], absf(v.gas - .5) < .01 and yo.tengo("gasolina") == 0)
	v.hp = 0.0; await junto(v); ok("«%s»" % j.letrero(), "descompuesto" in j.letrero() and "trae 1 herramienta" in j.letrero()); yo.bolsa = {"herram": 1, "metal": 3}; await junto(v, v.L * .5 + .8, 0.0); ok("adelante: «%s»" % j.letrero(), j.letrero().begins_with("Reparar el motor")); j.usa(); await esp(3.0); await foto("repara"); await esp(3.6); ok("reparado (%.0f%%), le quedan %s" % [v.hp, yo.bolsa], v.hp == 100.0 and yo.bolsa == {"metal": 1}); await junto(v); A.sube(v); var K := []
	for q in [[0.0, -v.W * .5 - .75], [0.0, v.W * .5 + .75], [-v.L * .5 - .9, 0.0], [v.L * .5 + .9, 0.0]]: var e := v.en(q[0], q[1]); K.append(j.mundo.agrega(e.x, e.y, 2.6 if q[0] == 0.0 else .6, .6 if q[0] == 0.0 else 2.6, v.ry, 0.0, 3.0))
	A.baja(); ok("tapado por los cuatro lados: «%s»" % h.toast.t, yo.auto == v and h.toast.t == "No hay por dónde bajarte"); j.mundo.quita(K[3]); A.baja(); await esp(.3); ok("con un lado libre sale por ahí", yo.auto == null); for i in 3: j.mundo.quita(K[i])
	var D := A.guarda(); var g0 := v.gas; v.gas = .9; v.p.x += 30.0; A.carga(D); ok("guardar y cargar lo deja igual", absf(v.gas - g0) < .002 and absf(v.p.x - D[0][3]) < .02 and v.caja != null)
func parte6() -> void: # a toda velocidad por la carretera: que el mundo alcance a cargar
	prep(); var v: Autos.Auto = A.L[0]; v.gas = 1.0; await pista(v, 372, 0.0, 0.0); var lib := 99.0
	for i in 15: A.junta(Vector3(400, j.mundo.base(Vector2(400, i - 7.0)), i - 7.0), 40.0); if A.hunde(Vector2(400, i - 7.0), 0.0, 34.0, 1.2) == 0.0: lib = i - 7.0; break
	await pista(v, 372, lib, 0.0); A.sube(v); await esp(.5); var x0 := v.p.x; yo.b_gas = true; var t := 0.0; var peor := 0; var ult := Time.get_ticks_usec(); var L := []; var dmax := 0
	while t < 26.0:
		v.hp = 100.0; yo.hp = 100.0; v.gas = 1.0; var K: Caminos = j.afuera.K; var ade := v.en(18.0, 0.0); var mejor := 0.0; var my := -99.0 # sigue el camino: busca por dónde está más alto que el terreno
		for a in 9: var q := v.en(20.0, (a - 4) * 2.5); var c := K.alto(q); if c > -50.0 and c > my - absf(a - 4) * .01: if my < -50.0 or absf(a - 4) < absf(mejor): my = c; mejor = a - 4
		h.palanca = Vector2(clampf(mejor * .25, -1, 1), 0); await esp(1.0 / 30); t += 1.0 / 30; var u := Time.get_ticks_usec(); L.append((u - ult) / 1000.0); ult = u; if int(t * 30) in [240, 480, 720]: await foto("ruta%d" % int(t)); ult = Time.get_ticks_usec()
	yo.b_gas = false; h.palanca = Vector2.ZERO; L.sort(); ok("26 s por la carretera: %.0f m, va a %.0f km/h" % [Vector2(v.p.x - x0, v.p.z).length(), v.v * 3.6], Vector2(v.p.x - x0, v.p.z).length() > 250.0); print("   cuadros (ms, con tarjeta simulada): mitad %.0f, 95%% %.0f, peor %.0f" % [L[L.size() / 2], L[L.size() * 95 / 100], L[-1]])
func parte7() -> void: # los del campo, en su lugar
	prep(); var n := 0
	for v in A.L:
		if Mundo.es_ciudad(Vector2(v.p.x, v.p.z)): continue
		n += 1; await junto(v); A.suelta(v); A.junta(v.p, 5.0); var m := A.hunde(Vector2(v.p.x, v.p.z), v.ry, v.L * .5, v.W * .5); A.nivela(v); A.estaciona(v); ok("%s (%s): metido %.2f, «%s»" % [v.k, v.t, m, j.letrero()], m < .05 and ("Subir" in j.letrero() or j.letrero() != "")); if n in [1, 4, 12, 17]: yo.cy += .5; await esp(.3); await foto("campo%d" % n)
var Ti: Tiempo
func a_las(h: float, llu := 0.0) -> void: Ti.fijo = true; Ti.min_ = h * 60.0; Ti.llueve = llu; Ti.lluvia = llu; Ti.moja = 1.0 if llu > .5 else 0.0; Ti.rayo_t = 99.0; Ti.t = 0.0; await esp(.3); get_viewport().disable_3d = false; for k in 12: await RenderingServer.frame_post_draw
func parte8() -> void: # cómo se ve cada hora en la ciudad
	prep(); Ti = j.tiempo; await j.cerca(Vector3(-57, 0, 68), 40.0); j.ve(-57, 68, 20, -2)
	for h in [6.4, 8.0, 12.0, 18.6, 19.6, 23.0]: await a_las(h); await foto("hora%02d" % int(h)); print("   ", h, " dia %.2f tarde %.2f sol %.2f fondo %.3f" % [Ti.dia, Ti.tarde, j.sol.light_energy, j.amb.background_energy_multiplier])
	await a_las(13.0, 1.0); await esp(1.0); await foto("lluvia_dia"); await a_las(23.0, 1.0); await esp(1.0); await foto("lluvia_noche"); ok("de noche se prende la linterna", j.tiempo.linterna.visible); await a_las(12.0); await esp(1.0); ok("de día se apaga", not j.tiempo.linterna.visible)
func parte9() -> void: # en el campo, adentro de una casa, con faros
	prep(); Ti = j.tiempo; await lleva(-1202, 205, 30)
	for h in [12.0, 19.0, 23.0]: await a_las(h); await foto("campo%02d" % int(h))
	await a_las(14.0, 1.0); await esp(1.0); await foto("campo_lluvia"); var q: Mundo.Cuarto = null
	for c in j.mundo.todos: if c.casa == 1036: q = c
	await lleva(q.dentro.x, q.dentro.y); await esp(1.0); await foto("casa_lluvia"); await a_las(23.0); await esp(1.0); await foto("casa_noche"); var v: Autos.Auto = A.L[0]; v.gas = 1.0; v.hp = 100.0; await pista(v, 420, 4, 0.0); A.sube(v); await a_las(23.0); await esp(1.5); await foto("faros")
func parte10() -> void: # el reloj, la lluvia que cambia a los infectados
	prep(); Ti = j.tiempo; Ti.min_ = 719.0; var m0 := Ti.min_; await esp(2.0); ok("de día, 2 s = %.2f min" % (Ti.min_ - m0), absf(Ti.min_ - m0 - 1.0) < .08); Ti.min_ = 22.0 * 60; m0 = Ti.min_; await esp(3.0); ok("de noche, 3 s = %.2f min" % (Ti.min_ - m0), absf(Ti.min_ - m0 - 2.0) < .12); Ti.min_ = 1439.5; await esp(2.0); ok("pasa al día 2 (%d, %s)" % [Ti.n_dia(), Ti.reloj()], Ti.n_dia() == 2 and h.hora_v[0] == 2); Ti.min_ = 1440 + 600; Ti.fijo = true
	await j.cerca(Vector3(-57, 0, 68), 40.0); j.ve(-57, 68, 0, -2); yo.inmune = 999.0; var z := zombi(25.0); z.ve = 20.0; z.sigue = false; await esp(.4); ok("a 25 m no te ve", not z.sigue); Ti.pon_lluvia(true, "quieto"); Ti.lluvia = 1.0; z.p = Vector2(yo.p.x, yo.p.z - 13.0); z.sigue = false; z.para = false; z.vaga = 5.0; await esp(.2); var p0 := z.p; await esp(1.5); ok("quietos con la lluvia: no camina (%.2f m) ni te ve a 13 m; dice «%s»" % [z.p.distance_to(p0), h.hora_v[2]], z.p.distance_to(p0) < .25 and not z.sigue and h.hora_v[2] == "LLUVIA · QUIETOS")
	Ti.pon_lluvia(true, "agit"); Ti.lluvia = 1.0; z.p = Vector2(yo.p.x, yo.p.z - 26.0); z.sigue = false; await esp(.5); ok("alterados: te ve a 26 m", z.sigue); ok("suena la lluvia (%.0f dB)" % Ti.s_lluvia.volume_db, Ti.s_lluvia.playing); var q: Mundo.Cuarto = null
	for c in j.mundo.todos: if q == null and c.casa == 0: q = c
	if q: var a := Ti.s_lluvia.volume_db; j.ve(q.dentro.x, q.dentro.y, 0, -4, q.y0 + .5); await esp(1.5); ok("bajo techo se oye apagada (%.0f dB)" % Ti.s_lluvia.volume_db, Ti.s_lluvia.volume_db < a - 6.0)
	Ti.pon_lluvia(false); await esp(12.0); ok("deja de llover (%.2f) y el suelo sigue mojado (%.2f)" % [Ti.lluvia, Ti.moja], Ti.lluvia < .05 and Ti.moja > .5)
func parte11() -> void: # guardar y continuar
	prep(); Ti = j.tiempo; var G: Guardado = j.guardado; j.arg["sigue"] = "1"; G.borra(); G.activo = true; ok("sin partida no hay nada que leer", Guardado.lee(Guardado.ARCH).is_empty()); await j.cerca(Vector3(-57, 0, 68), 40.0); j.ve(-52, 73, 0, -2); await esp(.3)
	var m0: Cosas.Monton = j.cosas.cerca(yo.p, 2.0); ok("hay algo que recoger: «%s»" % j.letrero(), m0 != null and m0.n >= 0); j.usa(); await esp(.4); ok("lo recogió", not m0 in j.cosas.L); yo.pon("tela", 3); j.cosas.tira(yo, {"tela": 2}); yo.pon("tela", -2); await esp(.2); var l: Lugares.Lugar = null
	for c in j.lugares.celdas: for o in j.lugares.celdas[c]: if l == null and not o.va: l = o
	j.lugares.termina(yo, l); yo.hp = 61.0; yo.comida = 44.0; yo.bajas = 7; yo.dur["machete"] = 55.0; Ti.min_ = 1440.0 * 2 + 700.0; var v: Autos.Auto = A.L[3]; v.gas = .77; yo.cambia("rifle"); await esp(.6); var D: Dictionary = G.datos().duplicate(true); var t := Time.get_ticks_usec(); G.cuando = -9999; G.guarda(); print("   guardar tarda %.1f ms, pesa %d bytes" % [(Time.get_ticks_usec() - t) / 1000.0, FileAccess.get_file_as_bytes(Guardado.ARCH).size()]); ok("quedó guardada", not Guardado.lee(Guardado.ARCH).is_empty())
	await get_tree().create_timer(.8).timeout; G.guarda(); ok("y una de respaldo", not Guardado.lee(Guardado.ANTES).is_empty()); var f := FileAccess.open(Guardado.ARCH, FileAccess.WRITE); f.store_string("basura"); f.close(); ok("si el archivo se daña, no truena", Guardado.lee(Guardado.ARCH).is_empty())
	j.queue_free(); await get_tree().process_frame; await get_tree().process_frame; j = load("res://juego.tscn").instantiate(); j.set_meta("fijo", true); add_child(j); j.arg = {}; while not j.listo: await get_tree().process_frame
	yo = j.yo; h = j.hud; A = j.autos; await esp(.3); var E: Dictionary = j.guardado.datos(); ok("continúa de la copia de respaldo; dice «%s»" % h.toast.t, h.toast.t.begins_with("Día 3. Continúas"))
	for k in D: if not k in ["tiempo", "p", "comida", "agua", "energia", "suelo", "autos", "idos", "rumbo", "cy"]: igual_(k, D[k], E.get(k))
	ok("lugar, hora, hambre", Vector3(D.p[0], D.p[1], D.p[2]).distance_to(yo.p) < .5 and absf(j.tiempo.min_ - D.tiempo.min) < 3.0 and absf(yo.comida - 44.0) < 1.0); ok("lo que recogió no volvió", j.cosas.idos.has(m0.n) and not j.cosas.L.any(func(m): return m.n == m0.n)); ok("lo que dejó sigue ahí", E.suelo.any(func(s): return s[4].get("tela", 0) == 2)); ok("el vehículo con su gasolina", absf(A.L.filter(func(x): return x.k == D.autos[3][0])[0].gas - .77) < .01); ok("lo revisado no se repite", j.lugares.hechos.size() == 1); j.guardado.borra(); ok("empezar de nuevo borra todo", Guardado.lee(Guardado.ARCH).is_empty() and Guardado.lee(Guardado.ANTES).is_empty())
func igual_(k: String, a: Variant, b: Variant) -> void: # si no es igual, dice en qué
	if str(a) == str(b): return
	ok("   %s igual" % k, false)
	if a is Dictionary and b is Dictionary: for q in a: if str(a[q]) != str(b.get(q)): print("      ", q, ": guardó ", str(a[q]).left(300), "\n      ", q, ": cargó ", str(b.get(q)).left(300))
func parte12() -> void: # manejando a lo loco: cada vez que se queda parado contra algo, tiene por dónde salir
	prep(); var v: Autos.Auto = A.L[0]; await junto(v); A.sube(v); var c := carril(60.0); await pista(v, c[0], c[1], PI / 2); v.hp = 100.0; seed(int(j.arg.get("suerte", "7"))); var gas := 1.0; var vi := 0.0; var ult := v.p; var quieto := 0.0; var hist := ""; var veces := 0; var sin := 0
	for i in 2700:
		if i % 20 == 0: vi = randf_range(-1, 1) * (1.0 if randf() < .6 else .2); gas = 1.0 if randf() < .75 else -1.0; hist = (hist + ("+" if gas > 0 else "-")).right(16)
		v.hp = 100.0; yo.hp = 100.0; yo.inmune = 9.0; v.gas = 1.0; A.maneja(1.0 / 30, gas, vi); quieto = quieto + 1.0 / 30 if v.p.distance_to(ult) < .01 else 0.0; ult = v.p
		if absf(quieto - 1.5) < .017 or absf(quieto - 5.0) < .017:
			veces += 1; var s := [v.p, v.ry, v.v, v.vira, v.sube, v.ladea]; var mej := 0.0; var cual := ""; A.junta(v.p, 5.0); var hh := A.hunde(Vector2(v.p.x, v.p.z), v.ry, v.L * .5, v.W * .5 - .05)
			for g2 in [1.0, -1.0]: for w in [-1.0, 0.0, 1.0]:
				v.p = s[0]; v.ry = s[1]; v.v = 0.0; v.vira = 0.0
				for k in 60: A.maneja(1.0 / 30, g2, w)
				var d: float = v.p.distance_to(s[0]); if d > mej: mej = d; cual = "%s%+d" % ["adelante" if g2 > 0 else "reversa", int(w)]
			v.p = s[0]; v.ry = s[1]; v.v = s[2]; v.vira = s[3]; v.sube = s[4]; v.ladea = s[5]; A.nivela(v)
			if mej < 1.0: sin += 1
			print("parado %.1f s en %s ry %.2f v %.2f metido %.3f cajas %d pedal %s | mejor salida %s %.1f m" % [quieto, v.p, v.ry, v.v, hh, A.cerca_.size(), hist, cual, mej])
		if i % 300 == 0: await get_tree().process_frame
	ok("se quedó parado %d veces; sin salida %d" % [veces, sin], sin == 0)
func brillo_() -> String: # qué tan claro se ve el piso a la sombra, al frente
	for i in 2: await RenderingServer.frame_post_draw
	var im := get_viewport().get_texture().get_image(); im.convert(Image.FORMAT_RGB8); var s := Vector3.ZERO; var n := 0
	for y in range(250, 340, 6): for x in range(150, 250, 6): var c := im.get_pixel(x, y); s += Vector3(c.r, c.g, c.b); n += 1
	s /= n; return "%.3f %.3f %.3f" % [s.x, s.y, s.z]
func parte13() -> void: # la luz del cielo no debe cambiar por recalcularse (correr con mira=1)
	prep(); Ti = j.tiempo; get_viewport().disable_3d = false; await j.cerca(Vector3(-57, 0, 68), 40.0); j.ve(-57, 68, 20, -2); Ti.fijo = true; Ti.rayo_t = 99.0
	for k in 10: await RenderingServer.frame_post_draw
	print("   a las 8 recién cargado: ", await brillo_()); Ti.min_ = 720.0; Ti.t = 0.0
	for k in 14: print("   a las 12, cuadro %d: " % (k * 2), await brillo_())
	var a: Environment = j.amb; var f := a.fog_density; a.fog_enabled = false
	for k in 12: await RenderingServer.frame_post_draw
	print("   sin neblina: ", await brillo_()); a.fog_enabled = true; a.fog_density = f; a.fog_sky_affect = 0.0
	for k in 12: await RenderingServer.frame_post_draw
	print("   la neblina no toca el cielo: ", await brillo_()); ok("listo", true)
func parte14() -> void: # varias noches y linternas para escoger
	prep(); Ti = j.tiempo; await j.cerca(Vector3(-57, 0, 68), 40.0); j.ve(-57, 68, 20, -4); var V := [[[.35, .7, 1.0, .07, .12, 1.0], [12.0, 20.0]], [[.5, .7, 1.6, .09, .18, 1.5], [12.0, 20.0]], [[.7, .7, 2.4, .11, .26, 2.0], [12.0, 20.0]]]; print("   tono ", j.amb.tonemap_mode, " ", j.amb.tonemap_exposure, " ajuste ", j.amb.adjustment_enabled, " ", j.amb.adjustment_contrast, " ", j.amb.adjustment_brightness, " ", j.amb.adjustment_saturation)
	for z in 3: var q = j.zombies.crea(Vector2(-57, 68) + Vector2(-sin(deg_to_rad(20.0)), -cos(deg_to_rad(20.0))) * (5.0 + 4.0 * z) + Vector2(1.2 * (z - 1), 0)); q.quieto = false
	j.zombies.quietos = true
	for i in V.size(): Ti.noc = V[i][0]; Ti.lam = V[i][1]; Ti._pinta(true); await a_las(23.0); await foto("noche%d" % i); print("   ", i, " ", await brillo_())
	ok("listo", true)

func parte30() -> void: # lo mismo que el final de la 3, con varias suertes, para ver si es mala suerte o un atorón
	prep(); var v: Autos.Auto = A.L[0]; v.gas = 1.0; A.sube(v); var c := carril(60.0)
	for s in [7, 1, 2, 3, 4, 5, 6, 8, 9]:
		await pista(v, c[0], c[1], PI / 2); seed(s); var gas := 1.0; var vi := 0.0; var rec := 0.0; var ult := v.p; var quieto := 0.0; var mq := 0.0; var donde := Vector3.ZERO; v.v = 0.0
		for i in 2700:
			if i % 20 == 0: vi = randf_range(-1, 1) * (1.0 if randf() < .6 else .2); gas = 1.0 if randf() < .75 else -1.0
			v.hp = 100.0; yo.hp = 100.0; yo.inmune = 9.0; v.gas = 1.0; A.maneja(1.0 / 30, gas, vi); A.junta(v.p, 5.0); rec += v.p.distance_to(ult); quieto = quieto + 1.0 / 30 if v.p.distance_to(ult) < .01 else 0.0
			if quieto > mq: mq = quieto; donde = v.p
			ult = v.p
			if i % 300 == 0: await get_tree().process_frame
		print("   suerte %d: %.0f m, parado %.1f s en (%.0f, %.0f), salió desde (%.0f, %.0f)" % [s, rec, mq, donde.x, donde.z, c[0], c[1]])
