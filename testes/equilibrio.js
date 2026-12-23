// Mede o equilíbrio do jogo com partidas entre bots. Não faz parte dos testes automáticos.
//   node testes/equilibrio.js [partidas] [jogadores] [regras em JSON]
// Metade da mesa joga no nível Esperto e metade no Tranquilo, em lugares sorteados.
const { createGame, DEFAULT_CFG } = require('./ambiente');

const LIMIT_MS = 45_000; // para no tempo e mostra o que já mediu
let MATCHES = Number(process.argv[2]) || 200;
const PLAYERS = Number(process.argv[3]) || 4;
const RULES = JSON.parse(process.argv[4] || '{}');
const cfg = { ...DEFAULT_CFG, mode: 'local', ...RULES };

/** Margem de erro de 95% para uma proporção, em pontos percentuais. */
const margin = (rate, n) => (n ? 196 * Math.sqrt((rate * (1 - rate)) / n) : 0);
const percent = (hits, n) => {
  const rate = n ? hits / n : 0;
  return `${(rate * 100).toFixed(1)}% ±${margin(rate, n).toFixed(1)}`;
};

const { run, clock } = createGame();
// sem desenhar nada, cada partida sai bem mais rápido
run(
  `render = renderTokens = renderChips = renderDice = rotateDie = renderTiles = follow = hop = toast = burst = playSound = save = () => {}`,
);
const peek = run('() => (game.phase === "over" ? -1 : game.rollN || 0)');
const noteSets = run(
  '() => GROUPS.forEach((_, g) => activePlayers().forEach((p) => ownsSet(p.id, g) && (everSet[g + "-" + p.id] = 1)))',
);
const wins = Array(PLAYERS).fill(0);
const level = { hard: { seats: 0, wins: 0 }, normal: { seats: 0, wins: 0 } };
const groups = Array.from({ length: 8 }, () => ({ sets: 0, wins: 0, rent: 0 }));
let rounds = 0,
  byBankruptcy = 0;

const startedAt = Date.now();
for (let m = 0; m < MATCHES; m++) {
  if (Date.now() - startedAt > LIMIT_MS) MATCHES = m;
  if (m === MATCHES) break;
  const smart = Array.from({ length: PLAYERS }, (_, k) => k % 2 === 0);
  for (let i = PLAYERS - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [smart[i], smart[j]] = [smart[j], smart[i]];
  }
  run(`
    lobby.bots = ${PLAYERS - 1};
    launch(newState(${JSON.stringify(cfg)}, makePlayers(${JSON.stringify({ ...cfg, mode: 'bots' })}, 'Bot')
      .map((p, k) => ({ ...p, isBot: true, money: p.money + k * ${Number(process.env.BONUS) || 0}, lvl: ${JSON.stringify(smart)}[k] ? 'hard' : 'normal' }))));
    var everSet = {};
  `);
  for (let last = 0, roll; (roll = peek()) !== -1; last = roll) {
    if (roll !== last) noteSets();
    if (!clock.step()) throw new Error('a partida travou');
  }
  const end = run(`({
    winner: finalRanking()[0].id, round: game.round, alive: activePlayers().length, sets: Object.keys(everSet),
    rent: GROUPS.map((_, g) => GROUP_TILES[g].reduce((s, i) => s + (game.tileRent[i] || 0), 0)),
  })`);
  wins[end.winner]++;
  smart.forEach((isSmart, k) => {
    const side = level[isSmart ? 'hard' : 'normal'];
    side.seats++;
    if (k === end.winner) side.wins++;
  });
  for (const key of end.sets) {
    const [g, id] = key.split('-').map(Number);
    groups[g].sets++;
    if (id === end.winner) groups[g].wins++;
  }
  end.rent.forEach((v, g) => (groups[g].rent += v));
  rounds += end.round;
  if (end.alive === 1) byBankruptcy++;
}

const names = run('GROUPS.map((g) => g.n)');
console.log(`\n${MATCHES} partidas, ${PLAYERS} jogadores ${JSON.stringify(RULES)}`);
console.log(
  `Duração média: ${(rounds / MATCHES).toFixed(1)} rodadas; ${percent(byBankruptcy, MATCHES)} acabam em falência`,
);
console.log(`Vitórias por ordem de jogada (justo: ${(100 / PLAYERS).toFixed(1)}%):`);
wins.forEach((w, k) => console.log(`  ${k + 1}º a jogar: ${percent(w, MATCHES)}`));
console.log(
  `Vitórias por lugar: Espertos ${percent(level.hard.wins, level.hard.seats)}; Tranquilos ${percent(level.normal.wins, level.normal.seats)}`,
);
console.log('Conjuntos (quem já fechou venceu quanto; aluguel médio por partida):');
groups.forEach((g, k) =>
  console.log(
    `  ${names[k].padEnd(10)} fechado ${String(g.sets).padStart(4)}x  venceu ${percent(g.wins, g.sets).padEnd(14)} R$ ${Math.round(g.rent / MATCHES)}`,
  ),
);
