// =====================================================================
// PARTIDA EM ANDAMENTO: estado, velocidade e timers
// =====================================================================
let game = null; // estado da partida (JSON puro, dá pra salvar)
let matchId = 0; // id da partida: timers antigos se anulam sozinhos
let gameSpeed = 1; // multiplicador de velocidade
const timers = new Set();
let auctionTimer = null,
  botTimer = null,
  burstTimer = null;
let turbo = store.get(KEY_TURBO) === '1',
  zoom = false,
  tipsSeen = new Set();
try {
  tipsSeen = new Set(JSON.parse(store.get(KEY_TIPS) || '[]'));
} catch (e) {}
/** Na vez dos bots tudo anda mais depressa: quem está jogando só espera. */
const BOT_PACE = 0.55;
const BOT_PACE_TURBO = 0.25;
const speedFactor = () => gameSpeed * (game?.players[game.turn]?.isBot ? (turbo ? BOT_PACE_TURBO : BOT_PACE) : 1);

function schedule(fn, ms) {
  const g = matchId;
  const t = setTimeout(
    () => {
      timers.delete(t);
      if (g === matchId && game) fn();
    },
    Math.max(0, ms * speedFactor()),
  );
  timers.add(t);
  return t;
}
function clearAll() {
  endTutorial();
  clearInterval(clockTimer);
  clockTimer = null;
  const ck = $('#clock');
  if (ck) ck.hidden = true;
  timers.forEach(clearTimeout);
  timers.clear();
  clearInterval(auctionTimer);
  clearTimeout(botTimer);
  auctionTimer = botTimer = null;
  pendingCard = null;
  forcedDice = null;
  matchId++;
}
