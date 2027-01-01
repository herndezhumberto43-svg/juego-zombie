shader_type spatial;
render_mode cull_disabled;
#include "res://sombreado/persona.gdshaderinc"
void fragment() { vec4 c = texture(tc, UV); ALBEDO = c.rgb * tinte; ALPHA = c.a; ALPHA_SCISSOR_THRESHOLD = 0.4; ROUGHNESS = 0.75; SPECULAR = 0.3; }
