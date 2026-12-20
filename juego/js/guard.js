// © 2026 Último Refugio. Todos los derechos reservados. Copia no autorizada prohibida.
// Candado de origen: el juego solo arranca en su sitio oficial (también es el que abre la app de Android)
// y no se deja meter dentro de otra página (iframe). Va primero que todo lo demás.
const OFICIAL = 'https://herndezhumberto43-svg.github.io/juego-zombie/juego/';
const PERMITIDOS = ['herndezhumberto43-svg.github.io', 'localhost', '127.0.0.1'];
let enMarco = false; try { enMarco = window.top !== window.self; } catch (e) { enMarco = true; }
const ok = PERMITIDOS.includes(location.hostname) && !enMarco;
if (!ok) {
  if (enMarco) { try { window.top.location.href = OFICIAL; } catch (e) { /* el sitio de afuera lo impide: se muestra el aviso */ } }
  document.documentElement.innerHTML = ''; document.documentElement.style.background = '#0b0c0e';
  const b = document.createElement('body'); b.style.cssText = 'margin:0;min-height:100vh;display:grid;place-items:center;background:#0b0c0e;color:#f3efe6;font:16px system-ui,sans-serif;text-align:center;padding:24px';
  const box = document.createElement('div'); const h = document.createElement('h1'); h.textContent = 'Copia no autorizada'; h.style.cssText = 'font-size:22px;margin:0 0 12px';
  const p = document.createElement('p'); p.textContent = 'Último Refugio solo se puede jugar en su sitio oficial.'; p.style.margin = '0 0 18px';
  const a = document.createElement('a'); a.href = OFICIAL; a.target = '_top'; a.rel = 'noopener'; a.textContent = 'Jugar en el sitio oficial'; a.style.cssText = 'color:#0b0c0e;background:#e8c27a;padding:12px 20px;border-radius:10px;text-decoration:none;font-weight:600';
  box.append(h, p, a); b.append(box); document.documentElement.append(b);
  throw new Error('Último Refugio: origen no autorizado');
}
console.info('%cÚltimo Refugio © 2026 — todos los derechos reservados.', 'font-weight:bold', 'Copiar o volver a publicar este juego sin permiso está prohibido.');
