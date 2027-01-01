@tool
extends EditorPlugin
func _enter_tree() -> void: corre()
func busca(n: Node, t: String) -> Button:
	if n is Button and n.text == t: return n
	for c in n.get_children(true): var r := busca(c, t); if r: return r
	return null
func corre() -> void:
	await get_tree().create_timer(3).timeout; var ei := get_editor_interface(); ei.open_scene_from_path("res://calle.scn"); await get_tree().create_timer(2).timeout
	var r := ei.get_edited_scene_root(); print("escena ", r); var l: LightmapGI = r.get_node("LuzCalculada"); ei.get_selection().clear(); ei.get_selection().add_node(l); ei.edit_node(l); await get_tree().create_timer(1).timeout
	var b := busca(ei.get_base_control(), "Bake Lightmaps"); print("boton ", b, " datos ", l.light_data, " ", l.light_data.resource_path if l.light_data else ""); var t := Time.get_ticks_msec(); b.pressed.emit(); print("HORNO s ", (Time.get_ticks_msec() - t) / 1000.0)
	await get_tree().create_timer(2).timeout; ei.save_scene(); print("usuarios ", l.light_data.get_user_count(), " ", l.light_data.lightmap_textures); await get_tree().create_timer(1).timeout; get_tree().quit()
