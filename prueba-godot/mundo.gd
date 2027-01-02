class_name Mundo extends RefCounted
# Obstáculos como cajas giradas con piso y techo, en una cuadrícula: caminar, subirse, mirar y estorbar.
# Las balas del jugador usan además la superficie exacta (los cuerpos que Ciudad pone cerca de ti).
const C := 4.0
class Caja:
	var c: Vector2; var h: Vector2; var u: Vector2; var v: Vector2; var y0 := 0.0; var y1 := 1.0; var s := 0; var tronco := false; var reja := false # reja: estorba al caminar, pero se ve y se dispara a través
var n_cajas := 0; var cubos := {}; var lim := Rect2(-1e5, -1e5, 2e5, 2e5); var suelo := Callable(); var sello := 0; var normal := Vector3.UP; var dio: Caja = null; var afuera: Afuera = null; var tunel: Alcantarilla = null; var filtro := false # filtro: el rayo solo mira troncos
func agrega(x: float, z: float, hx: float, hz: float, giro: float, y0: float, y1: float) -> Caja:
	var k := Caja.new(); k.c = Vector2(x, z); k.h = Vector2(hx, hz); k.u = Vector2(cos(giro), -sin(giro)); k.v = Vector2(sin(giro), cos(giro)); k.y0 = y0; k.y1 = y1; n_cajas += 1; var e := Vector2(absf(k.u.x) * hx + absf(k.v.x) * hz, absf(k.u.y) * hx + absf(k.v.y) * hz) + Vector2(1, 1)
	for a in range(floori((x - e.x) / C), floori((x + e.x) / C) + 1):
		for b in range(floori((z - e.y) / C), floori((z + e.y) / C) + 1):
			var q := Vector2i(a, b)
			if not cubos.has(q): var L: Array[Caja] = []; cubos[q] = L
			cubos[q].append(k)
	return k
func quita(k: Caja) -> void:
	var e := Vector2(absf(k.u.x) * k.h.x + absf(k.v.x) * k.h.y, absf(k.u.y) * k.h.x + absf(k.v.y) * k.h.y) + Vector2(1, 1); n_cajas -= 1
	for a in range(floori((k.c.x - e.x) / C), floori((k.c.x + e.x) / C) + 1):
		for b in range(floori((k.c.y - e.y) / C), floori((k.c.y + e.y) / C) + 1):
			var q := Vector2i(a, b); if not cubos.has(q): continue
			cubos[q].erase(k); if cubos[q].is_empty(): cubos.erase(q)
func cerca(p: Vector2) -> Array: return cubos.get(Vector2i(floori(p.x / C), floori(p.y / C)), [])
func base(p: Vector2, y := 1e9) -> float: return suelo.call(p, y) if suelo.is_valid() else 0.0
# ---------------------------------------------------------------- el campo
static func es_ciudad(p: Vector2) -> bool: return maxf(absf(p.x), absf(p.y)) < Afuera.BORDE
func mojado(p: Vector3) -> bool: return afuera != null and p.y < Afuera.AGUA - .1 and p.y > Alcantarilla.HONDO and not es_ciudad(Vector2(p.x, p.z)) # dentro del agua
func incl(p: Vector2, y: float) -> Basis: # cómo está inclinado el suelo
	if afuera == null or y < Alcantarilla.HONDO or es_ciudad(p) or absf(y - afuera.alto(p, y + .5)) > .1: return Basis()
	var n := afuera.normal(p, y + .5); var x := (Vector3.RIGHT - n * n.x).normalized(); return Basis(x, n, x.cross(n))
func tierra(o: Vector3, d: Vector3, mx: float) -> float: # hasta dónde llega un rayo antes de dar contra una loma
	if afuera == null: return mx
	var t := 0.0
	for i in 70:
		var q := o + d * t; var a := q.y - base(Vector2(q.x, q.z), q.y + .3)
		if a < .02: return maxf(t, 0.0)
		t += maxf(a * .7, .12); if t >= mx: return mx
	return mx
# ---------------------------------------------------------------- la ciudad: banquetas, losas, escaleras y cuartos
const MITAD := 360.0; const CUADRA := 120.0; const CALLE := 9.0; const BANQUETA := 13.0 # mitad de la ciudad, medida de una cuadra, medio ancho de calle y hasta dónde llega la banqueta
const F1 := 4.6; const LARGO := 7.4; const ANCHO := 1.6 # escalera de los edificios
class Cuarto:
	var i := 0; var x0 := 0.0; var x1 := 0.0; var z0 := 0.0; var z1 := 0.0; var y0 := 0.0; var y1 := 3.0; var tipo := ""; var casa := -1; var fuera := Vector2.ZERO; var dentro := Vector2.ZERO; var abajo: Cuarto = null; var pie := Vector2.ZERO; var cima := Vector2.ZERO
