shader_type spatial;
// nopales, saguaros y magueyes: el rincón viene en el color de cada punto
#include "res://sombreado/luz.gdshaderinc"
uniform sampler2D tc : source_color, filter_linear_mipmap_anisotropic;
varying float ri;
void vertex() { mu = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz; ri = COLOR.r; }
void fragment() { vec3 n = mat3(INV_VIEW_MATRIX) * NORMAL; float k = fract(dot(floor(mu.xz * 0.25), vec2(0.37, 0.61))); ALBEDO = texture(tc, UV).rgb * mix(vec3(0.95, 0.9, 0.8), vec3(1.1, 1.12, 1.0), k); ROUGHNESS = 0.72; SPECULAR = 0.35; solea = al_sol(mu + n * 0.3); AO = ri * cielo(mu) * mix(0.5, 1.0, smoothstep(-0.9, 0.7, n.y)); }
