shader_type canvas_item;
render_mode blend_mul, unshaded;
// hoja con tres dibujos en gris, uno sobre otro: altura de la sombra, cielo y techo
void fragment() { vec2 u = vec2(UV.x, clamp(UV.y, 0.00157, 0.99843) / 3.0); COLOR = vec4(texture(TEXTURE, u).r, texture(TEXTURE, u + vec2(0.0, 0.333333)).r, texture(TEXTURE, u + vec2(0.0, 0.666667)).r, 1.0); }
