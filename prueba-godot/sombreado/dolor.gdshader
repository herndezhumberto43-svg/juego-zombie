shader_type canvas_item;
// orilla roja cuando te golpean
void fragment() { float r = length((UV - .5) * 2.0) / 1.414; COLOR = vec4(.63, .04, 0.0, smoothstep(.45, 1.0, r) * .75 * COLOR.a); }
