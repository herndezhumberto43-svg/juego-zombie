#!/usr/bin/env bash
# Busca contraseñas, llaves y tokens que no deben estar en el repositorio (falla si encuentra alguno).
# La clave web de Firebase (AIza… en juego/js/firebase-config.js) es pública por diseño y se permite.
set -u
cd "$(dirname "$0")/.."
fallo=0
patrones='BEGIN [A-Z ]*PRIVATE KEY|ghp_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{30,}|gho_[A-Za-z0-9]{30,}|sk-[A-Za-z0-9]{32,}|xox[baprs]-[A-Za-z0-9-]{10,}|AKIA[0-9A-Z]{16}|"private_key":|-----BEGIN CERTIFICATE-----'
if git grep -nIE "$patrones" -- . ':!juego/lib/**' ':!pruebas/secretos.sh' ':!**/package-lock.json'; then echo "::error::Posible secreto en el repositorio (arriba)"; fallo=1; fi
claves=$(git grep -nIoE 'AIza[0-9A-Za-z_-]{35}' -- . ':!juego/lib/**' | grep -v '^juego/js/firebase-config.js:')
if [ -n "$claves" ]; then echo "$claves"; echo "::error::Clave de Google fuera de firebase-config.js"; fallo=1; fi
archivos=$(git ls-files | grep -iE '(^|/)(\.env(\..*)?|.*\.(jks|keystore|p12|pfx|pem|key)|google-services\.json|service-?account.*\.json|id_rsa.*)$' || true)
if [ -n "$archivos" ]; then echo "$archivos"; echo "::error::Archivo de llaves o secretos en el repositorio"; fallo=1; fi
[ $fallo -eq 0 ] && echo "Sin secretos a la vista."
exit $fallo
