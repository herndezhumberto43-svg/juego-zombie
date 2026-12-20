# Seguridad de Último Refugio

Última revisión: diciembre 2026 (versión 2.3.0).

## Cómo está armado (para entender qué se protege)

- El juego es una página web estática en **GitHub Pages**. No hay servidor propio.
- Las cuentas y las partidas en la nube están en **Firebase** (Google): Authentication + Firestore.
- La app de Android es una "ventana" (Capacitor) que abre el sitio oficial.

## Lo que ya está hecho

| Tema | Estado |
|---|---|
| **HTTPS / HSTS** | GitHub Pages sirve todo por HTTPS y `github.io` está en la lista de HSTS de los navegadores (no se puede entrar por http). Firebase solo funciona por HTTPS. |
| **Contraseñas con hash** | Las guarda Firebase Authentication con hash (scrypt). El juego nunca las guarda ni las manda a otro lado. |
| **Contraseñas fuertes** | Las cuentas nuevas piden 8 o más caracteres, con letras y números. |
| **Freno contra adivinar contraseñas** | Pausa creciente después de 5 intentos fallidos, además del bloqueo propio de Firebase (`too-many-requests`). |
| **Aislamiento entre jugadores** (lo que en otros sistemas se llama RLS o multi-tenant) | Reglas de Firestore (`juego/firestore.rules`): cada quien solo lee y escribe lo suyo; sin sesión no se ve nada; la lista de jugadores no se puede sacar; todo lo que no está permitido está cerrado. |
| **Nombres únicos, sin duplicados ni acaparadores** | El nombre se aparta en una transacción y cada cuenta solo puede tener uno. |
| **Validación de datos** | Las partidas tienen forma y tamaño fijos (menos de 900 KB). |
| **Límite de escrituras** | Una por segundo por documento (las reglas usan la hora del servidor). |
| **CSP** | `juego/index.html` solo deja cargar código del propio sitio y conectarse a Firebase. Bloquea scripts inyectados. |
| **Protección contra marcos (clickjacking)** | El juego no arranca si lo meten dentro de otra página. |
| **Candado de dominio** | Si alguien copia el juego a otro sitio, muestra "Copia no autorizada" con el enlace oficial. |
| **Licencia** | `LICENSE`: todos los derechos reservados. Aviso de copyright en el juego y en los términos. |
| **Llave del APK** | La llave vieja (`debug.keystore`, contraseña pública "android") se quitó. Hay una llave nueva de 4096 bits; en el repo solo está **cifrada** (`apk/release.jks.enc`) y la contraseña vive en un secreto de GitHub. El APK ahora se compila en modo *release* (no depurable). |
| **Dependencias** | Versiones exactas con `package-lock.json`; `npm audit` en 0. Dependabot avisa de fallas nuevas. |
| **Escaneo de secretos** | `pruebas/secretos.sh` corre en cada cambio (GitHub Actions → "Pruebas de seguridad"). GitHub también escanea los repos públicos. |
| **Pruebas automáticas** | `pruebas/reglas`: 11 pruebas de las reglas en el emulador de Firebase, en cada cambio. |
| **Respaldo** | El historial completo está en GitHub, más una etiqueta por versión (descargable en zip desde "Tags"). |

## Lo que NO aplica a este juego (y por qué)

- **Cookies seguras**: el juego no usa cookies. Firebase guarda la sesión en el almacenamiento del navegador.
- **Magic links / tokens de un solo uso / expiración de enlaces**: no hay inicio de sesión por enlace. Los correos de "verificar" y "cambiar contraseña" los manda Firebase, y esos enlaces ya son de un solo uso y caducan.
- **Webhooks, firmas HMAC, idempotencia de pagos**: no hay servidor, ni pagos, ni webhooks. Guardar la partida siempre sobrescribe el mismo documento, así que repetirlo no duplica nada.
- **Almacenamiento privado / descargas temporales**: no se suben archivos. Firebase Storage no se usa; déjalo apagado.
- **CSRF**: no hay formularios que manden datos a un servidor propio con cookies. Firebase usa tokens, no cookies.

## Pasos que solo tú puedes hacer (desde el celular)

1. **Publicar las reglas nuevas de la base de datos** (5 min)
   Consola de Firebase → proyecto *ultimo-refugio* → Firestore Database → pestaña **Reglas** → borra todo → pega el contenido de `juego/firestore.rules` → **Publicar**.
   Mientras no lo hagas, el juego sigue funcionando con las reglas actuales (también son seguras, solo tienen menos candados).
2. **Secreto para firmar el APK**
   GitHub → repo → Settings → Secrets and variables → Actions → **New repository secret**. Nombre: `APK_KEY_PASS`. Valor: la contraseña del archivo que te mandé (`LLAVE-APK-privado.txt`). Después: Actions → "APK de Android" → **Run workflow**.
   Guarda esa contraseña en un lugar seguro (por ejemplo tu gestor de contraseñas). Sin ella no se pueden sacar actualizaciones del APK con la misma firma.
   Como la llave cambió, **desinstala la app vieja una vez** e instala la nueva. Tu partida está en la nube, no se pierde.
3. **Restringir la clave de Firebase a tu sitio**
   console.cloud.google.com → proyecto *ultimo-refugio* → APIs y servicios → Credenciales → la clave "Browser key" → Restricciones de aplicación: **Sitios web** → agrega `https://herndezhumberto43-svg.github.io/*` y `http://localhost/*` → Guardar.
   Así, aunque copien el juego, la copia no puede usar tus cuentas ni tu base de datos.
4. **Protección contra adivinar correos**: Firebase → Authentication → Configuración → Protección contra la enumeración de correos → activada (suele venir activada).
5. **Proteger la rama `main`**: GitHub → Settings → Branches → Add rule → `main` → deja sin marcar "Allow force pushes" y "Allow deletions" → Create.
6. **Seguridad de tu cuenta de GitHub y de Google**: activa la **verificación en 2 pasos** en las dos. Es lo más importante: si alguien entra a tu cuenta, puede borrar o cambiar todo.
7. **Plan gratuito de Firebase (Spark)**: quédate en Spark. Sin tarjeta registrada no te pueden cobrar aunque alguien abuse del juego.

## Si alguien copia el juego

- El código de una página web siempre se puede ver y descargar. Ninguna página web lo puede impedir al 100%; tampoco los juegos grandes.
- Lo que sí está hecho: la copia no arranca en otro dominio, no puede usar tus cuentas (con el paso 3) y la licencia prohíbe copiarlo.
- Tus derechos de autor existen desde que creaste el juego. El historial de GitHub (fechas de cada cambio) sirve como prueba de que es tuyo.
- Si lo encuentras copiado: pide que lo quiten con un aviso DMCA (GitHub: github.com/contact/dmca; Google Play e itch.io tienen formularios parecidos). En México también puedes registrar la obra en INDAUTOR para tener un comprobante oficial.
- Para esconder también el código: pasar el código a un repositorio **privado** y publicar en Pages solo una versión comprimida y revuelta. Requiere crear ese repositorio nuevo (se puede hacer gratis).

## Mantenimiento

- Si cambias el `<script type="importmap">` de `juego/index.html`, recalcula el hash `sha256-…` de la CSP (si no, el juego no carga).
- Correr las pruebas de reglas en tu compu: `cd pruebas/reglas && npm ci && npm test` (necesita Java).
