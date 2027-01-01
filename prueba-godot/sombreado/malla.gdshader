shader_type spatial;
render_mode blend_mix, depth_draw_never, cull_back, shadows_disabled;
// alambrada: rombos dibujados con cuentas, sin imagen; de lejos queda como un velo parejo
#include "res://sombreado/luz.gdshaderinc"
void vertex() { mu = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz; }
void fragment() {
	vec2 q = vec2(UV.x + UV.y, UV.x - UV.y) * 11.0; vec2 f = fwidth(q); vec2 d = abs(fract(q) - 0.5); float g = 0.045; vec2 a = clamp((g + f * 0.5 - (0.5 - d)) / max(f, vec2(0.0001)), 0.0, 1.0); a = mix(a, vec2(g * 2.0), smoothstep(0.35, 0.9, f)); float k = max(a.x, a.y);
	ALBEDO = vec3(0.34, 0.345, 0.33); ROUGHNESS = 0.55; METALLIC = 0.3; solea = al_sol(mu); AO = cielo(mu); ALPHA = k * 0.95;
}
