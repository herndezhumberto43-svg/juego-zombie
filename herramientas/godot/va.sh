#!/bin/bash
# va.sh <escena> parte [parte...] : compila y, si no hay errores, corre las partes sin dibujar, dos a la vez, y enseña el resultado
cd /ruta/al/taller; e=$1; shift; E=$(APP=${A:-app10} ./compila.sh 2>&1 | grep -A1 "SCRIPT ERROR" | head -12); if [ -n "$E" ]; then echo "$E"; exit 1; fi
export SIN=1 T=${T:-55}; printf "%s\n" "$@" | xargs -P 2 -I{} ./esc.sh $e {}
for n in "$@"; do echo "== $n"; grep "MAL\|BIEN\|^      \|^   [a-z]\|SCRIPT\|PELEA" -A2 nuevo/$e$n.txt | grep -v "^--\|leaked\|cleanup\|CARGA" | cut -c1-${W:-210}; done
