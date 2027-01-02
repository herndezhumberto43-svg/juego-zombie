shader_type spatial;
// carreteras, brechas y vía: cinta con orillas que se pierden en el terreno, rayas gastadas, grietas y parches
#include "res://sombreado/luz.gdshaderinc"
#include "res://sombreado/capas.gdshaderinc"
uniform sampler2D tinte : source_color, filter_linear, repeat_disable;
uniform sampler2D ruido : filter_linear_mipmap, repeat_enable;
varying vec3 info; varying float lejos;
uniform float jala = 0.016; // de lejos se acerca un poco a la cámara para que el terreno, que allá es menos fino, no lo tape
void vertex() { mu = VERTEX; info = vec3(UV2.x, floor(UV2.y + 0.05), fract(UV2.y) * 200.0); lejos = distance(mu, CAMERA_POSITION_WORLD); VERTEX = mix(VERTEX, CAMERA_POSITION_WORLD, jala * smoothstep(90.0, 320.0, lejos)); }
float raya(float x, float a) { return 1.0 - smoothstep(a, a + 0.018 + lejos * 0.0012, abs(x)); }
void fragment() {
	float x = UV.x; float l = UV.y; float h = info.z * 0.5; float cl = info.y; vec2 p = mu.xz; vec3 r = texture(ruido, p * 0.021).rgb; vec3 f = texture(ruido, p * 0.17 + 0.3).rgb; vec3 t = texture(tinte, p / 6400.0 + 0.5).rgb; float o = h - abs(x) + (f.g - 0.5) * 0.9 + (r.g - 0.5) * 0.7; // lo que falta para la orilla
	vec3 c; vec3 n; float rug = 0.9; float cerca = 1.0 - smoothstep(60.0, 160.0, lejos);
	if (cl < 0.5) {
		c = texture(tc, vec3(vec2(x, l) / 3.0, C_ASFALTO)).rgb * INV[int(C_ASFALTO)] * vec3(0.120, 0.116, 0.108); n = texture(tn, vec3(vec2(x, l) / 3.0, C_ASFALTO)).rgb; c *= mix(0.74, 1.24, r.r) * (1.0 - 0.16 * smoothstep(0.9, 0.0, abs(abs(x) - 1.9)) * (1.0 - f.b * 0.5)); rug = mix(0.92, 0.72, f.g); c *= mix(1.0, 0.68, smoothstep(0.64, 0.665, r.b)); // parches
		float g = raya(x, 0.07) * step(fract(l / 8.0), 0.5) + raya(abs(x) - (h - 0.45), 0.06); vec3 pi = abs(x) < 1.0 ? vec3(0.44, 0.29, 0.06) : vec3(0.42, 0.41, 0.38); c = mix(c, pi * mix(0.75, 1.0, f.g), clamp(g, 0.0, 1.0) * info.x * smoothstep(0.24, 0.6, f.r * 0.65 + f.b * 0.5) * 0.8);
		float m = smoothstep(0.42, 0.0, o); vec2 u = p / 2.6; c = mix(c, texture(tc, vec3(u, C_GRAVA)).rgb * INV[int(C_GRAVA)] * mix(t, vec3(0.17, 0.145, 0.11), 0.45), m); n = mix(n, texture(tn, vec3(u, C_GRAVA)).rgb, m); rug = mix(rug, 0.95, m);
	} else {
		float via = step(1.5, cl); vec2 u = p / 2.4; float hue = smoothstep(0.75, 0.25, abs(abs(x) - 0.85) + (f.b - 0.5) * 0.3); vec3 tono = mix(vec3(0.185, 0.145, 0.098), vec3(0.155, 0.145, 0.13), via); float ca = via > 0.5 ? C_GRAVA : C_TIERRA;
		c = texture(tc, vec3(u, ca)).rgb * INV[int(ca)] * tono * mix(0.8, 1.15, r.r); n = texture(tn, vec3(u, ca)).rgb; c *= 1.0 - 0.22 * hue * (1.0 - via); float m = max(smoothstep(0.9, 0.1, o), (1.0 - via) * smoothstep(0.5, 0.1, abs(x) + (f.r - 0.5) * 0.5) * 0.7); vec2 w = mat2(vec2(0.819, 0.574), vec2(-0.574, 0.819)) * p / 2.3; c = mix(c, texture(tc, vec3(w, C_PASTO)).rgb * INV[int(C_PASTO)] * t, m); n = mix(n, texture(tn, vec3(w, C_PASTO)).rgb, m);
	}
	c = mix(c, t, smoothstep(h + 0.2, h + 1.0, abs(x)) * 0.8); vec2 q = (n.rg * 2.0 - 1.0) * cerca; vec3 nw = normalize((INV_VIEW_MATRIX * vec4(NORMAL, 0.0)).xyz); NORMAL = normalize((VIEW_MATRIX * vec4(normalize(nw + vec3(q.x, 0.0, q.y)), 0.0)).xyz);
	if (mojado > 0.01) { empapa(c, rug, cl < 0.5 ? 1.0 : 0.72, mu, r.g * 0.6 + f.g * 0.4); }
	ALBEDO = c; ROUGHNESS = mix(0.95, rug, cerca); SPECULAR = 0.35; vec3 lz = textureLod(campo_luz, p / 6400.0 + 0.5, clamp(log2(lejos / 400.0), 0.0, 3.0)).rgb; float al = clamp(sobre(mu), 0.0, 30.0) * step(0.8, sobre(mu)); solea = sol_campo(mu + vec3(0.0, 0.1, 0.0), al, lz); AO = cielo_campo(mu, al, lz);
}
