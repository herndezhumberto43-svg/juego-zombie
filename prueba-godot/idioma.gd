class_name Idioma
# El juego está escrito en español. En inglés cada texto se cambia al mostrarse con el diccionario idioma.dat (el mismo del juego original más lo nuevo de aquí).
# {} = la parte que cambia (un número, un nombre). Lo arma taller/idioma.mjs.
static var en := false; static var E := {}; static var P := []; static var hecho := {}; static var min_ := {}; static var memo := {}; static var faltan := {}; static var num: RegEx; static var let: RegEx
const SEP := [" · ", " — ", " – ", ": ", " | ", ". ", " / ", ", ", "; ", " + "]
static func de_la_tablet() -> String: return "es" if OS.get_locale_language() == "es" else "en"
static func pon(k: String) -> void:
	en = k == "en"; memo.clear(); if not en or E.size(): return
	var d: Dictionary = JSON.parse_string(Pieza.bytes("res://idioma.dat").get_string_from_utf8()); E = d.e; P = d.p; num = RegEx.create_from_string("-?\\d+(?:[.,]\\d+)*"); let = RegEx.create_from_string("[A-Za-zÁÉÍÓÚáéíóúÑñ]")
	for v: String in E.values(): hecho[v] = true
	for k_: String in E: if not min_.has(k_.to_lower()): min_[k_.to_lower()] = k_ # para los títulos en mayúsculas
static func t(s: String, n := 0) -> String:
	if not en or s == "": return s
	if memo.has(s): return memo[s]
	if hecho.has(s): return s
	var b := s.strip_edges(); var r := s
	if b != "" and let.search(b):
		var v := _busca(b, n)
		if v == "" and b == b.to_upper(): v = E[min_[b.to_lower()]] if min_.has(b.to_lower()) else _busca(b[0] + b.substr(1).to_lower(), n); if v == "": v = _busca(b.to_lower(), n)
		if v != "" and b == b.to_upper(): v = v.to_upper()
		if v == "" and b[0] != b[0].to_lower(): v = _busca(b[0].to_lower() + b.substr(1), n); if v != "": v = v[0].to_upper() + v.substr(1)
		if v == "" and min_.has(b.to_lower()): v = E[min_[b.to_lower()]]; v = v[0].to_lower() + v.substr(1)
		if v != "":
			if b[0] != b[0].to_lower() or b[0] in "¿¡": v = v[0].to_upper() + v.substr(1)
			r = s.replace(b, v)
		elif n == 0: faltan[s] = true
	if memo.size() > 6000: memo.clear()
	memo[s] = r; return r
static func _llena(v: String, L: Array) -> String:
	var r := ""; var i := 0; var k := 0
	while true:
		var a := v.find("{", i); if a < 0: return r + v.substr(i)
		var c := v.find("}", a); var q := v.substr(a + 1, c - a - 1); var m := int(q) - 1 if q != "" else k; if q == "": k += 1
		r += v.substr(i, a - i) + (t(L[m], 1) if m < L.size() else ""); i = c + 1
	return r
static func _casa(L: Array, s: String) -> Array: # ¿el texto tiene esta forma? devuelve las partes que cambian
	if not s.begins_with(L[0]) or not s.ends_with(L[-1]): return []
	var i: int = L[0].length(); var r := []; var u := L.size() - 1; var f: int = s.length() - L[u].length()
	for k in range(1, u):
		var a := s.find(L[k], i + 1) if L[k] != "" else i + 1; if a < 0 or a >= f: return []
		r.append(s.substr(i, a - i)); i = a + (L[k] as String).length()
	if f <= i: return []
	r.append(s.substr(i, f - i)); return r
static func _busca(s: String, n: int) -> String:
	if E.has(s): return E[s]
	if "\n" in s: # cada renglón por su lado
		var A := PackedStringArray(); for x in s.split("\n"): A.append(t(x, n + 1))
		var v := "\n".join(A); return v if v != s else ""
	if s.ends_with(".") and E.has(s.trim_suffix(".")): return E[s.trim_suffix(".")] + "."
	if n < 3 and s.ends_with(")"): # avance al final: "Elimina zombies (0/5)"
		var a := s.rfind(" ("); if a > 0 and "/" in s.substr(a) and not let.search(s.substr(a)): var q := s.left(a); var v := t(q, n + 1); if v != q: return v + s.substr(a)
	var N := []; var k := ""; var i := 0
	for m in num.search_all(s): N.append(m.get_string()); k += s.substr(i, m.get_start() - i) + "{}"; i = m.get_end()
	if N.size(): k += s.substr(i); if E.has(k): return _llena(E[k], N)
	if n >= 3: return ""
	for q: Array in P:
		if q[2] < 6: break
		var c := _casa(q[0], s); if c.size(): return _llena(q[1], c)
	if s.ends_with("\""): # lo que alguien dice: Raúl: "Gracias."
		var a := s.find(": \""); if a > 0: var q := s.substr(a + 3, s.length() - a - 4); var v := t(q, n + 1); if v != q: return t(s.left(a), n + 1) + ": \"" + v + "\""
	for p: String in SEP: # frases unidas: "Pistola · 12 balas", "Bruno: ¡Corre!"
		if not p in s: continue
		var A := s.split(p); var B := PackedStringArray(); for x in A: B.append(t(x, n + 1))
		if A != B: return p.join(B)
	if s.ends_with(".") and not s.ends_with(".."): var v := _busca(s.trim_suffix("."), n); if v != "": return v + "."
	if s.ends_with("…"): var a := s.trim_suffix("…"); var v := t(a, n + 1); if v != a: return v + "…"
	if s.ends_with(")"): # paréntesis al final: "2 tornillos (tienes 0)"
		var a := s.rfind(" ("); if a > 0: var x := s.left(a); var y := s.substr(a + 1); var tx := t(x, n + 1); var ty := "(%s)" % t(y.substr(1, y.length() - 2), n + 1); if tx != x or ty != y: return tx + " " + ty
	for q: Array in P:
		if q[2] >= 6: continue
		var c := _casa(q[0], s); if c.size() and c.all(_sirve): return _llena(q[1], c)
	return ""
static func _sirve(x: String) -> bool: return x.count(" ") < 3 and (let.search(x) == null or x[0] != x[0].to_lower() or t(x, 2) != x) # una parte que se quedaría en español no se acepta
