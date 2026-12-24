// =====================================================================
// FLUXO DO TURNO (máquina de estados)
//    roll -> moving -> action/end/debt -> end -> próximo
// =====================================================================
const STABLE = new Set(['roll', 'action', 'end', 'debt']);
const SETS_TO_WIN = 3;
/** Ritmo: dados rolando, tempo para ler o resultado e cada passo do peão. */
const DICE_ROLL_MS = 480;
const DICE_READ_MS = 300;
const STEP_MS = 95;
/** Vitória relâmpago: quem fechou 3 conjuntos e não deve nada. */
const lightningWinner = () =>
  game.cfg.trio && activePlayers().find((p) => p.money >= 0 && closedSets(p.id) >= SETS_TO_WIN);
function enterPhase(ph) {
  game.phase = ph;
  checkMissions();
  if (settleIfCovered(currentPlayer()) && ph === 'debt') game.phase = ph = 'end'; // o prêmio da missão cobriu a dívida
  const champion = lightningWinner();
  if (champion) {
    game.champ = champion.id;
    return gameOver(`Fechou ${SETS_TO_WIN} conjuntos`);
  }
  render();
  if (zoom) requestAnimationFrame(follow);
  if (STABLE.has(ph)) save();
  scheduleBot();
}
function startTurn() {
  game.doubles = 0;
  game.again = false;
  game.land = null;
  resetClock();
  enterPhase('roll');
  applyRotation();
  follow();
}
function timeUp() {
  passTurn(`Acabou o tempo de ${escapeHtml(currentPlayer().name)}: a vez passou`);
}
/** A vez passa, sem jogar pela pessoa. */
function passTurn(why) {
  const p = currentPlayer();
  if (pendingCard) {
    const confirm = pendingCard;
    pendingCard = null;
    game.ui = null;
    closeModal(true);
    resetClock();
    return confirm(); // carta não tem escolha
  }
  if (!['roll', 'action', 'end'].includes(game.phase)) return; // devendo, a mesa espera a pessoa resolver
  if (!modalLock) closeModal();
  toast(why, p);
  game.again = false;
  endTurn();
}

let forcedDice = null; // o tutorial combina os dados do próximo lance
function roll() {
  if (!game || game.phase !== 'roll') return;
  game.takeOk = null;
  game.ferryOk = null;
  game.ferried = false;
  game.phase = 'moving';
  game.rollN = (game.rollN || 0) + 1;
  render();
  playSound('dice');
  vibrate(20);
  const w1 = $('#w1'),
    w2 = $('#w2');
  w1.classList.add('rolling');
  w2.classList.add('rolling');
  if (game.cfg.boi && !currentPlayer().jail) $('#w3').classList.add('rolling');
  cubeSpin[0]++;
  cubeSpin[1]++;
  rotateDie(0, 1 + randomInt(6), true);
  rotateDie(1, 1 + randomInt(6), true);
  const w3 = $('#w3'),
    faces = ['+1', '+2', '+3', OX_ICON, 'R$50'];
  let bi = 0;
  const bTimer = setInterval(() => {
    if (!w3 || w3.hidden) {
      clearInterval(bTimer);
      return;
    }
    w3.innerHTML = faces[bi++ % faces.length];
  }, 90);
  timers.add(bTimer);
  schedule(() => clearInterval(bTimer), DICE_ROLL_MS - 10);
  schedule(() => {
    w1.classList.remove('rolling');
    w2.classList.remove('rolling');
    $('#w3').classList.remove('rolling');
    const [a, b] = forcedDice || [1 + randomInt(6), 1 + randomInt(6)];
    game.dice = [a, b];
    game.boi = game.cfg.boi && !currentPlayer().jail && !forcedDice ? 1 + randomInt(6) : 0;
    forcedDice = null;
    renderDice(true);
    schedule(() => afterRoll(a, b), DICE_READ_MS);
  }, DICE_ROLL_MS);
}

