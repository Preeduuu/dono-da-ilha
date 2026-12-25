// =====================================================================
// PAINEL: JOGADORES, AÇÕES DA VEZ E DICAS
// =====================================================================
const lastMoney = {};
const countOf = (n, one, many = one + 's') => `${n} ${n === 1 ? one : many}`;
function renderChips() {
  const box = $('#chips');
  box.style.setProperty('--n', game.players.length);
  $('#panel').classList.toggle('many', game.players.length > 5);
  const chips = game.players
    .map(
      (p) =>
        `<button class="chip ${p === currentPlayer() && game.phase !== 'over' ? 'cur' : ''} ${p.bk ? 'bk' : ''}" style="--pc:${p.color}" data-a="player" data-id="${p.id}">${avatar(p)}<span class="ci"><span class="cn">${escapeHtml(p.isBot ? p.name.replace(/^Bot /, '') : p.name)}<span class="tag">${p.left ? 'saiu' : p.bk ? 'faliu' : isAway(p) ? 'fora' : p.jail ? currentMap().words.jailed : ''}</span></span><span class="cm ${p.money < 0 ? 'neg' : ''}">${formatMoney(p.money).replace('R$ ', 'R$')}</span><span class="cown">${countOf(ownedBy(p.id).length, currentMap().words.place)}</span>${tvMode() ? setsHTML(p) : ''}</span></button>`,
    )
    .join('');
  setHTML(box, chips);
  const up = [],
    dn = [];
  for (const p of game.players) {
    const prev = lastMoney[p.id];
    lastMoney[p.id] = p.money;
    if (prev == null || prev === p.money) continue;
    (p.money > prev ? up : dn).push([p.id, Math.abs(p.money - prev)]);
    const chip = box.querySelector(`[data-id="${p.id}"]`),
      d = p.money - prev,
      f = document.createElement('span');
    f.className = 'fl ' + (d > 0 ? 'up' : 'dn');
    f.textContent = (d > 0 ? '+' : '-') + Math.abs(Math.round(d));
    chip.appendChild(f);
    setTimeout(() => f.remove(), 1400);
  }
  const av = (id) => box.querySelector(`[data-id="${id}"] .av`),
    bank = () => $('.cdice');
  if (dn.length && up.length) fly(av(dn[0][0]), av(up[0][0]), dn[0][1]);
  else if (dn.length) fly(av(dn[0][0]), bank(), dn[0][1]);
  else if (up.length) fly(bank(), av(up[0][0]), up[0][1]);
}
function fly(a, b, amt) {
  if (!a || !b || document.hidden || rotation || lightMode) return;
  const ra = a.getBoundingClientRect(),
    rb = b.getBoundingClientRect();
  if (!ra.width || !rb.width) return;
  const n = Math.min(7, 2 + Math.floor(amt / 60)),
    box = $('#fly');
  for (let k = 0; k < n; k++) {
    const c = document.createElement('i');
    c.className = 'coin';
    const x0 = ra.left + ra.width / 2 - 8 + (Math.random() * 14 - 7),
      y0 = ra.top + ra.height / 2 - 8;
    c.style.transform = `translate(${x0}px,${y0}px)`;
    box.appendChild(c);
    setTimeout(
      () => {
        c.style.transform = `translate(${rb.left + rb.width / 2 - 8}px,${rb.top + rb.height / 2 - 8}px) scale(.8)`;
        c.style.opacity = '0';
      },
      30 + k * 70,
    );
    setTimeout(() => c.remove(), 900 + k * 70);
  }
}
let shownPanel = { msg: '', act: '' },
  focusActions = false;
