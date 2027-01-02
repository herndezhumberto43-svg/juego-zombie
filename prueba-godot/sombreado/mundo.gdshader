shader_type spatial;
// muros, techos, muebles y mercancía: una sola pasada por zona
#include "res://sombreado/luz.gdshaderinc"
#include "res://sombreado/capas.gdshaderinc"
uniform sampler2D ruido : filter_linear_mipmap, repeat_enable;
uniform float idioma = 0.0;
varying flat vec4 d; varying vec4 co;
void vertex() { mu = VERTEX; d = CUSTOM0 * 255.0; d.x = floor(d.x + 0.5); if (d.x == C_LETREROS && idioma > 0.5) { d.x = C_LETREROS_EN; } if (d.x == C_LETRAS_C && idioma > 0.5) { d.x = C_LETRAS_C_EN; } if (d.x == C_LETRAS_NA && idioma > 0.5) { d.x = C_LETRAS_NA_EN; } co = vec4(COLOR.rgb * COLOR.rgb, COLOR.a); }
void fragment() {
	vec3 t = texture(tc, vec3(UV, d.x)).rgb * INV[int(d.x)]; vec3 n = texture(tn, vec3(UV, d.x)).rgb; vec3 r = texture(ruido, (mu.xz + mu.y * vec2(0.63, 0.37)) * 0.043).rgb;
	float sucio = d.x >= C_LETREROS ? 1.0 : mix(0.74, 1.24, r.r) * mix(0.9, 1.08, r.b); float pie = mix(0.72, 1.0, smoothstep(0.0, 1.1, mu.y + r.g * 0.8 - 0.3));
	ALBEDO = min(t * co.rgb * sucio * pie, vec3(0.85)); NORMAL_MAP = n; NORMAL_MAP_DEPTH = 1.0; ROUGHNESS = clamp(mix(d.y / 255.0, n.b, 0.6), 0.08, 1.0); METALLIC = d.z / 255.0; SPECULAR = 0.35;
	if (mojado > 0.01) { vec3 c = ALBEDO; float g = ROUGHNESS; empapa(c, g, (mat3(INV_VIEW_MATRIX) * NORMAL).y, mu, r.g); ALBEDO = c; ROUGHNESS = g; }
	solea = al_sol(mu + mat3(INV_VIEW_MATRIX) * NORMAL * 0.55); AO = co.a; if (d.w > 128.0) { EMISSION = co.rgb * 0.9; }
}
