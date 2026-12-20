// Habilidades del personaje: suben poco a poco con lo que haces.
// Cada una va de nivel 0 a 10. Se guardan como experiencia (xp) en la partida.
export const MAXL = 10;
export const SK = {
  res: { name: 'Resistencia', how: 'Corre y camina', up: 'Te cansas menos al correr' },
  fue: { name: 'Fuerza', how: 'Tala árboles y pelea con el machete', up: 'Golpeas más fuerte y talas más rápido' },
  pun: { name: 'Puntería', how: 'Acierta tus disparos', up: 'Tu mira tiembla menos' },
  sig: { name: 'Sigilo', how: 'Muévete agachado cerca de zombies sin que te vean', up: 'Los zombies tardan más en notarte' },
};
// experiencia total para llegar a cada nivel: 60, 180, 360, 600… (nivel 10: 3300)
export const need = l => 30 * l * (l + 1);
export const level = xp => { let l = 0; while (l < MAXL && xp >= need(l + 1)) l++; return l; };
export function progress(xp) { const l = level(xp); if (l >= MAXL) return 1; return (xp - need(l)) / (need(l + 1) - need(l)); }
export const fresh = () => ({ res: 0, fue: 0, pun: 0, sig: 0 });
export function clean(o) { const s = fresh(); if (o && typeof o === 'object') for (const k in s) { const v = +o[k]; s[k] = Number.isFinite(v) ? Math.min(Math.max(v, 0), need(MAXL)) : 0; } return s; }

// efectos según el nivel (0..10)
export const fx = {
  runDrain: l => 1 - .035 * l,     // gasto de energía al correr
  regen: l => 1 + .05 * l,         // recuperación de energía
  melee: l => 1 + .05 * l,         // daño del machete
  work: l => 1 - .035 * l,         // duración de talar y construir
  spread: l => 1 - .045 * l,       // dispersión de los disparos
  kick: l => 1 - .03 * l,          // retroceso
  seen: (l, sneaking) => 1 - (sneaking ? .04 : .015) * l, // distancia a la que te ven los zombies
};

// suma experiencia; avisa cuando sube de nivel
export function addXP(s, k, n, onUp) {
  const l0 = level(s[k]); s[k] = Math.min(need(MAXL), s[k] + n); const l1 = level(s[k]);
  if (l1 > l0 && onUp) onUp(k, l1);
}
