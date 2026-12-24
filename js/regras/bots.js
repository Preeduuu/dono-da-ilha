// =====================================================================
// BOTS
// =====================================================================
/** Nível do bot. O da partida vale para todos; "p.lvl" só existe na medição de equilíbrio. */
const isSmart = (p) => (p.lvl || game.cfg.lvl) === 'hard';
function scheduleBot() {
  clearTimeout(botTimer);
  botTimer = null;
  if (!game || game.phase === 'over') return;
  const p = currentPlayer();
  if (!p.isBot || !STABLE.has(game.phase)) return;
  const g = matchId;
  botTimer = setTimeout(
    () => {
      botTimer = null;
      if (g === matchId && game) botStep();
    },
    (game.phase === 'roll' ? 480 : 420) * speedFactor(),
  );
}
function botStep() {
  const p = currentPlayer();
  if (!p.isBot) return;
  switch (game.phase) {
    case 'roll':
      botManage(p);
      if (botTradeBots(p)) {
        botManage(p);
        render();
      }
      if (botPropose(p)) return;
      if (p.jail) {
        if (p.free.length) useFree();
        else if (p.money >= 50 + (isSmart(p) ? 150 : 250) && (game.round < 25 || losesRentInJail(p))) payBail();
      }
      return roll();
    case 'action':
      return botWants(p, p.pos) ? buy() : passBuy();
    case 'end': {
      if (canFerry(p)) {
        const escape = botEscape(p);
        if (escape != null) return takeFerry(escape);
      }
      if (canTakeOver(p)) {
        const i = p.pos,
          v = TILES[i].p * 2;
        const worthIt = p.money - v >= reserve(p) + 60 && wantsTakeover(p, i);
        const urgent = completes(p.id, i) || (isSmart(p) && blocks(p.id, i));
        if (p.money - v >= 20 && (urgent || worthIt)) takeOver();
      }
      botManage(p);
      render();
      return endTurn();
    }
    case 'debt':
      botRaise(p);
      if (settleIfCovered(p)) return enterPhase('end');
      return bankrupt(p);
  }
}
/** No fim do jogo a cadeia protege, mas não para quem deixa de receber das próprias casas. */
const losesRentInJail = (p) => game.cfg.jail && houseCount(p) > 0;
/** Tomar custa o dobro: o Esperto só toma onde já tem cidade da cor; o Tranquilo decide no impulso. */
const wantsTakeover = (p, i) =>
  isSmart(p) ? GROUP_TILES[TILES[i].g].some((j) => game.props[j].o === p.id) : Math.random() < 0.65;
