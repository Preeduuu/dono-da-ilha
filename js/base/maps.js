// =====================================================================
// MAPAS: cada arquivo de js/mapas/ é um mapa completo (lugares, cartas,
//    falas e festas). Preço, aluguel e efeito das cartas são iguais em
//    todos: o que muda é a história.
//
//    Um lugar é escrito como 'Nome completo|Nome na casa|SIGLA'. A sigla
//    aparece no tabuleiro inteiro em tela de celular.
// =====================================================================
const MAPS = {};

/**
 * Registra um mapa. As palavras do jogo são trocadas pelas dele em todos os textos:
 *   place (feminina)  cidade       jail (feminina)  Prisão      jailed  preso
 *   pass (masculina)  Habeas corpus  ride (masculina) ferryboat   guide (masculina) Boi
 */
function defineMap(id, map) {
  const { place, jail, jailed, pass, ride, guide } = map.words;
  const capital = (word) => word[0].toUpperCase() + word.slice(1);
  map.swaps = [
    [/cidade/g, place],
    [/Cidade/g, capital(place)],
    [/Prisão/g, jail],
    [/\bpreso\b/g, jailed],
    [/Habeas corpus/g, pass],
    [/ferryboat/g, ride],
    [/Ferryboat/g, capital(ride)],
    [/\bBoi\b/g, guide],
  ];
  MAPS[id] = map;
}
/** O Boca Suja virou parte do +18: quem tinha salvo continua num mapa que xinga. */
const mapOrDefault = (id) => (id === 'xingo' ? 'sexy' : Object.hasOwn(MAPS, id) ? id : 'br');
/** Mapa da partida em andamento. */
const currentMap = () => MAPS[mapOrDefault(game?.cfg.map)];
const swapWords = (map, text) => map.swaps.reduce((t, [from, to]) => t.replace(from, to), String(text));
/** Passa um texto para o vocabulário do mapa em jogo. Fora da partida, devolve igual. */
const localize = (text) => (game ? swapWords(currentMap(), text) : text);

/** Provocação do mapa para o momento, já com espaço antes. Só os mapas que xingam têm. */
function taunt(moment) {
  const lines = currentMap().taunts?.[moment];
  return lines ? ` ${lines[randomInt(lines.length)]}` : '';
}
/** As chamadas da vez não mudam enquanto a pessoa pensa. */
function fixedTaunt(moment) {
  const lines = currentMap().taunts?.[moment];
  return lines ? lines[(game.rollN || 0) % lines.length] : 'Sua vez!';
}
const turnTaunt = () => `${fixedTaunt('turn')} `;
/** Letra grande no meio do tabuleiro. */
const turnCall = () => fixedTaunt('call');

/** Escreve no tabuleiro os nomes do mapa. */
function applyMap(id) {
  const map = MAPS[mapOrDefault(id)];
  const rename = (tile, spec) => {
    const [name, short, code] = spec.split('|');
    Object.assign(tile, { n: name, s: short, uf: undefined, sg: code });
  };
  TILES.forEach((tile, i) => Object.assign(tile, TILE_BASE[i], { sg: TILE_BASE[i].uf }));
  GROUPS.forEach((group, g) => (group.n = map.groups?.[g] ?? GROUP_BASE[g]));
  map.places?.forEach((specs, g) => GROUP_TILES[g].forEach((i, k) => rename(TILES[i], specs[k])));
  STATIONS.forEach((i, k) => {
    if (map.stations) rename(TILES[i], map.stations[k]);
    TILES[i].ic = map.station.icon;
  });
  const others = (kind) => TILES.filter((tile) => tile.k === kind);
  others('util').forEach((tile, k) => {
    if (!map.utils) return;
    rename(tile, map.utils[k]);
    tile.ic = map.utils[k].split('|')[2];
  });
  others('tax').forEach((tile, k) => map.taxes && rename(tile, map.taxes[k]));
  others('chance').forEach((tile) => (tile.n = map.decks.s));
  others('chest').forEach((tile) => (tile.n = map.decks.t));
  if (map.vacation) rename(TILES[vacationPos()], map.vacation);
  for (const i of [jailPos(), goToJailPos()])
    for (const key of ['n', 's']) if (TILES[i][key]) TILES[i][key] = swapWords(map, TILES[i][key]);
}

/** O que a carta faz, por extenso. O mapa só conta a história. */
function cardEffect(card) {
  const { station } = currentMap();
  switch (card.k) {
    case 'money':
      return `${card.v > 0 ? 'Receba' : 'Pague'} ${formatMoney(Math.abs(card.v))}.`;
    case 'goto':
      return card.to === 0
        ? `Avance até o Início e receba ${formatMoney(200)}.`
        : `Avance até ${TILES[boardIndex(card.to)].n}. Se passar pelo Início, receba ${formatMoney(200)}.`;
    case 'near':
      return station.fem ? `Avance até a ${station.one} mais próxima.` : `Avance até o ${station.one} mais próximo.`;
    case 'back':
      return `Volte ${card.v} casas.`;
    case 'jail':
      return 'Vá direto para a Prisão, sem passar pelo Início.';
    case 'each':
      return `Pague ${formatMoney(card.v)} para cada jogador.`;
    case 'collect':
      return `Receba ${formatMoney(card.v)} de cada jogador.`;
    case 'repair':
      return `Pague ${formatMoney(card.h)} por casa e ${formatMoney(card.H)} por hotel.`;
    case 'free':
      return 'Guarde esta carta. Ela tira você da Prisão.';
  }
  return '';
}
/** Título e texto da carta no mapa em jogo. */
function cardText(deck, id) {
  const [title, story] = currentMap().cards[deck][id];
  return { t: localize(title), d: localize(`${story ? `${story} ` : ''}${cardEffect(CARDS[deck][id])}`) };
}
