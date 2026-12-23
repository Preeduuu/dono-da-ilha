// Dinheiro igual para todos, vitória relâmpago, peões, falas, gráfico e álbum.
const test = require('node:test');
const assert = require('node:assert/strict');
const { createGame, DEFAULT_CFG } = require('./ambiente');

/** Partida contra bots, parada na vez do humano (id 0). */
function table(rules = {}, bots = 2) {
  const env = createGame();
  const cfg = JSON.stringify({ ...DEFAULT_CFG, rnd: false, miss: false, ...rules });
  env.run(`lobby.bots = ${bots}; lobby.av = 'boi'; launch(newState(${cfg}, makePlayers(${cfg}, 'Ana')))`);
  env.give = (groups, pid = 0) =>
    env.run(`${JSON.stringify(groups)}.forEach((g) => GROUP_TILES[g].forEach((i) => (game.props[i].o = ${pid})))`);
  return env;
}

test('todo mundo começa com o mesmo dinheiro', () => {
  assert.deepEqual([...table({ fair: true }, 3).run('game.players.map((p) => p.money)')], [1500, 1500, 1500, 1500]);
});

test('acabou o tempo: a vez passa sem jogar pela pessoa', () => {
  const { run } = table({ timer: 45 });
  const before = run('JSON.stringify([game.players[0].pos, game.players[0].money])');
  run('timeUp()');
  assert.equal(run('game.turn'), 1);
  assert.equal(run('JSON.stringify([game.players[0].pos, game.players[0].money])'), before);
});

test('dupla sem comprar: quem rola de novo é a pessoa', () => {
  const { run } = table({ auc: false });
  run(`game.players[0].pos = 1; game.again = true; enterPhase('action'); passBuy()`);
  assert.equal(run('game.phase'), 'roll');
  assert.equal(run('game.turn'), 0);
});

test('vitória relâmpago: 3 conjuntos vencem na hora, mesmo com menos patrimônio', () => {
  const { run, give } = table({ trio: true });
  give([0, 1]);
  run(`enterPhase('end')`);
  assert.equal(run('game.phase'), 'end');
  give([2]);
  run(`game.players[1].money = 99999; enterPhase('end')`);
  assert.equal(run('game.phase'), 'over');
  assert.equal(run('finalRanking()[0].id'), 0);
});

test('vitória relâmpago não vale devendo nem com a regra desligada', () => {
  const owing = table({ trio: true });
  owing.give([0, 1, 2]);
  owing.run(`game.players[0].money = -50; game.debts = [{ to: null, amt: 50 }]; enterPhase('debt')`);
  assert.equal(owing.run('game.phase'), 'debt');
  const off = table({ trio: false });
  off.give([0, 1, 2]);
  off.run(`enterPhase('end')`);
  assert.equal(off.run('game.phase'), 'end');
});

test('peões: o escolhido é respeitado e ninguém repete com 8 na mesa', () => {
  const faces = [...table({}, 7).run('game.players.map((p) => p.av)')];
  assert.equal(faces[0], 'boi');
  assert.equal(new Set(faces).size, 8);
});

test('peão, regra nova e campeão atravessam a rede', () => {
  const { run } = table({ trio: true });
  const copy = run(
    `game.champ = 2; game.players.forEach((p) => (p.cid = '')); unpack(JSON.parse(JSON.stringify(pack())))`,
  );
  assert.equal(copy.players[0].av, 'boi');
  assert.equal(copy.cfg.trio, true);
  assert.equal(copy.champ, 2);
  assert.equal(run(`safeAvatar('<img>')`), 'cara');
  assert.equal(run(`safeAvatar('constructor')`), 'cara');
});

test('falas: só frases da lista e com intervalo', () => {
  const { run, clock } = table();
  assert.equal(run('shout(0, 1)'), true);
  assert.equal(run('shout(0, 1)'), false);
  assert.equal(run('shout(1, 99)'), false);
  assert.equal(run('shout(9, 1)'), false);
  clock.setTimeout(() => {}, 3000);
  const until = clock.now() + 3000;
  while (clock.now() < until) clock.step();
  assert.equal(run('shout(0, 2)'), true);
});

test('gráfico: uma linha por rodada, com o último valor atualizado', () => {
  const { run } = table();
  run(`for (const r of [2, 3, 3]) { game.round = r; game.players[0].money += 100; noteWealth(); }`);
  assert.deepEqual([...run('game.wealth.map(([r]) => r)')], [1, 2, 3]);
  assert.equal(run('game.wealth.at(-1)[1][0]'), 1800);
  assert.match(run('wealthChart()'), /<table>/);
});

test('álbum: conta a vitória uma vez e guarda a figurinha', () => {
  const { run, saved } = table({ lvl: 'hard' });
  run(`gameOver('teste')`);
  const career = JSON.parse(saved.get('donoIlha.carreira.v1'));
  assert.deepEqual([career.matches, career.wins, career.streak], [1, 1, 1]);
  assert.deepEqual(career.stickers, ['estreia', 'dono', 'espertos']);
});

test('álbum: arquivo estragado vira álbum vazio, e partida no mesmo aparelho não conta', () => {
  const { run, saved } = table({ mode: 'local' });
  saved.set('donoIlha.carreira.v1', '{"wins":"<b>","stickers":["dono","inventada"]}');
  assert.deepEqual(
    { ...run('loadCareer()'), stickers: [...run('loadCareer().stickers')] },
    {
      matches: 0,
      wins: 0,
      streak: 0,
      bestStreak: 0,
      bestWorth: 0,
      stickers: ['dono'],
    },
  );
  run('recordMatch()');
  assert.equal(run('loadCareer().matches'), 0);
});

test('sua vez: avisa uma vez só, e o botão do meio aparece na hora certa', () => {
  const { run } = table();
  run(`globalThis.calls = 0; vibrate = () => calls++; calledTurn = ''; render(); render()`);
  assert.equal(run('calls'), 1);
  assert.equal(run('centerAction().a'), 'roll');
  run(`game.phase = 'action'; render()`);
  assert.equal(run('centerAction()'), null);
  run(`game.phase = 'end'; game.again = true; render()`);
  assert.equal(run('centerAction().a'), 'end');
  run(`game.turn = 1; game.phase = 'roll'; render()`);
  assert.equal(run('centerAction()'), null);
  assert.equal(run('calls'), 1);
});

test('histórico comentado: toda situação tem fala em todo mapa, e os aparelhos veem a mesma', () => {
  const { run } = createGame();
  run('lobby.mode = "bots"; startGame()');
  const silent = run(`Object.keys(MAPS).flatMap((id) => {
    game.cfg.map = id;
    return STORY_MOMENTS.filter(([, piece]) => !commentOn(localize('Ana' + piece + ' x'))).map(([m]) => id + ' ' + m);
  }).join()`);
  assert.equal(silent, '');
  assert.equal(run("commentOn('Ana comprou Viana', 'x') === commentOn('Ana comprou Viana', 'x')"), true);
  assert.equal(run("joinLog(['d', 'c', 'b'], ['c', 'b', 'a']).join('')"), 'dcba');
  assert.equal(run("joinLog(['z', 'y'], ['c', 'b']).join('')"), 'zycb');
  assert.equal(run("joinLog(['c', 'b'], ['c', 'b', 'a']).join('')"), 'cba');
});
