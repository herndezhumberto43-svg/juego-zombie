# Subir Último Refugio a CrazyGames

## El paquete
- Se arma con: `bash portal/build-crazygames.sh` → `dist/ultimo-refugio-crazygames.zip` (unos 14 MB).
- Diferencias con el sitio oficial (solo en el paquete, el sitio oficial no cambia):
  - Sin cuentas en la nube: la partida se guarda en el navegador del jugador.
  - Sin links a otras páginas ni a la app de Android.
  - Conectado al SDK de CrazyGames: avisa cuándo carga, cuándo se juega y cuándo se pausa,
    y muestra un anuncio entre partidas (al despertar en el refugio después de morir).
  - El candado contra copias solo deja jugarlo dentro de CrazyGames (y en pruebas locales).

## Pasos (desde el celular)
1. Entra a **developer.crazygames.com** y crea tu cuenta de desarrollador (correo y contraseña).
2. Toca **Submit a game / Subir juego**.
3. Tipo de juego: **HTML5**. Motor: **Other (three.js)**.
4. Sube el archivo **ultimo-refugio-crazygames.zip**. El archivo de inicio es `index.html`.
5. Orientación: **horizontal (landscape)**. Marca que funciona en **computadora y celular**.
6. Llena los textos de abajo y sube la portada (`capturas/portada.jpg`) y capturas (empieza por `mision`, `nueva-aurora`, `helicoptero` y `san-isidro`, en `capturas/`).
7. Envía. Ellos lo revisan y lo prueban con jugadores reales (primero una prueba pequeña).
8. Para cobrar lo que generen los anuncios: en tu perfil de desarrollador pon tus datos de pago
   (PayPal o banco). El titular debe ser mayor de edad.

## Textos para copiar

**Nombre:** Último Refugio

**Descripción corta:**
Sobrevive en una ciudad tomada por los infectados: busca comida, armas y gasolina, arma tu refugio y resiste las noches.

**Descripción:**
Último Refugio es un juego de supervivencia zombie en mundo abierto. Despiertas en una ciudad abandonada:
explora casas, tiendas, gasolineras, ranchos, la base militar y el aeropuerto en busca de comida, agua,
medicinas, armas y gasolina. Limpia la plaza y conviértela en tu refugio, mantén encendida la fogata,
rescata sobrevivientes y defiéndete de las hordas que atacan de noche. Maneja carros, caza, cocina,
sube de habilidad y ten cuidado: algunos infectados corren sin avisar.
Sigue una historia de 170 misiones (72 de historia y 98 secundarias) por dos ciudades, el desierto y un pueblo,
descubre cómo empezó el virus y escapa en el helicóptero en un final de película.

**Controles (computadora):**
- Clic para jugar con el mouse · WASD: moverte · Mouse: mirar · Clic izquierdo: disparar / golpear · Clic derecho: apuntar
- Rueda o Q: cambiar de arma · Shift: correr · Espacio: brincar · C: agacharte · Z: acostarte · E: usar / recoger / subir al carro
- R: recargar · M: mapa · 1, 2, 3: comer, beber, curarte · Esc: pausa

**Control (Xbox / PlayStation):** stick izquierdo moverte, stick derecho mirar, RT disparar, LT apuntar, A brincar, B agacharte,
X usar, Y cambiar de arma, RB recargar, LB correr. En el carro: RT acelera y LT frena.

**Controles (celular):** joystick a la izquierda para moverte, arrastra a la derecha para mirar y usa los botones en pantalla.
El juego cambia solo entre botones en pantalla, teclado/mouse y control según lo que uses.

**Categoría:** Shooting / Survival (Zombie) · **Etiquetas:** zombie, survival, open world, 3d, shooter, crafting, story, missions
