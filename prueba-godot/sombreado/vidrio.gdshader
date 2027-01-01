shader_type spatial;
render_mode blend_mix, depth_draw_never, cull_back, shadows_disabled;
// vidrios de ventanas y parabrisas: oscuros y con el reflejo del cielo
#include "res://sombreado/luz.gdshaderinc"
void vertex() { mu = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz; }
void fragment() { ALBEDO = vec3(0.03, 0.036, 0.04); ROUGHNESS = 0.08; SPECULAR = 0.6; solea = al_sol(mu); AO = cielo(mu); float f = pow(1.0 - clamp(dot(NORMAL, VIEW), 0.0, 1.0), 4.0); ALPHA = mix(0.42, 0.85, f); }
