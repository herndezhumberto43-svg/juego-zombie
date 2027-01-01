extends Node3D
# Taller (solo en el editor): arma mallas, materiales y la escena de la calle. No va en la app.
const GEO := "/ruta/al/taller/taller/geo/"
const B := 8.4  # donde empiezan las fachadas
var texel := {"e": .28, "v": .22, "o": .12, "n": .15, "p": .2}
var choques := []; var raiz: Node3D; var hechas := {}
var sh := {}
func lee(id: String) -> Dictionary:
	var j: Dictionary = JSON.parse_string(FileAccess.get_file_as_string(GEO + id + ".json")); j["b"] = FileAccess.get_file_as_bytes(GEO + id + ".bin"); return j
func pf(b: PackedByteArray, r: Array) -> PackedFloat32Array: return b.slice(int(r[0]), int(r[0] + r[1])).to_float32_array()
func v3(f: PackedFloat32Array) -> PackedVector3Array:
	var o := PackedVector3Array(); o.resize(f.size() / 3)
	for i in o.size(): o[i] = Vector3(f[i * 3], f[i * 3 + 1], f[i * 3 + 2])
	return o
func arreglos(s: Dictionary, b: PackedByteArray) -> Array:
	var d: Dictionary = s.datos; var a := []; a.resize(Mesh.ARRAY_MAX); a[Mesh.ARRAY_VERTEX] = v3(pf(b, d.p)); a[Mesh.ARRAY_NORMAL] = v3(pf(b, d.n)); a[Mesh.ARRAY_TANGENT] = pf(b, d.t)
	var u := pf(b, d.uv); var U := PackedVector2Array(); U.resize(u.size() / 2)
	for i in U.size(): U[i] = Vector2(u[i * 2], u[i * 2 + 1])
	a[Mesh.ARRAY_TEX_UV] = U; a[Mesh.ARRAY_INDEX] = b.slice(int(d.i[0]), int(d.i[0] + d.i[1])).to_int32_array()
	if d.has("c"):
		var c := pf(b, d.c); var C := PackedColorArray(); C.resize(c.size() / 4)
		for i in C.size(): C[i] = Color(c[i * 4], c[i * 4 + 1], c[i * 4 + 2])
		a[Mesh.ARRAY_COLOR] = C
	return a
func tex(f: String) -> Texture2D: return load("res://tex/" + f)
func guarda(r: Resource, p: String) -> Resource: var e := ResourceSaver.save(r, p, ResourceSaver.FLAG_COMPRESS); assert(e == OK, p); r.take_over_path(p); return r
func material(id: String, i: int, s: Dictionary) -> Material:
	var k: Dictionary = s.mat; var m := StandardMaterial3D.new(); m.resource_name = id; m.albedo_color = Color(k.color[0], k.color[1], k.color[2], k.color[3]).linear_to_srgb()
	if k.has("c"): m.albedo_texture = tex(k.c)
	m.metallic = k.met if k.has("o") else 0.0; m.roughness = k.rug; m.metallic_specular = .4; m.texture_filter = BaseMaterial3D.TEXTURE_FILTER_LINEAR_WITH_MIPMAPS_ANISOTROPIC
	if k.has("n"): m.normal_enabled = true; m.normal_texture = tex(k.n); m.normal_scale = k.ne
	if k.has("o"): var o := tex(k.o); m.roughness_texture = o; m.roughness_texture_channel = BaseMaterial3D.TEXTURE_CHANNEL_GREEN; m.metallic_texture = o; m.metallic_texture_channel = BaseMaterial3D.TEXTURE_CHANNEL_BLUE; m.ao_enabled = true; m.ao_texture = o; m.ao_light_affect = .4
	if s.datos.has("c"): m.vertex_color_use_as_albedo = true
	if k.alfa == "MASK" and id[0] != "v" and id != "o34": m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA_SCISSOR; m.alpha_scissor_threshold = k.corte
	if k.alfa == "BLEND": m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA; m.roughness = .12; m.roughness_texture = null; m.metallic = 0.0; m.metallic_texture = null; m.albedo_color = Color(.35, .38, .4, .9)
	if k.doble and k.alfa != "OPAQUE": m.cull_mode = BaseMaterial3D.CULL_DISABLED
	if id[0] == "e": m.metallic_specular = .28; m.roughness = maxf(m.roughness, .7); m.cull_mode = BaseMaterial3D.CULL_DISABLED if k.doble else BaseMaterial3D.CULL_BACK
	return guarda(m, "res://mat/%s_%d.res" % [id, i])
