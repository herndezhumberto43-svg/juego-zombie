shader_type spatial;
// sangre y balazos pegados a las superficies: oscurecen lo que hay debajo, así siguen su luz y su sombra
render_mode unshaded, blend_premul_alpha, depth_draw_never, cull_back, shadows_disabled;
uniform sampler2D hoja : source_color, filter_linear_mipmap, repeat_disable;
#include "res://sombreado/luz_mapas.gdshaderinc"
varying flat float a; varying flat vec3 luz;
void vertex() { float c = INSTANCE_CUSTOM.x; UV = (vec2(mod(c, 4.0), floor(c / 4.0)) + clamp(UV, .004, .996)) * .25; a = INSTANCE_CUSTOM.y; luz = luz_de((MODEL_MATRIX * vec4(0.0, 0.0, 0.5, 1.0)).xyz); }
void fragment() { vec4 t = texture(hoja, UV); float k = t.a * a; ALBEDO = t.rgb * luz * k; ALPHA = k * .84; }
