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
    if (t.k === 'prop') acts += houseShop(pid, t.g, i);
    acts += `<div class="row"><button class="btn ghost" data-a="sellcAsk" data-i="${i}" ${canSellCity(pid, i) ? '' : 'disabled'}>Vender ao banco +${formatMoney(bankValue(i))}</button>`;
    if (game.cfg.mort)
      acts += P.m
        ? `<button class="btn gold" data-a="unmort" data-i="${i}" ${canRedeem(pid, i) ? '' : 'disabled'}>Resgatar hipoteca -${formatMoney(redeemCost(i))}</button>`
        : `<button class="btn" data-a="mort" data-i="${i}" ${canMortgage(pid, i) ? '' : 'disabled'}>Hipotecar +${formatMoney(mortgageValue(i))}</button>`;
    acts += '</div>';
    const why = [];
    if (t.k === 'prop') {
      const broke = game.players[pid].money < houseCost(i);
      if (!ownsSet(pid, t.g)) why.push(`Para construir, feche o conjunto ${GROUPS[t.g].n}.`);
      else if (GROUP_TILES[t.g].some((j) => game.props[j].m))
        why.push('Para construir, resgate antes as hipotecas do conjunto.');
      else if (P.h >= 5) why.push('Já tem hotel: não dá pra construir mais.');
      else if (broke) why.push('Dinheiro insuficiente para construir.');
      else if (game.cfg.even) why.push('Construção uniforme: as casas se dividem por igual no conjunto.');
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
    jail:
      'Só de passagem? Você está visitando. Preso: tire dupla, pague R$ 50 ou use o Habeas corpus. Na 3ª falha, paga e sai.' +
      (game?.cfg.jail ? ' Enquanto isso, não cobra aluguel.' : ''),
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
/** Quantidade escolhida em cada ficha: "i12" é uma cidade, "g3" um conjunto. */
let pickedHouses = {};
const levelName = (h) => (h === 5 ? 'hotel' : h);
/** Seletor de quantidade com os botões de construir e vender. */
function houseShop(pid, g, first) {
  const key = first == null ? `g${g}` : `i${first}`,
    target = first == null ? `data-g="${g}"` : `data-i="${first}"`,
    [build, sell] = first == null ? ['bround', 'sround'] : ['build', 'sell'];
  const toBuild = buildPlan(pid, g, first),
    toSell = sellPlan(pid, g, first),
    most = Math.max(toBuild.length, toSell.length);
  if (!most) return '';
  const n = Math.min(most, pickedHouses[key] || 1),
    price = houseCost(GROUP_TILES[g][0]);
  const step = (label, sign, side, to) =>
    `<button data-a="qty" data-id="${key}" data-s="${side}" data-v="${to}" aria-label="${label}" ${to < 1 || to > most ? 'disabled' : ''}>${sign}</button>`;
  const added = (i) => toBuild.slice(0, n).filter((j) => j === i).length;
  const after = GROUP_TILES[g]
    .filter(added)
    .map((i) => `${escapeHtml(TILES[i].s || TILES[i].n)} ${levelName(game.props[i].h + added(i))}`);
  return `<div class="shop"><div class="qty"><span>Quantas casas</span><span class="step">${step('Uma a menos', '\u2212', 'less', n - 1)}<b>${n}</b>${step('Uma a mais', '+', 'more', n + 1)}</span></div>
    <div class="row"><button class="btn ok" data-a="${build}" ${target} data-n="${n}" ${n > toBuild.length ? 'disabled' : ''}>Construir por ${formatMoney(n * price)}</button><button class="btn" data-a="${sell}" ${target} data-n="${n}" ${n > toSell.length ? 'disabled' : ''}>Vender por ${formatMoney(n * Math.round(price / 2))}</button></div>
    ${n <= toBuild.length ? `<small>Construindo, fica: ${after.join(', ')}</small>` : toBuild.length ? `<small>Dá para construir até ${toBuild.length}</small>` : ''}</div>`;
}
function setsPanel(pid) {
  const sets = GROUPS.map((_, g) => g).filter((g) => ownsSet(pid, g));
  if (!sets.length) return '';
  return `<div><span class="lbl">Casas nos seus conjuntos</span>${sets
    .map((g) => {
      const mortgaged = GROUP_TILES[g].some((i) => game.props[i].m),
        now = GROUP_TILES[g].map((i) => `${escapeHtml(TILES[i].s || TILES[i].n)} ${levelName(game.props[i].h)}`);
      return `<div class="setbox"><b><span class="sq" style="--g:${GROUPS[g].c}"></span>${escapeHtml(GROUPS[g].n)}</b><small>Agora: ${now.join(', ')}</small>
      ${mortgaged ? '<small>Para construir, resgate antes as hipotecas.</small>' : ''}${houseShop(pid, g) || (mortgaged ? '' : '<small>Falta dinheiro para construir.</small>')}</div>`;
    })
    .join('')}</div>`;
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
