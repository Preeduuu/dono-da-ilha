// =====================================================================
// AÇÕES DOS BOTÕES (um único ouvinte de clique)
// =====================================================================
/** A vez é de um humano, e a jogada vem do aparelho dele. */
const canAct = () => !!game && !currentPlayer().isBot && (NET.exec || isMine(currentPlayer()));
const ACTIONS = {
  mode: (d) => {
    lobby.mode = d.v;
    renderLobby();
    if (d.v === 'online') warmUpRooms();
  },
  nb: (d) => {
    lobby.bots = +d.v;
    renderLobby();
  },
  nl: (d) => {
    lobby.local = +d.v;
    lobby.seats = [];
    renderLobby();
  },
  preset: (d) => applyPreset(d.v),
  map: (d) => {
    $('#r-map').value = d.v;
    renderMapPicker();
  },
  album: () => careerModal(),
  story: () => storyModal(),
  shoutAsk: () => shoutModal(),
  shout: (d) => {
    closeModal();
    if (NET.role === 'client') netAct('shout', { v: +d.v });
    else shout(speaker()?.id, +d.v);
  },
  pickAvatar: (d) => {
    lobby.av = safeAvatar(d.v);
    renderLobby();
  },
  nextFace: (d) => {
    const at = AVATAR_KEYS.indexOf(faceOf(+d.v));
    lobby.faces[+d.v] = AVATAR_KEYS[(at + 1) % AVATAR_KEYS.length];
    renderLobby();
  },
  lvl: (d) => {
    lobby.lvl = d.v;
    renderLobby();
  },
  start: () => startWithAd(startGame),
  resetCfg: () => resetLobby(),
  resume: () => {
    if (resumeSaved(store.get(KEY_SAVE))) return;
    store.del(KEY_SAVE);
    toLobby();
    ltoast('A partida salva estava corrompida e foi apagada.');
  },
  again: () => {
    const s = lastSetup || { cfg: game.cfg, name: game.players.find((p) => !p.isBot)?.name };
    startWithAd(() => launch(newState(s.cfg, makePlayers(s.cfg, s.name))));
  },
  toLobby: () => toLobby(),
  help: () => {
    closeModal();
    helpModal();
  },
  menu: () => menuModal(),
  sound: () => {
    muted = !muted;
    store.set(KEY_SOUND, muted ? '0' : '1');
    renderSoundIcon();
    if (!muted) playSound('click');
  },
  abandonAsk: () =>
    openModal(
      `<h3>Abandonar a partida?</h3><p>O jogo salvo será apagado.</p><div class="row"><button class="btn" data-a="close">Voltar</button><button class="btn bad" data-a="abandon">Abandonar</button></div>`,
    ),
  quitAsk: () =>
    openModal(
      `<h3>Quer sair mesmo?</h3><p>Se sair sem querer, toque em Voltar para a sala, na tela inicial, em até 1 minuto e meio. Depois disso suas cidades voltam ao banco e os outros podem comprar.</p><div class="row"><button class="btn gold" data-a="close">Ficar</button><button class="btn bad" data-a="quit">Sair</button></div>`,
    ),
  quit: () => quitMatch(),
  abandon: () => {
    store.del(KEY_SAVE);
    lastSave = null;
    toLobby();
  },
  close: () => closeModal(),
  roll: () => {
    if (!canAct()) return;
    seeTip(currentPlayer().jail ? 'jail' : 'roll');
    roll();
  },
  tipOk: (d) => {
    seeTip(d.k);
    renderTip();
  },
  tipOff: () => {
    game.cfg.tips = false;
    save();
    renderTip();
  },
  tipsReset: () => {
    tipsSeen.clear();
    store.del(KEY_TIPS);
    if (game) {
      game.cfg.tips = true;
      save();
      renderTip();
    }
    closeModal();
  },
  turbo: () => {
    turbo = !turbo;
    store.set(KEY_TURBO, turbo ? '1' : '0');
    renderPanel();
  },
  zoom: () => {
    if (game) setZoom(!zoom);
  },
  skin: () => skinModal(),
  setSkin: (d) => {
    applySkin(d.v);
    skinModal();
  },
  bail: () => {
    if (!canAct()) return;
    seeTip('jail');
    payBail();
  },
  free: () => canAct() && useFree(),
  buy: () => canAct() && buy(),
  skip: () => canAct() && skipBuy(),
  pass: () => canAct() && passBuy(),
  ferry: () => canAct() && ferryModal(),
  ferryGo: (d) => canAct() && takeFerry(+d.i),
  take: () => canAct() && takeOver(),
  end: () => {
    if (!canAct() || game.phase !== 'end') return;
    seeTip('end');
    finishTurn();
  },
  bkAsk: () =>
    openModal(
      `<h3>Declarar falência?</h3><p>Você sai da partida e suas cidades voltam ao banco, sem dono.</p><div class="row"><button class="btn" data-a="close">Voltar</button><button class="btn bad" data-a="bkYes">Declarar falência</button></div>`,
    ),
  bkYes: () => {
    if (!canAct() || game.phase !== 'debt') return;
    closeModal(true);
    bankrupt(currentPlayer());
  },
  tile: (d) => {
    if (!game) return;
    const i = +d.i;
    if (isOwn(i)) propCard(i);
    else specialCard(i);
  },
  qty: (d) => {
    pickedHouses = { [d.id]: +d.v };
    refreshModal();
  },
  build: (d) => {
    if (!canManageNow()) return;
    const t = TILES[+d.i];
    if (t?.k !== 'prop' || !buildMany(currentPlayer().id, t.g, +d.n || 1, +d.i)) return;
    pickedHouses = {};
    afterManage();
    refreshModal();
  },
  sell: (d) => {
    if (!canManageNow()) return;
    const t = TILES[+d.i];
    if (t?.k !== 'prop' || !sellMany(currentPlayer().id, t.g, +d.n || 1, +d.i)) return;
    pickedHouses = {};
    afterManage();
    refreshModal();
  },
  mort: (d) => {
    if (!canManageNow()) return;
    mortgageCity(currentPlayer().id, +d.i) && (afterManage(), refreshModal());
  },
  bround: (d) => {
    if (!canManageNow()) return;
    const n = buildMany(currentPlayer().id, +d.g, +d.n || 1);
    pickedHouses = {};
    if (!n) ltoast('Não deu pra construir: falta dinheiro ou o conjunto tem hipoteca.');
    afterManage();
    refreshModal();
  },
  sround: (d) => {
    if (!canManageNow()) return;
    sellMany(currentPlayer().id, +d.g, +d.n || 1);
    pickedHouses = {};
    afterManage();
    refreshModal();
  },
  sellcAsk: (d) => {
    const i = +d.i;
    if (!game || !canManageNow()) return;
    openModal(
      `<h3>Vender ${TILES[i].n} ao banco?</h3><p>Você recebe ${formatMoney(bankValue(i))} e a cidade volta a ficar sem dono${game.props[i].m ? ' (como já estava hipotecada, o banco paga só 20% do preço)' : ''}. Não dá pra desfazer.</p><div class="row"><button class="btn" data-a="tile" data-i="${i}">Voltar</button><button class="btn bad" data-a="sellc" data-i="${i}">Vender por ${formatMoney(bankValue(i))}</button></div>`,
    );
  },
  sellc: (d) => {
    if (!canManageNow()) return;
    const i = +d.i,
      pid = currentPlayer().id;
    if (sellCity(pid, i)) {
      afterManage();
      if (isMine(game.players[pid])) portfolio(pid);
    }
  },
  unmort: (d) => {
    if (!canManageNow()) return;
    redeemCity(currentPlayer().id, +d.i) && (afterManage(), refreshModal());
  },
  mine: () => {
    const p = NET.on ? myPlayer() : game.cfg.mode === 'bots' ? game.players.find((q) => !q.isBot) : currentPlayer();
    if (p) portfolio(p.id);
    else ltoast('Você está assistindo.');
  },
  player: (d) => portfolio(+d.id),
  trade: () => openTrade(),
  askFor: (d) => {
    const i = +d.i,
      me = tradeProposer(),
      owner = game?.props[i]?.o;
    openTrade();
    if (game.auc || !me || me.bk || owner == null || owner === me.id) return;
    tradeDraft = { from: me.id, to: owner, give: [], get: tradable(i) ? [i] : [], gm: 0, wm: 0, note: '', tab: 'new' };
    renderTrade();
    $('#sheet .pi.sel')?.scrollIntoView?.({ block: 'nearest' });
  },
  tFrom: (d) => {
    const f = +d.id;
    const o = activePlayers().find((p) => p.id !== f);
    tradeDraft = {
      from: f,
      to: tradeDraft.to !== f ? tradeDraft.to : o ? o.id : tradeDraft.to,
      give: [],
      get: [],
      gm: 0,
      wm: 0,
      note: '',
    };
    renderTrade();
  },
  tTab: (d) => {
    if (!tradeDraft) return;
    tradeDraft.tab = ['in', 'all'].includes(d.v) ? d.v : 'new';
    renderTrade();
  },
  tqAcc: (d) => {
    const me = myPlayer();
    if (me) answerQueued(me.id, +d.n, 'acc');
    if (tradeDraft) renderTrade();
  },
  tqRej: (d) => {
    const me = myPlayer();
    if (me) answerQueued(me.id, +d.n, 'rej');
    if (tradeDraft) renderTrade();
  },
  tqCan: (d) => {
    const me = myPlayer();
    if (me) answerQueued(me.id, +d.n, 'can');
    if (tradeDraft) renderTrade();
  },
  tqRen: (d) => {
    const q = (game.tq || []).find((x) => x.n === +d.n);
    const me = myPlayer();
    if (!q || !me || q.to !== me.id) return;
    tradeDraft = {
      from: q.to,
      to: q.from,
      give: [...q.get],
      get: [...q.give],
      gm: q.wm,
      wm: q.gm,
      note: '',
      counter: null,
      rev: true,
      rep: q.n,
    };
    renderTrade();
    ltoast('Mude o que quiser e envie de volta');
  },
  tTo: (d) => {
    tradeDraft.to = +d.id;
    tradeDraft.get = [];
    tradeDraft.wm = 0;
    tradeDraft.note = '';
    tradeDraft.counter = null;
    renderTrade();
  },
  tTog: (d) => {
    const i = +d.i,
      arr = d.s === 'g' ? tradeDraft.give : tradeDraft.get,
      k = arr.indexOf(i);
    k < 0 ? arr.push(i) : arr.splice(k, 1);
    tradeDraft.note = '';
    tradeDraft.counter = null;
    renderTrade();
  },
  tSend: () => sendTrade(),
  tRenego: () => {
    const d = tradeDraft;
    if (!d) return;
    closeModal(true);
    tradeDraft = {
      from: d.to,
      to: d.from,
      give: [...d.get],
      get: [...d.give],
      gm: d.wm,
      wm: d.gm,
      note: '',
      counter: null,
      rev: true,
    };
    ltoast('Mude o que quiser e envie de volta');
    renderTrade();
  },
  tutStart: () => startTutorial(),
  rotOff: () => {
    if (game) {
      game.cfg.rot = false;
      save();
    }
    manualRotation = null;
    closeModal(true);
    setRotation(0);
    requestAnimationFrame(() => {
      renderTokens();
      follow();
    });
    ltoast('A tela não vai mais girar');
  },
  rotate: () => {
    const o = [0, 90, 180, -90];
    manualRotation = o[(o.indexOf(rotation) + 1) % 4];
    closeModal(true);
    applyRotation(currentPlayer(), true);
    requestAnimationFrame(() => {
      renderTokens();
      follow();
    });
  },
  tutNext: () => nextTutorialStep(),
  tutDone: () => {
    endTutorial();
    playSound('win');
    toast('Bom jogo!');
  },
  tutLobby: () => {
    endTutorial();
    toLobby();
  },
  tEdit: () => {
    const c = tradeDraft && tradeDraft.counter;
    if (!c) return;
    Object.assign(tradeDraft, { give: [...c.give], get: [...c.get], gm: c.gm, wm: c.wm, note: '', counter: null });
    renderTrade();
    ltoast('Contraproposta carregada: mude o que quiser e envie de novo');
  },
  offerAsk: () => offerAsk(),
  offerSend: () => offerSend(),
  tCounter: () => {
    const c = tradeDraft && tradeDraft.counter;
    if (!c || game.phase === 'auction') return;
    closeDeal({ ...c, from: tradeDraft.from, to: tradeDraft.to });
  },
  tAccept: () => {
    applyRotation(currentPlayer(), true);
    closeDeal(tradeDraft);
  },
  tReject: () => {
    const th = game.players[tradeDraft.to];
    closeModal(true);
    applyRotation(game.players[tradeDraft.from], true);
    toast(`${escapeHtml(th.name)} recusou`, th);
    tradeDraft.note = `${escapeHtml(th.name)} recusou.`;
    tradeDraft.noteOk = false;
    renderTrade();
  },
  offerYes: () => answerOffer(true),
  offerNo: () => answerOffer(false),
  bid: (d) => placeBid(+d.id, +d.v),
  reopenAuc: () => {
    if (game.auc) openAuction();
  },
  cardOk: () => {
    const f = pendingCard;
    pendingCard = null;
    closeModal(true);
    f && f();
  },
};
function refreshModal() {
  if (modalKind === 'prop') propCard(modalRef);
  else if (modalKind === 'port') portfolio(modalRef);
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-a]');
  if (!b || b.disabled) return;
  if (NET.on && netIntercept(b.dataset.a, b.dataset)) return;
  const f = ACTIONS[b.dataset.a];
  if (!f) return;
  if (['roll', 'buy', 'end', 'close', 'start', 'skip'].includes(b.dataset.a)) playSound('click');
  f(b.dataset, b, e);
});
document.addEventListener('input', (e) => {
  if (!tradeDraft && e.target.id !== 'rg-ask') return;
  if (e.target.id === 'rg-ask' && game && game.offer) {
    game.offer.ask = +e.target.value;
    $('#askv').textContent = formatMoney(game.offer.ask);
    return;
  }
  if (e.target.id === 'rg-gm') {
    tradeDraft.gm = +e.target.value;
    $('#gmv').textContent = formatMoney(tradeDraft.gm);
  } else if (e.target.id === 'rg-wm') {
    tradeDraft.wm = +e.target.value;
    $('#wmv').textContent = formatMoney(tradeDraft.wm);
  } else return;
  tradeDraft.note = '';
  tradeDraft.counter = null;
  const tn = $('#tnote');
  if (tn) tn.remove();
  const s = $('#tsend');
  if (s) s.disabled = !tradeDraft.give.length && !tradeDraft.get.length && tradeDraft.gm === tradeDraft.wm;
});
document.addEventListener('keydown', (e) => {
  if ($('#ov').hidden) return;
  if (e.key === 'Escape') return closeModal();
  if (e.key !== 'Tab') return;
  // Tab circula só dentro da janela aberta
  const stops = [...$('#sheet').querySelectorAll('button:not(:disabled), input:not(:disabled), select')],
    first = stops[0],
    last = stops[stops.length - 1],
    at = document.activeElement;
  if (!first) return e.preventDefault();
  if (e.shiftKey ? at === first || at === $('#sheet') : at === last) {
    e.preventDefault();
    (e.shiftKey ? last : first).focus();
  }
});
$('#ov').addEventListener('click', (e) => {
  if (e.target.id === 'ov') closeModal();
});
document.addEventListener('change', (e) => {
  if (e.target.id === 'r-skin') applySkin(e.target.value);
  if (e.target.closest('.groups')) renderPresets();
  const m = /^ls(\d)$/.exec(e.target.id);
  if (m) lobby.seats[+m[1]] = e.target.value;
});
// Pinça: bloqueia o zoom do navegador e aplica zoom só no tabuleiro
{
  const ba = $('#barea');
  let pd = 0,
    z0 = 1;
  const dist = (e) =>
    Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
  const mid = (e) => {
    const r = ba.getBoundingClientRect();
    return [
      (e.touches[0].clientX + e.touches[1].clientX) / 2 - r.left,
      (e.touches[0].clientY + e.touches[1].clientY) / 2 - r.top,
    ];
  };
  document.addEventListener(
    'touchmove',
    (e) => {
      if (e.touches.length > 1) e.preventDefault();
    },
    { passive: false },
  );
  for (const g of ['gesturestart', 'gesturechange', 'gestureend'])
    document.addEventListener(g, (e) => e.preventDefault(), { passive: false });
  ba.addEventListener(
    'touchstart',
    (e) => {
      if (e.touches.length === 2 && game) {
        pd = dist(e);
        z0 = zoomLevel;
        pinching = true;
      }
    },
    { passive: true },
  );
  ba.addEventListener(
    'touchmove',
    (e) => {
      if (!pd || e.touches.length !== 2 || !game) return;
      e.preventDefault();
      if (rotation) {
        applyZoom((z0 * dist(e)) / pd);
        return;
      }
      const [mx, my] = mid(e);
      applyZoom((z0 * dist(e)) / pd, mx, my);
    },
    { passive: false },
  );
  ba.addEventListener(
    'touchend',
    (e) => {
      if (e.touches.length < 2 && pd) {
        pd = 0;
        pinching = false;
        store.set(KEY_ZOOM, zoom ? '1' : '0');
        seeTip('zoom');
      }
    },
    { passive: true },
  );
}
function renderSoundIcon() {
  $('#btn-snd').innerHTML = muted ? ICON.sndOff : ICON.sndOn;
}
let followTimer = null;
const boardObserver = new ResizeObserver(() => {
  renderTokens();
  clearTimeout(followTimer);
  followTimer = setTimeout(follow, 60);
});
boardObserver.observe($('#board'));
