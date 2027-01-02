shader_type spatial;
// la luz de la calle que entra por las coladeras
render_mode unshaded, blend_add, depth_draw_never, cull_disabled, fog_disabled, shadows_disabled;
global uniform vec3 luz_calle;
uniform sampler2D ruido : filter_linear_mipmap, repeat_enable;
varying highp vec3 q; varying vec3 nn;
void vertex() { q = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz; nn = (MODEL_MATRIX * vec4(NORMAL, 0.0)).xyz; }
void fragment() { vec3 v = normalize(CAMERA_POSITION_WORLD - q); float b = abs(dot(normalize(nn.xz + 0.0001), normalize(v.xz + 0.0001))); float p = texture(ruido, vec2(q.x + q.z, q.y * 0.4 - TIME * 0.02) * 0.12).r; ALBEDO = luz_calle * (b * b * UV.y * mix(0.55, 1.1, p) * 0.16 * smoothstep(0.3, 1.6, distance(CAMERA_POSITION_WORLD, q))); }
