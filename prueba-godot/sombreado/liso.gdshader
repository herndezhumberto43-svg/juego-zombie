shader_type spatial;
// formas de color parejo por vértice: gorra, lentes, chaleco, banderas y foquitos. UV: brillo y metal; UV2: luz propia y cuánto la mueve el viento
#include "res://sombreado/luz.gdshaderinc"
uniform float prende = 0.0;
varying vec3 tinta;
void vertex() { if (UV2.y > 0.0) { float f = UV2.y * (0.06 + 0.05 * UV2.y); VERTEX += vec3(0.0, sin(TIME * 2.3 + VERTEX.x * 3.0) * 0.4, sin(TIME * 3.1 + UV2.y * 5.0 + VERTEX.x) ) * f; } mu = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz; tinta = COLOR.rgb; }
void fragment() {
	ALBEDO = tinta; ROUGHNESS = UV.x; METALLIC = UV.y; SPECULAR = 0.4; EMISSION = tinta * UV2.x * prende;
	vec3 n = mat3(INV_VIEW_MATRIX) * NORMAL; solea = al_sol(mu + n * 0.35); AO = cielo(mu) * mix(0.45, 1.0, smoothstep(-0.9, 0.7, n.y));
}
