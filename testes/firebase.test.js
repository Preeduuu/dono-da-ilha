// A sala do Firebase, com um Firebase de mentira: presença, quedas e saída.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { createGame, fakeClock } = require('./ambiente');

/** Banco de mentira, dividido entre os aparelhos: só o que firebase-room.js usa. */
function fakeFirebase() {
  const seats = new Map(); // "salas/<sala>/<uid>" -> { p, t }
  const watchers = new Set();
  const roomValue = (at) => {
    const found = [...seats].filter(([key]) => key.startsWith(at + '/')).map(([key, v]) => [key.split('/')[2], v]);
    return found.length ? Object.fromEntries(found) : null;
  };
  const tell = () => watchers.forEach((w) => w());
  let nextUser = 1;
  const deleted = [];
  function connect() {
    const device = { goodbye: null, connected: true, connectionWatcher: null };
    device.drop = () => {
      device.connected = false;
      device.connectionWatcher({ val: () => false });
      seats.delete(device.goodbye);
      tell();
    };
    device.back = () => {
      device.connected = true;
      device.connectionWatcher({ val: () => true });
    };
    device.sdk = {
      initializeApp: () => ({}),
      deleteApp: async () => (device.disposed = true),
      getDatabase: () => ({}),
      goOffline: () => {},
      goOnline: () => device.wakes && device.back(),
      inMemoryPersistence: {},
      initializeAuth: () => ({}),
      signInAnonymously: async () => {
        const uid = 'pessoa' + nextUser++;
        return { user: { uid, delete: async () => deleted.push(uid) } };
      },
      ref: (_, at) => at,
      serverTimestamp: () => 1,
      onDisconnect: (at) => ({ remove: async () => (device.goodbye = at) }),
      set: async (at, value) => {
        seats.set(at, value);
        tell();
      },
      remove: async (at) => {
        seats.delete(at);
        tell();
      },
      onValue(at, listener) {
        if (at === '.info/connected') {
          device.connectionWatcher = listener;
          listener({ val: () => true });
          return () => {};
        }
        const watcher = () => device.connected && listener({ val: () => roomValue(at) });
        watchers.add(watcher);
        watcher();
        return () => watchers.delete(watcher);
      },
    };
    return device;
  }
  return { connect, seats, tell, deleted };
}

const settle = async (clock, ms = 1500) => {
  const until = clock.now() + ms;
  let done = false;
  clock.setTimeout(() => (done = true), ms);
  while (!done && clock.now() <= until) {
    await new Promise((r) => setImmediate(r));
    clock.step();
  }
  await new Promise((r) => setImmediate(r));
};
async function device(firebase, clock) {
  const link = firebase.connect();
  const game = createGame({ clock, extras: { sdk: link.sdk } });
  game.run(`var room = null; new FirebaseRoom('dono-abcd', sdk).open().then((r) => (room = r))`);
  await settle(clock);
  return {
    ...link,
    link,
    run: game.run,
    names: () => game.run(`room.peers().map((p) => p.presence.nm || '?').sort().join()`),
  };
}

test('os aparelhos se veem, e quem sai some da sala', async () => {
  const firebase = fakeFirebase();
  const clock = fakeClock();
  const ana = await device(firebase, clock);
  const beto = await device(firebase, clock);
  ana.run(`room.presence({ nm: 'Ana' })`);
  beto.run(`room.presence({ nm: 'Beto' })`);
  await settle(clock);
  assert.equal(ana.names(), 'Ana,Beto');
  assert.equal(beto.names(), 'Ana,Beto');
  beto.run('room.leave()');
  await settle(clock);
  assert.equal(ana.names(), 'Ana');
  assert.deepEqual(firebase.deleted, ['pessoa2']);
  assert.ok(beto.link.disposed); // a conexão foi fechada
});

test('quem perde a internet some, e volta sozinho com o que tinha', async () => {
  const firebase = fakeFirebase();
  const clock = fakeClock();
  const ana = await device(firebase, clock);
  const beto = await device(firebase, clock);
  beto.run(`room.presence({ nm: 'Beto', x: 1 })`);
  await settle(clock);
  beto.drop();
  await settle(clock);
  assert.equal(ana.names(), '?');
  assert.equal(beto.run('room.connected()'), false);
  beto.back();
  await settle(clock);
  assert.equal(beto.run('room.connected()'), true);
  assert.equal(ana.names(), '?,Beto');
});

