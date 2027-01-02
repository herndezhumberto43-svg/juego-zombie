shader_type spatial;
// las aspas girando: un disco casi transparente con rayas que pasan, como se ve de verdad a esa velocidad
render_mode unshaded, blend_mix, depth_draw_never, cull_disabled, shadows_disabled;
#include "res://sombreado/luz_mapas.gdshaderinc"
instance uniform float giro = 0.0;
instance uniform float fuerza = 1.0;
varying flat vec3 luz;
void vertex() { luz = luz_de(MODEL_MATRIX[3].xyz); }
void fragment() {
	vec2 p = UV * 2.0 - 1.0; float r = length(p); float a = atan(p.y, p.x);
	float raya = pow(0.5 + 0.5 * cos((a + giro) * 4.0), 6.0), orilla = smoothstep(1.0, 0.985, r) * smoothstep(0.06, 0.16, r);
	ALBEDO = vec3(0.055, 0.058, 0.055) * luz + vec3(0.25, 0.24, 0.2) * luz * smoothstep(0.955, 0.975, r) * 0.35;
	ALPHA = orilla * (0.13 + 0.22 * raya * (0.5 + 0.5 * r)) * fuerza;
}
