extends SceneTree
func _init() -> void:
	for f in OS.get_cmdline_user_args(): print("REVISA ", f); load("res://" + f)
	quit()
