// =====================================================================
// VISTA DO TABULEIRO: girar a tela, zoom e seguir o peão
// =====================================================================
let rotation = 0,
  manualRotation = null;
const SEAT_ROTATION = { b: 0, r: -90, t: 180, l: 90 };
function setRotation(deg) {
  rotation = deg;
  const st = $('#stage'),
    W = innerWidth,
    H = innerHeight;
  let w = W,
    h = H,
    tf = 'translate(0px,0px)';
  if (deg === 180) tf = `translate(${W}px,${H}px) rotate(180deg)`;
  else if (deg === 90) {
    w = H;
    h = W;
    tf = `translate(${W}px,0px) rotate(90deg)`;
  } else if (deg === -90) {
    w = H;
    h = W;
    tf = `translate(0px,${H}px) rotate(-90deg)`;
  }
  st.style.width = w + 'px';
  st.style.height = h + 'px';
  st.style.transform = tf;
}
function rotationFor(p) {
  if (manualRotation != null) return manualRotation;
  if (!game || game.cfg.mode !== 'local' || !game.cfg.rot || !p || !p.seat) return 0;
  return SEAT_ROTATION[p.seat] || 0;
}
function applyRotation(p, now) {
  const d = rotationFor(p || (game && currentPlayer()));
  if (d === rotation) return;
  const st = $('#stage');
  if (now) {
    setRotation(d);
    return;
  }
  st.style.opacity = 0;
  setTimeout(() => {
    setRotation(d);
    st.style.opacity = 1;
    requestAnimationFrame(() => {
      renderTokens();
      follow();
    });
  }, 180);
}
// Android avisa a rotação antes de atualizar as medidas: recalcula de novo logo depois
function fitScreen() {
  setRotation(rotation);
  if (game && !$('#game').hidden) {
    try {
      renderTokens();
      follow();
    } catch (e) {}
  }
}
function fitSoon() {
  fitScreen();
  setTimeout(fitScreen, 150);
  setTimeout(fitScreen, 500);
}
addEventListener('resize', fitSoon);
addEventListener('orientationchange', fitSoon);
if (window.visualViewport) visualViewport.addEventListener('resize', fitSoon);
setTimeout(fitScreen, 0);
/** Põe uma parte do tabuleiro no meio da tela. */
function scrollToPart(el) {
  const area = $('#barea');
  let left = el.offsetWidth / 2,
    top = el.offsetHeight / 2;
  for (let at = el; at && at !== area; at = at.offsetParent) {
    left += at.offsetLeft;
    top += at.offsetTop;
  }
  area.scrollTo({
    left: left - area.clientWidth / 2,
    top: top - area.clientHeight / 2,
    behavior: 'smooth',
  });
}
/** Com zoom, mantém à vista o botão de rolar, quem joga ou o que o tutorial está mostrando. */
function follow() {
  if (!zoom || !game || pinching) return;
  const el = tutorialTile() || (centerAction() ? $('.csky') : tileEls[currentPlayer().pos]);
  if (el) scrollToPart(el);
}
let zoomLevel = 1,
  pinching = false;
function applyZoom(v, mx, my) {
  const ba = $('#barea'),
    bd = $('#board');
  v = Math.max(1, Math.min(2.6, v));
  let rx = 0.5,
    ry = 0.5;
  if (mx != null && zoom) {
    rx = (ba.scrollLeft + mx - bd.offsetLeft) / bd.offsetWidth;
    ry = (ba.scrollTop + my - bd.offsetTop) / bd.offsetHeight;
  } else if (mx != null) {
    rx = (mx - bd.offsetLeft) / bd.offsetWidth;
    ry = (my - bd.offsetTop) / bd.offsetHeight;
  }
  zoomLevel = v;
  zoom = v > 1.03;
  ba.classList.toggle('zoom', zoom);
  ba.style.setProperty('--zl', v);
  $('#btn-zoom').classList.toggle('on', zoom);
  $('#btn-zoom').setAttribute('aria-label', zoom ? 'Ver o tabuleiro inteiro' : 'Aproximar o tabuleiro');
  if (mx != null && zoom) {
    ba.scrollLeft = bd.offsetLeft + rx * bd.offsetWidth - mx;
    ba.scrollTop = bd.offsetTop + ry * bd.offsetHeight - my;
  }
  renderTokens();
}
function setZoom(v, keep) {
  if (!keep) store.set(KEY_ZOOM, v ? '1' : '0');
  seeTip('zoom');
  applyZoom(v ? 1.8 : 1);
  requestAnimationFrame(() => {
    renderTokens();
    if (v) follow();
    else $('#barea').scrollTo(0, 0);
  });
}
/** Volta ao zoom escolhido da última vez. No celular, começa aproximado. */
function restoreZoom() {
  const saved = store.get(KEY_ZOOM);
  setZoom(saved ? saved === '1' : innerWidth < 600, true);
}
