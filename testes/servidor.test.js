// O servidor do PC só entrega o jogo e protege as salas.
const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const { server } = require('../servidor/server');

let base;
test.before(
  () =>
    new Promise((done) =>
      server.listen(0, '127.0.0.1', () => {
        base = `http://127.0.0.1:${server.address().port}`;
        done();
      }),
    ),
);
test.after(() => {
  server.closeAllConnections();
  server.close();
});

/** Pede o caminho exatamente como escrito (o fetch arruma os ".." sozinho). */
const rawStatus = (path) =>
  new Promise((resolve, reject) => {
    http
      .get(base + '/', { path }, (res) => {
        res.resume();
        resolve(res.statusCode);
      })
      .on('error', reject);
  });

/** Entra na sala e guarda o que chega. */
async function join(room, key) {
  const abort = new AbortController();
  const res = await fetch(`${base}/sala/events?room=${room}&key=${key}`, { signal: abort.signal });
  const events = { text: '', status: res.status, leave: () => abort.abort() };
  (async () => {
    const decoder = new TextDecoder();
    for await (const chunk of res.body) events.text += decoder.decode(chunk);
  })().catch(() => {});
  events.waitFor = async (pattern) => {
    for (let k = 0; k < 100; k++) {
      const match = pattern.exec(events.text);
      if (match) return match;
      await new Promise((r) => setTimeout(r, 20));
    }
    assert.fail(`não chegou: ${pattern}`);
  };
  return events;
}
const send = (room, key, body, headers = {}) =>
  fetch(`${base}/sala/presence?room=${room}&key=${key}`, { method: 'POST', body, headers }).then((r) => r.status);
const KEY_A = 'a'.repeat(32);
const KEY_B = 'b'.repeat(32);

test('entrega a página, os estilos e os scripts', async () => {
  const page = await fetch(base + '/');
  const html = await page.text();
  assert.match(page.headers.get('content-security-policy'), /default-src 'none'/);
  assert.ok(html.includes('/sala.js'));
  const files = [...html.matchAll(/(?:src|href)="((?:css|js)\/[^"]+)"/g)].map((m) => m[1]);
  assert.ok(files.length > 20);
  for (const file of files) assert.equal((await fetch(`${base}/${file}`)).status, 200, file);
});

test('não entrega mais nada da pasta', async () => {
  const paths = [
    '/servidor/server.js',
    '/README.md',
    '/js/../servidor/server.js',
    '/css/..%2f..%2fREADME.md',
    '/js/',
    '/testes/ambiente.js',
  ];
  for (const path of paths) assert.equal(await rawStatus(path), 404, path);
});

test('presença chega aos outros sem revelar o segredo', async () => {
  const a = await join('teste-1', KEY_A);
  const b = await join('teste-1', KEY_B);
  assert.equal(await send('teste-1', KEY_A, '{"nm":"Ana"}'), 204);
  await b.waitFor(/"nm":"Ana"/);
  assert.ok(!b.text.includes(KEY_A));
  a.leave();
  b.leave();
});

test('recusa o que não é do dono, de outro site ou grande demais', async () => {
  const a = await join('teste-2', KEY_A);
  const [, publicId] = await a.waitFor(/event: you\ndata: \{"peer":"([a-f0-9]{16})"\}/);
  assert.equal(await send('teste-2', publicId, '{}'), 400); // o id público não serve de chave
  assert.equal(await send('teste-2', KEY_B, '{}'), 409); // não está na sala
  assert.equal(await send('teste-2', KEY_A, '{}', { Origin: 'https://outro.example' }), 403);
  assert.equal(await send('teste-2', KEY_A, JSON.stringify({ x: 'x'.repeat(20000) })), 400);
  assert.equal(await send('teste-2', KEY_A, 'isto não é json'), 400);
  a.leave();
});

test('segura quem manda mensagens demais', async () => {
  const a = await join('teste-3', KEY_A);
  const results = await Promise.all(Array.from({ length: 60 }, () => send('teste-3', KEY_A, '{}')));
  assert.ok(results.includes(429));
  a.leave();
});
