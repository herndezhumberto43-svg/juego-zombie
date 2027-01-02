shader_type spatial;
// postes, tubos y marcos de metal pintado, sin foto; sirve también para piezas que se mueven
#include "res://sombreado/luz.gdshaderinc"
uniform vec3 color : source_color = vec3(0.42, 0.43, 0.43);
uniform float brilla = 0.0;
void vertex() { mu = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz; }
void fragment() {
	ALBEDO = color * mix(0.72, 1.0, smoothstep(0.0, 1.4, mu.y)); ROUGHNESS = 0.5; METALLIC = 0.45; SPECULAR = 0.4; EMISSION = vec3(1.0, 0.78, 0.48) * brilla;
	solea = al_sol(mu + mat3(INV_VIEW_MATRIX) * NORMAL * 0.35); AO = cielo(mu);
}