var losas := PackedByteArray(); var rampas := {}; var cuartos := {}; var todos: Array[Cuarto] = []
func ciudad(d: Dictionary) -> void:
	losas = d.pisos; suelo = calle; var abajo := {}
	for c in d.cuartos:
		var q := Cuarto.new(); q.i = todos.size(); q.x0 = c.x0; q.x1 = c.x1; q.z0 = c.z0; q.z1 = c.z1; q.y0 = c.y0; q.y1 = c.h; q.tipo = c.tipo; q.casa = int(c.bld)
		if c.puerta: q.fuera = Vector2(c.puerta.out.x, c.puerta.out.z); q.dentro = Vector2(c.puerta.in.x, c.puerta.in.z); if q.casa >= 0: abajo[q.casa] = q
		if c.escalera: q.pie = Vector2(c.escalera.a.x, c.escalera.a.z); q.cima = Vector2(c.escalera.b.x, c.escalera.b.z)
		_cuarto(q)
	for q in todos: if q.pie != Vector2.ZERO: q.abajo = abajo.get(q.casa)
	for e in d.edificios: # rampa de cada escalera, en las medidas del edificio
		if not e.escalerilla: continue
		var x0: float = -e.W * .5 + 1.3; var z0: float = -e.D * .5 + .3; var r := {"c": Vector2(e.x, e.z), "cs": cos(e.ry), "sn": sin(e.ry), "x0": x0, "z0": z0}; var m: Vector2 = Vector2(x0 + LARGO * .5, z0 + ANCHO * .5); var w: Vector2 = Vector2(m.x * r.cs + m.y * r.sn, -m.x * r.sn + m.y * r.cs) + r.c
		for a in range(floori((w.x - 5.0) / C), floori((w.x + 5.0) / C) + 1):
			for b in range(floori((w.y - 5.0) / C), floori((w.y + 5.0) / C) + 1): rampas[Vector2i(a, b)] = r
func _cuarto(q: Cuarto) -> void:
	todos.append(q)
	for a in range(floori(q.x0 / C), floori(q.x1 / C) + 1):
		for b in range(floori(q.z0 / C), floori(q.z1 / C) + 1):
			var k := Vector2i(a, b); if not cuartos.has(k): cuartos[k] = []
			cuartos[k].append(q)
func campo(a: Afuera) -> void: # los cuartos del campo
	afuera = a
	for c in a.Z.dat.cuartos:
		var q := Cuarto.new(); q.i = todos.size(); q.x0 = c.x0; q.x1 = c.x1; q.z0 = c.z0; q.z1 = c.z1; q.y0 = c.y0; q.y1 = c.h; q.tipo = c.tipo; q.casa = 1000 + int(c.i)
		if c.puerta: q.fuera = Vector2(c.puerta.out.x, c.puerta.out.z); q.dentro = Vector2(c.puerta.in.x, c.puerta.in.z)
		_cuarto(q)
func calle(p: Vector2, y := 1e9) -> float: # banqueta, o la losa que se ve (interiores, explanadas)
	if y < Alcantarilla.HONDO and tunel: return tunel.base(p)
	if afuera and not es_ciudad(p): return afuera.alto(p, y)
	var dx := absf(fposmod(p.x + MITAD + CUADRA * .5, CUADRA) - CUADRA * .5); var dz := absf(fposmod(p.y + MITAD + CUADRA * .5, CUADRA) - CUADRA * .5); var h := 0.0
	if (dx > CALLE and dx < BANQUETA and dz > CALLE) or (dz > CALLE and dz < BANQUETA and dx > CALLE): if maxf(absf(p.x), absf(p.y)) < MITAD + BANQUETA: h = .18
	var i := roundi((p.x + 384.0) * 4.0 - .5); var k := roundi((p.y + 384.0) * 4.0 - .5)
	return maxf(h, losas[k * 3072 + i] / 500.0) if i >= 0 and k >= 0 and i < 3072 and k < 3072 and losas.size() else h
func rampa(p: Vector2, y: float) -> float: # altura del escalón bajo p si se alcanza desde y; -1 si no hay
	var r = rampas.get(Vector2i(floori(p.x / C), floori(p.y / C))); if r == null: return -1.0
	var d: Vector2 = p - r.c; var x: float = d.x * r.cs - d.y * r.sn - r.x0; var z: float = d.x * r.sn + d.y * r.cs - r.z0
	if x < 0.0 or x > LARGO or z < 0.0 or z > ANCHO: return -1.0
	var h := minf(1.0, x / (LARGO - .6)) * F1; return h if h <= y + .12 else -1.0
func cuarto(p: Vector2, y := 0.0) -> Cuarto: # en qué cuarto está (null = afuera)
	for q: Cuarto in cuartos.get(Vector2i(floori(p.x / C), floori(p.y / C)), []): if p.x > q.x0 and p.x < q.x1 and p.y > q.z0 and p.y < q.z1 and y >= q.y0 - .6 and y < q.y1 - .3: return q
	return null
