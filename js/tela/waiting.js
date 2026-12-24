// =====================================================================
// ENQUANTO ESPERA: o que a pessoa da vez está fazendo e, no lugar dos
//    botões, dois quadros com o que interessa a quem está olhando.
// =====================================================================
/** O dono deste aparelho, ou null se ele só assiste. */
function watcher() {
  if (NET.on) return myPlayer() || null;
  if (game.cfg.mode === 'bots') return game.players.find((p) => !p.isBot) || null;
  return currentPlayer().isBot ? null : currentPlayer();
}
/** O que o jogador da vez está fazendo agora, em uma frase. */
function whatIsHappening(p) {
  const name = `<b>${escapeHtml(p.name)}</b>`;
  switch (game.phase) {
    case 'roll':
      return p.jail ? `${name} tenta sair da Prisão.` : `${name} vai rolar os dados.`;
    case 'action':
      return `${name} pensa se compra <b>${TILES[p.pos].s || TILES[p.pos].n}</b>.`;
    case 'debt':
      return `${name} precisa levantar ${formatMoney(-p.money)}.`;
    case 'auction':
      return 'Leilão em andamento…';
    case 'end':
      return game.again && !p.jail ? `${name} tirou dupla e joga de novo.` : `${name} está terminando a vez.`;
  }
  return `Vez de ${name}.`;
}
const goalTile = (action, label, text) =>
  `<button class="goal" ${action}><small>${label}</small><b>${text}</b></button>`;
function missionGoal(p) {
  if (!canSeeMission(p)) return '';
  const { i, a, b } = game.miss[p.id],
    progress = MISSIONS[i].pg(p, a, b).replace(/ de .*/, ''); // o alvo já está no texto da missão
  return goalTile(
    `data-a="player" data-id="${p.id}"`,
    `Missão${progress ? `: ${progress}` : ' secreta'}`,
    missionText(p),
  );
}
/** O conjunto mais caro em que só falta uma cidade. */
function lastMissing(p) {
  const missing = GROUPS.map((_, g) => GROUP_TILES[g].filter((i) => game.props[i].o !== p.id));
  return missing.findLast((cities, g) => cities.length === 1 && GROUP_TILES[g].length > 1)?.[0];
}
function missingGoal(p) {
  const i = lastMissing(p);
  if (i == null) return '';
  const owner = game.players[game.props[i].o],
    name = TILES[i].s || TILES[i].n;
  return owner
    ? goalTile(`data-a="askFor" data-i="${i}"`, 'Falta uma: negocie', `${name}, de ${escapeHtml(owner.name)}`)
    : goalTile(`data-a="tile" data-i="${i}"`, 'Falta só uma', `${name}, à venda`);
}
function rankGoal(p) {
  const ranking = activePlayers().sort((a, b) => netWorth(b) - netWorth(a)),
    place = ranking.indexOf(p),
    rival = ranking[place ? place - 1 : 1];
  if (!rival) return '';
  const gap = formatMoney(Math.abs(netWorth(rival) - netWorth(p)));
  const text = place ? `${gap} atrás de ${escapeHtml(rival.name)}` : `${gap} à frente de ${escapeHtml(rival.name)}`;
  return goalTile(`data-a="player" data-id="${p.id}"`, `Você está em ${place + 1}º`, text);
}
/** Os dois quadros mais úteis no momento. */
function goalsHTML() {
  const p = watcher();
  if (!p || p.bk || tutorial) return '';
  const tiles = [missionGoal(p), missingGoal(p), rankGoal(p)].filter(Boolean).slice(0, 2);
  return tiles.length ? `<div class="goals">${tiles.join('')}</div>` : '';
}