func a_malla(am: ArrayMesh, mats: Array, salida: String, hint := Vector2i.ZERO, fl := 0, lods := true) -> ArrayMesh:
	var im := ImporterMesh.new()
	for i in am.get_surface_count(): im.add_surface(Mesh.PRIMITIVE_TRIANGLES, am.surface_get_arrays(i), [], {}, mats[i], "s%d" % i, fl)
	if lods: im.generate_lods(60, 25, [])
	var r: ArrayMesh = im.get_mesh(); r.lightmap_size_hint = hint; return guarda(r, salida)
func estatica(id: String) -> ArrayMesh:
	if hechas.has(id): return hechas[id]
	var j := lee(id); var am := ArrayMesh.new(); var mats := []
	for i in j.sup.size(): am.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, arreglos(j.sup[i], j.b)); mats.append(material(id, i, j.sup[i]))
	var luz := id[0] == "e" and not id in ["e02", "e01b", "e05b", "e10b"] and not id.ends_with("b"); var hint := Vector2i.ZERO
	if luz: var e := am.lightmap_unwrap(Transform3D(), texel[id[0]]); assert(e == OK); hint = am.lightmap_size_hint
	var r := a_malla(am, mats, "res://malla/%s.res" % id, hint); hechas[id] = r; r.set_meta("luz", luz); print(id, " ", hint, " ", r.get_aabb()); return r
func pon(id: String, p: Vector3, giro := 0.0, esc := 1.0, choca := "caja", dyn := false, incl := Vector3.ZERO) -> MeshInstance3D:
	var mi := MeshInstance3D.new(); var m := estatica(id); mi.mesh = m; mi.name = "%s_%d" % [id, raiz.get_child_count()]; raiz.add_child(mi); mi.owner = raiz; mi.rotation_degrees = Vector3(incl.x, giro, incl.z); mi.scale = Vector3.ONE * esc; mi.position = p
	mi.gi_mode = GeometryInstance3D.GI_MODE_STATIC if m.get_meta("luz") and not dyn else GeometryInstance3D.GI_MODE_DYNAMIC
	if choca != "": var b := m.get_aabb(); var c := mi.transform * b.get_center(); var h := b.size * esc * .5; choques.append([c.x, c.z, h.x * (.96 if choca == "caja" else .85), h.z * .96, deg_to_rad(giro), b.size.y * esc + p.y])
	if id[0] == "v" and not id.ends_with("b"):
		mi.visibility_range_end = 13.0; var q := MeshInstance3D.new(); q.mesh = estatica(id + "b"); q.name = mi.name + "b"; raiz.add_child(q); q.owner = raiz; q.transform = mi.transform; q.visibility_range_begin = 13.0; q.gi_mode = GeometryInstance3D.GI_MODE_DYNAMIC
	return mi
