#!/bin/bash
# muestra la salida sin el ruido del cierre
grep -vE "ALSA|^$|leaked|Leaked|RID|^ +at: (~Dep|_free|final|cleanup|clear)|resources still|audio driver" "$1" | cut -c1-${3:-260} | tail -${2:-40}
