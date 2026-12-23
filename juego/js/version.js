// Versión del juego y novedades que ven los jugadores al entrar después de una actualización.
// Al publicar cambios: sube VERSION y escribe las novedades (cortas, en lenguaje sencillo).
export const VERSION = '2.6.0';
export const NOTES = [
  'El juego se adapta solo a cómo juegas: en celular y tablet salen los botones; con teclado, mouse o control desaparecen.',
  'Computadora: haz clic para jugar con el mouse (mirar, clic izquierdo dispara, clic derecho apunta, rueda cambia de arma). Esc pausa.',
  'Control de Xbox o PlayStation: conéctalo y juega (también se mueven los menús con la cruz, A acepta y B regresa). Los controles están en la pausa.',
  'Teclado: se corrigió que Q también apuntaba y que 1, 2 y 3 cambiaban de arma además de usar comida, agua o botiquín.',
];
// Versión mínima de la app de Android. Si la app instalada es más vieja, se ofrece descargar la nueva.
export const APK_MIN = 3;
export const APK_URL = 'https://github.com/herndezhumberto43-svg/juego-zombie/releases/latest/download/ultimo-refugio.apk';
