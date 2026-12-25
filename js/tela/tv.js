// =====================================================================
// TV: letras grandes para ver do sofá e a tela que não pode apagar
//    Quem só assiste não aperta nada, e a TV acha que não tem ninguém.
// =====================================================================
const KEY_TV = 'donoIlha.tv';
const IS_TV = /\bTV\b|SmartTV|Tizen|Web0S|NetCast|BRAVIA|VIDAA|Viera|CrKey|\bAFT/i.test(navigator.userAgent || '');
/** Partida parada por este tempo: ninguém está olhando, e a tela pode descansar. */
const IDLE_SCREEN_MS = 30 * 60 * 1000;

let shownScale = '';
if (IS_TV) goLight();

const onlyWatching = () => NET.spect || (NET.on && !NET.started && NET.role0 === 's');
/** Tela grande vale para quem assiste, para TVs e para quem ligou no menu. */
function tvMode() {
  const saved = store.get(KEY_TV);
  return onlyWatching() || (saved ? saved === '1' : IS_TV);
}
function renderTv() {
  const page = document.documentElement,
    on = tvMode();
  page.classList.toggle('tv', on);
  const scale = Math.max(1, Math.min(innerWidth / 1100, innerHeight / 620)).toFixed(2);
  if (scale !== shownScale) page.style.setProperty('--k', (shownScale = scale));
  $('#game').classList.toggle('spect', NET.spect);
  $('#btn-full').hidden = !on || !document.fullscreenEnabled || !!document.fullscreenElement;
  if (on && zoom && innerWidth > innerHeight) setZoom(false, true);
  keepScreenOn();
}
async function goFullScreen() {
  try {
    await document.documentElement.requestFullscreen();
  } catch (e) {} // a TV pode não deixar: o jogo continua do mesmo jeito
}

// ---- tela acesa ----
let screenLock = null,
  askingLock = false,
  screenVideo = null,
  lastSight = '',
  lastSightAt = 0,
  idleTimer = null;
/** O que muda quando a partida anda. */
const sight = () =>
  game ? [game.round, game.turn, game.phase, game.rollN, game.log[0]].join() : `sala ${NET.room?.peers().length}`;
function shouldStayOn() {
  if (document.hidden || !(NET.on || (game && tvMode()))) return false;
  const now = sight();
  if (now !== lastSight) {
    lastSight = now;
    lastSightAt = Date.now();
  }
  return Date.now() - lastSightAt < IDLE_SCREEN_MS;
}
function letScreenSleep() {
  screenLock?.release().catch(() => {});
  screenLock = null;
  screenVideo?.pause();
}
/** Pede a tela acesa ao navegador. Se ele não tem esse pedido, um vídeo parado atrás da página faz o serviço. */
async function keepScreenOn() {
  clearTimeout(idleTimer);
  if (!shouldStayOn()) return letScreenSleep();
  idleTimer = setTimeout(keepScreenOn, IDLE_SCREEN_MS);
  if (askingLock) return;
  if (!screenLock && navigator.wakeLock) {
    askingLock = true;
    try {
      const lock = await navigator.wakeLock.request('screen');
      lock.addEventListener('release', () => {
        if (screenLock === lock) screenLock = null;
      });
      screenLock = lock;
    } catch (e) {} // bateria fraca ou aparelho que não deixa: tenta o vídeo
    askingLock = false;
    if (!shouldStayOn()) return letScreenSleep();
  }
  if (!screenLock || IS_TV) playScreenVideo();
}
function playScreenVideo() {
  if (!screenVideo) {
    screenVideo = document.createElement('video');
    Object.assign(screenVideo, { muted: true, loop: true, playsInline: true, src: 'midia/tela-acesa.mp4' });
    screenVideo.className = 'awake';
    screenVideo.setAttribute('aria-hidden', 'true');
    document.body.prepend(screenVideo);
  }
  if (screenVideo.paused) screenVideo.play()?.catch(() => {}); // recusado: tenta de novo na próxima jogada ou toque
}
document.addEventListener('visibilitychange', keepScreenOn);
document.addEventListener('fullscreenchange', renderTv);
document.addEventListener('pointerdown', () => {
  lastSightAt = Date.now();
  if (screenVideo?.paused) keepScreenOn();
});
addEventListener('resize', renderTv);

/** As cidades de cada um, por cor: cheia é da pessoa, vazada ainda falta. */
const setsHTML = (p) =>
  `<span class="sets">${GROUPS.map((group, g) => {
    const cities = GROUP_TILES[g].map((i) => (game.props[i].o === p.id ? '<i class="on"></i>' : '<i></i>'));
    return cities.some((city) => city.includes('on')) ? `<span style="--g:${group.c}">${cities.join('')}</span>` : '';
  }).join('')}</span>`;

Object.assign(ACTIONS, {
  tv: () => {
    store.set(KEY_TV, tvMode() ? '0' : '1');
    closeModal();
    render();
  },
  full: goFullScreen,
});
