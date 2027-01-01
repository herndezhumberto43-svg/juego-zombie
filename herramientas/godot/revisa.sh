#!/bin/bash
# revisa que los programas de Godot estén bien escritos: revisa.sh archivo.gd ...
cd /ruta/al/taller/app48
cat > taller/revisa.gd <<'G'
extends SceneTree
func _init() -> void:
	for f in OS.get_cmdline_user_args(): print("REVISA ", f); load("res://" + f)
	quit()
G
timeout 60 ../godot48.sh --path . --headless --script res://taller/revisa.gd -- "$@" 2>&1 | grep -E "REVISA|Parse Error|res://.*gd:[0-9]+\)" | grep -v "^ *at: GDScript::reload (res://[a-z]*.gd:0)"
