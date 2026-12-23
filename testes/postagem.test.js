// A versão para postar: páginas, propaganda e textos que não podem ir para o público.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { build, checkConfig } = require('../postar/montar');
const { createGame } = require('./ambiente');

const CLIENT = 'ca-pub-1234567890123456';
const CONFIG = { dominio: 'exemplo.com.br', email: 'contato@exemplo.com.br' };

function site(config, check) {
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'ilha-'));
  try {
    build(config, out);
    const read = (file) => fs.readFileSync(path.join(out, file), 'utf8');
    check(read, (file) => fs.existsSync(path.join(out, file)));
  } finally {
    fs.rmSync(out, { recursive: true, force: true });
  }
}

test('avisa quando falta preencher ou está errado', () => {
  assert.equal(checkConfig({ dominio: '', email: '', adsense: '' }).length, 2);
  assert.equal(checkConfig({ dominio: 'https://x.com/', email: 'a@b.c', adsense: '123' }).length, 2);
  assert.deepEqual(checkConfig({ ...CONFIG, adsense: CLIENT }), []);
});

test('sem AdSense: nenhum código de anúncio e a trava de segurança continua', () => {
  site(CONFIG, (read, exists) => {
    assert.doesNotMatch(read('index.html'), /googlesyndication|name="anuncios"/);
    assert.match(read('index.html'), /Content-Security-Policy/);
    assert.match(read('privacidade.html'), /não mostra anúncios/);
    assert.doesNotMatch(read('privacidade.html'), /cookies/);
    assert.equal(exists('ads.txt'), false);
  });
});

test('com AdSense: código, ads.txt e privacidade batem', () => {
  site({ ...CONFIG, adsense: CLIENT }, (read) => {
    assert.match(read('index.html'), new RegExp(`client=${CLIENT}`));
    assert.match(read('index.html'), /<meta name="anuncios" content="adsense">/);
    assert.doesNotMatch(read('index.html'), /Content-Security-Policy/);
    assert.equal(read('ads.txt'), 'google.com, pub-1234567890123456, DIRECT, f08c47fec0942fa0\n');
    assert.match(read('privacidade.html'), /cookies/);
    assert.doesNotMatch(read('privacidade.html'), /não mostra anúncios/);
  });
});

test('o site sai completo, com contato e sem marcas de terceiros', () => {
  site(CONFIG, (read, exists) => {
    for (const page of ['index.html', 'como-jogar.html', 'privacidade.html']) {
      const html = read(page);
      assert.doesNotMatch(html, /\{\{|claude:search|monopoly|richup|banco imobili/i, page);
      for (const [, file] of html.matchAll(/(?:src|href)="((?!https?:|mailto:)[^"#]+)"/g))
        assert.ok(exists(file.split('?')[0]), `${page} aponta para ${file}`);
    }
    assert.match(read('privacidade.html'), /mailto:contato@exemplo\.com\.br/);
  });
});

test('o site abre rápido: poucos arquivos, e com todo o código dentro', () => {
  site(CONFIG, (read) => {
    const html = read('index.html');
    const local = [...html.matchAll(/(?:src|<link rel="stylesheet" href)="((?!https?:)[^"]+)"/g)].map((m) => m[1]);
    assert.deepEqual(
      local.map((file) => file.split('?')[0]),
      ['css/jogo.css', 'js/jogo.js', 'js/main.js'],
    );
    const root = path.join(__dirname, '..');
    const source = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
    for (const [, file] of source.matchAll(/"((?:js|css)\/(?!main\.js)[^"]+)"/g))
      assert.ok(
        read(file.startsWith('js') ? 'js/jogo.js' : 'css/jogo.css').includes(
          fs.readFileSync(path.join(root, file), 'utf8'),
        ),
        file,
      );
    new (require('vm').Script)(read('js/jogo.js'));
    // A letra vem depois do jogo, para não segurar a tela.
    assert.ok(html.indexOf('fonts.googleapis.com/css2') > html.indexOf('js/main.js'));
  });
});

/** Liga a propaganda no jogo de teste e guarda os pedidos feitos ao Google. */
function gameWithAds() {
  const env = createGame();
  const list = env.run(`adsOn = true; adsReady = true; window.adsbygoogle = []; window.adsbygoogle`);
  env.run(`var starts = 0; var begin = () => starts++;`);
  return { ...env, requests: list };
}

test('propaganda: a primeira partida começa direto e a segunda espera o anúncio', () => {
  const { run, requests } = gameWithAds();
  run('startWithAd(begin)');
  assert.equal(run('starts'), 1);
  assert.equal(requests.length, 0);
  run('startWithAd(begin); startWithAd(begin)'); // toque duplo
  assert.equal(requests.length, 1);
  assert.equal(run('starts'), 1);
  requests[0].beforeAd();
  assert.equal(run('adPlaying'), true);
  requests[0].afterAd();
  requests[0].adBreakDone();
  requests[0].adBreakDone();
  assert.equal(run('starts'), 2);
  assert.equal(run('adPlaying'), false);
});

test('propaganda: bloqueador ou falta de resposta não trava o jogo', () => {
  const { run, clock } = gameWithAds();
  run('adsReady = false; matchesStarted = 1; startWithAd(begin)');
  assert.equal(run('starts'), 1);
  run('adsReady = true; startWithAd(begin)');
  assert.equal(run('starts'), 1);
  const until = clock.now() + 4000;
  clock.setTimeout(() => {}, 4000);
  while (clock.now() < until) clock.step();
  assert.equal(run('starts'), 2);
});

test('dados salvos com o nome antigo continuam valendo', () => {
  const { run } = createGame();
  assert.equal(run('KEY_SAVE'), 'donoIlha.save.v1');
});
