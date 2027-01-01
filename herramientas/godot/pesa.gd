extends SceneTree
# triángulos de cada modelo por nivel, y cuáles suman más en un lugar: donde=x,z mira=grados
func _init() -> void:
	var d := Ciudad.lee(); var T := {}; var P := Vector2(-118, 20); var g := 0.0
	for a in OS.get_cmdline_user_args(): if a.begins_with("donde="): var q := a.split("=")[1].split(","); P = Vector2(float(q[0]), float(q[1])); g = deg_to_rad(float(q[2]))
	for k: String in d.ids:
		T[k] = []
		for l in "abc":
			var m: Mesh = load("res://malla/c/%s%s.res" % [k, l]) if ResourceLoader.exists("res://malla/c/%s%s.res" % [k, l]) else null; var n := 0
			if m:
				for s in m.get_surface_count(): n += m.surface_get_array_index_len(s) / 3 if m.surface_get_array_index_len(s) else m.surface_get_array_len(s) / 3
			T[k].append([n, m.get_surface_count() if m else 0])
	var S := {}; var mt: PackedFloat32Array = d.mt; var F := Vector2(-sin(g), -cos(g))
	for i in d.mi.size():
		var p := Vector2(mt[i * 12 + 9], mt[i * 12 + 11]); var v := p - P; var r := v.length(); if r > (minf(d.mm[i], 150.0) if d.mm[i] > 0 else 120.0) or d.mb[i] >= 0: continue
		if v.normalized().dot(F) < .6 and r > 8: continue
		var k: String = d.ids[d.mi[i]]; var gr := 1.0
		var l := 0 if r < 6 * gr else 1 if r < 20 * gr else 2; var e := k + "abc"[l]; if not S.has(e): S[e] = [0, 0, 0]
		S[e][0] += 1; S[e][1] += T[k][l][0]; S[e][2] += T[k][l][1]
	var K := S.keys(); K.sort_custom(func(a, b): return S[a][1] > S[b][1]); var tot := 0; var td := 0
	for e in K: tot += S[e][1]; td += S[e][2]
	print("total ", tot, " dibujos ", td); for e in K.slice(0, 26): print(e, " ", S[e])
	var ks := T.keys(); ks.sort(); print(ks.map(func(k): return "%s %s" % [k, T[k].map(func(x): return x[0])])); quit()
