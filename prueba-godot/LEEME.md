# Refugio Prueba (Godot)

Último Refugio hecho de nuevo con Godot 4.8, por etapas. Por ahora: una calle completa donde ya se pelea. No toca el juego publicado: se instala al lado, con otro nombre.

- `juego.gd`: une todo y marca el ritmo. `jugador.gd`: el personaje (caminar, armas, recargar, golpes, comer, curarse, cámara). `persona.gd` y `esqueleto.gd`: sus movimientos y manos. `armas.gd` y `arma.gd`: números y piezas de cada arma. `zombies.gd`: los infectados. `mundo.gd`: paredes, pisos y choques. `cosas.gd`: lo que hay tirado. `efectos.gd` y `sonidos.gd`: sangre, balazos, fuego y audio.
- `hud.gd`: pantalla de juego (mapa, estado, armas, botones, pausa). `mochila.gd`: inventario. `interfaz.gd`: piezas de la interfaz y toques. `prueba.gd`: la medición de qué le pesa a la tablet. `calidad.gd`: niveles de calidad y el modo automático. `arranque.gd`: prepara los gráficos de a poco en la pantalla de carga y anota en qué paso iba. `paleta.gd`: los huesos de todos los cuerpos en una sola imagen. `cuerpo.gd` y `sombreado/persona*`: animación de los cuerpos en la tarjeta gráfica.
- `calle.scn`, `calle.lmbake`, `calle.exr`, `calle_shadow.png`: la calle y su luz ya calculada.
- El APK lo arma `.github/workflows/prueba-godot.yml` y lo sube a Releases como prueba, nunca como la última versión del juego.
- `herramientas/godot/`: los programas con que se pasaron los modelos, se armó la calle y se calculó la luz.
