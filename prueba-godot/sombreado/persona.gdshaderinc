// Cuerpos movidos por la tarjeta gráfica: las animaciones van en una textura (matriz 3x4 por hueso y cuadro)
uniform sampler2D mov : filter_nearest, repeat_disable;
uniform sampler2D tc : source_color, filter_linear_mipmap_anisotropic;
uniform sampler2D tn : hint_normal, filter_linear_mipmap;
uniform sampler2D to : hint_default_white, filter_linear_mipmap;
uniform float relieve = 1.15;
instance uniform vec4 ka = vec4(0.0);   // cuadro A, cuadro A+1, mezcla, peso de B
instance uniform vec4 kb = vec4(0.0);
instance uniform vec3 tinte = vec3(1.0);
void hueso(int f, ivec4 b, vec4 w, float k, inout vec4 x, inout vec4 y, inout vec4 z) {
	for (int i = 0; i < 4; i++) { float p = w[i] * k; if (p > 0.0) { int c = b[i] * 3; x += texelFetch(mov, ivec2(c, f), 0) * p; y += texelFetch(mov, ivec2(c + 1, f), 0) * p; z += texelFetch(mov, ivec2(c + 2, f), 0) * p; } }
}
void vertex() {
	ivec4 b = ivec4(CUSTOM0 * 255.0 + 0.5); vec4 w = CUSTOM1; vec4 x = vec4(0.0), y = vec4(0.0), z = vec4(0.0); float q = 1.0 - ka.w;
	if (q > 0.001) { hueso(int(ka.x), b, w, q * (1.0 - ka.z), x, y, z); hueso(int(ka.y), b, w, q * ka.z, x, y, z); }
	if (ka.w > 0.001) { hueso(int(kb.x), b, w, ka.w * (1.0 - kb.z), x, y, z); hueso(int(kb.y), b, w, ka.w * kb.z, x, y, z); }
	vec4 v = vec4(VERTEX, 1.0); VERTEX = vec3(dot(x, v), dot(y, v), dot(z, v));
	NORMAL = normalize(vec3(dot(x.xyz, NORMAL), dot(y.xyz, NORMAL), dot(z.xyz, NORMAL)));
	TANGENT = normalize(vec3(dot(x.xyz, TANGENT), dot(y.xyz, TANGENT), dot(z.xyz, TANGENT)));
	BINORMAL = normalize(vec3(dot(x.xyz, BINORMAL), dot(y.xyz, BINORMAL), dot(z.xyz, BINORMAL)));
}
