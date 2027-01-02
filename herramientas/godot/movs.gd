extends SceneTree
# después: ver_movs.gd saca las hojas y herramientas/godot/movs_zm.py arma malla/movs.zm
# junta las animaciones de todos los personajes en una sola textura por capas
func _init() -> void:
	var ids := ["p_m", "p_z1", "p_z2", "p_z3", "p_z4", "p_z5", "p_z7"]; var ims: Array[Image] = []; var alto := 0; var capas := {}
	for id in ids: var t: Texture2D = load("res://taller/mov/%s_mov.res" % id); ims.append(t.get_image()); alto = maxi(alto, t.get_height())
	for i in ims.size(): var g := Image.create_empty(360, alto, false, Image.FORMAT_RGBAH); g.blit_rect(ims[i], Rect2i(Vector2i.ZERO, ims[i].get_size()), Vector2i.ZERO); ims[i] = g; capas[ids[i]] = i
	var a := Texture2DArray.new(); a.create_from_images(ims); a.set_meta("capas", capas); print("MOVS ", ResourceSaver.save(a, "res://taller/movs.res", ResourceSaver.FLAG_COMPRESS), " ", capas, " ", alto)
	for id in ids:
		var m: ArrayMesh = load("res://malla/%s.res" % id)
		for s in m.get_surface_count(): var q: ShaderMaterial = m.surface_get_material(s); q.set_shader_parameter("mov", null); q.shader = q.shader; print("MOVS ", q.resource_path, " ", ResourceSaver.save(q, q.resource_path, ResourceSaver.FLAG_COMPRESS))
	quit()
