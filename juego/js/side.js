// Misiones secundarias: se escogen en la pausa (MISIONES) y se juegan a la par de la historia, una a la vez.
// req: el capítulo de la historia en que se abren. Mismos pasos que la historia (ver missions.js).
const S = (k, o) => ({ k, ...o });
const bas = (name, stars, desc, rw, steps, o = {}) => ({ cat: 'bas', req: 5, name, stars, desc, rw, steps, ...o });
const ref = (name, stars, desc, rw, steps, o = {}) => ({ cat: 'ref', req: 2, name, stars, desc, rw, steps, ...o });
const saq = (name, stars, desc, rw, steps, o = {}) => ({ cat: 'saq', req: 2, name, stars, desc, rw, steps, ...o });
const cam = (name, stars, desc, rw, steps, o = {}) => ({ cat: 'cam', req: 2, name, stars, desc, rw, steps, ...o });
const dog = (name, stars, desc, rw, steps, o = {}) => ({ cat: 'dog', req: 2, name, stars, desc, rw, steps, ...o });
const cv = (name, stars, desc, rw, steps, o = {}) => ({ cat: 'cv', req: 3, name, stars, desc, rw, steps, ...o });
const des = (name, stars, desc, rw, steps, o = {}) => ({ cat: 'des', req: 1, name, stars, desc, rw, steps, ...o });

