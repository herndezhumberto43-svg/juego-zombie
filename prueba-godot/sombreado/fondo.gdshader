shader_type spatial;
render_mode unshaded, shadows_disabled;
// lo que queda debajo de las calles: solo se ve por las rendijas
void fragment() { ALBEDO = vec3(0.045, 0.043, 0.04); }
