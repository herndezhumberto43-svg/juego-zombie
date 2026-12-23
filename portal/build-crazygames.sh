#!/usr/bin/env bash
# Arma el paquete del juego para subirlo a CrazyGames: dist/ultimo-refugio-crazygames.zip
# Uso: bash portal/build-crazygames.sh
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"; OUT="$ROOT/dist/crazygames"
rm -rf "$OUT"; mkdir -p "$OUT"
# copia del juego sin lo que no se usa allá (modelos en texto base64, editor de personajes, reglas de Firebase)
( cd "$ROOT/juego" && tar --exclude='*.b64.txt' --exclude='personajes.html' --exclude='firestore.rules' -cf - . ) | ( cd "$OUT" && tar -xf - )
# sin cuentas en la nube: la partida se guarda en el navegador del jugador
printf "// Versión para CrazyGames: sin cuentas (la partida se guarda en el navegador).\nexport const FIREBASE = null;\n" > "$OUT/js/firebase-config.js"
cp "$ROOT/portal/guard-crazygames.js" "$OUT/js/guard.js"
cp "$ROOT/portal/portal-crazygames.js" "$OUT/js/portal.js"
# index.html: sin la política de seguridad del sitio oficial (bloquearía el SDK y los anuncios) y con el SDK de CrazyGames
python3 - "$OUT/index.html" <<'PY'
import re, sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
s = re.sub(r'<meta http-equiv="Content-Security-Policy"[^>]*>\n?', '', s, count=1)
tag = '<script src="https://sdk.crazygames.com/crazygames-sdk-v3.js"></script>\n<script src="./js/portal.js"></script>\n'
i = s.index('<script type="importmap">'); s = s[:i] + tag + s[i:]
open(p, 'w', encoding='utf-8').write(s)
PY
rm -f "$ROOT/dist/ultimo-refugio-crazygames.zip"
( cd "$OUT" && zip -qr -9 "$ROOT/dist/ultimo-refugio-crazygames.zip" . )
du -sh "$OUT" "$ROOT/dist/ultimo-refugio-crazygames.zip"
