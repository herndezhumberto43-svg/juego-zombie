#!/bin/bash
# taller48.sh <salida> <script res://taller/...> args...
S=$1; Q=$2; shift 2
timeout ${T:-110} xvfb-run -a -s "-screen 0 480x270x24" /ruta/al/taller/godot48.sh --path /ruta/al/taller/app48 --audio-driver Dummy --script $Q -- "$@" > "$S" 2>&1
