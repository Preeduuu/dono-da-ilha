// =====================================================================
// REGRAS: POSSE, ALUGUEL, CONSTRUÇÃO, HIPOTECA
// =====================================================================
const currentPlayer = () => game.players[game.turn];
const activePlayers = () => game.players.filter((p) => !p.bk);
const isOwn = (i) => OWNABLE.includes(i);
const ownedBy = (pid) => OWNABLE.filter((i) => game.props[i].o === pid);
const houseCost = (i) => Math.round(GROUPS[TILES[i].g].hc * (festKey() === 'works' ? 0.5 : 1));
const nameTag = (p) => `\u27e6${p.id}\u27e7`;
const logToHtml = (h) =>
  escapeHtml(h).replace(/\u27e6(\d)\u27e7/g, (_, i) => {
    const p = game.players[+i];
    return p ? `<b class="pn" style="--c:${p.color}">${escapeHtml(p.name)}</b>` : '';
  });
const ownsSet = (pid, g) => GROUP_TILES[g].every((i) => game.props[i].o === pid);
const closedSets = (pid) => GROUPS.filter((_, g) => ownsSet(pid, g)).length;
const countKind = (pid, k) => OWNABLE.filter((i) => TILES[i].k === k && game.props[i].o === pid).length;
const diceSum = () => game.dice[0] + game.dice[1];

/** Preso não recebe aluguel, a não ser que a regra esteja desligada. */
const cannotCharge = (owner) => !!(game.cfg.jail && owner.jail);
function rentOf(i, sum) {
  return Math.round(rentBase(i, sum) * festMultiplier(i));
}
function rentBase(i, sum) {
  const t = TILES[i],
    P = game.props[i];
  if (P.o == null || P.m) return 0;
  if (t.k === 'prop') {
    if (P.h > 0) return t.r[P.h];
    return t.r[0] * (game.cfg.x2 && ownsSet(P.o, t.g) ? 2 : 1);
  }
  if (t.k === 'air') return 25 * 2 ** (countKind(P.o, 'air') - 1);
  if (t.k === 'util') return (sum ?? diceSum()) * (countKind(P.o, 'util') === 2 ? 10 : 4);
  return 0;
}
const houses = (g) => GROUP_TILES[g].map((i) => game.props[i].h);
function canBuild(pid, i) {
  const t = TILES[i],
    P = game.props[i];
  if (t.k !== 'prop' || P.o !== pid || P.h >= 5 || !ownsSet(pid, t.g)) return false;
  if (GROUP_TILES[t.g].some((j) => game.props[j].m)) return false;
  if (game.cfg.even && P.h > Math.min(...houses(t.g))) return false;
  return game.players[pid].money >= houseCost(i);
}
function canSellHouse(pid, i) {
  const t = TILES[i],
    P = game.props[i];
  if (t.k !== 'prop' || P.o !== pid || P.h <= 0) return false;
  if (game.cfg.even && P.h < Math.max(...houses(t.g))) return false;
  return true;
}
/**
 * Em que cidades entram (step 1) ou saem (step -1) as próximas casas. A lista já respeita a construção uniforme.
 * Começa por "first"; sem essa regra, fica só nela.
 */
function housePlan(g, step, max, first) {
  const spots = first != null && !game.cfg.even ? [first] : GROUP_TILES[g];
  const level = Object.fromEntries(spots.map((i) => [i, game.props[i].h]));
  const plan = [];
  while (plan.length < max) {
    const open = spots.filter((i) => (step > 0 ? level[i] < 5 : level[i] > 0));
    if (!open.length) break;
    const next = open.sort((a, b) => step * (level[a] - level[b]) || (b === first) - (a === first))[0];
    level[next] += step;
    plan.push(next);
  }
  return plan;
}
function buildPlan(pid, g, first) {
  if (!ownsSet(pid, g) || GROUP_TILES[g].some((i) => game.props[i].m)) return [];
  return housePlan(g, 1, Math.floor(Math.max(0, game.players[pid].money) / houseCost(GROUP_TILES[g][0])), first);
}
const sellPlan = (pid, g, first) => (ownsSet(pid, g) ? housePlan(g, -1, Infinity, first) : []);
const buildMany = (pid, g, count, first) =>
  buildPlan(pid, g, first)
    .slice(0, count)
    .filter((i) => buildHouse(pid, i)).length;
const sellMany = (pid, g, count, first) =>
  sellPlan(pid, g, first)
    .slice(0, count)
    .filter((i) => sellHouse(pid, i)).length;
