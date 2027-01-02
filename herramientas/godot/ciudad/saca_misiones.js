// misiones, lugares y vecinos del Bastión del juego original, con sus coordenadas. Uso: node saca_misiones.js puerto
(async () => { const fs = require('fs'); const { p, log, fin } = await require('./abre.js').abre(+process.argv[2], 1100);
  const r = await p.evaluate(async () => { const M = await import('./js/missions.js'), T = await import('./js/terrain.js'), MT = await import('./js/metro.js'), SW = await import('./js/sewer.js'), S = M._dbg(); const P = {}; const ks = new Set();
    const limpia = (m, sec) => { const o = {}; for (const k in m) if (!['steps', 'i'].includes(k)) o[k] = m[k]; o.steps = m.steps.map(s => { const q = {}; for (const k in s) { q[k] = typeof s[k] === 'function' ? 'f:' + s[k].toString() : s[k]; if (['at', 'near', 'spawnAt'].includes(k)) ks.add(s[k]); } return q; }); return o; };
    const H = M.STORY.map(m => limpia(m)), D = M.SIDE.map(m => limpia(m, 1)); for (const k of ks) { const q = S.at(k); P[k] = [+q.x.toFixed(2), +q.z.toFixed(2)]; }
    for (const k of ['plaza', 'lz', 'bastion', 'motel']) { const q = S.at(k); P[k] = [+q.x.toFixed(2), +q.z.toFixed(2)]; }
    const B = MT.plan(MT.BASTION.i, MT.BASTION.j), C = await import('./js/citizens.js'); const ci = C._debug().DEFS.map(d => ({ id: d.id, name: d.name, role: d.role, kid: !!d.kid, x: B.cx + d.at[0], z: B.cz + d.at[1] }));
    const s = SW._debug(); return { H, D, P, caps: M.CHAPTERS, cats: M.CATS, ci, bas: [B.cx, B.cz], lad: s.LAD, runs: s.RUNS, sy: s.SY, air: T.AIR }; });
  fs.writeFileSync(__dirname + '/datos/misiones.json', JSON.stringify(r, null, 1)); log(r.H.length + ' ' + r.D.length + ' ' + Object.keys(r.P).length + ' ' + JSON.stringify(r.P)); await fin(); })().catch(e => { console.log('FALLA', e.message.slice(0, 900)); process.exit(1); });