function afterRoll(a, b) {
  const p = currentPlayer(),
    dbl = a === b,
    sum = a + b;
  if (p.jail) {
    if (dbl) {
      p.jail = false;
      p.jt = 0;
      game.again = false;
      log(`${nameTag(p)} tirou dupla e saiu da Prisão`);
      toast(`Dupla! ${escapeHtml(p.name)} saiu da Prisão`, p);
      return walk(p, sum, 1, () => landOn(p, finishLanding));
    }
    p.jt++;
    if (p.jt >= 3) {
      charge(p, 50, null);
      p.jail = false;
      p.jt = 0;
      game.again = false;
      log(`${nameTag(p)} pagou ${formatMoney(50)} de fiança após 3 tentativas`);
      return walk(p, sum, 1, () => landOn(p, finishLanding));
    }
    log(`${nameTag(p)} tirou ${a}+${b} e segue preso (${p.jt}/3)`);
    game.again = false;
    return enterPhase('end');
  }
  if (dbl) {
    game.doubles++;
    if (game.doubles >= 3) {
      log(`${nameTag(p)} tirou 3 duplas seguidas`);
      toast('3 duplas seguidas: Prisão!', p);
      sendToJail(p);
      return enterPhase('end');
    }
    game.again = true;
  } else game.again = false;
  const bo = game.boi || 0;
  if (!bo) {
    log(`${nameTag(p)} tirou ${a}+${b}`);
    if (zoom) toast(`${escapeHtml(p.name)} tirou ${a} + ${b} = ${a + b}${dbl ? ' (dupla!)' : ''}`, p);
    return walk(p, sum, 1, () => landOn(p, finishLanding));
  }
  if (bo <= 3) {
    log(`${nameTag(p)} tirou ${a}+${b} e o Dado do Boi deu +${bo}`);
    if (zoom) toast(`${escapeHtml(p.name)} tirou ${a} + ${b} + ${bo} = ${sum + bo}${dbl ? ' (dupla!)' : ''}`, p);
    return walk(p, sum + bo, 1, () => landOn(p, finishLanding));
  }
  if (bo === 6) {
    p.money += 50;
    log(`${nameTag(p)} tirou ${a}+${b} e o Dado do Boi deu R$ 50`);
    toast(`Dado do Boi: ${escapeHtml(p.name)} ganhou R$ 50`, p);
    playSound('coin');
    return walk(p, sum, 1, () => landOn(p, finishLanding));
  }
  log(`${nameTag(p)} tirou ${a}+${b} e o Boi apareceu`);
  walk(p, sum, 1, () => {
    let k = 0,
      j = p.pos;
    while (k < boardSize) {
      if (isOwn(j) && game.props[j].o == null) break;
      j = (j + 1) % boardSize;
      k++;
    }
    if (k === 0 || k >= boardSize) return landOn(p, finishLanding);
    toast(`O Boi levou ${escapeHtml(p.name)} até ${TILES[j].n}`, p);
    log(`O Boi levou ${nameTag(p)} até ${TILES[j].n}`);
    walk(p, k, 1, () => landOn(p, finishLanding));
  });
}

// Anda casa por casa (animação). dir 1 = frente, -1 = trás
function hop(p) {
  const el = document.querySelector(`#tok [data-p="${p.id}"]`);
  if (!el) return;
  el.classList.remove('hop');
  void el.offsetWidth;
  el.classList.add('hop');
}
function walk(p, steps, dir, cb) {
  let n = steps;
  const step = () => {
    if (n <= 0) {
      renderTokens();
      return schedule(cb, 160);
    }
    p.pos = (p.pos + dir + boardSize) % boardSize;
    n--;
    if (dir > 0 && p.pos === 0) {
      if (festKey() === 'nosalary') log(`${festName()}: ${nameTag(p)} passou pelo Início sem receber`);
      else {
        p.money += 200;
        log(`${nameTag(p)} passou pelo Início e recebeu ${formatMoney(200)}`);
        playSound('coin');
        renderChips();
      }
    } else playSound('step');
    renderTokens();
    hop(p);
    follow();
    if (NET.role === 'host') netPush();
    schedule(step, STEP_MS);
  };
  step();
}
function sendToJail(p) {
  statsOf(p.id).jail++;
  p.pos = jailPos();
  p.jail = true;
  p.jt = 0;
  if (p === currentPlayer()) game.again = false;
  log(`${nameTag(p)} foi para a Prisão`);
  playSound('jail');
  vibrate(60);
  renderTokens();
}

