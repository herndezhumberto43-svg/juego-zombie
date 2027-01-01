shader_type spatial;
// modelos puestos en la ciudad: carros, postes, muebles, plantas
#include "res://sombreado/luz.gdshaderinc"
uniform sampler2D tc : source_color, filter_linear_mipmap_anisotropic;
uniform sampler2D tn : hint_normal, filter_linear_mipmap;
uniform sampler2D to : hint_default_white, filter_linear_mipmap;
uniform vec3 color = vec3(1.0);
uniform float relieve = 1.0;
uniform float metal = 0.0;
uniform float rugoso = 1.0;
instance uniform vec3 pintura = vec3(1.0);
varying float lamina;
void vertex() { mu = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz; lamina = COLOR.r; }
void fragment() {
	vec4 t = texture(tc, UV); vec3 o = texture(to, UV).rgb; ALBEDO = t.rgb * color * mix(vec3(1.0), pintura, lamina); NORMAL_MAP = texture(tn, UV).xyz; NORMAL_MAP_DEPTH = relieve; ROUGHNESS = clamp(o.g * rugoso, 0.12, 1.0); METALLIC = o.b * metal; SPECULAR = 0.4;
	solea = al_sol(mu + mat3(INV_VIEW_MATRIX) * NORMAL * 0.35); float bajo = smoothstep(-0.9, 0.7, (mat3(INV_VIEW_MATRIX) * NORMAL).y); AO = o.r * cielo(mu) * mix(0.45, 1.0, bajo);
}
