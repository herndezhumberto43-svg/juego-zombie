// Versión para CrazyGames: conecta el juego con su SDK (avisos de carga/juego y anuncios).
// Este archivo solo va en el paquete para CrazyGames; el sitio oficial no lo usa.
window.PORTAL = 'crazygames';
(function () {
  const S = () => window.CrazyGames && window.CrazyGames.SDK;
  let sdk = null, playing = false;
  const ready = (async () => { try { if (S()) { await S().init(); sdk = S(); sdk.game.loadingStart(); } } catch (e) { sdk = null; } })();
  // Ajustes: el texto de privacidad del sitio oficial habla de cuentas en Firebase, que aquí no hay
  const st = document.createElement('style'); st.textContent = '#sSet .legal:not(.creditos),#chip,#saveNote,#sSet .who{display:none!important}'; document.head.appendChild(st);
  window.PORTAL_API = {
    ready,
    // guardado: módulo de datos del SDK (mismo uso que localStorage; con sesión de CrazyGames se guarda en su cuenta)
    store() { return sdk && sdk.data && typeof sdk.data.getItem === 'function' ? sdk.data : null; },
    loaded() { ready.then(() => { try { sdk && sdk.game.loadingStop(); } catch (e) { } }); },
    gameplay(on) { if (on === playing) return; playing = on; ready.then(() => { try { sdk && (on ? sdk.game.gameplayStart() : sdk.game.gameplayStop()); } catch (e) { } }); },
    // anuncio entre partidas: el juego se calla mientras se ve y sigue al terminar (o si no hubo anuncio)
    ad(done, mute, unmute) {
      let fin = false; const end = () => { if (fin) return; fin = true; try { unmute && unmute(); } catch (e) { } done(); };
      ready.then(() => {
        if (!sdk) return end();
        const safety = setTimeout(end, 60000);
        try { sdk.ad.requestAd('midgame', { adStarted() { try { mute && mute(); } catch (e) { } }, adFinished() { clearTimeout(safety); end(); }, adError() { clearTimeout(safety); end(); } }); }
        catch (e) { clearTimeout(safety); end(); }
      });
    },
  };
})();
