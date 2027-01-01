// sombra de los edificios y cielo visible, vistos desde arriba
global uniform sampler2D mapa_sombra;
global uniform sampler2D mapa_luz;
global uniform vec3 luz_sol;
global uniform vec3 luz_sombra;
float al_sol(highp vec3 p) { vec2 u = p.xz / 768.0 + 0.5; if (max(abs(u.x - 0.5), abs(u.y - 0.5)) > 0.499) { return 1.0; } float v = texture(mapa_sombra, u).r; return smoothstep(-0.25, 0.35, p.y - 80.0 * v * v); }
float cielo(highp vec3 p) { // lo que se mueve: en la calle, bajo techo o arriba de un edificio
	vec2 u = p.xz / 768.0 + 0.5; if (max(abs(u.x - 0.5), abs(u.y - 0.5)) > 0.499) { return 1.0; }
	vec3 t = texture(mapa_luz, u).rgb; float h = t.b * 80.0; float a = mix(t.g, 1.0, smoothstep(1.5, max(h, 14.0), p.y) * 0.8); return p.y < h - 0.6 && p.y > 2.6 ? 0.24 : (p.y > h - 0.6 && h > 2.6 ? 1.0 : a);
}
vec3 luz_de(highp vec3 p) { return luz_sombra * (0.25 + 0.75 * cielo(p)) + luz_sol * al_sol(p) * 0.6; }
