// =====================================================================
// ESTADO DA PARTIDA NO ONLINE: compactar para enviar, conferir ao receber
// =====================================================================
const MAX_STATE = 3100; // bytes. A sala recusa mais de 4 KB por aparelho, e chaves e missões também contam
const PAID_CODE = { compra: 'c', leilão: 'l', troca: 't', negociação: 'n', falência: 'f', presente: 'p', tomada: 'k' },
  PAID_NAME = { c: 'compra', l: 'leilão', t: 'troca', n: 'negociação', f: 'falência', p: 'presente', k: 'tomada' };
function pack() {
  const c = game.cfg;
  const g = {
    t: game.turn,
    ph: game.phase,
    d: game.dice,
    dn: game.doubles,
    ag: game.again ? 1 : 0,
    pot: game.pot,
    r: game.round,
    l: game.land,
    rn: game.rollN || 0,
    cf: [
      c.x2 ? 1 : 0,
      c.pot ? 1 : 0,
      c.auc ? 1 : 0,
      c.jail ? 1 : 0,
      c.mort ? 1 : 0,
      c.even ? 1 : 0,
      c.lim || 0,
      c.map || 'br',
      c.timer || 0,
      c.take ? 1 : 0,
      c.fest ? 1 : 0,
      c.ferry ? 1 : 0,
      c.miss ? 1 : 0,
      c.boi ? 1 : 0,
      c.lvl === 'hard' ? 1 : 0,
      c.trio ? 1 : 0,
    ],
    fe: game.fest ? [game.fest.i, game.fest.g] : 0,
    fo: game.ferryOk == null ? -1 : game.ferryOk,
    fd: game.ferried ? 1 : 0,
    bo: game.boi || 0,
    mn: game.missN || {},
    tq: (game.tq || []).map((q) => [q.n, q.from, q.to, q.give, q.get, q.gm, q.wm]),
    tk: game.takeOk == null ? -1 : game.takeOk,
    bg: game.big ? 1 : 0,
    db: game.debts.map((d) => [d.to, d.amt]),
    P: game.players.map((p) => [
      p.name,
      p.color,
      p.money,
      p.pos,
      p.jail ? 1 : 0,
      p.jt,
      p.free.map((f) => f.d).join(''),
      p.bk ? (p.left ? 2 : 1) : 0, // 2: saiu da partida
      p.isBot ? 1 : 0,
      p.cid || '',
      AVATAR_KEYS.indexOf(p.av),
      p.out ? 1 : 0, // tocou em Sair e ainda pode voltar
    ]),
    O: OWNABLE.map((i) => {
      const P = game.props[i];
      return (P.o == null ? '-' : P.o) + '' + P.h + (P.m ? 1 : 0);
    }).join(''),
    pd: OWNABLE.map((i) => {
      const x = game.paid[i];
      return x && x.p === game.props[i].o ? [x.v, PAID_CODE[x.h] || 't'] : 0;
    }),
    L: game.log.slice(0, 8),
    out: game.out,
    ch: game.champ ?? -1,
    A: game.auc ? { i: game.auc.i, b: game.auc.bid, ld: game.auc.lead, lf: Math.max(0, game.auc.end - Date.now()) } : 0,
    OF: game.offer
      ? { f: game.offer.from, to: game.offer.to, i: game.offer.i, c: game.offer.cash, fi: game.offer.final ? 1 : 0 }
      : 0,
    U: game.ui || 0,
    TR: game.tr || 0,
    FX: NET.fx,
    cl: game.cfg.timer && game.dl ? Math.max(0, game.dl - Date.now()) : 0,
    ST: game.players.map((p) => {
      const s = statsOf(p.id);
      return [s.rp, s.rr, s.buy, s.build, s.jail];
    }),
    RT: game.tileRent,
  };
  // Passou do limite: abre mão primeiro do que só enfeita.
  const size = () => new TextEncoder().encode(JSON.stringify(g)).length;
  while (size() > MAX_STATE && g.L.length > 3) g.L.pop();
  if (size() > MAX_STATE) g.RT = 0;
  if (size() > MAX_STATE) g.FX = NET.fx.slice(-1);
  if (size() > MAX_STATE) g.pd = 0;
  while (size() > MAX_STATE && g.L.length > 1) g.L.pop();
  return g;
}
// ---- leitura do estado recebido: nada do que vem da rede entra no jogo sem conferir ----
const uniqueCities = (list) => (Array.isArray(list) ? [...new Set(list)].filter((i) => OWNABLE.includes(i)) : []);
const wholeMoney = (v) => Math.max(0, Math.round(+v || 0));
function readStats(raw) {
  const rows = Array.isArray(raw) ? raw.slice(0, 8).filter(Array.isArray) : [];
  return Object.fromEntries(
    rows.map(([rp, rr, buy, build, jail], id) => [
      id,
      { rp: +rp || 0, rr: +rr || 0, buy: +buy || 0, build: +build || 0, jail: +jail || 0 },
    ]),
  );
}
/** Cartas de Habeas corpus guardadas: "s" e "t" dizem de qual baralho. */
const readFreeCards = (text) =>
  ['s', 't'].filter((d) => String(text).includes(d)).map((d) => ({ d, id: CARDS[d].findIndex((c) => c.k === 'free') }));
