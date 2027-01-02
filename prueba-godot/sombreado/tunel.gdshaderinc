// Luz de la alcantarilla. No hay sol ni cielo: cada tramo sabe dónde están las lámparas que le tocan y cuánto alumbran,
// y aquí se calcula su luz, su brillo en lo mojado y su reflejo en el agua, sin luces de verdad.
#include "res://sombreado/luz.gdshaderinc"
instance uniform vec4 l0 = vec4(0.0); // lugar (x, z), fuerza y qué tan fría es (0 = foco, 1 = luz de la calle)
instance uniform vec4 l1 = vec4(0.0);
instance uniform vec4 l2 = vec4(0.0);
instance uniform vec4 l3 = vec4(0.0);
instance uniform vec4 l4 = vec4(0.0);
const float PISO = -300.0;
vec3 tono(float f) { return mix(vec3(1.0, 0.74, 0.40), vec3(0.58, 0.78, 1.0), f); }
float alto_de(vec4 l) { return PISO + mix(3.30, 3.0, l.w); }
void lampara(vec4 l, highp vec3 p, vec3 n, vec3 v, float r, inout vec3 dif, inout vec3 esp) {
	if (l.z <= 0.0) { return; }
	highp vec3 a = vec3(l.x, alto_de(l), l.y) - p; float d = max(length(a), 0.15); vec3 L = a / d; float nl = clamp(dot(n, L), 0.0, 1.0); float e = l.z / (1.0 + d * d * 0.16); vec3 t = tono(l.w);
	dif += t * (e * (nl * 0.92 + 0.10) + l.z * 0.035 * exp(-d * 0.16)); // lo directo y lo que rebota en las paredes
	vec3 h = normalize(L + v); float nh = clamp(dot(n, h), 0.0, 1.0); float a2 = max(r * r * r * r, 0.0006); float q = nh * nh * (a2 - 1.0) + 1.0; esp += t * (e * nl * min(a2 / (q * q), 9.0) * 0.05);
}
void lamparas(highp vec3 p, vec3 n, vec3 v, float r, out vec3 dif, out vec3 esp) { dif = vec3(0.0); esp = vec3(0.0); lampara(l0, p, n, v, r, dif, esp); lampara(l1, p, n, v, r, dif, esp); lampara(l2, p, n, v, r, dif, esp); lampara(l3, p, n, v, r, dif, esp); lampara(l4, p, n, v, r, dif, esp); }
vec3 foco(vec4 l, highp vec3 q, float ab) { if (l.z <= 0.0) { return vec3(0.0); } vec2 e = q.xz - l.xy; float d = dot(e, e); return tono(l.w) * l.z * (exp(-d * ab) * 2.2 * min(1.0, ab * 0.5) + exp(-sqrt(d) * 0.42) * 0.11); }
vec3 reflejo(highp vec3 p, vec3 R, float r) { // qué se ve en el agua hacia allá: las lámparas del techo y la bóveda que alumbran
	float t = (PISO + 3.25 - p.y) / max(R.y, 0.02); highp vec3 q = p + R * min(t, 60.0); float ab = 1.0 / (0.05 + t * t * r * r * 0.5); return foco(l0, q, ab) + foco(l1, q, ab) + foco(l2, q, ab) + foco(l3, q, ab) + foco(l4, q, ab);
}
