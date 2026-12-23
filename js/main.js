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
  $('#ocode').value = store.get('donoIlha.lastCode') || '';
  $('#btn-resume').hidden = !store.get(KEY_SAVE);
  readInvite();
  if (lobby.mode === 'online') warmUpRooms();
  if (data && data.save) resumeSaved(data.save);
}
// Quando o artefato é atualizado com a página aberta, a partida continua de onde estava.
const hot = window.claude?.hot;
hot?.snapshot?.(() => ({ save: game && game.phase !== 'over' ? lastSave : null }));
if (hot?.ready) hot.ready(boot);
else boot(hot?.data);
