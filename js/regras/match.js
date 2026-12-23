// =====================================================================
// INÍCIO, SALVAR, CONTINUAR
// =====================================================================
let lastSave = null;
function save() {
  if (!game || !STABLE.has(game.phase)) return;
  try {
    lastSave = JSON.stringify(game);
    store.set(KEY_SAVE, lastSave);
  } catch (e) {}
}
/** Quem joga primeiro escolhe as cidades antes. Com R$ 60 a mais por lugar na fila, a chance de vencer se iguala
 *  (medido com testes/equilibrio.js). */
const FAIR_START_BONUS = 60;
function newState(cfg, players) {
  const big = players.length >= 6;
  setBoard(big);
  const props = {};
  for (const i of OWNABLE) props[i] = { o: null, h: 0, m: false };
  const log0 = ['A partida começou. Boa sorte!'];
  const paid = {};
  if (cfg.fair) players.forEach((p, order) => (p.money += order * FAIR_START_BONUS));
  if (cfg.duel) {
    cfg = { ...cfg, lim: cfg.lim && cfg.lim < 25 ? cfg.lim : 25 };
    const pool = shuffle(OWNABLE.filter((i) => TILES[i].k === 'prop'));
    for (const p of players) {
      p.money += 500;
      let n = 0;
      for (const i of pool) {
        if (n >= 3) break;
        if (props[i].o != null) continue;
        if (GROUP_TILES[TILES[i].g].every((j) => j === i || props[j].o === p.id)) continue;
        props[i].o = p.id;
        paid[i] = { p: p.id, v: null, h: 'presente' };
        n++;
      }
    }
    log0.unshift('Duelo rápido: cada um ganhou 3 cidades sorteadas. Vai até 25 rodadas');
  }
  return {
    v: 1,
    cfg,
    players,
    props,
    turn: 0,
    phase: 'roll',
    dice: [3, 4],
    doubles: 0,
    again: false,
    pot: 0,
    debts: [],
    log: log0,
    miss: cfg.miss ? {} : null,
    big,
    missN: {},
    fest: null,
    boi: 0,
    ferryOk: null,
    ferried: false,
    round: 1,
    land: null,
    out: [],
    asked: {},
    offer: null,
    auc: null,
    stats: {},
    tileRent: {},
    paid,
    decks: { s: shuffle(CARDS.s.map((_, k) => k)), t: shuffle(CARDS.t.map((_, k) => k)) },
  };
}
/** Retoma uma partida salva. Devolve false se o texto não for uma partida deste jogo. */
function resumeSaved(json) {
  try {
    const state = JSON.parse(json);
    if (!isValidSave(state)) return false;
    lastSetup = null;
    launch(state);
    return true;
  } catch (e) {
    console.warn('Partida salva inválida', e);
    return false;
  }
}
function isValidSave(s) {
  if (!s || s.v !== 1 || !s.cfg || !s.props || !s.decks || !Array.isArray(s.players)) return false;
  const size = s.big ? 48 : 40;
  const okPlayer = (p, id) =>
    p.id === id &&
    isIntIn(p.pos, 0, size - 1) &&
    Number.isFinite(p.money) &&
    safeColor(p.color) === p.color &&
    Array.isArray(p.free);
  return isIntIn(s.players.length, 2, 8) && s.players.every(okPlayer) && isIntIn(s.turn, 0, s.players.length - 1);
}
function launch(state) {
  setBoard(!!state.big);
  clearAll();
  closeModal(true);
  if (NET.role === 'client') netLeave();
  game = state;
  gameSpeed = game.cfg.spd || 1;
  game.stats = game.stats || {};
  game.tileRent = game.tileRent || {};
  game.paid = game.paid || {};
  game.cfg.map = game.cfg.map || 'br';
  if (game.miss && !Object.keys(game.miss).length)
    for (const p of game.players) game.miss[p.id] = p.bk || game.missN[p.id] >= 3 ? null : drawMission(p);
  for (const k in lastMoney) delete lastMoney[k];
  $('#lobby').hidden = true;
  $('#game').hidden = false;
  manualRotation = null;
  applyRotation(currentPlayer(), true);
  applyMap(game.cfg.map);
  buildBoard();
  buildCubes();
  shownDice = '';
  resetClock();
  clearInterval(clockTimer);
  clockLast = Date.now();
  clockTimer = setInterval(clockTick, 250);
  $('#tok').innerHTML = '';
  tradeDraft = null;
  restoreZoom();
  if (!STABLE.has(game.phase)) {
    game.phase = 'roll';
    game.auc = null;
    game.offer = null;
  }
  if (game.net && game.net.code && NET.role !== 'host') netResumeHost(game.net.code);
  if (!game.wealth) noteWealth();
  render();
  requestAnimationFrame(renderTokens);
  save();
  scheduleBot();
}
function makePlayers(cfg, meName) {
  let ps = [];
  if (cfg.mode === 'local') {
    for (let k = 0; k < lobby.local; k++)
      ps.push({ name: (lobby.names[k] || '').trim() || defaultName(k), av: faceOf(k), isBot: false, seat: seatOf(k) });
    if (cfg.third && ps.length < 8) ps.push({ name: 'Seu Zé', isBot: true, seat: 'b' });
  } else {
    ps.push({ name: (meName || '').trim() || 'Você', av: lobby.av, isBot: false });
    for (let k = 0; k < lobby.bots; k++) ps.push({ name: BOT_NAMES[k], isBot: true });
  }
  ps = dealAvatars(ps).map((p, k) => ({ ...p, color: PLAYER_COLORS[k] }));
  if (cfg.rnd) shuffle(ps);
  return ps.map((p, k) => ({
    id: k,
    name: p.name.slice(0, 14),
    color: p.color,
    av: p.av,
    isBot: p.isBot,
    seat: p.seat || 'b',
    money: cfg.cash,
    pos: 0,
    jail: false,
    jt: 0,
    free: [],
    bk: false,
  }));
}
let lastSetup = null;
function startGame() {
  const cfg = readCfg();
  if (cfg.mode === 'local') {
    document.querySelectorAll('#names input').forEach((e, k) => (lobby.names[k] = e.value));
    document.querySelectorAll('#names select').forEach((e, k) => (lobby.seats[k] = e.value));
  }
  const name = $('#pname').value;
  saveLobby();
  lastSetup = { cfg, name };
  launch(newState(cfg, makePlayers(cfg, name)));
}
function toLobby() {
  clearAll();
  manualRotation = null;
  setRotation(0);
  netLeave();
  closeModal(true);
  game = null;
  clearEffects();
  $('#game').hidden = true;
  $('#lobby').hidden = false;
  $('#btn-resume').hidden = !store.get(KEY_SAVE);
}
