// =====================================================================
// JANELAS DO ONLINE: sala de espera, propostas e cartas do convidado
// =====================================================================
function clientOfferAsk() {
  const o = game.offer;
  if (!o) return;
  const b = game.players[o.from],
    hi = Math.max(o.cash + 10, Math.min(b.money, o.cash * 3));
  o.ask = Math.min(hi, Math.round((o.cash * 1.3) / 10) * 10);
  openModal(
    `<h3>Quanto você quer por ${TILES[o.i].n}?</h3><p>${escapeHtml(b.name)} ofereceu ${formatMoney(o.cash)}. Vale ${formatMoney(TILES[o.i].p)}.</p>
    <div><span class="lbl">Seu pedido: <span class="mval" id="askv">${formatMoney(o.ask)}</span></span><input type="range" class="rng" id="rg-ask" min="${o.cash + 10}" max="${hi}" step="10" value="${o.ask}"></div>
    <div class="row"><button class="btn gold" data-a="offerSend">Enviar pedido</button><button class="btn" data-a="offerNo">Desistir</button></div>`,
    { lock: true, kind: 'naask' },
  );
}
// janelas que dependem do estado (todos os aparelhos)
function renderUI() {
  if (!NET.on || !game) return;
  const me = myPlayer(),
    u = game.ui;
  dropDeadOffers();
  if (me) {
    const inc = offersTo(me.id),
      bt = $('#btn-trade');
    if (bt) {
      let bd = bt.querySelector('.tqb');
      if (inc.length) {
        if (!bd) {
          bd = document.createElement('b');
          bd.className = 'tqb';
          bt.appendChild(bd);
        }
        bd.textContent = inc.length;
      } else if (bd) bd.remove();
    }
    const top = inc.length ? inc[inc.length - 1].n : 0;
    if (top > (NET.lastTq || 0)) {
      if (NET.lastTq != null) {
        const q = inc[inc.length - 1];
        ltoast(`Nova proposta de ${escapeHtml(game.players[q.from].name)}. Veja em Negociar`);
        playSound('card');
        vibrate(40);
      }
    }
    NET.lastTq = Math.max(NET.lastTq || 0, top);
    if (
      modalKind === 'trade' &&
      tradeDraft &&
      (tradeDraft.tab === 'in' || tradeDraft.tab === 'all') &&
      tradeDraft.inKey !== JSON.stringify([game.tq, me.money])
    )
      renderTrade();
  }
  // carta do convidado
  if (NET.role === 'client') {
    if (u && u.k === 'card' && me && u.pid === me.id) {
      if (modalKind !== 'ncard')
        openModal(
          `<div class="cardv" style="--cc:${u.deck === 's' ? '#8fd3ff' : '#ffc2d6'}"><small>${currentMap().decks[u.deck]}</small><h3 class="f">${escapeHtml(plainText(u.t))}</h3><p>${escapeHtml(plainText(u.d))}</p></div><button class="btn gold" data-a="cardOk">Ok</button>`,
          { lock: true, kind: 'ncard' },
        );
    } else if (modalKind === 'ncard') closeModal(true);
    if (game.auc && me && !me.bk) {
      if (modalKind !== 'auction') openModal('<div id="auc"></div>', { lock: true, kind: 'auction' });
      renderAuction();
    } else if (modalKind === 'auction') closeModal(true);
    const o = game.offer;
    if (o && me && o.to === me.id && game.phase === 'offer') {
      const b = game.players[o.from];
      if (
        (modalKind !== 'noffer' && modalKind !== 'naask') ||
        (modalKind === 'noffer' && modalRef !== o.cash + '|' + o.final)
      )
        openModal(
          o.final
            ? `<h3>${escapeHtml(b.name)} achou caro</h3><p style="color:var(--ink)">Última oferta: <b style="color:var(--money)">${formatMoney(o.cash)}</b> por ${TILES[o.i].n}.</p><div class="row"><button class="btn ok" data-a="offerYes">Aceitar ${formatMoney(o.cash)}</button><button class="btn" data-a="offerNo">Recusar</button></div>`
            : `<div class="ph" style="--g:${GROUPS[TILES[o.i].g].c}"><small>Proposta de ${escapeHtml(b.name)}</small><h3 class="f">${TILES[o.i].n}</h3></div><p style="text-align:center;color:var(--ink);font-size:16px">${escapeHtml(b.name)} quer comprar <b>${TILES[o.i].n}</b> por <b style="color:var(--money)">${formatMoney(o.cash)}</b>. Vale ${formatMoney(TILES[o.i].p)}.</p><div class="row"><button class="btn ok" data-a="offerYes">Aceitar ${formatMoney(o.cash)}</button><button class="btn gold" data-a="offerAsk">Pedir mais</button><button class="btn" data-a="offerNo">Recusar</button></div>`,
          { lock: true, kind: 'noffer', ref: o.cash + '|' + o.final },
        );
    } else if (modalKind === 'noffer' || modalKind === 'naask') closeModal(true);
  }
  // resposta de troca para quem propôs
  const tr = game.tr;
  if (NET.role === 'client' && tr && me && tr.pid === me.id && tr.n !== NET.lastTr) {
    NET.lastTr = tr.n;
    const note = escapeHtml(plainText(tr.note));
    if (tradeDraft && modalKind === 'trade') {
      if (tr.ok) {
        tradeDraft = null;
        closeModal(true);
        toast(note);
      } else {
        tradeDraft.note = note;
        tradeDraft.noteOk = false;
        tradeDraft.counter = tr.counter || null;
        if (tradeDraft.counter)
          tradeDraft.note += ' Contraproposta: ' + escapeHtml(plainText(descTrade(tradeDraft.counter)));
        renderTrade();
      }
    } else toast(note);
  }
}
/** Link que abre o jogo já com o código desta sala. */
const inviteLink = (code) => `${location.origin}${location.pathname}?sala=${encodeURIComponent(code)}`;
/** No servidor do PC o endereço é "localhost", que o celular dos outros não abre. */
function phoneCanOpen() {
  return hasInviteLink() && !/^(localhost|127\.|\[)/.test(location.hostname);
}
let shownQr = { code: '', html: '' };
/** O código da sala e, para quem criou a sala ou assiste na TV, o QR code que já abre nela. */
function roomCodeHTML(host) {
  const code = `<div class="roomcode">${escapeHtml(NET.code)}</div>`;
  if (!phoneCanOpen() || !(host || onlyWatching())) return code;
  if (shownQr.code !== NET.code) shownQr = { code: NET.code, html: qrSvg(inviteLink(NET.code)) };
  return `<div class="join">${shownQr.html}<div>${code}<p>Aponte a câmera do celular para entrar na sala.</p></div></div>`;
}
async function netInvite() {
  const url = inviteLink(NET.code);
  try {
    if (navigator.share)
      return await navigator.share({ title: 'Dono da Ilha', text: 'Bora jogar? Entra na minha sala:', url });
    await navigator.clipboard.writeText(url);
    ltoast('Link copiado. É só colar na conversa.');
  } catch (e) {
    if (e.name !== 'AbortError') ltoast(`Mande este link: ${url}`); // AbortError: a pessoa fechou o menu de compartilhar
  }
}
/** Chegou por um convite: abre o modo online com o código preenchido. */
function readInvite() {
  const code = new URLSearchParams(location.search).get('sala');
  if (!code || !hasRooms()) return;
  lobby.mode = 'online';
  $('#ocode').value = code
    .toUpperCase()
    .replace(/[^A-Z]/g, '')
    .slice(0, 4);
  history.replaceState(null, '', location.pathname);
  renderLobby();
  $('#oname').focus();
}
const limitName = (lim) => (lim ? `${lim} rodadas` : 'Sem limite');
/** Quem criou a sala escolhe a duração ali mesmo; os outros veem o que vale. */
function roomRulesHTML(host) {
  const [lim, jail] = host ? roomRules() : netHostPeer()?.presence.rl || [];
  if (host)
    return `<div><span class="lbl">Duração, em rodadas</span><div class="seg">${[20, 35, 50, 0].map((n) => `<button data-a="roomLimit" data-v="${n}" class="${n === lim ? 'on' : ''}" aria-pressed="${n === lim}">${n ? n : 'Sem limite'}</button>`).join('')}</div></div>`;
  if (!isIntIn(lim, 0, 99)) return '';
  return `<p>Duração: <b>${limitName(lim).toLowerCase()}</b>. Quem está preso ${jail ? 'não cobra' : 'continua cobrando'} aluguel.</p>`;
}
function waitRoom(msg) {
  if (!NET.room || NET.started) return;
  renderTv();
  settleColor();
  if (NET.role === 'client' && netHostPeer()) NET.wmsg = null;
  msg = msg || NET.wmsg;
  let conn = true;
  try {
    conn = NET.room.connected();
  } catch (e) {}
  const ps = lobbyPeers(),
    host = NET.role === 'host';
  const players = ps.filter((x) => x.role === 'p' && !(x.host && NET.role0 === 's' && host));
  const taken = new Set(ps.filter((x) => !x.me).map((x) => x.col));
  const myCol = PLAYER_COLORS[lobby.ocol || 0];
  const list = ps
    .map(
      (x) =>
        `<div class="pi" style="cursor:default">${avatar({ color: x.col, av: x.av })}<span class="x">${escapeHtml(x.name)}${x.me ? ' (você)' : ''}</span><span class="m">${x.host ? 'criou a sala, ' : ''}${x.role === 's' || (x.host && NET.role0 === 's' && host) ? 'assiste' : 'joga'}</span></div>`,
    )
    .join('');
  openModal(
    `<h3>Sala de espera</h3><p>${host ? (hasInviteLink() ? 'Quem está perto lê o QR code. Para quem está longe, mande o convite.' : 'Passe este código para os amigos. Eles abrem o jogo no Claude, tocam em Online e entram com ele.') : 'Esperando quem criou a sala começar.'}</p>
    ${msg ? `<div class="note bad">${escapeHtml(msg)}</div>` : ''}
    ${roomCodeHTML(host)}
    <div><span class="lbl">Na sala (${conn ? 'conectado' : 'conectando…'}, ${NET.room.peers().length} aparelho${NET.room.peers().length === 1 ? '' : 's'})</span><div class="plist">${list || '<p>Conectando…</p>'}</div></div>
    ${hasInviteLink() ? '<button class="btn ok" data-a="netInvite">Convidar amigos</button>' : ''}
    ${host ? '<p style="font-size:13px">Até começar, deixe o jogo aberto na tela. Depois, se você sair, outro jogador assume a mesa.</p>' : ''}
    ${roomRulesHTML(host)}
    <div><span class="lbl">Você vai</span><div class="seg" style="grid-template-columns:1fr 1fr"><button data-a="netRole" data-v="p" class="${NET.role0 === 'p' ? 'on' : ''}">Jogar</button><button data-a="netRole" data-v="s" class="${NET.role0 === 's' ? 'on' : ''}">Só assistir</button></div></div>
    ${host || NET.role0 === 's' ? '' : `<div><span class="lbl">Sua cor</span><div class="pick">${PLAYER_COLORS.map((c, k) => `<button data-a="ncol" data-v="${k}" ${taken.has(c) && c !== myCol ? 'disabled' : ''} aria-label="Cor ${k + 1}" style="background:${c};min-width:42px;${c === myCol ? 'box-shadow:0 0 0 3px var(--ink)' : ''};${taken.has(c) && c !== myCol ? 'opacity:.25' : ''}"></button>`).join('')}</div></div>`}
    ${
      host
        ? `<div><span class="lbl">Bots na partida</span><div class="pick">${[0, 1, 2, 3, 4, 5].map((n) => `<button data-a="nbots" data-v="${n}" class="${NET.bots === n ? 'on' : ''}">${n}</button>`).join('')}</div></div>
      <button class="btn gold" data-a="netStart" ${players.length + NET.bots >= 2 ? '' : 'disabled'}>Começar (${countOf(players.length + NET.bots, 'jogador', 'jogadores')})</button>`
        : ''
    }
    <button class="btn ghost" data-a="netCancel">Sair da sala</button>`,
    { lock: true, kind: 'wait' },
  );
}
