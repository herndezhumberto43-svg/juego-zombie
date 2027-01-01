shader_type spatial;
render_mode unshaded, cull_disabled, shadows_disabled;
// pasto, hojas secas y papeles: la luz sale de los mapas de la ciudad, igual que la del suelo
#include "res://sombreado/luz_mapas.gdshaderinc"
uniform sampler2D tc : source_color, filter_linear_mipmap;
uniform float mata = 0.0;
varying flat vec3 luz; varying float alto;
void vertex() {
	highp vec3 o = (MODEL_MATRIX * vec4(0.0, 0.0, 0.0, 1.0)).xyz; alto = clamp(VERTEX.y * 3.0, 0.0, 1.0) * mata; luz = luz_de(o + vec3(0.0, 0.15, 0.0)) * COLOR.rgb;
	if (mata > 0.5) { highp vec3 m = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz; VERTEX.xz += vec2(sin(TIME * 1.3 + m.x * 1.7 + m.z), cos(TIME * 1.1 + m.z * 1.9)) * 0.03 * alto * alto; }
	else { float k = floor(COLOR.a + 0.5); UV = (vec2(mod(k, 4.0), floor(k / 4.0)) + clamp(UV, 0.01, 0.99)) * vec2(0.25, 0.5); }
}
void fragment() { vec4 t = texture(tc, UV); if (t.a < 0.38) { discard; } ALBEDO = t.rgb * luz * mix(vec3(1.0), mix(vec3(1.0, 1.1, 0.95), vec3(1.9, 2.0, 1.5), alto), mata); }
