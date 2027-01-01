shader_type spatial;
// polvo y rocío de sangre: cuadros que miran a la cámara
render_mode unshaded, blend_mix, depth_draw_never, cull_disabled, shadows_disabled;
uniform sampler2D hoja : source_color, filter_linear_mipmap, repeat_disable;
#include "res://sombreado/luz_mapas.gdshaderinc"
varying flat vec4 co;
void vertex() {
	float c = floor(INSTANCE_CUSTOM.x), g = INSTANCE_CUSTOM.y; vec2 p = mat2(vec2(cos(g), sin(g)), vec2(-sin(g), cos(g))) * VERTEX.xy * INSTANCE_CUSTOM.z;
	UV = (vec2(mod(c, 2.0), floor(c / 2.0)) + clamp(UV, .004, .996)) * .5; co = vec4(COLOR.rgb * luz_de(MODEL_MATRIX[3].xyz) * 1.15, COLOR.a);
	POSITION = PROJECTION_MATRIX * (VIEW_MATRIX * vec4(MODEL_MATRIX[3].xyz, 1.0) + vec4(p, 0.0, 0.0));
}
void fragment() { ALBEDO = co.rgb; ALPHA = texture(hoja, UV).a * co.a; }
