shader_type spatial;
render_mode cull_disabled, specular_disabled, diffuse_lambert, ambient_light_disabled;
// hierba seca: toma la luz como el suelo (si cada hoja la toma por su lado, de lejos se ve como puntos negros)
uniform sampler2D tc : source_color, filter_linear_mipmap;
uniform vec3 sombra = vec3(0.36, 0.38, 0.42); // luz que recibe a la sombra (los puntos de luz calculada más cercanos caen bajo el suelo y la dejaban negra)
varying float alto;
void vertex() {
	vec3 m = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz; alto = clamp(VERTEX.y * 1.7, 0.0, 1.0);
	VERTEX.xz += vec2(sin(TIME * 1.3 + m.x * 1.7 + m.z), cos(TIME * 1.1 + m.z * 1.9)) * 0.022 * alto * alto;
}
void fragment() {
	vec4 c = texture(tc, UV); if (c.a < 0.35) discard;
	vec3 k = mix(vec3(dot(c.rgb, vec3(0.3, 0.6, 0.1))), c.rgb, 0.7) * mix(0.9, 1.8, alto);
	ALBEDO = k; EMISSION = k * sombra * mix(0.5, 1.0, alto);
	NORMAL = normalize((VIEW_MATRIX * vec4(0.0, 1.0, 0.0, 0.0)).xyz); ROUGHNESS = 1.0;
}
