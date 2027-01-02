extends SceneTree
# la app como la abre una persona, sin parámetros: primera vez, jugar, partida nueva, recuperar el respaldo y volver a abrir. Usa XDG_DATA_HOME con una carpeta vacía
var mal := 0
func ok(t: String, c: bool) -> void: print("BIEN  " if c else "MAL   ", t); mal += 0 if c else 1
func _initialize() -> void: root.set_meta("x", 1); change_scene_to_file("res://juego.tscn"); corre()
func lista() -> Node3D:
	while current_scene == null or not "listo" in current_scene or not current_scene.listo: await process_frame
	await create_timer(.6).timeout; return current_scene
func otra(id: int) -> Node3D: # espera a que la escena vieja se vaya y la nueva esté lista
	while is_instance_id_valid(id): await process_frame
	return await lista()
func pica(j: Node3D, t: String) -> void:
	for b in j.hud.botones: if b.texto == t and b.is_visible_in_tree():
		var p: Vector2 = b.get_global_rect().get_center(); for si in [true, false]: var e := InputEventScreenTouch.new(); e.position = p; e.pressed = si; root.push_input(e, true); await process_frame
		await create_timer(.5).timeout; return
	ok("botón " + t, false)
func mide(t: String) -> void: print("   %s: %.0f MB, %d objetos, %d recursos, %d nodos sueltos" % [t, Performance.get_monitor(Performance.MEMORY_STATIC) / 1e6, Performance.get_monitor(Performance.OBJECT_COUNT), Performance.get_monitor(Performance.OBJECT_RESOURCE_COUNT), Performance.get_monitor(Performance.OBJECT_ORPHAN_NODE_COUNT)])
func corre() -> void:
	var j := await lista(); ok("primera vez: portada con Jugar", j.hud.portada.abierta and not j.guardado.hay); mide("primera"); var sx: String = j.yo.sexo; await pica(j, "Mujer"); ok("mujer", j.yo.sexo != sx); await pica(j, "Jugar"); await create_timer(1.5).timeout
	ok("jugando", not j.hud.portada.abierta and not j.pausado); j.pon_zombis(0); j.yo.inmune = 1e9; j.yo.bajas = 3; j.yo.p += Vector3(3, 0, 2); var p: Vector3 = j.yo.p; ok("guarda", j.guardado.guarda(true)); var zs: int = j.zombies.zs.size()
	await pica_pausa(j); await pica(j, "Ajustes"); await pica(j, "Partida"); await pica(j, "Partida nueva"); var id := j.get_instance_id(); await pica(j, "Empezar"); j = await otra(id); mide("segunda"); ok("partida nueva: entra jugando, en cero", not j.hud.portada.abierta and not j.pausado and j.yo.bajas == 0 and j.yo.p.distance_to(p) > 1.0); var c: Dictionary = j.guardado.respaldo(); ok("quedó el respaldo %s" % c, c.get("dia") == 1)
	j.pon_zombis(0); j.yo.inmune = 1e9; j.yo.bajas = 9; await create_timer(1.0).timeout; ok("guarda la nueva", j.guardado.guarda(true)); await pica_pausa(j); await pica(j, "Ajustes"); await pica(j, "Partida"); await pica(j, "Recuperar"); id = j.get_instance_id(); await pica(j, "Recuperar"); j = await otra(id); mide("tercera")
	ok("recupera la de antes (%d bajas, %s)" % [j.yo.bajas, j.yo.sexo], j.yo.bajas == 3 and j.yo.sexo != sx and j.yo.p.distance_to(p) < 2.0 and not j.hud.portada.abierta); ok("la otra queda de respaldo", Guardado.lee(Guardado.RESP).get("bajas") == 9)
	j.pon_zombis(0); j.yo.inmune = 1e9; await pica_pausa(j); await pica(j, "Guardar y salir"); ok("sale a la portada", j.hud.portada.abierta); id = j.get_instance_id(); reload_current_scene(); j = await otra(id); mide("cuarta"); ok("al volver a abrir: Continuar", j.hud.portada.abierta and j.guardado.hay); await pica(j, "Continuar"); await create_timer(1.5).timeout; ok("continúa donde estaba", not j.pausado and j.yo.p.distance_to(p) < 2.0 and j.yo.bajas == 3)
	print("VUELTA ", mal, " mal"); quit(mal)
func pica_pausa(j: Node3D) -> void: await process_frame; j.hud.pausa(true); await create_timer(.4).timeout
