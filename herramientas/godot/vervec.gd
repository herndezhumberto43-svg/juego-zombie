extends Node3D
# revisión: cada vecino en cada uno de sus movimientos
var cam := Camera3D.new(); var arg := {}
func _ready() -> void:
	for a in OS.get_cmdline_user_args(): var q := a.split("="); arg[q[0]] = q[1] if q.size() > 1 else "1"
	var e := WorldEnvironment.new(); e.environment = Environment.new(); e.environment.background_mode = Environment.BG_COLOR; e.environment.background_color = Color(.42, .44, .46); e.environment.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR; e.environment.ambient_light_color = Color(.8, .85, .9); e.environment.ambient_light_energy = .7; e.environment.tonemap_mode = Environment.TONE_MAPPER_AGX; add_child(e)
	var s := DirectionalLight3D.new(); s.rotation_degrees = Vector3(-40, 35, 0); s.light_energy = 2.2; s.shadow_enabled = true; add_child(s); var f := MeshInstance3D.new(); var pm := PlaneMesh.new(); pm.size = Vector2(30, 30); f.mesh = pm; var fm := StandardMaterial3D.new(); fm.albedo_color = Color(.3, .29, .27); f.material_override = fm; add_child(f); add_child(cam); cam.current = true; cam.fov = 30
	add_child(Paleta.new()); var ids: PackedStringArray = arg.get("ids", "p_n1,p_n3,p_h5,p_h3,p_n6,p_f,p_k1,p_k2").split(","); var L := []; var cs: PackedStringArray = arg.get("clips", "").split(",", false); var us: PackedStringArray = arg.get("u", ".3").split(",")
	for id in ids:
		var m: Mesh = load("res://malla/%s.res" % id)
		for k in (cs if cs.size() else PackedStringArray(m.get_meta("clips").keys())): for u in us: if m.get_meta("clips").has(k): L.append([m, k, float(u)])
	var w := int(arg.get("w", "220")); var h := int(arg.get("h", "280")); var n := int(arg.get("cols", "9")); var hoja := Image.create_empty(w * n, h * ceili(L.size() / float(n)), false, Image.FORMAT_RGB8); var V: Vecino
	for i in L.size():
		if V: remove_child(V); V.free()
		V = Vecino.new(); V.viste(L[i][0]); add_child(V); V.a = L[i][1]; var c: Dictionary = V.clips[V.a]; V.t = L[i][2] * c.d; V.fase = L[i][2]; V.manos(); V.escribe(); Paleta.una.sube()
		var a := deg_to_rad(float(arg.get("cam", "35"))); var cy := float(arg.get("cy", ".9")); var r := float(arg.get("dist", "4.3")); cam.position = Vector3(sin(a) * r, cy + float(arg.get("ca", ".3")), cos(a) * r); cam.look_at(Vector3(0, cy, 0)); for k in 3: await RenderingServer.frame_post_draw
		var im := get_viewport().get_texture().get_image(); im.convert(Image.FORMAT_RGB8); var W := im.get_width(); var H := im.get_height(); var z := H * w / h; im = im.get_region(Rect2i((W - z) / 2, 0, z, H)); im.resize(w, h, Image.INTERPOLATE_LANCZOS); hoja.blit_rect(im, Rect2i(0, 0, w, h), Vector2i(i % n * w, i / n * h))
	hoja.save_png(arg.sale); print("VERVEC ", L.size()); get_tree().quit()
