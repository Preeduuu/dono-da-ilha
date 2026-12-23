// =====================================================================
// MODAIS
// =====================================================================
let modalLock = false,
  modalKind = null,
  modalRef = null;
let modalOpener = null; // recebe o foco de volta quando a janela fecha
function openModal(html, { lock = false, kind = null, ref = null } = {}) {
  if (modalLock && !lock) return false;
  const sheet = $('#sheet'),
    wasOpen = !$('#ov').hidden,
    redraw = wasOpen && kind !== null && kind === modalKind && ref === modalRef;
  const restore = redraw ? rememberPlace(sheet) : null;
  if (!wasOpen) modalOpener = document.activeElement;
  modalLock = lock;
  modalKind = kind;
  modalRef = ref;
  sheet.innerHTML = localize(html);
  $('#ov').hidden = false;
  if (restore) restore();
  else {
    sheet.scrollTop = 0;
    sheet.focus({ preventScroll: true });
  }
  return true;
}
/** Redesenhar a mesma janela não pode perder a rolagem nem o botão em foco. */
function rememberPlace(sheet) {
  const scrolls = () => [sheet, ...sheet.querySelectorAll('.plist')];
  const tops = scrolls().map((el) => el.scrollTop);
  const { a, i, s, id } = document.activeElement?.dataset ?? {};
  return () => {
    scrolls().forEach((el, k) => (el.scrollTop = tops[k] || 0));
    const same = [...sheet.querySelectorAll('[data-a]')].find(
      ({ dataset: d }) => d.a === a && d.i === i && d.s === s && d.id === id,
    );
    (same && !same.disabled ? same : sheet).focus({ preventScroll: true });
  };
}
function closeModal(force) {
  if (modalLock && !force) return;
  modalLock = false;
  modalKind = null;
  modalRef = null;
  $('#ov').hidden = true;
  $('#sheet').innerHTML = '';
  if (modalOpener?.isConnected) modalOpener.focus({ preventScroll: true });
  modalOpener = null;
}

