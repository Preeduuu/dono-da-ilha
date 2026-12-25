// =====================================================================
// ARRANQUE
// =====================================================================
function boot(data) {
  renderSoundIcon();
  applySkin(store.get(KEY_SKIN));
  loadLobby();
  $('#m-online').hidden = !hasRooms();
  $('#hint-claude').hidden = !window.claude;
  $('.pages').hidden = !!window.claude; // o artefato só abre a página do jogo
  if (lobby.mode === 'online' && !hasRooms()) lobby.mode = 'bots';
  renderLobby();
  renderTv();
  $('#ocode').value = store.get('donoIlha.lastCode') || '';
  renderReturn();
  readInvite();
  if (lobby.mode === 'online') warmUpRooms();
  if (data && data.save) resumeSaved(data.save);
}
/** A internet falhou no meio e o jogo veio pela metade: abre de novo, no máximo 3 vezes. */
function openAgain() {
  try {
    const tries = +sessionStorage.getItem('donoIlha.recarga') || 0;
    if (tries >= 3) return;
    sessionStorage.setItem('donoIlha.recarga', tries + 1);
    setTimeout(() => location.reload(), 600 * (tries + 1));
  } catch (e) {} // sem onde contar as tentativas, melhor não recarregar sem parar
}
function start() {
  // Quando o artefato é atualizado com a página aberta, a partida continua de onde estava.
  const hot = window.claude?.hot;
  hot?.snapshot?.(() => ({ save: game && game.phase !== 'over' ? lastSave : null }));
  if (hot?.ready) hot.ready(boot);
  else boot(hot?.data);
}
if (typeof renderTv === 'function') start();
else openAgain();