test('se o Firebase demora a tentar de novo, a sala insiste por conta própria', async () => {
  const firebase = fakeFirebase();
  const clock = fakeClock();
  const beto = await device(firebase, clock);
  beto.drop();
  await settle(clock, 5000);
  assert.equal(beto.run('room.connected()'), false);
  beto.link.wakes = true; // a internet voltou, mas o Firebase só tentaria daqui a minutos
  await settle(clock, 16000);
  assert.equal(beto.run('room.connected()'), true);
});

test('o Firebase só usa WebSocket: o outro caminho é bloqueado pela CSP e prendia o aparelho fora do online', () => {
  const read = (file) => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
  assert.match(read('js/online/firebase-room.js'), /forceWebSockets\(\);\s*return/);
  assert.doesNotMatch(read('index.html').match(/script-src[^;]*/)[0], /firebasedatabase|firebaseio/);
});

test('limpeza atrasada não tira da sala quem já voltou', async () => {
  const firebase = fakeFirebase();
  const clock = fakeClock();
  const ana = await device(firebase, clock);
  ana.run(`room.presence({ nm: 'Ana' })`);
  await settle(clock);
  firebase.seats.clear();
  firebase.tell();
  await settle(clock);
  assert.equal(firebase.seats.size, 1);
  assert.equal(ana.names(), 'Ana');
});

test('presença estragada vinda da rede vira vazia', () => {
  const { run } = createGame();
  for (const text of ['{', '[1]', 'null', '3', undefined])
    assert.equal(run(`JSON.stringify(readPresence(${JSON.stringify(text)}))`), '{}');
});

test('sem os dados do projeto o online do Firebase fica desligado, e o código da sala cabe na regra', () => {
  const { run } = createGame();
  assert.equal(run('hasRooms()'), !!run('FIREBASE_CONFIG'));
  const rules = fs.readFileSync(path.join(__dirname, '../firebase/database.rules.json'), 'utf8');
  const pattern = new RegExp(/matches\(\/(.+?)\/\)/.exec(JSON.parse(rules).rules.salas.$sala['.read'])[1]);
  assert.match(run(`roomSlug('dono-' + 'ABCD')`), pattern);
});

test('internet que corta a conexão: tenta de novo, sem insistir quando o Firebase recusa', async () => {
  const clock = fakeClock();
  const { run } = createGame({ clock });
  run(`var log = []; var fails = (times, code) => async () => {
    log.push(code);
    if (log.filter((c) => c === code).length <= times) throw Object.assign(new Error(code), code === 'rede' ? {} : { code });
    return 'entrou';
  };
  var ends = {};
  for (const [name, times, code] of [['cai3', 3, 'rede'], ['login2', 2, 'auth/network-request-failed'], ['recusa', 9, 'auth/admin-restricted-operation']])
    insist(fails(times, code)).then((v) => (ends[name] = v), (e) => (ends[name] = e.message));`);
  await settle(clock, 12000);
  assert.equal(run('ends.cai3'), 'entrou');
  assert.equal(run('ends.login2'), 'entrou');
  assert.equal(run('ends.recusa'), 'auth/admin-restricted-operation');
  assert.equal(run("log.filter((c) => c === 'auth/admin-restricted-operation').length"), 1);
});

test('login que falha fecha a conexão, e tocar duas vezes em criar abre uma sala só', async () => {
  const clock = fakeClock();
  const link = fakeFirebase().connect();
  link.sdk.signInAnonymously = async () => {
    throw Object.assign(new Error('não'), { code: 'auth/operation-not-allowed' });
  };
  const { run } = createGame({ clock, extras: { sdk: link.sdk } });
  run(`var fail = ''; new FirebaseRoom('dono-abcd', sdk).open().catch((e) => (fail = e.code))`);
  await settle(clock);
  assert.equal(run('fail'), 'auth/operation-not-allowed');
  assert.ok(link.disposed);
  run(
    `var opened = 0; var enter = () => new Promise((r) => { opened++; setTimeout(r, 500); }); connectOnce(enter); connectOnce(enter)`,
  );
  await settle(clock);
  assert.equal(run('opened'), 1);
  run('connectOnce(enter)');
  await settle(clock);
  assert.equal(run('opened'), 2);
});
