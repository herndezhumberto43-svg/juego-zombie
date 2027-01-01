shader_type spatial;
render_mode unshaded, cull_disabled, shadows_disabled;
// hierba, maíz y trigo del campo; la hierba toma el color del suelo donde crece
#include "res://sombreado/luz_mapas.gdshaderinc"
uniform sampler2D tc : source_color, filter_linear_mipmap;
uniform sampler2D tinte : source_color, filter_linear;
varying flat vec3 luz; varying float alto;
void vertex() {
	highp vec3 o = MODEL_MATRIX[3].xyz; int k = int(COLOR.a * 3.0 + 0.5); alto = VERTEX.y; float h = float(k < 2 ? 0 : 1); float y = 1.0 - clamp(VERTEX.y, 0.004, 0.996); luz = luz_de(o + vec3(0.0, 0.2 + h * 0.9 * VERTEX.y, 0.0)) * COLOR.rgb * 1.35;
	UV = k < 2 ? vec2((mod(UV2.x + floor(fract(o.x * 1.7) * 3.0), 3.0) + UV.x) / 3.0, (float(k) + y) * 0.25) : vec2((float(k - 2) + clamp(UV.x, 0.004, 0.996)) * 0.5, 0.5 + y * 0.5); if (k < 2) { luz *= textureLod(tinte, o.xz / 6400.0 + 0.5, 0.0).rgb * 4.4; }
	highp vec3 m = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz; VERTEX.xz += vec2(sin(TIME * 1.3 + m.x * 0.9 + m.z * 0.6), cos(TIME * 1.1 + m.z * 1.1)) * mix(0.03, 0.045, h) * alto * alto;
}
void fragment() { vec4 t = texture(tc, UV); if (t.a < 0.36) { discard; } ALBEDO = t.rgb * luz * mix(0.66, 1.12, alto); }
