// Misiones de la historia: seis capítulos que llevan del primer día en la plaza hasta el helicóptero.
// Cada misión es una lista de pasos sencillos (ir a un lugar, eliminar zombies, recoger algo, aguantar
// una horda…) que se revisan cada cuadro. Si fallas una con reloj o sin que te vean, se reinicia.
import * as THREE from 'three';
import * as T from './terrain.js';
import * as MT from './metro.js';
import { SAFE } from './world.js';
import { pointBlocked } from './util.js';

let scene = null, api = null;
const st = { done: [], fails: 0 };
export const state = st;

// ---------------------------------------------------------------- lugares
const POI = n => T.POIS.find(p => p.name === n) || { x: 0, z: 0 };
const TOWNK = k => T.POIS.find(p => p.type === 'town' && p.k === k) || T.TOWN;
const NA = k => MT.placeOf(k) || { x: -2131, z: 1500 };
const L = {
  plaza: { x: SAFE.x, z: SAFE.z }, pharm: { x: -88, z: -141 }, hard: { x: 32, z: -141 }, office: { x: 29, z: 29 }, patrol: { x: 120, z: -18 }, runA: { x: 205, z: -205 },
  cine: { x: T.CINE.x, z: T.CINE.z }, mall: { x: T.MALL.x, z: T.MALL.z }, farm: () => { const f = T.POIS.filter(p => p.type === 'farm').sort((a, b) => Math.hypot(a.x - SAFE.x, a.z - SAFE.z) - Math.hypot(b.x - SAFE.x, b.z - SAFE.z))[0]; return f || { x: 300, z: 1200 }; },
  ranch: { x: 397, z: -909 }, camp: () => POI('Campamento abandonado'), gas: { x: -22, z: -608 }, reten: T.RETEN, toll: T.TOLL, trailer: T.TRAILER, train: T.TRAIN, heli: T.HELI, motel: T.MOTEL,
  town: () => TOWNK('entrada'), church: () => TOWNK('iglesia'), tplaza: () => TOWNK('plaza'), tpharm: () => TOWNK('farmacia'), hosp: T.HOSP, station: T.STATION, light: () => POI('Faro'),
  naGate: { x: -1560, z: 1500 }, park: { x: (MT.PK.x0 + MT.PK.x1) / 2, z: (MT.PK.z0 + MT.PK.z1) / 2 }, bastion: () => NA('bastion'), police: () => NA('police'), fire: () => NA('fire'), school: () => NA('school'),
  museum: () => NA('museum'), metro: () => NA('hospital'), cathedral: () => NA('cathedral'), tower: () => NA('tower'), bottler: T.BOTTLER,
  lake: () => POI('Cabaña del lago'), hunters: () => POI('Cabaña de cazadores'), dock: () => POI('Muelle'), palapa: () => POI('Palapa'), bay: { x: 2736, z: 1960 }, peak: { x: 300, z: -2350 },
  ranch2: { x: -1202, z: 196 }, ranch3: { x: 1545, z: 133 }, gas2: { x: 678, z: -41 }, gas3: { x: -1064, z: 12 }, peri: { x: 1904, z: 2925 }, bridge: () => ({ x: T.riverX(-50), z: -50 }), watch: () => POI('Torre de vigilancia'),
  n1: { x: -150, z: 40 }, n2: { x: 150, z: -200 }, n3: { x: -200, z: -300 }, n4: { x: 300, z: 100 }, n5: { x: 60, z: 300 },
  na1: { x: -2400, z: 1200 }, na2: { x: -1800, z: 2400 }, na3: { x: -2600, z: 2000 }, na4: { x: -1700, z: 1100 }, naStation: () => NA('station'), market: () => NA('market'), aurora: { x: MT.AUR.x, z: MT.AUR.z },
  bill1: { x: -2876, z: 600 }, bill2: { x: -1500, z: -1108 }, bill3: { x: 600, z: -1108 }, bill4: { x: 2692, z: 300 }, bill5: { x: 900, z: 2977 },
  base: T.BASE, hangar: { x: T.AIR.x + 160, z: T.AIR.z + 60 }, ctower: { x: T.AIR.x - 40, z: T.AIR.z + 70 }, ranger: () => POI('Torre de guardabosques'), lz: { x: T.AIR.x - 120, z: T.AIR.z },
};
const at = k => { const v = L[k]; return typeof v === 'function' ? v() : v; };

