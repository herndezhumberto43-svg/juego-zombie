extends SceneTree
func _init() -> void:
	ResourceLoader.add_resource_format_loader(load("res://pieza.gd").new()); Esqueleto.lee(); print("CLIPS ", " ".join(Esqueleto.clips.keys())); var z: Mesh = load("res://malla/p_z1.res"); print("ZOMBI ", z.get_meta("clips")); print("MOVS ", load("res://malla/movs.res").get_meta("capas"), " ", load("res://malla/movs.res").get_height()); quit()
