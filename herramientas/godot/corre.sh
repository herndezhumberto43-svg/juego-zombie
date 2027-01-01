#!/bin/bash
# como juega48.sh pero escribe la salida al momento; $1 = archivo, lo demás son parámetros del juego
S=$1; shift
cd /ruta/al/taller/app48; timeout ${T:-85} xvfb-run -a -s "-screen 0 ${RES:-1280x720}x24" /ruta/al/taller/godot48.sh --path . --audio-driver Dummy $EXTRA --resolution ${RES:-1280x720} -- "$@" > $S 2>&1