function paidTxt(i) {
  const x = game && game.paid && game.paid[i];
  if (!x || game.props[i].o !== x.p) return '';
  return x.v != null
    ? `pago ${formatMoney(x.v)} (${x.h})`
    : { troca: 'recebida em troca', falência: 'recebida na falência' }[x.h] || '';
}
function propCard(i) {
  const t = TILES[i],
    P = game ? game.props[i] : { o: null, h: 0, m: false },
    o = game && P.o != null ? game.players[P.o] : null;
  const col = t.k === 'prop' ? GROUPS[t.g].c : t.k === 'air' ? '#475569' : t.ic === 'bolt' ? '#ca8a04' : '#0284c7';
  let rows = '';
  if (t.k === 'prop') {
    const L = ['Aluguel', 'Com 1 casa', 'Com 2 casas', 'Com 3 casas', 'Com 4 casas', 'Com hotel'];
    const full = o && game.cfg.x2 && ownsSet(o.id, t.g),
      lv = !o ? -1 : P.h > 0 ? P.h : full ? 'set' : 0;
    const R = [[0, L[0], t.r[0]]];
    if (game && game.cfg.x2) R.push(['set', 'Conjunto completo', t.r[0] * 2]);
    for (let k = 1; k < 6; k++) R.push([k, (k < 5 ? HOUSE_ICON.repeat(k) : HOTEL_ICON) + ' ' + L[k], t.r[k]]);
    rows = R.map(
      ([k, l, v]) => `<tr class="${k === lv ? 'on' : ''}"><td>${l}</td><td>${formatMoney(v)}</td></tr>`,
    ).join('');
  } else if (t.k === 'air') {
    const n = o ? countKind(o.id, 'air') : 0;
    rows = [25, 50, 100, 200]
      .map(
        (v, k) =>
          `<tr class="${n === k + 1 ? 'on' : ''}"><td>${k + 1} ${currentMap().station[k ? 'many' : 'one']}</td><td>${formatMoney(v)}</td></tr>`,
      )
      .join('');
  } else {
    const n = o ? countKind(o.id, 'util') : 0;
    rows = `<tr class="${n === 1 ? 'on' : ''}"><td>Só esta</td><td>4× os dados</td></tr><tr class="${n === 2 ? 'on' : ''}"><td>As duas (${escapeHtml(TILES[12].s || TILES[12].n)} e ${escapeHtml(TILES[28].s || TILES[28].n)})</td><td>10× os dados</td></tr>`;
  }
  const mine = game && o && canManageNow() && o.id === currentPlayer().id;
  let acts = '';
  if (mine) {
    const pid = o.id;
    if (t.k === 'prop')
      acts += `<div class="row"><button class="btn ok" data-a="build" data-i="${i}" ${canBuild(pid, i) ? '' : 'disabled'}>${P.h === 4 ? HOTEL_ICON + 'Hotel' : HOUSE_ICON + 'Casa'} +${formatMoney(houseCost(i))}</button><button class="btn" data-a="sell" data-i="${i}" ${canSellHouse(pid, i) ? '' : 'disabled'}>Vender +${formatMoney(houseCost(i) / 2)}</button></div>`;
    acts += `<button class="btn ghost" data-a="sellcAsk" data-i="${i}" ${canSellCity(pid, i) ? '' : 'disabled'}>Vender ao banco +${formatMoney(bankValue(i))}</button>`;
    if (game.cfg.mort)
      acts += P.m
        ? `<button class="btn gold" data-a="unmort" data-i="${i}" ${canRedeem(pid, i) ? '' : 'disabled'}>Resgatar hipoteca -${formatMoney(redeemCost(i))}</button>`
        : `<button class="btn" data-a="mort" data-i="${i}" ${canMortgage(pid, i) ? '' : 'disabled'}>Hipotecar +${formatMoney(mortgageValue(i))}</button>`;
    const why = [];
    if (t.k === 'prop') {
      const hs = GROUP_TILES[t.g].map((j) => game.props[j].h),
        mx = Math.max(...hs),
        mn = Math.min(...hs),
        nm = (j) => escapeHtml(TILES[j].s || TILES[j].n);
      if (!ownsSet(pid, t.g)) why.push(`Para construir, feche o conjunto ${GROUPS[t.g].n}.`);
      else if (GROUP_TILES[t.g].some((j) => game.props[j].m))
        why.push('Para construir, resgate antes as hipotecas do conjunto.');
      else if (P.h >= 5) why.push('Já tem hotel: não dá pra construir mais.');
      else if (game.cfg.even && P.h > mn)
        why.push(`Construção uniforme: construa antes em ${nm(GROUP_TILES[t.g].find((j) => game.props[j].h === mn))}.`);
      else if (game.players[pid].money < houseCost(i)) why.push('Dinheiro insuficiente para construir.');
      if (P.h === 0) why.push('Esta cidade não tem casas para vender.');
      else if (game.cfg.even && P.h < mx)
        why.push(
          `Construção uniforme: venda antes em ${nm(GROUP_TILES[t.g].find((j) => game.props[j].h === mx))}, que tem mais casas.`,
        );
      if (GROUP_TILES[t.g].some((j) => game.props[j].h > 0))
        why.push('Para hipotecar ou vender a cidade, venda antes todas as casas do conjunto.');
    }
    if (P.m && game.players[pid].money < redeemCost(i)) why.push('Dinheiro insuficiente para resgatar a hipoteca.');
    if (why.length) acts += `<div class="note" style="font-size:13px">${why.join('<br>')}</div>`;
  }
  const html = `<div class="ph" style="--g:${col}"><small>${t.k === 'prop' ? escapeHtml(GROUPS[t.g].n) + (t.uf ? ' · ' + t.uf : '') : t.k === 'air' ? `<span class="cap">${currentMap().station.one}</span>` : t.ic === 'bolt' || t.ic === 'drop' ? 'Companhia' : 'Atração'}</small><h3 class="f">${t.n}</h3></div>
    ${o ? `<div class="who">${avatar(o)}Dono: ${escapeHtml(o.name)}${paidTxt(i) ? ', ' + paidTxt(i) : ''}${P.m ? ', hipotecada' : ''}${P.h ? `, ${P.h === 5 ? 'hotel' : P.h + ' casa' + (P.h > 1 ? 's' : '')}` : ''}</div>` : '<div class="who">Sem dono</div>'}
    <table class="rt">${rows}</table>
    <div class="facts"><div><small>Preço</small>${formatMoney(t.p)}</div><div><small>${t.k === 'prop' ? 'Casa/hotel' : 'Hipoteca'}</small>${t.k === 'prop' ? formatMoney(houseCost(i)) : formatMoney(mortgageValue(i))}</div><div><small>${t.k === 'prop' ? 'Hipoteca' : 'Resgate'}</small>${t.k === 'prop' ? formatMoney(mortgageValue(i)) : formatMoney(redeemCost(i))}</div></div>
    ${acts}<button class="btn ghost" data-a="close">Fechar</button>`;
  openModal(html, { kind: 'prop', ref: i });
}
function specialCard(i) {
  const t = TILES[i];
  const txt = {
    go: 'Passou ou parou aqui, recebe R$ 200.',
    jail: 'Só de passagem? Você está visitando. Preso: tire dupla, pague R$ 50 ou use o Habeas corpus. Na 3ª falha, paga e sai.',
    free:
      game && game.cfg.pot
        ? `Quem parar aqui leva o ${currentMap().pot}: ${formatMoney(game.pot)} agora.`
        : 'Descanse. Nada acontece.',
    gojail: 'Vá direto para a Prisão, sem passar pelo Início.',
    chance: `Tire uma carta de ${currentMap().decks.s}: pode ajudar ou atrapalhar.`,
    chest: `Tire uma carta de ${currentMap().decks.t}.`,
    tax: `Pague ${formatMoney(t.a || 0)}${game && game.cfg.pot ? ` (vai pro ${currentMap().pot})` : ''}.`,
  }[t.k];
  openModal(
    `<div class="ph" style="--g:#3d3270"><h3 class="f">${t.n}</h3></div><p style="text-align:center;color:var(--ink)">${txt}</p><button class="btn ghost" data-a="close">Fechar</button>`,
  );
}
// construção em rodada: 1 casa em cada cidade do conjunto (respeita a construção uniforme)
function buildRound(pid, g) {
  let n = 0;
  const order = [...GROUP_TILES[g]].sort((a, b) => game.props[a].h - game.props[b].h);
  const target = Math.min(...order.map((j) => game.props[j].h)) + 1;
  for (const j of order) {
    if (game.props[j].h < target && buildHouse(pid, j)) n++;
  }
  return n;
}
function sellRound(pid, g) {
  let n = 0;
  const order = [...GROUP_TILES[g]].sort((a, b) => game.props[b].h - game.props[a].h);
  const target = Math.max(...order.map((j) => game.props[j].h)) - 1;
  for (const j of order) {
    if (game.props[j].h > target && sellHouse(pid, j)) n++;
  }
  return n;
}
function setsPanel(pid) {
  const gs = [];
  for (let g = 0; g < 8; g++) if (ownsSet(pid, g)) gs.push(g);
  if (!gs.length) return '';
  return `<div><span class="lbl">Construir rápido</span><div class="plist">${gs
    .map((g) => {
      const hs = GROUP_TILES[g].map((j) => game.props[j].h),
        mn = Math.min(...hs),
        mx = Math.max(...hs),
        mort = GROUP_TILES[g].some((j) => game.props[j].m);
      const n = GROUP_TILES[g].filter((j) => game.props[j].h === mn && game.props[j].h < 5).length,
        price = houseCost(GROUP_TILES[g][0]),
        cost = n * price,
        canB = !mort && mn < 5 && game.players[pid].money >= price,
        canS = mx > 0;
      const lab = mn === 4 ? 'Hotel em cada' : '+1 casa em cada';
      return `<div class="pi" style="cursor:default;flex-wrap:wrap"><span class="sq" style="--g:${GROUPS[g].c}"></span><span class="x">${escapeHtml(GROUPS[g].n)}<small style="display:block;color:var(--mut);font:700 11px Asap,sans-serif">${GROUP_TILES[g].map((j) => escapeHtml(TILES[j].s || TILES[j].n) + ' ' + (game.props[j].h === 5 ? 'hotel' : game.props[j].h)).join(' · ')}${mort ? ' · tem hipoteca' : ''}</small></span>
      <button class="btn sm ok" data-a="bround" data-g="${g}" ${canB ? '' : 'disabled'}>${lab} ${mn < 5 ? formatMoney(cost) : ''}</button><button class="btn sm" data-a="sround" data-g="${g}" ${canS ? '' : 'disabled'}>Vender 1 de cada</button></div>`;
    })
    .join('')}</div></div>`;
}
function portfolio(pid) {
  const p = game.players[pid],
    own = ownedBy(pid);
  const isMe = canManageNow() && currentPlayer().id === pid;
  const quick = isMe ? setsPanel(pid) : '';
  const list = own.length
    ? own
        .map((i) => {
          const t = TILES[i],
            P = game.props[i];
          return `<button class="pi" data-a="tile" data-i="${i}"><span class="sq" style="--g:${t.k === 'prop' ? GROUPS[t.g].c : '#64748b'}"></span><span class="x">${t.n}</span><span class="m">${[P.m ? 'hipotecada' : P.h === 5 ? 'hotel' : P.h ? P.h + ' casa' + (P.h > 1 ? 's' : '') : t.k === 'prop' && ownsSet(pid, t.g) ? 'conjunto' : '', paidTxt(i)].filter(Boolean).join(' · ')}</span></button>`;
        })
        .join('')
    : '<p style="text-align:center">Nenhuma cidade ainda.</p>';
  openModal(
    `<div style="display:flex;align-items:center;gap:10px">${avatar(p, 38)}<div style="flex:1"><h3>${escapeHtml(p.name)}</h3><p>Saldo ${formatMoney(p.money)} · Patrimônio ${formatMoney(netWorth(p))}${p.free.length ? ' · ' + p.free.length + ' Habeas corpus' : ''}</p></div></div>
    ${isMe && game.phase === 'debt' ? `<div class="note bad">Você deve ${formatMoney(-p.money)}. Toque numa cidade para vender casas, hipotecar ou vender a cidade ao banco.</div>` : isMe ? '<p>Toque numa cidade para construir, vender ou hipotecar.</p>' : ''}
    ${canSeeMission(p) ? `<div class="mbox"><small>Missão secreta (${(game.missN[pid] || 0) + 1} de 3)</small>${missionText(p)}${MISSIONS[game.miss[pid].i].pg(p, game.miss[pid].a, game.miss[pid].b) ? ` · <span style="color:var(--mut)">${MISSIONS[game.miss[pid].i].pg(p, game.miss[pid].a, game.miss[pid].b)}</span>` : ''}</div>` : ''}
    ${quick}<div class="plist">${list}</div><button class="btn ghost" data-a="close">Fechar</button>`,
    { kind: 'port', ref: pid },
  );
}
function openAuction() {
  openModal('<div id="auc"></div>', { lock: true, kind: 'auction' });
  renderAuction();
}
function renderAuction() {
  const a = game && game.auc,
    box = $('#auc');
  if (!a || !box) return;
  const t = TILES[a.i],
    lead = a.lead != null ? game.players[a.lead] : null;
  const humans = activePlayers().filter((p) => (NET.on ? isMine(p) : !p.isBot));
  box.innerHTML = `<div style="display:grid;gap:14px"><div class="ph" style="--g:${t.k === 'prop' ? GROUPS[t.g].c : '#475569'}"><small>Leilão · vale ${formatMoney(t.p)}</small><h3 class="f">${t.n}</h3></div>
    <div class="abid"><span style="color:var(--mut);font-weight:800;font-size:13px">Maior lance</span><span class="v">${formatMoney(a.bid)}</span><span class="who">${lead ? `${avatar(lead)}${escapeHtml(lead.name)}` : 'Ninguém ainda'}</span></div>
    <div class="tbar"><i id="abar"></i></div>
    ${humans.map((p) => `<div class="brow">${avatar(p)}<span class="x">${escapeHtml(p.name)}<br><span style="color:var(--mut);font-size:12px">${formatMoney(p.money)}</span></span>${[10, 50, 100].map((v) => `<button class="btn ${v === 10 ? 'gold' : ''}" data-a="bid" data-id="${p.id}" data-v="${v}" ${a.lead === p.id || a.bid + v > p.money ? 'disabled' : ''}>+${v}</button>`).join('')}</div>`).join('')}
    <p style="text-align:center;font-size:13px">Cada lance reinicia o tempo. Quando a barra zerar, o maior lance leva.</p></div>`;
  aucTick();
}
