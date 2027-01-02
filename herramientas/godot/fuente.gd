extends SceneTree
# la fuente del parque de Nueva Aurora: quita los dos postes que quedaron dentro del agua y deja el choque redondo. Uso: --script res://taller/fuente.gd -- [guarda]
const C := Vector2(-2131, 1588.33); const R := 9.0
func _init() -> void:
	ResourceLoader.add_resource_format_loader(load("res://pieza.gd").new()); var Z: Dictionary = Pieza.dato("res://campo/sitios.dat"); var ce := floori((C.y + 3200.0) / 160.0) * 40 + floori((C.x + 3200.0) / 160.0); var c: PackedFloat32Array = Z.cajas[ce]; var q := PackedFloat32Array(); var P: Array[Vector2] = []
	for i in c.size() / 6:
		var m := Vector2(c[i * 6] + c[i * 6 + 1], c[i * 6 + 2] + c[i * 6 + 3]) * .5; var b := c.slice(i * 6, i * 6 + 6)
		if m.distance_to(C) < 10.5: print("caja ", m - C, " ", [b[1] - b[0], b[3] - b[2], b[4], b[5]]); if b[1] - b[0] < .5: P.append(m)
	print("postes dentro: ", P.map(func(p): return p - C)); var d := DirAccess.open("res://campo/z")
	for f in d.get_files():
		if not f.ends_with("_6_29.zm") and not f.ends_with("_13_59.zm"): continue
		var r := load("res://campo/z/" + f); var F: PackedVector3Array = r.get_faces(); var n := 0; var X := PackedStringArray(); var mn := 1e9; var mx := -1e9
		for t in F.size() / 3:
			if (F[t * 3] + F[t * 3 + 1] + F[t * 3 + 2]).y / 3.0 > 9.75 and Vector2(F[t * 3].x, F[t * 3].z).distance_to(C) < 10.5 and Vector2(F[t * 3 + 1].x, F[t * 3 + 1].z).distance_to(C) < 10.5: n += 1; X.append(str(t)); mx = maxf(mx, F[t * 3].y); continue
			for p in P: if Vector2(F[t * 3].x, F[t * 3].z).distance_to(p) < .4 and Vector2(F[t * 3 + 1].x, F[t * 3 + 1].z).distance_to(p) < .4 and Vector2(F[t * 3 + 2].x, F[t * 3 + 2].z).distance_to(p) < .4: n += 1; X.append(str(t)); mn = minf(mn, F[t * 3].y); mx = maxf(mx, F[t * 3].y)
		print(f, " ", r.get_class(), " tri ", F.size() / 3, " de los postes ", n, " ", [mn, mx])
		if n: print("QUITA ", f, " ", ",".join(X))
	if "guarda" in OS.get_cmdline_user_args():
		for i in c.size() / 6:
			var m := Vector2(c[i * 6] + c[i * 6 + 1], c[i * 6 + 2] + c[i * 6 + 3]) * .5; if m.distance_to(C) < 10.5 and (c[i * 6 + 1] - c[i * 6] < .5 or absf(c[i * 6 + 1] - c[i * 6] - 17.2) < .1): continue
			q.append_array(c.slice(i * 6, i * 6 + 6))
		for a: float in [15.0, 45.0, 75.0]: var h := Vector2(cos(deg_to_rad(a)), sin(deg_to_rad(a))) * (R + .1); q.append_array([C.x - h.x, C.x + h.x, C.y - h.y, C.y + h.y, 4.16, 2.18])
		Z.cajas[ce] = q; var w := FileAccess.open_compressed("res://campo/sitios.tmp", FileAccess.WRITE, FileAccess.COMPRESSION_ZSTD); w.store_var(Z); w.close(); DirAccess.rename_absolute("res://campo/sitios.tmp", "res://campo/sitios.dat"); print("guardado: ", c.size() / 6, " cajas → ", q.size() / 6)
	quit()
