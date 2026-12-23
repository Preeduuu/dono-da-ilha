// Partidas online inteiras, com gente caindo e voltando.
const test = require('node:test');
const assert = require('node:assert/strict');
const { createTable, SHARED_VIEW } = require('./mesa-online');

const role = (device) => device.run('NET.role');
const moves = (device) => device.run('game.rollN');
const SECOND = 1000;

async function openTable(names, options = {}) {
  const table = createTable(options);
  const [host, ...guests] = names.map((name) => table.open(name));
  const code = await table.start(host, guests, options.cfg);
  return { table, host, guests, code };
}
/** A criptografia roda no relógio de verdade: dá um tempo para as missões chegarem. */
async function settle(table) {
  for (let k = 0; k < 8; k++) {
    await table.wait(500);
    await new Promise((r) => setTimeout(r, 15));
  }
}
async function playToTheEnd(table, watcher) {
  for (let k = 0; k < 400 && watcher().run('game.phase') !== 'over'; k++) await table.wait(30 * SECOND, table.play);
  assert.equal(watcher().run('game.phase'), 'over', 'a partida não terminou');
}

for (const privateField of [false, true]) {
  const where = privateField ? 'servidor do PC' : 'sala do Claude';

  test(`${where}: partida inteira com 3 pessoas e 1 bot, todos vendo o mesmo`, async () => {
    const { table, host, guests } = await openTable(['Ana', 'Beto', 'Caio'], {
      privateField,
      cfg: { bots: 1, lim: 15 },
    });
    await playToTheEnd(table, () => host);
    await table.wait(SECOND);
    for (const guest of guests) assert.equal(guest.run(SHARED_VIEW), host.run(SHARED_VIEW));
    assert.equal(table.rejected, 0);
  });

  test(`${where}: cada aparelho só recebe a própria missão`, async () => {
    const { table, host, guests } = await openTable(['Ana', 'Beto', 'Caio'], { privateField });
    await settle(table);
    for (const guest of guests) {
      const id = guest.run('myPlayer().id');
      assert.equal(guest.run('JSON.stringify(Object.keys(game.miss))'), JSON.stringify([String(id)]));
      assert.equal(guest.run(`JSON.stringify(game.miss[${id}])`), host.run(`JSON.stringify(game.miss[${id}])`));
      const seen = guest.run('JSON.stringify(NET.room.peers().find((p) => p.presence.h).presence)');
      const hostPresence = JSON.parse(seen);
      assert.equal(hostPresence.g.ms, undefined);
      if (privateField)
        assert.deepEqual(hostPresence.priv, JSON.parse(host.run(`JSON.stringify(packMission(game.miss[${id}]))`)));
      else assert.equal(new Set(hostPresence.sec.filter(Boolean).map((s) => s.length)).size, 1); // o tamanho não entrega nada
    }
    if (!privateField) {
      // a caixa do Caio não abre no aparelho do Beto
      const [beto, caio] = guests;
      const result = await beto.run(`(async () => {
        const host = NET.room.peers().find((p) => p.presence.h).presence;
        return unseal(host.sec[${caio.run('myPlayer().id')}], host.k).then(() => 'abriu', () => 'fechada');
      })()`);
      assert.equal(result, 'fechada');
    }
  });

  test(`${where}: quem criou a sala sai e outro jogador assume até o fim`, async () => {
    const { table, host, guests } = await openTable(['Ana', 'Beto', 'Caio'], { privateField, cfg: { lim: 12 } });
    await table.wait(60 * SECOND, table.play);
    table.close(host);
    await table.wait(30 * SECOND, table.play);
    assert.equal(guests.filter((g) => role(g) === 'host').length, 1);
    const [leader] = guests.filter((g) => role(g) === 'host');
    await settle(table);
    const [guest] = guests.filter((g) => role(g) === 'client');
    const mission = `JSON.stringify(game.miss[${guest.run('myPlayer().id')}])`;
    assert.equal(guest.run(mission), leader.run(mission));
    const before = moves(leader);
    await table.wait(90 * SECOND, table.play);
    assert.ok(moves(leader) > before, 'a partida parou depois da troca');
    await playToTheEnd(table, () => leader);
    await table.wait(SECOND);
    assert.equal(guests[0].run(SHARED_VIEW), guests[1].run(SHARED_VIEW));
  });
}

