shader_type canvas_item;
render_mode blend_mul, unshaded;
// sombra de cada árbol en el mapa fino de alrededor: hasta qué altura tapa el sol (rojo) y cuánto cielo quita (verde)
varying flat vec2 k;
void vertex() { k = INSTANCE_CUSTOM.xy; }
void fragment() { vec3 t = texture(TEXTURE, vec2((k.x + clamp(UV.x, 0.01, 0.99)) * 0.25, UV.y)).rgb; COLOR = vec4(1.0 - (1.0 - t.r) * k.y * 0.9, t.g, 1.0, 1.0); }