function landOn(p, done) {
  const i = p.pos,
    t = TILES[i];
  game.land = i;
  if (t.k === 'tax') {
    charge(p, t.a, null);
    log(`${nameTag(p)} pagou ${formatMoney(t.a)} de ${t.n}`);
    toast(`${escapeHtml(p.name)} pagou ${formatMoney(t.a)} de ${t.n}.${taunt('tax')}`, p);
    playSound('bad');
  } else if (t.k === 'free') {
    if (game.cfg.pot && game.pot > 0) {
      const x = game.pot;
      game.pot = 0;
      p.money += x;
      const cn = currentMap().pot;
      log(`${nameTag(p)} levou o ${cn}: ${formatMoney(x)}!`);
      burst('+' + formatMoney(x), `${escapeHtml(p.name)} levou o ${cn}`, '#e0820b', true);
      playSound('win');
    } else log(`${nameTag(p)} está de Férias`);
  } else if (t.k === 'gojail') {
    sendToJail(p);
    toast(`${escapeHtml(p.name)} foi para a Prisão.${taunt('jail')}`, p);
  } else if (t.k === 'chance') return drawCard(p, 's', done);
  else if (t.k === 'chest') return drawCard(p, 't', done);
  else if (isOwn(i)) {
    const P = game.props[i];
    if (game.cfg.ferry && t.k === 'air' && !game.ferried) game.ferryOk = i;
    if (P.o != null && P.o !== p.id) {
      const o = game.players[P.o];
      if (P.m) log(`${t.n} está hipotecada: sem aluguel`);
      else if (cannotCharge(o)) {
        log(`${nameTag(o)} está preso: sem aluguel`);
        toast(`${escapeHtml(o.name)} está preso e não cobra aluguel.`, o);
      } else {
        const r = rentOf(i);
        charge(p, r, o.id);
        statsOf(p.id).rp += r;
        statsOf(o.id).rr += r;
        game.tileRent[i] = (game.tileRent[i] || 0) + r;
        if (r >= 150 && !p.isBot)
          burst(
            '-' + formatMoney(r),
            `${currentMap().ouch} Aluguel de ${t.n} para ${escapeHtml(o.name)}`,
            '#e5384f',
            false,
          );
        else if (r >= 150 && !o.isBot)
          burst('+' + formatMoney(r), `${escapeHtml(p.name)} pagou aluguel em ${t.n}`, '#16a34a', true);
        log(`${nameTag(p)} pagou ${formatMoney(r)} de aluguel para ${nameTag(o)}`);
        toast(`${escapeHtml(p.name)} pagou ${formatMoney(r)} para ${escapeHtml(o.name)}.${taunt('rent')}`, p);
        playSound('bad');
        vibrate(30);
        if (r >= 150) {
          botComment(o, 'rich');
          botComment(p, 'broke');
        }
      }
      if (game.cfg.take && t.k === 'prop' && !P.m) game.takeOk = i;
    } else log(`${nameTag(p)} parou em ${t.n}`);
  } else log(`${nameTag(p)} parou em ${t.n}`);
  done();
}
function canFerry(p) {
  return !!(
    game.cfg.ferry &&
    game.ferryOk != null &&
    game.ferryOk === p.pos &&
    !game.ferried &&
    !p.jail &&
    ['action', 'end'].includes(game.phase)
  );
}
const ferryCost = (p) => (game.props[p.pos] && game.props[p.pos].o === p.id ? 0 : 50);
function ferryModal() {
  const p = currentPlayer();
  if (!canFerry(p)) return;
  const c = ferryCost(p),
    { one, fem } = currentMap().station;
  openModal(
    `<div class="ph" style="--g:#1f4fa8"><small>Ferryboat · ${c ? formatMoney(c) : 'grátis (é seu)'}</small><h3 class="f">Viajar para ${fem ? 'outra' : 'outro'} ${one}</h3></div>
    <p>Quem chega viajando só visita: não dá para comprar o lugar nem mandar a leilão.</p>
    <div style="display:grid;gap:8px">${STATIONS.filter((i) => i !== p.pos)
      .map((i) => {
        const P = game.props[i],
          o = P.o != null ? game.players[P.o] : null;
        return `<button class="btn" data-a="ferryGo" data-i="${i}" ${p.money < c ? 'disabled' : ''} style="height:auto;padding:10px 12px;flex-direction:column;line-height:1.25">${TILES[i].n}<small style="display:block;font:700 12.5px Asap,sans-serif;opacity:.85">${o ? (o.id === p.id ? 'É sua' : cannotCharge(o) ? localize(`De ${escapeHtml(o.name)}: está preso, nada a pagar`) : `De ${escapeHtml(o.name)}: aluguel ${formatMoney(rentOf(i))}`) : 'Sem dono: nada a pagar'}</small></button>`;
      })
      .join('')}</div>
    <button class="btn ghost" data-a="close">Ficar aqui</button>`,
    { kind: 'ferry' },
  );
}
function takeFerry(i) {
  const p = currentPlayer();
  if (!canFerry(p) || !STATIONS.includes(i) || i === p.pos) return;
  const c = ferryCost(p);
  if (p.money < c) return;
  if (c) charge(p, c, null);
  game.ferried = true;
  game.ferryOk = null;
  closeModal(true);
  log(`${nameTag(p)} pegou o ferryboat para ${TILES[i].n}${c ? ' (' + formatMoney(c) + ')' : ''}`);
  toast(`${escapeHtml(p.name)} pegou o ferryboat`, p);
  playSound('step');
  game.phase = 'moving';
  p.pos = i;
  render();
  renderTokens();
  hop(p);
  follow();
  schedule(() => landOn(p, finishLanding), 450);
}
function canTakeOver(p) {
  const i = game.takeOk;
  if (!game.cfg.take || i == null || game.phase !== 'end' || p.pos !== i || p.jail) return false;
  const P = game.props[i],
    t = TILES[i];
  if (!P || P.o == null || P.o === p.id || P.m || t.k !== 'prop') return false;
  if (game.players[P.o].bk) return false;
  return GROUP_TILES[t.g].every((j) => game.props[j].h === 0);
}
function takeOver() {
  const p = currentPlayer();
  if (!canTakeOver(p)) return;
  const i = game.takeOk,
    t = TILES[i],
    v = t.p * 2,
    o = game.players[game.props[i].o];
  if (p.money < v) return ltoast(`Faltam ${formatMoney(v - p.money)} para tomar ${t.n}`);
  p.money -= v;
  o.money += v;
  game.props[i].o = p.id;
  game.paid[i] = { p: p.id, v, h: 'tomada' };
  game.takeOk = null;
  log(`${nameTag(p)} tomou ${t.n} de ${nameTag(o)} por ${formatMoney(v)}`);
  playSound('buy');
  burst('Tomou!', `${escapeHtml(p.name)} levou ${t.n} de ${escapeHtml(o.name)}`, tileColor(i), true);
  checkSet(p.id, i);
  enterPhase('end');
}
function finishLanding() {
  const p = currentPlayer();
  if (p.money < 0) return enterPhase('debt');
  if (isOwn(p.pos) && game.props[p.pos].o == null) {
    if (!game.ferried) return enterPhase('action');
    log(`${nameTag(p)} chegou viajando: não pode comprar ${TILES[p.pos].n} nesta visita`);
  }
  enterPhase('end');
}

