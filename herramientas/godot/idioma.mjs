// Arma idioma.dat: el diccionario del juego original (en.js) más lo nuevo (idioma_mas.json), ya ordenado para buscar rápido.
// node idioma.mjs <en.js> <idioma_mas.json> <salida>
import { pathToFileURL } from 'url'; import { readFileSync, writeFileSync, existsSync } from 'fs';
const [, , a, b, o] = process.argv, { EN } = await import(pathToFileURL(a)), D = { ...EN, ...(existsSync(b) ? JSON.parse(readFileSync(b, 'utf8')) : {}) }, e = {}, p = [];
// "Revisar la basura" mientras lo haces dice "Revisando la basura"
const GER = [['Revisar ', 'Revisando '], ['Desarmar ', 'Desarmando '], ['Sacar ', 'Sacando '], ['Abrir ', 'Abriendo ']], ING = { Search: 'Searching', Check: 'Checking', Open: 'Opening', Take: 'Taking', Get: 'Getting', Draw: 'Drawing' };
for (const [k, v] of Object.entries(D)) for (const [x, y] of GER) if (v && k.startsWith(x)) { const w = v.split(' ')[0]; if (ING[w]) D[y + k.slice(x.length)] ??= ING[w] + v.slice(w.length); }
for (const [k, v] of Object.entries(D)) { if (!v) continue; if (k.includes('{}')) { const L = k.split('{}'), lit = L.join('').length; if (lit < 2) continue; p.push([L, v, lit]); } e[k] = v; }
for (const [k, v] of Object.entries(D)) { const n = k.match(/\d+/g); if (!v || !n || k.includes('{}')) continue; const m = v.match(/\d+/g) || []; if (n.join() === m.join()) { const q = k.replace(/\d+/g, '{}'); e[q] ??= v.replace(/\d+/g, '{}'); } }
p.sort((x, y) => y[2] - x[2]); writeFileSync(o, JSON.stringify({ e, p })); console.log(Object.keys(e).length, 'textos,', p.length, 'plantillas');