/** Troca os botões da vez. Quem joga pelo teclado continua com o foco neles. */
function replaceActions(act, html) {
  const focused = document.activeElement;
  if (act.contains(focused)) focusActions = true;
  else if (focused !== document.body) focusActions = false;
  act.innerHTML = html;
  if (focusActions) act.querySelector('button:not(:disabled)')?.focus({ preventScroll: true });
}
function renderPanel() {
  const p = currentPlayer(),
    me = isMine(p),
    msg = $('#msg'),
    act = $('#act');
  let m = '',
    b = '';
  const who = game.cfg.mode === 'local' ? `Vez de <b>${escapeHtml(p.name)}</b>. ` : '';
  if (game.phase === 'over') {
    m = 'Partida encerrada';
    b = `<button class="btn gold" data-a="again">Jogar de novo</button><button class="btn" data-a="toLobby">Menu</button>`;
  } else if (NET.on && NET.started && NET.room && !isConnected()) {
    m = 'Sem internet. O jogo continua sozinho quando ela voltar.';
    b = goalsHTML();
  } else if (!me) {
    m =
      NET.on && !p.isBot
        ? isAway(p)
          ? `<b>${escapeHtml(p.name)}</b> ${p.out ? 'saiu' : 'caiu'}. Se não voltar em 1 minuto e meio, sai da partida.`
          : whatIsHappening(p)
        : `<b>${escapeHtml(p.name)}</b> está jogando…`;
    b = p.isBot
      ? NET.role === 'client'
        ? goalsHTML()
        : `<button class="btn ${turbo ? 'gold' : ''}" data-a="turbo">${turbo ? 'Bots rápidos: ligado' : 'Acelerar bots'}</button>`
      : goalsHTML();
  } else
    switch (game.phase) {
      case 'roll':
        if (p.jail) {
          m = `${who}Você está preso (tentativa ${p.jt + 1}/3). Tire dupla, pague ou use o Habeas corpus.`;
          b = `<button class="btn" data-a="bail" ${p.money < 50 ? 'disabled' : ''}>Pagar R$ 50</button>${p.free.length ? '<button class="btn ok" data-a="free">Habeas corpus</button>' : ''}`;
        } else {
          m = game.doubles > 0 ? `${who}Dupla! Role de novo.` : `${who || turnTaunt()}Role os dados.`;
          b = goalsHTML();
        }
        break;
      case 'moving':
        m = '…';
        b = goalsHTML();
        break;
      case 'action': {
        const t = TILES[p.pos],
          can = p.money >= t.p;
        if (tutorial && tutorial.k <= 2) {
          m = 'Você parou em <b>' + t.n + '</b>.';
          b = `<button class="btn ok" data-a="buy">Comprar ${formatMoney(t.p).replace(' ', '\u00a0')}</button>`;
          break;
        }
        m = `${who}Você parou em <b>${t.n}</b>. ${can ? 'Quer comprar?' : 'Dinheiro insuficiente.'}${game.cfg.auc ? ' Se quiser, mande a leilão.' : ''}`;
        b = `<button class="btn ok" data-a="buy" ${can ? '' : 'disabled'}>Comprar ${formatMoney(t.p).replace(' ', '\u00a0')}</button>${game.cfg.auc ? '<button class="btn" data-a="skip">Leilão</button>' : ''}${canFerry(p) ? '<button class="btn" data-a="ferry">Ferryboat</button>' : ''}<button class="btn" data-a="pass">${game.again ? 'Não comprar' : 'Encerrar vez'}</button>`;
        break;
      }
      case 'end':
        m =
          game.again && !p.jail
            ? `${who}Você tirou dupla: jogue de novo.`
            : game.ferried && isOwn(p.pos) && game.props[p.pos].o == null
              ? `${who}Você chegou viajando: <b>${TILES[p.pos].n}</b> não pode ser comprado agora.`
              : `${who}Construa, negocie ou encerre a vez.`;
        b =
          (game.again && !p.jail ? '' : `<button class="btn gold" data-a="end">Encerrar vez</button>`) +
          (canFerry(p)
            ? `<button class="btn" data-a="ferry">Ferryboat${ferryCost(p) ? '' : ' (grátis)'}</button>`
            : '') +
          (canTakeOver(p)
            ? `<button class="btn bad" data-a="take" ${p.money < TILES[p.pos].p * 2 ? 'disabled' : ''}>Tomar ${TILES[p.pos].n} por ${formatMoney(TILES[p.pos].p * 2).replace(' ', '\u00a0')}</button>`
            : '') +
          ([0, 1, 2, 3, 4, 5, 6, 7].some((g) => ownsSet(p.id, g) && GROUP_TILES[g].some((j) => canBuild(p.id, j)))
            ? `<button class="btn ok" data-a="mine">Construir</button>`
            : '');
        break;
      case 'debt': {
        const owe = -p.money,
          lq = liquid(p);
        m = `${who}Você deve <b style="color:var(--bad)">${formatMoney(owe)}</b>. ${lq >= owe ? 'Venda casas, hipoteque ou venda cidades ao banco para pagar.' : 'Nem vendendo tudo dá: só resta declarar falência ou negociar.'}`;
        b = `<button class="btn gold" data-a="mine">Levantar dinheiro</button><button class="btn bad" data-a="bkAsk">Falência</button>`;
        break;
      }
      case 'auction':
        m = 'Leilão em andamento…';
        b = `<button class="btn" data-a="reopenAuc">Ver leilão</button>`;
        break;
      case 'offer':
        m = 'Proposta recebida';
        break;
    }
  m = localize(m);
  b = localize(b);
  if (m !== shownPanel.msg) msg.innerHTML = m;
  if (b !== shownPanel.act) replaceActions(act, b);
  shownPanel = { msg: m, act: b };
  $('#btn-trade').disabled = game.phase === 'over';
  $('#btn-trade').style.opacity = game.phase === 'auction' ? '.55' : '';
  const mineFor = NET.on ? myPlayer() : game.cfg.mode === 'bots' ? game.players.find((q) => !q.isBot) : p;
  $('#btn-mine').disabled = !mineFor;
  const canBNow =
    mineFor &&
    !mineFor.bk &&
    [0, 1, 2, 3, 4, 5, 6, 7].some((g) => ownsSet(mineFor.id, g) && GROUP_TILES[g].some((j) => canBuild(mineFor.id, j)));
  let dot = $('#btn-mine .build-dot');
  if (canBNow) {
    if (!dot) {
      dot = document.createElement('i');
      dot.className = 'build-dot';
      $('#btn-mine').appendChild(dot);
    }
  } else if (dot) dot.remove();
}
const TIP_TEXT = {
  roll: 'Toque em Rolar dados, no meio do tabuleiro. A soma dos dados é quantas casas você anda.',
  jail: 'Você está preso! Tente tirar dupla de graça, pague R$ 50 ou use o Habeas corpus.',
  action: 'Casa sem dono! Comprando, você cobra aluguel de quem parar aqui. Não quer? Encerre a vez ou mande a leilão.',
  end: 'Toque em qualquer casa do tabuleiro para ver aluguel e dono. Quando terminar, encerre a vez.',
  set: 'Conjunto fechado! Toque numa cidade dele para construir casas e multiplicar o aluguel.',
  debt: 'Você ficou devendo. Toque em Levantar dinheiro e venda casas ou hipoteque cidades.',
  trade: 'Falta uma cidade para fechar um conjunto? Use Negociar para comprar de outro jogador.',
  zoom: 'A lupa no topo alterna entre seguir o jogador da vez e ver o tabuleiro inteiro. A pinça também funciona.',
};
function seeTip(k) {
  if (tipsSeen.has(k)) return;
  tipsSeen.add(k);
  store.set(KEY_TIPS, JSON.stringify([...tipsSeen]));
}
function pickTip(p) {
  if (!game.cfg.tips || p.isBot) return null;
  const c = [],
    ph = game.phase;
  if (ph === 'roll') {
    if (p.jail) c.push('jail');
    c.push('roll');
    c.push('zoom');
    if (game.round >= 3 && ownedBy(p.id).length) c.push('trade');
  }
  if (ph === 'action') c.push('action');
  if (ph === 'end') {
    if (ownedBy(p.id).some((i) => TILES[i].k === 'prop' && ownsSet(p.id, TILES[i].g))) c.push('set');
    c.push('end');
  }
  if (ph === 'debt') c.push('debt');
  return c.find((k) => !tipsSeen.has(k)) || null;
}
function renderTip() {
  const el = $('#tip'),
    k = game.phase === 'over' ? null : pickTip(currentPlayer());
  if (!k) {
    el.hidden = true;
    return;
  }
  el.hidden = false;
  el.innerHTML = `<span>${localize(TIP_TEXT[k])}</span><button data-a="tipOk" data-k="${k}">Ok</button><button data-a="tipOff">Desligar</button>`;
}
function render() {
  if (!game) return;
  const start = Date.now();
  renderTv();
  renderTokens(); // mede as casas: antes de mexer no resto, para o navegador não refazer a conta
  renderTiles();
  renderCenter();
  renderChips();
  renderPanel();
  renderMyTurn();
  renderTip();
  renderUI();
  noteRenderTime(Date.now() - start);
  if (NET.role === 'host') netPush();
}
