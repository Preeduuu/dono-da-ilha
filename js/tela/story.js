// =====================================================================
// HISTÓRICO COMENTADO: o que aconteceu, com um palpite de quem está vendo
// =====================================================================
/** Momento de cada linha do histórico. Vale o primeiro trecho que aparecer nela. */
const STORY_MOMENTS = [
  ['win', 'venceu a partida'],
  ['broke', 'faliu!'],
  ['left', 'saiu da partida'],
  ['stuck', 'segue preso'],
  ['jail', 'foi para a Prisão'],
  ['freed', 'saiu da Prisão'],
  ['freed', 'de fiança'],
  ['freed', 'usou o Habeas corpus'],
  ['triple', '3 duplas'],
  ['hotel', 'construiu um hotel'],
  ['house', 'construiu casa'],
  ['rent', 'de aluguel para'],
  ['pass', 'não comprou'],
  ['visit', 'chegou viajando'],
  ['trip', 'pegou o ferryboat'],
  ['takeover', ' tomou '],
  ['auction', 'arrematou'],
  ['noBid', 'Ninguém deu lance'],
  ['buy', ' comprou '],
  ['mortgage', 'hipotecou'],
  ['sell', ' vendeu '],
  ['deal', 'fecharam negócio'],
  ['deal', ' trocou '],
  ['refused', 'recusou a proposta'],
  ['pot', ' levou o '],
  ['vacation', 'está de Férias'],
  ['double', 'joga de novo'],
  ['mission', 'cumpriu a missão'],
  ['tax', ' pagou '],
];
const COMMENTS = {
  win: ['Podem chamar de dono da ilha.', 'E ainda vai contar isso por meses.'],
  broke: ['Foi bom enquanto durou.', 'Sobrou só a história para contar.'],
  left: ['Nem se despediu.'],
  stuck: ['O dado não ajudou.', 'Vai decorar as paredes.'],
  jail: ['Diz que foi engano. Sempre é.', 'Levaram até o cadarço.', 'Sem direito a selfie.'],
  freed: ['Saiu sem olhar para trás.', 'A mesa sentiu saudade? Nem tanto.'],
  triple: ['Sorte demais também dá problema.'],
  hotel: ['Quem passar por ali vai chorar.', 'Cinco estrelas e nenhuma piedade.', 'Café da manhã à parte.'],
  house: ['Cheirinho de tinta fresca.', 'O pedreiro já pediu adiantamento.', 'Agora parar ali sai mais caro.'],
  rent: [
    'Doeu até em quem só assistiu.',
    'Visita rápida, conta longa.',
    'Pagou sem olhar o extrato.',
    'E ainda agradeceu.',
  ],
  pass: [
    'Olhou, pensou e guardou a carteira.',
    'Vai se arrepender na próxima volta.',
    'Só estava dando uma olhadinha.',
  ],
  visit: ['Turista não assina escritura.', 'Tirou foto e foi embora.'],
  trip: ['Mudou de ares.', 'Viagem curta, sem mala.'],
  takeover: ['Nem pediu licença.', 'Lá se foi uma amizade.'],
  auction: ['Dou-lhe uma, dou-lhe duas… vendido!', 'Levou na teimosia.'],
  noBid: ['Que silêncio constrangedor.'],
  buy: [
    'Já quer mandar na rua toda.',
    'Mais um para a coleção.',
    'Assinou sem ler o contrato.',
    'O corretor saiu sorrindo.',
  ],
  mortgage: ['O banco adorou a notícia.', 'Fim de mês chegou cedo.'],
  sell: ['Virou dinheiro na hora.', 'Vão-se os anéis…'],
  deal: ['Os dois acham que saíram ganhando.', 'Negócio fechado, confiança nem tanto.'],
  refused: ['Nem leu até o fim.', 'Vai ter que caprichar mais.'],
  pot: ['Estava no lugar certo.'],
  vacation: ['Modo avião ligado.'],
  double: ['O dado está de bom humor.', 'De novo? Assim cansa.'],
  mission: ['Fez tudo caladinho.'],
  tax: ['Dinheiro que vai e não volta.', 'Ninguém vai ver a cor disso de novo.'],
};
/** Rolar os dados e só parar numa casa não rendem conversa. */
const DULL_LINE = /tirou \d\+\d$| parou em /;
const textHash = (text) => [...text].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
/** O comentário sai do próprio texto: não muda ao redesenhar e é igual em todos os aparelhos. */
function commentOn(line, before = '') {
  const moment = STORY_MOMENTS.find(([, piece]) => line.includes(localize(piece)))?.[0];
  if (!moment) return '';
  const map = currentMap();
  const lines = map.taunts?.[moment] ?? [...(map.comments?.[moment] ?? []), ...(COMMENTS[moment] ?? [])];
  return localize(lines[textHash(line + before) % lines.length]);
}
function storyRow(line, before) {
  const who = game.players[line.match(/\u27e6(\d)\u27e7/)?.[1]],
    comment = commentOn(line, before);
  return `<div class="story">${who ? avatar(who, 26) : `<i class="nar">${GUIDE_ICONS[game.cfg.map] || OX_ICON}</i>`}<p>${logToHtml(line)}${comment ? ` <em>${escapeHtml(comment)}</em>` : ''}</p></div>`;
}
const storyRows = (max) => {
  const lines = game.log.filter((line) => !DULL_LINE.test(line));
  return lines.slice(0, max).map((line, k) => storyRow(line, lines[k + 1]));
};
function renderStory() {
  const box = $('#hist'),
    now = [game.cfg.map, game.log.length, ...game.log.slice(0, 12)].join('|');
  if (box.dataset.story === now) return; // montar as linhas de novo é a parte cara
  box.dataset.story = now;
  box.innerHTML = storyRows(6).join('');
}
function storyModal() {
  openModal(
    `<h3>O que já rolou</h3><div class="plist stories">${storyRows(40).join('')}</div><button class="btn ghost" data-a="close">Fechar</button>`,
  );
}
/** Pela rede só chegam as últimas linhas: junta com as que este aparelho já tinha. */
function joinLog(recent, known) {
  const fresh = recent.findIndex((_, k) => recent.slice(k).every((line, j) => line === known[j]));
  return [...(fresh < 0 ? recent : recent.slice(0, fresh)), ...known].slice(0, 40);
}
