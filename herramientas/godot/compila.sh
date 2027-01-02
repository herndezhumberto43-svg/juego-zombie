#!/bin/bash
cd /ruta/al/taller; timeout 100 ./godot48.sh --headless --path ${APP:-app07} --script res://taller/compila.gd 2>&1 | grep -A1 "SCRIPT ERROR\|COMPILA" | grep -v "^--" | cut -c1-230
