// =====================================================================
// QUANDO ALGUÉM CAI NO ONLINE
//     - Convidado fora: o jogo age por ele até voltar.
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
  PLAYER_AWAY_MS = 20000,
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
  const p = currentPlayer();
  if (now - (NET.away[p.cid] || now) >= PLAYER_AWAY_MS && (STABLE.has(game.phase) || pendingCard))
    autoAct(`${escapeHtml(p.name)} está fora: o jogo agiu no lugar`);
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
  const me = myPlayer();
  log(`${nameTag(me)} assumiu a mesa${game.miss ? '. As missões secretas foram sorteadas de novo' : ''}`);
  toast(`${escapeHtml(me.name)} assumiu a mesa e a partida continua`, me);
  render();
}
