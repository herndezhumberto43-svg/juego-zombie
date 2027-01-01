#!/bin/bash
# ciu.sh <carpeta> nombre:x:y:z:giro:incl ... : fotos de la ciudad
S=$1; shift; mkdir -p $S; timeout ${T:-115} xvfb-run -a -s "-screen 0 1280x800x24" /ruta/al/taller/godot48.sh --path /ruta/al/taller/app48 --audio-driver Dummy --resolution ${RES:-1280x720} --script res://taller/foto_ciudad.gd -- $S "$@" > ${S}log.txt 2>&1
grep -E "FOTO|PREPARA|ERROR|at:|\[[0-9]\]" ${S}log.txt | grep -v "core/object" | sort | uniq -c | sort -rn | head -${N:-20} | cut -c1-230
