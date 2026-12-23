// =====================================================================
// QUANDO ALGUÉM CAI NO ONLINE
//     - Ninguém joga por ninguém. Quem cai ou toca em Sair tem um tempo para
//       voltar; depois disso, deixa a partida e o que era dele volta à venda.
//       Quem tocou em Sair perde a vez enquanto está fora, para a mesa andar.
//     - Anfitrião fora: outro jogador assume a mesa do último momento
//       estável da partida. Se o antigo voltar, entra como convidado.
//     Cada anfitrião tem um número (ep) maior que o do anterior: é assim
//     que todos sabem quem manda na mesa.
// =====================================================================
const TICK_MS = 1000,
  BEAT_EVERY = 4, // sinal de vida do anfitrião, em ticks
  FROZEN_MS = 5000, // relógio parado por mais que isso: este aparelho dormiu
  HOST_LOST_MS = 12000,
  NEXT_IN_LINE_MS = 6000, // espera extra de cada jogador na fila para assumir
  PLAYER_AWAY_MS = 90000, // saiu ou caiu e não voltou nesse tempo: saiu da partida
  BACK_AFTER_MS = 3000, // o aparelho de quem sai ainda aparece na sala por um instante
  QUIT_GRACE_MS = 1000, // tempo para o último recado chegar antes de largar a sala
  MAY_YIELD_MS = 60000; // só devolve a mesa quem caiu ou assumiu há pouco

const playerByCid = (cid) => game && game.players.find((p) => cid && p.cid === cid && !p.isBot);
const isConnected = () => {
  try {
    return NET.room.connected();
  } catch (e) {
    return true;
  }
};
/** Jogador de outro aparelho que não está na sala agora. */
function isAway(p) {
  if (!NET.on || !NET.started || !NET.room || p.isBot || p.bk || isMine(p)) return false;
  return !NET.room.peers().some((peer) => peer.presence?.c === p.cid);
}

function startWatch() {
  clearInterval(NET.watch);
  Object.assign(NET, { tickAt: Date.now(), ticks: 0, away: {} });
  NET.watch = setInterval(watchRoom, TICK_MS);
}
function watchRoom() {
  if (!NET.room) return;
  const now = Date.now(),
    asleep = now - NET.tickAt > FROZEN_MS || !isConnected();
  NET.tickAt = now;
  NET.ticks++;
  if (asleep) NET.lapsedAt = NET.beatAt = now;
  if (!NET.started || !game) return;
  if (NET.role === 'host') watchAsHost(now);
  else if (!asleep) watchAsGuest(now);
}

// ---- anfitrião ----
function watchAsHost(now) {
  if (yieldIfReplaced(now)) return;
  if (NET.ticks % BEAT_EVERY === 0) NET.room.presence({ hb: NET.ticks }).catch(() => {});
  if (game.phase === 'over' || now - NET.lapsedAt < FROZEN_MS) return;
  for (const p of game.players) {
    if (!isAway(p)) delete NET.away[p.cid];
    else NET.away[p.cid] = NET.away[p.cid] || now;
  }
  for (const p of activePlayers()) {
    if (now - (NET.away[p.cid] || now) >= PLAYER_AWAY_MS) leaveMatch(p);
    else if (p.out) holdSeat(p, now);
    if (game.phase === 'over') return;
  }
}
/** Um convidado tocou em Sair. */
function stepOut(p) {
  p.out = true;
  NET.outAt[p.cid] = Date.now();
  toast(`${escapeHtml(p.name)} saiu. Tem 1 minuto e meio para voltar antes de perder as cidades.`, p);
}
/** O lugar de quem saiu fica guardado, mas a mesa não espera por ele. */
function holdSeat(p, now) {
  if (!isAway(p)) {
    if (now - (NET.outAt[p.cid] || 0) < BACK_AFTER_MS) return;
    p.out = false;
    toast(`${escapeHtml(p.name)} voltou para a partida`, p);
    return render();
  }
  if (game.phase === 'offer' && game.offer.to === p.id) return answerOffer(false);
  if (p === currentPlayer()) passTurn(`${escapeHtml(p.name)} saiu: a vez passou`);
}
/** Sai da partida de propósito: avisa a mesa antes de largar a sala. O lugar fica guardado por um tempo. */
function quitMatch() {
  const room = NET.room,
    me = myPlayer(),
    playing = NET.started && me && !me.bk && game.phase !== 'over';
  if (playing && NET.role === 'client') netAct('quit');
  else if (playing) {
    save();
    me.out = true;
    clearTimeout(NET.pushT);
    NET.pushT = null;
    room.presence({ g: pack() }).catch(() => {});
  } else forgetSeat();
  NET.room = null; // netLeave não fecha a sala: o recado ainda está a caminho
  setTimeout(() => room?.leave().catch(() => {}), QUIT_GRACE_MS);
  toLobby();
}
function yieldIfReplaced(now) {
  if (now - NET.lapsedAt > MAY_YIELD_MS) return false;
  const rank = (cid) => playerByCid(cid)?.id ?? 99;
  const rival = NET.room.peers().find((peer) => {
    const x = peer.presence || {};
    if (peer.sameTab || !x.h || x.code !== NET.code || !x.g || !playerByCid(x.c)) return false;
    return x.ep > NET.ep || (x.ep === NET.ep && rank(x.c) < rank(NET.cid));
  });
  if (!rival) return false;
  clearAll();
  closeModal(true);
  tradeDraft = null;
  store.del(KEY_SAVE); // a partida que vale agora é a do outro aparelho
  lastSave = null;
  forgetSecrets();
  Object.assign(NET, { role: 'client', started: false, host: null, lastG: '', seq: now, q: [], ep: 0 });
  NET.room
    .presence({ h: null, st: null, g: null, ep: null, hb: null, sec: null, priv: null, bots: null, ...guestCard() })
    .catch(() => {});
  ltoast('Outro jogador assumiu a mesa enquanto você estava fora.');
  netClientPeers();
  return true;
}