function endTurn() {
  if (!game || game.phase === 'over') return;
  game.takeOk = null;
  game.ferryOk = null;
  game.ferried = false;
  const p = currentPlayer();
  if (game.again && !p.jail && !p.bk) {
    game.again = false;
    resetClock();
    log(`${nameTag(p)} joga de novo (dupla)`);
    return enterPhase('roll');
  }
  const prev = game.turn;
  let n = prev;
  do {
    n = (n + 1) % game.players.length;
  } while (game.players[n].bk && n !== prev);
  const nr = n <= prev;
  if (nr) game.round++;
  game.turn = n;
  if (game.cfg.lim && game.round > game.cfg.lim) return gameOver(`Fim das ${game.cfg.lim} rodadas`);
  if (nr) {
    noteWealth();
    startFest();
  }
  startTurn();
}

function buy() {
  if (game.phase !== 'action') return;
  const p = currentPlayer(),
    i = p.pos,
    t = TILES[i];
  if (game.props[i].o != null || p.money < t.p) return;
  p.money -= t.p;
  game.props[i].o = p.id;
  statsOf(p.id).buy++;
  game.paid[i] = { p: p.id, v: t.p, h: 'compra' };
  log(`${nameTag(p)} comprou ${t.n} por ${formatMoney(t.p)}`);
  playSound('buy');
  vibrate(15);
  if (!p.isBot) {
    seeTip('action');
    if (!(t.k === 'prop' && ownsSet(p.id, t.g))) burst('É teu!', t.n, tileColor(i), false);
  }
  checkSet(p.id, i);
  botComment(p, 'paid');
  enterPhase('end');
}
function passBuy() {
  if (game.phase !== 'action') return;
  const p = currentPlayer();
  if (!p.isBot) seeTip('action');
  log(`${nameTag(p)} não comprou ${TILES[p.pos].n}`);
  if (!p.isBot && taunt('pass')) toast(`${escapeHtml(p.name)} não comprou.${taunt('pass')}`, p);
  enterPhase('end');
  if (!p.isBot && game.phase === 'end') endTurn(); // com dupla, a pessoa ainda toca em Rolar de novo
}
/** Encerra a vez. Com dupla o botão diz "Rolar de novo", então os dados já saem. */
function finishTurn() {
  if (game.phase !== 'end') return;
  const p = currentPlayer(),
    again = game.again && !p.jail;
  endTurn();
  if (again && game.phase === 'roll' && currentPlayer() === p) roll();
}
function skipBuy() {
  if (game.phase !== 'action') return;
  if (!currentPlayer().isBot) seeTip('action');
  if (game.cfg.auc) return startAuction(currentPlayer().pos);
  log(`${nameTag(currentPlayer())} não comprou ${TILES[currentPlayer().pos].n}`);
  enterPhase('end');
}
function payBail() {
  const p = currentPlayer();
  if (game.phase !== 'roll' || !p.jail || p.money < 50) return;
  charge(p, 50, null);
  p.jail = false;
  p.jt = 0;
  log(`${nameTag(p)} pagou ${formatMoney(50)} de fiança`);
  playSound('coin');
  render();
  save();
}
function useFree() {
  const p = currentPlayer();
  if (game.phase !== 'roll' || !p.jail || !p.free.length) return;
  const f = p.free.pop();
  game.decks[f.d].push(f.id);
  p.jail = false;
  p.jt = 0;
  log(`${nameTag(p)} usou o Habeas corpus`);
  playSound('coin');
  render();
  save();
}

