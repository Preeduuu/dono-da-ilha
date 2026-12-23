// O site montado, ligado do mesmo jeito que a hospedagem liga: páginas, propaganda e salas juntas.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const net = require('net');
const os = require('os');
const path = require('path');
const { spawn } = require('child_process');
const { build } = require('../postar/montar');
const { createGame } = require('./ambiente');

const CONFIG = { dominio: 'exemplo.com.br', email: 'contato@exemplo.com.br' };
const freePort = () =>
  new Promise((done) => {
    const probe = net.createServer().listen(0, '127.0.0.1', () => {
      const { port } = probe.address();
      probe.close(() => done(port));
    });
  });

async function withSite(adsense, check) {
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'ilha-'));
  build({ ...CONFIG, adsense }, out);
  const [command, ...args] = JSON.parse(fs.readFileSync(path.join(out, 'package.json'), 'utf8')).scripts.start.split(
    ' ',
  );
  assert.equal(command, 'node');
  const port = await freePort();
  const server = spawn(process.execPath, args, { cwd: out, env: { ...process.env, PORT: String(port) } });
  const closed = new Promise((done) => server.on('close', done));
  try {
    await new Promise((done, fail) => {
      server.stdout.once('data', done);
      server.once('close', () => fail(new Error('o servidor não ligou')));
    });
    await check(`http://127.0.0.1:${port}`);
  } finally {
    server.kill();
    await closed;
    fs.rmSync(out, { recursive: true, force: true });
  }
}

test('com propaganda: página, ads.txt e salas no mesmo endereço', async () => {
  await withSite('ca-pub-1234567890123456', async (base) => {
    const page = await fetch(base + '/');
    assert.doesNotMatch(page.headers.get('content-security-policy'), /default-src|script-src/);
    assert.match(page.headers.get('content-security-policy'), /frame-ancestors 'none'/);
    const html = await page.text();
    assert.match(html, /\/sala\.js/);
    assert.match(html, /adsbygoogle\.js\?client=/);
    for (const file of ['ads.txt', 'robots.txt', 'sitemap.xml', 'capa.jpg', 'privacidade.html'])
      assert.equal((await fetch(`${base}/${file}`)).status, 200, file);
    for (const file of ['package.json', 'servidor/server.js'])
      assert.equal((await fetch(`${base}/${file}`)).status, 404);
  });
});

test('sem propaganda: trava de segurança ligada, arquivos comprimidos e guardados no aparelho', async () => {
  await withSite('', async (base) => {
    const page = await fetch(base + '/');
    assert.match(page.headers.get('content-security-policy'), /default-src 'none'/);
    const script = await fetch(base + '/js/base/data.js');
    assert.equal(script.headers.get('content-encoding'), 'gzip');
    assert.match(await script.text(), /KEY_SAVE/);
    const again = await fetch(base + '/js/base/data.js', { headers: { 'If-None-Match': script.headers.get('etag') } });
    assert.equal(again.status, 304);
  });
});

test('convite: o link abre o online com o código, e só onde existe sala', () => {
  const firebase = (config) => ({ 'js/online/firebase-config.js': `const FIREBASE_CONFIG = ${config};` });
  const open = (extras, config = null) =>
    createGame({
      files: firebase(config),
      extras: { location: { search: '?sala=ab<c d', pathname: '/', origin: 'https://exemplo.com.br' }, ...extras },
    });
  const invited = open({ __mockRoom: () => null });
  assert.equal(invited.run('lobby.mode'), 'online');
  assert.equal(invited.run("$('#ocode').value"), 'ABCD');
  assert.equal(invited.run("inviteLink('ABCD')"), 'https://exemplo.com.br/?sala=ABCD');
  assert.equal(open({}).run('lobby.mode'), 'bots');
  assert.equal(open({}, '{}').run('lobby.mode'), 'online');
});
