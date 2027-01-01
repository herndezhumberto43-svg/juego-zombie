shader_type spatial;
render_mode unshaded, blend_mix, depth_draw_never, cull_back, shadows_disabled;
// letreros pintados, sangre seca y pintas en los muros: toman la luz del lugar
#include "res://sombreado/luz_mapas.gdshaderinc"
uniform sampler2D hoja : source_color, filter_linear_mipmap, repeat_disable;
varying vec3 lu;
void vertex() { vec3 p = VERTEX + NORMAL * 0.6; lu = luz_sombra * (0.25 + 0.75 * cielo(VERTEX + NORMAL * 1.2)) + luz_sol * al_sol(p) * 0.6; }
void fragment() { vec4 t = texture(hoja, UV); ALBEDO = t.rgb * lu; ALPHA = t.a * 0.95; }
