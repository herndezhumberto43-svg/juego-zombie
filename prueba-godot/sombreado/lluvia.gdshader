shader_type spatial;
render_mode unshaded, blend_mix, depth_draw_never, cull_disabled, shadows_disabled, fog_disabled;
// gotas en caída alrededor de la cámara. Todo se calcula aquí: nada se mueve en el procesador. Bajo techo no se dibujan
#include "res://sombreado/luz_mapas.gdshaderinc"
instance uniform float fuerza = 0.0;
varying vec4 co;
void vertex() {
	highp vec3 c = CAMERA_POSITION_WORLD; vec3 B = vec3(26.0, 15.0, 26.0); vec3 cae = normalize(vec3(0.10, -1.0, 0.05)); float v = 17.0 + 5.0 * fract(VERTEX.x * 91.7);
	highp vec3 q = VERTEX * B + cae * (v * TIME); q = mod(q - c + B * 0.5, B) - B * 0.5 + c + vec3(0.0, 2.0, 0.0); vec3 e = q - c; float d = length(e); vec3 l = normalize(cross(cae, e));
	float a = (1.0 - smoothstep(8.0, 13.0, length(e.xz))) * smoothstep(0.9, 2.4, d) * step(fract(VERTEX.z * 57.3), fuerza * 1.15) * step(techo(q), q.y); q += cae * (UV.y * 0.62) + l * ((UV.x - 0.5) * (0.006 + d * 0.0022)); VERTEX = a > 0.001 ? (VIEW_MATRIX * vec4(q, 1.0)).xyz : vec3(0.0, 0.0, 9.0);
	co = vec4(luz_sombra * 1.9 + linterna(q, 1.0) * 1.3 + vec3(0.012), a * 0.30 * fuerza); MODELVIEW_MATRIX = mat4(1.0);
}
void fragment() { ALBEDO = co.rgb; ALPHA = co.a * (1.0 - abs(UV.x - 0.5) * 1.4) * smoothstep(0.0, 0.35, UV.y) * smoothstep(1.0, 0.75, UV.y); }