// ---------------------------------------------------------------- las misiones
// pasos: go (llegar), kill (eliminar n, cerca de un lugar), clear (aparecen n y hay que limpiar), use (algo que se
// recoge o se activa con USAR), hold (aguantar ahí s segundos mientras llegan oleadas), until (se cumple algo del juego),
// talk (hablar con alguien), have (traer n de algo). Misión: limit (segundos) y stealth (que no te vean).
const S = (k, o) => ({ k, ...o });
export const STORY = [
  // ---- Capítulo 1 · Despertar
  { ch: 1, name: 'Primer aliento', stars: 1, desc: 'Despiertas en la plaza. Hay que limpiarla antes de pensar en otra cosa.', rw: { v: 50 }, steps: [S('kill', { n: 5, at: 'plaza', r: 70, txt: 'Elimina zombies cerca de la plaza' })] },
  { ch: 1, name: 'Escombros', stars: 1, desc: 'Con la plaza despejada, quita los escombros para poder levantar algo aquí.', rw: { v: 40, mat: { tornillos: 3 } }, steps: [S('until', { f: c => c.stage >= 1, txt: 'Elimina a los zombies de la plaza y retira los escombros' })] },
  { ch: 1, name: 'La despensa vacía', stars: 1, desc: 'Sin comida no hay mañana. Revisa casas, cajones y alacenas.', rw: { v: 40, can: 1 }, steps: [S('search', { n: 4, txt: 'Revisa muebles y cajones en casas' }), S('have', { what: 'can', n: 3, txt: 'Junta latas' }), S('have', { what: 'water', n: 2, txt: 'Junta agua' })] },
  { ch: 1, name: 'Silencio, por favor', stars: 2, desc: 'La farmacia de la avenida tiene botiquines. Llega sin que te vea ningún zombie: agáchate y rodéalos.', stealth: true, rw: { v: 60, med: 2 }, steps: [S('use', { at: 'pharm', label: 'Tomar los botiquines del mostrador', dur: 2.5, txt: 'Llega a la farmacia sin que te vean' })] },
  { ch: 1, name: 'Leña para la noche', stars: 1, desc: 'Tala árboles y enciende la fogata en el centro de la plaza.', rw: { v: 40 }, steps: [S('until', { f: c => c.stage >= 2, txt: 'Junta leña y enciende la fogata de la plaza' })] },
  { ch: 1, name: 'La primera noche', stars: 2, desc: 'De noche salen más. Quédate en la plaza y aguanta.', rw: { v: 100, ammo: { pistol: 12 } }, steps: [S('until', { f: c => c.hour >= 19 || c.hour < 5, txt: 'Espera a que oscurezca' }), S('hold', { at: 'plaza', r: 40, sec: 90, every: 12, n: 3, txt: 'Aguanta en la plaza' })] },
  { ch: 1, name: 'La voz en el edificio', stars: 2, desc: 'Alguien grita desde una oficina cercana. Limpia la planta baja y ve quién es.', rw: { v: 80, can: 2 }, steps: [S('go', { at: 'office', r: 25, txt: 'Ve al edificio de oficinas' }), S('clear', { at: 'office', r: 28, n: 6, txt: 'Limpia el edificio' }), S('use', { at: 'office', label: 'Abrir la puerta de la oficina', dur: 2, txt: 'Abre la oficina', after: 'Adentro solo hay un radio prendido repitiendo un mensaje: "…a todos los que escuchen: no estamos solos…"' })] },
  { ch: 1, name: 'Arma de verdad', stars: 1, desc: 'En la ferretería de la avenida debe quedar un hacha. Corta leña al doble de rápido.', rw: { v: 40, weapon: 'axe' }, steps: [S('use', { at: 'hard', label: 'Tomar el hacha del aparador', dur: 2, txt: 'Busca el hacha en la ferretería' })] },
  { ch: 1, name: 'Patrulla abandonada', stars: 2, desc: 'Hay una patrulla atravesada en la calle, rodeada de zombies. La cajuela sigue cerrada.', rw: { v: 70, weapon: 'revolver', ammo: { pistol: 24 } }, steps: [S('clear', { at: 'patrol', r: 22, n: 7, txt: 'Limpia la zona de la patrulla' }), S('use', { at: 'patrol', label: 'Forzar la cajuela de la patrulla', dur: 3, txt: 'Abre la cajuela' })] },
  { ch: 1, name: 'Corredores', stars: 3, desc: 'Un grupo de corredores te olió. Regresa a la plaza antes de que te alcancen.', limit: 50, rw: { v: 90, mat: { tela: 3 } }, steps: [S('go', { at: 'runA', r: 14, txt: 'Ve a la esquina de las oficinas del sureste' }), S('go', { at: 'plaza', r: 18, run: 7, txt: '¡Corre a la plaza!' })] },
  { ch: 1, name: 'Agua para todos', stars: 2, desc: 'Construye el tinaco en la mesa de trabajo para juntar agua de lluvia.', rw: { v: 60 }, steps: [S('until', { f: c => c.built('tank'), txt: 'Construye el tinaco (mesa de trabajo)' })] },
  { ch: 1, name: 'Un lugar seguro', stars: 2, desc: 'Termina la cerca alrededor de la plaza. Por primera vez, tu gente podrá dormir tranquila.', rw: { v: 200 }, steps: [S('until', { f: c => c.stage >= 3, txt: 'Levanta los cuatro lados de la cerca' })] },
  // ---- Capítulo 2 · Raíces
  { ch: 2, name: 'Más manos', stars: 3, desc: 'Alguien pide ayuda por radio. Llévalo a la plaza.', rw: { v: 80 }, steps: [S('rescue', { n: 1, txt: 'Rescata al sobreviviente (marca amarilla) y llévalo a la plaza' })] },
  { ch: 2, name: 'El súper', stars: 3, desc: 'Saquea la Plaza Las Fuentes antes de que llegue la horda que ronda el estacionamiento.', limit: 240, rw: { v: 120, can: 4, water: 2 }, steps: [S('go', { at: 'mall', r: 40, txt: 'Ve a la Plaza Las Fuentes' }), S('search', { n: 4, txt: 'Saquea anaqueles y refrigeradores', spawnAt: 'mall', spawnN: 8 })] },
  { ch: 2, name: 'Cada quien su oficio', stars: 1, desc: 'Habla con tu gente en la plaza y manda a alguien a buscar recursos.', rw: { v: 40 }, steps: [S('until', { f: c => c.away > 0, txt: 'Manda a un sobreviviente a buscar recursos (habla con él)' })] },
  { ch: 2, name: 'La granja', stars: 1, desc: 'Sigue la terracería hasta la granja más cercana y revisa el granero.', rw: { v: 50, mat: { tela: 2 } }, steps: [S('go', { at: 'farm', r: 35, txt: 'Llega a la granja' }), S('use', { at: 'farm', label: 'Revisar el granero', dur: 3, txt: 'Revisa el granero' })] },
  { ch: 2, name: 'Carne fresca', stars: 2, desc: 'Caza un animal y destázalo. La carne cruda no se come: ásala en una fogata.', rw: { v: 60 }, steps: [S('ev', { e: 'butcher', n: 1, txt: 'Caza un animal y destázalo' }), S('ev', { e: 'cook', n: 1, txt: 'Asa la carne en una fogata' })] },
  { ch: 2, name: 'El rancho callado', stars: 3, desc: 'En el rancho junto al aeropuerto no se oye nada. Descubre qué pasó.', rw: { v: 90, mat: { herram: 1, tornillos: 4 } }, steps: [S('go', { at: 'ranch', r: 40, txt: 'Ve al rancho del norte' }), S('clear', { at: 'ranch', r: 35, n: 9, txt: 'Hay infectados en el establo: elimínalos' }), S('use', { at: 'ranch', label: 'Revisar la camioneta del ranchero', dur: 3, txt: 'Revisa la camioneta' })] },
  { ch: 2, name: 'Torre de vigilancia', stars: 2, desc: 'Junta metal, tornillos y herramientas. Un vigía dispara desde arriba.', rw: { v: 80 }, steps: [S('until', { f: c => c.built('tower'), txt: 'Construye la torre de vigilancia' })] },
  { ch: 2, name: 'Ladrones de noche', stars: 3, desc: 'Unos saqueadores tienen su guarida en el campamento abandonado del bosque. Recupera lo que robaron.', rw: { v: 150, can: 3, med: 1 }, steps: [S('go', { at: 'camp', r: 40, txt: 'Ve al campamento abandonado' }), S('clear', { at: 'camp', r: 35, n: 8, txt: 'Limpia el campamento' }), S('use', { at: 'camp', label: 'Recuperar las provisiones robadas', dur: 3, txt: 'Recupera lo robado' })] },
  { ch: 2, name: 'Hambre en la plaza', stars: 2, desc: 'La gente tiene hambre. Trae comida a la plaza.', rw: { v: 70 }, steps: [S('have', { what: 'can', n: 6, txt: 'Junta latas o carne asada' }), S('go', { at: 'plaza', r: 20, txt: 'Llévalas a la plaza' })] },
  { ch: 2, name: 'Luz', stars: 3, desc: 'Arma el generador con batería, cobre, electrónica y gasolina.', rw: { v: 120 }, steps: [S('until', { f: c => c.built('lights'), txt: 'Construye el generador y las luces' })] },
  { ch: 2, name: 'La horda de la lluvia', stars: 4, desc: 'Viene una tormenta y con ella los zombies se alteran. Defiende la plaza hasta que pase.', rw: { v: 200, mat: { metal: 6, alambre: 3 } }, steps: [S('go', { at: 'plaza', r: 25, txt: 'Regresa a la plaza' }), S('hold', { at: 'plaza', r: 45, sec: 150, every: 9, n: 4, rain: true, txt: 'Defiende la plaza durante la tormenta' })] },
  // ---- Capítulo 3 · Carretera
  { ch: 3, name: 'Ruedas', stars: 1, desc: 'Un auto con gasolina te cambia la vida. Súbete a uno que funcione.', rw: { v: 50, mat: { gasolina: 2 } }, steps: [S('until', { f: c => c.driving, txt: 'Súbete a un vehículo y manéjalo' })] },
  { ch: 3, name: 'El taller', stars: 1, desc: 'Las armas se gastan. En la mesa de trabajo haz un kit de reparación con chatarra, tornillos y cinta.', rw: { v: 50, mat: { tornillos: 3 } }, steps: [S('have', { what: 'kit', n: 1, txt: 'Haz un kit de reparación (mesa de trabajo)' })] },
  { ch: 3, name: 'Combustible', stars: 2, desc: 'La gasolinera del norte tiene bidones. Llénalos sin que te rodeen.', rw: { v: 70, mat: { gasolina: 3 } }, steps: [S('go', { at: 'gas', r: 30, txt: 'Ve a la gasolinera del norte' }), S('clear', { at: 'gas', r: 30, n: 7, txt: 'Despeja la gasolinera' }), S('use', { at: 'gas', label: 'Llenar los bidones', dur: 4, txt: 'Llena los bidones' })] },
  { ch: 3, name: 'Retén militar', stars: 3, desc: 'Los soldados del retén cayeron, pero sus cajas siguen ahí.', rw: { v: 100, weapon: 'shotgun', ammo: { shells: 12 } }, steps: [S('go', { at: 'reten', r: 40, txt: 'Ve al retén militar' }), S('clear', { at: 'reten', r: 35, n: 8, mil: true, txt: 'Elimina a los soldados infectados' }), S('use', { at: 'reten', label: 'Abrir la caja de armas', dur: 3, txt: 'Abre la caja de armas' })] },
  { ch: 3, name: 'Militares', stars: 3, desc: 'Los zombies con casco aguantan más. Apunta a la cabeza.', rw: { v: 90 }, steps: [S('kill', { n: 3, mil: true, txt: 'Elimina zombies militares' })] },
  { ch: 3, name: 'La caseta', stars: 2, desc: 'Cruza la caseta de cobro embotellada. La caja de la caseta sigue llena.', rw: { v: 90, mat: { cobre: 2 } }, steps: [S('go', { at: 'toll', r: 30, txt: 'Llega a la caseta de cobro' }), S('use', { at: 'toll', label: 'Abrir la caja de la caseta', dur: 3, txt: 'Abre la caja de la caseta', spawnN: 6 })] },
  { ch: 3, name: 'Tráiler volcado', stars: 2, desc: 'La carga del tráiler eran medicinas. Recógelas antes de que oscurezca.', rw: { v: 70, med: 3 }, steps: [S('use', { at: 'trailer', label: 'Sacar las cajas de medicina', dur: 3.5, txt: 'Saca las medicinas del tráiler', before: 19 })] },
  { ch: 3, name: 'Calor', stars: 3, desc: 'El desierto no perdona. Llega al tren detenido sin quedarte sin agua.', rw: { v: 90, water: 2 }, steps: [S('go', { at: 'train', r: 40, txt: 'Cruza el desierto hasta el tren detenido', keep: c => c.water > 5, fail: 'Te quedaste sin agua en el desierto.' })] },
  { ch: 3, name: 'El tren', stars: 3, desc: 'Revisa los vagones del tren. En uno hay comida; en otro, algo que no esperabas.', rw: { v: 110, weapon: 'crossbow', ammo: { bolts: 10 } }, steps: [S('use', { at: 'train', label: 'Revisar el vagón de carga', dur: 3, txt: 'Revisa el vagón de carga' }), S('clear', { at: 'train', r: 30, n: 8, txt: 'Salieron del otro vagón: elimínalos' })] },
  { ch: 3, name: 'Helicóptero caído', stars: 3, desc: 'Entre el humo está el helicóptero militar. Su caja negra puede decir a dónde iba.', rw: { v: 120 }, steps: [S('go', { at: 'heli', r: 40, txt: 'Llega al helicóptero caído' }), S('use', { at: 'heli', label: 'Sacar la caja negra', dur: 4, txt: 'Saca la caja negra', spawnN: 7, after: 'La grabación dice: "…evacuación a Base Norte… repito, Base Norte…"' })] },
  { ch: 3, name: 'Persecución', stars: 4, desc: 'Una horda de corredores sale del monte. Súbete a un auto y llega al Periférico.', limit: 120, rw: { v: 250 }, steps: [S('until', { f: c => c.driving, txt: 'Súbete a un vehículo' }), S('go', { at: 'motel', r: 60, run: 8, txt: 'Maneja hasta el Periférico, por el motel' })] },
  { ch: 3, name: 'Motel El Descanso', stars: 3, desc: 'Pasa un rato en el motel. Alguien toca las puertas, cuarto por cuarto.', rw: { v: 120 }, steps: [S('hold', { at: 'motel', r: 35, sec: 90, every: 11, n: 3, txt: 'Aguanta en el motel' })] },
  { ch: 3, name: 'El cuarto 5', stars: 2, desc: 'En el cuarto 5 hay un mapa con marcas en rojo.', rw: { v: 80 }, steps: [S('use', { at: 'motel', label: 'Revisar el mapa del cuarto 5', dur: 2.5, txt: 'Busca el mapa del cuarto 5', after: 'Las marcas en rojo llevan a San Isidro, al hospital… y a un río con una fábrica.' })] },
  // ---- Capítulo 4 · San Isidro
  { ch: 4, name: 'Bienvenidos a San Isidro', stars: 1, desc: 'Entra al pueblo y llega a su plaza.', rw: { v: 50 }, steps: [S('go', { at: 'tplaza', r: 25, txt: 'Llega a la plaza de San Isidro' })] },
  { ch: 4, name: 'La iglesia', stars: 1, desc: 'Adentro de la iglesia no entran. Ve quién se esconde ahí.', rw: { v: 50 }, steps: [S('use', { at: 'church', label: 'Hablar con quien se esconde en la iglesia', dur: 1.5, txt: 'Entra a la iglesia', after: 'Un señor mayor: "La farmacia está tomada. Si tocas la campana, se van tras el ruido."' })] },
  { ch: 4, name: 'Campanas', stars: 3, desc: 'Toca la campana para llevarte a la horda lejos de la farmacia.', rw: { v: 90 }, steps: [S('use', { at: 'church', label: 'Tocar la campana', dur: 3, txt: 'Toca la campana de la iglesia' }), S('hold', { at: 'church', r: 30, sec: 60, every: 8, n: 4, txt: 'Aguanta mientras llegan' })] },
  { ch: 4, name: 'Medicinas', stars: 3, desc: 'Saquea la farmacia del pueblo antes de que la horda regrese.', limit: 120, rw: { v: 100, med: 4 }, steps: [S('use', { at: 'tpharm', label: 'Vaciar la trastienda de la farmacia', dur: 4, txt: 'Saquea la farmacia' })] },
  { ch: 4, name: 'La fiebre', stars: 3, desc: 'Uno de los tuyos tiene fiebre. En el Hospital General hay antibióticos.', rw: { v: 110, med: 2 }, steps: [S('go', { at: 'hosp', r: 50, txt: 'Llega al Hospital General' }), S('use', { at: 'hosp', label: 'Tomar los antibióticos', dur: 3, txt: 'Busca los antibióticos', spawnN: 6 })] },
  { ch: 4, name: 'Urgencias', stars: 4, desc: 'Cruza urgencias. Cada ruido despierta a alguien.', rw: { v: 130 }, steps: [S('clear', { at: 'hosp', r: 35, n: 12, txt: 'Limpia el área de urgencias' })] },
  { ch: 4, name: 'El quirófano', stars: 3, desc: 'En el quirófano está el expediente del primer paciente.', rw: { v: 110 }, steps: [S('use', { at: 'hosp', label: 'Leer el expediente del paciente cero', dur: 3, txt: 'Encuentra el expediente', after: 'El expediente: "Trabajador de la embotelladora Chispa Verde. Insomnio de 9 días. Luego, nada de pulso… y seguía caminando."' })] },
  { ch: 4, name: 'La azotea del hospital', stars: 3, desc: 'Prende la señal en la azotea para que te vean desde lejos.', rw: { v: 150 }, steps: [S('use', { at: 'hosp', label: 'Prender la señal de humo', dur: 4, txt: 'Prende la señal', spawnN: 6 }), S('hold', { at: 'hosp', r: 40, sec: 45, every: 9, n: 3, txt: 'Aguanta mientras sube el humo' })] },
  { ch: 4, name: 'La estación del pueblo', stars: 2, desc: 'Revisa la estación de tren junto al mar.', rw: { v: 70, mat: { metal: 4, cobre: 2 } }, steps: [S('use', { at: 'station', label: 'Revisar la taquilla', dur: 3, txt: 'Revisa la estación' })] },
  { ch: 4, name: 'El faro', stars: 2, desc: 'Sube al faro y mira lejos con los binoculares del guardia.', rw: { v: 80 }, steps: [S('use', { at: 'light', label: 'Mirar con los binoculares', dur: 3, txt: 'Llega al faro', after: 'Al oeste, muy lejos, se ve humo entre rascacielos: Nueva Aurora. Hay alguien vivo allá.' })] },
  { ch: 4, name: 'Por el Periférico', stars: 2, desc: 'Viaja por el Periférico hasta Nueva Aurora.', rw: { v: 120 }, steps: [S('go', { at: 'naGate', r: 80, txt: 'Llega a Nueva Aurora (al oeste)' })] },
  { ch: 4, name: 'Despedida', stars: 3, desc: 'Antes de irte lejos, regresa a la plaza a ver a tu gente.', rw: { v: 90 }, steps: [S('go', { at: 'plaza', r: 20, txt: 'Regresa a tu plaza' }), S('rescue', { n: 1, txt: 'Rescata al siguiente sobreviviente que pida ayuda' })] },
  // ---- Capítulo 5 · Nueva Aurora
  { ch: 5, name: 'La ciudad que no duerme', stars: 2, desc: 'Entra a Nueva Aurora y llega al Parque Central.', rw: { v: 80 }, steps: [S('go', { at: 'park', r: 60, txt: 'Llega al Parque Central' })] },
  { ch: 5, name: 'Bastión', stars: 2, desc: 'Hay sobrevivientes atrincherados. Encuentra el Bastión y habla con Bruno, el vigía.', rw: { v: 100 }, steps: [S('talk', { who: 'Bruno', near: 'bastion', txt: 'Habla con Bruno en el Bastión' })] },
  { ch: 5, name: 'Comercio', stars: 1, desc: 'Don Aurelio cambia cosas. Ve qué tiene.', rw: { v: 50 }, steps: [S('talk', { who: 'Don Aurelio', near: 'bastion', txt: 'Habla con Don Aurelio' })] },
  { ch: 5, name: 'Bajo la calle', stars: 3, desc: 'Baja por una coladera a la alcantarilla y vuelve a salir.', rw: { v: 100 }, steps: [S('talk', { who: 'Bajar a la alcantarilla', txt: 'Baja por una coladera' }), S('talk', { who: 'Subir a la calle', txt: 'Sal por otra coladera' })] },
  { ch: 5, name: 'La comisaría', stars: 3, desc: 'En la Comisaría del Distrito 4 quedaron casilleros con munición.', rw: { v: 120, ammo: { pistol: 30, shells: 10 } }, steps: [S('go', { at: 'police', r: 45, txt: 'Llega a la comisaría' }), S('clear', { at: 'police', r: 35, n: 9, txt: 'Limpia la comisaría' }), S('use', { at: 'police', label: 'Abrir los casilleros', dur: 3, txt: 'Abre los casilleros' })] },
  { ch: 5, name: 'Bomberos 12', stars: 3, desc: 'La Estación de Bomberos 12 tiene equipo de rescate.', rw: { v: 120, mat: { herram: 2, metal: 4 } }, steps: [S('go', { at: 'fire', r: 45, txt: 'Llega a la estación de bomberos' }), S('use', { at: 'fire', label: 'Tomar el equipo de rescate', dur: 3, txt: 'Toma el equipo', spawnN: 7 })] },
  { ch: 5, name: 'La escuela', stars: 4, desc: 'Nico dice que su hermana se escondió en la Escuela Primaria Aurora.', rw: { v: 180 }, steps: [S('go', { at: 'school', r: 45, txt: 'Llega a la escuela' }), S('clear', { at: 'school', r: 35, n: 12, txt: 'Limpia el patio' }), S('use', { at: 'school', label: 'Buscar en los salones', dur: 3, txt: 'Busca en los salones', after: 'En un salón hay un dibujo de Nico y una nota: "Me fui al Bastión con la maestra." Está a salvo.' })] },
  { ch: 5, name: 'El museo', stars: 2, desc: 'En el Museo de la Ciudad hay un plano antiguo del alcantarillado.', rw: { v: 80 }, steps: [S('use', { at: 'museum', label: 'Tomar el plano del alcantarillado', dur: 3, txt: 'Busca el plano en el museo' })] },
  { ch: 5, name: 'Hospital Metropolitano', stars: 4, desc: 'La Dra. Inés necesita su equipo del Hospital Metropolitano.', rw: { v: 180, med: 4 }, steps: [S('go', { at: 'metro', r: 45, txt: 'Llega al Hospital Metropolitano' }), S('clear', { at: 'metro', r: 35, n: 12, txt: 'Limpia la entrada' }), S('use', { at: 'metro', label: 'Tomar el maletín de la doctora', dur: 3, txt: 'Toma el maletín' })] },
  { ch: 5, name: 'La catedral', stars: 3, desc: 'Una horda te sigue. Corre a la Catedral de San Gabriel: adentro no entran.', limit: 90, rw: { v: 130 }, steps: [S('go', { at: 'cathedral', r: 30, run: 8, txt: '¡Corre a la catedral!' })] },
  { ch: 5, name: 'Torre Aurora', stars: 4, desc: 'Llega a la Torre Aurora, la más alta de la ciudad.', rw: { v: 160 }, steps: [S('go', { at: 'tower', r: 45, txt: 'Llega a la Torre Aurora' }), S('clear', { at: 'tower', r: 40, n: 10, txt: 'Limpia el vestíbulo' })] },
  { ch: 5, name: 'La antena', stars: 3, desc: 'El Profe necesita piezas de la antena de la torre.', rw: { v: 130, mat: { cobre: 3, electro: 2 } }, steps: [S('use', { at: 'tower', label: 'Desmontar el equipo de la antena', dur: 4, txt: 'Desmonta la antena' })] },
  { ch: 5, name: 'Embotelladora', stars: 4, desc: 'La embotelladora Chispa Verde está junto al río, al este de tu ciudad. Ahí empezó todo.', rw: { v: 200 }, steps: [S('go', { at: 'bottler', r: 50, txt: 'Llega a la embotelladora Chispa Verde' }), S('clear', { at: 'bottler', r: 40, n: 12, txt: 'Está llena de infectados' }), S('use', { at: 'bottler', label: 'Revisar la oficina del gerente', dur: 3.5, txt: 'Revisa la oficina', after: 'Una nota: "Lote cero: el aditivo quita el sueño… pero los voluntarios ya no despiertan. La Dra. Salgado se llevó las muestras."' })] },
  { ch: 5, name: 'La noche más larga', stars: 5, desc: 'Atacan el Bastión de noche. Defiéndelo con todos.', rw: { v: 500 }, steps: [S('go', { at: 'bastion', r: 40, txt: 'Ve al Bastión' }), S('hold', { at: 'bastion', r: 45, sec: 180, every: 8, n: 5, txt: 'Defiende el Bastión' })] },
  // ---- Capítulo 6 · La señal
  { ch: 6, name: 'Piezas de radio', stars: 2, desc: 'Con una radio de onda corta puedes pedir ayuda. Necesitas cobre, electrónica, baterías, alambre, cinta y herramientas.', rw: { v: 60 }, steps: [S('have', { what: 'mat.cobre', n: 3, txt: 'Junta cobre (cables, aparatos)' })] },
  { ch: 6, name: 'Base militar', stars: 4, desc: 'El cuarto de comunicaciones de la base militar tiene piezas de radio.', rw: { v: 180, mat: { electro: 2, cobre: 2 } }, steps: [S('go', { at: 'base', r: 80, txt: 'Entra a la base militar' }), S('clear', { at: 'base', r: 45, n: 12, mil: true, txt: 'Elimina a los soldados infectados' }), S('use', { at: 'base', label: 'Desarmar el radio de comunicaciones', dur: 4, txt: 'Toma las piezas de comunicaciones' })] },
  { ch: 6, name: 'El hangar', stars: 3, desc: 'En el hangar del aeropuerto hay combustible de aviación.', rw: { v: 120, mat: { gasolina: 3 } }, steps: [S('use', { at: 'hangar', label: 'Revisar los tambos del hangar', dur: 3, txt: 'Revisa el hangar', spawnN: 7 })] },
  { ch: 6, name: 'La torre de control', stars: 3, desc: 'Repara las luces de la pista desde la torre de control.', rw: { v: 120, mat: { bateria: 2 } }, steps: [S('use', { at: 'ctower', label: 'Reparar el tablero de luces', dur: 4, txt: 'Repara las luces de la pista' })] },
  { ch: 6, name: 'Últimas piezas', stars: 3, desc: 'La torre de guardabosques de la sierra tenía un radio de emergencia.', rw: { v: 120, mat: { electro: 2, alambre: 3, cinta: 2, herram: 1, cobre: 2 } }, steps: [S('use', { at: 'ranger', label: 'Tomar el radio de emergencia', dur: 3, txt: 'Llega a la torre de guardabosques' })] },
  { ch: 6, name: 'Ármala', stars: 1, desc: 'Arma la radio de onda corta en la mesa de trabajo de la plaza.', rw: { v: 80 }, steps: [S('until', { f: c => c.radio >= 1, txt: 'Arma la radio en la mesa de trabajo' })] },
  { ch: 6, name: '¿Hay alguien ahí?', stars: 2, desc: 'De noche la señal llega más lejos. Busca una frecuencia hasta que alguien conteste.', rw: { v: 100 }, steps: [S('until', { f: c => c.rescue !== 'off', txt: 'Usa la radio de noche hasta que conteste Base Norte' })] },
  { ch: 6, name: 'Avisar a todos', stars: 2, desc: 'Antes de irte, deja provisiones en la mesa para tu gente.', rw: { v: 80 }, steps: [S('go', { at: 'plaza', r: 20, txt: 'Ve a la plaza' }), S('have', { what: 'can', n: 2, txt: 'Lleva al menos 2 latas' })] },
  { ch: 6, name: 'La bengala', stars: 4, desc: 'Llega a la pista del aeropuerto a la hora acordada y prende la bengala.', rw: { v: 100 }, steps: [S('until', { f: c => c.rescue === 'hold' || c.rescue === 'landed' || c.rescue === 'done', txt: 'Ve a la pista a la hora de la cita' })] },
  { ch: 6, name: 'El final', stars: 5, desc: 'Aguanta la horda hasta que aterrice el helicóptero. Súbete.', rw: { v: 300 }, steps: [S('until', { f: c => c.rescue === 'done', txt: 'Aguanta y súbete al helicóptero' })] },
];
export const CHAPTERS = ['', 'Despertar', 'Raíces', 'Carretera', 'San Isidro', 'Nueva Aurora', 'La señal'];
STORY.forEach((m, i) => { m.i = i; m.id = 'h' + (i + 1); });

