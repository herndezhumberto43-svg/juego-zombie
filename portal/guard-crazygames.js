// © 2026 Último Refugio. Todos los derechos reservados. Copia no autorizada prohibida.
// Candado de origen (versión para CrazyGames): solo arranca dentro de CrazyGames (y sus sitios hermanos) o en pruebas locales.
const OFICIAL = 'https://www.crazygames.com/';
const ok = /(^|\.)(crazygames\.[a-z.]+|1001juegos\.com)$/.test(location.hostname) || /crazygames/.test(location.hostname) || ['localhost', '127.0.0.1'].includes(location.hostname);
if (!ok) {
  document.documentElement.innerHTML = ''; document.documentElement.style.background = '#0b0c0e';
  const b = document.createElement('body'); b.style.cssText = 'margin:0;min-height:100vh;display:grid;place-items:center;background:#0b0c0e;color:#f3efe6;font:16px system-ui,sans-serif;text-align:center;padding:24px';
  const h = document.createElement('h1'); h.textContent = 'Copia no autorizada'; h.style.cssText = 'font-size:22px;margin:0';
  b.append(h); document.documentElement.append(b);
  throw new Error('Último Refugio: origen no autorizado');
}
console.info('%cÚltimo Refugio © 2026 — todos los derechos reservados.', 'font-weight:bold', 'Copiar o volver a publicar este juego sin permiso está prohibido.');
