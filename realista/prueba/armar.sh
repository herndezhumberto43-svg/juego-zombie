#!/bin/bash
# Arma la versión de prueba: copia el juego original y le agrega las piezas realistas. Nunca escribe en juego/.
set -e; H=$(cd "$(dirname "$0")" && pwd); J=${J:-$H/../../juego}; O=${O:-/tmp/claude-0/s/506338123662/scratchpad/out}
mkdir -p "$O/real" "$O/lib/addons"; (cd "$J" && tar cf - --exclude=./__g --exclude=./__rb .) | tar xf - -C "$O"
cp -r "$H/addons/." "$O/lib/addons/"; cp "$H"/src/js/*.js "$O/js/"; cp "$H"/src/*.html "$O/"; cp "$H/mov.bin" "$O/real/"; cp -u "$H"/modelos/*.glb "$O/real/"
mkdir -p "$O/fotos"; cp "$H"/src/fotos/* "$O/fotos/"
(cd "$O/real" && for f in *.glb mov.bin; do printf '["%s",%s,"%s"]\n' "$f" "$(stat -c %s "$f")" "$(sha256sum "$f" | cut -c1-8)"; done | paste -sd, | sed 's/^/[/;s/$/]/' > lista.json)
[ -f "$H/parches.py" ] && python3 -I "$H/parches.py" "$O"; du -sh "$O" | cut -f1
