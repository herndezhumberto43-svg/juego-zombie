#!/bin/bash
# pelea.sh <parte> : prueba la pelea
G=/ruta/al/taller; n=$1; shift
timeout ${T:-110} xvfb-run -a -s "-screen 0 1280x800x24" $G/godot48.sh --path $G/app48 --audio-driver Dummy --resolution 1280x800 res://taller/pelea.tscn -- parte=$n calidad=baja zombis=0 "$@" > $G/nuevo/pelea$n${L:-}.txt 2>&1
