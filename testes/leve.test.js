// Modo leve: a TV e o celular fraco redesenham menos, sem perder o estado da mesa.
const test = require('node:test');
const assert = require('node:assert/strict');
const { createGame } = require('./ambiente');

const TV_AGENT = 'Mozilla/5.0 (SMART-TV; LINUX; Tizen 6.5) AppleWebKit/537.36 Version/6.5 TV Safari/537.36';

test('a TV já abre no modo leve, e o aparelho comum não', () => {
  assert.equal(createGame({ extras: { navigator: { userAgent: TV_AGENT } } }).run('lightMode'), true);
  assert.equal(createGame().run('lightMode'), false);
});

test('só liga sozinho quando o aparelho demora de verdade para desenhar', () => {
  const { run } = createGame();
  run('for (let k = 0; k < 7; k++) noteRenderTime(5); noteRenderTime(200)');
  assert.equal(run('lightMode'), false); // um engasgo só não conta
  run('for (let k = 0; k < 8; k++) noteRenderTime(60)');
  assert.equal(run('lightMode'), true);
});

test('vários estados seguidos viram um desenho só, com o mais novo', () => {
  const { run, clock } = createGame();
  run('var looks = 0; netClientPeers = () => looks++; NET.started = true; goLight()');
  run('for (let k = 0; k < 10; k++) followTable()');
  assert.equal(run('looks'), 0);
  while (!run('looks') && clock.step());
  assert.equal(run('looks'), 1);
  run('followTable()');
  while (run('looks') < 2 && clock.step());
  assert.equal(run('looks'), 2);
});

test('quem demora mais para desenhar descansa mais entre um desenho e outro', () => {
  const wait = (ms) => {
    const { run, clock } = createGame();
    run(`var looks = 0; netClientPeers = () => looks++; NET.started = true; goLight(); noteRenderTime(${ms})`);
    const start = clock.now();
    run('followTable()');
    while (!run('looks') && clock.step());
    return clock.now() - start;
  };
  assert.equal(wait(10), 350);
  assert.equal(wait(300), 1200);
  assert.equal(wait(5000), 2000);
});
