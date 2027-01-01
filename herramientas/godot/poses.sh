#!/bin/bash
# poses48.sh <salida txt> <lista> <png> args...
S=$1; L=$2; P=$3; shift 3
timeout ${T:-110} xvfb-run -a -s "-screen 0 960x760x24" /ruta/al/taller/godot48.sh --path /ruta/al/taller/app48 --audio-driver Dummy --resolution 760x760 res://taller/poses.tscn -- lista=$L sale=$P "$@" > "$S" 2>&1
