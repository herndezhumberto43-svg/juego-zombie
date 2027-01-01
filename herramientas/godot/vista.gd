extends Node
# fotos de los paneles con datos de ejemplo (solo para revisar el acomodo)
func _ready() -> void:
	var j = load("res://juego.tscn").instantiate(); add_child(j)
	while not j.listo: await get_tree().process_frame
	j.ui.resultado([{"n": 25, "fps": 60.0, "peor": 54.2, "gpu": 9.31}, {"n": 50, "fps": 58.4, "peor": 47.0, "gpu": 12.02}, {"n": 100, "fps": 41.3, "peor": 29.8, "gpu": 20.47}, {"n": 150, "fps": 27.1, "peor": 9.4, "gpu": 31.6}], j); await foto("r1"); j.ui.cierra_algo(); await get_tree().create_timer(.4).timeout; j.ui.anima(j.ui.credi, true); await foto("r2"); get_tree().quit()
func foto(n: String) -> void: await get_tree().create_timer(.8).timeout; await RenderingServer.frame_post_draw; get_viewport().get_texture().get_image().save_png("/ruta/al/taller/%s.png" % n)
