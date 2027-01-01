extends Node3D
# revisión: el protagonista en cada postura y con cada arma, en una lámina
var P: Persona; var cam := Camera3D.new(); var arg := {}
func _ready() -> void:
	for a in OS.get_cmdline_user_args(): var q := a.split("="); arg[q[0]] = q[1] if q.size() > 1 else "1"
	var e := WorldEnvironment.new(); e.environment = Environment.new(); e.environment.background_mode = Environment.BG_COLOR; e.environment.background_color = Color(.42, .44, .46); e.environment.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR; e.environment.ambient_light_color = Color(.8, .85, .9); e.environment.ambient_light_energy = .7; e.environment.tonemap_mode = Environment.TONE_MAPPER_AGX; add_child(e)
	var s := DirectionalLight3D.new(); s.rotation_degrees = Vector3(-40, 35, 0); s.light_energy = 2.2; s.shadow_enabled = true; add_child(s); var f := MeshInstance3D.new(); var pm := PlaneMesh.new(); pm.size = Vector2(30, 30); f.mesh = pm; var fm := StandardMaterial3D.new(); fm.albedo_color = Color(.3, .29, .27); f.material_override = fm; add_child(f); add_child(cam); cam.current = true; cam.fov = 30
	var L := []; for q in FileAccess.get_file_as_string(arg.lista).split("\n"): if q.strip_edges() != "": L.append(q.split("|"))
	var w := int(arg.get("w", "300")); var h := int(arg.get("h", "380")); var n := int(arg.get("cols", "6")); var hoja := Image.create_empty(w * n, h * ceili(L.size() / float(n)), false, Image.FORMAT_RGB8); var ty := 0
	for i in L.size():
		var q: PackedStringArray = L[i]; if P: remove_child(P); P.free()
		P = Persona.new(); var sx := q[0]; P.viste(load("res://malla/p_%s.res" % sx), sx); add_child(P); var k := q[1]; var o: Dictionary = JSON.parse_string(q[2]); o["k"] = k; if o.has("pie"): o.pie = int(o.pie)
		if k != "": var g := Arma.new(k); P.add_child(g); P.empuna(k, g)
		var gs := []; for x in String(o.get("guarda", "")).split(","): if x != "": var g := Arma.new(x); P.add_child(g); gs.append(g)
		P.fase = o.get("fase", .2); P.t = 0.0; P.base({sx + ".idle": 1.0}, 0); var T: float = o.get("t", 1.2); var d := 1 / 30.0; var ev := false
		for j in int(T / d):
			if not ev and o.has("hace") and j * d >= T - float(o.hace):
				ev = true
				if o.has("acc"): P.accion(sx + "." + o.acc, o.get("ao", {}))
				elif o.has("recarga"): P.recarga(k, o.recarga)
				elif o.has("tiro"): P.tiro(k)
			P.postura(o, d)
			if j > T / d - 20: P.pose()
		P.fase = o.get("fase", .2); var u := Time.get_ticks_usec(); P.pose(); ty += Time.get_ticks_usec() - u; if P.arma and k == "escopeta": P.piezas(P.arma)
		var nl := 0; for g in gs: g.transform = P.guardada(g, nl); if not (g.modelo in Persona.CORTA or g.modelo == "machete"): nl += 1
		Esqueleto.sube(); var a := deg_to_rad(float(o.get("cam", 35))); var c: float = o.get("cy", .95); var r: float = o.get("dist", 4.3); cam.position = Vector3(sin(a) * r, c + float(o.get("ca", .35)), cos(a) * r); cam.look_at(Vector3(0, c, 0)); await RenderingServer.frame_post_draw; await RenderingServer.frame_post_draw
		var im := get_viewport().get_texture().get_image(); im.convert(Image.FORMAT_RGB8); var W := im.get_width(); var H := im.get_height(); var z := mini(W * h / w, H); im = im.get_region(Rect2i((W - H * w / h) / 2, 0, H * w / h, H)); im.resize(w, h, Image.INTERPOLATE_LANCZOS); hoja.blit_rect(im, Rect2i(0, 0, w, h), Vector2i(i % n * w, i / n * h))
	hoja.save_png(arg.sale); print("POSES ", L.size(), " · pose() media ", ty / L.size(), " us"); get_tree().quit()
