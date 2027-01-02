shader_type spatial;
render_mode world_vertex_coords;
// el terreno del campo: una cuadrícula que se afina cerca de quien juega. La altura sale de un mapa; el suelo mezcla fotos de
// pasto, hojarasca, tierra, arena y roca según otro mapa, y de lejos queda solo el color
#include "res://sombreado/luz.gdshaderinc"
#include "res://sombreado/capas.gdshaderinc"
uniform sampler2D alturas : filter_nearest, repeat_disable; // mitad izquierda: parte alta; derecha: parte baja
uniform sampler2D mezcla : filter_linear, repeat_disable; // hojas, tierra, arena, surcos
uniform sampler2D tinte : source_color, filter_linear, repeat_disable;
uniform sampler2D relieve : filter_linear, repeat_disable;
uniform sampler2D ruido : filter_linear_mipmap, repeat_enable;
uniform highp vec2 centro = vec2(0.0);
uniform float cardan = 120.0; // hasta dónde llega el detalle más fino
varying float lejos;
highp float alto(ivec2 q) { q = clamp(q, ivec2(0), ivec2(2560)); return dot(vec2(texelFetch(alturas, q, 0).r, texelFetch(alturas, q + ivec2(2561, 0), 0).r), vec2(652.8, 2.55)) - 8.0; }
void vertex() {
	highp float m = MODEL_MATRIX[0].x; highp vec3 o = MODEL_MATRIX[3].xyz; int e = int(m / 40.0 + 0.5); ivec2 g = ivec2(floor((VERTEX.xz - o.xz) / m * 16.0 + 0.5)); ivec2 q = ivec2(floor((o.xz + 3200.0) / 2.5 + 0.5)) + g * e;
	highp vec2 p = vec2(q) * 2.5 - 3200.0; highp float h = alto(q); ivec2 im = (g & ivec2(1)) * e; float d = distance(p, centro); float k = clamp((d / float(e) - cardan * 0.745) / (cardan * 0.25), 0.0, 1.0);
	if (im.x + im.y > 0) { if (k > 0.998) { q -= im; p = vec2(q) * 2.5 - 3200.0; h = alto(q); } else if (k > 0.0) { h = mix(h, (alto(q - im) + alto(q + im)) * 0.5, k); } } // ya aplanado se junta con su vecino: no quedan rendijas
	float den = step(max(abs(p.x), abs(p.y)), 373.0); h -= den * (0.08 + 0.3 * float(e - 1)); // debajo de la ciudad
	h -= 0.5 * step(abs(p.x + 2130.0), 553.0) * step(abs(p.y - 1750.0), 970.0); // y de Nueva Aurora
	mu = vec3(p.x, h, p.y); VERTEX = mu; lejos = distance(mu, CAMERA_POSITION_WORLD); NORMAL = vec3(0.0, 1.0, 0.0);
}
void fragment() {
	vec2 u = mu.xz / 6400.0 + 0.5; vec4 z = texture(mezcla, u); vec3 t = texture(tinte, u).rgb; vec3 l = textureLod(campo_luz, u, clamp(log2(lejos / 400.0), 0.0, 3.0)).rgb; vec2 nn = texture(relieve, u).rg * 2.0 - 1.0; vec3 n = vec3(nn.x, sqrt(max(0.02, 1.0 - dot(nn, nn))), nn.y); vec3 r = texture(ruido, mu.xz * 0.0071).rgb;
	float pen = length(n.xz) / n.y; float roca = max(smoothstep(0.62, 0.95, pen) * smoothstep(8.0, 40.0, mu.y), smoothstep(85.0, 190.0, mu.y) * smoothstep(0.22, 0.5, pen)); float ce = 1.0 - smoothstep(25.0, 120.0, lejos); vec3 c = t * mix(0.78, 1.2, r.r); float rug = 0.95; vec3 nf = n;
	if (ce > 0.0) {
		vec3 f = texture(ruido, mu.xz * 0.083 + 0.37).rgb; vec3 s = (1.0 - roca) * z.rgb; float w[5] = float[5](max(0.0, 1.0 - s.r - s.g - s.b - roca), s.r, s.g, s.b, roca); int a = 0; int b = 1;
		for (int i = 1; i < 5; i++) { if (w[i] > w[a]) { b = a; a = i; } else if (i != a && (w[i] > w[b] || b == a)) { b = i; } }
		bool dos = a == 0 && w[b] < 0.12; if (dos) { b = 0; } // donde solo hay pasto, se mezclan dos fotos distintas de pasto
		float cap[5] = float[5](C_PASTO, C_HOJAS, mu.y < 0.6 ? C_GRAVA : C_TIERRA, C_ARENA, C_ROCA); float med[5] = float[5](2.3, 2.1, 2.6, 2.7, 6.5);
		float k = clamp(0.5 - (w[a] - w[b] + (f.r - 0.5) * (a < b ? 1.1 : -1.1)) * 2.6, 0.0, 1.0); if (dos) { k = smoothstep(0.38, 0.62, r.g * 0.6 + f.g * 0.4); } vec2 v = abs(n.x) > abs(n.z) ? mu.zy : mu.xy; vec2 pa = (a == 4 && pen > 0.8 ? v : mu.xz) / med[a]; vec2 pb = dos ? mat2(vec2(0.819, 0.574), vec2(-0.574, 0.819)) * mu.xz / 3.7 : (b == 4 && pen > 0.8 ? v : mu.xz) / med[b]; int ia = int(cap[a]); if (dos) { cap[0] = C_PRADO; } int ib = int(cap[b]);
		vec3 da = texture(tc, vec3(pa, float(ia))).rgb * INV[ia]; vec3 ra = texture(tn, vec3(pa, float(ia))).rgb; if (k > 0.02) { da = mix(da, texture(tc, vec3(pb, cap[b])).rgb * INV[ib], k); ra = mix(ra, texture(tn, vec3(pb, cap[b])).rgb, k); }
		da = clamp(da, vec3(0.0), vec3(6.0)); ra = clamp(ra, vec3(0.0), vec3(1.0)); da = mix(vec3(dot(da, vec3(0.333))), da, 0.65); // la orilla del detalle no debe dejar puntos negros
		c *= mix(vec3(1.0), da * mix(0.82, 1.14, f.b), ce); vec2 rr = (ra.rg * 2.0 - 1.0) * ce; float su = abs(z.a - 0.5) * 2.0;
		if (su > 0.6) { float x = (z.a > 0.5 ? mu.z : mu.x) * 6.98; float fu = ce * ce * smoothstep(0.6, 0.9, su) * (1.0 - smoothstep(40.0, 90.0, lejos)); c *= 1.0 - 0.28 * fu * (0.5 - 0.5 * sin(x)); rr += (z.a > 0.5 ? vec2(0.0, 1.0) : vec2(1.0, 0.0)) * cos(x) * -0.45 * fu; }
		nf = normalize(vec3(n.x + rr.x * n.y, n.y, n.z + rr.y * n.y)); rug = mix(rug, ra.b, 0.5 * ce); float moj = 1.0 - smoothstep(-0.3, 0.25, mu.y); c *= mix(1.0, 0.6, moj * ce); rug = mix(rug, 0.35, moj * ce);
	}
	c = mix(c, vec3(0.040, 0.050, 0.022) * mix(0.7, 1.3, r.b), smoothstep(420.0, 640.0, lejos) * smoothstep(0.02, 0.22, 1.0 - l.b) * 0.85); // de lejos, el monte se ve como copas
	if (mojado > 0.01 && ce > 0.0) { empapa(c, rug, 0.72, mu, r.g); }
	ALBEDO = c; NORMAL = normalize((VIEW_MATRIX * vec4(nf, 0.0)).xyz); ROUGHNESS = rug; SPECULAR = 0.3; solea = sol_campo(mu + vec3(0.0, 0.1, 0.0), 0.1, l); AO = cielo_campo(mu, 0.0, l);
}
