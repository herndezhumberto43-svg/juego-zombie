shader_type spatial;
render_mode unshaded, blend_mix, depth_draw_never, cull_disabled, shadows_disabled;
// gotas que revientan en el suelo: una coronita que se abre y se va
#include "res://sombreado/luz_mapas.gdshaderinc"
instance uniform float fuerza = 0.0;
varying vec4 co; varying float ed;
void vertex() {
	highp vec3 c = CAMERA_POSITION_WORLD; float ti = TIME * 2.6 + VERTEX.y * 7.0; float n = floor(ti); ed = fract(ti); vec2 al = fract(sin(vec2(VERTEX.x * 311.7 + n * 12.99, VERTEX.z * 183.3 + n * 78.23)) * 4375.85); float B = 18.0; highp vec2 p = mod(al * B - c.xz + B * 0.5, B) - B * 0.5 + c.xz;
	highp float y = suelo(p) + 0.02; vec3 q = vec3(p.x, y, p.y); vec3 e = q - c; float a = (1.0 - smoothstep(6.0, 9.0, length(e.xz))) * step(fract(VERTEX.y * 57.3), fuerza) * step(abs(y - c.y), 6.0); vec3 l = normalize(cross(vec3(0.0, 1.0, 0.0), e)); float r = mix(0.02, 0.075, sqrt(ed));
	q += l * ((UV.x - 0.5) * 2.0 * r) + vec3(0.0, UV.y * r * 1.1, 0.0); VERTEX = a > 0.001 ? (VIEW_MATRIX * vec4(q, 1.0)).xyz : vec3(0.0, 0.0, 9.0); MODELVIEW_MATRIX = mat4(1.0); co = vec4(luz_sombra * 1.8 + linterna(q, 1.0) + vec3(0.01), a * 0.5 * (1.0 - ed));
}
void fragment() { vec2 u = vec2(UV.x * 2.0 - 1.0, UV.y); float d = abs(length(u * vec2(1.0, 0.9)) - 0.75); ALBEDO = co.rgb; ALPHA = co.a * smoothstep(0.22, 0.02, d); }
