# Subir Último Refugio a CrazyGames

## 1. El paquete
- Se arma con: `bash portal/build-crazygames.sh` → `dist/ultimo-refugio-crazygames.zip` (unos 14 MB, 20 MB descomprimido).
- Diferencias con el sitio oficial (solo en el paquete; el sitio oficial no cambia):
  - **Idioma:** inglés para todo el mundo y español si el navegador del jugador está en español
    (se cambia en Settings › Language).
  - **Sin cuentas propias ni pantalla de registro** (CrazyGames no permite iniciar sesión con correo, Google, etc.):
    se juega directo. La partida se guarda con el módulo de datos del SDK de CrazyGames: si el jugador tiene
    cuenta de CrazyGames, su progreso queda en su cuenta; si no, en su navegador.
  - Sin links a otras páginas ni a la app de Android.
  - Conectado al SDK de CrazyGames: avisa cuándo carga, cuándo se juega y cuándo se pausa, y muestra un
    anuncio entre partidas (al despertar en el refugio después de morir).
  - El candado contra copias solo deja jugarlo dentro de CrazyGames (y en pruebas locales).

## 2. Paso a paso (se puede desde el celular, pero es más cómodo en computadora)
1. Descarga `ultimo-refugio-crazygames.zip` a tu dispositivo.
2. Entra a **https://developer.crazygames.com** y crea tu cuenta de desarrollador (correo y contraseña;
   te piden aceptar sus términos para desarrolladores).
3. En el panel toca **"Upload game" / "Submit a game"**.
4. Datos técnicos:
   - Tipo / engine: **HTML5** → **Other** (el juego usa three.js).
   - Archivo: sube el **zip**. Archivo de inicio: `index.html`.
   - Orientación: **Landscape (horizontal)**. Dispositivos: **computadora y celular/tablet**.
   - Multijugador: **No**. Idioma principal: **English** (también trae español).
5. Antes de enviarlo usa el botón **Preview / QA tool** del panel: juega 2–3 minutos y revisa que cargue,
   que se guarde la partida (recarga y toca CONTINUE) y que el panel marque el SDK como detectado.
6. Llena la ficha con los textos de abajo y sube las imágenes (el panel te dice los tamaños exactos que pide:
   normalmente una portada horizontal, una vertical y un video corto de gameplay). Puedes usar `capturas/`.
7. Envía. Lo revisan a mano; si lo aceptan sale en **Basic Launch** (lo prueban con pocos jugadores
   unos días o semanas, sin anuncios). Si le va bien pasa a **Full Launch**, con anuncios y ganancias.
8. Para cobrar: en tu perfil de desarrollador pon tus datos de pago. El titular debe ser mayor de edad.

## 3. Textos para copiar (en inglés)

**Title:** Último Refugio *(o, si prefieres un nombre en inglés: "Last Refuge")*

**Short description:**
Survive a city overrun by the infected: scavenge food, weapons and fuel, build your shelter and make it through the night.

**Description:**
Último Refugio is an open-world zombie survival game. You wake up alone in an abandoned city: explore houses,
stores, gas stations, ranches, a military base and an airport in search of food, water, medicine, weapons and fuel.
Clear the plaza and turn it into your shelter, keep the campfire burning, rescue survivors and defend yourself
from the hordes that attack at night. Drive cars, hunt, cook, level up your skills — and watch out: some of the
infected run without warning.
Follow a story of 170 missions (72 story missions and 98 side missions) across two cities, a desert and a town,
uncover how the virus started and escape by helicopter in a cinematic ending.

**Controls (keyboard & mouse):**
- WASD: move · Mouse: look · Left click: shoot / hit · Right click: aim
- Wheel or Q: switch weapon · Shift: run · Space: jump · C: crouch · Z: go prone · E: use / pick up / get in car
- R: reload · M: map · 1, 2, 3: eat, drink, heal · Esc: pause

**Controls (gamepad):** left stick move, right stick look, RT shoot, LT aim, A jump, B crouch, X use,
Y switch weapon, RB reload, LB run. In a car: RT accelerates, LT brakes.

**Controls (mobile):** joystick on the left to move, drag on the right to look and use the on-screen buttons.

**Category:** Shooting · **Tags:** zombie, survival, open world, 3d, shooter, crafting, story, missions

## 4. Cosas a revisar con CrazyGames
- **Sangre y violencia:** CrazyGames revisa el contenido (su público es amplio). Si piden bajar la sangre,
  se puede agregar un ajuste "sangre: sí/no" o quitarla solo en este paquete.
- **Tienda:** los paquetes con dinero real dicen "muy pronto"; CrazyGames solo permite cobros con su propio
  sistema, así que no actives cobros por fuera dentro de este paquete.