test('quem criou volta depois e entra como convidado, no mesmo lugar', async () => {
  const { table, host, guests } = await openTable(['Ana', 'Beto', 'Caio']);
  await table.wait(60 * SECOND, table.play);
  table.close(host);
  await table.wait(40 * SECOND, table.play);
  const back = table.open('Ana', host.saved);
  back.run(`resumeSaved(store.get(KEY_SAVE))`);
  await table.wait(8 * SECOND, table.play);
  const all = [back, ...guests];
  assert.equal(all.filter((d) => role(d) === 'host').length, 1);
  assert.equal(role(back), 'client');
  assert.equal(back.run('myPlayer().name'), 'Ana');
  await table.wait(20 * SECOND, table.play);
  assert.equal(new Set(all.map((d) => d.run('game.round'))).size, 1);
});

test('quem criou recarrega rápido e continua mandando na mesa', async () => {
  const { table, host, guests } = await openTable(['Ana', 'Beto', 'Caio']);
  await table.wait(60 * SECOND, table.play);
  table.close(host);
  await table.wait(3 * SECOND);
  const back = table.open('Ana', host.saved);
  back.run(`resumeSaved(store.get(KEY_SAVE))`);
  await table.wait(30 * SECOND, table.play);
  assert.equal(role(back), 'host');
  assert.ok(guests.every((g) => role(g) === 'client'));
  const before = moves(guests[0]);
  await table.wait(60 * SECOND, table.play);
  assert.ok(moves(guests[0]) > before);
});

test('celular do anfitrião dorme e acorda: nunca ficam dois mandando', async () => {
  const { table, host, guests } = await openTable(['Ana', 'Beto', 'Caio']);
  await table.wait(60 * SECOND, table.play);
  host.state = 'asleep';
  await table.wait(45 * SECOND, table.play);
  assert.equal(guests.filter((g) => role(g) === 'host').length, 1);
  host.state = 'on';
  await table.wait(8 * SECOND, table.play);
  assert.equal([host, ...guests].filter((d) => role(d) === 'host').length, 1);
  assert.equal(role(host), 'client');
});

const owned = (device, id) => device.run(`ownedBy(${id}).length`);

test('convidado cai: ninguém joga por ele, e ele volta para o mesmo lugar', async () => {
  const { table, host, guests, code } = await openTable(['Ana', 'Beto', 'Caio']);
  const [beto] = guests;
  await table.wait(40 * SECOND, table.play);
  const id = beto.run('myPlayer().id');
  table.close(beto);
  await table.wait(3 * SECOND);
  const seat = () => host.run(`JSON.stringify([game.players[${id}].pos, statsOf(${id}).buy])`);
  const before = seat();
  await table.wait(60 * SECOND, table.play);
  assert.equal(seat(), before, 'o jogo andou ou comprou por quem estava fora');
  assert.equal(host.run(`game.players[${id}].bk`), false);
  const back = table.open('Beto', beto.saved);
  await table.join(back, code);
  await table.wait(3 * SECOND);
  assert.equal(back.run('myPlayer()?.name'), 'Beto');
  await table.wait(60 * SECOND, table.play);
  assert.equal(host.run(`game.players[${id}].bk`), false);
});

test('convidado some de vez: as cidades voltam à venda e a partida continua', async () => {
  const { table, host, guests } = await openTable(['Ana', 'Beto', 'Caio']);
  const [beto, caio] = guests;
  const id = beto.run('myPlayer().id');
  host.run(`game.props[1].o = game.props[3].o = ${id}; render()`);
  await table.wait(20 * SECOND, table.play);
  table.close(beto);
  await table.wait(110 * SECOND, table.play);
  assert.equal(owned(host, id), 0);
  assert.equal(caio.run(`game.players[${id}].left`), true);
  const before = moves(host);
  await table.wait(60 * SECOND, table.play);
  assert.ok(moves(host) > before, 'a partida ficou presa');
});

