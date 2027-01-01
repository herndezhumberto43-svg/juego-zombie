#!/bin/bash
# toques48.sh <archivo> args...
S=$1; shift
timeout ${T:-110} xvfb-run -a -s "-screen 0 480x270x24" /ruta/al/taller/godot48.sh --path /ruta/al/taller/app48 --audio-driver Dummy --resolution 480x270 res://taller/toques.tscn -- "$@" > "$S" 2>&1
