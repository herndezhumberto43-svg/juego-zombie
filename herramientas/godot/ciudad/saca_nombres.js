// nombre de cada zona y su peligro en cuadros de 20 m, y alturas de muestra para comparar. Uso: node saca_nombres.js puerto
(async () => { const fs = require('fs'); const { p, log, fin } = await require('./abre.js').abre(+process.argv[2], 1100);
  const r = await p.evaluate(async () => { const T = await import('./js/terrain.js'); const N = [], ix = {}, Z = [], M = [], S = [];
    for (let k = 0; k < 320; k++) for (let i = 0; i < 320; i++) { const x = i * 20 - 3190, z = k * 20 - 3190, n = T.zoneName(x, z) || 'Ciudad', d = T.dangerAt(x, z); if (!(n in ix)) { ix[n] = N.length; N.push(n); } Z.push(ix[n]); M.push(Math.round((d.mult || 0) * 100) + (d.mil ? 1000 : 0)); }
    let s = 7; const r = () => (s = s * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 6000; i++) { const x = r() * 5960 - 2980, z = r() * 5960 - 2980; S.push([+x.toFixed(2), +z.toFixed(2), +T.walkHeight(x, z).toFixed(3)]); }
    for (const z0 of [-50, -1080, 2950]) for (let d = -120; d <= 120; d += 4) { const z = z0, x = T.riverX(z) + d; S.push([+x.toFixed(2), z, +T.walkHeight(x, z).toFixed(3)]); }
    return { N, Z, M, S }; });
  fs.writeFileSync(__dirname + '/datos/k_nombres.json', JSON.stringify(r)); log(r.N.join(', ') + ' ' + [...new Set(r.M)].join(' ')); await fin(); })().catch(e => { console.log('FALLA', e.message.slice(0, 900)); process.exit(1); });