# saca un punto de adentro de las cajas; lo que queda más bajo que "paso" se sube caminando
func empuja(p: Vector2, r: float, y := 0.0, paso := .05, alto := 1.7) -> Vector2:
	for k: Caja in cerca(p):
		if k.y1 <= y + paso or k.y0 >= y + alto: continue
		var d := p - k.c; var x := d.dot(k.u); var z := d.dot(k.v); var ex := k.h.x + r - absf(x); var ez := k.h.y + r - absf(z)
		if ex > 0 and ez > 0:
			var qx := absf(x) - k.h.x; var qz := absf(z) - k.h.y
			if qx > 0 and qz > 0: # esquina redonda
				var l := Vector2(qx, qz).length(); if l >= r: continue
				var e := (r - l) / maxf(l, .001); p += k.u * signf(x) * qx * e + k.v * signf(z) * qz * e
			elif ex < ez: p += k.u * signf(x) * ex
			else: p += k.v * signf(z) * ez
	return p.clamp(lim.position, lim.end)
# altura donde se pisa: el suelo o lo más alto que haya debajo de y
func piso(p: Vector2, y: float) -> float:
	var m := base(p, y)
	for k: Caja in cerca(p): if k.y1 <= y and k.y1 > m: var d := p - k.c; if absf(d.dot(k.u)) < k.h.x + .05 and absf(d.dot(k.v)) < k.h.y + .05: m = k.y1
	return m if rampas.is_empty() or y < Alcantarilla.HONDO else maxf(m, rampa(p, y))
func dentro(p: Vector3, r := .12) -> bool:
	var q := Vector2(p.x, p.z)
	for k: Caja in cerca(q): if p.y < k.y1 and p.y > k.y0: var d := q - k.c; if absf(d.dot(k.u)) < k.h.x + r and absf(d.dot(k.v)) < k.h.y + r: return true
	return false
# distancia hasta la primera caja (o mx). Recorre la cuadrícula en línea recta
func rayo(o: Vector3, d: Vector3, mx: float) -> float:
	sello += 1; dio = null; var best := mx; var a := Vector2(o.x, o.z); var dd := Vector2(d.x, d.z); var q := Vector2i(floori(a.x / C), floori(a.y / C)); var sx := 1 if dd.x > 0 else -1; var sz := 1 if dd.y > 0 else -1
	var ix := absf(1.0 / dd.x) if absf(dd.x) > 1e-7 else 1e18; var iz := absf(1.0 / dd.y) if absf(dd.y) > 1e-7 else 1e18; var tx := (((q.x + (1 if sx > 0 else 0)) * C - a.x) * sx) * ix if ix < 1e17 else 1e18; var tz := (((q.y + (1 if sz > 0 else 0)) * C - a.y) * sz) * iz if iz < 1e17 else 1e18; var t := 0.0
	while t < best:
		for k: Caja in cubos.get(q, []):
			if k.s == sello or k.reja or (filtro and not k.tronco): continue
			k.s = sello; var e := a - k.c; var h := _caja(k, Vector3(e.dot(k.u), o.y, e.dot(k.v)), Vector3(dd.dot(k.u), d.y, dd.dot(k.v)), best)
			if h < best: best = h; dio = k; normal = Vector3(k.u.x * _n.x + k.v.x * _n.z, _n.y, k.u.y * _n.x + k.v.y * _n.z)
		if tx < tz: t = tx; tx += C * ix; q.x += sx
		else: t = tz; tz += C * iz; q.y += sz
		if t > 1e17: break
	return best
var _n := Vector3.ZERO
func _caja(k: Caja, o: Vector3, d: Vector3, mx: float) -> float:
	var lo := Vector3(-k.h.x, k.y0, -k.h.y); var hi := Vector3(k.h.x, k.y1, k.h.y); var t0 := 0.0; var t1 := mx; var n := Vector3.ZERO
	for i in 3:
		if absf(d[i]) < 1e-8:
			if o[i] < lo[i] or o[i] > hi[i]: return 1e18
			continue
		var s := 1.0 / d[i]; var a := (lo[i] - o[i]) * s; var b := (hi[i] - o[i]) * s; var g := -1.0
		if a > b: var c := a; a = b; b = c; g = 1.0
		if a > t0: t0 = a; n = Vector3.ZERO; n[i] = g
		t1 = minf(t1, b); if t0 > t1: return 1e18
	if n == Vector3.ZERO: return 1e18 # salió de adentro: no cuenta
	_n = n; return t0
func libre(a: Vector3, b: Vector3) -> bool: var d := b - a; var l := d.length(); return l < .01 or rayo(a, d / l, l) >= l - .01
