class_name Mundo extends RefCounted
# Obstáculos como cajas giradas con piso y techo, en una cuadrícula: caminar, subirse, mirar y estorbar.
# Las balas del jugador usan además la superficie exacta (cuerpo "Tiros" de la escena).
const C := 4.0
class Caja:
	var c: Vector2; var h: Vector2; var u: Vector2; var v: Vector2; var y0 := 0.0; var y1 := 1.0; var s := 0
var cajas: Array[Caja] = []; var cubos := {}; var lim := Rect2(-1e5, -1e5, 2e5, 2e5); var suelo := Callable(); var sello := 0; var normal := Vector3.UP; var dio: Caja = null
func agrega(x: float, z: float, hx: float, hz: float, giro: float, y0: float, y1: float) -> Caja:
	var k := Caja.new(); k.c = Vector2(x, z); k.h = Vector2(hx, hz); k.u = Vector2(cos(giro), -sin(giro)); k.v = Vector2(sin(giro), cos(giro)); k.y0 = y0; k.y1 = y1; cajas.append(k)
	var e := Vector2(absf(k.u.x) * hx + absf(k.v.x) * hz, absf(k.u.y) * hx + absf(k.v.y) * hz) + Vector2(1, 1)
	for a in range(floori((x - e.x) / C), floori((x + e.x) / C) + 1):
		for b in range(floori((z - e.y) / C), floori((z + e.y) / C) + 1):
			var q := Vector2i(a, b)
			if not cubos.has(q): var L: Array[Caja] = []; cubos[q] = L
			cubos[q].append(k)
	return k
func quita(k: Caja) -> void: cajas.erase(k); for q in cubos: cubos[q].erase(k)
func cerca(p: Vector2) -> Array: return cubos.get(Vector2i(floori(p.x / C), floori(p.y / C)), [])
func base(p: Vector2) -> float: return suelo.call(p) if suelo.is_valid() else 0.0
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
	var m := base(p)
	for k: Caja in cerca(p): if k.y1 <= y and k.y1 > m: var d := p - k.c; if absf(d.dot(k.u)) < k.h.x + .05 and absf(d.dot(k.v)) < k.h.y + .05: m = k.y1
	return m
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
			if k.s == sello: continue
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
