shader_type spatial;
// el resplandor alrededor de cada lámpara, en el aire húmedo
render_mode unshaded, blend_add, depth_draw_never, cull_disabled, fog_disabled, shadows_disabled;
varying vec3 k;
void vertex() {
	highp vec3 p = MODEL_MATRIX[3].xyz; highp vec3 c = CAMERA_POSITION_WORLD; float d = distance(p, c); vec3 h = (c - p) / max(d, 0.01); p += h * min(0.35, d * 0.5);
	float s = 1.5 + d * 0.012; VERTEX = (VIEW_MATRIX * vec4(p, 1.0)).xyz + vec3(VERTEX.xy * s, 0.0); MODELVIEW_MATRIX = mat4(1.0); k = COLOR.rgb * (0.30 * exp(-d * 0.020) * smoothstep(0.3, 2.5, d));
}
void fragment() { vec2 a = UV * 2.0 - 1.0; float r = max(0.0, 1.0 - dot(a, a)); ALBEDO = k * (r * r * r + 0.5 * pow(r, 14.0)); }
