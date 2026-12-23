// =====================================================================
// SUA VEZ: o aviso e o botão de rolar, no meio do tabuleiro.
//    Também toca um som, vibra e muda o título da aba, para quem estava
//    olhando outra coisa.
// =====================================================================
const PAGE_TITLE = document.title;
let calledTurn = ''; // vez que já foi anunciada, para não repetir a cada dupla

/** O que o botão do meio faz agora, ou null se não é hora de rolar. */
function centerAction() {
  if (!game || !isMine(currentPlayer())) return null;
  const { jail } = currentPlayer();
  if (game.phase === 'roll') {
    if (jail) return { a: 'roll', label: 'Tentar dupla' };
    return { a: 'roll', label: game.doubles > 0 ? 'Rolar de novo' : 'Rolar dados' };
  }
  if (game.phase === 'end' && game.again && !jail) return { a: 'end', label: 'Rolar de novo' };
  return null;
}
function renderMyTurn() {
  const action = centerAction(),
    p = currentPlayer(),
    mine = isMine(p) && game.phase !== 'over',
    shared = game.cfg.mode === 'local',
    button = $('#croll');
  $('#board').classList.toggle('mine', mine);
  $('#ccall').textContent = !action ? '' : shared ? `Vez de ${p.name}` : 'Sua vez!';
  button.hidden = !action;
  if (action) {
    button.dataset.a = action.a;
    button.textContent = action.label;
    if (focusActions && document.activeElement === document.body) button.focus({ preventScroll: true });
  }
  document.title = mine && !shared ? `Sua vez! ${PAGE_TITLE}` : PAGE_TITLE;
  callPlayer(mine && game.phase === 'roll');
}
function callPlayer(starting) {
  const turn = `${game.round}-${game.turn}`;
  if (!starting) {
    if (!isMine(currentPlayer())) calledTurn = '';
    return;
  }
  if (calledTurn === turn) return;
  calledTurn = turn;
  playSound('turn');
  vibrate([60, 50, 60]);
}
