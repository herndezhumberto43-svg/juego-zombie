shader_type spatial;
render_mode cull_disabled;
// árboles: tronco y láminas de hojas en un solo dibujo. La sombra de la copa ya viene en el mapa de sombra de la ciudad
#include "res://sombreado/luz_mapas.gdshaderinc"
global uniform float rebote;
uniform sampler2D tc : source_color, filter_linear_mipmap;
uniform float viento = 1.0;
instance uniform vec3 pintura = vec3(1.0);
varying highp vec3 mu; varying float solea; varying float ci; varying float hoja;
void vertex() {
	hoja = UV.y > 0.5 && UV.x > 0.5 && UV.x < 0.75 ? 0.0 : 1.0;
	highp vec3 m = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz; float a = clamp(VERTEX.y * 0.14, 0.0, 1.2) * viento;
	VERTEX += (vec3(sin(TIME * 0.9 + m.x * 0.35), 0.0, cos(TIME * 0.75 + m.z * 0.33)) * 0.05 * a + hoja * vec3(sin(TIME * 2.3 + m.x * 2.1 + m.y), cos(TIME * 2.7 + m.z * 1.9), sin(TIME * 1.9 + m.y * 2.3)) * 0.018) * a;
	mu = m; ci = mix(cielo(m), 1.0, hoja * 0.35);
}
void fragment() {
	vec4 t = texture(tc, UV); vec3 g = cross(dFdx(VERTEX), dFdy(VERTEX)); float canto = abs(dot(g, VIEW)) / max(length(g), 1e-9); // una lámina vista de canto no se dibuja
	if (t.a < 0.4 + hoja * 0.6 * (1.0 - smoothstep(0.10, 0.34, canto))) { discard; }
	if (hoja > 0.5 && t.a < 2.2 - length(VERTEX) * 0.8) { discard; } // la hoja pegada a la cámara no tapa la vista
	vec3 n = normalize(NORMAL); if (hoja < 0.5 && !FRONT_FACING) { n = -n; }
	NORMAL = n; ALBEDO = t.rgb * COLOR.rgb * mix(vec3(1.0), pintura, hoja); ROUGHNESS = 0.9; SPECULAR = 0.25;
	solea = al_sol(mu + vec3(0.37, 0.47, -0.8) * 0.5) * mix(1.0, COLOR.a, 0.6); AO = COLOR.a * ci; BACKLIGHT = vec3(hoja);
}
void light() {
	float at = ATTENUATION * (LIGHT_IS_DIRECTIONAL ? solea : 1.0); float nl = dot(NORMAL, LIGHT); float h = BACKLIGHT.r;
	float d = mix(clamp(nl, 0.0, 1.0), clamp(nl * 0.65 + 0.35, 0.0, 1.0), h);
	DIFFUSE_LIGHT += LIGHT_COLOR * (at * d * 0.3183); // la luz que atraviesa la hoja
	DIFFUSE_LIGHT += LIGHT_COLOR * vec3(1.0, 1.05, 0.45) * (at * h * 0.3183 * 0.55 * pow(clamp(dot(VIEW, -LIGHT), 0.0, 1.0), 3.0));
}
