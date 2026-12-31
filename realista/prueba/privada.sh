#!/bin/bash
# Arma la copia privada (página de claude.ai) a partir de la versión de prueba. No toca juego/ ni la prueba.
set -e; H=$(cd "$(dirname "$0")" && pwd); O=${O:-/tmp/claude-0/s/506338123662/scratchpad/out}; D=${D:-/tmp/claude-0/s/506338123662/scratchpad/priv}
mkdir -p "$D"; (cd "$O" && tar cf - --exclude=./sw.js --exclude=./*.rules --exclude=./personajes.html --exclude=./ver.html --exclude=./assets/urban.hdr --exclude=./.nojekyll --exclude=./assets/mateo.glb .) | tar xf - -C "$D"
python3 -I "$H/privada.py" "$D"; find "$D" -type f | wc -l; du -sh "$D" | cut -f1
