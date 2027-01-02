extends SceneTree
# que los movimientos apretados salgan idénticos a los de antes: --script res://taller/iguales_movs.gd -- carpeta/de/hojas archivo.zm
func _init() -> void:
	var A := OS.get_cmdline_user_args(); var t0 := Time.get_ticks_msec(); var b := FileAccess.get_file_as_bytes(A[1]); var q := Pieza.suelta(b); var n := q.decode_u32(0); var d: Dictionary = bytes_to_var(q.slice(4, 4 + n)); var t := Pieza.abre(b) as Texture2DArray; print("abrir dos veces: ", Time.get_ticks_msec() - t0, " ms ", t.get_layers(), " ", t.get_width(), "x", t.get_height(), " ", t.get_meta("capas")); var mal := 0; var p := 4 + n
	for k in d.hojas: var l := q.decode_u32(p); var im := Image.new(); im.load_png_from_buffer(q.slice(p + 4, p + 4 + l)); im.rotate_90(ClockDirection.CLOCKWISE); p += 4 + l; if im.get_data() != FileAccess.get_file_as_bytes(A[0] + "/%02d.bin" % k): mal += 1
	print("hojas distintas: ", mal); quit()