// ---- convidado ----
function watchAsGuest(now) {
  const quiet = now - NET.beatAt;
  NET.hostLost = quiet > HOST_LOST_MS;
  if (!NET.hostLost || game.phase === 'over') return;
  const before = NET.host,
    host = netHostPeer();
  if (host && host.peer !== before) return netClientPeers(); // alguém já assumiu
  if (!NET.warnedLost) {
    NET.warnedLost = true;
    ltoast('Quem comandava a mesa saiu. Outro jogador vai assumir.');
  }
  const present = (p) => p.cid === NET.cid || !isAway(p);
  const line = game.players
    .filter((p) => !p.isBot && p.cid !== NET.hostCid && present(p))
    .sort((a, b) => a.bk - b.bk || a.id - b.id);
  const place = line.findIndex((p) => p.cid === NET.cid);
  if (place >= 0 && NET.stableG && quiet > HOST_LOST_MS + place * NEXT_IN_LINE_MS) takeTable();
}
/** O que falta no estado recebido (baralhos e missões) é sorteado de novo. */
function rebuildState(packed) {
  const state = unpack(packed);
  const held = state.players.flatMap((p) => p.free);
  for (const deck of ['s', 't'])
    state.decks[deck] = shuffle(
      CARDS[deck].map((_, id) => id).filter((id) => !held.some((f) => f.d === deck && f.id === id)),
    );
  state.miss = state.cfg.miss ? {} : null;
  state.tqn = Math.max(0, ...state.tq.map((q) => q.n));
  return state;
}
function takeTable() {
  const state = rebuildState(NET.stableG);
  state.wealth = game.wealth;
  state.players.forEach((p, id) => (p.out ||= !!game.players[id]?.out));
  const now = Date.now();
  state.net = { code: NET.code, ep: NET.ep + 1 };
  tradeDraft = null;
  forgetSecrets();
  Object.assign(NET, {
    role: 'host',
    ep: NET.ep + 1,
    host: null,
    lapsedAt: now,
    last: {},
    owners: {},
    away: {},
    outAt: {},
    q: [],
    fx: [],
    fxN: 0,
    lastG: '',
    warnedLost: false,
  });
  // jogadas que já estavam na fila eram para o anfitrião anterior
  for (const peer of NET.room.peers()) {
    const cid = trustedCid(peer);
    if (cid && Array.isArray(peer.presence.q)) NET.last[cid] = lastSeq(peer.presence.q);
  }
  NET.room.presence({ h: 1, code: NET.code, ep: NET.ep, hb: 0, q: null }).catch(() => {});
  launch(state);
  rememberSeat();
  const me = myPlayer();
  log(`${nameTag(me)} assumiu a mesa${game.miss ? '. As missões secretas foram sorteadas de novo' : ''}`);
  toast(`${escapeHtml(me.name)} assumiu a mesa e a partida continua`, me);
  render();
}
