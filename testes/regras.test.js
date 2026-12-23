// Regras de dinheiro e troca, partida salva e o que chega pela rede.
const test = require('node:test');
const assert = require('node:assert/strict');
const { createGame, DEFAULT_CFG } = require('./ambiente');

/** Partida de duas pessoas, online, com este aparelho como anfitrião. */
function hostedMatch(cfg = {}) {
  const match = createGame();
  match.run(`
    lobby.local = 2;
    launch(newState(${JSON.stringify({ ...DEFAULT_CFG, mode: 'local', rnd: false, miss: false, ...cfg })},
      makePlayers({ mode: 'local', cash: 1500 }, '')));
    game.players[0].cid = NET.cid;
    game.players[1].cid = 'visitante01';
    Object.assign(NET, { on: true, role: 'host', started: true, room: { presence: async () => {}, peers: () => [] } });
    const cities = GROUP_TILES[Object.keys(GROUP_TILES).find((g) => GROUP_TILES[g].length === 3)];
  `);
  return match.run;
}
const trade = (over) => JSON.stringify({ a: 'trade', td: { to: 0, give: [], get: [], gm: 0, wm: 0, ...over } });

test('jogador remoto não oferece cidade que não é dele', () => {
  const run = hostedMatch();
  run(
    `game.props[cities[0]].o = 0; netExec({ a: 'trade', td: { to: 0, give: [cities[0]], get: [], gm: 0, wm: 100 } }, 'visitante01')`,
  );
  assert.equal(run('(game.tq || []).length'), 0);
  run(
    `game.props[cities[1]].o = 1; netExec({ a: 'trade', td: { to: 0, give: [cities[1]], get: [], gm: 0, wm: 100 } }, 'visitante01')`,
  );
  assert.equal(run('(game.tq || []).length'), 1);
});

test('dinheiro negativo ou repetido na proposta não vale', () => {
  const run = hostedMatch();
  run(`netExec(${trade({ gm: -500 })}, 'visitante01')`);
  assert.equal(run('(game.tq || []).filter((q) => q.gm < 0).length'), 0);
  assert.equal(run('uniqueCities([cities[0], cities[0], 0, 999, "x"]).length'), 1);
});

test('fora da vez, o jogador remoto não age', () => {
  const run = hostedMatch();
  run('game.turn = 0; game.phase = "roll"');
  run(`netExec({ a: 'roll' }, 'visitante01')`);
  assert.equal(run('game.phase'), 'roll');
  run(`netExec({ a: 'roll' }, 'desconhecido')`);
  assert.equal(run('game.phase'), 'roll');
});

test('na vez dele, não mexe na cidade do outro', () => {
  const run = hostedMatch();
  run('game.turn = 1; game.phase = "end"; game.props[cities[0]].o = 0');
  for (const action of ['mort', 'sellc', 'sell', 'build'])
    run(`netExec({ a: '${action}', i: cities[0] }, 'visitante01')`);
  assert.equal(run('JSON.stringify([game.props[cities[0]], game.players[1].money])'), '[{"o":0,"h":0,"m":false},1500]');
});

test('outro aparelho não assume o lugar de quem está conectado', () => {
  const run = hostedMatch();
  run(`
    const real = { peer: 'aaa', presence: { c: 'visitante01' } }, fake = { peer: 'bbb', presence: { c: 'visitante01' } };
    NET.room.peers = () => [real, fake];
  `);
  assert.equal(run('trustedCid(real)'), 'visitante01');
  assert.equal(run('trustedCid(fake)'), '');
  assert.equal(run('trustedCid({ peer: "ccc", isMe: false, presence: { c: NET.cid } })'), '');
  run('NET.room.peers = () => [fake]'); // o primeiro saiu: pode reconectar
  assert.equal(run('trustedCid(fake)'), 'visitante01');
});

test('estado adulterado vindo da rede é limpo', () => {
  const run = hostedMatch();
  const evil = '<img src=x onerror=alert(1)>';
  run(`const g = JSON.parse(JSON.stringify(pack()));
    g.P[1][0] = ${JSON.stringify(evil)}; g.P[1][1] = 'red;background:url(x)'; g.P[1][3] = 9999; g.mn = { 1: ${JSON.stringify(evil)} };
    const read = unpack(g);`);
  assert.equal(run('read.players[1].color'), '#888888');
  assert.equal(run('read.players[1].pos'), 0);
  assert.equal(run('read.missN[1]'), 0);
  assert.ok(!run('escapeHtml(read.players[1].name)').includes('<'));
});

test('desconto do Mutirão vale para conferir se dá pra construir', () => {
  const run = hostedMatch();
  run('for (const i of cities) game.props[i].o = 0');
  const full = run('game.fest = null, houseCost(cities[0])');
  const discounted = run(
    `FESTIVALS.map((_, i) => ((game.fest = { i, g: 0 }), houseCost(cities[0]))).reduce((a, b) => Math.min(a, b))`,
  );
  assert.ok(discounted < full);
  run(`game.fest = { i: FESTIVALS.findIndex((_, i) => ((game.fest = { i, g: 0 }), houseCost(cities[0]) < ${full})), g: 0 };
    game.players[0].money = ${discounted}`);
  assert.equal(run('buildHouse(0, cities[0])'), true);
  assert.equal(run('game.players[0].money'), 0);
});

test('partida salva corrompida é recusada sem derrubar o jogo', () => {
  const { run } = createGame();
  for (const bad of ['', '{', 'null', '{}', '{"v":1,"players":[]}'])
    assert.equal(run(`resumeSaved(${JSON.stringify(bad)})`), false);
});

test('oito pessoas no mesmo aparelho têm nome e cor próprios', () => {
  const { run } = createGame();
  const players = JSON.parse(
    run(`lobby.local = 8; lobby.names = []; JSON.stringify(makePlayers({ mode: 'local' }, ''))`),
  );
  assert.equal(new Set(players.map((p) => p.name)).size, 8);
  assert.equal(new Set(players.map((p) => p.color)).size, 8);
  assert.ok(players.every((p) => p.name && p.color));
});
