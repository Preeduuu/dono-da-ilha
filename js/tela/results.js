// =====================================================================
// FIM DE PARTIDA: classificação, gráfico do patrimônio e títulos
// =====================================================================
/** Guarda o patrimônio de cada um, uma linha por rodada: [rodada, [valores]]. */
function noteWealth() {
  const history = (game.wealth = game.wealth || []);
  const row = [game.round, game.players.map((p) => (p.bk ? 0 : netWorth(p)))];
  if (history.at(-1)?.[0] === game.round) history[history.length - 1] = row;
  else history.push(row);
}

/** Do primeiro ao último: quem ficou, por patrimônio, e depois quem faliu por último. */
function finalRanking() {
  const standing = activePlayers().sort(
    (a, b) => (b.id === game.champ) - (a.id === game.champ) || netWorth(b) - netWorth(a),
  );
  const bankrupted = [...game.out].reverse().map((id) => game.players[id]);
  return [...standing, ...bankrupted];
}
function rankingHTML(ranking) {
  const row = (p, k) =>
    `<li><span class="n">${k + 1}º</span>${avatar(p)}<span class="x">${escapeHtml(p.name)}</span><span>${p.bk ? 'Faliu' : formatMoney(netWorth(p))}</span></li>`;
  return `<ol class="rank">${ranking.map(row).join('')}</ol>`;
}

// ---- gráfico ----
const CHART = { width: 480, height: 210, left: 46, right: 30, top: 12, bottom: 24 };
/** Número redondo logo acima do maior valor, para a escala. */
function niceCeiling(value) {
  const step = 10 ** Math.floor(Math.log10(Math.max(value, 1)));
  return [1, 2, 2.5, 5, 10].map((m) => m * step).find((v) => v >= value);
}
function chartScale(rows) {
  const top = niceCeiling(Math.max(...rows.flatMap(([, values]) => values)));
  const { width, height, left, right, top: y0, bottom } = CHART;
  return {
    top,
    x: (k) => left + (k / Math.max(1, rows.length - 1)) * (width - left - right),
    y: (value) => height - bottom - (Math.max(0, value) / top) * (height - bottom - y0),
  };
}
function wealthChart() {
  const rows = game.wealth || [];
  if (rows.length < 3) return '';
  const { x, y, top } = chartScale(rows),
    last = rows.length - 1;
  const money = (v) => (v >= 1000 ? `${(v / 1000).toLocaleString('pt-BR')} mil` : v);
  const grid = [0, top / 2, top]
    .map(
      (v) =>
        `<path class="grid" d="M${CHART.left} ${y(v)}H${CHART.width - CHART.right}"/><text x="${CHART.left - 6}" y="${y(v) + 4}" text-anchor="end">${money(v)}</text>`,
    )
    .join('');
  const rounds = [0, Math.floor(last / 2), last]
    .map((k) => `<text x="${x(k)}" y="${CHART.height - 6}" text-anchor="middle">${rows[k][0]}</text>`)
    .join('');
  const line = (p) =>
    `<path class="serie" d="M${rows.map(([, values], k) => `${x(k).toFixed(1)} ${y(values[p.id]).toFixed(1)}`).join('L')}" stroke="${p.color}"/>`;
  const faces = [...game.players]
    .sort((a, b) => rows[last][1][a.id] - rows[last][1][b.id])
    .map(
      (p) =>
        `<svg x="${x(last) - 2}" y="${y(rows[last][1][p.id]) - 9}" width="18" height="18" viewBox="0 0 40 40" style="--c:${p.color}"><use href="#av-${safeAvatar(p.av)}"/></svg>`,
    )
    .join('');
  const table = `<details class="numbers"><summary>Ver os números</summary><div class="scroll"><table><thead><tr><th>Rodada</th>${game.players.map((p) => `<th>${escapeHtml(p.name)}</th>`).join('')}</tr></thead><tbody>${rows.map(([round, values]) => `<tr><th>${round}</th>${values.map((v) => `<td>${v.toLocaleString('pt-BR')}</td>`).join('')}</tr>`).join('')}</tbody></table></div></details>`;
  return `<section><h4>Patrimônio por rodada, em R$</h4>
    <div class="chart" id="wchart"><svg viewBox="0 0 ${CHART.width} ${CHART.height}" role="img" aria-label="Patrimônio de cada jogador por rodada. Os números estão na tabela abaixo.">${grid}${rounds}${game.players.map(line).join('')}${faces}<path class="cursor" id="wcursor" hidden/></svg><div class="tipbox" id="wtip" hidden></div></div>${table}</section>`;
}
/** Passar o dedo ou o mouse mostra os valores daquela rodada. */
function followChart(event) {
  const box = event.target.closest?.('#wchart');
  if (!box) return;
  const rows = game.wealth,
    { x } = chartScale(rows),
    area = box.getBoundingClientRect();
  const at = ((event.clientX - area.left) / area.width) * CHART.width,
    k = Math.max(
      0,
      Math.min(rows.length - 1, Math.round(((at - x(0)) / (x(rows.length - 1) - x(0))) * (rows.length - 1))),
    );
  const [round, values] = rows[k];
  const cursor = $('#wcursor'),
    tip = $('#wtip');
  cursor.removeAttribute('hidden');
  cursor.setAttribute('d', `M${x(k)} ${CHART.top}V${CHART.height - CHART.bottom}`);
  tip.hidden = false;
  tip.innerHTML = `<b>Rodada ${round}</b>${[...game.players]
    .sort((a, b) => values[b.id] - values[a.id])
    .map((p) => `<span>${avatar(p, 16)}${escapeHtml(p.name)}<em>${formatMoney(values[p.id])}</em></span>`)
    .join('')}`;
  tip.style[x(k) > CHART.width / 2 ? 'left' : 'right'] = '0';
  tip.style[x(k) > CHART.width / 2 ? 'right' : 'left'] = 'auto';
}
document.addEventListener('pointermove', followChart);
document.addEventListener('pointerdown', followChart);