export { SIDE } from './side.js';
import { SIDE } from './side.js';
SIDE.forEach((m, i) => { m.i = i; m.id = 's' + (i + 1); });
export const CATS = { bas: 'Los del Bastión', ref: 'Tu refugio', saq: 'Saqueadores', cam: 'Campo, caza y naturaleza', dog: 'Tu perro', cv: 'Rastros de Chispa Verde', des: 'Desafíos' };

// ---------------------------------------------------------------- dos pistas: la historia y una misión secundaria a la vez
const evs = {}; // contadores de eventos (zombies eliminados, cosas revisadas, etc.)
let msgT = 0;
const side = { done: [], act: -1 }; // secundarias: hechas y la activa
const mk = (list, isSide) => ({ list, isSide, cur: 0, step: 0, started: false, t: 0, stepT: 0, base: {}, prop: null, spawned: [], hold: null, nextT: 0, near: 0, hp0: 100, zones: null, k0: 0 });
const TR = [mk(STORY, false), mk(SIDE, true)];
const H = TR[0], SD = TR[1];
Object.defineProperty(st, 'cur', { get: () => H.cur, set: v => H.cur = v }); Object.defineProperty(st, 'step', { get: () => H.step, set: v => H.step = v }); Object.defineProperty(st, 'started', { get: () => H.started, set: v => H.started = v });
export function initMissions(sc, a) { scene = sc; api = a; }
const curOf = tr => tr.isSide ? (side.act >= 0 ? SIDE[side.act] : null) : STORY[tr.cur] || null;
const storyCh = () => (STORY[H.cur] || STORY[STORY.length - 1]).ch + (H.cur >= STORY.length ? 1 : 0);
export function ev(kind, d = {}) {
  evs[kind] = (evs[kind] || 0) + 1; if (d.kind) evs[kind + ':' + d.kind] = (evs[kind + ':' + d.kind] || 0) + 1;
  if (kind === 'kill') {
    if (d.mil) evs.killMil = (evs.killMil || 0) + 1; if (d.melee) evs.killMelee = (evs.killMelee || 0) + 1; if (d.head) evs.killHead = (evs.killHead || 0) + 1;
    for (const tr of TR) { const m = curOf(tr), s = m && m.steps[tr.step]; if (!m || !tr.started) continue; if (m.nokill) tr.killed = true;
      if (s && s.k === 'kill' && s.at) { const p = at(s.at); if (Math.hypot(d.x - p.x, d.z - p.z) < (s.r || 60)) tr.near++; } }
  }
  if (kind === 'use' && d.label) evs['talk:' + d.label] = 1;
}
const count = (c, what) => { if (what.startsWith('mat.')) return c.player.mat[what.slice(4)] | 0; if (what === 'can') return (c.player.inv.can | 0) + (c.player.inv.cooked | 0); return c.player.inv[what] | 0; };
const killsOf = (tr, s) => s.at ? tr.near : (evs[s.melee ? 'killMelee' : s.head ? 'killHead' : s.mil ? 'killMil' : 'kill'] || 0) - (tr.base[s.melee ? 'killMelee' : s.head ? 'killHead' : s.mil ? 'killMil' : 'kill'] || 0);

