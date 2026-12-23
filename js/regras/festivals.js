// =====================================================================
// FESTAS DA RODADA: mudam uma regra até a rodada acabar
// =====================================================================
const FESTIVALS = [
  { k: 'sj', n: 'São João', d: () => `Aluguel em dobro nas cidades ${GROUPS[game.fest.g].n} até o fim da rodada.` },
  {
    k: 'reggae',
    n: 'Noite de reggae',
    d: () => `Aluguel ${game.cfg.map === 'ma' ? 'das radiolas' : 'dos aeroportos'} em dobro nesta rodada.`,
  },
  { k: 'boi', n: 'Bumba-meu-boi', d: () => 'Festa na ilha: todo mundo recebeu R$ 100.' },
  { k: 'mare', n: 'Maré alta', d: () => 'Quem passar pelo Início nesta rodada não recebe os R$ 200.' },
  { k: 'feriado', n: 'Feriado prolongado', d: () => 'Aluguel pela metade em tudo nesta rodada.' },
  { k: 'temp', n: 'Alta temporada', d: () => 'Turistas na ilha: aluguel das cidades +50% nesta rodada.' },
  { k: 'obra', n: 'Mutirão de obras', d: () => 'Casas e hotéis custam metade do preço nesta rodada.' },
];
const festKey = () => (game && game.fest ? FESTIVALS[game.fest.i].k : '');
function festMultiplier(i) {
  const k = festKey(),
    t = TILES[i];
  if (!k) return 1;
  if (k === 'sj') return t.k === 'prop' && t.g === game.fest.g ? 2 : 1;
  if (k === 'reggae') return t.k === 'air' ? 2 : 1;
  if (k === 'feriado') return 0.5;
  if (k === 'temp') return t.k === 'prop' ? 1.5 : 1;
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
  if (f.k === 'boi') for (const q of activePlayers()) q.money += 100;
  log(`Festa da rodada: ${f.n}. ${f.d()}`);
  burst(f.n, f.d(), '#d6245c', true);
  playSound('win');
}
