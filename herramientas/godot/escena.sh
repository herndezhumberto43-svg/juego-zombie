#!/bin/bash
# esc.sh <escena> <parte> [args] : corre una parte de una escena de pruebas. SIN=1 = sin dibujar; A=app08|app09
cd /ruta/al/taller; e=$1; n=$2; shift 2; O=nuevo/${e}$n${S}.txt
if [ -n "$SIN" ]; then timeout ${T:-300} nice -n 8 ./godot48.sh --headless --path ${A:-app09} --audio-driver Dummy res://taller/$e.tscn -- parte=$n calidad=baja zombis=0 "$@" > $O 2>&1
else timeout ${T:-400} xvfb-run -a -s "-screen 0 ${R:-1280x800}x24" nice -n 8 ./godot48.sh --path ${A:-app09} --audio-driver Dummy --resolution ${R:-1280x800} res://taller/$e.tscn -- parte=$n calidad=${Q:-baja} zombis=0 "$@" > $O 2>&1; fi
echo "$e$n$S fin $? $(grep PELEA $O | tail -1) | $(grep -c "SCRIPT ERROR" $O) errores" >> nuevo/esc_corre.txt
