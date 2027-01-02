shader_type sky;
// la foto del cielo, teñida según la hora y emparejada cuando llueve; de noche se asoman estrellas entre las nubes
global uniform vec3 cielo_tono; global uniform float nublado; global uniform float noche;
uniform sampler2D foto : filter_linear, repeat_enable, hint_default_black;
uniform float energia = 0.85;
float azar(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
void sky() {
	vec3 c = texture(foto, SKY_COORDS).rgb * energia;
	if (AT_CUBEMAP_PASS) { COLOR = c; } // los reflejos se calculan una sola vez, con la tarde despejada
	else {
		float l = dot(c, vec3(0.3, 0.55, 0.15)); float h = max(EYEDIR.y, 0.0); vec3 gris = vec3(0.50, 0.54, 0.58) * mix(0.75, 1.0, smoothstep(0.0, 0.7, h)) * mix(0.82, 1.1, clamp(l, 0.0, 1.0)); c = mix(min(c, vec3(mix(40.0, 1.6, max(noche, nublado)))), gris, nublado * 0.88) * cielo_tono;
		if (noche > 0.35 && nublado < 0.6 && h > 0.05) { vec3 g = EYEDIR * 150.0; vec3 k = floor(g); float s = step(0.9972, azar(k)) * smoothstep(0.42, 0.08, length(g - k - 0.5)); c += vec3(0.75, 0.82, 1.0) * s * (0.25 + 0.75 * azar(k + 7.0)) * smoothstep(0.35, 0.9, noche) * smoothstep(0.05, 0.3, h) * (1.0 - smoothstep(0.35, 0.9, l)) * cielo_tono.b * 9.0 * (1.0 - nublado); }
		COLOR = c;
	}
}
