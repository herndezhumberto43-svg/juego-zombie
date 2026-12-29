# Traducción al inglés

El juego está escrito en español. `juego/js/lang.js` cambia al vuelo cada texto de la pantalla usando el
diccionario `juego/js/en.js` (clave = texto en español tal cual; `{}` = parte que cambia: número, nombre…).

## Cuando agregues textos nuevos
1. `cd herramientas/i18n && npm i acorn acorn-walk` (una vez)
2. `node extract.js ../../juego/js && python3 filt.py` → saca los textos del juego
3. Agrega la traducción en `traducciones/t09.txt` así: `K:Texto en español|English text`
   (usa `{}` en los dos lados para las partes que cambian)
4. `python3 merge.py` → regenera `juego/js/en.js`

Para probar en inglés: abre el juego con `?lang=en` o cámbialo en Ajustes › Idioma.
