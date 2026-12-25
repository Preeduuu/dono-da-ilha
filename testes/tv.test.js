// TV: tela acesa enquanto a partida anda, letras grandes e navegadores de 2022.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { createGame, DEFAULT_CFG } = require('./ambiente');

const ROOT = path.join(__dirname, '..');
const TV_AGENT = 'Mozilla/5.0 (SMART-TV; LINUX; Tizen 6.5) AppleWebKit/537.36 Version/6.5 TV Safari/537.36';
const settle = () => new Promise((done) => setImmediate(done));

/** Partida na tela de quem só assiste, num aparelho que conta os pedidos de tela acesa. */
function watching(navigator = {}) {
  const env = createGame({ extras: { navigator } });
  const cfg = JSON.stringify({ ...DEFAULT_CFG, rnd: false, miss: false });
  env.run(`launch(newState(${cfg}, makePlayers(${cfg}, 'Ana')));
    clearAll(); clearInterval(clockTimer);
    document.hidden = false;
    NET.on = true; NET.spect = true; NET.started = true;`);
  return env;
}
function lockCounter() {
  const locks = { asked: 0, on: 0 };
  const request = async () => {
    locks.asked++;
    locks.on++;
    return { addEventListener() {}, release: async () => void locks.on-- };
  };
  return { locks, wakeLock: { request } };
}

test('quem assiste pede a tela acesa uma vez só, e devolve ao sair', async () => {
  const { locks, wakeLock } = lockCounter();
  const { run } = watching({ wakeLock });
  for (let k = 0; k < 3; k++) {
    run('keepScreenOn()');
    await settle();
  }
  assert.deepEqual(locks, { asked: 1, on: 1 });
  run('NET.on = false; NET.spect = false; keepScreenOn()');
  await settle();
  assert.equal(locks.on, 0);
});

test('partida parada por meia hora deixa a tela descansar', async () => {
  const { locks, wakeLock } = lockCounter();
  const { run, clock } = watching({ wakeLock });
  run('keepScreenOn()');
  await settle();
  const start = clock.now();
  while (locks.on && clock.step()) await settle();
  assert.equal(locks.on, 0);
  assert.equal(Math.round((clock.now() - start) / 60000), 30);
  run('game.round++; keepScreenOn()');
  await settle();
  assert.equal(locks.on, 1);
});

test('sem o pedido de tela acesa, entra o vídeo', async () => {
  const { run } = watching();
  run('document.body = { prepend(el) { this.first = el; } }; keepScreenOn()');
  await settle();
  const src = run('document.body.first.src');
  assert.ok(fs.statSync(path.join(ROOT, src)).size > 1000);
  assert.match(fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8'), /media-src 'self'/);
});

test('na TV as letras já começam grandes; no resto, só se a pessoa ligar', () => {
  assert.equal(createGame({ extras: { navigator: { userAgent: TV_AGENT } } }).run('tvMode()'), true);
  const phone = createGame({ extras: { navigator: { userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 8)' } } });
  assert.equal(phone.run('tvMode()'), false);
  phone.run('ACTIONS.tv()');
  assert.equal(phone.run('tvMode()'), true);
});

test('o quadro de cidades mostra quantas faltam em cada cor', () => {
  const { run } = watching();
  run('game.props[GROUP_TILES[2][0]].o = 0');
  const html = run('setsHTML(game.players[0])');
  assert.equal(html.match(/<i class="on">/g).length, 1);
  assert.equal(html.match(/<i>/g).length, run('GROUP_TILES[2].length') - 1);
});

test('os estilos para navegador antigo não levam nada que ele não entende', () => {
  const css = fs
    .readdirSync(path.join(ROOT, 'css'))
    .map((file) => fs.readFileSync(path.join(ROOT, 'css', file), 'utf8'))
    .join('\n')
    .replace(/\/\*[\s\S]*?\*\//g, '');
  const old = createGame().run(`oldStyles(${JSON.stringify(css)})`);
  const modern =
    /\dcq|\d[dsl]v[hw]|:is\(|:where\(|color-mix|oklch|[\s;]inset:|[\s;](translate|rotate|scale):|[\s;]aspect-ratio:/;
  assert.equal(modern.exec(old)?.[0], undefined);
  assert.equal((old.match(/{/g) || []).length, (old.match(/}/g) || []).length);
});

test('o código não usa comandos que as TVs de 2022 não têm', () => {
  const missing =
    /structuredClone|\.to(Sorted|Reversed|Spliced)\(|\.findLastIndex\(|Object\.groupBy|replaceChildren|AbortSignal\.|\.at\(-?\w+\)\.at|static \{/;
  for (const file of fs.readdirSync(path.join(ROOT, 'js'), { recursive: true }).map(String)) {
    if (file.endsWith('.js')) assert.doesNotMatch(fs.readFileSync(path.join(ROOT, 'js', file), 'utf8'), missing, file);
  }
});
