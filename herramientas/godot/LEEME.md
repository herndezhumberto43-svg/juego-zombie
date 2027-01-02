# Taller de la prueba en Godot

Pasos: `plano.mjs` (modelos del juego a GLB simple) → `preparar.py`, `mueve.py`, `espalda.py`, `lejos.py`, `extra.py` (geometría, movimientos y texturas) → `taller.gd` (arma la calle dentro de Godot) → `horno.gd` (calcula la luz con el editor) → `retoca.gd` (peso de lejos, brillo). `toques.gd` prueba los controles con dedos simulados. Las rutas `/ruta/al/taller` son la carpeta de trabajo.

Para que corra ligero (Godot 4.8): `niveles.py` y `niveles.gd` (tres detalles por distancia y sombras con la forma sencilla), `movs.gd` (movimientos en una sola textura), `recortes.gd` (sin "alpha scissor", que el modo móvil de 4.8 a veces pinta de negro), `hierba.gd` (hierba y sombra de contacto), `carrito.gd` (tamaño del carrito). `pasa.py` copia el proyecto al repositorio.

`aprieta.py` usa `repite.c` (se compila solo) para que las texturas ETC2 ocupen menos dentro del APK.

`aprieta.py` también comprime con brotli los `.zm` y `.dat` y vuelve a hacer el zip con libdeflate (`pip install brotli deflate`); `revisa_zm.gd` compara, dentro de Godot, cada archivo apretado con el original.

Los modelos de la ciudad (`malla/c/`) se guardan como `.zm`: `arboles.gd`, `ciudad.gd`, `lejanos.gd` y `pinos.gd` escriben `.res`; después se corre `cosas_zm.gd -- saca`, `aprieta_zm.py cosas` y `cosas_zm.gd -- revisa`.

Pruebas que juegan solas: `compila.sh` (revisa todos los programas), `escena.sh <escena> <parte>` y `va.sh <escena> <partes…>` con las escenas `pelea`, `barrio`, `fuera`, `manejo` y `refugio`.
