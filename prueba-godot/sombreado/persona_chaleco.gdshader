shader_type spatial;
render_mode cull_disabled;
// chaleco táctico: la tela del pecho un poco más afuera, recortada con forma de chaleco
#define CHALECO
#include "res://sombreado/persona.gdshaderinc"
uniform vec4 corte = vec4(0.0, 0.18, 0.95, 1.42); // centro, medio ancho de hombros, cintura y altura de los hombros
void fragment() {
	float x = abs(rp.x - corte.x); float y = rp.y; float A = corte.y; float h = corte.w;
	float costado = mix(A * 1.1, A * 0.74, smoothstep(h - 0.20, h - 0.07, y)); float cuello = mix(0.0, A * 0.46, smoothstep(h - 0.05, h + 0.005, y) * (rp.z > 0.0 ? 1.0 : 0.0) + smoothstep(h - 0.01, h + 0.03, y) * (rp.z > 0.0 ? 0.0 : 1.0));
	float d = min(min(y - corte.z - 0.035, costado - x), min(x - cuello + (cuello < 0.001 ? 1.0 : 0.0), h + 0.075 - y)); if (d < 0.0) discard;
	float u = (y - corte.z) / 0.034; float cinta = smoothstep(0.16, 0.22, fract(u)) * (1.0 - smoothstep(0.78, 0.84, fract(u))) * step(corte.z + 0.06, y) * step(y, h - 0.10); float puntada = smoothstep(0.03, 0.06, abs(fract(x / 0.038) - 0.5)); 
	vec3 c = mix(vec3(0.062, 0.071, 0.037), vec3(0.090, 0.100, 0.052) * mix(0.55, 1.0, puntada), cinta); c = mix(vec3(0.028, 0.031, 0.019), c, smoothstep(0.007, 0.010, d));
	ALBEDO = (FRONT_FACING ? c : c * 0.35) * tinte; ROUGHNESS = 0.92; AO = ci * mix(0.6, 1.0, cinta); SPECULAR = 0.3; if (!FRONT_FACING) NORMAL = -NORMAL;
}
