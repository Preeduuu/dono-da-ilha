// =====================================================================
// ONLINE (sala do Claude): o celular de quem cria roda o jogo e publica
//     o estado compactado na presença; os outros mandam jogadas numa fila.
// =====================================================================
const NET = {
  on: false,
  role: null,
  spect: false,
  code: '',
  room: null,
  cid: '',
  host: null,
  seq: 0,
  q: [],
  last: {},
  fx: [],
  fxN: 0,
  seenFx: 0,
  lastTr: 0,
  exec: false,
  pushT: null,
  lastG: '',
  offs: [],
  owners: {}, // cid -> aparelho que o usa (só no anfitrião)
  lostT: null,
  started: false,
  bots: 0,
  role0: 'p',
  // continuidade (handover.js) e missões (secrets.js)
  ep: 0, // número do anfitrião atual
  hostCid: '',
  hostLost: false,
  stableG: null, // último momento estável da partida, para outro jogador assumir
  hb: null,
  beatAt: 0,
  tickAt: 0,
  ticks: 0,
  lapsedAt: 0,
  warnedLost: false,
  away: {}, // cid -> desde quando está fora
  outAt: {}, // cid -> quando tocou em Sair
  joinedAt: 0, // ordem de chegada na sala
  watch: null,
  lastSecrets: '',
  secretBox: '',
  myMission: null,
};
function setCid(cid) {
  NET.cid = cid;
  try {
    sessionStorage.setItem('donoIlha.cid', cid);
  } catch (e) {}
}
setCid(
  (() => {
    try {
      return sessionStorage.getItem('donoIlha.cid');
    } catch (e) {
      return null;
    }
  })() || randomId(),
);
// Quem fecha o navegador e volta com o mesmo código retoma o próprio lugar na mesa.
const KEY_SEAT = 'donoIlha.seat';
const SEAT_LASTS_MS = 2 * 60 * 60 * 1000;
const rememberSeat = () =>
  store.set(KEY_SEAT, JSON.stringify({ code: NET.code, cid: NET.cid, role: NET.role, at: Date.now() }));
