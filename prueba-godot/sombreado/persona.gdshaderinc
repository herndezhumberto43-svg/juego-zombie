// Cuerpos movidos por la tarjeta gráfica: los huesos ya mezclados están en "paleta" (matriz 3x4 por hueso, una fila por cuerpo)
#include "res://sombreado/luz.gdshaderinc"
uniform highp sampler2D paleta : filter_nearest, repeat_disable;
uniform sampler2D tc : source_color, filter_linear_mipmap;
uniform sampler2D tn : hint_normal, filter_linear_mipmap;
uniform sampler2D to : hint_default_white, filter_linear_mipmap;
uniform float relieve = 1.15;
instance uniform float fila = 0.0;
instance uniform vec3 tinte = vec3(1.0);
varying float ci; // cuánto cielo lo alumbra
#ifdef ROPA
uniform int zona[128];
uniform float esc = 1.0;
varying vec3 zo; // x camisa, y pantalón, z altura
#endif
#ifdef CHALECO
varying vec3 rp; // el lugar de cada punto con el cuerpo en descanso
#endif
void vertex() {
#ifdef CHALECO
	rp = VERTEX;
#endif
#ifdef ROPA
	{ ivec4 h = ivec4(CUSTOM0 * 255.0 + 0.5); int b0 = h.x; float m = CUSTOM1.x; if (CUSTOM1.y > m) { m = CUSTOM1.y; b0 = h.y; } if (CUSTOM1.z > m) { m = CUSTOM1.z; b0 = h.z; } if (CUSTOM1.w > m) { b0 = h.w; }
	int q = zona[min(b0, 127)]; float y = VERTEX.y * esc; zo = vec3(q == 1 || (q == 2 && y > 0.94) ? 1.0 : 0.0, q == 4 || (q == 2 && y < 1.08) ? 1.0 : 0.0, q == 1 ? 9.0 : y); }
#endif
	ivec4 b = ivec4(CUSTOM0 * 255.0 + 0.5) * 3; vec4 w = CUSTOM1; int f = int(fila + 0.5); vec4 x = vec4(0.0), y = vec4(0.0), z = vec4(0.0);
	for (int i = 0; i < 4; i++) { if (w[i] > 0.0) { x += texelFetch(paleta, ivec2(b[i], f), 0) * w[i]; y += texelFetch(paleta, ivec2(b[i] + 1, f), 0) * w[i]; z += texelFetch(paleta, ivec2(b[i] + 2, f), 0) * w[i]; } }
	vec4 v = vec4(VERTEX, 1.0); VERTEX = vec3(dot(x, v), dot(y, v), dot(z, v));
	NORMAL = normalize(vec3(dot(x.xyz, NORMAL), dot(y.xyz, NORMAL), dot(z.xyz, NORMAL)));
	TANGENT = normalize(vec3(dot(x.xyz, TANGENT), dot(y.xyz, TANGENT), dot(z.xyz, TANGENT)));
	BINORMAL = normalize(vec3(dot(x.xyz, BINORMAL), dot(y.xyz, BINORMAL), dot(z.xyz, BINORMAL)));
	mu = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz; vec3 nm = mat3(MODEL_MATRIX) * NORMAL; solea = al_sol(mu + nm * 0.25); ci = cielo(mu) * mix(0.5, 1.0, smoothstep(-0.9, 0.7, nm.y));
}
