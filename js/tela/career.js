// =====================================================================
// CARREIRA: placar e figurinhas de quem joga neste aparelho.
//    Fica só no navegador. Partidas no mesmo aparelho não contam,
//    porque o jogo não sabe quem é o dono do celular.
// =====================================================================
const KEY_CAREER = 'donoIlha.carreira.v1';
const EMPTY_CAREER = { matches: 0, wins: 0, streak: 0, bestStreak: 0, bestWorth: 0, stickers: [] };

/** Cada figurinha: nome, como ganhar e a condição, conferida no fim da partida. */
const STICKERS = [
  { k: 'estreia', av: 'cara', n: 'Pisou na ilha', d: 'Termine uma partida', when: () => true },
  { k: 'dono', av: 'coroa', n: 'Dono da ilha', d: 'Vença uma partida', when: (m) => m.won },
  { k: 'tres', av: 'boi', n: 'Boi campeão', d: 'Vença três seguidas', when: (m) => m.career.streak >= 3 },
  { k: 'espertos', av: 'gato', n: 'Gato escaldado', d: 'Vença bots Espertos', when: (m) => m.won && m.hardBots },
  {
    k: 'cheia',
    av: 'caranguejo',
    n: 'Caranguejada',
    d: 'Vença com 6 ou mais na mesa',
    when: (m) => m.won && m.table >= 6,
  },
  { k: 'hotel', av: 'palmeira', n: 'Hoteleiro', d: 'Acabe com 3 hotéis de pé', when: (m) => m.hotels >= 3 },
  { k: 'cores', av: 'flor', n: 'Jardim completo', d: 'Acabe com 3 conjuntos fechados', when: (m) => m.sets >= 3 },
  {
    k: 'radiola',
    av: 'radiola',
    n: 'Paredão',
    d: 'Seja dono das 4 radiolas ou aeroportos',
    when: (m) => m.stations === 4,
  },
  {
    k: 'aluguel',
    av: 'chapeu',
    n: 'Coronel',
    d: 'Receba R$ 3.000 de aluguel numa partida',
    when: (m) => m.stats.rr >= 3000,
  },
  {
    k: 'cadeia',
    av: 'bola',
    n: 'Saiu no segundo tempo',
    d: 'Vença depois de ir preso 2 vezes',
    when: (m) => m.won && m.stats.jail >= 2,
  },
  { k: 'missoes', av: 'guara', n: 'Voo certeiro', d: 'Cumpra as 3 missões secretas', when: (m) => m.missions >= 3 },
  { k: 'online', av: 'barco', n: 'Travessia', d: 'Termine uma partida online', when: (m) => m.online },
];

function loadCareer() {
  try {
    const saved = JSON.parse(store.get(KEY_CAREER)) || {};
    const count = (key) => Math.max(0, Math.floor(+saved[key] || 0));
    return {
      ...Object.fromEntries(['matches', 'wins', 'streak', 'bestStreak', 'bestWorth'].map((key) => [key, count(key)])),
      stickers: STICKERS.map((s) => s.k).filter((k) => Array.isArray(saved.stickers) && saved.stickers.includes(k)),
    };
  } catch (e) {
    return { ...EMPTY_CAREER, stickers: [] };
  }
}
/** Quem está jogando neste aparelho, ou null quando não dá para saber. */
function careerPlayer() {
  if (NET.on) return myPlayer() || null;
  return game.cfg.mode === 'bots' ? game.players.find((p) => !p.isBot) || null : null;
}
function recordMatch() {
  const me = careerPlayer();
  if (!me || tutorial) return;
  const career = loadCareer(),
    won = finalRanking()[0] === me;
  career.matches++;
  career.wins += won;
  career.streak = won ? career.streak + 1 : 0;
  career.bestStreak = Math.max(career.bestStreak, career.streak);
  career.bestWorth = Math.max(career.bestWorth, me.bk ? 0 : netWorth(me));
  const match = {
    won,
    career,
    stats: statsOf(me.id),
    table: game.players.length,
    online: NET.on,
    hardBots: game.players.some((p) => p.isBot && isSmart(p)),
    hotels: ownedBy(me.id).filter((i) => game.props[i].h === 5).length,
    sets: closedSets(me.id),
    stations: countKind(me.id, 'air'),
    missions: game.missN?.[me.id] || 0,
  };
  const earned = STICKERS.filter((s) => !career.stickers.includes(s.k) && s.when(match));
  career.stickers.push(...earned.map((s) => s.k));
  store.set(KEY_CAREER, JSON.stringify(career));
  earned.forEach((s, k) =>
    setTimeout(() => toast(`Figurinha nova: <b>${s.n}</b>`, { color: PLAYER_COLORS[2], av: s.av }, 1), 1200 + k * 900),
  );
}
function careerModal() {
  const c = loadCareer();
  const facts = [
    ['Partidas', c.matches],
    ['Vitórias', c.wins],
    ['Maior sequência', c.bestStreak],
    ['Maior patrimônio', formatMoney(c.bestWorth)],
  ];
  openModal(
    `<h3>Seu álbum</h3><dl class="score">${facts.map(([name, value]) => `<div><dt>${name}</dt><dd>${value}</dd></div>`).join('')}</dl>
    <p>${c.stickers.length} de ${STICKERS.length} figurinhas. Contam as partidas contra bots e online.</p>
    <ul class="album">${STICKERS.map((s, k) => {
      const has = c.stickers.includes(s.k);
      return `<li class="${has ? 'has' : ''}">${avatar({ color: has ? PLAYER_COLORS[k % 8] : '#8b8f9a', av: s.av }, 54)}<b>${s.n}</b><small>${s.d}</small><span class="sr">${has ? 'Conquistada' : 'Falta'}</span></li>`;
    }).join('')}</ul><button class="btn gold" data-a="close">Fechar</button>`,
  );
}
