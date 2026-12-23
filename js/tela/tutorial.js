// =====================================================================
// TUTORIAL INTERATIVO (partida guiada contra 1 bot, dados combinados)
// =====================================================================
let tutorial = null,
  tutorialTimer = null;
const humanPlayer = () => game.players.find((p) => !p.isBot);
const TUTORIAL_STEPS = [
  {
    t: () =>
      `Bem-vindo ao Dono da Ilha! Você ganhou ${TILES[6].n} e ${TILES[9].n} de presente. Falta ${TILES[8].n}, a casa destacada, pra fechar o conjunto da mesma cor.`,
    el: () => tileEls[8],
    next: true,
  },
  {
    t: () => 'Toque em Rolar dados. Neste tutorial eu combinei os dados pra você cair no lugar certo.',
    el: () => $('#act [data-a=roll]'),
    enter: () => {
      forcedDice = [3, 5];
    },
    done: () => game.phase === 'action',
  },
  {
    t: () => `Você caiu em ${TILES[8].n}, que não tem dono. Toque em Comprar.`,
    el: () => $('#act [data-a=buy]'),
    done: () => game.props[8].o === humanPlayer().id,
  },
  {
    t: () =>
      `Conjunto fechado! Repare que suas casas ganharam a sua cor e a sua carinha. Agora toque em ${TILES[8].n} no tabuleiro.`,
    el: () => tileEls[8],
    done: () => modalKind === 'prop',
  },
  {
    t: () => 'Este é o cartão da cidade: aluguel, dono e quanto você pagou. Toque em Casa para construir.',
    el: () => $('#sheet [data-a=build]'),
    done: () => game.props[8].h >= 1,
  },
  {
    t: () => 'Com 1 casa, o aluguel já subiu. Feche o cartão e toque em Encerrar vez.',
    el: () => (modalKind ? $('#sheet [data-a=close]') : $('#act [data-a=end]')),
    done: () => currentPlayer().isBot,
    leave: () => {
      forcedDice = [3, 5];
    },
  },
  {
    t: () => 'Agora é a vez do bot. Fica de olho no peão dele…',
    el: () => $('#board'),
    done: () => statsOf(tutorial.bot).rp > 0,
  },
  {
    t: () => `O bot caiu em ${TILES[8].n} e te pagou aluguel! Viu as moedas voando pro seu saldo?`,
    el: () => $('#chips'),
    next: true,
  },
  {
    t: () =>
      'Em Negociar você troca cidades e dinheiro com os outros. Se o bot recusar, ele faz uma contraproposta que você pode ajustar.',
    el: () => $('#btn-trade'),
    next: true,
  },
  {
    t: () => 'A lupa segue quem está jogando. Você também pode fazer pinça com dois dedos no tabuleiro.',
    el: () => $('#btn-zoom'),
    next: true,
  },
  { t: () => 'Pronto, você já sabe o básico! Quer continuar esta partida contra o bot?', el: () => null, final: true },
];
function startTutorial() {
  closeModal(true);
  const cfg = {
    ...readCfg(),
    mode: 'bots',
    rnd: false,
    timer: 0,
    tips: false,
    lim: 0,
    auc: true,
    fair: false,
    trio: false,
  };
  const base = { money: cfg.cash, pos: 0, jail: false, jt: 0, free: [], bk: false };
  const ps = [
    {
      id: 0,
      name: (($('#pname').value || '').trim() || 'Você').slice(0, 14),
      color: PLAYER_COLORS[0],
      isBot: false,
      ...base,
    },
    { id: 1, name: 'Bot Zé', color: PLAYER_COLORS[1], isBot: true, ...base, free: [] },
  ];
  launch(newState(cfg, dealAvatars(ps)));
  game.props[6].o = 0;
  game.props[9].o = 0;
  game.paid[6] = { p: 0, v: null, h: 'presente' };
  game.paid[9] = { p: 0, v: null, h: 'presente' };
  render();
  save();
  tutorial = { k: 0, bot: 1 };
  showTutorialStep();
  clearInterval(tutorialTimer);
  tutorialTimer = setInterval(tutorialTick, 200);
  $('#barea').addEventListener('scroll', tutorialTick);
}
function endTutorial() {
  clearInterval(tutorialTimer);
  tutorialTimer = null;
  tutorial = null;
  $('#barea').removeEventListener('scroll', tutorialTick);
  $('#tring').hidden = true;
  $('#tutb').hidden = true;
}
/** Parte do tabuleiro destacada no passo atual, se houver. */
function tutorialTile() {
  const el = tutorial && TUTORIAL_STEPS[tutorial.k].el();
  return el?.closest?.('#board') ? el : null;
}
function showTutorialStep() {
  const st0 = TUTORIAL_STEPS[tutorial.k],
    b = $('#tutb');
  b.hidden = false;
  b.innerHTML =
    `<small>Tutorial ${tutorial.k + 1} de ${TUTORIAL_STEPS.length}</small><p>${st0.t()}</p>` +
    (st0.final
      ? `<div class="row"><button class="btn gold" data-a="tutDone">Continuar jogando</button><button class="btn" data-a="tutLobby">Voltar ao menu</button></div>`
      : `<div class="row">${st0.next ? '<button class="btn gold" data-a="tutNext">Próximo</button>' : ''}<button class="btn ghost" data-a="tutLobby">Sair do tutorial</button></div>`);
  if (tutorialTile()) follow();
  tutorialTick();
}
function nextTutorialStep() {
  const a = TUTORIAL_STEPS[tutorial.k];
  a.leave && a.leave();
  tutorial.k++;
  const b = TUTORIAL_STEPS[tutorial.k];
  b.enter && b.enter();
  playSound('click');
  showTutorialStep();
}
function tutorialTick() {
  if (!tutorial || !game) {
    return;
  }
  const st0 = TUTORIAL_STEPS[tutorial.k];
  if (st0.done && st0.done()) return nextTutorialStep();
  const el = st0.el(),
    ring = $('#tring'),
    b = $('#tutb');
  const r = el && el.getBoundingClientRect && el.getBoundingClientRect();
  if (!r || !r.width) {
    ring.hidden = true;
    b.style.top = '';
    b.style.bottom = '16px';
    return;
  }
  ring.hidden = false;
  const pad = 6;
  Object.assign(ring.style, {
    left: r.left - pad + 'px',
    top: r.top - pad + 'px',
    width: r.width + pad * 2 + 'px',
    height: r.height + pad * 2 + 'px',
  });
  const low = r.top + r.height / 2 > innerHeight / 2;
  if (low) {
    b.style.top = `calc(10px + env(safe-area-inset-top))`;
    b.style.bottom = '';
  } else {
    b.style.bottom = '16px';
    b.style.top = '';
  }
}
