# Taller de la prueba en Godot

Pasos: `plano.mjs` (modelos del juego a GLB simple) → `preparar.py`, `mueve.py`, `espalda.py`, `lejos.py`, `extra.py` (geometría, movimientos y texturas) → `taller.gd` (arma la calle dentro de Godot) → `horno.gd` (calcula la luz con el editor) → `retoca.gd` (peso de lejos, brillo). `toques.gd` prueba los controles con dedos simulados. Las rutas `/ruta/al/taller` son la carpeta de trabajo.

Para que corra ligero (Godot 4.8): `niveles.py` y `niveles.gd` (tres detalles por distancia y sombras con la forma sencilla), `movs.gd` (movimientos en una sola textura), `recortes.gd` (sin "alpha scissor", que el modo móvil de 4.8 a veces pinta de negro), `hierba.gd` (hierba y sombra de contacto), `carrito.gd` (tamaño del carrito). `pasa.py` copia el proyecto al repositorio.

`aprieta.py` usa `repite.c` (se compila solo) para que las texturas ETC2 ocupen menos dentro del APK.

`aprieta.py` también comprime con brotli los `.zm` y `.dat` y vuelve a hacer el zip con libdeflate (`pip install brotli deflate`); `revisa_zm.gd` compara, dentro de Godot, cada archivo apretado con el original.

Los modelos de la ciudad (`malla/c/`) se guardan como `.zm`: `arboles.gd`, `ciudad.gd`, `lejanos.gd` y `pinos.gd` escriben `.res`; después se corre `cosas_zm.gd -- saca`, `aprieta_zm.py cosas` y `cosas_zm.gd -- revisa`.

Pruebas que juegan solas: `compila.sh` (revisa todos los programas), `escena.sh <escena> <parte>` y `va.sh <escena> <partes…>` con las escenas `pelea`, `barrio`, `fuera`, `manejo`, `refugio`, `misiones`, `tienda`, `bastion`, `rescate`, `saqueo`, `animales`, `tunel` e `inicio`. `todas.sh todas.txt 3` las corre todas, de tres en tres, y deja el resumen. `choque.gd` abre todos los modelos pidiéndolos a la vez desde el juego y desde el hilo que lee: si algo del lector espera al juego, se queda detenida (así se encontró el congelamiento de la 0.9).

Idioma: `textos.py` saca del código los textos que se ven; `idioma.gd` y `frases.gd` (con `godot --headless --script`) dicen cuáles siguen sin inglés; se agregan a `idioma_mas.json` y `idioma.mjs` arma `idioma.dat`. Con `X="idioma=en" todas.sh todas.txt 3` las pruebas corren en inglés y anotan lo que falte (`FALTA`). `lejanos_son.py` hace los sonidos lejanos.

Cuerpos: `plano_r1.mjs`, `vecinos.py`, `soldado.gd` y `fauna.gd` suman sus movimientos a `taller/movs.res`; después `ver_movs.gd` los saca y `movs_zm.py` los guarda en `malla/movs.zm` (`iguales_movs.gd` compara). `sin_insignias.py` borra la bandera y los parches reales del uniforme del soldado. `fuente.gd` y `arregla_zm.py` quitaron los postes que salían dentro de la fuente del parque.

Cuenta (opcional, hoy apagada): `cuenta.gd` habla por internet con el mismo Firebase del juego actual y `registro.gd` es la ventana. `falso/servidor.py 8123` imita a Firebase con las mismas reglas para probar sin tocar el de verdad (`escena.sh cuenta 1..5 sigue=1`). Para prenderla: 1) publicar `firestore.rules` de esta carpeta en la consola de Firebase, 2) poner `CUENTAS: 'si'` en `prueba-godot.yml`; `servidor.mjs` pone los datos del proyecto y el permiso de internet al armar el APK.
