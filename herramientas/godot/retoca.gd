extends Node
# ajustes a la calle ya horneada: peso de lejos y sombras baratas de los vehículos
func _ready() -> void:
	var c: Node3D = load("res://calle.scn").instantiate(); var n := [0, 0, 0]
	for m in c.get_children():
		if not m is MeshInstance3D or not String(m.name).substr(1, 2).is_valid_int(): continue
		var id: String = m.name; var k := id[0]
		if k == "v":
			var lejos: bool = m.visibility_range_begin > 0.0
			if lejos: m.visibility_range_begin = 21.0; n[1] += 1
			else: m.visibility_range_end = 21.0; n[0] += 1
		elif k in ["o", "n"]:
			var t: float = m.get_aabb().size.length() * m.scale.x
			if t < 4.5: m.visibility_range_end = clampf(t * 26.0, 30.0, 75.0); m.visibility_range_end_margin = 2.0; n[2] += 1
	var e: Environment = c.get_node("Ambiente").environment; print("RETOCA antes ", e.tonemap_exposure, " ", e.fog_density, " ", e.fog_light_energy, " ", e.ambient_light_energy, " ", e.resource_path)
	e.tonemap_exposure = 1.38; e.glow_hdr_threshold = 2.4; e.glow_intensity = .38; e.glow_bloom = .02; c.get_node("Sol").shadow_normal_bias = 2.0; e.fog_light_energy = .68; e.fog_density = .0055; if e.resource_path.begins_with("res://mat"): ResourceSaver.save(e, e.resource_path)
	var ps := PackedScene.new(); ps.pack(c); print("RETOCA ", n, " guardado ", ResourceSaver.save(ps, "res://calle.scn", ResourceSaver.FLAG_COMPRESS)); get_tree().quit()
