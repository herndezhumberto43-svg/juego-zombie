# Refugio Prueba (Godot)

App aparte para comparar en la tablet cómo se ve y qué tan fluido corre la ciudad hecha con Godot 4.8. No toca el juego: se instala al lado, con otro nombre.

- `juego.gd`: personaje, cámara, zombies y choques. `interfaz.gd`: controles táctiles, medidor y opciones. `prueba.gd`: la medición de qué le pesa a la tablet. `calidad.gd`: niveles de calidad y el modo automático. `arranque.gd`: prepara los gráficos de a poco en la pantalla de carga y anota en qué paso iba. `paleta.gd`: los huesos de todos los cuerpos en una sola imagen. `cuerpo.gd` y `sombreado/persona*`: animación de los cuerpos en la tarjeta gráfica.
- `calle.scn`, `calle.lmbake`, `calle.exr`, `calle_shadow.png`: la calle y su luz ya calculada.
- El APK lo arma `.github/workflows/prueba-godot.yml` y lo sube a Releases como prueba, nunca como la última versión del juego.
- `herramientas/godot/`: los programas con que se pasaron los modelos, se armó la calle y se calculó la luz.
