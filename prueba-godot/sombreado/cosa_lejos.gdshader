shader_type spatial;
// carro de color a media distancia: una sola imagen y otra que dice dónde va pintura
#include "res://sombreado/luz.gdshaderinc"
uniform sampler2D tc : source_color, filter_linear_mipmap_anisotropic;
uniform sampler2D to : filter_linear_mipmap;
instance uniform vec3 pintura = vec3(1.0);
void vertex() { mu = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz; }
void fragment() {
	vec2 k = texture(to, UV).rg; ALBEDO = mix(texture(tc, UV).rgb * mix(vec3(1.0), pintura, k.r), vec3(0.022, 0.026, 0.028), k.g * 0.92); ROUGHNESS = mix(0.5, 0.16, k.g); SPECULAR = 0.4;
	vec3 n = mat3(INV_VIEW_MATRIX) * NORMAL; solea = al_sol(mu + n * 0.35); AO = cielo(mu) * mix(0.45, 1.0, smoothstep(-0.9, 0.7, n.y));
}
