// ----- Troca -----
let tradeDraft = null;
function tradable(i) {
  const t = TILES[i];
  return game.props[i].o != null && !(t.k === 'prop' && GROUP_TILES[t.g].some((j) => game.props[j].h > 0));
}
function tradeProposer() {
  if (NET.on) return myPlayer();
  if (game.cfg.mode === 'local') {
    const c = currentPlayer();
    return !c.isBot && !c.bk ? c : activePlayers().find((p) => !p.isBot);
  }
  return game.players.find((p) => !p.isBot && !p.bk);
}
function openTrade() {
  if (!game || game.phase === 'over') return;
  if (game.phase === 'auction' || game.auc) return ltoast('Espere o leilão acabar para negociar.');
  const me =
    tradeDraft && tradeDraft.from != null && game.cfg.mode === 'local' && !game.players[tradeDraft.from].bk
      ? game.players[tradeDraft.from]
      : tradeProposer();
  if (!me || me.bk) return ltoast(NET.spect ? 'Quem assiste não negocia.' : 'Você não está mais na partida.');
  const others = activePlayers().filter((p) => p !== me);
  if (!others.length) return ltoast('Não tem com quem negociar.');
  if (!tradeDraft || tradeDraft.from !== me.id || !others.some((p) => p.id === tradeDraft.to) || tradeDraft.rev)
    tradeDraft = { from: me.id, to: others[0].id, give: [], get: [], gm: 0, wm: 0, note: '' };
  tradeDraft.note = '';
  tradeDraft.counter = null;
  tradeDraft.tab = NET.on && offersTo(me.id).length ? 'in' : 'new';
  seeTip('trade');
  renderTrade();
}
function renderTrade() {
  const me = game.players[tradeDraft.from],
    th = game.players[tradeDraft.to];
  tradeDraft.give = tradeDraft.give.filter((i) => game.props[i].o === me.id && tradable(i));
  tradeDraft.get = tradeDraft.get.filter((i) => game.props[i].o === th.id && tradable(i));
  tradeDraft.gm = Math.min(tradeDraft.gm, Math.max(0, me.money));
  tradeDraft.wm = Math.min(tradeDraft.wm, Math.max(0, th.money));
  const li = (pid, arr, side) => {
    const o = ownedBy(pid);
    return o.length
      ? o
          .map(
            (i) =>
              `<button class="pi ${arr.includes(i) ? 'sel' : ''}" data-a="tTog" data-s="${side}" data-i="${i}" ${tradable(i) ? '' : 'disabled'}><span class="sq" style="--g:${TILES[i].k === 'prop' ? GROUPS[TILES[i].g].c : '#64748b'}"></span><span class="x">${escapeHtml(TILES[i].s || TILES[i].n)}${game.props[i].m ? ' (hip.)' : ''}<small style="display:block;color:var(--mut);font:700 10.5px Asap,sans-serif">${tradable(i) ? '' : 'tem casas no conjunto: venda antes · '}vale ${shortMoney(TILES[i].p)}${paidTxt(i) ? ' · ' + paidTxt(i).replace('pago ', 'pago ') : ''}</small></span></button>`,
          )
          .join('')
      : '<p style="font-size:13px">Nenhuma</p>';
  };
  const others = activePlayers().filter((p) => p !== me);
  const empty = !tradeDraft.give.length && !tradeDraft.get.length && tradeDraft.gm === tradeDraft.wm;
  const froms = game.cfg.mode === 'local' && !tradeDraft.rev ? activePlayers().filter((p) => !p.isBot) : [];
  const nIn = NET.on ? offersTo(me.id).length : 0;
  const tabs =
    NET.on && !tradeDraft.rev
      ? `<div class="seg" style="grid-template-columns:1fr 1fr 1fr;margin-bottom:8px"><button data-a="tTab" data-v="new" class="${tradeDraft.tab !== 'in' && tradeDraft.tab !== 'all' ? 'on' : ''}">Nova</button><button data-a="tTab" data-v="in" class="${tradeDraft.tab === 'in' ? 'on' : ''}">Recebidas${nIn ? ' (' + nIn + ')' : ''}</button><button data-a="tTab" data-v="all" class="${tradeDraft.tab === 'all' ? 'on' : ''}">Todas${(game.tq || []).length ? ' (' + game.tq.length + ')' : ''}</button></div>`
      : '';
  if (NET.on && (tradeDraft.tab === 'in' || tradeDraft.tab === 'all') && !tradeDraft.rev) {
    tradeDraft.inKey = JSON.stringify([game.tq, me.money]);
    return openModal(
      `<h3>Negociar</h3>${tabs}${inboxHTML(me)}<button class="btn ghost" data-a="close">Fechar</button>`,
      { kind: 'trade' },
    );
  }
  openModal(
    `<h3>${tradeDraft.rev ? `Contraproposta de ${escapeHtml(me.name)}` : 'Negociar'}</h3>${tabs}${froms.length > 1 ? `<div><span class="lbl">Quem propõe</span><div class="row" style="gap:6px">${froms.map((p) => `<button class="btn sm ${p.id === tradeDraft.from ? 'gold' : ''}" data-a="tFrom" data-id="${p.id}" style="flex:0 1 auto">${avatar(p, 20)}${escapeHtml(p.name)}</button>`).join('')}</div></div><span class="lbl">Com quem</span>` : ''}${tradeDraft.rev ? `<p>${escapeHtml(me.name)}, monte sua resposta para ${escapeHtml(th.name)}.</p>` : ''}
    <div class="row" style="gap:6px" ${tradeDraft.rev ? 'hidden' : ''}>${others.map((p) => `<button class="btn sm ${p.id === tradeDraft.to ? 'gold' : ''}" data-a="tTo" data-id="${p.id}" style="flex:0 1 auto">${avatar(p, 20)}${escapeHtml(p.name)}</button>`).join('')}</div>
    <div class="tcols"><div><h4>Você dá</h4><div class="plist">${li(me.id, tradeDraft.give, 'g')}</div></div><div><h4>Você pede de ${escapeHtml(th.name)}</h4><div class="plist">${li(th.id, tradeDraft.get, 'w')}</div></div></div>
    <div><span class="lbl">Dinheiro que você dá: <span class="mval" id="gmv">${formatMoney(tradeDraft.gm)}</span></span><input type="range" class="rng" id="rg-gm" min="0" max="${Math.max(0, me.money)}" step="10" value="${tradeDraft.gm}" ${me.money <= 0 ? 'disabled' : ''}></div>
    <div><span class="lbl">Dinheiro que você pede: <span class="mval" id="wmv">${formatMoney(tradeDraft.wm)}</span></span><input type="range" class="rng" id="rg-wm" min="0" max="${Math.max(0, th.money)}" step="10" value="${tradeDraft.wm}" ${th.money <= 0 ? 'disabled' : ''}></div>
    ${tradeDraft.note ? `<div class="note ${tradeDraft.noteOk ? 'ok' : 'bad'}" id="tnote">${tradeDraft.note}${tradeDraft.counter ? '<div class="row" style="margin-top:8px"><button class="btn ok sm" data-a="tCounter">Aceitar contraproposta</button><button class="btn sm" data-a="tEdit">Ajustar e reenviar</button></div>' : ''}</div>` : ''}
    <div class="row"><button class="btn" data-a="close">Cancelar</button><button class="btn ok" data-a="tSend" id="tsend" ${empty ? 'disabled' : ''}>Enviar proposta</button></div>`,
    { kind: 'trade' },
  );
}
// ---- caixa de propostas (online) ----
function offerProblem(q) {
  const a = game.players[q.from],
    b = game.players[q.to];
  if (!a || !b || a.bk || b.bk) return 'Um dos jogadores saiu.';
  if (q.give.some((i) => game.props[i].o !== a.id || !tradable(i)))
    return `${escapeHtml(a.name)} não tem mais tudo o que ofereceu.`;
  if (q.get.some((i) => game.props[i].o !== b.id || !tradable(i)))
    return `${escapeHtml(b.name)} não tem mais tudo o que foi pedido.`;
  if (q.gm > Math.max(0, a.money)) return `${escapeHtml(a.name)} não tem mais esse dinheiro.`;
  if (q.wm > Math.max(0, b.money)) return `${escapeHtml(b.name)} não tem esse dinheiro agora.`;
  return '';
}
function answerQueued(pid, n, kind) {
  const q = (game.tq || []).find((x) => x.n === n);
  if (!q) return;
  if (kind === 'can') {
    if (q.from !== pid) return;
    game.tq = game.tq.filter((x) => x !== q);
    toast(`${escapeHtml(game.players[pid].name)} cancelou a proposta`, game.players[pid]);
    return render();
  }
  if (q.to !== pid) return;
  const a = game.players[q.from],
    b = game.players[q.to];
  if (kind === 'rej') {
    game.tq = game.tq.filter((x) => x !== q);
    toast(`${escapeHtml(b.name)} recusou a proposta de ${escapeHtml(a.name)}`, b);
    playSound('bad');
    return render();
  }
  if (game.phase === 'auction' || game.auc || game.phase === 'over')
    return ltoast('Espere o leilão acabar para aceitar.');
  const bad = offerProblem(q);
  if (bad) {
    game.tq = game.tq.filter((x) => x !== q);
    toast('Proposta cancelada: ' + bad, b);
    return render();
  }
  game.tq = game.tq.filter((x) => x !== q);
  execTrade(a, b, q.give, q.get, q.gm, q.wm);
  toast(`${escapeHtml(b.name)} aceitou a proposta de ${escapeHtml(a.name)}!`, b);
  afterManage();
}
const offersTo = (pid) => (game.tq || []).filter((q) => q.to === pid);
const offersFrom = (pid) => (game.tq || []).filter((q) => q.from === pid);
function inboxHTML(me) {
  const l = (a) => a.map((i) => escapeHtml(TILES[i].s || TILES[i].n)).join(', ');
  const side = (arr, m) => [l(arr), m ? formatMoney(m) : ''].filter(Boolean).join(' + ') || 'nada';
  const inc = offersTo(me.id),
    out = offersFrom(me.id);
  const item = (q, recv) => {
    const o = game.players[recv ? q.from : q.to],
      bad = offerProblem(q);
    return `<div class="note" style="text-align:left"><div style="display:flex;align-items:center;gap:8px;margin-bottom:4px">${avatar(o, 22)}<b>${recv ? 'De ' : 'Para '}${escapeHtml(o.name)}</b></div>
      ${recv ? `Você recebe: <b>${side(q.give, q.gm)}</b><br>Você dá: <b>${side(q.get, q.wm)}</b>` : `Você dá: <b>${side(q.give, q.gm)}</b><br>Você recebe: <b>${side(q.get, q.wm)}</b>`}
      ${bad ? `<div style="color:var(--bad,#d6245c);font-weight:800;margin-top:4px">${bad}</div>` : ''}
      <div class="row" style="margin-top:8px;gap:6px">${recv ? `<button class="btn ok sm" data-a="tqAcc" data-n="${q.n}" ${bad ? 'disabled' : ''}>Aceitar</button><button class="btn gold sm" data-a="tqRen" data-n="${q.n}">Contraproposta</button><button class="btn bad sm" data-a="tqRej" data-n="${q.n}">Recusar</button>` : `<button class="btn sm" data-a="tqCan" data-n="${q.n}">Cancelar</button>`}</div></div>`;
  };
  if (tradeDraft && tradeDraft.tab === 'all') {
    const others = (game.tq || []).filter((q) => q.from !== me.id && q.to !== me.id);
    const oItem = (q) => {
      const a = game.players[q.from],
        b = game.players[q.to];
      return `<div class="note" style="text-align:left"><div style="display:flex;align-items:center;gap:6px;margin-bottom:4px">${avatar(a, 20)}<b>${escapeHtml(a.name)}</b> para ${avatar(b, 20)}<b>${escapeHtml(b.name)}</b></div>${escapeHtml(a.name)} dá: <b>${side(q.give, q.gm)}</b><br>${escapeHtml(a.name)} pede: <b>${side(q.get, q.wm)}</b></div>`;
    };
    return `<span class="lbl">Pra você</span>${inc.length ? inc.map((q) => item(q, true)).join('') : '<p style="color:var(--mut)">Nenhuma.</p>'}
      <span class="lbl">Que você mandou</span>${out.length ? out.map((q) => item(q, false)).join('') : '<p style="color:var(--mut)">Nenhuma.</p>'}
      <span class="lbl">Entre os outros jogadores</span>${others.length ? others.map(oItem).join('') : '<p style="color:var(--mut)">Nenhuma.</p>'}`;
  }
  return `${inc.length ? inc.map((q) => item(q, true)).join('') : '<p style="text-align:center;color:var(--mut)">Nenhuma proposta recebida.</p>'}
    ${out.length ? `<span class="lbl">Enviadas, esperando resposta</span>${out.map((q) => item(q, false)).join('')}` : ''}`;
}
function execTrade(a, b, give, get, gm, wm) {
  const net = gm - wm;
  for (const i of give)
    game.paid[i] = { p: b.id, v: !get.length && net < 0 ? Math.round(-net / give.length) : null, h: 'troca' };
  for (const i of get)
    game.paid[i] = { p: a.id, v: !give.length && net > 0 ? Math.round(net / get.length) : null, h: 'troca' };
  for (const i of give) game.props[i].o = b.id;
  for (const i of get) game.props[i].o = a.id;
  const done = new Set();
  for (const i of give)
    if (TILES[i].k === 'prop' && !done.has(TILES[i].g) && ownsSet(b.id, TILES[i].g)) {
      done.add(TILES[i].g);
      checkSet(b.id, i);
    }
  for (const i of get)
    if (TILES[i].k === 'prop' && !done.has(TILES[i].g) && ownsSet(a.id, TILES[i].g)) {
      done.add(TILES[i].g);
      checkSet(a.id, i);
    }
  a.money += wm - gm;
  b.money += gm - wm;
  log(`${nameTag(a)} e ${nameTag(b)} fecharam negócio`);
  playSound('buy');
}
/** Fecha a troca se ela ainda vale: dinheiro e cidades podem ter mudado desde a proposta. */
function closeDeal(deal) {
  const from = game.players[deal.from],
    to = game.players[deal.to],
    problem = offerProblem(deal);
  if (problem) toast(`A troca não vale mais. ${problem}`);
  else {
    execTrade(from, to, deal.give, deal.get, deal.gm, deal.wm);
    toast(`Negócio fechado com ${escapeHtml(to.name)}!`, to);
  }
  tradeDraft = null;
  closeModal(true);
  afterManage();
}
function counterOffer(bot, me, d) {
  const ok = (c) => botEval(bot, me, c.give, c.get, c.gm, c.wm).ok;
  let c = { give: [...d.give], get: [...d.get], gm: d.gm, wm: d.wm };
  while (c.wm > 0 && !ok(c)) c.wm = Math.max(0, c.wm - 10);
  if (ok(c)) return c;
  const cap = Math.max(0, me.money);
  for (let g = c.gm; g <= cap; g += 10) if (ok({ ...c, gm: g })) return { ...c, gm: g };
  const mine = ownedBy(me.id)
    .filter((i) => tradable(i) && !c.give.includes(i) && !c.get.includes(i))
    .sort((a, b) => TILES[a].p - TILES[b].p);
  for (const i of mine) {
    const cc = { ...c, give: [...c.give, i] };
    for (let g = d.gm; g <= cap; g += 10) if (ok({ ...cc, gm: g })) return { ...cc, gm: g };
  }
  return null;
}
const descTrade = (c) => {
  const l = (a) => a.map((i) => escapeHtml(TILES[i].s || TILES[i].n)).join(', ');
  return `Você dá: <b>${[l(c.give), c.gm ? formatMoney(c.gm) : ''].filter(Boolean).join(' + ') || 'nada'}</b><br>Você recebe: <b>${[l(c.get), c.wm ? formatMoney(c.wm) : ''].filter(Boolean).join(' + ') || 'nada'}</b>`;
};
function sendTrade() {
  const me = game.players[tradeDraft.from],
    th = game.players[tradeDraft.to],
    d = tradeDraft;
  if (game.phase === 'auction' || game.auc) {
    d.note = 'Espere o leilão acabar para negociar.';
    d.noteOk = false;
    if (isMine(me)) renderTrade();
    return;
  }
  const fail = (m) => {
    d.note = m;
    d.noteOk = false;
    d.counter = null;
    playSound('bad');
    if (!isMine(me)) {
      game.tr = { pid: me.id, n: Date.now(), note: m };
      netPush();
      return;
    }
    renderTrade();
  };
  if (!d.give.length && !d.get.length && d.gm === d.wm)
    return fail('A proposta não muda nada. Escolha uma cidade ou valores diferentes.');
  if (d.gm > Math.max(0, me.money)) return fail('Você não tem esse dinheiro para oferecer.');
  if (d.wm > th.money) return fail(`${escapeHtml(th.name)} não tem esse dinheiro.`);
  const problem = offerProblem(d);
  if (problem) return fail(problem);
  if (th.isBot) {
    const ev = botEval(th, me, d.give, d.get, d.gm, d.wm);
    if (ev.ok) {
      execTrade(me, th, d.give, d.get, d.gm, d.wm);
      toast(`${escapeHtml(th.name)} aceitou a troca!`, th);
      if (isMine(me)) {
        tradeDraft = null;
        closeModal(true);
      } else {
        game.tr = { pid: me.id, n: Date.now(), note: `${escapeHtml(th.name)} aceitou!`, ok: 1 };
      }
      afterManage();
    } else {
      d.noteOk = false;
      d.counter = counterOffer(th, me, d);
      d.note = d.counter
        ? `${escapeHtml(th.name)} recusou, mas fez uma contraproposta:<br>${descTrade(d.counter)}`
        : `${escapeHtml(th.name)} recusou e não tem contraproposta.`;
      playSound('bad');
      if (!isMine(me)) {
        game.tr = { pid: me.id, n: Date.now(), note: d.note, counter: d.counter };
        netPush();
        return;
      }
      renderTrade();
    }
  } else if (NET.on) {
    game.tq = (game.tq || []).filter((q) => q.n !== d.rep);
    const mine = game.tq.filter((q) => q.from === me.id);
    if (mine.length >= 3) game.tq = game.tq.filter((q) => q !== mine[0]);
    game.tqn = (game.tqn || 0) + 1;
    game.tq.push({ n: game.tqn, from: me.id, to: th.id, give: [...d.give], get: [...d.get], gm: d.gm, wm: d.wm });
    if (game.tq.length > 8) game.tq.shift();
    if (isMine(me)) {
      tradeDraft = null;
      closeModal(true);
    }
    toast(`${escapeHtml(me.name)} mandou uma proposta para ${escapeHtml(th.name)}`, me);
    netPush();
    render();
  } else {
    applyRotation(th, true);
    const sum = (arr) => arr.map((i) => escapeHtml(TILES[i].n)).join(', ');
    openModal(
      `<h3>Passe o aparelho para ${escapeHtml(th.name)}</h3>
      <div class="note"><b>${escapeHtml(me.name)}</b> oferece: ${[sum(d.give), d.gm ? formatMoney(d.gm) : ''].filter(Boolean).join(' + ') || 'nada'}</div>
      <div class="note"><b>Em troca de:</b> ${[sum(d.get), d.wm ? formatMoney(d.wm) : ''].filter(Boolean).join(' + ') || 'nada'}</div>
      <div class="row"><button class="btn ok" data-a="tAccept">${escapeHtml(th.name)} aceita</button><button class="btn gold" data-a="tRenego">Contraproposta</button><button class="btn bad" data-a="tReject">Recusar</button></div>`,
      { lock: true, kind: 'tconf' },
    );
  }
}
