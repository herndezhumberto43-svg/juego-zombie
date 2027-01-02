shader_type spatial;
render_mode cull_disabled;
#include "res://sombreado/persona.gdshaderinc"
void fragment() {
	vec3 o = texture(to, UV).rgb; ALBEDO = texture(tc, UV).rgb * tinte; NORMAL_MAP = texture(tn, UV).xyz; NORMAL_MAP_DEPTH = relieve;
	ROUGHNESS = o.g; AO = o.r * ci; SPECULAR = 0.4;
}
