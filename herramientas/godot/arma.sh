#!/bin/bash
# importa lo nuevo, arma la calle y copia todo al horno
cd /ruta/al/taller/app; timeout 400 xvfb-run -a -s "-screen 0 640x480x24" /ruta/al/taller/godot.sh --path . --audio-driver Dummy --import 2>&1 | grep "ERROR" | head -3
timeout 60 xvfb-run -a -s "-screen 0 640x480x24" /ruta/al/taller/godot.sh --path . --audio-driver Dummy res://taller/taller.tscn 2>&1 | grep -i "error\|LISTO" | head -5