export const SIDE = [
  // ---- Los del Bastión (Nueva Aurora)
  bas('Mercancía perdida', 2, 'Don Aurelio perdió su camioneta de reparto en una avenida tomada.', { v: 90, can: 3 }, [S('talk', { who: 'Don Aurelio', near: 'bastion', txt: 'Habla con Don Aurelio' }), S('clear', { at: 'na1', r: 30, n: 8, txt: 'Limpia la avenida' }), S('use', { at: 'na1', label: 'Sacar las cajas de la camioneta', dur: 3, txt: 'Recupera la mercancía' })]),
  bas('Precio justo', 1, 'Don Aurelio necesita 10 latas para cambiar con otros grupos.', { v: 70, mat: { tornillos: 4 } }, [S('have', { what: 'can', n: 10, txt: 'Junta latas' }), S('go', { at: 'bastion', r: 25, txt: 'Llévalas al Bastión' })]),
  bas('La competencia', 3, 'Unos saqueadores le venden caro a la gente en el Supermercado La Canasta.', { v: 120, ammo: { pistol: 18 } }, [S('go', { at: 'market', r: 45, txt: 'Ve al Supermercado La Canasta' }), S('clear', { at: 'market', r: 35, n: 10, txt: 'Echa a los que están ahí' })]),
  bas('El gran negocio', 4, 'Lleva la mercancía de Don Aurelio hasta la Plaza de la Aurora antes de que se junte la horda.', { v: 200 }, [S('use', { at: 'bastion', label: 'Cargar el carrito de mercancía', dur: 2, txt: 'Carga la mercancía en el Bastión' }), S('go', { at: 'aurora', r: 30, run: 7, txt: 'Llévala a la Plaza de la Aurora' })], { limit: 240 }),
  bas('Vendas', 1, 'La Dra. Inés se quedó sin vendas.', { v: 50, med: 1 }, [S('have', { what: 'mat.tela', n: 8, txt: 'Junta tela' }), S('go', { at: 'bastion', r: 25, txt: 'Llévala al Bastión' })]),
  bas('Herido en la avenida', 3, 'Un sobreviviente se desangra en la calle. Llega antes de que sea tarde.', { v: 130 }, [S('use', { at: 'na4', label: 'Vendar al herido', dur: 3, txt: 'Llega con el herido', spawnN: 6 })], { limit: 120 }),
  bas('Muestras', 4, 'La Dra. Inés quiere estudiar a los militares infectados.', { v: 160, med: 2 }, [S('kill', { n: 3, mil: true, txt: 'Elimina zombies militares' }), S('go', { at: 'bastion', r: 25, txt: 'Lleva las muestras al Bastión' })]),
  bas('Hospital de campaña', 2, 'Hacen falta camillas en el Bastión.', { v: 100 }, [S('have', { what: 'mat.tela', n: 6, txt: 'Junta tela' }), S('have', { what: 'mat.metal', n: 4, txt: 'Junta chatarra' }), S('go', { at: 'bastion', r: 25, txt: 'Llévalas al Bastión' })]),
  bas('Ojos en el cielo', 2, 'Bruno quiere reflectores en tres puntos de la ciudad.', { v: 110 }, [S('use', { at: 'na1', label: 'Colocar reflector', dur: 3, txt: 'Coloca el reflector del oeste' }), S('use', { at: 'na2', label: 'Colocar reflector', dur: 3, txt: 'Coloca el reflector del sur' }), S('use', { at: 'na4', label: 'Colocar reflector', dur: 3, txt: 'Coloca el reflector del este' })]),
  bas('Francotirador', 3, 'Ayuda a Bruno a cuidar la entrada del Bastión.', { v: 140, ammo: { rifle: 20 } }, [S('kill', { n: 10, at: 'bastion', r: 80, txt: 'Elimina zombies cerca del Bastión' })]),
  bas('El hermano de Bruno', 4, 'El hermano de Bruno se fue a la Estación Central y no volvió.', { v: 200 }, [S('go', { at: 'naStation', r: 45, txt: 'Llega a la Estación Central' }), S('clear', { at: 'naStation', r: 35, n: 12, txt: 'Limpia los andenes' }), S('use', { at: 'naStation', label: 'Revisar la mochila del andén', dur: 3, txt: 'Busca rastros', after: 'Es su mochila. Adentro, una foto de los dos de niños y una nota: "Me fui al norte, a la plataforma."' })]),
  bas('Vigilancia nocturna', 3, 'Haz guardia una noche en el Bastión.', { v: 150 }, [S('until', { f: c => c.hour >= 20 || c.hour < 4, txt: 'Espera a que sea de noche' }), S('hold', { at: 'bastion', r: 45, sec: 120, every: 10, n: 3, txt: 'Cuida el Bastión' })]),
  bas('Batería muerta', 1, 'Chava necesita una batería.', { v: 60 }, [S('have', { what: 'mat.bateria', n: 1, txt: 'Consigue una batería' }), S('go', { at: 'bastion', r: 25, txt: 'Llévasela a Chava' })]),
  bas('El auto del abuelo', 2, 'Chava quiere revivir un auto viejo.', { v: 110, mat: { gasolina: 2 } }, [S('have', { what: 'mat.metal', n: 6, txt: 'Junta chatarra' }), S('have', { what: 'mat.tornillos', n: 6, txt: 'Junta tornillos' }), S('have', { what: 'mat.cobre', n: 2, txt: 'Junta cobre' }), S('talk', { who: 'Chava', near: 'bastion', txt: 'Llévaselo a Chava' })]),
  bas('Blindaje', 3, 'Hay que blindar las entradas del Bastión con lámina.', { v: 140 }, [S('have', { what: 'mat.metal', n: 8, txt: 'Junta chatarra' }), S('have', { what: 'mat.alambre', n: 4, txt: 'Junta alambre' }), S('go', { at: 'bastion', r: 25, txt: 'Llévalo al Bastión' })]),
  bas('Carrera loca', 4, 'Chava apostó que llegas del Bastión al Periférico en menos de dos minutos.', { v: 220 }, [S('go', { at: 'bastion', r: 25, txt: 'Ve al Bastión' }), S('until', { f: c => c.driving, txt: 'Súbete a un vehículo' }), S('go', { at: 'na3', r: 50, drive: true, txt: '¡Maneja hasta el Periférico del oeste!' })], { limit: 150 }),
  bas('Mole de olla', 2, 'La Abuela Carmen quiere cocinar para todos.', { v: 90 }, [S('ev', { e: 'butcher', n: 1, txt: 'Caza un animal y destázalo' }), S('ev', { e: 'cook', n: 1, txt: 'Asa la carne' }), S('talk', { who: 'Abuela Carmen', near: 'bastion', txt: 'Llévasela a la Abuela Carmen' })]),
  bas('Huerto en la azotea', 2, 'La Abuela Carmen quiere un huerto.', { v: 90 }, [S('have', { what: 'water', n: 3, txt: 'Junta agua' }), S('go', { at: 'bastion', r: 25, txt: 'Llévala al Bastión' })]),
  bas('La receta perdida', 3, 'El recetario de la Abuela Carmen quedó en su departamento.', { v: 120 }, [S('use', { at: 'na2', label: 'Tomar el recetario', dur: 2.5, txt: 'Busca el departamento', spawnN: 8 })]),
  bas('Fiesta', 3, 'Una comida para todo el Bastión.', { v: 160 }, [S('have', { what: 'can', n: 12, txt: 'Junta comida' }), S('have', { what: 'water', n: 6, txt: 'Junta agua' }), S('go', { at: 'bastion', r: 25, txt: 'Llévala al Bastión' })]),
  bas('La pelota', 2, 'Nico dejó su pelota en el patio de la escuela. No hagas ruido.', { v: 80 }, [S('use', { at: 'school', label: 'Tomar la pelota', dur: 1.5, txt: 'Recupera la pelota sin que te vean' })], { stealth: true }),
  bas('El perro del parque', 2, 'Un perro ronda el Parque Central. Nico quiere que lo cuides.', { v: 90 }, [S('go', { at: 'park', r: 60, txt: 'Ve al Parque Central' }), S('until', { f: c => c.hasDog, txt: 'Consigue un perro que te acompañe (tienda o rancho)' })]),
  bas('Cómics', 1, 'Nico colecciona cómics. Hay en los puestos de periódicos.', { v: 70 }, [S('use', { at: 'na1', label: 'Tomar el cómic', dur: 1.5, txt: 'Puesto del oeste' }), S('use', { at: 'na4', label: 'Tomar el cómic', dur: 1.5, txt: 'Puesto del este' }), S('use', { at: 'park', label: 'Tomar el cómic', dur: 1.5, txt: 'Puesto del parque' })]),
  bas('Las escondidas', 3, 'Nico se escondió y no regresa. Encuéntralo antes de que oscurezca.', { v: 130 }, [S('use', { at: 'museum', label: 'Sacar a Nico de su escondite', dur: 2, txt: 'Busca a Nico (el museo)', before: 19 })]),
  bas('Mapa del norte', 2, 'Valeria marcó lugares en su mapa.', { v: 110 }, [S('go', { at: 'na1', r: 30, txt: 'Lugar 1' }), S('go', { at: 'na2', r: 30, txt: 'Lugar 2' }), S('go', { at: 'na3', r: 30, txt: 'Lugar 3' }), S('go', { at: 'na4', r: 30, txt: 'Lugar 4' })]),
  bas('Saltos', 3, 'Valeria quiere ver la ciudad desde lo alto de la Torre Aurora.', { v: 120 }, [S('go', { at: 'tower', r: 40, txt: 'Llega a la Torre Aurora' }), S('until', { f: c => c.pos.y > 30, txt: 'Sube a lo alto de algún edificio' })]),
  bas('Ruta segura', 3, 'Abre un camino por la alcantarilla.', { v: 130 }, [S('talk', { who: 'Bajar a la alcantarilla', txt: 'Baja a la alcantarilla' }), S('kill', { n: 6, txt: 'Elimina lo que haya abajo' }), S('talk', { who: 'Subir a la calle', txt: 'Sal por otra coladera' })]),
  bas('La caída', 4, 'Valeria se lastimó en la Plaza Luminosa.', { v: 200, med: 2 }, [S('use', { at: 'na4', label: 'Ayudar a Valeria', dur: 3, txt: 'Llega con Valeria', spawnN: 8 }), S('go', { at: 'bastion', r: 25, run: 6, txt: 'Llévala al Bastión' })]),
  bas('Estática', 1, 'El Profe quiere radios viejos.', { v: 70, mat: { cobre: 2 } }, [S('search', { n: 6, txt: 'Revisa muebles en casas y oficinas' }), S('talk', { who: 'El Profe', near: 'bastion', txt: 'Habla con El Profe' })]),
  bas('El mensaje grabado', 2, 'En el aeropuerto hay una cinta grabada.', { v: 100 }, [S('use', { at: 'ctower', label: 'Escuchar la cinta', dur: 3, txt: 'Busca la cinta en el aeropuerto', after: 'La voz es de una mujer: "Soy la Dra. Salgado. Si oyen esto, el agua de mar… la respuesta está en el agua de mar."' })]),
  bas('Repetidor', 3, 'Arma un repetidor en la torre de vigilancia del desierto.', { v: 140 }, [S('use', { at: 'watch', label: 'Instalar el repetidor', dur: 4, txt: 'Llega a la torre de vigilancia', spawnN: 7 })]),
  bas('La última transmisión', 4, 'Transmite un aviso para toda la ciudad desde la Torre Aurora.', { v: 220 }, [S('use', { at: 'tower', label: 'Transmitir el aviso', dur: 4, txt: 'Llega a la torre' }), S('hold', { at: 'tower', r: 40, sec: 90, every: 9, n: 4, txt: 'Aguanta mientras se transmite' })]),
  // ---- Tu refugio
  ref('Catres', 1, 'Construye los catres para que tu gente duerma.', { v: 60 }, [S('until', { f: c => c.built('beds'), txt: 'Construye los catres' })]),
  ref('Cerca reforzada', 2, 'Pon lámina en la cerca.', { v: 90 }, [S('until', { f: c => c.built('armor'), txt: 'Refuerza la cerca con lámina' })]),
  ref('Expedición fallida', 3, 'Uno de los tuyos no regresó. Lo vieron por el rancho del oeste.', { v: 120 }, [S('go', { at: 'ranch2', r: 40, txt: 'Ve al rancho del oeste' }), S('clear', { at: 'ranch2', r: 30, n: 8, txt: 'Lo tienen rodeado' }), S('use', { at: 'ranch2', label: 'Ayudarlo a levantarse', dur: 2, txt: 'Ayúdalo' })]),
  ref('Pleito', 1, 'Dos de los tuyos se pelean por la comida. Lleva más.', { v: 50 }, [S('have', { what: 'can', n: 4, txt: 'Junta comida' }), S('go', { at: 'plaza', r: 20, txt: 'Regresa a la plaza' })]),
  ref('Enfermedad', 3, 'Medio refugio se enfermó.', { v: 120 }, [S('have', { what: 'med', n: 3, txt: 'Junta botiquines' }), S('go', { at: 'plaza', r: 20, txt: 'Llévalos a la plaza' })], { limit: 900 }),
  ref('Fuga de agua', 2, 'El tinaco se rompió. Hace falta agua mientras lo arreglan.', { v: 80 }, [S('have', { what: 'water', n: 4, txt: 'Junta agua' }), S('go', { at: 'plaza', r: 20, txt: 'Llévala a la plaza' })]),
  ref('Traición', 3, 'Alguien les pasa información a los saqueadores. Sigue al sospechoso hasta su punto de reunión.', { v: 130 }, [S('go', { at: 'gas3', r: 30, txt: 'Ve a la gasolinera del oeste' }), S('use', { at: 'gas3', label: 'Leer las notas escondidas', dur: 2.5, txt: 'Busca pruebas', spawnN: 6 })], { stealth: true }),
  ref('Visita inesperada', 2, 'Un grupo pide asilo. Asegúrate de que nadie los siguió.', { v: 90 }, [S('clear', { at: 'plaza', r: 60, n: 8, txt: 'Limpia los alrededores de la plaza' })]),
  ref('Hogar', 3, 'Mejora el refugio al máximo.', { v: 250 }, [S('until', { f: c => ['tower', 'lights', 'tank', 'beds', 'armor'].every(c.built), txt: 'Construye todo en la mesa de trabajo' })]),
  ref('Celebración', 4, 'Aguanta una semana más con tu gente.', { v: 300 }, [S('wait', { min: 7 * 1440, txt: 'Sobrevive 7 días' })]),
  // ---- Saqueadores
  saq('Primer contacto', 2, 'Hay saqueadores cerca del campamento. Acércate sin disparar.', { v: 80 }, [S('go', { at: 'camp', r: 40, txt: 'Llega al campamento abandonado sin disparar' })], { nokill: true }),
  saq('Peaje', 2, 'Te cobran por cruzar el puente del río.', { v: 90 }, [S('go', { at: 'bridge', r: 40, txt: 'Llega al puente del río' }), S('clear', { at: 'bridge', r: 35, n: 6, txt: 'Sácalos del puente' })]),
  saq('Emboscada', 3, 'Te emboscan en la carretera. Escapa en un auto.', { v: 130 }, [S('until', { f: c => c.driving, txt: 'Súbete a un auto' }), S('go', { at: 'reten', r: 50, run: 6, drive: true, txt: 'Escapa al retén militar' })], { limit: 180 }),
  saq('Rehén', 4, 'Tienen a Elena en la cabaña de cazadores.', { v: 200 }, [S('go', { at: 'hunters', r: 40, txt: 'Llega a la cabaña de cazadores' }), S('clear', { at: 'hunters', r: 30, n: 10, txt: 'Limpia la cabaña' }), S('use', { at: 'hunters', label: 'Desatar a Elena', dur: 3, txt: 'Libera a Elena' })]),
  saq('Sabotaje', 3, 'Vacía la gasolina de sus camionetas sin que te vean.', { v: 130, mat: { gasolina: 3 } }, [S('use', { at: 'gas2', label: 'Vaciar los tanques', dur: 4, txt: 'Vacía los tanques en la gasolinera del este' })], { stealth: true }),
  saq('El jefe', 4, 'Su jefe se esconde en el rancho del este.', { v: 220, weapon: 'sniper', ammo: { rifle: 15 } }, [S('go', { at: 'ranch3', r: 40, txt: 'Llega al rancho del este' }), S('clear', { at: 'ranch3', r: 35, n: 12, txt: 'Acaba con su grupo' }), S('use', { at: 'ranch3', label: 'Tomar el rifle del jefe', dur: 2, txt: 'Toma su rifle' })]),
  saq('Botín', 3, 'Recupera lo que robaron de tres escondites.', { v: 150, can: 4, med: 2 }, [S('use', { at: 'camp', label: 'Abrir el escondite', dur: 2, txt: 'Escondite del campamento' }), S('use', { at: 'lake', label: 'Abrir el escondite', dur: 2, txt: 'Escondite de la cabaña del lago' }), S('use', { at: 'hunters', label: 'Abrir el escondite', dur: 2, txt: 'Escondite de la cabaña de cazadores' })]),
  saq('Tregua', 2, 'Haz un trato: comida por munición.', { v: 90, ammo: { pistol: 24 } }, [S('have', { what: 'can', n: 6, txt: 'Junta 6 latas' }), S('go', { at: 'camp', r: 30, txt: 'Llévalas al campamento' })]),
  saq('Doble juego', 2, 'Un saqueador quiere unirse. Comprueba lo que dice en la gasolinera del sur.', { v: 90 }, [S('use', { at: 'gas', label: 'Revisar lo que dijo', dur: 2, txt: 'Ve a la gasolinera del norte', spawnN: 6 })]),
  saq('La guerra', 5, 'Atacan tu refugio con todo.', { v: 400 }, [S('go', { at: 'plaza', r: 25, txt: 'Regresa a la plaza' }), S('hold', { at: 'plaza', r: 45, sec: 200, every: 8, n: 5, txt: 'Defiende tu refugio' })]),
  // ---- Campo, caza y naturaleza
  cam('Conejos', 1, 'Caza conejos.', { v: 60 }, [S('ev', { e: 'butcher:conejo', n: 3, txt: 'Caza y destaza conejos' })]),
  cam('El venado grande', 3, 'Rastrea venados en el bosque.', { v: 120 }, [S('ev', { e: 'butcher:venado', n: 2, txt: 'Caza y destaza venados' })]),
  cam('Vacas sueltas', 2, 'Las vacas de los ranchos dan mucha carne.', { v: 90 }, [S('ev', { e: 'butcher:vaca', n: 1, txt: 'Consigue carne de vaca' })]),
  cam('Cerdos salvajes', 2, 'Unos cerdos destruyen las milpas.', { v: 90 }, [S('ev', { e: 'butcher:cerdo', n: 2, txt: 'Caza cerdos' })]),
  cam('Muelle', 2, 'Revisa las lanchas del muelle de Bahía Serena.', { v: 90, can: 3 }, [S('use', { at: 'dock', label: 'Revisar las lanchas', dur: 3, txt: 'Llega al muelle', spawnN: 6 })]),
  cam('La cabaña del lago', 3, 'Descubre quién usaba la cabaña del lago.', { v: 120 }, [S('use', { at: 'lake', label: 'Leer el diario de la mesa', dur: 3, txt: 'Llega a la cabaña del lago', spawnN: 5, after: 'El diario es de un guardabosques: "Día 12. Ya no queda nadie. Me voy a la sierra, a la torre."' })]),
  cam('Torre de guardabosques', 2, 'Sube a la torre de la sierra y mira el bosque.', { v: 90 }, [S('go', { at: 'ranger', r: 20, txt: 'Llega a la torre de guardabosques' })]),
  cam('Bahía Serena', 3, 'Revisa las casas de la bahía.', { v: 130 }, [S('go', { at: 'bay', r: 50, txt: 'Llega a Bahía Serena' }), S('search', { n: 5, txt: 'Revisa muebles en las casas' })]),
  cam('Palapa', 1, 'Junta agua en la palapa de la playa.', { v: 60, water: 3 }, [S('use', { at: 'palapa', label: 'Llenar las botellas', dur: 2, txt: 'Llega a la palapa' })]),
  cam('Leñador', 2, 'Corta mucha leña en un día.', { v: 90 }, [S('ev', { e: 'chop', n: 8, txt: 'Tala árboles' })], { limit: 1500 }),
  cam('Cocinero', 1, 'Asa carne varias veces.', { v: 60 }, [S('ev', { e: 'cook', n: 4, txt: 'Asa carne en una fogata' })]),
  cam('La sierra', 3, 'Llega a lo más alto de la Sierra Norte.', { v: 130 }, [S('go', { at: 'peak', r: 60, txt: 'Llega a la cima de la sierra' })]),
  // ---- Tu perro
  dog('Mejor amigo', 1, 'Consigue un perro que te acompañe.', { v: 60 }, [S('until', { f: c => c.hasDog, txt: 'Consigue un perro (tienda)' })]),
  dog('Buen chico', 1, 'Sal a pasear con tu perro.', { v: 50 }, [S('until', { f: c => c.hasDog, txt: 'Ten un perro contigo' }), S('go', { at: 'farm', r: 40, txt: 'Llévalo a la granja' })]),
  dog('Olfato', 2, 'Tu perro te ayuda a encontrar provisiones.', { v: 90 }, [S('until', { f: c => c.hasDog, txt: 'Ten un perro contigo' }), S('search', { n: 6, txt: 'Revisa lugares con tu perro' })]),
  dog('Herido', 3, 'Tu perro se lastimó. Consigue vendas.', { v: 110 }, [S('until', { f: c => c.hasDog, txt: 'Ten un perro contigo' }), S('have', { what: 'med', n: 2, txt: 'Consigue botiquines' })], { limit: 900 }),
  dog('Manada', 3, 'Una manada ronda el refugio. Protege a tu perro.', { v: 130 }, [S('until', { f: c => c.hasDog, txt: 'Ten un perro contigo' }), S('hold', { at: 'plaza', r: 45, sec: 90, every: 10, n: 3, txt: 'Aguanta en la plaza' })]),
  dog('Héroe', 2, 'Pelea al lado de tu perro.', { v: 100 }, [S('kill', { n: 10, dog: true, txt: 'Elimina zombies con tu perro' })]),
  // ---- Rastros de Chispa Verde
  cv('Lata verde', 1, 'Encuentra una lata de Chispa Verde en el súper.', { v: 50 }, [S('use', { at: 'mall', label: 'Tomar la lata de Chispa Verde', dur: 1.5, txt: 'Busca en la Plaza Las Fuentes' })]),
  cv('El anuncio', 2, 'Hay espectaculares de Chispa Verde en el Periférico.', { v: 110 }, [S('go', { at: 'bill1', r: 40, txt: 'Espectacular del oeste' }), S('go', { at: 'bill2', r: 40, txt: 'Espectacular del noroeste' }), S('go', { at: 'bill3', r: 40, txt: 'Espectacular del norte' }), S('go', { at: 'bill4', r: 40, txt: 'Espectacular del este' }), S('go', { at: 'bill5', r: 40, txt: 'Espectacular del sur' })]),
  cv('Repartidor', 2, 'El camión repartidor quedó en la embotelladora.', { v: 90 }, [S('use', { at: 'bottler', label: 'Revisar el camión repartidor', dur: 2.5, txt: 'Llega a la embotelladora' })]),
  cv('Grabadora 1', 3, 'La grabadora del gerente de la embotelladora.', { v: 120 }, [S('use', { at: 'bottler', label: 'Escuchar la grabadora', dur: 3, txt: 'Busca la grabadora', spawnN: 8, after: '"Las ventas subieron 400 %. Nadie duerme. Nadie se queja. Seguimos produciendo."' })]),
  cv('Grabadora 2', 3, 'La segunda grabadora quedó en el Hospital General.', { v: 120 }, [S('use', { at: 'hosp', label: 'Escuchar la grabadora', dur: 3, txt: 'Busca en el hospital', spawnN: 8, after: '"Los pacientes no tienen pulso y siguen de pie. El lote cero nunca debió salir."' })]),
  cv('Grabadora 3', 4, 'La tercera está en la base militar.', { v: 160 }, [S('use', { at: 'base', label: 'Escuchar la grabadora', dur: 3, txt: 'Busca en la base militar', spawnN: 10, after: '"Orden: cerrar la ciudad. La Dra. Salgado se fue con las muestras rumbo al mar."' })]),
  cv('Laboratorio', 4, 'Bajo la embotelladora había un laboratorio. Entra por la alcantarilla.', { v: 180 }, [S('talk', { who: 'Bajar a la alcantarilla', txt: 'Baja a la alcantarilla' }), S('use', { at: 'bottler', label: 'Revisar el laboratorio', dur: 3.5, txt: 'Llega al laboratorio', spawnN: 10 })], { req: 4 }),
  cv('El químico', 4, 'El ayudante de la Dra. Salgado se escondió en la estación del pueblo.', { v: 180 }, [S('use', { at: 'station', label: 'Hablar con el químico', dur: 2, txt: 'Llega a la estación', spawnN: 8, after: '"Ella encontró que la sal frena al virus. Se fue a una plataforma en el mar a terminar la vacuna."' })], { req: 4 }),
  cv('Lote cero', 4, 'Destruye el último lote antes de que alguien lo reparta.', { v: 200 }, [S('go', { at: 'bottler', r: 50, txt: 'Llega a la embotelladora' }), S('clear', { at: 'bottler', r: 40, n: 12, txt: 'Limpia la nave' }), S('use', { at: 'bottler', label: 'Romper el lote cero', dur: 3, txt: 'Destruye el lote cero' })], { req: 5 }),
  cv('La verdad', 2, 'Lleva las pruebas a El Profe.', { v: 100 }, [S('talk', { who: 'El Profe', near: 'bastion', txt: 'Habla con El Profe en el Bastión' })], { req: 5 }),
  cv('Transmisión', 3, 'Cuéntale al mundo la verdad por la radio.', { v: 150 }, [S('until', { f: c => c.radio >= 1, txt: 'Arma la radio en la mesa de trabajo' }), S('go', { at: 'plaza', r: 15, txt: 'Transmite desde la plaza' })], { req: 6 }),
  cv('Cerrado', 5, 'Cierra para siempre la embotelladora.', { v: 400 }, [S('use', { at: 'base', label: 'Tomar los explosivos', dur: 3, txt: 'Consigue explosivos en la base', spawnN: 10 }), S('use', { at: 'bottler', label: 'Colocar los explosivos', dur: 4, txt: 'Colócalos en la embotelladora' }), S('hold', { at: 'bottler', r: 45, sec: 60, every: 7, n: 5, txt: 'Aguanta hasta que estallen' })], { req: 6 }),
  // ---- Desafíos
  des('Solo machete', 2, 'Elimina zombies solo cuerpo a cuerpo.', { v: 100 }, [S('kill', { n: 20, melee: true, txt: 'Elimina zombies cuerpo a cuerpo' })]),
  des('Sin un rasguño', 3, 'Despeja una gasolinera sin recibir daño.', { v: 150 }, [S('clear', { at: 'gas', r: 30, n: 8, txt: 'Despeja la gasolinera del norte' })], { nohit: true }),
  des('Fantasma', 4, 'Cruza Nueva Aurora sin que te vean.', { v: 200 }, [S('go', { at: 'na1', r: 25, txt: 'Ve al oeste de Nueva Aurora' }), S('go', { at: 'na4', r: 25, txt: 'Cruza hasta el este sin que te vean' })], { stealth: true, req: 5 }),
  des('Puntería', 3, 'Disparos a la cabeza.', { v: 150 }, [S('kill', { n: 10, head: true, txt: 'Elimina zombies con disparos a la cabeza' })]),
  des('Contrarreloj', 3, 'Del refugio a la embotelladora en menos de 4 minutos.', { v: 150 }, [S('go', { at: 'plaza', r: 15, txt: 'Empieza en la plaza' }), S('go', { at: 'bottler', r: 50, txt: '¡Llega a la embotelladora!' })], { limit: 240, req: 3 }),
  des('Cien', 4, 'Elimina 100 zombies en un día del juego.', { v: 300 }, [S('kill', { n: 100, txt: 'Elimina zombies' })], { limit: 2400 }),
  des('Cazador puro', 3, 'Vive de lo que cazas: asa carne tres veces.', { v: 120 }, [S('ev', { e: 'cook', n: 3, txt: 'Asa carne' })], { limit: 1800 }),
  des('A oscuras', 4, 'Aguanta media noche sin linterna.', { v: 200 }, [S('until', { f: c => c.hour >= 21 || c.hour < 3, txt: 'Espera a que sea de noche' }), S('wait', { min: 180, txt: 'Aguanta sin linterna' })], { nolight: true }),
  des('Conductor', 3, 'Recorre el Periférico del sur sin chocar.', { v: 150 }, [S('until', { f: c => c.driving, txt: 'Súbete a un auto' }), S('go', { at: 'motel', r: 60, drive: true, txt: 'Llega al motel' }), S('go', { at: 'peri', r: 60, drive: true, txt: 'Sigue a la gasolinera del Periférico' })], { nocrash: true, req: 3 }),
  des('Velocista', 3, 'De la plaza al aeropuerto en menos de 3 minutos.', { v: 150 }, [S('go', { at: 'plaza', r: 15, txt: 'Empieza en la plaza' }), S('go', { at: 'lz', r: 60, txt: '¡Llega a la pista!' })], { limit: 180 }),
  des('Último en pie', 5, 'Aguanta oleadas sin fin en la plaza.', { v: 400 }, [S('go', { at: 'plaza', r: 25, txt: 'Ve a la plaza' }), S('hold', { at: 'plaza', r: 45, sec: 300, every: 6, n: 5, txt: 'Aguanta' })], { req: 2 }),
  des('Explorador', 3, 'Visita muchos lugares distintos.', { v: 200 }, [S('zones', { n: 10, txt: 'Visita zonas distintas del mapa' })]),
  des('Coleccionista', 3, 'Termina los cómics y las grabadoras.', { v: 200 }, [S('until', { f: c => c.sideDone(['Cómics', 'Grabadora 1', 'Grabadora 2', 'Grabadora 3']), txt: 'Completa "Cómics" y las tres grabadoras' })], { req: 5 }),
  des('Pacifista', 2, 'Pasa medio día del juego sin eliminar a nadie.', { v: 120 }, [S('wait', { min: 720, txt: 'Espera 12 horas del juego' })], { nokill: true }),
  des('Bajo tierra', 4, 'Recorre la alcantarilla.', { v: 180 }, [S('talk', { who: 'Bajar a la alcantarilla', txt: 'Baja a la alcantarilla' }), S('kill', { n: 15, txt: 'Elimina zombies' }), S('talk', { who: 'Subir a la calle', txt: 'Sal a la calle' })], { req: 5 }),
  des('Leyenda', 5, 'Termina la historia.', { v: 500 }, [S('until', { f: c => c.rescue === 'done', txt: 'Súbete al helicóptero de Base Norte' })], { req: 6 }),
];

// orden dentro de cada historia: cada misión pide haber terminado la anterior de su cadena
// (Bastión: de 4 en 4 por personaje; saqueadores y Chispa Verde: toda la cadena; perro: primero conseguirlo)
{
  const chain = (ids) => ids.forEach((i, k) => { if (k) SIDE[i].prev = ids[k - 1]; });
  const idx = c => SIDE.map((m, i) => m.cat === c ? i : -1).filter(i => i >= 0);
  const b = idx('bas'); for (let k = 0; k < b.length; k += 4) chain(b.slice(k, k + 4));
  chain(idx('saq')); chain(idx('cv'));
  const d = idx('dog'); d.slice(1).forEach(i => SIDE[i].prev = d[0]);
}
