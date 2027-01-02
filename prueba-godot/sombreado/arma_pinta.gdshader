shader_type spatial;
// un arma con pintura de la tienda: cambia el color y deja el desgaste y los relieves
#include "res://sombreado/luz.gdshaderinc"
uniform sampler2D tc : source_color, filter_linear_mipmap_anisotropic;
uniform sampler2D tn : hint_normal, filter_linear_mipmap;
uniform sampler2D to : hint_default_white, filter_linear_mipmap;
uniform float relieve = 1.0;
uniform float metal = 0.0;
uniform float rugoso = 1.0;
uniform vec3 pinta = vec3(1.0);
uniform float cuanto = 0.8;
uniform float cromo = 0.0;
void vertex() { mu = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz; }
void fragment() {
	vec4 t = texture(tc, UV); vec3 o = texture(to, UV).rgb; float L = dot(t.rgb, vec3(0.2126, 0.7152, 0.0722)); ALBEDO = mix(t.rgb, pinta * clamp(0.55 + L * 5.0, 0.4, 1.5), cuanto); NORMAL_MAP = texture(tn, UV).xyz; NORMAL_MAP_DEPTH = relieve;
	ROUGHNESS = mix(clamp(o.g * rugoso, 0.12, 1.0), 0.32, cromo); METALLIC = mix(o.b * metal * (1.0 - cuanto * 0.6), 0.9, cromo); SPECULAR = 0.4;
	solea = al_sol(mu + mat3(INV_VIEW_MATRIX) * NORMAL * 0.35); float bajo = smoothstep(-0.9, 0.7, (mat3(INV_VIEW_MATRIX) * NORMAL).y); AO = o.r * cielo(mu) * mix(0.45, 1.0, bajo);
}
