// Configuración del proyecto de Firebase (cuentas y partidas en la nube).
// Estos datos NO son secretos: identifican el proyecto. Lo que protege las partidas son
// las reglas de seguridad de Firestore (ver firestore.rules), que solo dejan a cada jugador
// leer y escribir lo suyo.
// Mientras esté en null, el juego funciona sin cuentas (solo guarda en el dispositivo).
export const FIREBASE = null;
