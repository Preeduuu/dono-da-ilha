// Joga partidas inteiras só com bots e confere as regras a cada passo.
const test = require('node:test');
const assert = require('node:assert/strict');
const { createGame, DEFAULT_CFG } = require('./ambiente');

const INVARIANTS = `(() => {
  const problems = [];
  if (game.players.some((p) => !Number.isFinite(p.money))) problems.push('dinheiro inválido');
  if (game.players.some((p) => !Number.isInteger(p.pos) || p.pos < 0 || p.pos >= boardSize)) problems.push('posição inválida');
  if (game.players.some((p) => p.bk && ownedBy(p.id).length)) problems.push('falido com cidade');
  for (const i of OWNABLE) {
    const { h, m, o } = game.props[i];
    if (h < 0 || h > 5) problems.push('casas fora de 0 a 5');
    if (h > 0 && m) problems.push('casa em cidade hipotecada');
    if (h > 0 && !ownsSet(o, TILES[i].g)) problems.push('casa sem conjunto completo');
  }
  const stable = ['roll', 'action', 'end'].includes(game.phase);
  if (stable && currentPlayer().money >= 0 && game.debts.length) problems.push('dívida esquecida');
  if (game.phase === 'debt' && currentPlayer().money >= 0) problems.push('cobrança sem dívida');
  return problems.join('; ');
})()`;

function playMatch(botCount, overrides = {}) {
  const { run, clock } = createGame();
  const cfg = { ...DEFAULT_CFG, ...overrides };
  const start = { ...cfg, mode: 'local' }; // no modo bots a partida acaba quando o humano sai
  run(
    `lobby.bots = ${botCount}; launch(newState(${JSON.stringify(start)}, makePlayers(${JSON.stringify(cfg)}, 'Teste').map((p) => ({ ...p, isBot: true }))))`,
  );
  for (let step = 0; step < 400_000; step++) {
    if (run('game.phase') === 'over') return run('({ round: game.round, alive: activePlayers().length })');
    assert.ok(clock.step(), 'a partida travou sem nenhum timer');
    const problems = run(INVARIANTS);
    assert.equal(problems, '', `rodada ${run('game.round')}: ${problems}`);
  }
  assert.fail('a partida não terminou');
}

for (const bots of [1, 3, 7]) {
  test(`partida completa com ${bots + 1} jogadores`, () => {
    for (let k = 0; k < 6; k++) {
      const end = playMatch(bots);
      assert.ok(end.round > 35 || end.alive === 1);
    }
  });
}

test('duelo rápido respeita o limite escolhido', () => {
  for (let k = 0; k < 4; k++) assert.ok(playMatch(1, { duel: true, lim: 20 }).round <= 21);
});

test('sem limite, a partida só acaba quando sobra um', () => {
  for (const duel of [false, true]) {
    const { run, clock } = createGame();
    const cfg = { ...DEFAULT_CFG, lim: 0, duel, mode: 'local' };
    run(
      `lobby.bots = 1; launch(newState(${JSON.stringify(cfg)}, makePlayers({ mode: 'bots', lvl: 'normal', cash: 1500 }, 'Teste').map((p) => ({ ...p, isBot: true, money: 60000 }))))`,
    );
    assert.equal(run('game.cfg.lim'), 0);
    while (run('game.phase') !== 'over' && run('game.round') < 60) assert.ok(clock.step());
    assert.ok(run('game.round') >= 60 || run('activePlayers().length') === 1);
    assert.match(run("$('#round').innerHTML"), /∞/);
  }
});

test('mapa do Brasil sem mecânicas extras', () => {
  playMatch(3, { map: 'br', fest: false, ferry: false, miss: false, boi: false, take: false });
});

test('bots espertos com construção livre', () => {
  playMatch(3, { lvl: 'hard', even: false });
});

for (const map of ['sexy', 'boteco', 'firma', 'churrasco'])
  test(`partida completa no mapa ${map}`, () => {
    playMatch(3, { map });
  });