func cuadro(nom: String, x0: float, x1: float, z0: float, z1: float, y: float, mat: Material, borde := 0.0) -> void: # franjas de suelo; borde = guarnición
	var st := SurfaceTool.new(); st.begin(Mesh.PRIMITIVE_TRIANGLES); var P := []
	var tira := func(a: Vector2, b: Vector2, n: Vector3): # de (x,y) a (x,y) a lo largo de z
		var nz := 24
		for i in nz:
			var za := lerpf(z0, z1, i / float(nz)); var zb := lerpf(z0, z1, (i + 1) / float(nz)); var q := [Vector3(a.x, a.y, za), Vector3(b.x, b.y, za), Vector3(b.x, b.y, zb), Vector3(a.x, a.y, zb)]; var t := Plane(Vector3(1, 0, 0), 1)
			for k in [0, 1, 2, 0, 2, 3]: P.append([q[k], n])
	tira.call(Vector2(x0, y), Vector2(x1, y), Vector3.UP)
	if borde > 0: # cara que da a la calle
		if absf(x0) < absf(x1): tira.call(Vector2(x0, y - borde), Vector2(x0, y), Vector3(-signf(x0), 0, 0))
		else: tira.call(Vector2(x1, y), Vector2(x1, y - borde), Vector3(-signf(x1), 0, 0))
	for v in P: st.set_normal(v[1]); st.set_tangent(Plane(Vector3(1, 0, 0) if absf(v[1].y) > .5 else Vector3(0, 0, 1), 1)); st.set_uv(Vector2(v[0].x, v[0].z)); st.add_vertex(v[0])
	st.index(); var am := st.commit(); var ar := am.surface_get_arrays(0); var idx: PackedInt32Array = ar[Mesh.ARRAY_INDEX]; var vs: PackedVector3Array = ar[Mesh.ARRAY_VERTEX]; var ns: PackedVector3Array = ar[Mesh.ARRAY_NORMAL]
	for i in range(0, idx.size(), 3): # cara hacia la normal
		if (vs[idx[i + 1]] - vs[idx[i]]).cross(vs[idx[i + 2]] - vs[idx[i]]).dot(ns[idx[i]]) > 0: var t := idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = t
	ar[Mesh.ARRAY_INDEX] = idx; am = ArrayMesh.new(); am.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, ar); var e := am.lightmap_unwrap(Transform3D(), .14 if absf(x0) < 9 else .5); assert(e == OK)
	var m := a_malla(am, [mat], "res://malla/%s.res" % nom, am.lightmap_size_hint, 0, false); print(nom, " ", am.lightmap_size_hint); var mi := MeshInstance3D.new(); mi.mesh = m; mi.name = nom; raiz.add_child(mi); mi.owner = raiz; mi.gi_mode = GeometryInstance3D.GI_MODE_STATIC
func barda(x: float, z: float, ancho: float, alto: float, giro: float, t: String) -> void: # muro simple para cerrar callejones
	var m := BoxMesh.new(); m.size = Vector3(ancho, alto, .25); m.add_uv2 = true; var s := StandardMaterial3D.new(); s.albedo_texture = tex("s_%s_c.webp" % t); s.normal_enabled = true; s.normal_texture = tex("s_%s_n.jpg" % t); s.uv1_triplanar = true; s.uv1_world_triplanar = true; s.uv1_scale = Vector3.ONE * .4; s.roughness = .92; s.metallic_specular = .25; s.albedo_color = Color(.8, .78, .74)
	var am := ArrayMesh.new(); am.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, m.get_mesh_arrays()); am.lightmap_unwrap(Transform3D(), .2); var n := "barda%d" % raiz.get_child_count(); var mi := MeshInstance3D.new(); mi.mesh = a_malla(am, [guarda(s, "res://mat/%s.res" % n)], "res://malla/%s.res" % n, am.lightmap_size_hint, 0, false); mi.name = n; raiz.add_child(mi); mi.owner = raiz; mi.position = Vector3(x, alto / 2, z); mi.rotation_degrees.y = giro; mi.gi_mode = GeometryInstance3D.GI_MODE_STATIC
	choques.append([x, z, ancho / 2, .2, deg_to_rad(giro), alto])
func suelo(nom: String, p: Dictionary) -> ShaderMaterial:
	var m := ShaderMaterial.new(); m.shader = load("res://sombreado/suelo.gdshader")
	for k in p: m.set_shader_parameter(k, p[k])
	m.set_shader_parameter("hc", tex("s_hojas_c.webp")); m.set_shader_parameter("ruido", tex("ruido.png")); return guarda(m, "res://mat/%s.res" % nom)
