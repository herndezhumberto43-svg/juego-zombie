// Prende las cuentas de la app: copia los datos públicos de Firebase de juego/js/firebase-config.js a prueba-godot/servidor.dat y pide el permiso de internet.
// Se corre solo al armar el APK (CUENTAS: si en prueba-godot.yml); sin esto, la app no trae cuentas ni usa internet. servidor.dat no se guarda en el repositorio.
import { readFileSync, writeFileSync } from 'node:fs';
const raiz = new URL('../../', import.meta.url);
const js = readFileSync(new URL('juego/js/firebase-config.js', raiz), 'utf8'); const lee = (k) => js.match(new RegExp(`${k}:\\s*'([^']+)'`))?.[1];
const FIREBASE = { apiKey: lee('apiKey'), projectId: lee('projectId') };
if (!FIREBASE.apiKey || !FIREBASE.projectId) throw new Error('firebase-config.js no trae los datos del proyecto');
writeFileSync(new URL('prueba-godot/servidor.dat', raiz), JSON.stringify({ clave: FIREBASE.apiKey, proyecto: FIREBASE.projectId }));
const p = new URL('prueba-godot/export_presets.cfg', raiz); const t = readFileSync(p, 'utf8');
if (!t.includes('permissions/internet=false')) throw new Error('export_presets.cfg no trae permissions/internet=false');
writeFileSync(p, t.replaceAll('permissions/internet=false', 'permissions/internet=true'));
console.log('cuentas prendidas:', FIREBASE.projectId);
