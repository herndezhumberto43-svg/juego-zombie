# Refugio Prueba (Godot)

Último Refugio hecho de nuevo con Godot 4.8, por etapas. Por ahora: la ciudad completa (720 × 720 m), con 65 edificios abiertos, y todo el campo alrededor (6 × 6 km), con zombies y búsqueda de cosas. Falta Nueva Aurora. No toca el juego publicado: se instala al lado, con otro nombre.

- `juego.gd`: une todo y marca el ritmo. `jugador.gd`: el personaje (caminar, armas, recargar, golpes, comer, curarse, cámara). `persona.gd` y `esqueleto.gd`: sus movimientos y manos. `armas.gd` y `arma.gd`: números y piezas de cada arma. `zombies.gd`: los infectados. `mundo.gd`: paredes, pisos y choques. `cosas.gd`: lo que hay tirado. `efectos.gd` y `sonidos.gd`: sangre, balazos, fuego y audio.
- `hud.gd`: pantalla de juego (mapa, estado, armas, botones, pausa). `mochila.gd`: inventario. `interfaz.gd`: piezas de la interfaz y toques. `prueba.gd`: la medición de qué le pesa a la tablet. `calidad.gd`: niveles de calidad y el modo automático. `arranque.gd`: prepara los gráficos de a poco en la pantalla de carga y anota en qué paso iba. `paleta.gd`: los huesos de todos los cuerpos en una sola imagen. `cuerpo.gd` y `sombreado/persona*`: animación de los cuerpos en la tarjeta gráfica.
- `ciudad.gd`: carga y suelta la ciudad por pedazos según dónde estás. `ciudad/`: las zonas ya armadas y `ciudad.dat` con modelos, choques, cuartos y lugares. `lugares.gd`: muebles, carros y botes que se revisan, y las subidas a la azotea. `mapa.gd`: el mapa grande. `maleza.gd`: pasto, hojas y papeles alrededor de quien juega.
- `tex/sombra_a.png` y `tex/luz_ciudad.png`: la sombra del sol y la luz del cielo ya calculadas para toda la ciudad.
- `afuera.gd`: une el campo. `terreno.gd`: lomas y suelos. `caminos.gd`: carreteras y puentes. `campo.gd`: árboles. `matas.gd` y `pasto.gd`: piedras, arbustos y hierba. `sitios.gd`: casas, plaza, hospital, base, estación y pueblos, por pedazos. `campo/`: todo eso ya armado, con su luz calculada.
- El APK lo arma `.github/workflows/prueba-godot.yml` y lo sube a Releases como prueba, nunca como la última versión del juego.
- `herramientas/godot/`: los programas con que se pasaron los modelos, se armó la ciudad y se calculó la luz.