function freeSpot(x, z) { // un punto cerca que no esté dentro de una pared
  for (let r = 0; r < 34; r += 2.5) for (let k = 0; k < (r ? 10 : 1); k++) { const a = k / 10 * 6.283 + r, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r, y = api.heightAt(px, pz); if (!T.inWater(px, pz) && !pointBlocked(px, y + 1, pz) && !pointBlocked(px, y + .4, pz)) return { x: px, z: pz, y }; }
  return { x, z, y: api.heightAt(x, z) };
}
function makeProp(x, z, col) {
  const g = new THREE.Group(), y = api.heightAt(x, z);
  const box = new THREE.Mesh(new THREE.BoxGeometry(.7, .5, .5), new THREE.MeshStandardMaterial({ color: 0x6b5a3a, roughness: .8 })); box.position.y = .25; box.castShadow = true; g.add(box);
  const lid = new THREE.Mesh(new THREE.BoxGeometry(.74, .06, .54), new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: .25, roughness: .5 })); lid.position.y = .53; g.add(lid);
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(.18, .35, 60, 10, 1, true), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: .16, depthWrite: false, side: THREE.DoubleSide })); beam.position.y = 30; g.add(beam);
  g.position.set(x, y, z); scene.add(g); return g;
}
function clearProp(tr) { if (tr.prop) { scene.remove(tr.prop.g); tr.prop = null; } }
function spawnAround(tr, p, n, r0 = 30, r1 = 50, run = false, mil = false) {
  for (let i = 0; i < n; i++) for (let k = 0; k < 6; k++) { const a = Math.random() * 6.283, r = r0 + Math.random() * (r1 - r0); const z = api.spawn(p.x + Math.cos(a) * r, p.z + Math.sin(a) * r, { run, mil }); if (z) { tr.spawned.push(z); break; } }
}
function startStep(tr, c) {
  const m = curOf(tr); if (!m) return; const s = m.steps[tr.step]; if (!s) return;
  tr.stepT = 0; clearProp(tr); tr.spawned = []; tr.hold = null; tr.near = 0; tr.sp = false; tr.spawnPending = s.spawnAt || null;
  tr.base = { kill: evs.kill || 0, killMil: evs.killMil || 0, killMelee: evs.killMelee || 0, killHead: evs.killHead || 0, home: c.home, min: c.minutes }; for (const k in evs) if (!k.startsWith('kill')) tr.base[k] = evs[k];
  if (s.k === 'talk') for (const k in evs) if (k.startsWith('talk:') && k.includes(s.who)) delete evs[k];
  if (s.k === 'zones') tr.zones = new Set();
  if (s.k === 'rescue' && !c.pendingNow) api.callNext?.();
  if (s.k === 'use') { const p = at(s.at), f = freeSpot(p.x, p.z); tr.prop = { g: makeProp(f.x, f.z, tr.isSide ? 0x5fd3a8 : 0xffc83a), x: f.x, z: f.z, s }; }
}
function reward(m, c) {
  const rw = m.rw || {}, got = [];
  if (rw.v) api.viales(rw.v, `Misión: ${m.name}`);
  if (rw.med) { c.player.inv.med += rw.med; got.push(`${rw.med} botiquín${rw.med > 1 ? 'es' : ''}`); }
  if (rw.can) { c.player.inv.can += rw.can; got.push(`${rw.can} lata${rw.can > 1 ? 's' : ''}`); }
  if (rw.water) { c.player.inv.water += rw.water; got.push(`${rw.water} agua`); }
  if (rw.ammo) for (const k in rw.ammo) { c.player.ammo[k] = (c.player.ammo[k] | 0) + rw.ammo[k]; got.push(`${rw.ammo[k]} ${k === 'shells' ? 'cartuchos' : k === 'bolts' ? 'virotes' : 'balas'}`); }
  if (rw.mat) for (const k in rw.mat) { c.player.mat[k] = (c.player.mat[k] | 0) + rw.mat[k]; got.push(`${rw.mat[k]} ${api.matName(k)}`); }
  if (rw.weapon) { api.giveWeapon(rw.weapon); got.push(api.weaponName(rw.weapon)); }
  return [rw.v ? `+${rw.v} Viales` : '', ...got].filter(Boolean).join(' · ');
}
function complete(tr, c) {
  const m = curOf(tr); clearProp(tr); const sub = reward(m, c);
  api.banner({ kick: tr.isSide ? 'SECUNDARIA COMPLETADA' : 'MISIÓN COMPLETADA', title: m.name, sub, good: true });
  if (tr.isSide) { side.done.push(m.id); side.act = -1; } else { st.done.push(m.id); tr.cur++; }
  api.hud(); tr.step = 0; tr.started = false; tr.nextT = 4.5; api.save();
}
function fail(tr, why) {
  const m = curOf(tr); clearProp(tr); tr.hold = null; api.rain?.(false);
  api.banner({ kick: tr.isSide ? 'SECUNDARIA FALLIDA' : 'MISIÓN FALLIDA', title: m.name, sub: `${why} Vuelve a intentarlo.`, bad: true });
  st.fails++; tr.step = 0; tr.started = false; tr.nextT = 5;
}
function tick(tr, dt, c) {
  if (tr.nextT > 0) { tr.nextT -= dt; return; }
  const m = curOf(tr); if (!m) return;
  if (!tr.started) { tr.started = true; tr.t = 0; tr.killed = false; tr.hp0 = c.hp; tr.k0 = evs.kill || 0;
    api.banner({ kick: tr.isSide ? `SECUNDARIA · ${CATS[m.cat].toUpperCase()} · ${'★'.repeat(m.stars)}` : `CAPÍTULO ${m.ch} · MISIÓN ${m.i + 1} · ${'★'.repeat(m.stars)}`, title: m.name, sub: m.desc }); startStep(tr, c); }
  tr.t += dt; tr.stepT += dt;
  const s = m.steps[tr.step]; if (!s) return;
  if (tr.spawnPending) { const p = at(tr.spawnPending); if (Math.hypot(c.pos.x - p.x, c.pos.z - p.z) < 70) { spawnAround(tr, p, s.spawnN || 6, 15, 40); tr.spawnPending = null; } }
  // reglas de la misión
  if (m.limit && tr.t > m.limit) return fail(tr, 'Se acabó el tiempo.');
  if (m.stealth && c.seen) return fail(tr, 'Te vieron.');
  if (m.nohit && c.hp < tr.hp0 - .5) return fail(tr, 'Te hirieron.');
  if (m.nokill && tr.killed) return fail(tr, 'Eliminaste a alguien.');
  if (m.nolight && c.light) return fail(tr, 'Prendiste la linterna.');
  if (m.nocrash && c.driving && c.carHp < tr.carHp0 - 1) return fail(tr, 'Chocaste.');
  if (m.nocrash && c.driving && tr.carHp0 == null) tr.carHp0 = c.carHp;
  if (s.keep && !s.keep(c)) return fail(tr, s.fail || '');
  if (s.before != null && c.hour >= s.before && c.hour < s.before + 1 && tr.stepT > 5) return fail(tr, 'Oscureció.');
  if (!c.alive) return fail(tr, 'Moriste.');
  let ok = false; const p = s.at ? at(s.at) : null, d = p ? Math.hypot(c.pos.x - p.x, c.pos.z - p.z) : 0;
  switch (s.k) {
    case 'go': ok = d < (s.r || 15) && (!s.drive || c.driving); if (s.run && !tr.sp) { tr.sp = true; spawnAround(tr, c.pos, s.run, 25, 40, true); } break;
    case 'kill': ok = killsOf(tr, s) >= s.n && (!s.dog || c.hasDog); break;
    case 'clear': { if (d < (s.r || 30) + 45 && !tr.spawned.length) spawnAround(tr, p, s.n, 8, (s.r || 30) * .8, false, !!s.mil);
      if (tr.spawned.length && tr.spawned.some(z => z.alive) && !tr.spawned.some(z => z.alive && c.zlist.includes(z))) tr.spawned = []; // te fuiste y desaparecieron: vuelven a salir cuando regreses
      ok = tr.spawned.length > 0 && tr.spawned.every(z => !z.alive) && !c.zombiesNear(p, s.r || 30); break; }
    case 'use': { const pr = tr.prop; ok = pr && pr.used; if (pr && s.spawnN && !pr.sp && Math.hypot(c.pos.x - pr.x, c.pos.z - pr.z) < 45) { pr.sp = true; spawnAround(tr, pr, s.spawnN, 18, 35); } break; }
    case 'hold': {
      if (!tr.hold) { tr.hold = { left: s.sec, wave: 0 }; if (s.rain) api.rain?.(true); }
      if (d < (s.r || 40)) tr.hold.left -= dt; else if ((msgT -= dt) <= 0) { msgT = 4; api.toast('Regresa: tienes que aguantar ahí.'); }
      if ((tr.hold.wave -= dt) <= 0) { tr.hold.wave = s.every || 10; spawnAround(tr, p, s.n || 3, 40, 60, true); api.noise(p, 120); }
      ok = tr.hold.left <= 0; if (ok) api.rain?.(false); break; }
    case 'until': ok = !!s.f(c); break;
    case 'search': ok = (evs.search || 0) - (tr.base.search || 0) >= s.n; break;
    case 'have': ok = count(c, s.what) >= s.n; break;
    case 'ev': ok = (evs[s.e] || 0) - (tr.base[s.e] || 0) >= s.n; break;
    case 'talk': ok = Object.keys(evs).some(k => k.startsWith('talk:') && k.includes(s.who)); break;
    case 'rescue': ok = c.home - tr.base.home >= s.n; break;
    case 'wait': ok = c.minutes - tr.base.min >= s.min; break;
    case 'zones': if (c.zone) tr.zones.add(c.zone); ok = tr.zones.size >= s.n; break;
  }
  if (ok) { if (s.after) api.toast(s.after, 7); tr.step++; if (tr.step >= m.steps.length) complete(tr, c); else startStep(tr, c); }
}
export function update(dt, c) { if (c.cine) return; for (const tr of TR) tick(tr, dt, c); }
function objOf(tr, c) {
  const m = curOf(tr); if (!m || tr.nextT > 0 || !tr.started) return null; const s = m.steps[tr.step]; if (!s) return null;
  const lines = [];
  m.steps.forEach((q, i) => { if (i > tr.step) return; let t = q.txt;
    if (i === tr.step) {
      if (q.k === 'kill') t += ` (${Math.min(q.n, killsOf(tr, q))}/${q.n})`;
      if (q.k === 'search') t += ` (${Math.min(q.n, (evs.search || 0) - (tr.base.search || 0))}/${q.n})`;
      if (q.k === 'ev' && q.n > 1) t += ` (${Math.min(q.n, (evs[q.e] || 0) - (tr.base[q.e] || 0))}/${q.n})`;
      if (q.k === 'have') t += ` (${Math.min(q.n, count(c, q.what))}/${q.n})`;
      if (q.k === 'zones' && tr.zones) t += ` (${tr.zones.size}/${q.n})`;
      if (q.k === 'wait') t += ` · ${Math.max(0, Math.ceil((q.min - (c.minutes - tr.base.min)) / 60))} h`;
      if (q.k === 'clear' && tr.spawned.length) t += ` (quedan ${tr.spawned.filter(z => z.alive).length})`;
      if (q.k === 'hold' && tr.hold) t += ` · ${Math.max(0, Math.ceil(tr.hold.left))} s`;
      if (q.k === 'go' || q.k === 'use' || q.k === 'clear') { const p = at(q.at || 'plaza'), d = Math.hypot(c.pos.x - p.x, c.pos.z - p.z); if (d > 40) t += ` · ${d > 1000 ? (d / 1000).toFixed(1) + ' km' : Math.round(d) + ' m'}`; }
    }
    lines.push(`${i < tr.step ? '☑' : '◻'} ${t}`); });
  if (m.limit) lines.push(`⏱ ${Math.max(0, Math.ceil(m.limit - tr.t))} s`);
  if (m.stealth) lines.push('👁 Que no te vean');
  if (m.nohit) lines.push('♥ Sin recibir daño'); if (m.nokill) lines.push('☮ Sin eliminar a nadie'); if (m.nolight) lines.push('🔦 Sin linterna'); if (m.nocrash) lines.push('🚗 Sin chocar');
  return { title: tr.isSide ? `◆ ${m.name.toUpperCase()}` : `${m.i + 1} · ${m.name.toUpperCase()}`, lines };
}
// lo que se ve en el recuadro de objetivo (la historia arriba, la secundaria abajo)
export function objective(c) {
  const a = objOf(H, c), b = objOf(SD, c); if (!a && !b) return null; if (!b) return a; if (!a) return b;
  return { title: a.title, lines: [...a.lines, `<b class="side">${b.title}</b>`, ...b.lines] };
}
function markOf(tr) {
  const m = curOf(tr); if (!m || !tr.started || tr.nextT > 0) return []; const s = m.steps[tr.step]; if (!s) return [];
  if (tr.prop && !tr.prop.used) return [{ x: tr.prop.x, z: tr.prop.z, kind: 'help' }];
  if (s.at && (s.k === 'go' || s.k === 'clear' || s.k === 'hold' || s.k === 'kill')) { const p = at(s.at); return [{ x: p.x, z: p.z, kind: 'help' }]; }
  if (s.k === 'talk' && s.near) { const p = at(s.near); return [{ x: p.x, z: p.z, kind: 'help' }]; }
  return [];
}
export function markers() { return [...markOf(H), ...markOf(SD)]; }
export function usable(p) {
  for (const tr of TR) { const pr = tr.prop; if (!pr || pr.used || Math.hypot(p.x - pr.x, p.z - pr.z) > 2.2) continue;
    return { label: pr.s.label, work: { kind: 'search', dur: pr.s.dur || 2, done: () => { if (tr.prop) { tr.prop.used = true; scene.remove(tr.prop.g); } } } }; }
  return null;
}
// lista para el menú
export function list() { return STORY.map((m, i) => ({ ...m, state: st.done.includes(m.id) || i < H.cur ? 'done' : i === H.cur ? 'cur' : 'locked' })); }
const prevOk = m => m.prev == null || side.done.includes(SIDE[m.prev].id);
export function sideList() { const ch = storyCh(); return SIDE.map((m, i) => ({ ...m, prevName: m.prev != null ? SIDE[m.prev].name : '', why: (m.req || 1) > ch ? 'cap' : !prevOk(m) ? 'prev' : '', state: side.done.includes(m.id) ? 'done' : side.act === i ? 'cur' : (m.req || 1) <= ch && prevOk(m) ? 'open' : 'locked' })); }
export function startSide(i) { const m = SIDE[i]; if (!m || side.done.includes(m.id) || (m.req || 1) > storyCh() || !prevOk(m)) return false; clearProp(SD); SD.started = false; SD.step = 0; SD.nextT = .3; side.act = i; return true; }
export function dropSide() { clearProp(SD); side.act = -1; SD.started = false; SD.step = 0; }
export const sideActive = () => side.act;
export const total = () => STORY.length + SIDE.length;
export function serialize() { return { c: H.cur, d: st.done, f: st.fails, sd: side.done, sa: side.act }; }
export function load(d, c) {
  for (const tr of TR) { clearProp(tr); tr.started = false; tr.step = 0; tr.nextT = 2; }
  side.done = Array.isArray(d?.sd) ? d.sd : []; side.act = typeof d?.sa === 'number' ? d.sa : -1;
  if (d) { H.cur = d.c | 0; st.done = Array.isArray(d.d) ? d.d : []; st.fails = d.f | 0; return; }
  // partida que ya existía: se saltan (sin premio) las misiones que ya estaban cumplidas
  H.cur = 0; st.done = [];
  while (STORY[H.cur] && STORY[H.cur].steps.every(s => s.k === 'until' && s.f(c))) { st.done.push(STORY[H.cur].id); H.cur++; }
}
// menú de pruebas
export function devSkip() { const tr = side.act >= 0 ? SD : H, m = curOf(tr); if (!m) return; clearProp(tr); if (tr.isSide) { side.done.push(m.id); side.act = -1; } else { st.done.push(m.id); tr.cur++; } tr.step = 0; tr.started = false; tr.nextT = .5; }
export function devStep() { const tr = side.act >= 0 ? SD : H, m = curOf(tr); if (!m) return; clearProp(tr); tr.step++; if (tr.step >= m.steps.length) { tr.step = 0; tr.started = false; if (tr.isSide) side.act = -1; else tr.cur++; } else startStep(tr, api.ctx()); }
export function _dbg() { return { H, SD, at, freeSpot, evs }; }
