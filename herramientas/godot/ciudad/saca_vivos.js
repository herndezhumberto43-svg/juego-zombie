// lo que se mueve o espera: vehículos que se manejan, animales, infectados encerrados y cuerpos. Uso: node saca_vivos.js puerto parte partes
(async () => { const fs = require('fs'); const [, , pu, a, n] = process.argv.map(Number); const { p, log, fin } = await require('./abre.js').abre(pu, 1500); await p.evaluate(fs.readFileSync(__dirname + '/comun.js', 'utf8'));
  const r = await p.evaluate(async ([a, n]) => {
    const T = await import('./js/terrain.js'), V = await import('./js/vehicles.js'), W = await import('./js/world.js'), Q = T._T, K = new Saco(); T.setTerrainQuality(2); window._SUELTO = 1; window._NA = 1;
    for (const c of [...Q.chunks.values()]) Q.suelta(c); Q.chunks.clear(); const J = { carros: [], esperan: [], cuerpos: [] }, mal = []; let donde = '';
    T._pon(h => ({ ...h, vehicle: (k, t, x, z, ry, o) => J.carros.push([donde, k, t, x, z, ry, o]), spawn: (x, z, mil) => J.esperan.push([donde, x, z, mil ? 1 : 0]), corpse: (x, z) => J.cuerpos.push([donde, x, z]), fire: () => { }, item: () => { } }));
    const L = []; for (let i = -20; i < 20; i++) for (let j = -20; j < 20; j++) L.push([i, j]); T._BICHOS.length = 0; const B = [];
    const m1 = Math.ceil(L.length / n); for (const [i, j] of L.slice(a * m1, (a + 1) * m1)) { donde = i + ',' + j; const b0 = T._BICHOS.length; let ch; try { ch = Q.build(i, j); } catch (e) { mal.push(donde + ' ' + String(e.message).slice(0, 120)); continue; }
      const packs = new Map(); for (const [k, x, z, o] of T._BICHOS.slice(b0)) { let g = o?.pack ? packs.get(o.pack) : -1; if (o?.pack && g === undefined) { g = packs.size; packs.set(o.pack, g); } B.push([donde, k, +x.toFixed(2), +z.toFixed(2), (o?.home || [x, z, 40]).map(v => +v.toFixed(2)), o?.corral ? 1 : 0, g, o?.pack?.hungry ? 1 : 0, o?.city ? 1 : 0]); }
      Q.suelta(ch); }
    const medidas = {}; for (const t of ['sedan', 'hatch', 'suv', 'pickup', 'van', 'taxi', 'police', 'amb', 'truck', 'army']) { medidas[t] = V.vsize(t); medidas[t].col = [...new Set(Array.from({ length: 300 }, (_, q) => V.vcolor(t, () => (q + .5) / 300)))]; }
    const res = await K.manda(`vivos${a}_`, { ...J, bichos: B, medidas, safe: [W.SAFE.x, W.SAFE.z, W.SAFE.r], mal }); return { mal: mal.slice(0, 5), nm: mal.length, carros: J.carros.length, esperan: J.esperan.length, cuerpos: J.cuerpos.length, bichos: B.length, medidas: JSON.stringify(medidas).slice(0, 300) }; }, [a, n]);
  log(JSON.stringify(r).slice(0, 2500)); await fin(); })().catch(e => { console.log('FALLA', e.message.slice(0, 900)); process.exit(1); });
