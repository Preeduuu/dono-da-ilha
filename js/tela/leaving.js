// =====================================================================
// SAIR SEM QUERER: o botão voltar do celular e fechar a aba
// =====================================================================
const matchRunning = () => !!game && game.phase !== 'over';
/** Põe um passo a mais no histórico: o primeiro "voltar" cai aqui, não fora do jogo. */
function holdBack() {
  try {
    if (!history.state?.match) history.pushState({ match: 1 }, '');
  } catch (e) {} // página aberta como arquivo ou dentro de outra
}
function releaseBack() {
  try {
    if (history.state?.match) history.back();
  } catch (e) {}
}
addEventListener('popstate', () => {
  if (!matchRunning()) return;
  holdBack();
  if (modalLock) return; // carta, leilão e proposta esperam resposta
  if (!$('#ov').hidden) closeModal();
  else if (NET.on) ACTIONS.quitAsk();
  else menuModal();
});
addEventListener('beforeunload', (e) => {
  if (NET.on && NET.started && matchRunning()) e.preventDefault();
});
