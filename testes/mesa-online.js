// Uma sala de mentira com vários aparelhos, para jogar partidas online inteiras no Node.
const { createGame, fakeClock, DEFAULT_CFG } = require('./ambiente');

const ROOM_LIMIT = 4096; // bytes por aparelho, como na sala do Claude
const bytes = (value) => Buffer.byteLength(JSON.stringify(value));

/** privateField: true imita o servidor do PC; false imita a sala do Claude. */
function createTable({ privateField = false, latency = 40 } = {}) {
  const clock = fakeClock();
  const seats = new Map(); // id do aparelho -> { presence, notify }
  const table = { clock, seats, devices: [], biggest: 0, rejected: 0, wire: [] };
  let nextPeer = 1;

  const deliver = () => clock.setTimeout(() => seats.forEach((s) => s.notify()), latency);

  function roomFor(device) {
    const peer = `aparelho${nextPeer++}`;
    const listeners = new Set();
    let known = new Set();
    let closed = false;
    const seenBy = ({ presence }) => {
      if (!presence.priv) return presence;
      return { ...presence, priv: presence.priv[peer] ?? null };
    };
    const peers = () =>
      [...seats].map(([id, seat]) => ({
        peer: id,
        isMe: id === peer,
        sameTab: id === peer,
        presence: id === peer ? seat.presence : seenBy(seat),
      }));
    const notify = () => {
      if (closed || device.state !== 'on') return;
      const now = peers();
      const joined = now.filter((p) => !known.has(p.peer));
      known = new Set(now.map((p) => p.peer));
      listeners.forEach((listener) => listener({ peers: now, joined, left: [], updated: now }));
    };
    seats.set(peer, { presence: {}, notify });
    device.peer = peer;
    return {
      privatePresence: privateField,
      peers,
      connected: () => true,
      onConnection: () => () => {},
      onPeers(listener) {
        listeners.add(listener);
        clock.setTimeout(notify, 0);
        return () => listeners.delete(listener);
      },
      async presence(patch) {
        const seat = seats.get(peer);
        if (!seat) return;
        const next = { ...seat.presence, ...JSON.parse(JSON.stringify(patch)) };
        for (const key in next) if (next[key] === null) delete next[key];
        table.biggest = Math.max(table.biggest, bytes(next));
        if (bytes(next) > ROOM_LIMIT) {
          table.rejected++;
          throw new Error('presença grande demais');
        }
        seat.presence = next;
        table.wire.push({ peer, presence: next });
        if (table.wire.length > 50) table.wire.shift();
        deliver();
      },
      async leave() {
        closed = true;
        seats.delete(peer);
        deliver();
      },
    };
  }

  /** Abre o jogo em mais um aparelho. "saved" guarda o que sobrevive a fechar o navegador. */
  table.open = (name, saved = new Map()) => {
    const device = { name, saved, state: 'on' };
    // aparelho fechado não faz mais nada; aparelho dormindo atrasa tudo
    const guard = (fn) =>
      function run() {
        if (device.state === 'on') fn();
        else if (device.state === 'asleep') clock.setTimeout(run, 250);
      };
    const every = (fn) => () => device.state === 'on' && fn();
    const game = createGame({
      clock,
      saved,
      extras: {
        setTimeout: (fn, ms) => clock.setTimeout(guard(fn), ms),
        setInterval: (fn, ms) => clock.setInterval(every(fn), ms),
        requestAnimationFrame: (fn) => clock.setTimeout(guard(fn), 16),
        __mockRoom: () => ({ join: async () => roomFor(device) }),
      },
    });
    device.run = game.run;
    device.click = (action, data = {}) =>
      game.run(`(() => {
        const data = ${JSON.stringify(data)};
        if (NET.on && netIntercept('${action}', data)) return;
        ACTIONS['${action}']?.(data);
      })()`);
    game.run(`$('#oname').value = ${JSON.stringify(name)}`);
    table.devices.push(device);
    return device;
  };
  table.close = (device) => {
    device.state = 'closed';
    seats.delete(device.peer);
    deliver();
  };

  /** Avança o relógio. As pausas reais deixam a criptografia terminar. */
  table.wait = async (ms, eachSecond = () => {}) => {
    const end = clock.now() + ms;
    let mark = clock.now();
    while (clock.now() < end) {
      if (!clock.step()) break;
      if (clock.now() - mark >= 250) {
        mark = clock.now();
        await new Promise((r) => setImmediate(r));
        eachSecond();
      }
    }
    await new Promise((r) => setImmediate(r));
  };

  table.start = async (host, guests, { bots = 0, ...cfg } = {}) => {
    await host.run('netCreate()');
    const code = host.run('NET.code');
    for (const guest of guests) await table.join(guest, code);
    await table.wait(500);
    host.run(`readCfg = () => (${JSON.stringify({ ...DEFAULT_CFG, ...cfg })}); NET.bots = ${bots}; netStart()`);
    await table.wait(1000);
    return code;
  };
  table.join = async (device, code) => {
    device.run(`$('#ocode').value = '${code}'`);
    await device.run('netJoin()');
  };
  /** Uma jogada simples de cada pessoa que estiver com o jogo aberto. */
  table.play = () => {
    for (const device of table.devices) {
      if (device.state !== 'on') continue;
      const move = device.run(NEXT_MOVE);
      if (move) device.click(move.a, move.d);
    }
  };
  return table;
}

const NEXT_MOVE = `(() => {
  const me = game && NET.on && myPlayer();
  if (!me || me.bk || game.phase === 'over') return null;
  if (NET.role === 'host' ? pendingCard && !game.ui : game.ui && game.ui.pid === me.id) return { a: 'cardOk' };
  if (game.phase === 'auction')
    return game.auc.lead !== me.id && game.auc.bid < 90 && me.money > 200 ? { a: 'bid', d: { v: 10, id: me.id } } : null;
  if (currentPlayer() !== me) return null;
  if (game.phase === 'roll') return { a: 'roll' };
  if (game.phase === 'action') return me.money >= TILES[me.pos].p ? { a: 'buy' } : { a: Math.random() < 0.5 ? 'skip' : 'pass' };
  if (game.phase === 'end') {
    const build = OWNABLE.find((i) => canBuild(me.id, i) && me.money > 400);
    return build != null && Math.random() < 0.7 ? { a: 'build', d: { i: String(build) } } : { a: 'end' };
  }
  if (game.phase === 'debt') {
    const house = OWNABLE.find((i) => canSellHouse(me.id, i));
    if (house != null) return { a: 'sell', d: { i: String(house) } };
    const city = OWNABLE.find((i) => canMortgage(me.id, i));
    return city != null ? { a: 'mort', d: { i: String(city) } } : { a: 'bkYes' };
  }
  return null;
})()`;

/** O que todo aparelho precisa ver igual. */
const SHARED_VIEW = `JSON.stringify([game.turn, game.round, game.phase, game.players.map((p) => [p.name, p.money, p.pos, p.bk]), game.props])`;

module.exports = { createTable, SHARED_VIEW };
