// =====================================================================
// RENDERIZAÇÃO
// =====================================================================
const DIE_PIPS = { 1: [4], 2: [2, 6], 3: [2, 4, 6], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
const FACE_ROTATION = { 1: [0, 0], 6: [0, 180], 3: [0, -90], 4: [0, 90], 2: [-90, 0], 5: [90, 0] };
const FACE_POSITION = {
  1: 'translateZ(H)',
  6: 'rotateY(180deg) translateZ(H)',
  3: 'rotateY(90deg) translateZ(H)',
  4: 'rotateY(-90deg) translateZ(H)',
  2: 'rotateX(90deg) translateZ(H)',
  5: 'rotateX(-90deg) translateZ(H)',
};
let cubeSpin = [0, 0],
  shownDice = '';
function buildCubes() {
  for (const id of ['d1', 'd2']) {
    const c = $('#' + id);
    c.innerHTML = [1, 2, 3, 4, 5, 6]
      .map(
        (v) =>
          `<div class="die" style="transform:${FACE_POSITION[v].replace('H', 'calc(var(--d)/2)')}">${dieHTML(v)}</div>`,
      )
      .join('');
  }
}
function rotateDie(k, v, anim) {
  const c = $('#d' + (k + 1)),
    [x, y] = FACE_ROTATION[v];
  c.style.transition = anim ? 'transform .75s cubic-bezier(.15,.85,.25,1)' : 'none';
  c.style.transform = `rotateX(${x - 18 + cubeSpin[k] * 360}deg) rotateY(${y + 22 + cubeSpin[k] * 720}deg)`;
}
const dieHTML = (v) =>
  Array.from({ length: 9 }, (_, k) => `<i class="${DIE_PIPS[v].includes(k) ? 'pp' : ''}"></i>`).join('');
function gridPos(i) {
  const L = boardSize / 4,
    E = L + 1; // lado do tabuleiro (10 ou 12) e última linha/coluna
  if (i <= L) return { r: E, c: E - i, s: i % L ? 'b' : 'k' };
  if (i <= 2 * L) return { r: 2 * L + 1 - i, c: 1, s: i === 2 * L ? 'k' : 'l' };
  if (i <= 3 * L) return { r: 1, c: i - 2 * L + 1, s: i === 3 * L ? 'k' : 't' };
  return { r: i - 3 * L + 1, c: E, s: 'r' };
}
let tileEls = [];
function buildBoard() {
  const b = $('#board');
  b.querySelectorAll('.tile').forEach((e) => e.remove());
  tileEls = [];
  TILES.forEach((t, i) => {
    const g = gridPos(i),
      el = document.createElement('button');
    el.className = 'tile ' + g.s;
    el.style.gridRow = g.r;
    el.style.gridColumn = g.c;
    el.dataset.a = 'tile';
    el.dataset.i = i;
    el.setAttribute('aria-label', t.n);
    const nm = escapeHtml(t.s || t.n),
      sm = (t.s || t.n).split(' ').some((w) => w.length > 8) ? ' sm' : '';
    if (g.s === 'k') {
      el.classList.add('corner');
      const sub = { go: '+R$200', jail: 'visitas', free: '', gojail: '' }[t.k];
      const col = { go: '#22c55e', jail: 'var(--tink)', free: '#f59e0b', gojail: '#4f7bff' }[t.k];
      el.innerHTML = `<span class="ti" style="--ic:${col}">${ICON[t.k]}</span><span class="nm">${nm}</span><span class="sub" ${t.k === 'free' ? 'id="potTile"' : ''}>${sub}</span>`;
    } else if (t.k === 'prop') {
      el.innerHTML = `<i class="ob"></i><div class="band" style="--g:${GROUPS[t.g].c}"></div><div class="tb"><span class="sg">${t.uf || INITIALS[t.n]}</span><span class="nm${sm}">${nm}</span><span class="pr"></span></div>`;
    } else {
      let ic = '';
      if (t.k === 'chance') ic = `<span class="ti" style="--ic:#1f8fd6">${ICON.wave}</span>`;
      else if (t.k === 'chest') ic = `<span class="ti" style="--ic:#e0457b">${ICON.flag}</span>`;
      else if (t.k === 'tax')
        ic = `<span class="ti" style="--ic:#c2410c">${t.a >= 200 ? '<span class="tbig" style="--ic:#c2410c;width:100%;height:100%;font-size:1.7cqw">IR</span>' : ICON.gem}</span>`;
      else if (t.k === 'air') ic = `<span class="ti" style="--ic:var(--tmut)">${ICON[t.ic || 'air']}</span>`;
      else if (t.k === 'util')
        ic = `<span class="ti" style="--ic:${{ bolt: '#eab308', star: '#e0457b', ship: '#1f8fd6' }[t.ic] || '#0ea5e9'}">${ICON[t.ic]}</span>`;
      el.innerHTML = `${isOwn(i) ? '<i class="ob"></i>' : ''}<div class="tb">${ic}<span class="nm${sm}">${nm}</span>${isOwn(i) ? '<span class="pr"></span>' : t.k === 'tax' ? `<span class="pr">-${shortMoney(t.a)}</span>` : ''}</div>`;
    }
    b.insertBefore(el, $('#tok'));
    tileEls[i] = el;
  });
}
function renderTiles() {
  for (const i of OWNABLE) {
    const el = tileEls[i],
      P = game.props[i],
      o = P.o != null ? game.players[P.o] : null,
      t = TILES[i];
    el.classList.toggle('own', !!o);
    el.classList.toggle('mort', P.m);
    el.style.setProperty('--oc', o ? o.color : 'transparent');
    if (o && el.dataset.face !== o.av) {
      el.dataset.face = o.av;
      el.querySelector('.ob').innerHTML = avatarArt(o.av);
    }
    let txt = shortMoney(t.p);
    if (o) txt = P.m ? 'HIP' : t.k === 'util' ? (countKind(o.id, 'util') === 2 ? '10×' : '4×') : shortMoney(rentOf(i));
    el.querySelector('.pr').textContent = txt;
    if (t.k === 'prop') {
      const h = P.h;
      el.querySelector('.band').innerHTML = h === 5 ? HOTEL_ICON : HOUSE_ICON.repeat(h);
    }
  }
  tileEls.forEach((el, i) => el.classList.toggle('hl', i === game.land));
  const pt = $('#potTile');
  if (pt) pt.textContent = game.cfg.pot && game.pot > 0 ? shortMoney(game.pot) : '';
}
const TOKEN_OFFSETS = {
  8: [
    [-0.7, -0.62],
    [0, -0.62],
    [0.7, -0.62],
    [-0.7, 0],
    [0.7, 0],
    [-0.7, 0.62],
    [0, 0.62],
    [0.7, 0.62],
  ],
  7: [
    [-0.7, -0.62],
    [0, -0.62],
    [0.7, -0.62],
    [0, 0],
    [-0.7, 0.62],
    [0, 0.62],
    [0.7, 0.62],
  ],
  1: [[0, 0]],
  2: [
    [-0.55, 0],
    [0.55, 0],
  ],
  3: [
    [-0.55, -0.45],
    [0.55, -0.45],
    [0, 0.5],
  ],
  4: [
    [-0.55, -0.5],
    [0.55, -0.5],
    [-0.55, 0.5],
    [0.55, 0.5],
  ],
  5: [
    [-0.6, -0.55],
    [0.6, -0.55],
    [0, 0],
    [-0.6, 0.55],
    [0.6, 0.55],
  ],
  6: [
    [-0.6, -0.6],
    [0.6, -0.6],
    [-0.6, 0],
    [0.6, 0],
    [-0.6, 0.6],
    [0.6, 0.6],
  ],
};
function renderTokens() {
  if (!game) return;
  const board = $('#board'),
    wrap = $('#tok'),
    bw = board.clientWidth;
  if (!bw) return;
  const size = bw * 0.036,
    by = {};
  for (const p of activePlayers()) (by[p.pos] = by[p.pos] || []).push(p);
  for (const p of game.players) {
    let el = wrap.querySelector(`[data-p="${p.id}"]`);
    if (!el) {
      el = document.createElement('div');
      el.className = 'tk';
      el.dataset.p = p.id;
      el.innerHTML = `<b><i>${avatarArt(p.av)}</i></b>`;
      el.style.setProperty('--c', p.color);
      wrap.appendChild(el);
    }
    if (p.bk) {
      el.hidden = true;
      continue;
    }
    el.hidden = false;
    const te = tileEls[p.pos],
      list = by[p.pos],
      k = list.indexOf(p),
      n = list.length,
      side = gridPos(p.pos).s;
    const x0 = te.offsetLeft,
      y0 = te.offsetTop,
      w = te.offsetWidth,
      h = te.offsetHeight;
    let cx, cy;
    if (side === 'k') {
      const o = TOKEN_OFFSETS[Math.min(n, 8)][Math.min(k, 7)];
      const a =
        p.pos === jailPos() && p.jail
          ? [0.5, 0.36]
          : {
              [0]: [0.24, 0.22],
              [jailPos()]: [0.76, 0.22],
              [vacationPos()]: [0.76, 0.78],
              [goToJailPos()]: [0.24, 0.78],
            }[p.pos];
      cx = x0 + w * a[0] + o[0] * size * 0.8;
      cy = y0 + h * a[1] + o[1] * size * 0.8;
    } else {
      const row = Math.floor(k / 2),
        rc = Math.min(2, n - row * 2),
        al = ((k % 2) - (rc - 1) / 2) * size * 0.95,
        inw = row * size * 0.9;
      if (side === 'b') {
        cx = x0 + w / 2 + al;
        cy = y0 + h * 0.115 - inw;
      } else if (side === 't') {
        cx = x0 + w / 2 + al;
        cy = y0 + h * 0.885 + inw;
      } else if (side === 'l') {
        cx = x0 + w * 0.885 + inw;
        cy = y0 + h / 2 + al;
      } else {
        cx = x0 + w * 0.115 - inw;
        cy = y0 + h / 2 + al;
      }
    }
    const x = cx - size / 2,
      y = cy - size / 2;
    el.style.transform = `translate(${x}px,${y}px)`;
    el.classList.toggle('me', p === currentPlayer() && game.phase !== 'over');
  }
}
const OX_ICON =
  '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M3 5c1.5 2.5 3.5 3.5 5.5 3.5h7C17.5 8.5 19.5 7.5 21 5c.4 2.8-.6 5-3 6v4.5c0 2.5-2.7 4.5-6 4.5s-6-2-6-4.5V11C3.6 10 2.6 7.8 3 5zm6.3 7.2a1.2 1.2 0 100 2.4 1.2 1.2 0 000-2.4zm5.4 0a1.2 1.2 0 100 2.4 1.2 1.2 0 000-2.4z"/></svg>';
function renderBoi() {
  const w = $('#w3');
  if (!w) return;
  w.hidden = !game.cfg.boi;
  if (!game.cfg.boi) return;
  const v = game.boi || 0;
  w.classList.toggle('money', v === 6);
  w.classList.toggle('idle', !v);
  w.innerHTML = !v ? OX_ICON : v <= 3 ? '+' + v : v === 6 ? 'R$50' : OX_ICON;
  w.title = !v
    ? 'Dado do Boi'
    : v <= 3
      ? `Anda +${v}`
      : v === 6
        ? 'Ganha R$ 50'
        : 'O Boi leva até a próxima propriedade à venda';
}
function renderDice(anim) {
  renderBoi();
  const k = game.dice.join();
  if (k === shownDice && !anim) return;
  shownDice = k;
  if (anim) {
    cubeSpin[0] += 2;
    cubeSpin[1] += 3;
  }
  rotateDie(0, game.dice[0], anim);
  rotateDie(1, game.dice[1], anim);
}
function renderCenter() {
  const p = currentPlayer();
  renderDice();
  $('#cturn').innerHTML =
    game.phase === 'over' ? 'Fim de jogo' : `${avatar(p)}${escapeHtml(p.name)}${p.jail ? ' (preso)' : ''}`;
  $('#cpot').innerHTML = game.cfg.pot
    ? `${game.cfg.map === 'ma' ? 'Cofre dos Lençóis' : 'Cofre das Férias'}: <b>${formatMoney(game.pot)}</b>`
    : '';
  $('#clog').innerHTML = game.log
    .slice(0, 4)
    .map((l) => `<div>${logToHtml(l)}</div>`)
    .join('');
  $('#hist').innerHTML =
    '<h4>Histórico</h4>' +
    game.log
      .slice(0, 14)
      .map((l) => `<div>${logToHtml(l)}</div>`)
      .join('');
  $('#round').innerHTML = `<span class="rl">Rodada </span>${game.round}${game.cfg.lim ? '/' + game.cfg.lim : ''}`;
  const cf = $('#cfest');
  if (game.fest && game.phase !== 'over') {
    cf.hidden = false;
    cf.innerHTML = `<b>${FESTIVALS[game.fest.i].n}</b>${FESTIVALS[game.fest.i].d()}`;
  } else cf.hidden = true;
}
