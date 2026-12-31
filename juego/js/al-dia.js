// Página y código siempre de la misma versión. El navegador (o el guardado sin internet) puede dar la página vieja
// con el código nuevo, o al revés, justo después de una actualización: aquí se nota, se piden otra vez y se recarga una sola vez.
import { VERSION } from './version.js';

const CLAVE = 'ur:recarga', ya = () => { try { return sessionStorage.getItem(CLAVE); } catch { return VERSION; } };
const fresco = async u => { const r = await fetch(u, { cache: 'reload' }); if (!r.ok) throw new Error(u); await r.arrayBuffer(); };
async function recarga(archivos) {
  if (ya() === VERSION) return false; // ya se intentó con esta versión: que siga como está
  try { await Promise.all([location.pathname, ...archivos].map(fresco)); } catch { return false; } // sin internet: se juega con lo guardado
  try { sessionStorage.setItem(CLAVE, VERSION); } catch { return false; }
  location.reload(); return true;
}
const codigo = () => [...new Set(performance.getEntriesByType('resource').map(e => e.name).filter(n => /\/js\/[\w-]+\.js$/.test(new URL(n).pathname)))];

// un archivo viejo que ya no encaja con los demás, o uno que no bajó, no deja arrancar el juego
addEventListener('error', e => { if (!window.GAME && (e.error instanceof SyntaxError || e.target?.tagName === 'SCRIPT')) recarga(codigo()); }, true);

const pagina = document.querySelector('meta[name="version"]')?.content;
if (!window.PORTAL && pagina !== VERSION && await recarga(codigo())) await new Promise(() => {}); // se está recargando: no arranca nada más