// ---- títulos ----
const plural = (one, many) => (v) => `${v} ${v === 1 ? one : many}`;
const TITLES = [
  ['Rei do aluguel', (s) => s.rr, (v) => `recebeu ${formatMoney(v)}`],
  ['Bolso furado', (s) => s.rp, (v) => `pagou ${formatMoney(v)} de aluguel`],
  ['Mestre de obras', (s) => s.build, plural('construção', 'construções')],
  ['Mão aberta', (s) => s.buy, plural('compra', 'compras')],
  ['Freguês da Prisão', (s) => s.jail, plural('visita', 'visitas')],
];
function titlesHTML() {
  const rows = TITLES.map(([title, count, describe]) => {
    const best = Math.max(...game.players.map((p) => count(statsOf(p.id))));
    const owners = game.players.filter((p) => count(statsOf(p.id)) === best);
    if (!best || owners.length > 2) return '';
    return `<li>${owners.map((p) => avatar(p, 26)).join('')}<span><b>${title}</b>${owners.map((p) => escapeHtml(p.name)).join(' e ')}, ${describe(best)}</span></li>`;
  });
  const [city, earned] = Object.entries(game.tileRent).sort((a, b) => b[1] - a[1])[0] || [];
  if (city)
    rows.push(
      `<li><i class="sq" style="--g:${tileColor(city)}"></i><span><b>Ponto de ouro</b>${TILES[city].n} rendeu ${formatMoney(earned)}</span></li>`,
    );
  return rows.some(Boolean)
    ? `<section><h4>Títulos da partida</h4><ul class="titles">${rows.join('')}</ul></section>`
    : '';
}

// ---- encerramento ----
function gameOver(reason) {
  game.phase = 'over';
  clearInterval(auctionTimer);
  auctionTimer = null;
  game.auc = null;
  noteWealth();
  const winner = finalRanking()[0];
  log(`${nameTag(winner)} venceu a partida!`);
  playSound('win');
  burst(`${escapeHtml(winner.name)} venceu!`, '', winner.color, true);
  store.del(KEY_SAVE);
  if (NET.on) forgetSeat();
  lastSave = null;
  recordMatch();
  render();
  showResults(
    reason,
    '<button class="btn gold" data-a="again">Jogar de novo</button><button class="btn" data-a="toLobby">Menu</button>',
  );
}
function showResults(reason, buttons) {
  const ranking = finalRanking();
  openModal(
    `<div class="winner">${avatar(ranking[0], 76)}<h3 class="f">${escapeHtml(ranking[0].name)} é dono da ilha</h3>${reason ? `<p>${escapeHtml(reason)}</p>` : ''}</div>
    ${rankingHTML(ranking)}${wealthChart()}${titlesHTML()}<div class="row">${buttons}</div>`,
    { lock: true, kind: 'over' },
  );
}
