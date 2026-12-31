// Sobrevivientes de Nueva Aurora: la gente que resiste en El Bastión. Cada quien tiene su oficio y algo que ofrecer.
import * as T from './terrain.js';
import { floorOff } from './floor.js';
import * as MT from './metro.js';
import { makeHuman } from './zombies.js';
import { vecino } from './vecinos.js';
import { MAT } from './search.js';

const KEY = 'ur:cit';
let api = null, P = null, made = false, kills0 = null;
const S = []; // { def, obj, mixer, acts, ry, t }
const st = (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } })();
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { } };
const H = 60; // minutos de juego
const wait = (id, mins) => { const m = api.minutes(), w = (st['t_' + id] || 0) - m; return w > 0 ? w : 0; };
const hrs = w => w >= H ? `${Math.ceil(w / H)} h` : `${Math.ceil(w)} min`;
const setWait = (id, mins) => { st['t_' + id] = api.minutes() + mins; save(); };
const matTotal = () => Object.values(api.player.mat).reduce((a, b) => a + (b | 0), 0);
function payMat(n) { // cobra n materiales, empezando por los que más tienes
  const m = api.player.mat; let left = n;
  while (left > 0) { let best = null; for (const k in m) if ((m[k] | 0) > 0 && (!best || m[k] > m[best])) best = k; if (!best) return false; m[best]--; left--; }
  return true;
}
const RUMORS = [
  'dicen que en la farmacia del Barrio Alto todavía hay medicinas en la trastienda.',
  'en la Comisaría del Distrito 4 dejaron casilleros con munición. Pero está llena de ellos.',
  'el Supermercado La Canasta tiene estantes que nadie ha vaciado del todo.',
  'en la Estación Central se oyen golpes por las noches. Algo quedó encerrado en los andenes.',
  'por las coladeras se baja a la alcantarilla. Allá abajo hay cosas que la gente escondió… y otras cosas.',
  'en el Motel El Descanso, en el Periférico, se quedó gente encerrada en los cuartos.',
  'la Catedral de San Gabriel sirvió de refugio la primera semana. Luego entraron.',
  'en la Torre Aurora hay oficinas con computadoras. Sirven para sacar piezas.',
];
// los ocho del Bastión
const DEFS = [
  { id: 'aurelio', name: 'Don Aurelio', role: 'comerciante', at: [-12, 6], look: { skin: 0xc89070, hair: 0xd8d4cc, hairStyle: 'short', beard: 0xd8d4cc, top: 0x6a4a2a, topStyle: 'jacket', shirt: 0xd8d0c0, pants: 0x3a3430, shoes: 0x2a2420, extras: ['glasses', 'cap'], capColor: 0x3a2a1a } },
  { id: 'ines', name: 'Dra. Inés', role: 'médica', at: [10, 8], look: { sex: 'f', skin: 0xd9a582, hair: 0x2a1a10, hairStyle: 'pony', eyes: 0x3a2a1a, top: 0xe8ece8, topStyle: 'jacket', shirt: 0x5a8aa0, pants: 0x4a6a8a, shoes: 0xe0ddd5, shoeStyle: 'sneaker', sole: 0xd8d4cc, extras: ['glasses'], scale: .96 } },
  { id: 'bruno', name: 'Bruno', role: 'vigía', at: [-35, -18], look: { skin: 0x8a5a3c, hair: 0x101010, hairStyle: 'buzz', beard: 0x101010, top: 0x3a3e30, topStyle: 'jacket', shirt: 0x2a2c24, pants: 0x3a4030, shoes: 0x1a1814, extras: ['vest', 'gloves', 'cargo'], vestColor: 0x2a2e24, scale: 1.04 } },
  { id: 'chava', name: 'Chava', role: 'mecánico', at: [28, -8], look: { skin: 0xb07850, hair: 0x1a120c, hairStyle: 'short', top: 0x2a4a7a, topStyle: 'tshirt', pants: 0x2a3a5a, shoes: 0x2a2420, extras: ['cap', 'gloves'], capColor: 0xa82018 } },
  { id: 'carmen', name: 'Abuela Carmen', role: 'cocinera', at: [3, -4], look: { sex: 'f', skin: 0xc08a6a, hair: 0xc8c4bc, hairStyle: 'long', eyes: 0x2a1a10, top: 0x8a3a5a, topStyle: 'tshirt', pants: 0x3a3a4a, shoes: 0x2a2420, scale: .9, headScale: 1.03 } },
  { id: 'nico', name: 'Nico', role: 'niño, 10 años', kid: true, at: [-4, 9], look: { skin: 0xd0a080, hair: 0x6a4a2a, hairStyle: 'short', top: 0xd8a020, topStyle: 'hoodie', pants: 0x4a4a52, shoes: 0xd0d0d0, shoeStyle: 'sneaker', sole: 0xf0f0f0, scale: .72, headScale: 1.18 } },
  { id: 'valeria', name: 'Valeria', role: 'exploradora', at: [-22, 2], look: { sex: 'f', skin: 0xa87050, hair: 0x141010, hairStyle: 'pony', eyes: 0x2a1a10, top: 0x5a3a2a, topStyle: 'jacket', shirt: 0x2a2c30, pants: 0x2a2a2a, shoes: 0x2a2420, extras: ['gloves', 'cargo'], scale: .98 } },
  { id: 'profe', name: 'El Profe', role: 'radioaficionado', at: [20, 12], look: { skin: 0xe0b090, hair: 0x8a8680, hairStyle: 'short', beard: 0x9a968e, top: 0x6a6a5a, topStyle: 'flannel', shirt: 0xd8d0c0, pants: 0x4a4038, shoes: 0x3a2a1a, extras: ['glasses'] } },
];
const HELLO = {
  aurelio: ['Don Aurelio: "Aquí todo tiene precio, joven. Tráeme chatarra, cobre, lo que sea, y hacemos trato."', 'Don Aurelio: "Antes vendía telas en el centro. Ahora vendo esperanza… en latas."'],
  ines: ['Dra. Inés: "Si estás herido, siéntate. Si no, no me hagas perder tiempo."', 'Dra. Inés: "Trabajé doce años en el Hospital Metropolitano. Nunca vi nada parecido."'],
  bruno: ['Bruno: "Desde la torre veo toda la avenida. Si viene una horda, te aviso."', 'Bruno: "No te acerques mucho a la Gran Vía de noche. Se juntan."'],
  chava: ['Chava: "¿Se te rompió algo? Con piezas te armo lo que quieras."', 'Chava: "Estos contenedores los traje yo, uno por uno, con una grúa que encontré."'],
  carmen: ['Abuela Carmen: "Siéntate, mijo, que te ves flaquito."', 'Abuela Carmen: "Aquí nadie se va a la cama sin comer. Mientras yo viva."'],
  nico: ['Nico: "¿Es cierto que vienes de afuera de la ciudad? ¿Hay árboles de verdad allá?"', 'Nico: "Yo sé muchos secretos. Pregúntame."'],
  valeria: ['Valeria: "Conozco cada azotea de esta ciudad. Si quieres trabajo, tengo."', 'Valeria: "No me gusta quedarme quieta. Quieta te muerden."'],
  profe: ['El Profe: "…aquí estación Bastión, ¿alguien escucha? …Ah, hola. Pasa, pasa."', 'El Profe: "Daba física en la preparatoria. Ahora escucho la radio todo el día."'],
};
export function initCitizens(a) { api = a; P = a.player; }
function make() { // uno por cuadro de animación, para no atorar el juego
  const B = MT.plan(MT.BASTION.i, MT.BASTION.j), def = DEFS[S.length]; if (!def) { made = true; return; }
  {
    const h = makeHuman({ look: def.look, id: def.id, kid: def.kid }); const x = B.cx + def.at[0], z = B.cz + def.at[1];
    h.obj.position.set(x, T.walkHeight(x, z) + floorOff(x, z, T.walkHeight(x, z)), z); const ry = Math.atan2(B.cx - x, B.cz - z); h.obj.rotation.y = ry;
    for (const k in h.acts) h.acts[k].setEffectiveWeight(k === 'Idle' ? 1 : 0);
    S.push({ def, ...h, ry, t: Math.random() * 5 });
  }
}
export function updateCitizens(dt) {
  if (!api) return; const B = MT.plan(MT.BASTION.i, MT.BASTION.j), d = Math.hypot(P.pos.x - B.cx, P.pos.z - B.cz);
  if (!made) { if (d < 300) make(); if (!S.length) return; }
  const vis = d < 170; // con la neblina de la ciudad no se ven más lejos
  for (const s of S) { s.obj.visible = vis; if (!vis) continue; s.t += dt;
    const p = s.obj.position, dp = Math.hypot(P.pos.x - p.x, P.pos.z - p.z);
    if (dp < 6) { const want = Math.atan2(P.pos.x - p.x, P.pos.z - p.z); let dr = ((want - s.ry + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI; s.ry += dr * Math.min(1, dt * 3); s.obj.rotation.y = s.ry; }
    if (s.cu) vecino(s, dt); else if (dp < 80) s.mixer.update(dt); }
  if (kills0 === null) kills0 = P.kills;
}
export function usable(p) {
  if (!S.length) return null;
  for (const s of S) { if (!s.obj.visible) continue; if (Math.hypot(s.obj.position.x - p.x, s.obj.position.z - p.z) < 2.4) return { label: `Hablar con ${s.def.name} (${s.def.role})`, now: () => api.talk(() => menu(s)) }; }
  return null;
}
function menu(s) {
  const id = s.def.id, L = HELLO[id], line = L[Math.floor(Math.random() * L.length)], opts = [], inv = P.inv;
  const n = matTotal();
  if (id === 'aurelio') {
    const deal = (label, cost, give, say) => opts.push({ label, sub: `Cuesta ${cost} materiales · tienes ${n}`, disabled: n < cost, act: () => { if (!payMat(cost)) return 'Don Aurelio: "No te alcanza."'; give(); api.hud(); return say; } });
    deal('Cambiar por una lata de comida', 3, () => inv.can++, 'Don Aurelio: "Frijoles. Buenos frijoles. Trato hecho."');
    deal('Cambiar por una botella de agua', 3, () => inv.water++, 'Don Aurelio: "Agua hervida y filtrada. La mejor del Bastión."');
    deal('Cambiar por un botiquín', 7, () => inv.med++, 'Don Aurelio: "Ese me costó caro. Úsalo bien."');
    deal('Cambiar por munición de pistola (12)', 8, () => { P.ammo.pistol = (P.ammo.pistol | 0) + 12; }, 'Don Aurelio: "Doce tiros. Cuéntalos."');
    const can = inv.can | 0; opts.push({ label: 'Venderle una lata (2 materiales)', sub: can ? `Tienes ${can}` : 'No tienes latas', disabled: !can, act: () => { inv.can--; P.mat.metal = (P.mat.metal | 0) + 2; api.hud(); return 'Don Aurelio: "Te doy dos de chatarra. No te quejes."'; } });
  }
  if (id === 'ines') { const w = wait(id), hurt = P.hp < 95;
    opts.push({ label: 'Que te cure', sub: w ? `Descansa · vuelve en ${hrs(w)}` : hurt ? 'Te deja la salud al máximo' : 'Estás sano', disabled: !!w || !hurt, act: () => { P.hp = 100; setWait(id, 10 * H); api.hud(); api.sound?.('bandage'); return 'Dra. Inés: "Listo. Y ya no te dejes morder, ¿eh?"'; } }); }
  if (id === 'bruno') { const w = wait(id);
    opts.push({ label: 'Pedirle munición', sub: w ? `Vuelve en ${hrs(w)}` : 'Una vez al día', disabled: !!w, act: () => { P.ammo.pistol = (P.ammo.pistol | 0) + 8; setWait(id, 24 * H); api.hud(); return 'Bruno: "Ocho balas. Si las tiras al aire, no te doy más."'; } });
    opts.push({ label: '¿Qué has visto?', act: () => { const h = (api.minutes() / H) % 24; return h > 19 || h < 6 ? 'Bruno: "De noche salen más. Por la Gran Vía pasa una manada cada rato. Quédate adentro."' : 'Bruno: "Hay un grupo en la Plaza Luminosa, junto a los anuncios. Y en la estación central se oyen golpes."'; } }); }
  if (id === 'chava') {
    opts.push({ label: 'Que te arme un kit de reparación', sub: `Cuesta 6 materiales · tienes ${n}`, disabled: n < 6, act: () => { payMat(6); inv.kit = (inv.kit | 0) + 1; api.hud(); return 'Chava: "Ahí está. Con eso arreglas la cerca o lo que se te rompa."'; } });
    opts.push({ label: '¿Hay coches que sirvan?', act: () => 'Chava: "La mayoría están sin batería o quemados. Pero en las cajuelas la gente dejó de todo. Revísalas."' }); }
  if (id === 'carmen') { const w = wait(id);
    opts.push({ label: 'Pedirle un plato de comida', sub: w ? `Está cocinando · vuelve en ${hrs(w)}` : 'Gratis · te quita el hambre', disabled: !!w, act: () => { P.food = 100; P.water = Math.min(100, P.water + 30); setWait(id, 8 * H); api.hud(); api.sound?.('eat'); return 'Abuela Carmen: "Caldito de pollo… bueno, de lo que hubo. Cómetelo todo."'; } }); }
  if (id === 'nico') opts.push({ label: 'Pedirle un secreto', act: () => `Nico: "Oye, ${RUMORS[Math.floor(Math.random() * RUMORS.length)]}"` });
  if (id === 'valeria') { const goal = 15, on = st.mis | 0, done = on && (P.kills - (st.misK | 0)) >= goal;
    if (!on) opts.push({ label: 'Pedirle trabajo', sub: `Eliminar ${goal} zombies`, act: () => { st.mis = 1; st.misK = P.kills; save(); return `Valeria: "Limpia la zona: elimina ${goal} de esos y vuelve. Te pago bien."`; } });
    else if (!done) opts.push({ label: 'El trabajo', sub: `Llevas ${Math.max(0, P.kills - (st.misK | 0))} de ${goal}`, disabled: true, act: () => '' });
    else opts.push({ label: 'Cobrar el trabajo', sub: 'Munición, botiquín y Viales', act: () => { st.mis = 0; save(); P.ammo.pistol = (P.ammo.pistol | 0) + 15; inv.med++; api.reward?.('rescue'); api.hud(); return 'Valeria: "Buen trabajo. Toma, te lo ganaste. Cuando quieras, hay más."'; } }); }
  if (id === 'profe') {
    opts.push({ label: '¿Qué se oye en la radio?', act: () => ['El Profe: "Una señal repite coordenadas de la base militar. Nadie contesta."', 'El Profe: "Hay gente en Bahía Serena. Se oyen pescadores por las mañanas."', 'El Profe: "El ejército tenía un retén en la carretera del norte. Lo abandonaron."', 'El Profe: "Alguien en San Isidro pide medicinas. No sé si siguen vivos."'][Math.floor(Math.random() * 4)] });
    opts.push({ label: 'Preguntar por la alcantarilla', act: () => 'El Profe: "Las coladeras de las esquinas bajan a los colectores. Es un laberinto, pero conecta la ciudad entera. Lleva luz… y no hagas ruido."' }); }
  opts.push({ label: '¿Qué es El Bastión?', act: () => `${s.def.name}: "${s.def.kid ? 'Es nuestra casa. Los grandes pusieron los contenedores para que no entren.' : 'Lo levantamos entre todos con contenedores y coches. Aquí no entran. Puedes descansar cuando quieras.'}"` });
  return { name: s.def.name, role: s.def.role, line, opts };
}
export function _debug() { return { S, st, DEFS }; }
