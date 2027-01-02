#!/bin/bash
# regr.sh <archivo de lista> [a la vez] : corre todas las pruebas de la lista sin dibujar, cada una con su propia carpeta de partida guardada
cd /ruta/al/taller; : > nuevo/regr.txt
uno() { e=$1; n=$2; Y=$X; [ "$e$n" = inicio2 ] && Y="$X sigue=1"; Z=; if [ $e = cuenta ]; then Y="$X sigue=1 puerto=$((8130+n))"; python3 -I falso/servidor.py $((8130+n)) > /dev/null & Z=$!; sleep 1; fi; U=/ruta/al/taller/nuevo/ud/$e$n; mkdir -p $U; a=$(date +%s); XDG_DATA_HOME=$U SIN=1 A=app11 S=_r T=${T:-900} ./esc.sh $e $n $Y; [ -n "$Z" ] && kill $Z; O=nuevo/$e${n}_r.txt; echo "$e $n · $(( $(date +%s)-a )) s · $(grep PELEA $O | tail -1) · mal $(grep -c '^MAL' $O) · errores $(grep -c 'SCRIPT ERROR' $O)" >> nuevo/regr.txt; }
export -f uno; xargs -a $1 -P ${2:-3} -L 1 bash -c 'uno $0 $1'; echo TERMINADO >> nuevo/regr.txt
