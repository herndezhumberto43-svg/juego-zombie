extends SceneTree
# guarda recursos sin comprimir en otra carpeta, para medir. Uso: desinfla.gd destino archivo...
func _init() -> void:
	var a := OS.get_cmdline_user_args(); var de := a[0]
	for f in a.slice(1): print(f, " ", ResourceSaver.save(load(f), de + f.get_file(), 0))
	quit()
