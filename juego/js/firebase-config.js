// Configuración del proyecto de Firebase (cuentas y partidas en la nube).
// Estos datos NO son secretos: identifican el proyecto. Lo que protege las partidas son
// las reglas de seguridad de Firestore (ver firestore.rules), que solo dejan a cada jugador
// leer y escribir lo suyo.
// Mientras esté en null, el juego funciona sin cuentas (solo guarda en el dispositivo).
export const FIREBASE = {
  apiKey: 'AIzaSyBdeCOz0gWVi2Xe5O-ClsgYvw8FdVKdLS8',
  authDomain: 'ultimo-refugio-ae925.firebaseapp.com',
  projectId: 'ultimo-refugio-ae925',
  storageBucket: 'ultimo-refugio-ae925.firebasestorage.app',
  messagingSenderId: '366477404941',
  appId: '1:366477404941:web:a9d38e2f532fd1be0b1e44',
};