const readDebts = (raw, last) =>
  (Array.isArray(raw) ? raw : [])
    .slice(0, 8)
    .filter((d) => Array.isArray(d) && +d[1] > 0)
    .map((d) => ({ to: isIntIn(d[0], 0, last) ? d[0] : null, amt: wholeMoney(d[1]) }));
function readCard(u) {
  if (!u || u.k !== 'card') return null;
  return { k: 'card', pid: +u.pid, deck: u.deck === 's' ? 's' : 't', t: String(u.t), d: String(u.d) };
}
function readReply(tr) {
  if (!tr) return null;
  const c = tr.counter;
  const counter = c && {
    give: uniqueCities(c.give),
    get: uniqueCities(c.get),
    gm: wholeMoney(c.gm),
    wm: wholeMoney(c.wm),
  };
  return { pid: +tr.pid, n: +tr.n || 0, note: String(tr.note || ''), ok: !!tr.ok, counter: counter || null };
}
function readOffer(o, playerCount) {
  const valid =
    o && isIntIn(o.i, 0, boardSize - 1) && isIntIn(o.f, 0, playerCount - 1) && isIntIn(o.to, 0, playerCount - 1);
  return valid && TILES[o.i].k === 'prop'
    ? { from: o.f, to: o.to, i: o.i, cash: wholeMoney(o.c), final: !!o.fi }
    : null;
}
const isIntIn = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi;
function unpack(g) {
  const cf = g.cf || [];
  const cfg = {
    x2: !!cf[0],
    pot: !!cf[1],
    auc: !!cf[2],
    jail: !!cf[3],
    mort: !!cf[4],
    even: !!cf[5],
    lim: +cf[6] || 0,
    map: mapOrDefault(cf[7]),
    timer: +cf[8] || 0,
    take: !!cf[9],
    fest: !!cf[10],
    ferry: !!cf[11],
    miss: !!cf[12],
    boi: !!cf[13],
    lvl: cf[14] ? 'hard' : 'normal',
    trio: !!cf[15],
    mode: 'online',
    tips: false,
    spd: 1,
  };
  const players = (g.P || []).slice(0, 8).map((a, k) => ({
    id: k,
    name: String(a[0] || '?').slice(0, 14),
    color: safeColor(a[1]),
    money: +a[2] || 0,
    pos: isIntIn(a[3], 0, boardSize - 1) ? a[3] : 0,
    jail: !!a[4],
    jt: +a[5] || 0,
    free: readFreeCards(a[6]),
    bk: !!a[7],
    left: a[7] === 2,
    isBot: !!a[8],
    cid: String(a[9] || ''),
    av: safeAvatar(AVATAR_KEYS[a[10]]),
    out: !!a[11],
    seat: 'b',
  }));
  const props = {};
  OWNABLE.forEach((i, k) => {
    const t = String(g.O || '').substr(k * 3, 3);
    const o = +t[0];
    props[i] = {
      o: t[0] === '-' || !isIntIn(o, 0, players.length - 1) ? null : o,
      h: Math.min(5, +t[1] || 0),
      m: t[2] === '1',
    };
  });
  const paid = {};
  if (g.pd)
    OWNABLE.forEach((i, k) => {
      const x = g.pd[k];
      if (x && props[i].o != null)
        paid[i] = { p: props[i].o, v: x[0] == null ? null : +x[0], h: PAID_NAME[x[1]] || 'troca' };
    });
  const A = g.A,
    last = players.length - 1;
  return {
    v: 1,
    cfg,
    players,
    props,
    turn: isIntIn(g.t, 0, players.length - 1) ? g.t : 0,
    phase: String(g.ph || 'roll'),
    dice: Array.isArray(g.d) && isIntIn(g.d[0], 1, 6) && isIntIn(g.d[1], 1, 6) ? g.d : [3, 4],
    doubles: +g.dn || 0,
    again: !!g.ag,
    pot: +g.pot || 0,
    debts: readDebts(g.db, last),
    log: (g.L || []).map(String).slice(0, 8),
    round: +g.r || 1,
    land: isIntIn(g.l, 0, boardSize - 1) ? g.l : null,
    out: (g.out || []).filter((x) => isIntIn(x, 0, last)),
    champ: isIntIn(g.ch, 0, last) ? g.ch : null,
    asked: {},
    offer: readOffer(g.OF, players.length),
    auc:
      A && isIntIn(A.i, 0, boardSize - 1)
        ? {
            i: A.i,
            bid: +A.b || 0,
            lead: isIntIn(A.ld, 0, last) ? A.ld : null,
            end: Date.now() + (+A.lf || 0),
            max: {},
          }
        : null,
    stats: readStats(g.ST),
    tileRent: Object.fromEntries(OWNABLE.filter((i) => +g.RT?.[i] > 0).map((i) => [i, +g.RT[i]])),
    paid,
    decks: { s: [], t: [] },
    ui: readCard(g.U),
    tr: readReply(g.TR),
    takeOk: isIntIn(g.tk, 0, boardSize - 1) ? g.tk : null,
    big: !!g.bg,
    fest:
      Array.isArray(g.fe) && isIntIn(g.fe[0], 0, FESTIVALS.length - 1)
        ? { i: g.fe[0], g: isIntIn(g.fe[1], 0, 7) ? g.fe[1] : 0 }
        : null,
    ferryOk: isIntIn(g.fo, 0, boardSize - 1) ? g.fo : null,
    ferried: !!g.fd,
    boi: isIntIn(g.bo, 0, 6) ? g.bo : 0,
    miss: null, // chega à parte, só a do dono (secrets.js)
    missN: Object.fromEntries(players.map((p) => [p.id, +g.mn?.[p.id] || 0])),
    tq: Array.isArray(g.tq)
      ? g.tq
          .slice(0, 8)
          .filter((q) => Array.isArray(q) && isIntIn(q[1], 0, last) && isIntIn(q[2], 0, last))
          .map((q) => ({
            n: +q[0] || 0,
            from: q[1],
            to: q[2],
            give: uniqueCities(q[3]),
            get: uniqueCities(q[4]),
            gm: wholeMoney(q[5]),
            wm: wholeMoney(q[6]),
          }))
      : [],
    rollN: +g.rn || 0,
    dl: g.cl ? Date.now() + +g.cl : 0,
  };
}
