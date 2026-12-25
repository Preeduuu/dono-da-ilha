function helpModal() {
  const { station } = currentMap();
  const H = [
    ['Objetivo', 'Seja o último com dinheiro, ou o mais rico quando acabar o limite de rodadas.'],
    [
      'Seu turno',
      'Role os dados e ande. Passou pelo Início, ganha R$ 200. Dupla dá direito a jogar de novo; três duplas seguidas mandam para a Prisão.',
    ],
    [
      'Comprar ou passar',
      `Parou numa cidade, ${station.one} ou companhia sem dono? Compre pelo preço ou encerre a vez. Se quiser, mande a leilão: todos dão lances e cada lance reinicia o tempo.`,
    ],
    [
      'Aluguel',
      `Parou na cidade de outro, paga aluguel. Com o conjunto inteiro da cor, o aluguel dobra. Juntar ${station.many} aumenta o aluguel ${station.fem ? 'delas' : 'deles'}; companhias cobram 4× ou 10× os dados.`,
    ],
    [
      'Casas e hotéis',
      'Com o conjunto fechado, toque na cidade para construir. Escolha quantas casas quer no − e no +. São até 4 por cidade e depois um hotel. Com construção uniforme, elas se dividem por igual.',
    ],
    [
      'Prisão',
      'Tire dupla, pague R$ 50 ou use o Habeas corpus. Na terceira falha você paga e sai andando. Quem está preso não cobra aluguel.',
    ],
    [
      'Sem dinheiro?',
      'Se ficar devendo, venda casas (metade do preço), hipoteque cidades (50%) ou venda a cidade ao banco (70%, ou 20% se já estiver hipotecada). Se não der, é falência: você sai e suas cidades voltam sem dono, prontas para serem compradas de novo.',
    ],
    [
      'Negociar',
      'Toque em Negociar para trocar cidades e dinheiro. Os bots respondem na hora e dizem quanto falta para aceitar.',
    ],
    [
      'Festas da rodada',
      'A cada 3 rodadas uma festa muda a regra até a rodada acabar. O aviso fica no meio do tabuleiro.',
    ],
    [
      'Ferryboat',
      `Parou ${station.fem ? 'numa' : 'num'} ${station.one}? Toque em Ferryboat, pague R$ 50 (grátis se já for do seu nome) e viaje. Quem chega viajando não pode comprar o lugar nessa visita. Uma vez por turno.`,
    ],
    [
      'Missões secretas',
      'Sua missão aparece na hora de rolar os dados e no botão Cidades. Cumpriu, ganha o prêmio e recebe outra (até 3).',
    ],
    ['Vitória relâmpago', 'Se a regra estiver ligada, quem fechar 3 conjuntos de cor sem dever nada vence na hora.'],
    ['Falar', 'O botão Falar solta uma frase no balão do seu peão. Vale até fora da sua vez, e mesmo depois de falir.'],
    [
      'Dado do Boi',
      'O dado amarelo soma +1, +2 ou +3 casas, dá R$ 50, ou mostra o Boi, que te leva até a próxima propriedade à venda. Dupla conta só nos dois dados normais.',
    ],
  ];
  openModal(
    `<h3>Como jogar</h3><div class="help">${H.map((h) => `<div><b>${h[0]}</b><span>${h[1]}</span></div>`).join('')}</div><button class="btn gold" data-a="close">Entendi</button>`,
  );
}
function menuModal() {
  openModal(`<h3>Menu</h3><div class="go" style="display:grid;gap:10px">
    <button class="btn gold" data-a="close">Continuar</button>
    <button class="btn" data-a="help">Como jogar</button>
    <button class="btn" data-a="skin">Visual: ${currentSkin()[1]}</button>
    ${game && game.cfg.mode === 'local' && game.cfg.rot ? '<button class="btn" data-a="rotOff">Parar de girar a tela</button>' : ''}<button class="btn" data-a="rotate">Girar tela</button>
    ${onlyWatching() ? '' : `<button class="btn" data-a="tv">Letras grandes para TV: ${tvMode() ? 'ligado' : 'desligado'}</button>`}
    <button class="btn" data-a="tipsReset">Rever dicas para iniciantes</button>
    <button class="btn" data-a="tutStart">Tutorial interativo</button>
    ${
      NET.on
        ? '<button class="btn bad" data-a="quitAsk">Sair da partida</button>'
        : '<button class="btn" data-a="toLobby">Sair (a partida fica salva)</button><button class="btn bad" data-a="abandonAsk">Abandonar partida</button>'
    }</div>`);
}