for (const [who, pick] of [
  ['convidado', (host, guests) => guests[0]],
  ['quem criou a sala', (host) => host],
]) {
  const leave = async () => {
    const { table, host, guests } = await openTable(['Ana', 'Beto', 'Caio']);
    const leaver = pick(host, guests);
    const id = leaver.run('myPlayer().id');
    host.run(`game.props[1].o = game.props[3].o = ${id}; render()`);
    await table.wait(5 * SECOND);
    leaver.click('quit');
    return { table, leaver, id, stay: [host, ...guests].filter((device) => device !== leaver) };
  };

  test(`${who} toca em Sair e não volta: a mesa anda e depois as cidades ficam livres`, async () => {
    const { table, id, stay } = await leave();
    await table.wait(40 * SECOND, table.play);
    const leader = stay.find((device) => role(device) === 'host');
    assert.ok(leader, 'a mesa ficou sem ninguém no comando');
    assert.equal(leader.run(`game.players[${id}].bk`), false, 'perdeu o lugar antes da hora');
    assert.ok(owned(leader, id) >= 2);
    const before = moves(leader);
    await table.wait(30 * SECOND, table.play);
    assert.ok(moves(leader) > before + 1, 'a mesa ficou esperando por quem saiu');
    await table.wait(60 * SECOND, table.play);
    for (const device of stay) {
      assert.equal(device.run(`game.players[${id}].left`), true);
      assert.equal(owned(device, id), 0);
    }
  });

  for (const pause of [3, 45])
    test(`${who} sai sem querer e volta em ${pause} segundos: continua com o que era dele`, async () => {
      const { table, leaver, id, stay } = await leave();
      const buys = stay[0].run(`statsOf(${id}).buy`);
      await table.wait(pause * SECOND, table.play);
      assert.equal(leaver.run("$('#btn-back').hidden"), false);
      leaver.click('netReturn');
      await table.wait(40 * SECOND);
      assert.equal(leaver.run('myPlayer()?.id'), id);
      const everyone = [leaver, ...stay];
      assert.equal(everyone.filter((device) => role(device) === 'host').length, 1);
      await table.wait(90 * SECOND, table.play);
      const leader = everyone.find((device) => role(device) === 'host');
      assert.equal(leader.run(`game.players[${id}].bk`), false);
      assert.equal(leader.run(`!!game.players[${id}].out`), false);
      assert.ok(leader.run(`statsOf(${id}).buy`) >= buys);
      await table.wait(3 * SECOND); // a última jogada ainda pode estar a caminho
      const settled = () => leader.run('STABLE.has(game.phase) || game.phase === "over"');
      for (let k = 0; k < 60 && !settled(); k++) await table.wait(SECOND);
      await table.wait(SECOND);
      for (const device of everyone) assert.equal(device.run(SHARED_VIEW), leader.run(SHARED_VIEW));
    });
}

test('voltar para uma sala que já acabou avisa e limpa o botão', async () => {
  const { table, guests, host } = await openTable(['Ana', 'Beto']);
  guests[0].click('quit');
  await table.wait(2 * SECOND);
  table.close(host);
  guests[0].click('netReturn');
  await table.wait(30 * SECOND);
  assert.equal(guests[0].run('NET.on'), false);
  assert.equal(guests[0].run("$('#btn-back').hidden"), true);
});

test('cor repetida na sala: quem entrou por último troca sozinho', async () => {
  const table = createTable();
  const [ana, beto, caio] = ['Ana', 'Beto', 'Caio'].map((name) => table.open(name));
  for (const device of [ana, beto, caio]) device.run('lobby.ocol = 2');
  await ana.run('netCreate()');
  const code = ana.run('NET.code');
  await table.join(beto, code);
  await table.wait(SECOND);
  const betoColor = beto.run('lobby.ocol');
  caio.run(`lobby.ocol = ${betoColor}`);
  await table.join(caio, code);
  await table.wait(2 * SECOND);
  assert.equal(ana.run('lobby.ocol'), 2);
  assert.equal(beto.run('lobby.ocol'), betoColor, 'quem já estava não pode mudar');
  assert.equal(new Set([ana, beto, caio].map((device) => device.run('lobby.ocol'))).size, 3);
});

