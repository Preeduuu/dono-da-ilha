// =====================================================================
// GRITOS: frases prontas que saem do peão. Servem para quem espera a vez,
//    para quem já faliu e para os bots. Só o número da frase vai pela rede.
// =====================================================================
const SHOUTS = [
  'Égua!',
  'Vixe Maria…',
  'Paga o que me deve!',
  'Tá pávulo, né?',
  'Bora logo, criatura!',
  'Essa cidade é minha',
  'Chora não',
  'Me vende essa aí',
  'Só de boa',
  'Agora lascou',
];
const SHOUT_WAIT_MS = 2500;
/** O que os bots dizem em cada situação. */
const BOT_SHOUTS = { paid: [5, 6, 8], broke: [1, 9], rich: [2, 3] };
const lastShoutAt = {};

/** Quem fala por este aparelho: no online, o dono dele; senão, quem está na vez ou o único humano. */
function speaker() {
  if (NET.on) return myPlayer();
  const humans = game.players.filter((p) => !p.isBot);
  return humans.length > 1 && !currentPlayer().isBot ? currentPlayer() : humans[0];
}
function shoutModal() {
  if (!speaker()) return;
  openModal(
    `<h3>Falar pra mesa</h3><div class="shouts">${SHOUTS.map((text, k) => `<button data-a="shout" data-v="${k}">${text}</button>`).join('')}</div>`,
    { kind: 'shouts' },
  );
}
/** Mostra o balão e, no anfitrião, avisa os outros aparelhos. Devolve false se for cedo demais. */
function shout(pid, index) {
  const player = game?.players[pid];
  if (!player || !SHOUTS[index]) return false;
  const now = Date.now();
  if (now - (lastShoutAt[pid] || 0) < SHOUT_WAIT_MS) return false;
  lastShoutAt[pid] = now;
  if (NET.role === 'host') {
    netFx({ k: 'r', p: pid, v: index });
    netPush();
  }
  showShout(player, SHOUTS[index]);
  return true;
}
/** O peão pode estar fora da tela (falido, ou com o tabuleiro aproximado em outro canto). */
function tokenInView(player) {
  const token = player.bk ? null : $(`#tok [data-p="${player.id}"]`);
  if (!token) return null;
  const at = token.getBoundingClientRect(),
    area = $('#barea').getBoundingClientRect();
  return at.top >= area.top && at.bottom <= area.bottom && at.left >= area.left && at.right <= area.right
    ? token
    : null;
}
function showShout(player, text) {
  const anchor = tokenInView(player) || $(`#chips [data-id="${player.id}"]`);
  const box = anchor?.getBoundingClientRect();
  if (!box?.width) return;
  const balloon = document.createElement('div');
  balloon.className = 'balloon';
  balloon.style.setProperty('--c', player.color);
  balloon.innerHTML = `${avatar(player, 24)}<span>${escapeHtml(text)}</span>`;
  $('#balloons').appendChild(balloon);
  const half = balloon.offsetWidth / 2 + 6,
    middle = box.left + box.width / 2;
  balloon.style.left = `${Math.min(innerWidth - half, Math.max(half, middle))}px`;
  balloon.style.top = `${Math.max(balloon.offsetHeight + 12, box.top)}px`;
  playSound('shout');
  setTimeout(() => balloon.remove(), 2600);
}
/** De vez em quando o bot comenta o que acabou de acontecer com ele. */
function botComment(player, mood) {
  if (!player.isBot || player.bk || randomInt(5) > 1) return;
  const options = BOT_SHOUTS[mood];
  schedule(() => shout(player.id, options[randomInt(options.length)]), 500);
}
