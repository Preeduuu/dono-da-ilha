// =====================================================================
// MISSÕES SECRETAS
// =====================================================================
const MISSIONS = [
  {
    k: 'set',
    r: 400,
    n: (a) => `Fechar o conjunto ${GROUPS[a].n}`,
    ok: (p, a) => ownsSet(p.id, a),
    pg: (p, a) => `${GROUP_TILES[a].filter((j) => game.props[j].o === p.id).length}/${GROUP_TILES[a].length}`,
  },
  {
    k: 'air',
    r: 300,
    n: () => `Ter 2 ${game.cfg.map === 'ma' ? 'radiolas' : 'aeroportos'}`,
    ok: (p) => countKind(p.id, 'air') >= 2,
    pg: (p) => `${countKind(p.id, 'air')}/2`,
  },
  {
    k: 'h3',
    r: 300,
    n: () => 'Ter 3 casas construídas',
    ok: (p) => houseCount(p) >= 3,
    pg: (p) => `${Math.min(3, houseCount(p))}/3`,
  },
  {
    k: 'cash',
    r: 300,
    n: (a) => `Juntar ${formatMoney(a)} em dinheiro`,
    ok: (p, a) => p.money >= a,
    pg: (p, a) => `${formatMoney(Math.max(0, p.money))} de ${formatMoney(a)}`,
  },
  {
    k: 'own',
    r: 300,
    n: (a) => `Ter ${a} propriedades`,
    ok: (p, a) => ownedBy(p.id).length >= a,
    pg: (p, a) => `${ownedBy(p.id).length}/${a}`,
  },
  {
    k: 'rent',
    r: 300,
    n: () => 'Receber R$ 600 de aluguel',
    ok: (p, a, b) => statsOf(p.id).rr - b >= 600,
    pg: (p, a, b) => `${formatMoney(Math.min(600, statsOf(p.id).rr - b))} de R$ 600`,
  },
  {
    k: 'hotel',
    r: 500,
    n: () => 'Construir um hotel',
    ok: (p) => ownedBy(p.id).some((i) => game.props[i].h === 5),
    pg: () => '',
  },
];
const houseCount = (p) => ownedBy(p.id).reduce((s, i) => s + game.props[i].h, 0);
function drawMission(p) {
  for (let t = 0; t < 30; t++) {
    const i = randomInt(MISSIONS.length),
      m = MISSIONS[i];
    const a =
      m.k === 'set'
        ? randomInt(8)
        : m.k === 'cash'
          ? Math.max(2000, Math.ceil((p.money + 900) / 100) * 100)
          : m.k === 'own'
            ? Math.max(6, ownedBy(p.id).length + 3)
            : 0;
    const b = m.k === 'rent' ? statsOf(p.id).rr : 0;
    if (game.miss[p.id] && game.miss[p.id].i === i) continue;
    if (m.k === 'hotel' && !(game.missN[p.id] >= 1)) continue;
    if (m.ok(p, a, b)) continue;
    return { i, a, b };
  }
  return null;
}
function checkMissions() {
  if (!game || !game.cfg.miss || !game.miss || NET.role === 'client' || game.phase === 'over') return;
  for (const p of activePlayers()) {
    const m = game.miss[p.id];
    if (!m) continue;
    const M = MISSIONS[m.i];
    if (!M.ok(p, m.a, m.b)) continue;
    p.money += M.r;
    game.missN[p.id] = (game.missN[p.id] || 0) + 1;
    log(`${nameTag(p)} cumpriu a missão secreta: ${M.n(m.a)} (+${formatMoney(M.r)})`);
    burst('Missão cumprida!', `${escapeHtml(p.name)}: ${M.n(m.a)} (+${formatMoney(M.r)})`, '#7a5cff', true);
    playSound('win');
    game.miss[p.id] = game.missN[p.id] < 3 ? drawMission(p) : null;
  }
}
const missionText = (p) => {
  const m = game.miss && game.miss[p.id];
  if (!m) return '';
  const M = MISSIONS[m.i];
  return `${M.n(m.a)} (+${formatMoney(M.r)})`;
};
function canSeeMission(p) {
  if (!game.cfg.miss || !game.miss || !game.miss[p.id]) return false;
  if (NET.on) return isMine(p);
  if (game.cfg.mode === 'bots') return !p.isBot;
  return p === currentPlayer();
}