test('convidado compra várias casas de uma vez, e o anfitrião confere o dinheiro', async () => {
  const { table, host, guests } = await openTable(['Ana', 'Beto'], { cfg: { miss: false } });
  const id = guests[0].run('myPlayer().id');
  host.run(
    `GROUP_TILES[0].forEach((i) => (game.props[i].o = ${id})); game.turn = ${id}; game.players[${id}].money = 5 * houseCost(1); enterPhase('end')`,
  );
  await table.wait(2 * SECOND);
  guests[0].click('build', { i: '1', n: '3' });
  await table.wait(2 * SECOND);
  const built = () => host.run('GROUP_TILES[0].reduce((sum, i) => sum + game.props[i].h, 0)');
  assert.equal(built(), 3);
  guests[0].click('bround', { g: '0', n: '99' });
  await table.wait(2 * SECOND);
  assert.equal(built(), 5, 'passou do dinheiro que tinha');
  assert.equal(host.run(`game.players[${id}].money`), 0);
});

test('a carta aparece para o convidado e espera por ele', async () => {
  const { table, host, guests } = await openTable(['Ana', 'Beto']);
  const id = guests[0].run('myPlayer().id');
  host.run(`game.turn = ${id}; game.phase = 'moving'; drawCard(game.players[${id}], 't', () => enterPhase('end'))`);
  await table.wait(2 * SECOND);
  assert.equal(guests[0].run('modalKind'), 'ncard');
  await table.wait(40 * SECOND);
  assert.equal(host.run('!!pendingCard'), true, 'a carta foi confirmada sem a pessoa');
  guests[0].click('cardOk');
  await table.wait(2 * SECOND);
  assert.equal(host.run('!!pendingCard'), false);
});

test('as mensagens cabem na sala com 8 jogadores e nomes compridos', async () => {
  const names = [
    'Conceição Ávila',
    'João Conceição',
    'Sebastião Açaí',
    'Inês Assunção',
    'Zé da Radiola',
    'Antônia Çá',
    'Mãe Lúcia Sé',
    'Tião Pé-de-Boi',
  ];
  const { table, host } = await openTable(names, { cfg: { lim: 12, timer: 60 } });
  await playToTheEnd(table, () => host);
  assert.equal(table.rejected, 0, `maior mensagem: ${table.biggest} bytes`);
});

test('uma pessoa de fora não consegue tomar a mesa', async () => {
  const { table, host, guests, code } = await openTable(['Ana', 'Beto']);
  const intruder = table.open('Intruso');
  await table.join(intruder, code);
  await table.wait(2 * SECOND);
  intruder.run(`NET.room.presence({ h: 1, code: NET.code, ep: 99, g: pack(), c: NET.cid })`);
  await table.wait(10 * SECOND, table.play);
  assert.equal(role(host), 'host');
  assert.equal(guests[0].run('NET.host'), host.peer);
});

test('convidado: o botão trava enquanto a jogada viaja e volta se o anfitrião não responder', async () => {
  const { table, host, guests } = await openTable(['Ana', 'Beto'], { cfg: { rnd: false } });
  const [beto] = guests;
  const button = () => beto.run("[$('#croll').hidden, $('#croll').disabled].join()");
  const playUntilBeto = () => host.run('currentPlayer().name') === 'Ana' && table.play();
  for (let k = 0; k < 200 && button() !== 'false,false'; k++) await table.wait(SECOND, playUntilBeto);
  assert.equal(button(), 'false,false', 'a vez do Beto não chegou');

  host.state = 'asleep';
  beto.click('roll');
  assert.equal(button(), 'false,true');
  await table.wait(6 * SECOND);
  assert.equal(button(), 'false,false');

  host.state = 'on';
  const before = moves(host);
  beto.click('roll');
  await table.wait(700); // os dados ainda estão rolando no aparelho do Beto
  assert.ok(moves(host) > before);
  beto.run('quitMatch()');
  await table.wait(3 * SECOND); // um erro aqui derruba o teste
  assert.equal(beto.run('game'), null);
});