func persona(id: String, arma := "") -> void:
	var j := lee(id); var info: Dictionary = JSON.parse_string(FileAccess.get_file_as_string(GEO + id + ".mov.json")); var im := Image.create_from_data(int(info.ancho), int(info.alto), false, Image.FORMAT_RGBAH, FileAccess.get_file_as_bytes(GEO + id + ".mov")); var mv: Texture2D = guarda(ImageTexture.create_from_image(im), "res://malla/%s_mov.res" % id)
	var I := ImporterMesh.new(); var fl := (Mesh.ARRAY_CUSTOM_RGBA8_UNORM << Mesh.ARRAY_FORMAT_CUSTOM0_SHIFT) | (Mesh.ARRAY_CUSTOM_RGBA8_UNORM << Mesh.ARRAY_FORMAT_CUSTOM1_SHIFT)
	var L := [[j, id]]
	if arma != "": L.append([lee(arma), arma])
	for par in L:
		var jj: Dictionary = par[0]
		for i in jj.sup.size():
			var s: Dictionary = jj.sup[i]; var a := arreglos(s, jj.b); var nv: int = a[Mesh.ARRAY_VERTEX].size()
			if s.datos.has("j"): a[Mesh.ARRAY_CUSTOM0] = jj.b.slice(int(s.datos.j[0]), int(s.datos.j[0] + s.datos.j[1])); a[Mesh.ARRAY_CUSTOM1] = jj.b.slice(int(s.datos.w[0]), int(s.datos.w[0] + s.datos.w[1]))
			else: # arma colgada en la espalda: pegada al hueso Spine2
				var c0 := PackedByteArray(); var c1 := PackedByteArray(); c0.resize(nv * 4); c1.resize(nv * 4)
				for v in nv: c0[v * 4] = 3; c1[v * 4] = 255
				a[Mesh.ARRAY_CUSTOM0] = c0; a[Mesh.ARRAY_CUSTOM1] = c1
			a[Mesh.ARRAY_COLOR] = null; var m := ShaderMaterial.new(); m.shader = load("res://sombreado/%s.gdshader" % ("pelo" if s.mat.alfa == "MASK" else "persona"))
			for k in {"tc": "c", "tn": "n", "to": "o"}: if s.mat.has({"tc": "c", "tn": "n", "to": "o"}[k]): m.set_shader_parameter(k, tex(s.mat[{"tc": "c", "tn": "n", "to": "o"}[k]]))
			m.set_shader_parameter("mov", mv); I.add_surface(Mesh.PRIMITIVE_TRIANGLES, a, [], {}, guarda(m, "res://mat/%s_%s_%d.res" % [id, par[1], i]), "s%d" % I.get_surface_count(), fl)
	I.generate_lods(60, 25, []); var r: ArrayMesh = I.get_mesh(); r.custom_aabb = AABB(Vector3(-.9, -.1, -.9), Vector3(1.8, 2.0, 1.8)); r.set_meta("clips", info.clips); guarda(r, "res://malla/%s.res" % id); print(id, " superficies ", r.get_surface_count())