function canMortgage(pid, i) {
  const t = TILES[i],
    P = game.props[i];
  if (!game.cfg.mort || P.o !== pid || P.m) return false;
  if (t.k === 'prop' && GROUP_TILES[t.g].some((j) => game.props[j].h > 0)) return false;
  return true;
}
const mortgageValue = (i) => Math.round(TILES[i].p / 2);
const bankValue = (i) => Math.round(TILES[i].p * (game.props[i].m ? 0.2 : 0.7));
function canSellCity(pid, i) {
  const t = TILES[i],
    P = game.props[i];
  if (P.o !== pid) return false;
  if (t.k === 'prop' && GROUP_TILES[t.g].some((j) => game.props[j].h > 0)) return false;
  return true;
}
const redeemCost = (i) => Math.round((TILES[i].p / 2) * 1.1);
const canRedeem = (pid, i) => game.props[i].o === pid && game.props[i].m && game.players[pid].money >= redeemCost(i);
function netWorth(p) {
  let v = p.money;
  for (const i of ownedBy(p.id)) {
    const P = game.props[i];
    v += P.m ? TILES[i].p / 2 : TILES[i].p;
    if (TILES[i].k === 'prop') v += P.h * houseCost(i);
  }
  return Math.round(v);
}
function liquid(p) {
  // quanto ainda dá pra levantar vendendo casas e cidades
  let v = 0;
  for (const i of ownedBy(p.id)) {
    const P = game.props[i];
    if (TILES[i].k === 'prop') v += (P.h * houseCost(i)) / 2;
    v += Math.round(TILES[i].p * (P.m ? 0.2 : 0.7));
  }
  return Math.floor(v);
}

// Dinheiro. "to" = id do jogador, ou null para o banco (vai pro Cofre se a regra estiver ligada)
function credit(to, x) {
  if (x <= 0) return;
  if (to == null) {
    if (game.cfg.pot) game.pot += x;
  } else game.players[to].money += x;
}
function charge(p, amt, to = null) {
  amt = Math.round(amt);
  if (amt <= 0) return;
  const now = Math.min(Math.max(0, p.money), amt);
  credit(to, now);
  p.money -= amt;
  if (amt > now) game.debts.push({ to, amt: amt - now });
}
function settleDebts() {
  for (const d of game.debts) {
    if (d.to == null || !game.players[d.to].bk) credit(d.to, d.amt);
  }
  game.debts = [];
}
/** Prêmio, Início ou venda pode cobrir a dívida: nesse caso paga quem estava esperando. */
function settleIfCovered(p) {
  if (p.money < 0 || !game.debts.length) return false;
  settleDebts();
  log(`${nameTag(p)} quitou as dívidas`);
  return true;
}

// =====================================================================
// GESTÃO (construir, vender, hipotecar) — usada por humanos e bots
// =====================================================================
function buildHouse(pid, i) {
  if (!canBuild(pid, i)) return false;
  const p = game.players[pid],
    c = houseCost(i);
  p.money -= c;
  game.props[i].h++;
  statsOf(pid).build++;
  if (!p.isBot) {
    seeTip('set');
    if (game.props[i].h === 5) burst('Hotel!', TILES[i].n, GROUPS[TILES[i].g].c, true);
  }
  log(`${nameTag(p)} construiu ${game.props[i].h === 5 ? 'um hotel' : 'casa ' + game.props[i].h} em ${TILES[i].n}`);
  playSound('buy');
  return true;
}
function sellHouse(pid, i) {
  if (!canSellHouse(pid, i)) return false;
  const p = game.players[pid],
    v = Math.round(houseCost(i) / 2);
  p.money += v;
  game.props[i].h--;
  log(`${nameTag(p)} vendeu uma construção em ${TILES[i].n} (+${formatMoney(v)})`);
  playSound('coin');
  return true;
}
function mortgageCity(pid, i) {
  if (!canMortgage(pid, i)) return false;
  const p = game.players[pid];
  p.money += mortgageValue(i);
  game.props[i].m = true;
  log(`${nameTag(p)} hipotecou ${TILES[i].n} (+${formatMoney(mortgageValue(i))})`);
  playSound('coin');
  return true;
}
function sellCity(pid, i) {
  if (!canSellCity(pid, i)) return false;
  const p = game.players[pid],
    v = bankValue(i);
  p.money += v;
  const P = game.props[i];
  P.o = null;
  P.m = false;
  P.h = 0;
  delete game.paid[i];
  log(`${nameTag(p)} vendeu ${TILES[i].n} ao banco (+${formatMoney(v)})`);
  playSound('coin');
  return true;
}
function redeemCity(pid, i) {
  if (!canRedeem(pid, i)) return false;
  const p = game.players[pid];
  p.money -= redeemCost(i);
  game.props[i].m = false;
  log(`${nameTag(p)} resgatou ${TILES[i].n} (-${formatMoney(redeemCost(i))})`);
  playSound('buy');
  return true;
}
function afterManage() {
  checkMissions();
  if (game.phase === 'debt' && currentPlayer().money >= 0) {
    seeTip('debt');
    settleIfCovered(currentPlayer());
    return enterPhase('end');
  }
  render();
  if (STABLE.has(game.phase)) save();
}
const canManageNow = () =>
  game && (NET.exec || isMine(currentPlayer())) && ['roll', 'action', 'end', 'debt'].includes(game.phase);