function dropDeadOffers() {
  if (game.tq) game.tq = game.tq.filter((q) => !game.players[q.from].bk && !game.players[q.to].bk);
}
/** Tira o jogador da partida: tudo o que era dele volta ao banco, livre para comprar de novo. */
function removePlayer(p) {
  for (const i of ownedBy(p.id)) {
    game.props[i] = { o: null, h: 0, m: false };
    delete game.paid[i];
  }
  for (const f of p.free) game.decks[f.d].push(f.id);
  p.free = [];
  p.bk = true;
  p.money = 0;
  p.jail = false;
  game.out.push(p.id);
  dropDeadOffers();
}
function bankrupt(p) {
  removePlayer(p);
  log(`${nameTag(p)} faliu!`);
  burst('Quebrou!', `${escapeHtml(p.name)} faliu`, '#4a4362', false);
  toast(`${escapeHtml(p.name)} faliu. As cidades voltaram ao banco e podem ser compradas de novo.${taunt('lost')}`, p);
  playSound('bad');
  vibrate([40, 60, 40]);
  closeSeat(p);
}
/** Depois que alguém sai: acaba a partida, passa a vez ou só segue o jogo. */
function closeSeat(p) {
  if (activePlayers().length <= 1) return gameOver();
  if (game.cfg.mode === 'bots' && !activePlayers().some((q) => !q.isBot)) return gameOver('Você faliu');
  if (p === currentPlayer()) {
    game.debts = [];
    game.again = false;
    return endTurn();
  }
  for (const debt of game.debts) if (debt.to === p.id) debt.to = null;
  render();
  save();
}
/** Alguém deixou a partida. Devolve false se o jogo está no meio de uma jogada e é preciso tentar de novo. */
function leaveMatch(p) {
  if (p.bk) return true;
  if (game.phase === 'offer' && game.offer.to === p.id) answerOffer(false);
  if (pendingCard && p === currentPlayer()) {
    pendingCard = null;
    game.ui = null;
  } else if (!STABLE.has(game.phase)) return false;
  const had = ownedBy(p.id).length;
  removePlayer(p);
  p.left = true;
  log(`${nameTag(p)} saiu da partida`);
  toast(
    `${escapeHtml(p.name)} saiu${had ? '. As cidades voltaram ao banco e podem ser compradas de novo' : ' da partida'}.`,
    p,
  );
  closeSeat(p);
  return true;
}