func _ready() -> void:
	raiz = Node3D.new(); raiz.name = "Calle"; add_child(raiz); var Z := [52.0, -92.0]
	var asf := suelo("calle", {"ac": tex("s_asfalto_c.webp"), "an": tex("s_asfalto_n.jpg"), "medida": 3.0, "calle": 1.0, "charcos": 1.0, "hojas": 1.0, "color": Color(.92, .92, .95)})
	var ban := suelo("banqueta", {"ac": tex("s_concreto_c.webp"), "an": tex("s_concreto_n.jpg"), "medida": 2.2, "calle": 0.0, "charcos": .75, "hojas": .9, "losas": 1.0, "color": Color(.9, .88, .84)})
	var tie := suelo("tierra", {"ac": tex("s_tierra_c.webp"), "an": tex("s_tierra_n.jpg"), "medida": 2.6, "calle": 0.0, "charcos": .6, "hojas": 1.0, "color": Color(.8, .76, .7)})
	cuadro("via", -5.1, 5.1, Z[1], Z[0], 0.0, asf); cuadro("banI", -B, -5.1, Z[1], Z[0], .15, ban, .15); cuadro("banD", 5.1, B, Z[1], Z[0], .15, ban, .15); cuadro("tieI", -34.0, -B, Z[1], Z[0], .13, tie); cuadro("tieD", B, 34.0, Z[1], Z[0], .13, tie)
	# edificios a la izquierda (fachada hacia +x) y a la derecha (hacia -x)
	pon("e10", Vector3(-B - 4.16, .1, 33), 90); pon("e01", Vector3(-B - 5.56, .1, 19.5)); pon("e19", Vector3(-B - 2.93, .12, 8), 90); pon("e04", Vector3(-B - 4.34, .12, -2.2), 90); pon("e03", Vector3(-B - 5.5, .02, -17)); pon("e05", Vector3(-B - 3.51, .12, -33.5)); pon("e06", Vector3(-B - 7.0, .05, -57), 0)
	pon("e05", Vector3(B + 3.51, .12, 27), 180); pon("e14", Vector3(B + 4.39, .12, 12.6), -90); pon("e01", Vector3(B + 5.56, .1, 1.0), 180); pon("e19", Vector3(B + 2.93, .12, -13.6), -90); pon("e03", Vector3(B + 5.5, .02, -22.2), 180); pon("e10b", Vector3(B + 4.16, .1, -32.6), -90); pon("e05", Vector3(B + 3.51, .12, -49), 180)
	barda(-B - 3, -10.3, 6, 2.6, 0, "yeso2"); barda(B + 3, -8.6, 6, 2.6, 0, "concreto"); barda(B + 1, 39.5, 5, 3, 0, "yeso")
	# lejos: siluetas
	pon("e02", Vector3(-10, 0, -108), 20, 1, "", true); pon("e05b", Vector3(20, 0, -92), 90, 1, "", true); pon("e01b", Vector3(30, 0, -70), 180, 1.2, "", true); pon("e01b", Vector3(-31, 0, -84), 0, 1.3, "", true); pon("e05b", Vector3(-28, 0, 4), 0, 1.6, "", true); pon("e01b", Vector3(29, 0, -14), 180, 1.25, "", true); pon("e01b", Vector3(8, 0, 62), 90, 1, "", true); pon("e05b", Vector3(-8, 0, 60), 90, 1, "", true); pon("e01b", Vector3(-30, 0, -32), 0, 1.1, "", true)
	pon("e24", Vector3(-6.6, .1, -47.5), 30); pon("e24", Vector3(-5.2, .05, -66), 120, 1.3); pon("e22", Vector3(B + 9, 0, -8.2), -60, 1, "")
	# vehículos
	pon("v04", Vector3(1.6, 0, 13.5), 62); pon("v01", Vector3(3.85, 0, 23), 92); pon("v10", Vector3(-3.8, 0, 17.5), -89); pon("v03", Vector3(-1.9, 0, -3.4), 28); pon("v11", Vector3(2.6, 0, -14), 108); pon("v02", Vector3(-3.9, 0, -18.5), 90); pon("v17", Vector3(3.3, 0, -31), 94); pon("v08", Vector3(-2.6, 0, -28.5), -70); pon("v12", Vector3(-1.0, 0, -44), 70); pon("v21", Vector3(1.5, 0, -62), 8); pon("v17", Vector3(-.5, 0, 42.5), 4); pon("v02", Vector3(3.9, 0, 3.2), 88)
	# objetos
	for i in 7: pon("o34", Vector3(-5.75 if i % 2 else 5.75, .15, 31.0 - i * 15.5), 0 if i % 2 else 180, 1, "palo")
	pon("o31", Vector3(-B + .9, .15, -10.6), 90); pon("o31", Vector3(B - .7, .15, 9.0), 180); pon("o08", Vector3(-3.9, 0, 7.2)); pon("o08", Vector3(6.3, .15, -20), 40); pon("o33", Vector3(-2.2, 0, -53), 12); pon("o33", Vector3(-.2, 0, -53.6), -6); pon("o33", Vector3(1.9, 0, -53.2), 8); pon("o33", Vector3(3.9, 0, -53.7), -10); pon("o04", Vector3(.9, 0, -51.9), 80); pon("o04", Vector3(-3.6, 0, -52.0), 110)
	for q in [[-4.5, 12.1, 0], [-4.35, 12.6, 30], [4.6, -4.4, 60], [-4.6, -23.6, 10]]: pon("o35", Vector3(q[0], .1, q[1]), q[2], 1, "", false, Vector3(88, 0, 0))
	pon("o36", Vector3(-B + .35, .15, 1.6), 90); pon("o36", Vector3(B - .35, .15, 18.2), -90); pon("o32", Vector3(-1.4, 5.2, -9.6), 180, 1, "", false, Vector3(0, 0, 5)); pon("n04", Vector3(5.4, .12, -37.5), 50, 1, "");
	for q in [[-7.9, 14.2, 0, 1.0], [8.0, 21.5, 90, .9], [-8.0, -7.9, 40, 1.1], [7.9, -16.9, 200, 1.0], [-5.3, -12.8, 10, .7], [5.35, -1.5, 77, .75], [-8.1, 27.9, 130, 1.0], [8.0, -37.8, 20, 1.1]]: pon("n07", Vector3(q[0], .14, q[1]), q[2], q[3], "")
	cables()
	var ent := WorldEnvironment.new(); ent.name = "Ambiente"; raiz.add_child(ent); ent.owner = raiz; ent.environment = ambiente(); var sol := DirectionalLight3D.new(); sol.name = "Sol"; raiz.add_child(sol); sol.owner = raiz; sol.look_at_from_position(Vector3(sin(deg_to_rad(14)), tan(deg_to_rad(22)), -cos(deg_to_rad(14))), Vector3.ZERO); sol.light_color = Color(1, .80, .58); sol.light_energy = 3.2; sol.light_angular_distance = .6; sol.light_bake_mode = Light3D.BAKE_DYNAMIC; sol.shadow_enabled = true; sol.directional_shadow_mode = DirectionalLight3D.SHADOW_PARALLEL_2_SPLITS; sol.directional_shadow_max_distance = 38; sol.directional_shadow_split_1 = .28; sol.directional_shadow_fade_start = .85; sol.shadow_blur = 1.2; sol.shadow_normal_bias = 1.2; sol.shadow_bias = .04; sol.light_specular = .55
	var fu := OmniLight3D.new(); fu.name = "Fuego"; raiz.add_child(fu); fu.owner = raiz; fu.position = Vector3(-3.9, 1.35, 7.2); fu.light_color = Color(1, .46, .16); fu.light_energy = 2.4; fu.omni_range = 7.5; fu.omni_attenuation = 1.3; fu.light_bake_mode = Light3D.BAKE_DISABLED
	var ll := MeshInstance3D.new(); ll.name = "Llama"; var qm := QuadMesh.new(); qm.size = Vector2(.95, 1.35); qm.center_offset = Vector3(0, .62, 0); ll.mesh = qm; var sm := ShaderMaterial.new(); sm.shader = load("res://sombreado/fuego.gdshader"); sm.set_shader_parameter("ruido", tex("ruido.png")); ll.material_override = sm; raiz.add_child(ll); ll.owner = raiz; ll.position = Vector3(-3.9, .72, 7.2); ll.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; ll.gi_mode = GeometryInstance3D.GI_MODE_DISABLED
	for k in 3: var rp := ReflectionProbe.new(); rp.name = "Reflejo%d" % k; raiz.add_child(rp); rp.owner = raiz; rp.size = Vector3(17.6, 26, 48); rp.position = Vector3(0, 13, 26 - k * 40); rp.origin_offset = Vector3(0, -11, 0); rp.box_projection = true; rp.update_mode = ReflectionProbe.UPDATE_ONCE; rp.max_distance = 90; rp.ambient_mode = ReflectionProbe.AMBIENT_DISABLED; rp.enable_shadows = false; rp.blend_distance = 6
	var lm := LightmapGI.new(); lm.name = "LuzCalculada"; raiz.add_child(lm); lm.owner = raiz; lm.quality = LightmapGI.BAKE_QUALITY_MEDIUM; lm.bounces = 3; lm.max_texture_size = 2048; lm.environment_mode = LightmapGI.ENVIRONMENT_MODE_SCENE; lm.generate_probes_subdiv = LightmapGI.GENERATE_PROBES_SUBDIV_16; lm.use_denoiser = true; lm.denoiser_strength = .1; lm.shadowmask_mode = LightmapGIData.SHADOWMASK_MODE_REPLACE
	guarda(LightmapGIData.new(), "res://calle.lmbake"); lm.light_data = load("res://calle.lmbake")
	var ps := PackedScene.new(); ps.pack(raiz); guarda(ps, "res://calle.scn")
	var t := "# generado por el taller: obstáculos [x, z, medio ancho, medio largo, giro, alto]\nconst CHOQUES := [\n"
	for q in choques: t += "\t[%.3f, %.3f, %.3f, %.3f, %.4f, %.2f],\n" % q
	FileAccess.open("res://datos.gd", FileAccess.WRITE).store_string(t + "]\n")
	persona("p_m", "w_ak_e")
	for z in "123457": persona("p_z" + z)
	print("TALLER LISTO ", choques.size()); get_tree().quit()
