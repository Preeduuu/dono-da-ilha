// O QR code da sala: grades conferidas ponto a ponto com outro gerador.
const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('crypto');
const { createGame } = require('./ambiente');

const { run } = createGame();
const gridHash = (text) =>
  crypto
    .createHash('sha256')
    .update(run(`qrGrid(${JSON.stringify(text)}).map((row) => row.map(Number).join('')).join('\\n')`))
    .digest('hex')
    .slice(0, 16);

test('a grade não mudou desde que foi conferida', () => {
  assert.equal(gridHash('A'), 'bc9009ae87ca68f1');
  assert.equal(gridHash('https://preeduuu.github.io/dono-da-ilha/?sala=KXPT'), '54f4127dec36a78d');
  assert.equal(
    gridHash(
      'https://aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
    ),
    '6ad8617422a4a34c',
  );
});

test('endereço comprido demais não vira um QR code quebrado', () => {
  assert.equal(run(`qrGrid('a'.repeat(107))`), null);
  assert.equal(run(`qrSvg('a'.repeat(107))`), '');
});

test('o QR code aparece para quem criou a sala e para a TV, não para quem vai jogar', () => {
  run(`location.hostname = 'jogo.com.br'; NET.code = 'KXPT'; NET.on = true; NET.role0 = 'p'`);
  assert.match(run('roomCodeHTML(true)'), /<svg class="qr"[\s\S]*KXPT/);
  assert.doesNotMatch(run('roomCodeHTML(false)'), /svg/);
  run(`NET.role0 = 's'`);
  assert.match(run('roomCodeHTML(false)'), /<svg class="qr"/);
  run(`location.hostname = 'localhost'`);
  assert.doesNotMatch(run('roomCodeHTML(true)'), /svg/);
});
