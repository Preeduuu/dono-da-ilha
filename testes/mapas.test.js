// Todo mapa precisa estar completo e trocar também as falas.
const test = require('node:test');
const assert = require('node:assert/strict');
const { createGame, DEFAULT_CFG } = require('./ambiente');

const ids = JSON.parse(createGame().run('JSON.stringify(Object.keys(MAPS))'));

/** Partida contra bots no mapa, parada na vez do humano. */
function open(map, rules = {}) {
  const env = createGame();
  const cfg = JSON.stringify({ ...DEFAULT_CFG, rnd: false, map, ...rules });
  env.run(`launch(newState(${cfg}, makePlayers(${cfg}, 'Ana')))`);
  env.read = (code) => JSON.parse(env.run(`JSON.stringify(${code})`));
  return env;
}

for (const id of ids)
  test(`mapa ${id}: completo, sem nome repetido e sem sobra de outro mapa`, () => {
    const { run, read } = open(id);
    const map = read(`MAPS['${id}']`);
    assert.equal(map.shouts.length, 10);
    assert.equal(map.festivals.length, run('FESTIVALS.length'));
    for (const deck of ['s', 't']) {
      assert.equal(map.cards[deck].length, run(`CARDS.${deck}.length`));
      for (const { t, d } of read(`CARDS.${deck}.map((_, k) => cardText('${deck}', k))`)) {
        assert.ok(t && d.length > 10, `carta vazia: ${t}`);
        assert.doesNotMatch(d, /undefined|null|\$\{/);
      }
    }
    assert.ok(run(`$('#art').innerHTML`).includes(`id="${map.scene}"`), `falta o desenho ${map.scene}`);
    for (const big of [false, true]) {
      run(`setBoard(${big}); applyMap('${id}')`);
      const tiles = read('TILES');
      const props = tiles.filter((t) => t.k === 'prop');
      const own = tiles.filter((t) => ['prop', 'air', 'util'].includes(t.k));
      assert.equal(new Set(own.map((t) => t.n)).size, own.length);
      // no Brasil a sigla é a do estado, que pode ter duas cidades
      if (map.places) assert.equal(new Set(props.map((t) => t.sg)).size, props.length, 'sigla repetida');
      assert.ok(props.every((t) => t.sg && t.sg.length <= 3));
      assert.ok(own.filter((t) => t.k !== 'prop').every((t) => run(`!!ICON['${t.ic}']`)));
    }
    if (map.words.place !== 'cidade')
      assert.doesNotMatch(run(`localize('Cidade, cidades, Prisão, preso e ferryboat')`), /cidade|Prisão|ferryboat/i);
  });

test('trocar de mapa não deixa nomes do anterior', () => {
  const { run, read } = open('sexy');
  for (const id of [...ids, ...ids.toReversed()]) {
    run(`applyMap('${id}')`);
    const once = read('TILES');
    run(`applyMap('${id}')`);
    assert.deepEqual(read('TILES'), once);
  }
  run(`applyMap('br')`);
  assert.equal(run('TILES[39].n'), 'São Paulo');
});

test('cartas, avisos e falas usam as palavras do mapa', () => {
  const { run } = open('firma');
  run(`log('Foi para a Prisão com 2 cidades')`);
  assert.match(run('game.log[0]'), /Reunião com 2 empresas/);
  assert.equal(run('shouts()[0]'), 'Conforme meu último e-mail…');
});

test('só o mapa que xinga provoca os jogadores', () => {
  assert.equal(open('ma').run(`taunt('rent')`), '');
  const { run } = open('sexy');
  for (const moment of ['rent', 'jail', 'tax', 'pass', 'lost']) assert.ok(run(`taunt('${moment}')`).length > 4);
  assert.notEqual(run('turnTaunt()'), 'Sua vez! ');
  assert.equal(open('ma').run('turnCall()'), 'Sua vez!');
  assert.notEqual(run('turnCall()'), 'Sua vez!');
  assert.ok(
    open('sexy')
      .read('currentMap().taunts.call')
      .every((line) => line.length <= 15),
  ); // cabe no celular
  assert.ok(run('currentMap().adult'), 'mapa com palavrão precisa ser 18+, sem propaganda');
});

test('quem tinha o Boca Suja salvo cai no +18', () => {
  assert.equal(open('xingo').run('game.cfg.map'), 'sexy');
});

test('mapa desconhecido vira Brasil', () => {
  const { run } = open('constructor');
  assert.equal(run('game.cfg.map'), 'br');
});