func cables() -> void:
	var st := SurfaceTool.new(); st.begin(Mesh.PRIMITIVE_TRIANGLES)
	for c in [[Vector3(-B, 8.2, -9.6), Vector3(B, 8.0, -9.6), .9], [Vector3(-B, 9.5, 12), Vector3(B, 7.6, 15), 1.2], [Vector3(-B, 9.1, 12.2), Vector3(B, 7.3, 15.1), 1.3], [Vector3(-B, 8.5, -27), Vector3(B, 9.2, -24), 1.1], [Vector3(-B - .1, 11, -12.5), Vector3(-B - .1, 10.4, 4), .6], [Vector3(-1.4, 5.8, -9.6), Vector3(-1.4, 7.25, -9.6), 0.0]]:
		var N := 18
		for lado in 2:
			for i in N:
				var q := []
				for k in 2:
					var t := (i + k) / float(N); var p: Vector3 = c[0].lerp(c[1], t) - Vector3(0, 4 * c[2] * t * (1 - t), 0); var g := .018; var d := Vector3(0, g, 0) if lado == 0 else Vector3(0, 0, g)
					if c[2] == 0.0: d = Vector3(g, 0, 0) if lado == 0 else Vector3(0, 0, g)
					q.append(p - d); q.append(p + d)
				for k in [0, 1, 2, 1, 3, 2]: st.set_normal(Vector3.UP); st.add_vertex(q[k])
	var m := StandardMaterial3D.new(); m.albedo_color = Color(.02, .02, .022); m.cull_mode = BaseMaterial3D.CULL_DISABLED; m.roughness = .8; st.set_material(guarda(m, "res://mat/cable.res")); var mi := MeshInstance3D.new(); mi.name = "Cables"; mi.mesh = guarda(st.commit(), "res://malla/cables.res"); raiz.add_child(mi); mi.owner = raiz; mi.gi_mode = GeometryInstance3D.GI_MODE_DYNAMIC
