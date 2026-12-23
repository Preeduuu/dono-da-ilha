// =====================================================================
// LEILÃO
// =====================================================================
function startAuction(i) {
  const max = {};
  for (const p of activePlayers()) if (p.isBot) max[p.id] = botMax(p, i);
  game.auc = { i, bid: 0, lead: null, end: Date.now() + 8000 * gameSpeed, max };
  game.phase = 'auction';
  log(`Leilão: ${TILES[i].n}`);
  render();
  if (NET.on ? myPlayer() && !myPlayer().bk : activePlayers().some((p) => !p.isBot)) openAuction();
  clearInterval(auctionTimer);
  auctionTimer = setInterval(aucTick, 100);
  for (const p of activePlayers()) if (p.isBot) botBid(p.id);
}
function botBid(id) {
  schedule(
    () => {
      const a = game.auc;
      if (!a) return;
      const p = game.players[id];
      if (a.lead !== id) {
        const inc = a.bid < 60 ? 10 : Math.random() < 0.3 ? 50 : 10,
          nb = a.bid + inc;
        if (nb <= a.max[id] && nb <= p.money) placeBid(id, inc);
      }
      if (game.auc) botBid(id);
    },
    650 + randomInt(1100),
  );
}
function placeBid(id, inc) {
  const a = game.auc;
  if (!a || game.phase !== 'auction') return;
  const p = game.players[id];
  if (p.bk || a.lead === id) return;
  const nb = a.bid + inc;
  if (nb > p.money) return;
  a.bid = nb;
  a.lead = id;
  a.end = Math.max(a.end, Date.now() + 4000 * gameSpeed);
  playSound('click');
  renderAuction();
  if (NET.role === 'host') netPush();
}
function aucTick() {
  const a = game && game.auc;
  if (!a) {
    clearInterval(auctionTimer);
    auctionTimer = null;
    return;
  }
  if (Date.now() >= a.end) return endAuction();
  const bar = $('#abar');
  if (bar) bar.style.width = Math.max(0, Math.min(100, (a.end - Date.now()) / (80 * gameSpeed))) + '%';
}
function endAuction() {
  clearInterval(auctionTimer);
  auctionTimer = null;
  const a = game.auc;
  game.auc = null;
  if (!a) return;
  if (a.lead != null) {
    const p = game.players[a.lead];
    p.money -= a.bid;
    game.props[a.i].o = p.id;
    statsOf(p.id).buy++;
    game.paid[a.i] = { p: p.id, v: a.bid, h: 'leilão' };
    log(`${nameTag(p)} arrematou ${TILES[a.i].n} por ${formatMoney(a.bid)}`);
    toast(`${escapeHtml(p.name)} arrematou ${TILES[a.i].n} por ${formatMoney(a.bid)}`, p);
    playSound('buy');
    if (!p.isBot && !(TILES[a.i].k === 'prop' && ownsSet(p.id, TILES[a.i].g)))
      burst('Arrematou!', `${TILES[a.i].n} por ${formatMoney(a.bid)}`, tileColor(a.i), true);
    checkSet(p.id, a.i);
  } else log(`Ninguém deu lance em ${TILES[a.i].n}`);
  if (modalKind === 'auction') closeModal(true);
  enterPhase('end');
}
