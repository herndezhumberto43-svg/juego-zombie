// Versión del juego y novedades que ven los jugadores al entrar después de una actualización.
// Al publicar cambios: sube VERSION y escribe las novedades (cortas, en lenguaje sencillo).
export const VERSION = '2.10.0';
export const NOTES = [
  'Más fluido en tablets y celulares: la resolución se ajusta sola cuando baja el rendimiento, lo que está detrás de la neblina ya no se dibuja y los zombies fuera de cuadro no gastan.',
  'Los zombies ya suben banquetas y escalones, rodean muebles y carros, y entran a casas, tiendas, oficinas, la plaza y el cine. Las iglesias son refugio: ahí no entran.',
  'La catedral de Nueva Aurora quedó dentro de su manzana, con la entrada por la avenida y sus dos torres.',
  'Edificios de Nueva Aurora con más volumen (esquinas, franjas y pretil en la azotea) y sin parpadeos en el piso.',
  'Todas las casas de la ciudad se pueden abrir, con techos de teja de verdad, y muchas más tiendas y vestíbulos se pueden visitar.',
  'Anaqueles llenos de mercancía en el súper, la farmacia, las tiendas y la dulcería del cine.',
  'El motel quedó a nivel, los autos de la caseta ya no flotan y el tráiler volcado descansa sobre la carretera.',
];
// Versión mínima de la app de Android. Si la app instalada es más vieja, se ofrece descargar la nueva.
export const APK_MIN = 3;
export const APK_URL = 'https://github.com/herndezhumberto43-svg/juego-zombie/releases/latest/download/ultimo-refugio.apk';
