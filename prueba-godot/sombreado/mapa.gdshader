shader_type canvas_item;
// pedazo redondo del mapa, girado como mira la cámara
uniform sampler2D mapa : source_color, filter_linear_mipmap, repeat_disable;
uniform vec2 centro; uniform float giro = 0.0; uniform float metros = 120.0; uniform float mundo = 200.0;
void fragment() {
	vec2 p = UV - .5; float r = length(p); float a = 1.0 - smoothstep(.494, .5, r);
	vec2 q = mat2(vec2(cos(giro), sin(giro)), vec2(-sin(giro), cos(giro))) * p * metros + centro;
	vec2 u = q / mundo + .5; vec3 c = texture(mapa, u).rgb;
	if (u.x < 0.0 || u.y < 0.0 || u.x > 1.0 || u.y > 1.0) c = vec3(.165, .184, .165);
	COLOR = vec4(c, a * .94);
}
