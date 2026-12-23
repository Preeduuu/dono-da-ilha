// =====================================================================
// CARTAS DE MARÉ E DE ARRAIAL
// =====================================================================
let pendingCard = null;
function drawCard(p, deck, done) {
  const d = game.decks[deck],
    id = d.shift(),
    c0 = CARDS[deck][id];
  const c = {
    ...c0,
    d:
      c0.d ||
      (c0.k === 'near'
        ? game.cfg.map === 'ma'
          ? 'Avance até a radiola mais próxima.'
          : 'Avance até o aeroporto mais próximo.'
        : `Avance até ${TILES[boardIndex(c0.to)].n}. Se passar pelo Início, receba R$ 200.`),
  };
  if (c.k !== 'free') d.push(id);
  log(`${nameTag(p)} tirou ${deck === 's' ? 'Maré' : 'Arraial'}: ${c.t}`);
  playSound('card');
  if (!p.isBot && NET.on && !isMine(p)) {
    const f0 = () => applyCard(p, c, deck, id, done);
    pendingCard = f0;
    game.ui = { k: 'card', pid: p.id, deck, t: c.t, d: c.d };
    toast(`${escapeHtml(p.name)}: ${c.t}`, p);
    schedule(() => {
      if (pendingCard === f0) {
        if (game.ui && game.ui.k === 'card') game.ui = null;
        pendingCard = null;
        f0();
      }
    }, 2600);
  } else if (!p.isBot) {
    pendingCard = () => applyCard(p, c, deck, id, done);
    openModal(
      `<div class="cardv" style="--cc:${deck === 's' ? '#8fd3ff' : '#ffc2d6'}"><small>${deck === 's' ? 'Carta de Maré' : 'Carta de Arraial'}</small><h3 class="f">${c.t}</h3><p>${c.d}</p></div><button class="btn gold" data-a="cardOk">Ok</button>`,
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
