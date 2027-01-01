class_name Arma extends Node3D
# Modelo de un arma: una o dos piezas (el cargador del AK y la bomba de la escopeta se mueven aparte)
var modelo := ""; var piezas: Array[MeshInstance3D] = []; var p0: Array = []; var cen: Vector3; var tam: Vector3; var punta: Vector3
func _init(m: String) -> void:
	modelo = m; name = "arma_" + m; var r: ArrayMesh = load("res://malla/w_%s_0.res" % m); var d: Dictionary = r.get_meta("arma"); cen = d.cen; tam = d.tam; punta = d.punta; p0 = d.p0
	for k in p0.size(): var o := MeshInstance3D.new(); o.mesh = r if k == 0 else load("res://malla/w_%s_%d.res" % [m, k]); o.position = p0[k]; o.gi_mode = GeometryInstance3D.GI_MODE_DYNAMIC; add_child(o); piezas.append(o)
func acomoda() -> void: for k in piezas.size(): piezas[k].transform = Transform3D(Basis(), p0[k]); piezas[k].visible = true
func boca() -> Vector3: return global_transform * punta
