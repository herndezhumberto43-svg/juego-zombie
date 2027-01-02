shader_type spatial;
// muros, bóveda, banquetas, tubos y lámparas de la alcantarilla
#include "res://sombreado/tunel.gdshaderinc"
#include "res://sombreado/capas.gdshaderinc"
uniform sampler2D ruido : filter_linear_mipmap, repeat_enable;
varying flat vec4 d; varying vec4 co; varying vec3 no;
void vertex() { mu = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz; no = mat3(MODEL_MATRIX) * NORMAL; d = CUSTOM0 * 255.0; d.x = floor(d.x + 0.5); co = vec4(COLOR.rgb * COLOR.rgb, COLOR.a); }
void fragment() {
	vec3 t = texture(tc, vec3(UV, d.x)).rgb * INV[int(d.x)]; vec3 m = texture(tn, vec3(UV, d.x)).rgb; float h = mu.y - PISO; vec3 r = texture(ruido, (mu.xz + vec2(h * 0.9, h * 0.45)) * 0.071).rgb; vec3 r2 = texture(ruido, vec2((mu.x + mu.z) * 0.23, h * 0.021 + 0.3)).rgb; // manchas y escurridas
	float plano = smoothstep(0.75, 0.95, no.y) * step(h, 0.3); float pared = 1.0 - smoothstep(0.35, 0.7, abs(no.y));
	float corre = pared * smoothstep(0.54, 0.80, r2.g) * smoothstep(0.35, 0.65, r.g) * smoothstep(0.2, 1.4, h); float musgo = (1.0 - smoothstep(0.02, 0.75 + r.g * 0.7, h)) * (1.0 - plano) * smoothstep(0.35, 0.6, r.b + 0.12);
	vec3 c = t * co.rgb * mix(0.62, 1.25, r.r); c = mix(c, c * vec3(0.34, 0.36, 0.30), corre * 0.7); c = mix(c, vec3(0.030, 0.042, 0.014) * (0.5 + t.g), musgo * 0.72);
	float charco = plano * smoothstep(0.50, 0.58, texture(ruido, mu.xz * 0.083 + 0.17).g); float ru = clamp(mix(d.y / 255.0, m.b, 0.6) - corre * 0.38 - musgo * 0.2 - 0.10, 0.16, 1.0); ru = mix(ru, 0.05, charco); c *= mix(1.0, 0.38, charco);
	m.xy = mix(m.xy, vec2(0.5), charco * 0.93); NORMAL_MAP = m; NORMAL_MAP_DEPTH = 1.35; vec3 tt = normalize(TANGENT); vec3 bb = normalize(BINORMAL); vec3 nm = m * 2.0 - 1.0; nm.xy *= 1.35; nm.z = sqrt(max(0.0, 1.0 - min(dot(nm.xy, nm.xy), 1.0))); vec3 N = normalize(tt * nm.x + bb * nm.y + NORMAL * nm.z);
	mat3 im = mat3(INV_VIEW_MATRIX); vec3 nn = normalize(im * N); vec3 vv = normalize(im * VIEW); vec3 dif; vec3 esp; lamparas(mu, nn, vv, ru, dif, esp); c = min(c, vec3(0.7));
	ALBEDO = c; ROUGHNESS = ru; METALLIC = d.z / 255.0; SPECULAR = 0.4; AO = co.a; solea = 0.0;
	vec3 e = c * dif * co.a + esp * co.a * mix(0.35, 1.0, max(corre, charco));
	if (charco > 0.01) { vec3 R = reflect(-vv, normalize(mix(nn, vec3(0.0, 1.0, 0.0), 0.9))); float f = 0.03 + 0.97 * pow(1.0 - clamp(vv.y, 0.0, 1.0), 5.0); e += reflejo(mu, R, 0.05) * f * charco; }
	if (d.w > 128.0) { e = mix(tono(l0.w), vec3(1.0), 0.45) * co.rgb * (0.03 + l0.z * 1.15); } // el vidrio de la lámpara
	EMISSION = e;
}
