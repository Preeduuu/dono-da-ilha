// =====================================================================
// CARTAS DOS DOIS BARALHOS
// =====================================================================
let pendingCard = null;
function drawCard(p, deck, done) {
  const d = game.decks[deck],
    id = d.shift(),
    c = { ...CARDS[deck][id], ...cardText(deck, id) };
  if (c.k !== 'free') d.push(id);
  log(`${nameTag(p)} tirou ${currentMap().decks[deck]}: ${c.t}`);
  playSound('card');
  if (!p.isBot && NET.on && !isMine(p)) {
    pendingCard = () => applyCard(p, c, deck, id, done); // só anda quando a pessoa confirmar no aparelho dela
    game.ui = { k: 'card', pid: p.id, deck, t: c.t, d: c.d };
    toast(`${escapeHtml(p.name)}: ${c.t}`, p);
    netPush(); // sem isto a carta não chega ao aparelho de quem tirou
  } else if (!p.isBot) {
    pendingCard = () => applyCard(p, c, deck, id, done);
    openModal(
      `<div class="cardv" style="--cc:${deck === 's' ? '#8fd3ff' : '#ffc2d6'}"><small>${currentMap().decks[deck]}</small><h3 class="f">${c.t}</h3><p>${c.d}</p></div><button class="btn gold" data-a="cardOk">Ok</button>`,
      { lock: true },
    );
  } else {
    toast(`${escapeHtml(p.name)}: ${c.t} — ${c.d}`, p);
    schedule(() => applyCard(p, c, deck, id, done), 900);
  }
}
function applyCard(p, c, deck, id, done) {
  const land = () => landOn(p, done);
  switch (c.k) {
    case 'money':
      if (c.v > 0) {
        p.money += c.v;
        playSound('coin');
      } else charge(p, -c.v, null);
      return done();
    case 'goto':
      return walk(p, (boardIndex(c.to) - p.pos + boardSize) % boardSize, 1, land);
    case 'back':
      return walk(p, c.v, -1, land);
    case 'jail':
      sendToJail(p);
      return done();
    case 'near': {
      let j = p.pos,
        n = 0;
      do {
        j = (j + 1) % boardSize;
        n++;
      } while (!STATIONS.includes(j));
      return walk(p, n, 1, land);
    }
    case 'each':
      for (const q of activePlayers()) if (q !== p) charge(p, c.v, q.id);
      return done();
    case 'collect':
      for (const q of activePlayers())
        if (q !== p) {
          const x = Math.min(c.v, Math.max(0, q.money));
          q.money -= x;
          p.money += x;
        }
      playSound('coin');
      return done();
    case 'repair': {
      let h = 0,
        H = 0;
      for (const i of ownedBy(p.id)) {
        const x = game.props[i].h;
        if (x === 5) H++;
        else h += x;
      }
      const v = h * c.h + H * c.H;
      if (v > 0) {
        charge(p, v, null);
        log(`${nameTag(p)} pagou ${formatMoney(v)} de reforma`);
      }
      return done();
    }
    case 'free':
      p.free.push({ d: deck, id });
      return done();
  }
  done();
}
