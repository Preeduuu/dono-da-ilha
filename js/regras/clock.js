// =====================================================================
// RELÓGIO DA VEZ
// =====================================================================
function resetClock() {
  game.dl = game.cfg.timer ? Date.now() + game.cfg.timer * 1000 : 0;
}
let clockTimer = null,
  clockLast = 0;
function renderClock(left) {
  const el = $('#clock'),
    sec = Math.ceil(left / 1000),
    percent = Math.round(left / (game.cfg.timer * 10));
  el.hidden = false;
  el.classList.toggle('low', sec <= 10);
  el.innerHTML = `<i style="--pc:${percent}%"></i>${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
}
function clockTick() {
  const now = Date.now(),
    dt = now - clockLast;
  clockLast = now;
  if (!game || !game.cfg.timer || !game.dl || game.phase === 'over' || currentPlayer().isBot) {
    $('#clock').hidden = true;
    return;
  }
  const left = Math.max(0, game.dl - now);
  if (NET.role === 'client') return renderClock(left);
  const remoteCard = NET.on && game.ui;
  const busy = !STABLE.has(game.phase) || pendingCard;
  if ((busy && !remoteCard) || document.hidden) {
    game.dl += dt; // pausa em animações, leilão e propostas
    return;
  }
  renderClock(left);
  if (left <= 0) autoAct();
}
