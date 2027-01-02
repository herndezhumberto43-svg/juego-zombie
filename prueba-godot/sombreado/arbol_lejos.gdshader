shader_type spatial;
render_mode unshaded, cull_disabled, shadows_disabled, world_vertex_coords;
// árboles lejanos: una lámina con la foto del árbol entero que siempre mira a la cámara. Los cercanos se esconden aquí y se dibujan completos
#include "res://sombreado/luz_mapas.gdshaderinc"
global uniform vec4 arbol_ahi; // centro, hasta dónde van completos los pinos y los de hoja ancha
uniform sampler2D tc : source_color, filter_linear_mipmap, repeat_disable;
uniform float hasta = 640.0;
const vec3 SOL = vec3(0.3731, 0.4695, -0.8002);
varying vec3 luz;
void vertex() {
	highp vec3 o = MODEL_MATRIX[3].xyz; float ho = step(0.5, COLOR.a); float d = distance(o.xz, arbol_ahi.xy); vec2 f = normalize(CAMERA_POSITION_WORLD.xz - o.xz); vec3 r = vec3(f.y, 0.0, -f.x); float x = UV.x - 0.5; float y = 1.0 - UV.y;
	float e = d < (ho > 0.5 ? arbol_ahi.w : arbol_ahi.z) ? 0.0 : 1.0 - smoothstep(hasta * 0.86, hasta, d); float sx = length(MODEL_MATRIX[0].xyz); float sy = MODEL_MATRIX[1].y; VERTEX = o + e * (r * (x * mix(4.76, 11.3, ho) * sx) + vec3(0.0, (y * mix(8.83, 8.87, ho) - 0.06) * sy, 0.0));
	vec3 n = normalize(r * x * 2.2 + vec3(f.x, 0.0, f.y) * 0.75 + vec3(0.0, 0.15 + y * 0.5, 0.0)); float w = clamp(dot(n, SOL) * 0.6 + 0.4, 0.0, 1.0); vec3 l = textureLod(campo_luz, o.xz / 6400.0 + 0.5, 0.0).rgb; float s = mix(l.r, 1.0, 0.25 * y) * mix(mix(l.g, 1.0, 0.35), 1.0, y);
	luz = (luz_sombra * mix(0.35, 1.0, mix(l.b, 1.0, y)) + luz_sol * vec3(1.0, 0.97, 0.8) * (s * w * 1.35)) * COLOR.rgb; luz += linterna(MODEL_MATRIX[3].xyz + vec3(0.0, 1.5, 0.0), 0.6) * COLOR.rgb; float u = MODEL_MATRIX[0].x < 0.0 ? 1.0 - UV.x : UV.x; UV = vec2((clamp(u, 0.006, 0.994) + ho) * 0.5, clamp(UV.y, 0.004, 0.996));
}
void fragment() { vec4 t = texture(tc, UV); if (t.a < 0.42) { discard; } ALBEDO = t.rgb * luz; }