/** Quem viaja não compra: o bot só embarca para fugir de um aluguel caro logo à frente. */
function botEscape(p) {
  const cost = ferryCost(p);
  const free = STATIONS.filter((i) => i !== p.pos && [null, p.id].includes(game.props[i].o)).sort(
    (a, b) => worstRentAhead(p, a) - worstRentAhead(p, b),
  );
  if (!free.length || p.money - cost < reserve(p)) return null;
  return worstRentAhead(p, free[0]) + cost + 40 < worstRentAhead(p) ? free[0] : null;
}
/** Maior aluguel que o jogador pode pagar no próximo lance. */
function worstRentAhead(p, from = p.pos) {
  let worst = 0;
  for (let step = 2; step <= 12; step++) {
    const i = (from + step) % boardSize,
      o = isOwn(i) ? game.props[i].o : null;
    if (o != null && o !== p.id) worst = Math.max(worst, rentOf(i, 7));
  }
  return worst;
}
/** Dinheiro que o bot guarda. O Esperto olha o perigo à frente; o Tranquilo guarda sempre o mesmo. */
const reserve = (p) => (isSmart(p) ? Math.max(40, Math.min(300, worstRentAhead(p) * 0.5)) : 170);
function completes(pid, i) {
  const t = TILES[i];
  return t.k === 'prop' && GROUP_TILES[t.g].every((j) => j === i || game.props[j].o === pid);
}
function blocks(pid, i) {
  const t = TILES[i];
  if (t.k !== 'prop') return false;
  return game.players.some(
    (q) => q.id !== pid && !q.bk && GROUP_TILES[t.g].every((j) => j === i || game.props[j].o === q.id),
  );
}
function botWants(p, i) {
  const t = TILES[i];
  if (p.money < t.p) return false;
  const after = p.money - t.p;
  if (completes(p.id, i) || blocks(p.id, i)) return after >= 20;
  if (isSmart(p) && game.round < 10) return after >= 20;
  return after >= reserve(p) - (game.round < 6 ? 80 : 0);
}
function botManage(p) {
  for (const i of ownedBy(p.id)) if (game.props[i].m && p.money - redeemCost(i) >= 380) redeemCity(p.id, i);
  for (let k = 0; k < boardSize; k++) {
    const o = ownedBy(p.id).filter(
      (i) => canBuild(p.id, i) && p.money - houseCost(i) >= reserve(p) + (isSmart(p) ? 0 : 60),
    );
    if (!o.length) break;
    // o Esperto põe a casa onde cada real gasto rende mais aluguel
    const gain = (i) => (TILES[i].r[game.props[i].h + 1] - TILES[i].r[game.props[i].h]) / houseCost(i);
    if (isSmart(p)) o.sort((a, b) => gain(b) - gain(a));
    else o.sort((a, b) => game.props[a].h - game.props[b].h || TILES[b].p - TILES[a].p);
    buildHouse(p.id, o[0]);
  }
}
function botRaise(p) {
  for (let k = 0; k < 120 && p.money < 0; k++) {
    const s = ownedBy(p.id).filter((i) => canSellHouse(p.id, i));
    if (s.length) {
      s.sort((a, b) => houseCost(b) - houseCost(a));
      sellHouse(p.id, s[0]);
      continue;
    }
    const m = ownedBy(p.id).filter((i) => canMortgage(p.id, i));
    if (m.length) {
      m.sort((a, b) => {
        const sa = TILES[a].k === 'prop' && ownsSet(p.id, TILES[a].g) ? 1 : 0,
          sb = TILES[b].k === 'prop' && ownsSet(p.id, TILES[b].g) ? 1 : 0;
        return sa - sb || TILES[a].p - TILES[b].p;
      });
      mortgageCity(p.id, m[0]);
      continue;
    }
    const sc = ownedBy(p.id).filter((i) => canSellCity(p.id, i));
    if (sc.length) {
      sc.sort((a, b) => bankValue(a) - bankValue(b));
      sellCity(p.id, sc[0]);
      continue;
    }
    break;
  }
}
function botMax(p, i) {
  const t = TILES[i];
  let v = t.p * (isSmart(p) ? 1 : 0.85) * (0.85 + Math.random() * 0.3);
  if (completes(p.id, i)) v *= 1.7;
  else if (blocks(p.id, i)) v *= 1.3;
  return Math.max(0, Math.min(Math.round(v), p.money - (isSmart(p) ? 30 : 60)));
}
// Avalia uma troca do ponto de vista do bot. give = o que o bot recebe; get = o que o bot entrega
function setBonus(pid, own) {
  let b = 0;
  for (let g = 0; g < 8; g++) {
    const ts = GROUP_TILES[g],
      c = ts.filter((i) => own[i] === pid).length,
      v = ts.reduce((s, i) => s + TILES[i].p, 0);
    if (c === ts.length) b += v * 0.75;
    else if (c === ts.length - 1 && c > 0) b += v * 0.12;
  }
  const a = STATIONS.filter((i) => own[i] === pid).length;
  b += [0, 0, 40, 120, 260][a];
  return b;
}
function botEval(bot, other, recv, give, cashIn, cashOut, pen = 1.25) {
  if (cashOut > bot.money || cashIn > other.money) return { ok: false, need: 0, why: 'dinheiro' };
  const before = {},
    after = {};
  for (const i of OWNABLE) {
    before[i] = after[i] = game.props[i].o;
  }
  for (const i of recv) after[i] = bot.id;
  for (const i of give) after[i] = other.id;
  const val = (i) => (game.props[i].m ? TILES[i].p * 0.45 : TILES[i].p);
  let sc = recv.reduce((s, i) => s + val(i), 0) - give.reduce((s, i) => s + val(i), 0) + cashIn - cashOut;
  sc += setBonus(bot.id, after) - setBonus(bot.id, before);
  sc -= pen * (setBonus(other.id, after) - setBonus(other.id, before));
  if (bot.money - cashOut + cashIn < 40) sc -= 60;
  const need = isSmart(bot) ? 30 : 8;
  return { ok: sc >= need, need: Math.ceil((need - sc) / 10) * 10 };
}
// Bot tenta fechar conjunto comprando ou trocando com outro bot
function botTradeBots(p) {
  if (!isSmart(p) && Math.random() > 0.35) return false;
  for (let g = 0; g < 8; g++) {
    const ts = GROUP_TILES[g];
    if (ts.filter((i) => game.props[i].o === p.id).length !== ts.length - 1) continue;
    const miss = ts.find((i) => game.props[i].o !== p.id),
      oid = game.props[miss].o;
    if (oid == null) continue;
    const o = game.players[oid];
    if (!o.isBot || o.bk || ts.some((i) => game.props[i].h > 0)) continue;
    const key = p.id + '-' + miss;
    if ((game.asked[key] ?? -99) > game.round - 5) continue;
    game.asked[key] = game.round;
    // 1) troca: uma cidade minha que ajuda o conjunto dele
    const swaps = ownedBy(p.id).filter(
      (j) =>
        tradable(j) &&
        TILES[j].k === 'prop' &&
        TILES[j].g !== g &&
        GROUP_TILES[TILES[j].g].filter((x) => game.props[x].o === o.id).length >= GROUP_TILES[TILES[j].g].length - 1,
    );
    for (const j of swaps)
      for (const m of [0, 0.3, 0.6]) {
        const cash = Math.round((TILES[miss].p * m) / 10) * 10;
        if (p.money - cash < 120) continue;
        if (botEval(o, p, [j], [miss], cash, 0, 0.8).ok) {
          execTrade(p, o, [j], [miss], cash, 0);
          log(`${nameTag(p)} trocou ${TILES[j].n} por ${TILES[miss].n} com ${nameTag(o)}`);
          toast(`${escapeHtml(p.name)} e ${escapeHtml(o.name)} trocaram cidades`, p);
          return true;
        }
      }
    // 2) compra em dinheiro
    for (const m of [1.4, 1.8, 2.3]) {
      const cash = Math.round((TILES[miss].p * m) / 10) * 10;
      if (p.money - cash < 120) break;
      if (botEval(o, p, [], [miss], cash, 0, 0.45).ok) {
        execTrade(p, o, [], [miss], cash, 0);
        log(`${nameTag(p)} comprou ${TILES[miss].n} de ${nameTag(o)} por ${formatMoney(cash)}`);
        toast(`${escapeHtml(p.name)} comprou ${TILES[miss].n} de ${escapeHtml(o.name)}`, p);
        return true;
      }
    }
  }
  return false;
}
function botPropose(p) {
  if (game.cfg.mode !== 'bots' || Math.random() > 0.4) return false;
  for (let g = 0; g < 8; g++) {
    const ts = GROUP_TILES[g];
    if (ts.filter((i) => game.props[i].o === p.id).length !== ts.length - 1) continue;
    const miss = ts.find((i) => game.props[i].o !== p.id),
      oid = game.props[miss].o;
    if (oid == null) continue;
    const o = game.players[oid];
    if (o.isBot || o.bk || ts.some((i) => game.props[i].h > 0)) continue;
    const key = p.id + '-' + miss;
    if ((game.asked[key] ?? -99) > game.round - 6) continue;
    const cash = Math.round((TILES[miss].p * (1.4 + Math.random() * 0.5)) / 10) * 10;
    if (p.money - cash < 150) continue;
    let max = cash;
    for (let c = cash + 10; c <= p.money - 100; c += 10) {
      if (botEval(p, o, [miss], [], 0, c).ok) max = c;
      else break;
    }
    game.asked[key] = game.round;
    game.offer = { from: p.id, to: oid, i: miss, cash, max, round: 0 };
    game.phase = 'offer';
    render();
    if (isMine(o))
      openModal(
        `<div class="ph" style="--g:${GROUPS[TILES[miss].g].c}"><small>Proposta de ${escapeHtml(p.name)}</small><h3 class="f">${TILES[miss].n}</h3></div>
      <p style="text-align:center;color:var(--ink);font-size:16px">${escapeHtml(p.name)} quer comprar <b>${TILES[miss].n}</b> por <b style="color:var(--money)">${formatMoney(cash)}</b>.<br><span style="color:var(--mut);font-size:14px">Vale ${formatMoney(TILES[miss].p)}. Com ela, ${escapeHtml(p.name)} fecha o conjunto ${GROUPS[TILES[miss].g].n}.</span></p>
      <div class="row"><button class="btn ok" data-a="offerYes">Aceitar ${formatMoney(cash)}</button><button class="btn gold" data-a="offerAsk">Pedir mais</button><button class="btn" data-a="offerNo">Recusar</button></div>`,
        { lock: true },
      );
    playSound('card');
    return true;
  }
  return false;
}
function offerAsk() {
  const o = game.offer;
  if (!o) return;
  const b = game.players[o.from],
    hi = Math.max(o.cash + 10, Math.min(b.money, o.cash * 3));
  o.ask = Math.min(hi, Math.round((o.cash * 1.3) / 10) * 10);
  openModal(
    `<h3>Quanto você quer por ${TILES[o.i].n}?</h3><p>${escapeHtml(b.name)} ofereceu ${formatMoney(o.cash)}. Vale ${formatMoney(TILES[o.i].p)}${paidTxt(o.i) ? ', você ' + paidTxt(o.i).replace('pago', 'pagou') : ''}.</p>
    <div><span class="lbl">Seu pedido: <span class="mval" id="askv">${formatMoney(o.ask)}</span></span><input type="range" class="rng" id="rg-ask" min="${o.cash + 10}" max="${hi}" step="10" value="${o.ask}"></div>
    <div class="row"><button class="btn gold" data-a="offerSend">Enviar pedido</button><button class="btn" data-a="offerNo">Desistir</button></div>`,
    { lock: true },
  );
}
function offerSend() {
  const o = game.offer;
  if (!o) return;
  const b = game.players[o.from];
  o.round++;
  if (o.ask <= o.max && b.money >= o.ask) {
    o.cash = o.ask;
    playSound('coin');
    return answerOffer(true);
  }
  playSound('bad');
  if (o.max > o.cash && o.round < 2) {
    o.cash = o.max;
    if (!isMine(game.players[o.to])) {
      o.final = 1;
      netPush();
      return;
    }
    openModal(
      `<h3>${escapeHtml(b.name)} achou caro</h3><p style="color:var(--ink)">Última oferta: <b style="color:var(--money)">${formatMoney(o.max)}</b> por ${TILES[o.i].n}.</p><div class="row"><button class="btn ok" data-a="offerYes">Aceitar ${formatMoney(o.max)}</button><button class="btn" data-a="offerNo">Recusar</button></div>`,
      { lock: true },
    );
  } else {
    toast(`${escapeHtml(b.name)} não quis pagar isso`, b);
    answerOffer(false);
  }
}
function answerOffer(yes) {
  const o = game.offer;
  if (!o || game.phase !== 'offer') return;
  game.offer = null;
  if (isMine(game.players[o.to])) closeModal(true);
  const b = game.players[o.from],
    h = game.players[o.to];
  if (yes && game.props[o.i].o === h.id && b.money >= o.cash) {
    b.money -= o.cash;
    h.money += o.cash;
    game.props[o.i].o = b.id;
    game.paid[o.i] = { p: b.id, v: o.cash, h: 'negociação' };
    log(`${nameTag(h)} vendeu ${TILES[o.i].n} para ${nameTag(b)} por ${formatMoney(o.cash)}`);
    playSound('buy');
  } else log(`${nameTag(h)} recusou a proposta de ${nameTag(b)}`);
  enterPhase('roll');
}
