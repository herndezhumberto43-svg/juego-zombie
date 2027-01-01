shader_type spatial;
render_mode unshaded, blend_add, cull_disabled, shadows_disabled, depth_draw_never, fog_disabled;
uniform sampler2D ruido : filter_linear_mipmap, repeat_enable;
void vertex() { // siempre de frente a la cámara, sin inclinarse
	vec3 d = normalize((INV_VIEW_MATRIX[3].xyz - MODEL_MATRIX[3].xyz) * vec3(1.0, 0.0, 1.0)); float e = length(MODEL_MATRIX[1].xyz); mat4 g = mat4(vec4(cross(vec3(0.0, 1.0, 0.0), d) * e, 0.0), vec4(0.0, e, 0.0, 0.0), vec4(d, 0.0), vec4(MODEL_MATRIX[3].xyz, 1.0)); MODELVIEW_MATRIX = VIEW_MATRIX * g;
}
void fragment() {
	vec2 u = vec2(UV.x, 1.0 - UV.y); float n = texture(ruido, vec2(u.x * 0.35, u.y * 0.28 - TIME * 0.55)).r * 0.6 + texture(ruido, vec2(u.x * 0.6 + 0.4, u.y * 0.5 - TIME * 0.95)).g * 0.4;
	float ancho = mix(0.42, 0.10, pow(u.y, 0.8)); float x = abs(u.x - 0.5 + (n - 0.5) * 0.35 * u.y); float l = smoothstep(ancho, ancho * 0.15, x) * smoothstep(0.0, 0.06, u.y); l *= smoothstep(u.y * 0.95 + 0.02, u.y * 0.95 + 0.38, n + 0.18);
	ALBEDO = mix(vec3(1.0, 0.16, 0.02), vec3(1.0, 0.62, 0.20), smoothstep(0.3, 0.95, l)) * l * 3.2;
}
