shader_type spatial;
render_mode world_vertex_coords, blend_mix, depth_draw_never, cull_back, shadows_disabled;
// agua turbia, verde y café: refleja el cielo, se mueve con ondas finas y en la orilla deja ver el fondo
#include "res://sombreado/luz.gdshaderinc"
uniform sampler2D ondas : hint_normal, filter_linear_mipmap, repeat_enable;
varying float lejos;
void vertex() { mu = VERTEX; lejos = distance(VERTEX, CAMERA_POSITION_WORLD); NORMAL = vec3(0.0, 1.0, 0.0); }
void fragment() {
	vec2 um = clamp(mu.xz, -3200.0, 3200.0); float hondo = -0.42 - textureLod(campo_alto, (um + 3202.5) / 6405.0, 0.0).r; // más allá del mapa sigue igual que en la orilla
	float fuera = step(3195.0, max(abs(mu.x), abs(mu.z))) * step(0.3, hondo); float mar = smoothstep(2500.0, 2900.0, mu.x); float t = TIME;
	vec2 a = texture(ondas, mu.xz * 0.11 + vec2(0.012, 0.031) * t).rg * 2.0 - 1.0; vec2 b = texture(ondas, mu.zx * 0.043 - vec2(0.009, 0.014) * t).rg * 2.0 - 1.0; vec2 n = (a + b * 1.3) * mix(0.16, 0.30, mar) / (1.0 + lejos * 0.012);
	float esp = (1.0 - smoothstep(0.02, 0.26 + 0.10 * b.x, hondo)) * smoothstep(0.35, 0.75, 0.5 + a.x * 0.8 + b.y * 0.6) * mix(0.25, 0.9, mar); // espuma de la orilla
	vec3 c = mix(vec3(0.030, 0.034, 0.018), vec3(0.010, 0.026, 0.028), mar); ALBEDO = mix(c, vec3(0.45, 0.44, 0.40), esp); NORMAL = normalize((VIEW_MATRIX * vec4(n.x, 1.0, n.y, 0.0)).xyz); ROUGHNESS = mix(0.10, 0.28, smoothstep(40.0, 400.0, lejos)); SPECULAR = 0.5; solea = sol_campo(mu + vec3(0.0, 0.3, 0.0), 0.3, textureLod(campo_luz, clamp(um / 6400.0 + 0.5, 0.001, 0.999), 0.0).rgb); AO = mix(0.45, 1.0, solea); ALPHA = fuera > 0.5 ? 1.0 - smoothstep(350.0, 1450.0, lejos) : clamp(smoothstep(0.0, 0.5, hondo) * 0.55 + smoothstep(0.3, 1.1, hondo) * 0.42 + esp * 0.5, 0.0, 0.97);
}
