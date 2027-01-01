shader_type canvas_item;
render_mode unshaded, blend_disabled;
// una fila por cuerpo: mezcla dos cuadros de la animación A con dos de la B
uniform sampler2DArray movs : filter_nearest, repeat_disable;
uniform sampler2D datos : filter_nearest, repeat_disable;
void fragment() {
	ivec2 p = ivec2(FRAGCOORD.xy); vec4 a = texelFetch(datos, ivec2(0, p.y), 0); vec4 b = texelFetch(datos, ivec2(1, p.y), 0); int l = int(b.w);
	vec4 x = mix(texelFetch(movs, ivec3(p.x, int(a.x), l), 0), texelFetch(movs, ivec3(p.x, int(a.y), l), 0), a.z);
	if (a.w > 0.001) { x = mix(x, mix(texelFetch(movs, ivec3(p.x, int(b.x), l), 0), texelFetch(movs, ivec3(p.x, int(b.y), l), 0), b.z), a.w); }
	COLOR = x;
}