func ambiente() -> Environment:
	var e := Environment.new(); var s := Sky.new(); var pm := PanoramaSkyMaterial.new(); pm.panorama = load("res://tex/cielo.hdr"); pm.energy_multiplier = .85; s.sky_material = pm; s.radiance_size = Sky.RADIANCE_SIZE_128
	e.background_mode = Environment.BG_SKY; e.sky = s; e.ambient_light_source = Environment.AMBIENT_SOURCE_SKY; e.ambient_light_energy = 1.0; e.tonemap_mode = Environment.TONE_MAPPER_AGX; e.tonemap_exposure = 1.15
	e.fog_enabled = true; e.fog_light_color = Color(.62, .58, .54); e.fog_density = .0065; e.fog_sky_affect = .35; e.fog_sun_scatter = .16; e.fog_aerial_perspective = .45; e.fog_height = 0; e.fog_height_density = .02
	e.glow_enabled = true; e.glow_intensity = .5; e.glow_bloom = .04; e.glow_hdr_threshold = 1.3; e.glow_blend_mode = Environment.GLOW_BLEND_MODE_SOFTLIGHT if false else Environment.GLOW_BLEND_MODE_ADDITIVE; e.set_glow_level(2, .6); e.set_glow_level(4, .5)
	e.adjustment_enabled = true; e.adjustment_contrast = 1.16; e.adjustment_saturation = .94; return guarda(e, "res://mat/ambiente.res")
