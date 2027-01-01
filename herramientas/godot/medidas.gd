extends SceneTree
# tamaño real de cada modelo tal como queda puesto en la ciudad (ancho × alto × largo, en metros)
func _init() -> void:
	var d := Ciudad.lee(); var ids: Array = Array(d.ids); var mt: PackedFloat32Array = PackedFloat32Array(d.mt); var mi: Array = Array(d.mi); var n := mt.size() / mi.size(); print("por modelo ", n); var S := {}
	var nombres := {}; for q in JSON.parse_string(FileAccess.get_file_as_string("/home/user/juego-zombie/realista/taller/rl/conf.json")): nombres[q.id] = q.nombre
	for i in mi.size():
		var o := i * n; var x := Vector3(mt[o], mt[o + 1], mt[o + 2]).length(); var y := Vector3(mt[o + 3], mt[o + 4], mt[o + 5]).length(); var z := Vector3(mt[o + 6], mt[o + 7], mt[o + 8]).length(); var nom: String = ids[int(mi[i])]
		if not S.has(nom): S[nom] = [0, Vector3(1e9, 1e9, 1e9), Vector3.ZERO]
		var e := Vector3(x, y, z); S[nom] = [S[nom][0] + 1, S[nom][1].min(e), S[nom][2].max(e)]
	var K := S.keys(); K.sort()
	for k: String in K:
		var m: Mesh = null
		for l in "abc": if m == null and ResourceLoader.exists("res://malla/c/%s%s.res" % [k, l]): m = load("res://malla/c/%s%s.res" % [k, l])
		if m == null: print(k, " sin malla"); continue
		var t := m.get_aabb().size; var a: Vector3 = t * S[k][1]; var b: Vector3 = t * S[k][2]; print("%-9s %-34s x%-4d %.2f × %.2f × %.2f%s" % [k, nombres.get(k.split("_")[0], ""), S[k][0], a.x, a.y, a.z, "" if a.is_equal_approx(b) else "  …  %.2f × %.2f × %.2f" % [b.x, b.y, b.z]])
	quit()
