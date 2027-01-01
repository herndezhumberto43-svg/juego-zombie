#!/bin/bash
cd /ruta/al/taller/app; timeout ${T:-100} xvfb-run -a -s "-screen 0 480x270x24" /ruta/al/taller/godot.sh --path . --audio-driver Dummy --resolution 480x270 res://taller/toques.tscn -- "$@" 2>&1 | grep -E "BIEN|MAL|TOQUES|ERROR|at:|RESULTADO" | cut -c1-240
