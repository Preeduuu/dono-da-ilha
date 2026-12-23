// =====================================================================
// PROPAGANDA: só entre uma partida e outra, nunca durante a vez.
//    Desligada por padrão. Quem liga é postar/montar.js, que põe o código
//    do Google na página. Sem esse código, tudo aqui segue direto.
//    Guia do Google: https://developers.google.com/ad-placement/apis
// =====================================================================
const AD_WAIT_MS = 3000; // sem resposta nesse tempo, a partida começa sem anúncio
let adsOn = document.querySelector('meta[name="anuncios"]')?.content === 'adsense',
  adsReady = false,
  adPlaying = false,
  adPending = false,
  matchesStarted = 0;

if (adsOn) {
  window.adsbygoogle = window.adsbygoogle || [];
  window.adsbygoogle.push({ preloadAdBreaks: 'on', sound: 'on', onReady: () => (adsReady = true) });
}

/** Mostra um anúncio, se houver, e depois chama "next" uma única vez. */
function showAdBreak(name, next) {
  if (adPending) return;
  if (!adsOn || !adsReady) return next();
  adPending = true;
  const finish = () => {
    if (!adPending) return;
    adPending = adPlaying = false;
    next();
  };
  window.adsbygoogle.push({
    type: 'start',
    name,
    beforeAd: () => (adPlaying = true),
    afterAd: () => (adPlaying = false),
    adBreakDone: finish,
  });
  setTimeout(() => {
    if (!adPlaying) finish();
  }, AD_WAIT_MS);
}

/** A primeira partida da visita começa sem anúncio, e o mapa 18+ nunca tem: o Google não aceita. */
function startWithAd(start) {
  const adult = MAPS[mapOrDefault($('#r-map').value)].adult;
  if (matchesStarted++ && !adult) showAdBreak('nova_partida', start);
  else start();
}
