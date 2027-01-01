shader_type spatial;
render_mode cull_disabled;
#include "res://sombreado/persona.gdshaderinc"
void fragment() { vec4 c = texture(tc, UV); ALBEDO = c.rgb * tinte; if (c.a < 0.4) discard; ROUGHNESS = 0.75; SPECULAR = 0.3; AO = ci; }
