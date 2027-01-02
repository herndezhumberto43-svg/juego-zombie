shader_type spatial;
// el canal: agua turbia que corre despacio y refleja las lámparas
#include "res://sombreado/tunel.gdshaderinc"
uniform sampler2D ondas : hint_normal, filter_linear_mipmap, repeat_enable;
varying vec2 va;
void vertex() { mu = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz; va = (MODEL_MATRIX * vec4(0.0, 0.0, 1.0, 0.0)).xz; }
void fragment() {
	vec2 a = texture(ondas, mu.xz * 0.55 - va * TIME * 0.07).xy + texture(ondas, mu.xz * 1.37 + va.yx * 0.3 - va * TIME * 0.12).xy - 1.0; vec3 n = normalize(vec3(a.x * 0.20, 1.0, a.y * 0.20));
	vec3 v = normalize(mat3(INV_VIEW_MATRIX) * VIEW); vec3 dif; vec3 esp; lamparas(mu, n, v, 0.09, dif, esp); float f = 0.025 + 0.975 * pow(1.0 - clamp(dot(n, v), 0.0, 1.0), 5.0);
	vec3 c = vec3(0.022, 0.027, 0.014); ALBEDO = c; ROUGHNESS = 0.13; SPECULAR = 0.5; NORMAL = normalize((VIEW_MATRIX * vec4(n, 0.0)).xyz); solea = 0.0; AO = 0.6; EMISSION = c * dif + esp + reflejo(mu, reflect(-v, n), 0.07) * f;
}
