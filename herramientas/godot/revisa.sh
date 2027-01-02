#!/bin/bash
# revisa.sh <archivos...> : errores de cada archivo por separado
cd /ruta/al/taller; for f in "$@"; do timeout 60 ./godot48.sh --headless --path app10 --check-only --script res://$f 2>&1 | grep -A1 "ERROR" | grep -v "^--\|depended" | head -6 | cut -c1-230; done
