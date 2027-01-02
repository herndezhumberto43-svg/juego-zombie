// sombra de los edificios y cielo visible, vistos desde arriba. En la ciudad son dos mapas hechos; en el campo, uno de todo el mundo
// (cerros, arboledas) y otro fino que se dibuja alrededor de quien juega (árboles y casas)
global uniform sampler2D mapa_sombra;
global uniform sampler2D mapa_luz;
global uniform vec3 luz_sol;
global uniform vec3 luz_sombra;
global uniform sampler2D campo_luz : filter_linear_mipmap; // rojo: el sol pasa los cerros; verde: sombra de arboledas; azul: cielo
global uniform sampler2D campo_alto : filter_linear; // altura del terreno
global uniform sampler2D campo_cerca : filter_linear, repeat_disable; // rojo: hasta qué altura hay sombra; verde: cielo; azul: techo
global uniform vec4 campo_ahi; // esquina, 1 / medida
global uniform vec4 linterna_p; // lugar y fuerza (0 = apagada)
global uniform vec4 linterna_d; // hacia dónde, y la orilla del haz
global uniform float linterna_r; // 1 / alcance
global uniform float mojado;
vec3 linterna(highp vec3 p, float k) { // para lo que no recibe luces (hierba, polvo, gotas): la misma linterna, hecha a mano
	if (linterna_p.w <= 0.0) { return vec3(0.0); }
	highp vec3 a = p - linterna_p.xyz; float d = max(length(a), 0.4); float c = dot(a / d, linterna_d.xyz); float n = d * linterna_r; n = n * n; n = max(1.0 - n * n, 0.0); return vec3(1.0, 0.85, 0.60) * (linterna_p.w * k * smoothstep(linterna_d.w, mix(linterna_d.w, 1.0, 0.5), c) * n * n / sqrt(d));
}
bool en_ciudad(highp vec3 p) { return max(abs(p.x), abs(p.z)) < 383.5; }
float a_la_mano(highp vec2 q) { vec2 b = abs((q - campo_ahi.xy) * campo_ahi.z - 0.5); return 1.0 - smoothstep(0.42, 0.49, max(b.x, b.y)); } // 1 donde alcanza el mapa fino
float sobre(highp vec3 p) { return p.y - textureLod(campo_alto, (p.xz + 3202.5) / 6405.0, 0.0).r; }
float alto_sombra(float r) { float v = 1.0 - r; return v < 0.9 ? 98.765 * v * v : 80.0 + (v - 0.9) * 2000.0; } // hasta 80 m ocupa casi toda la cuenta; lo demás es para las torres
float sol_campo(highp vec3 p, float h, vec3 l) {
	float a = a_la_mano(p.xz); float s = alto_sombra(textureLod(campo_cerca, (p.xz - campo_ahi.xy) * campo_ahi.z, 0.0).r); return mix(l.r, 1.0, smoothstep(0.0, 30.0, h) * 0.6) * mix(mix(l.g, 1.0, smoothstep(1.0, 7.0, h)), smoothstep(-0.25, 0.35, h - s), a);
}
float cielo_campo(highp vec3 p, float h, vec3 l) {
	vec2 t = textureLod(campo_cerca, (p.xz - campo_ahi.xy) * campo_ahi.z, 0.0).gb; float te = 80.0 * (1.0 - t.y) * (1.0 - t.y); float c = mix(l.b, min(t.x, mix(l.b, 1.0, 0.5)), a_la_mano(p.xz)); if (te > 1.5) { return h < te - 0.4 ? mix(max(0.24, t.x), 0.24, smoothstep(2.2, 3.0, h)) : 1.0; } return mix(c, 1.0, smoothstep(1.5, 9.0, h) * 0.8); // bajo techo, encima de él, o afuera
}
float al_sol(highp vec3 p) { vec2 u = p.xz / 768.0 + 0.5; if (max(abs(u.x - 0.5), abs(u.y - 0.5)) > 0.499) { return sol_campo(p, sobre(p), textureLod(campo_luz, p.xz / 6400.0 + 0.5, 0.0).rgb); } float v = texture(mapa_sombra, u).r; return smoothstep(-0.25, 0.35, p.y - 80.0 * v * v); }
float cielo(highp vec3 p) { // lo que se mueve: en la calle, bajo techo o arriba de un edificio
	vec2 u = p.xz / 768.0 + 0.5; if (max(abs(u.x - 0.5), abs(u.y - 0.5)) > 0.499) { return cielo_campo(p, sobre(p), textureLod(campo_luz, p.xz / 6400.0 + 0.5, 0.0).rgb); }
	vec3 t = texture(mapa_luz, u).rgb; float h = t.b * 80.0; float a = mix(t.g, 1.0, smoothstep(1.5, max(h, 14.0), p.y) * 0.8); return p.y < h - 0.6 && p.y > 2.6 ? 0.24 : (p.y > h - 0.6 && h > 2.6 ? 1.0 : a);
}
vec3 luz_de(highp vec3 p) { return luz_sombra * (0.25 + 0.75 * cielo(p)) + luz_sol * al_sol(p) * 0.6 + linterna(p, 1.0); }
float techo(highp vec3 p) { // altura del techo que hay ahí (-99 si está a cielo abierto)
	highp vec2 u = p.xz / 768.0 + 0.5; if (max(abs(u.x - 0.5), abs(u.y - 0.5)) < 0.499) { float h = textureLod(mapa_luz, u, 0.0).b * 80.0; return h > 2.4 ? h - 0.3 : -99.0; }
	u = (p.xz - campo_ahi.xy) * campo_ahi.z; if (max(abs(u.x - 0.5), abs(u.y - 0.5)) > 0.49) { return -99.0; }
	float t = 1.0 - textureLod(campo_cerca, u, 0.0).b; t = 80.0 * t * t; return t > 1.5 ? t + textureLod(campo_alto, (p.xz + 3202.5) / 6405.0, 0.0).r - 0.3 : -99.0;
}
float suelo(highp vec2 p) { float t = techo(vec3(p.x, 0.0, p.y)); highp vec2 u = p / 768.0 + 0.5; return t > -90.0 ? t + 0.3 : max(abs(u.x - 0.5), abs(u.y - 0.5)) < 0.499 ? 0.0 : textureLod(campo_alto, (p + 3202.5) / 6405.0, 0.0).r; }
// lluvia: lo que mira hacia arriba y está a la intemperie se oscurece y brilla
void empapa(inout vec3 c, inout float r, float arriba, highp vec3 p, float ru) { float k = mojado * mix(0.25, 1.0, smoothstep(0.45, 0.9, arriba)); if (p.y + 0.5 < techo(p)) { k = 0.0; } c *= mix(1.0, 0.58, k); r = mix(r, mix(0.46, 0.10, smoothstep(0.46, 0.66, ru) * smoothstep(0.8, 0.95, arriba)), k); }
