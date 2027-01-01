#!/bin/bash
# calcula la luz en la copia de trabajo (horno2)
cd /ruta/al/taller/horno2
timeout 3300 xvfb-run -n 77 -s "-screen 0 1280x800x24" /ruta/al/taller/godot.sh --editor --path . --audio-driver Dummy --verbose > /ruta/al/taller/horno2.log 2>&1; grep "HORNO s\|usuarios" /ruta/al/taller/horno2.log; ls -la calle*
