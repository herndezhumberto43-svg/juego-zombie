// fotos del juego original para comparar. uso: node fotos.js salida "x,y,z,lx,ly,lz;..." [hora]
const { chromium } = require('playwright');
(async () => { const [, , sal, L, hora] = process.argv; const A = require('./abre.js'); const { p, log, fin } = await A.abre(8773 + Math.floor(Math.random() * 20), 115); await p.setViewportSize({ width: 960, height: 540 });
  await p.evaluate(h => { GAME.setTime(+h); document.querySelectorAll('.screen,#sStart,#hud').forEach(e => e.style.display = 'none'); }, hora || 1000);
  let i = 0; for (const q of L.split(';')) { const v = q.split(',').map(Number);
    await p.evaluate(async v => { const P = GAME.player; GAME.setPos(v[0], v[2]); GAME.T.updateTerrain(P.pos, .016, 1, true); window.__cam = { p: new GAME.THREE.Vector3(v[0], v[1], v[2]), l: new GAME.THREE.Vector3(v[3], v[4], v[5]) }; }, v);
    const d = await p.evaluate(async () => { const W = await import('./js/world.js'); const c = GAME.camera || null; const R = await import('./js/real.js'); const cam = c; cam.position.copy(__cam.p); cam.lookAt(__cam.l); cam.updateMatrixWorld(); W.updateBuildings?.(GAME.player.pos); W.updateWorld?.(1, GAME.player.pos); for (let k = 0; k < 40; k++) { R.cuadro(cam, .1); await new Promise(r => setTimeout(r, 60)); } GAME.renderer.setSize(960, 540); cam.aspect = 960 / 540; cam.updateProjectionMatrix(); GAME.renderer.render(GAME.scene, cam); return GAME.renderer.domElement.toDataURL('image/jpeg', .9); }).catch(e => { log('falla', e.message.slice(0, 300)); return null; });
    if (d) require('fs').writeFileSync(`${sal}_${i}.jpg`, Buffer.from(d.split(',')[1], 'base64')); log('foto', i); i++; }
  await fin(); })().catch(e => { console.log('FALLA', e.message.slice(0, 600)); process.exit(1); });
