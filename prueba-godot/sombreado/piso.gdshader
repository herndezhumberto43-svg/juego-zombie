shader_type spatial;
// calles, banquetas, lotes y pasto: fotos mezcladas por lugar, hojas en las orillas, rayas gastadas y charcos
#include "res://sombreado/luz.gdshaderinc"
#include "res://sombreado/capas.gdshaderinc"
uniform sampler2D ruido : filter_linear_mipmap, repeat_enable;
varying flat float tipo; varying float lado;
void vertex() { mu = VERTEX; tipo = floor(CUSTOM0.x * 255.0 + 0.5); lado = 1.0 - abs(NORMAL.y); }
float raya(float x, float c, float a) { return 1.0 - smoothstep(a, a + 0.016, abs(x - c)); }
void fragment() {
	vec2 p = mu.xz + mu.y * 0.9 * lado; vec3 r = texture(ruido, p * 0.021).rgb; vec3 f = texture(ruido, p * 0.17 + 0.3).rgb;
	bool calle = tipo < 0.5; bool acera = tipo > 0.5 && tipo < 2.5; bool verde = tipo > 3.5 && tipo < 4.5 || tipo > 6.5; vec2 q = abs(fract((p + 60.0) / 120.0) - 0.5) * 120.0; float m = min(q.x, q.y); // distancia al eje de la calle
	float capa = calle ? C_ASFALTO : acera ? C_CONCRETO : verde ? C_PASTO : C_CONCRETO; float med = calle ? 3.0 : acera ? 2.2 : verde ? 2.4 : 3.1; vec3 tono = calle ? vec3(0.118, 0.115, 0.108) : acera ? vec3(0.235, 0.222, 0.2) : verde ? vec3(0.105, 0.098, 0.05) : vec3(0.185, 0.175, 0.157);
	float k = smoothstep(0.35, 0.65, r.g); vec2 u = p / med; vec2 u2 = mat2(vec2(0.819, 0.574), vec2(-0.574, 0.819)) * p / (med * 1.73); float capa2 = verde ? C_TIERRA : (acera || calle ? capa : C_TIERRA); vec3 tono2 = verde ? vec3(0.19, 0.155, 0.1) : (acera || calle ? tono : vec3(0.15, 0.13, 0.1)); if (!verde && !acera && !calle) { k = smoothstep(0.58, 0.74, r.g * 0.7 + f.r * 0.35); }
	vec3 c = mix(texture(tc, vec3(u, capa)).rgb * INV[int(capa)] * tono, texture(tc, vec3(u2, capa2)).rgb * INV[int(capa2)] * tono2, k); vec3 n = texture(tn, vec3(k < 0.5 ? u : u2, k < 0.5 ? capa : capa2)).rgb;
	c *= mix(0.72, 1.24, r.r) * mix(0.9, 1.08, f.b); float rug = mix(0.94, 0.8, f.g); float prof = 1.0; float plano = 1.0 - lado;
	if (calle) {
		bool ns = q.x < q.y; float x = ns ? q.x : q.y; float y = ns ? q.y : q.x; float l = ns ? p.y : p.x; float libre = step(15.6, y); float cruce = step(10.2, y) * step(y, 13.4) * step(x, 8.2) * step(0.5, fract((ns ? p.x : p.y) * 0.9 + 0.25)); // paso de peatones en cada esquina
		float d = raya(x, 0.14, 0.055) + raya(x, 4.5, 0.05) * step(fract(l / 9.0), 0.42) + raya(x, 8.55, 0.05); float alto = step(14.4, y) * step(y, 14.85) * step(x, 8.2); vec3 pint = x < 1.0 && libre > 0.5 ? vec3(0.44, 0.28, 0.05) : vec3(0.42, 0.41, 0.38);
		float gasto = smoothstep(0.22, 0.6, f.r * 0.65 + f.b * 0.5) * 0.8; c = mix(c, pint * mix(0.75, 1.0, f.g), clamp(d * libre + cruce + alto, 0.0, 1.0) * gasto); c *= mix(1.0, 0.72, smoothstep(0.63, 0.66, r.b));
	} else if (acera) { vec2 j = abs(fract(vec2((m - 9.0) / 1.333, (q.x < q.y ? p.y : p.x) / 1.5)) - 0.5); c *= 1.0 - 0.6 * smoothstep(0.487, 0.497, max(j.x, j.y)) * plano; }
	else if (tipo > 4.5 && tipo < 6.5) { vec2 j = abs(fract(p / 2.4) - 0.5); c *= 1.0 - 0.5 * smoothstep(0.49, 0.497, max(j.x, j.y)); }
	vec3 lz = texture(mapa_luz, mu.xz / 768.0 + 0.5).rgb; float afuera = max(abs(mu.x), abs(mu.z)) > 382.0 ? 1.0 : 0.0; float ao = mix(lz.r, 1.0, afuera);
	float orilla = calle ? smoothstep(6.6, 8.9, m) : acera ? smoothstep(11.4, 13.0, m) * 0.8 : 0.25; float hk = plano * smoothstep(0.62, 0.78, f.r * 0.55 + r.b * 0.3 + orilla * 0.34 + (1.0 - ao) * 0.12); vec3 h = texture(tc, vec3(p / 1.9, C_HOJAS)).rgb * vec3(0.34, 0.29, 0.22);
	c = mix(c, h, hk * 0.92); rug = mix(rug, 0.9, hk); float a = r.g * 0.62 + f.g * 0.16 + (calle ? smoothstep(6.0, 8.8, m) * 0.15 : 0.0); float seco = verde ? 0.0 : 1.0; float moj = smoothstep(0.46, 0.62, a) * seco; float ch = smoothstep(0.625, 0.665, a - hk * 0.08) * plano * seco;
	c *= mix(1.0, 0.52, moj); rug = mix(rug, 0.42, moj); rug = mix(rug, 0.10, ch); c *= mix(1.0, 0.55, ch); prof = mix(prof, 0.06, ch);
	ALBEDO = c; NORMAL_MAP = n; NORMAL_MAP_DEPTH = prof; ROUGHNESS = rug; SPECULAR = mix(mix(0.35, 0.40, moj), 0.13, ch); AO = ao; solea = al_sol(mu + vec3(0.0, 0.12, 0.0));
}
