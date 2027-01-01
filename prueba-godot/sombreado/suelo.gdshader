shader_type spatial;
// calle y banquetas: fotos mezcladas en coordenadas del mundo, hojas en las orillas, rayas gastadas y charcos
uniform sampler2D ac : source_color, filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D an : hint_normal, filter_linear_mipmap, repeat_enable;
uniform sampler2D hc : source_color, filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D ruido : filter_linear_mipmap, repeat_enable;
uniform float medida = 2.8;
uniform vec3 color : source_color = vec3(1.0);
uniform float calle = 1.0;      // 1 calle, 0 banqueta
uniform float charcos = 1.0;
uniform float hojas = 1.0;
uniform float losas = 0.0;      // juntas de la banqueta
varying vec3 m; varying float lado;
void vertex() { m = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz; lado = 1.0 - abs(NORMAL.y); m.x += m.y * 0.9 * lado * sign(m.x); }
void fragment() {
	vec2 p = m.xz; vec3 r = texture(ruido, p * 0.021).rgb; vec3 f = texture(ruido, p * 0.17 + 0.3).rgb;
	vec2 u = p / medida; vec2 u2 = mat2(vec2(0.819, 0.574), vec2(-0.574, 0.819)) * p / (medida * 1.73); float k = smoothstep(0.35, 0.65, r.g);
	vec3 c = mix(texture(ac, u).rgb, texture(ac, u2).rgb, k) * color; vec3 n = mix(texture(an, u).xyz, texture(an, u2).xyz, k);
	c *= mix(0.72, 1.22, r.r) * mix(0.9, 1.08, f.b); float rug = mix(0.92, 0.78, f.g); float prof = 1.0;
	float x = abs(p.x); float plano = 1.0 - lado;
	if (calle > 0.5) { // rayas amarillas del centro, orilla blanca y paso de peatones
		float d = (1.0 - smoothstep(0.05, 0.065, abs(x - 0.12))) + (1.0 - smoothstep(0.05, 0.065, abs(x - 4.55)));
		float cruce = step(abs(p.y + 9.6), 1.5) * step(x, 4.4) * step(0.5, fract(p.x * 0.9 + 0.25));
		float gasto = smoothstep(0.22, 0.6, f.r * 0.65 + f.b * 0.5) * 0.8; vec3 pint = x < 1.0 ? vec3(0.50, 0.33, 0.06) : vec3(0.47, 0.46, 0.43);
		float quita = step(abs(p.y + 9.6), 1.9); c = mix(c, pint * mix(0.75, 1.0, f.g), clamp(d * (1.0 - quita) + cruce, 0.0, 1.0) * gasto);
		float parche = smoothstep(0.63, 0.66, r.b) ; c *= mix(1.0, 0.72, parche);
	} else { vec2 j = abs(fract(vec2((x - 5.1) / 1.65, p.y / 1.65)) - 0.5); float jj = smoothstep(0.487, 0.497, max(j.x, j.y)) * losas * plano; c *= 1.0 - 0.6 * jj; }
	float orilla = calle > 0.5 ? smoothstep(3.0, 5.0, x) : smoothstep(6.2, 8.4, x) * 0.8; float hk = plano * smoothstep(0.62, 0.78, f.r * 0.55 + r.b * 0.3 + orilla * 0.34) * hojas;
	vec3 h = texture(hc, p / 1.9).rgb * vec3(0.62, 0.55, 0.45); c = mix(c, h, hk * 0.92); rug = mix(rug, 0.9, hk);
	float a = r.g * 0.62 + f.g * 0.16 + (calle > 0.5 ? smoothstep(2.6, 4.9, x) * 0.17 : 0.0); float moj = smoothstep(0.44, 0.60, a) * charcos; float ch = smoothstep(0.585, 0.625, a - hk * 0.08) * charcos * plano;
	c *= mix(1.0, 0.52, moj); rug = mix(rug, 0.42, moj); rug = mix(rug, 0.045, ch); c *= mix(1.0, 0.6, ch); prof = mix(prof, 0.06, ch);
	ALBEDO = c; NORMAL_MAP = n; NORMAL_MAP_DEPTH = prof; ROUGHNESS = rug; SPECULAR = mix(0.4, 0.55, moj); METALLIC = 0.0;
}
