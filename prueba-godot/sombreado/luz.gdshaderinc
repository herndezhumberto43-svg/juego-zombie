// Luz común de la ciudad. El sol no calcula la sombra de los edificios: viene hecha en un mapa visto desde arriba
// (hasta qué altura llega la sombra en cada punto). Otro mapa dice cuánto cielo se ve desde el piso y desde el aire.
#include "res://sombreado/luz_mapas.gdshaderinc"
global uniform float rebote;
varying highp vec3 mu; // lugar en el mundo
varying float solea;
void light() {
	float nl = clamp(dot(NORMAL, LIGHT), 0.0, 1.0); float at = ATTENUATION * (LIGHT_IS_DIRECTIONAL ? solea : 1.0) * nl;
	if (at > 0.0) {
		DIFFUSE_LIGHT += LIGHT_COLOR * (at * 0.3183);
		vec3 h = normalize(LIGHT + VIEW); float nh = clamp(dot(NORMAL, h), 0.0, 1.0); float lh = clamp(dot(LIGHT, h), 0.0, 1.0); float a = max(ROUGHNESS * ROUGHNESS, 0.02); float a2 = a * a; float d = nh * nh * (a2 - 1.0) + 1.0;
		SPECULAR_LIGHT += LIGHT_COLOR * mix(vec3(0.04), ALBEDO, METALLIC) * (at * min(a2 / (12.566 * d * d * max(0.1, lh * lh) * (ROUGHNESS + 0.5)), 2.5) * SPECULAR_AMOUNT);
	}
}
