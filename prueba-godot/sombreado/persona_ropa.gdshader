shader_type spatial;
// el protagonista con ropa de la tienda: otro color de camisa y de pantalón, con la misma tela
#define ROPA
#include "res://sombreado/persona.gdshaderinc"
uniform vec3 arriba = vec3(0.5);
uniform vec3 abajo = vec3(0.3);
uniform float contraste = 1.0;
uniform vec4 tela = vec4(1.02, 0.19, 0.055, 0.08); // orilla de la camisa, orilla de la bota, brillo medio de la camisa y del pantalón
uniform bool mujer = false;
void fragment() {
	vec3 o = texture(to, UV).rgb; vec3 c = texture(tc, UV).rgb; float L = dot(c, vec3(0.2126, 0.7152, 0.0722)); float rg = c.r / max(c.g, 0.002); float vh = zo.z;
	float a = clamp(zo.x * step(tela.x, vh) * (mujer ? 1.0 - smoothstep(0.09, 0.17, L) : smoothstep(2.6, 3.7, rg)), 0.0, 1.0);
	float p = clamp(zo.y * step(tela.y, vh) * step(vh, tela.x) * (mujer ? step(vh, 0.985) : 1.0 - smoothstep(1.4, 1.9, rg)), 0.0, 1.0);
	c = mix(c, arriba * min(pow(max(L, 0.0005) / tela.z, contraste), 2.4), a); c = mix(c, abajo * min(pow(max(L, 0.0005) / tela.w, min(contraste, 0.8)), 2.2), p);
	ALBEDO = c * tinte; NORMAL_MAP = texture(tn, UV).xyz; NORMAL_MAP_DEPTH = relieve; ROUGHNESS = o.g; AO = o.r * ci; SPECULAR = 0.4;
}