/** Sala que a pessoa deixou no meio e para onde ainda pode voltar. */
function seatToReturn() {
  try {
    const seat = JSON.parse(store.get(KEY_SEAT));
    return /^[A-Z]{4}$/.test(seat?.code) && Date.now() - seat.at < SEAT_LASTS_MS ? seat : null;
  } catch (e) {
    return null;
  }
}
/** Código da sala da partida salva neste aparelho, se ela for online. */
function savedRoom() {
  try {
    return JSON.parse(store.get(KEY_SAVE))?.net?.code || '';
  } catch (e) {
    return '';
  }
}
/** A partida online acabou ou não vale mais: tira o caminho de volta. */
function forgetSeat() {
  store.del(KEY_SEAT);
  if (savedRoom()) store.del(KEY_SAVE);
}
/** Botões da tela inicial para continuar o que ficou no meio. */
function renderReturn() {
  const seat = hasRooms() ? seatToReturn() : null,
    back = $('#btn-back');
  back.hidden = !seat;
  if (seat) back.textContent = `Voltar para a sala ${seat.code}`;
  $('#btn-resume').hidden = !store.get(KEY_SAVE) || (!!seat && savedRoom() === seat.code);
}
async function returnToRoom() {
  const seat = seatToReturn();
  if (!seat) return renderReturn();
  if (seat.role === 'host' && savedRoom() === seat.code && resumeSaved(store.get(KEY_SAVE))) return;
  $('#oname').value ||= lobby.oname || 'Jogador';
  $('#ocode').value = seat.code;
  await netJoin();
  if (!NET.room) return;
  setTimeout(() => {
    if (NET.role !== 'client' || NET.started || NET.code !== seat.code) return;
    netLeave();
    closeModal(true);
    forgetSeat();
    renderReturn();
    ltoast(`A partida da sala ${seat.code} já acabou.`);
  }, FIND_TABLE_MS);
}
const FIND_TABLE_MS = 25000; // cobre a troca de anfitrião, se quem saiu era quem mandava
function reclaimSeat(code) {
  try {
    const seat = JSON.parse(store.get(KEY_SEAT));
    if (seat?.code !== code || !/^[a-z0-9]{8,32}$/.test(seat.cid)) return;
    if (!NET.room.peers().some((p) => !p.sameTab && p.presence?.c === seat.cid)) setCid(seat.cid);
  } catch (e) {}
}
function myPlayer() {
  return game && game.players.find((p) => p.cid && p.cid === NET.cid && !p.isBot);
}
function isMine(p) {
  return !!p && !p.isBot && (NET.on ? !!p.cid && p.cid === NET.cid : true);
}
const safeColor = (c) => (/^#[0-9a-f]{6}$/i.test(c || '') ? c : '#888888');
/** Tira o HTML de um texto que veio de outro aparelho. O DOMParser não executa nada do que lê. */
const plainText = (h) => {
  const html = String(h || '').replace(/<br\s*\/?>/gi, ' ');
  return new DOMParser().parseFromString(html, 'text/html').body.textContent;
};
let roomPromise = null;
/** Num site comum não há sala: o online fica escondido. */
const hasRooms = () => !!(window.__mockRoom || window.claude || FIREBASE_CONFIG);
/** No Claude quem convida é o botão Compartilhar; fora dele, um link abre direto na sala. */
const hasInviteLink = () => !!window.__mockRoom || !window.claude;
function getRoomNs() {
  if (window.__mockRoom) return Promise.resolve(window.__mockRoom());
  if (!window.claude) return Promise.resolve(FIREBASE_CONFIG ? firebaseRooms : null);
  if (!roomPromise)
    roomPromise = new Promise((r) => {
      let done = false;
      setTimeout(() => {
        if (!done) r(null);
      }, 20000);
      try {
        Promise.resolve(window.claude && window.claude.use && window.claude.use('room')).then(
          (x) => {
            done = true;
            r(x || null);
          },
          () => {
            done = true;
            r(null);
          },
        );
      } catch (e) {
        r(null);
      }
    });
  return roomPromise;
}
function netFx(o) {
  NET.fxN++;
  NET.fx.push({ n: NET.fxN, ...o });
  if (NET.fx.length > 4) NET.fx.shift();
}
// ---- quem cria (host) ----
function netPush() {
  if (NET.role !== 'host' || !NET.room || !game) return;
  if (NET.pushT) return;
  NET.pushT = setTimeout(() => {
    NET.pushT = null;
    if (NET.role !== 'host' || !game) return;
    const g = pack();
    const j = JSON.stringify(g);
    if (j === NET.lastG) return pushSecrets();
    NET.lastG = j;
    NET.room.presence({ h: 1, code: NET.code, ep: NET.ep, st: 'game', g, nm: null, lob: null }).catch(() => {});
    pushSecrets();
  }, 60);
}
/** O que os convidados veem das regras antes de começar: [rodadas, preso não cobra]. */
const roomRules = () => {
  const { lim, jail } = readCfg();
  return [lim || 0, jail ? 1 : 0];
};
function netLobbyPush() {
  if (NET.role !== 'host' || !NET.room) return;
  NET.room
    .presence({
      h: 1,
      code: NET.code,
      st: 'lobby',
      nm: lobby.oname || 'Anfitrião',
      col: PLAYER_COLORS[lobby.ocol || 0],
      av: lobby.av,
      role: NET.role0,
      bots: NET.bots,
      rl: roomRules(),
      g: null,
    })
    .catch(() => {});
}
/**
 * Identidade do jogador dono desta presença, ou '' se não for confiável.
 * O cid aparece para todos na sala, então o anfitrião o prende ao primeiro aparelho que o usou:
 * outro aparelho só assume o lugar depois que aquele sair (reconexão).
 */
function trustedCid(peer) {
  const cid = String(peer.presence?.c || '');
  if (!/^[a-z0-9]{8,32}$/.test(cid)) return '';
  if (NET.role !== 'host') return cid;
  if (cid === NET.cid) return peer.sameTab ? cid : '';
  const owner = NET.owners[cid];
  if (owner && owner !== peer.peer && NET.room.peers().some((p) => p.peer === owner)) return '';
  NET.owners[cid] = peer.peer;
  return cid;
}
function lobbyPeers() {
  const out = [];
  const seen = new Set();
  for (const pr of NET.room.peers()) {
    const x = pr.presence || {},
      cid = trustedCid(pr);
    if (!cid || seen.has(cid)) continue;
    seen.add(cid);
    out.push({
      cid,
      name: String(x.nm || 'Jogador').slice(0, 14),
      col: safeColor(x.col),
      av: safeAvatar(x.av),
      role: x.role === 's' ? 's' : 'p',
      at: +x.at || 0,
      host: !!x.h,
      me: pr.sameTab,
    });
  }
  return out;
}
/** Ninguém fica com a cor de outro: quem entrou por último troca sozinho para uma livre. */
function settleColor() {
  if (NET.role !== 'client' || NET.started) return;
  const others = lobbyPeers().filter((x) => !x.me),
    mine = PLAYER_COLORS[lobby.ocol || 0];
  const cameFirst = (x) => x.host || x.at < NET.joinedAt || (x.at === NET.joinedAt && x.cid < NET.cid);
  if (!others.some((x) => x.col === mine && cameFirst(x))) return;
  const free = PLAYER_COLORS.findIndex((color) => !others.some((x) => x.col === color));
  if (free < 0) return;
  lobby.ocol = free;
  NET.room.presence({ col: PLAYER_COLORS[free] }).catch(() => {});
  ltoast('Essa cor já era de alguém na sala. Você ficou com outra.');
}
/** Os mesmos avisos servem aos dois papéis, porque eles podem trocar no meio da partida. */
function listenToRoom() {
  NET.offs.push(
    NET.room.onPeers((ch) => {
      if (NET.role === 'client') netClientPeers();
      else if (NET.started) netHostPeers(ch);
      else waitRoom();
    }),
    NET.room.onConnection(() => {
      if (!NET.started) return waitRoom();
      renderPanel(); // mostra ou tira o aviso de que está sem internet
      NET.lastG = '';
      if (NET.role === 'host') netPush();
      else netClientPeers();
    }),
  );
  startWatch();
  publishDeviceKey();
}
const guestCard = () => ({
  c: NET.cid,
  at: NET.joinedAt,
  nm: lobby.oname || 'Jogador',
  col: PLAYER_COLORS[lobby.ocol || 0],
  av: lobby.av,
  role: NET.role0,
  q: [],
});
async function netCreate() {
  const nm = ($('#oname').value || '').trim();
  if (!nm) return ltoast('Digite seu nome.');
  lobby.oname = nm;
  saveLobby();
  const ns = await netConnect();
  if (!ns) return;
  const code = Array.from({ length: 4 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ'[randomInt(24)]).join('');
  try {
    NET.room = await ns.join('dono-' + code.toLowerCase());
  } catch (e) {
    return ltoast('A sala não abriu: a internet falhou. Tente de novo.');
  }
  Object.assign(NET, {
    on: true,
    role: 'host',
    code,
    spect: false,
    last: {},
    owners: {},
    fx: [],
    fxN: 0,
    ep: 1,
    started: false,
  });
  forgetSecrets();
  NET.room.presence({ c: NET.cid }).catch(() => {});
  netLobbyPush();
  listenToRoom();
  waitRoom();
}
function netResumeHost(code) {
  getRoomNs().then(async (ns) => {
    if (!ns || !game) return;
    try {
      NET.room = await ns.join('dono-' + code.toLowerCase());
    } catch (e) {
      return;
    }
    Object.assign(NET, {
      on: true,
      role: 'host',
      code,
      started: true,
      ep: game.net.ep || 1,
      lapsedAt: Date.now(), // se alguém assumiu a mesa nesse meio-tempo, ela fica com ele
      last: {},
      owners: {},
      fx: [],
      fxN: 0,
    });
    reclaimSeat(code);
    rememberSeat();
    forgetSecrets();
    NET.room.presence({ c: NET.cid }).catch(() => {});
    for (const pr of NET.room.peers()) {
      const cid = trustedCid(pr);
      if (cid && Array.isArray(pr.presence.q)) NET.last[cid] = lastSeq(pr.presence.q);
    }
    listenToRoom();
    render();
    netPush();
  });
}
const lastSeq = (queue) => Math.max(0, ...queue.slice(-6).map((item) => +item?.[0] || 0));
function netHostPeers(ch) {
  for (const pr of ch.peers) {
    const queue = pr.presence?.q,
      cid = trustedCid(pr);
    if (!cid || cid === NET.cid || !Array.isArray(queue)) continue;
    if (!(cid in NET.last)) {
      NET.last[cid] = lastSeq(queue);
      continue;
    }
    for (const item of queue.slice(-6)) {
      const seq = +item?.[0];
      if (!(seq > NET.last[cid])) continue;
      NET.last[cid] = seq;
      try {
        netExec(item[1], cid);
      } catch (e) {
        console.warn('Jogada recusada', e);
      }
    }
  }
  if (ch.joined && ch.joined.length) {
    NET.lastG = '';
    netPush();
  }
  pushSecrets();
  showWhoIsAway();
}
let shownAway = '';
function showWhoIsAway() {
  const away = game.players
    .filter(isAway)
    .map((p) => p.id)
    .join();
  if (away === shownAway) return;
  shownAway = away;
  renderChips();
  renderPanel();
}
function netStart() {
  const ps = [];
  const peers = lobbyPeers().filter((x) => !x.host && x.role === 'p');
  if (NET.role0 === 'p')
    peers.unshift({
      cid: NET.cid,
      name: lobby.oname || 'Anfitrião',
      col: PLAYER_COLORS[lobby.ocol || 0],
      av: lobby.av,
    });
  const used = new Set();
  for (const x of peers.slice(0, 8)) {
    let c = x.col;
    if (used.has(c) || !PLAYER_COLORS.includes(c)) c = PLAYER_COLORS.find((k) => !used.has(k));
    used.add(c);
    ps.push({ name: x.name, color: c, av: x.av, isBot: false, cid: x.cid });
  }
  for (let k = 0; k < NET.bots && ps.length < 8; k++) {
    const c = PLAYER_COLORS.find((z) => !used.has(z));
    used.add(c);
    ps.push({ name: BOT_NAMES[k], color: c, isBot: true, cid: '' });
  }
  if (ps.length < 2) return ltoast('Precisa de pelo menos 2 jogadores (pode adicionar bots).');
  const cfg = { ...readCfg(), mode: 'online', rot: false };
  if (cfg.rnd) shuffle(ps);
  const players = dealAvatars(ps).map((p, k) => ({
    id: k,
    name: p.name,
    color: p.color,
    av: p.av,
    isBot: p.isBot,
    cid: p.cid,
    seat: 'b',
    money: cfg.cash,
    pos: 0,
    jail: false,
    jt: 0,
    free: [],
    bk: false,
  }));
  NET.started = true;
  NET.spect = NET.role0 === 's';
  const st = newState(cfg, players);
  st.net = { code: NET.code, ep: NET.ep };
  closeModal(true);
  const keep = { ...NET };
  launch(st);
  Object.assign(NET, { on: true, role: 'host', room: keep.room, code: keep.code, started: true, spect: keep.spect });
  for (const x of lobbyPeers()) NET.last[x.cid] = NET.last[x.cid] ?? 0;
  NET.lastG = '';
  rememberSeat();
  render();
}
function netExec(a, cid) {
  if (a?.a === 'shout') return shout(playerByCid(cid)?.id, +a.v);
  if (!game || game.phase === 'over' || !a || typeof a !== 'object') return;
  const sp = game.players.find((p) => p.cid === cid && !p.isBot && !p.bk);
  if (!sp) return;
  if (a.a === 'quit') return stepOut(sp);
  const TURN_ACTIONS = [
    'ferryGo',
    'take',
    'roll',
    'bail',
    'free',
    'buy',
    'skip',
    'pass',
    'end',
    'build',
    'sell',
    'mort',
    'unmort',
    'sellc',
    'bround',
    'sround',
    'bkYes',
  ];
  NET.exec = true;
  try {
    if (TURN_ACTIONS.includes(a.a)) {
      if (currentPlayer() !== sp) return;
      if (a.a === 'bkYes') {
        if (game.phase === 'debt') bankrupt(sp);
        return;
      }
      ACTIONS[a.a]({
        i: String(+a.i || 0),
        g: String(Math.min(7, Math.max(0, +a.g || 0))),
        n: String(Math.min(20, Math.max(1, Math.round(+a.n) || 1))),
      });
    } else if (a.a === 'bid') {
      if ([10, 50, 100].includes(+a.v)) placeBid(sp.id, +a.v);
    } else if (a.a === 'cardOk') {
      if (pendingCard && game.ui && game.ui.k === 'card' && game.ui.pid === sp.id) {
        game.ui = null;
        const f = pendingCard;
        pendingCard = null;
        f();
      }
    } else if (a.a === 'offerYes' || a.a === 'offerNo') {
      if (game.offer && game.offer.to === sp.id && game.phase === 'offer') answerOffer(a.a === 'offerYes');
    } else if (a.a === 'offerSend') {
      if (game.offer && game.offer.to === sp.id && game.phase === 'offer') {
        game.offer.ask = Math.max(game.offer.cash, Math.round(+a.v || 0));
        offerSend();
      }
    } else if (a.a === 'tqAcc' || a.a === 'tqRej' || a.a === 'tqCan') {
      answerQueued(sp.id, +a.n, a.a === 'tqAcc' ? 'acc' : a.a === 'tqRej' ? 'rej' : 'can');
    } else if (a.a === 'trade') {
      const td = a.td || {};
      const d = {
        from: sp.id,
        to: +td.to,
        give: uniqueCities(td.give),
        get: uniqueCities(td.get),
        gm: wholeMoney(td.gm),
        wm: wholeMoney(td.wm),
        note: '',
        counter: null,
      };
      const th = game.players[d.to];
      if (!th || th.bk || th === sp) return;
      if (game.phase === 'over' || game.phase === 'auction' || game.auc) return;
      const rq = (game.tq || []).find((q) => q.n === +td.rep && q.to === sp.id);
      if (rq) d.rep = rq.n;
      tradeDraft = d;
      sendTrade();
    }
  } finally {
    NET.exec = false;
    render();
    netPush();
  }
}
// ---- convidado (client) ----
async function netJoin() {
  const nm = ($('#oname').value || '').trim();
  if (!nm) return ltoast('Digite seu nome.');
  const code = ($('#ocode').value || '').trim().toUpperCase();
  if (!/^[A-Z]{4}$/.test(code)) return ltoast('O código tem 4 letras.');
  lobby.oname = nm;
  saveLobby();
  store.set('donoIlha.lastCode', code);
  const ns = await netConnect();
  if (!ns) return;
  try {
    NET.room = await ns.join('dono-' + code.toLowerCase());
  } catch (e) {
    return ltoast('Você não entrou na sala: a internet falhou. Tente de novo.');
  }
  Object.assign(NET, {
    on: true,
    role: 'client',
    code,
    spect: false,
    host: null,
    seq: Date.now(), // sempre cresce: recarregar a página não repete números que o anfitrião já viu
    q: [],
    seenFx: 0,
    lastTr: 0,
    started: false,
    ep: 0,
    role0: 'p',
  });
  reclaimSeat(code);
  forgetSecrets();
  // sempre depois de quem já está na sala, mesmo com o relógio do aparelho atrasado
  NET.joinedAt = Math.max(Date.now(), ...NET.room.peers().map((p) => (+p.presence?.at || 0) + 1));
  NET.room.presence(guestCard()).catch(() => {});
  listenToRoom();
  waitRoom();
  setTimeout(() => {
    if (NET.role === 'client' && !netHostPeer() && !NET.started) {
      NET.wmsg = `Ainda não achei quem criou a sala ${NET.code}. Confira o código e peça pra quem criou deixar o jogo aberto na tela, sem trocar de app. Assim que ele aparecer, esta tela atualiza sozinha.`;
      waitRoom();
    }
  }, 6000);
}
/** Quem comanda a mesa. Fica com o mesmo aparelho enquanto ele der sinal de vida. */
function netHostPeer() {
  const peers = NET.room ? NET.room.peers() : [],
    isHost = (p) => p.presence?.h && p.presence.code === NET.code && !p.sameTab;
  const current = peers.find((p) => p.peer === NET.host && isHost(p));
  if (current && !NET.hostLost) return current;
  const next = peers
    .filter((p) => p.peer !== NET.host && isHost(p) && mayLead(p.presence))
    .sort((a, b) => (+b.presence.ep || 0) - (+a.presence.ep || 0))[0];
  if (!next) return current || null;
  Object.assign(NET, {
    host: next.peer,
    hostCid: String(next.presence.c || ''),
    ep: +next.presence.ep || 1,
    hostLost: false,
    warnedLost: false,
    beatAt: Date.now(),
    hb: null,
    lastG: '',
    secretBox: '',
    seenFx: null,
  });
  return next;
}
/** Com a partida andando, só vale o anfitrião de volta ou um jogador que assumiu depois dele. */
function mayLead(x) {
  if (!NET.started || !NET.hostCid) return true;
  return x.c === NET.hostCid || (x.ep > NET.ep && !!playerByCid(x.c));
}
function netClientPeers() {
  if (NET.role !== 'client') return;
  const h = netHostPeer();
  if (!h) {
    if (!NET.started) waitRoom();
    return;
  }
  const x = h.presence;
  if (x.hb !== NET.hb) Object.assign(NET, { hb: x.hb, beatAt: Date.now(), hostLost: false });
  if (x.st === 'lobby' || !x.g) {
    if (!NET.started) waitRoom();
    return;
  }
  const js = JSON.stringify(x.g);
  if (js !== NET.lastG || !NET.started) {
    NET.lastG = js;
    netApply(x.g);
  }
  readSecret(h);
  showWhoIsAway();
}
function netApply(g) {
  setBoard(!!(g && g.bg));
  const first = !game || !NET.started;
  const prevRn = game ? game.rollN : 0,
    prevMap = game ? game.cfg.map : null;
  const wealth = first ? null : game.wealth; // cada aparelho anota o próprio gráfico: não gasta a rede
  const known = first ? [] : game.log;
  game = unpack(g);
  game.log = joinLog(game.log, known);
  game.wealth = wealth;
  noteWealth();
  showMyMission();
  if (STABLE.has(game.phase)) NET.stableG = g;
  if (first) {
    NET.started = true;
    rememberSeat(); // a TV que só assiste também volta com um toque
    holdBack();
    closeModal(true);
    clearAll();
    $('#lobby').hidden = true;
    $('#game').hidden = false;
    setRotation(0);
    applyMap(game.cfg.map);
    buildBoard();
    buildCubes();
    shownDice = '';
    $('#tok').innerHTML = '';
    restoreZoom();
    for (const k in lastMoney) delete lastMoney[k];
    clearInterval(clockTimer);
    clockTimer = setInterval(clientTick, 250);
  } else if (prevMap !== game.cfg.map || tileEls.length !== TILES.length) {
    applyMap(game.cfg.map);
    buildBoard();
    $('#tok').innerHTML = '';
  }
  NET.spect = !myPlayer();
  if (!first && game.rollN !== prevRn) {
    playSound('dice');
    const w1 = $('#w1'),
      w2 = $('#w2');
    w1.classList.add('rolling');
    w2.classList.add('rolling');
    setTimeout(() => {
      w1.classList.remove('rolling');
      w2.classList.remove('rolling');
      if (!game) return; // saiu da partida enquanto os dados rolavam
      shownDice = '';
      renderDice(true);
    }, 450);
  }
  if (NET.seenFx == null || first) NET.seenFx = Math.max(0, ...(g.FX || []).map((f) => f.n || 0));
  for (const f of g.FX || []) {
    if (!(f.n > NET.seenFx)) continue;
    NET.seenFx = f.n;
    if (f.k === 't') toast(escapeHtml(plainText(f.h)), game.players[f.p], 1);
    else if (f.k === 'b') burst(escapeHtml(plainText(f.t)), escapeHtml(plainText(f.s)), safeColor(f.c), !!f.f);
    else if (f.k === 'r' && game.players[f.p] && isIntIn(f.v, 0, shouts().length - 1))
      showShout(game.players[f.p], shouts()[f.v]);
  }
  render();
  if (game.phase === 'over' && modalKind !== 'over') clientOver();
}
function clientTick() {
  clockTick();
  const a = game && game.auc;
  const bar = $('#abar');
  if (a && bar) bar.style.width = Math.max(0, Math.min(100, (a.end - Date.now()) / 80)) + '%';
}
function clientOver() {
  forgetSeat();
  recordMatch();
  showResults('', '<button class="btn gold" data-a="toLobby">Voltar ao menu</button>');
}
function netAct(a, extra) {
  NET.seq++;
  NET.q.push([NET.seq, { a, ...extra }]);
  NET.q = NET.q.slice(-6);
  NET.room && NET.room.presence({ q: NET.q }).catch(() => {});
  playSound('click');
}
const REMOTE_ACTIONS = new Set([
  'tqAcc',
  'tqRej',
  'tqCan',
  'ferryGo',
  'take',
  'roll',
  'bail',
  'free',
  'buy',
  'skip',
  'pass',
  'end',
  'build',
  'sell',
  'mort',
  'unmort',
  'sellc',
  'bround',
  'sround',
  'bkYes',
  'bid',
  'cardOk',
  'offerYes',
  'offerNo',
]);
function netIntercept(a, d) {
  if (NET.role !== 'client') return hostLocalUI(a);
  if (a === 'quit') return false;
  if (a === 'toLobby' || a === 'abandon' || a === 'again') {
    netLeave();
    return false;
  }
  if (REMOTE_ACTIONS.has(a)) {
    const me = myPlayer();
    if (!me) return true;
    if (a === 'bid') {
      netAct('bid', { v: +d.v });
      return true;
    }
    if (a === 'ferryGo') {
      closeModal(true);
      netAct('ferryGo', { i: +d.i });
      return true;
    }
    if (a === 'tqAcc' || a === 'tqRej' || a === 'tqCan') {
      netAct(a, { n: +d.n });
      if (tradeDraft) {
        if (tradeDraft.tab !== 'all') tradeDraft.tab = 'in';
        setTimeout(() => {
          if (modalKind === 'trade' && tradeDraft && tradeDraft.tab !== 'new') renderTrade();
        }, 500);
      }
      return true;
    }
    if (['build', 'sell', 'mort', 'unmort'].includes(a)) {
      netAct(a, { i: +d.i, n: +d.n || 1 });
      pickedHouses = {};
      setTimeout(() => refreshModal(), 300);
      return true;
    }
    if (a === 'sellc') {
      netAct(a, { i: +d.i });
      closeModal(true);
      return true;
    }
    if (a === 'bround' || a === 'sround') {
      netAct(a, { g: +d.g, n: +d.n || 1 });
      pickedHouses = {};
      setTimeout(() => refreshModal(), 350);
      return true;
    }
    if (a === 'cardOk' || a === 'offerYes' || a === 'offerNo') {
      closeModal(true);
      netAct(a, {});
      return true;
    }
    if (a === 'bkYes') {
      closeModal(true);
    }
    netAct(a, {});
    if (a === 'roll' || a === 'end') waitForRoll();
    return true;
  }
  if (a === 'tSend') {
    const td = tradeDraft;
    if (!td) return true;
    netAct('trade', { td: { to: td.to, give: td.give, get: td.get, gm: td.gm, wm: td.wm, rep: td.rep || 0 } });
    if (td.rev) {
      tradeDraft = null;
      closeModal(true);
      ltoast('Contraproposta enviada');
      return true;
    }
    tradeDraft.note = 'Proposta enviada. Aguardando resposta…';
    tradeDraft.noteOk = true;
    renderTrade();
    return true;
  }
  if (a === 'tCounter') {
    const c = tradeDraft && tradeDraft.counter;
    if (!c) return true;
    netAct('trade', { td: { to: tradeDraft.to, give: c.give, get: c.get, gm: c.gm, wm: c.wm } });
    tradeDraft.note = 'Enviando a contraproposta…';
    tradeDraft.counter = null;
    renderTrade();
    return true;
  }
  if (a === 'offerSend') {
    const o = game.offer;
    if (o) {
      netAct('offerSend', { v: o.ask || o.cash });
    }
    closeModal(true);
    return true;
  }
  if (a === 'offerAsk') {
    clientOfferAsk();
    return true;
  }
  return ['rotate', 'tutStart', 'tipsReset', 'turbo'].includes(a);
}
/** No anfitrião, estes botões não valem durante uma partida online. */
function hostLocalUI(a) {
  if (a === 'cardOk' && game && game.ui) return true;
  return ['rotate', 'tutStart'].includes(a);
}
/** Um toque de cada vez: tocar de novo enquanto conecta não abre outra sala. */
let connecting = false;
async function connectOnce(enter) {
  if (connecting) return;
  connecting = true;
  const slow = setTimeout(() => ltoast('A internet está instável. Ainda tentando…'), 6000);
  try {
    await enter();
  } finally {
    clearTimeout(slow);
    connecting = false;
  }
}
/** Já baixa o Firebase quando a pessoa abre a aba Online, para a sala abrir mais rápido. */
function warmUpRooms() {
  if (FIREBASE_CONFIG && !window.__mockRoom && !window.claude) loadFirebase().catch(() => {});
}
async function netConnect() {
  ltoast('Conectando…');
  const ns = await getRoomNs();
  if (!ns) {
    openModal(
      `<h3>O online não abriu</h3><p>Confira a internet e tente de novo. Contra bots e no mesmo aparelho continuam funcionando.</p><button class="btn gold" data-a="close">Entendi</button>`,
    );
    return null;
  }
  return ns;
}
function netLeave() {
  NET.lastG = null;
  NET.lastTq = null;
  for (const f of NET.offs)
    try {
      f();
    } catch (e) {}
  NET.offs = [];
  clearInterval(NET.watch);
  if (NET.room) NET.room.leave().catch(() => {});
  forgetSecrets();
  Object.assign(NET, {
    on: false,
    role: null,
    room: null,
    spect: false,
    started: false,
    host: null,
    q: [],
    last: {},
    owners: {},
    wmsg: null,
    ep: 0,
    hostCid: '',
    hostLost: false,
    stableG: null,
    away: {},
    outAt: {},
  });
  renderTv();
}
Object.assign(ACTIONS, {
  ocol: (d) => {
    lobby.ocol = +d.v;
    renderLobby();
  },
  netCreate: () => connectOnce(netCreate),
  netJoin: () => connectOnce(netJoin),
  netReturn: () => connectOnce(returnToRoom),
  netInvite: () => netInvite(),
  netStart: () => netStart(),
  netCancel: () => {
    netLeave();
    closeModal(true);
  },
  netRole: (d) => {
    NET.role0 = d.v === 's' ? 's' : 'p';
    if (NET.role === 'host') netLobbyPush();
    else NET.room && NET.room.presence({ role: NET.role0 }).catch(() => {});
    if (IS_TV && NET.role0 === 's') goFullScreen();
    waitRoom();
  },
  ncol: (d) => {
    lobby.ocol = +d.v;
    NET.room && NET.room.presence({ col: PLAYER_COLORS[lobby.ocol] }).catch(() => {});
    waitRoom();
  },
  roomLimit: (d) => {
    $('#r-lim').value = d.v;
    renderPresets();
    saveLobby();
    netLobbyPush();
    waitRoom();
  },
  nbots: (d) => {
    NET.bots = +d.v;
    netLobbyPush();
    waitRoom();
  },
});
