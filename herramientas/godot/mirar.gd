extends SceneTree
func tri(x: Mesh) -> int:
	var t := 0
	for q in x.get_surface_count(): t += x.surface_get_array_index_len(q) / 3
	return t
func _init() -> void:
	ResourceLoader.add_resource_format_loader(Pieza.new()); var d := Ciudad.lee(); print("IDS ", " ".join(d.ids)); print(d.keys()); var mt: PackedFloat32Array = d.mt; var n := {}
	for i: int in d.mi.size():
		var x := mt[i * 12 + 9]; var z := mt[i * 12 + 11]; if maxf(absf(x + 60), absf(z - 60)) < 47: print("  ", d.ids[d.mi[i]], " ", Vector3(x, mt[i * 12 + 10], z))
	for f in d.fuegos: if maxf(absf(f[0] + 60), absf(f[2] - 60)) < 47: print("fuego ", f)
	for a in d.arboles: if maxf(absf(a[0] + 60), absf(a[1] - 60)) < 47 if a is Array else false: print("arbol ", a)
	print("arb0 ", d.arboles[0], " ", d.arboles.size()); var c: PackedFloat32Array = d.cajas; var k := 0
	for i in range(0, c.size(), 6): if c[i] > -107 and c[i + 1] < -13 and c[i + 2] > 13 and c[i + 3] < 107: k += 1; print("caja ", [c[i], c[i + 1], c[i + 2], c[i + 3], c[i + 4], c[i + 5]])
	for s in d.revisa: if maxf(absf(s.x + 60), absf(s.z - 60)) < 47: print("revisa ", s)
	for s in ["o01", "o02", "o03", "o04", "o05", "o06", "o07", "o08", "o09", "o10", "o11", "o15", "o17", "o24", "o33", "o35", "e24"]:
		var m: Mesh = load("res://malla/c/%sc.res" % s) if ResourceLoader.exists("res://malla/c/%sc.res" % s) else null; if m == null: print(s, " no está"); continue
		var ma := load("res://malla/c/%sa.res" % s) as Mesh; var mb := load("res://malla/c/%sb.res" % s) as Mesh; 
		print(s, " ", m.get_aabb(), " tri ", tri(ma), "/", tri(mb), "/", tri(m), " sup ", ma.get_surface_count(), " en ids ", d.ids.has(s))
	quit()
