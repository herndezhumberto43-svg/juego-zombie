extends SceneTree
func _init() -> void:
	ResourceLoader.add_resource_format_loader(load("res://pieza.gd").new()); var c: ShaderMaterial = load("res://mat/c_mundo.res"); for k in ["tc", "tn", "ruido"]: print(k, " ", c.get_shader_parameter(k), " ", c.get_shader_parameter(k).get_layers() if c.get_shader_parameter(k) is TextureLayered else "")
	quit()
