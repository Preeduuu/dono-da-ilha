// =====================================================================
// FESTAS DA RODADA: mudam uma regra até a rodada acabar
// =====================================================================
const FESTIVALS = [
  { k: 'group', d: () => `Aluguel em dobro no conjunto ${GROUPS[game.fest.g].n} até o fim da rodada.` },
  {
    k: 'station',
    d: () => `Aluguel ${currentMap().station.fem ? 'das' : 'dos'} ${currentMap().station.many} em dobro nesta rodada.`,
  },
  { k: 'gift', d: () => 'Todo mundo recebeu R$ 100.' },
  { k: 'nosalary', d: () => 'Quem passar pelo Início nesta rodada não recebe os R$ 200.' },
  { k: 'half', d: () => 'Aluguel pela metade em tudo nesta rodada.' },
  { k: 'boom', d: () => 'Aluguel das cidades +50% nesta rodada.' },
  { k: 'works', d: () => 'Casas e hotéis custam metade do preço nesta rodada.' },
];
/** O nome da festa vem do mapa, na mesma ordem da lista acima. */
const festName = () => currentMap().festivals[game.fest.i];
const festKey = () => (game && game.fest ? FESTIVALS[game.fest.i].k : '');
function festMultiplier(i) {
  const k = festKey(),
    t = TILES[i];
  if (!k) return 1;
  if (k === 'group') return t.k === 'prop' && t.g === game.fest.g ? 2 : 1;
  if (k === 'station') return t.k === 'air' ? 2 : 1;
  if (k === 'half') return 0.5;
  if (k === 'boom') return t.k === 'prop' ? 1.5 : 1;
  return 1;
}
function startFest() {
  game.fest = null;
  if (!game.cfg.fest || game.round < 3 || game.round % 3 !== 0) return;
  let i;
  do {
    i = randomInt(FESTIVALS.length);
  } while (i === game.lastFest && FESTIVALS.length > 1);
  game.lastFest = i;
  const owned = [0, 1, 2, 3, 4, 5, 6, 7].filter((g) => GROUP_TILES[g].some((j) => game.props[j].o != null));
  game.fest = { i, g: owned.length ? owned[randomInt(owned.length)] : randomInt(8) };
  const f = FESTIVALS[i];
  if (f.k === 'gift') for (const q of activePlayers()) q.money += 100;
  log(`Festa da rodada: ${festName()}. ${f.d()}`);
  burst(festName(), f.d(), '#d6245c', true);
  playSound('win');
}
