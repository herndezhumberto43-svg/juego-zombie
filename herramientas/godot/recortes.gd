extends SceneTree
# El motor 4.8 (modo móvil) a veces pinta de negro lo que usa "alpha scissor". Aquí se deja sin él:
# lo que casi no tiene huecos pasa a sólido y el resto usa un sombreado que descarta los huecos.
func _init() -> void:
	var s := 0; var r := 0
	for f in DirAccess.get_files_at("res://mat"):
		if not f.ends_with(".res"): continue
		var m = load("res://mat/" + f)
		if not m is StandardMaterial3D or m.transparency != BaseMaterial3D.TRANSPARENCY_ALPHA_SCISSOR: continue
		if f[0] == "v" or f == "o34_1.res": m.transparency = BaseMaterial3D.TRANSPARENCY_DISABLED; m.cull_mode = BaseMaterial3D.CULL_BACK; s += 1
		else: print("N queda ", f, " ", m.albedo_texture.resource_path if m.albedo_texture else ""); r += 1; continue
		ResourceSaver.save(m, "res://mat/" + f, ResourceSaver.FLAG_COMPRESS)
	print("N sólidos ", s, " quedan ", r); quit()
