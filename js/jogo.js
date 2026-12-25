// =====================================================================
// NAVEGADORES ANTIGOS
//    As TVs de 2022 a 2024 usam navegadores de 2020 a 2022. Aqui entra o
//    que falta neles: alguns comandos e as medidas do tabuleiro (cqw).
//    Em navegador novo, nada daqui muda.
// =====================================================================
{
  const addMissing = (host, name, value) => {
    if (!host[name]) Object.defineProperty(host, name, { value, writable: true, configurable: true });
  };
  addMissing(Object, 'hasOwn', (thing, key) => Object.prototype.hasOwnProperty.call(thing, key));
  addMissing(Array.prototype, 'at', function (k) {
    return this[k < 0 ? this.length + k : k];
  });
  addMissing(Array.prototype, 'findLast', function (test) {
    for (let k = this.length - 1; k >= 0; k--) if (test(this[k], k, this)) return this[k];
  });
}

/** Quem dá a medida de cada cqw: o próprio elemento mede, os filhos usam. */
const MEASURED = ['.poster', '#barea', '#board'];
/** Reescreve os estilos com o que um navegador antigo entende. */
function oldStyles(css) {
  const rules = css
    .replace(/\binset:\s*([^;]+);/g, (_, sides) => {
      const [top, right = top, bottom = top, left = right] = sides.trim().split(/\s+/);
      return `top: ${top}; right: ${right}; bottom: ${bottom}; left: ${left};`;
    })
    .replace(/(-?[\d.]+)cq([wh])/g, (_, n, axis) => `calc(${n} * var(--cq${axis}))`)
    .replace(/([\d.]+)dvh/g, '$1vh')
    .replace(/:is\(/g, ':-webkit-any(');
  const sizes = MEASURED.map((el, k) => `${el} > * { --cqw: var(--w${k}); --cqh: var(--h${k}); }`);
  return `:root { --cqw: 1vw; --cqh: 1vh; }\n${rules}\n${sizes.join('\n')}`;
}
function measure() {
  MEASURED.forEach((selector, k) => {
    const el = document.querySelector(selector),
      box = getComputedStyle(el),
      inside = (size, ...pads) => pads.reduce((left, side) => left - parseFloat(box[side]), size) / 100;
    el.style.setProperty(`--w${k}`, `${inside(el.clientWidth, 'paddingLeft', 'paddingRight')}px`);
    el.style.setProperty(`--h${k}`, `${inside(el.clientHeight, 'paddingTop', 'paddingBottom')}px`);
  });
}
async function useOldStyles() {
  const links = [...document.querySelectorAll('link[rel="stylesheet"][href^="css/"]')];
  const files = await Promise.all(links.map((link) => fetch(link.href).then((answer) => answer.text())));
  const style = document.createElement('style');
  style.textContent = oldStyles(files.join('\n'));
  links[0].before(style);
  for (const link of links) link.remove();
  const watch = new ResizeObserver(measure);
  for (const selector of MEASURED) watch.observe(document.querySelector(selector));
  measure();
}
if (window.CSS?.supports && !CSS.supports('width', '1cqw')) useOldStyles().catch(() => {});

;
// =====================================================================
// DADOS DO TABULEIRO
// =====================================================================
const GROUPS = [
  { n: 'Norte', c: '#9a6234', hc: 50 },
  { n: 'Amazônia', c: '#29b6f6', hc: 50 },
  { n: 'Meio-Norte', c: '#ec4899', hc: 100 },
  { n: 'Litoral NE', c: '#f97316', hc: 100 },
  { n: 'Capitais NE', c: '#e53935', hc: 150 },
  { n: 'Centro', c: '#eab308', hc: 150 },
  { n: 'Sul', c: '#16a34a', hc: 200 },
  { n: 'Sudeste', c: '#2b54d4', hc: 200 },
];
const TILES = [
  { n: 'Início', k: 'go' },
  { n: 'Rio Branco', uf: 'AC', k: 'prop', g: 0, p: 60, r: [2, 10, 30, 90, 160, 250] },
  { n: 'Tesouro', k: 'chest' },
  { n: 'Porto Velho', uf: 'RO', k: 'prop', g: 0, p: 60, r: [4, 20, 60, 180, 320, 450] },
  { n: 'Imposto de Renda', s: 'Imposto', k: 'tax', a: 200 },
  { n: 'Aeroporto de Guarulhos', s: 'Aero GRU', k: 'air', p: 200 },
  { n: 'Macapá', uf: 'AP', k: 'prop', g: 1, p: 100, r: [6, 30, 90, 270, 400, 550] },
  { n: 'Surpresa', k: 'chance' },
  { n: 'Belém', uf: 'PA', k: 'prop', g: 1, p: 100, r: [6, 30, 90, 270, 400, 550] },
  { n: 'Manaus', uf: 'AM', k: 'prop', g: 1, p: 120, r: [8, 40, 100, 300, 450, 600] },
  { n: 'Prisão', k: 'jail' },
  { n: 'Teresina', uf: 'PI', k: 'prop', g: 2, p: 140, r: [10, 50, 150, 450, 625, 750] },
  { n: 'Cia. de Energia', s: 'Energia', k: 'util', p: 150, ic: 'bolt' },
  { n: 'São Luís', uf: 'MA', k: 'prop', g: 2, p: 140, r: [10, 50, 150, 450, 625, 750] },
  { n: 'Natal', uf: 'RN', k: 'prop', g: 2, p: 160, r: [12, 60, 180, 500, 700, 900] },
  { n: 'Aeroporto do Galeão', s: 'Aero GIG', k: 'air', p: 200 },
  { n: 'Aracaju', uf: 'SE', k: 'prop', g: 3, p: 180, r: [14, 70, 200, 550, 750, 950] },
  { n: 'Tesouro', k: 'chest' },
  { n: 'Maceió', uf: 'AL', k: 'prop', g: 3, p: 180, r: [14, 70, 200, 550, 750, 950] },
  { n: 'João Pessoa', uf: 'PB', k: 'prop', g: 3, p: 200, r: [16, 80, 220, 600, 800, 1000] },
  { n: 'Férias', k: 'free' },
  { n: 'Fortaleza', uf: 'CE', k: 'prop', g: 4, p: 220, r: [18, 90, 250, 700, 875, 1050] },
  { n: 'Surpresa', k: 'chance' },
  { n: 'Salvador', uf: 'BA', k: 'prop', g: 4, p: 220, r: [18, 90, 250, 700, 875, 1050] },
  { n: 'Recife', uf: 'PE', k: 'prop', g: 4, p: 240, r: [20, 100, 300, 750, 925, 1100] },
  { n: 'Aeroporto de Brasília', s: 'Aero BSB', k: 'air', p: 200 },
  { n: 'Goiânia', uf: 'GO', k: 'prop', g: 5, p: 260, r: [22, 110, 330, 800, 975, 1150] },
  { n: 'Brasília', uf: 'DF', k: 'prop', g: 5, p: 260, r: [22, 110, 330, 800, 975, 1150] },
  { n: 'Cia. de Saneamento', s: 'Água', k: 'util', p: 150, ic: 'drop' },
  { n: 'Belo Horizonte', s: 'BH', uf: 'MG', k: 'prop', g: 5, p: 280, r: [24, 120, 360, 850, 1025, 1200] },
  { n: 'Vá para a Prisão', s: 'Vá p/ Prisão', k: 'gojail' },
  { n: 'Porto Alegre', uf: 'RS', k: 'prop', g: 6, p: 300, r: [26, 130, 390, 900, 1100, 1275] },
  { n: 'Florianópolis', s: 'Floripa', uf: 'SC', k: 'prop', g: 6, p: 300, r: [26, 130, 390, 900, 1100, 1275] },
  { n: 'Tesouro', k: 'chest' },
  { n: 'Curitiba', uf: 'PR', k: 'prop', g: 6, p: 320, r: [28, 150, 450, 1000, 1200, 1400] },
  { n: 'Aeroporto de Confins', s: 'Aero CNF', k: 'air', p: 200 },
  { n: 'Surpresa', k: 'chance' },
  { n: 'Rio de Janeiro', s: 'Rio', uf: 'RJ', k: 'prop', g: 7, p: 350, r: [35, 175, 500, 1100, 1300, 1500] },
  { n: 'Taxa de Luxo', s: 'Luxo', k: 'tax', a: 100 },
  { n: 'São Paulo', uf: 'SP', k: 'prop', g: 7, p: 400, r: [50, 200, 600, 1400, 1700, 2000] },
];
const TILE_BASE = TILES.map((t) => ({ n: t.n, s: t.s, uf: t.uf, ic: t.ic })),
  GROUP_BASE = GROUPS.map((g) => g.n);
const GROUP_TILES = GROUPS.map((_, g) =>
  TILES.map((t, i) => (t.g === g && t.k === 'prop' ? i : -1)).filter((i) => i >= 0),
);
const STATIONS = [5, 15, 25, 35];
const OWNABLE = TILES.map((t, i) => (['prop', 'air', 'util'].includes(t.k) ? i : -1)).filter((i) => i >= 0);
// ---- Tabuleiro grande (6+ jogadores): uma cidade a mais em cada cor, 48 casas ----
const TILES_40 = TILES.map((t) => ({ ...t })),
  BASE_40 = TILE_BASE.map((b) => ({ ...b }));
const EXTRA_AFTER = [3, 9, 14, 19, 24, 29, 34, 39]; // a cidade nova entra depois dessas casas (última cidade de cada cor)
const EXTRA_BR = [
  ['Boa Vista', 'RR'],
  ['Palmas', 'TO'],
  ['Campina Grande', 'PB', ' C. Grande'],
  ['Petrolina', 'PE'],
  ['Vitória', 'ES'],
  ['Cuiabá', 'MT'],
  ['Campo Grande', 'MS', 'C. Grande'],
  ['Campinas', 'SP'],
];
let boardSize = 40;
const boardIndex = (i) => (boardSize === 40 ? i : i + EXTRA_AFTER.filter((j) => j < i).length); // posição antiga (40) -> posição no tabuleiro atual
const jailPos = () => boardSize / 4,
  vacationPos = () => boardSize / 2,
  goToJailPos = () => (boardSize * 3) / 4;
function setBoard(big) {
  const n = big ? 48 : 40;
  if (n === boardSize && TILES.length === n) return;
  boardSize = n;
  const nt = [],
    nb = [];
  TILES_40.forEach((t, i) => {
    nt.push({ ...t });
    nb.push({ ...BASE_40[i] });
    if (big) {
      const k = EXTRA_AFTER.indexOf(i);
      if (k >= 0) {
        const r = Math.round((t.p * 0.1) / 10) * 10 + 20,
          f = (t.p + r) / t.p;
        nt.push({
          n: EXTRA_BR[k][0],
          s: EXTRA_BR[k][2] ? EXTRA_BR[k][2].trim() : undefined,
          uf: EXTRA_BR[k][1],
          k: 'prop',
          g: t.g,
          p: t.p + r,
          r: t.r.map((v) => Math.round((v * f) / 5) * 5),
        });
        nb.push({ n: EXTRA_BR[k][0], s: EXTRA_BR[k][2] ? EXTRA_BR[k][2].trim() : undefined, uf: EXTRA_BR[k][1] });
      }
    }
  });
  TILES.splice(0, TILES.length, ...nt);
  TILE_BASE.splice(0, TILE_BASE.length, ...nb);
  GROUPS.forEach((_, g) =>
    GROUP_TILES[g].splice(
      0,
      GROUP_TILES[g].length,
      ...TILES.map((t, i) => (t.g === g && t.k === 'prop' ? i : -1)).filter((i) => i >= 0),
    ),
  );
  STATIONS.splice(0, STATIONS.length, ...[5, 15, 25, 35].map(boardIndex));
  OWNABLE.splice(
    0,
    OWNABLE.length,
    ...TILES.map((t, i) => (['prop', 'air', 'util'].includes(t.k) ? i : -1)).filter((i) => i >= 0),
  );
  const b = $('#board');
  if (b) b.classList.toggle('big', big);
}

// Efeito das cartas dos dois baralhos. O título e a história de cada uma estão no mapa (js/mapas/), na mesma ordem.
const CARDS = {
  s: [
    { k: 'goto', to: 0 },
    { k: 'goto', to: 39 },
    { k: 'goto', to: 27 },
    { k: 'goto', to: 13 },
    { k: 'near' },
    { k: 'back', v: 3 },
    { k: 'jail' },
    { k: 'money', v: 50 },
    { k: 'money', v: -15 },
    { k: 'money', v: 150 },
    { k: 'each', v: 50 },
    { k: 'repair', h: 25, H: 100 },
    { k: 'free' },
  ],
  t: [
    { k: 'goto', to: 0 },
    { k: 'money', v: 200 },
    { k: 'money', v: -50 },
    { k: 'money', v: 50 },
    { k: 'free' },
    { k: 'jail' },
    { k: 'collect', v: 10 },
    { k: 'money', v: 100 },
    { k: 'money', v: -100 },
    { k: 'money', v: 25 },
    { k: 'repair', h: 40, H: 115 },
    { k: 'money', v: 100 },
    { k: 'money', v: -50 },
  ],
};

/** Longe umas das outras até para quem confunde vermelho e verde. As primeiras são as mais diferentes. */
const PLAYER_COLORS = ['#d91f2a', '#2563eb', '#ffd60a', '#34c759', '#c026d3', '#ff8c1a', '#67e8f9', '#7a4a21'];
const BOT_NAMES = ['Bot Zé', 'Bot Socorro', 'Bot Tonho', 'Bot Lena', 'Bot Dica', 'Bot Chico', 'Bot Rosa'];
const KEY_SAVE = 'donoIlha.save.v1',
  KEY_CONFIG = 'donoIlha.cfg.v1',
  KEY_SOUND = 'donoIlha.snd',
  KEY_TURBO = 'donoIlha.turbo',
  KEY_TIPS = 'donoIlha.tips',
  KEY_SKIN = 'donoIlha.skin.v5',
  KEY_ZOOM = 'donoIlha.zoom';

const ICON = {
  go: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M20 12H5M10 6l-6 6 6 6"/></svg>',
  jail: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><rect x="4" y="3" width="16" height="18" rx="2"/><path d="M9 3v18M15 3v18M4 11h16"/></svg>',
  free: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 0118 0z"/><path d="M12 3v0M12 12v6a2 2 0 01-4 0"/></svg>',
  gojail:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 18v-6a5 5 0 0110 0v6z"/><path d="M5 21h14M12 2.5v2M4.5 6l1.4 1.4M19.5 6l-1.4 1.4"/></svg>',
  air: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M10.6 21v-1.6l1.9-1.4v-4.6L3 17v-2l9.5-6.3V4.2a1.5 1.5 0 013 0v4.5L22 15v2l-6.5-3.6V18l1.9 1.4V21L13 20z" transform="translate(-1.5 0)"/></svg>',
  bolt: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M13.5 2L4 14h7l-1 8 9.5-12h-7z"/></svg>',
  drop: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2.5C8 8 5.5 11.5 5.5 15a6.5 6.5 0 0013 0c0-3.5-2.5-7-6.5-12.5z"/></svg>',
  chest:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"><path d="M3 11h18v9H3zM3 11a5 5 0 015-5h8a5 5 0 015 5"/><path d="M10 13.5h4v3h-4z"/></svg>',
  gem: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"><path d="M6 3h12l4 6-10 12L2 9z"/><path d="M2 9h20M9 3l3 6 3-6"/></svg>',
  trophy:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 4h10v5a5 5 0 01-10 0z"/><path d="M7 6H4v1a3 3 0 003 3M17 6h3v1a3 3 0 01-3 3M12 14v4M8 21h8"/></svg>',
  ship: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M11 2h2v3h4l1 6 3 1-2.5 6.5c-1.4 0-2.6-.6-3.5-1.5-.9.9-2.1 1.5-3.5 1.5s-2.6-.6-3.5-1.5C7.1 16.9 5.9 17.5 4.5 17.5L2 12l3-1 1-6h5zm-3 5l-.6 3.4L12 9l4.6 1.4L16 7zM2 20c1.4 0 2.6-.6 3.5-1.5.9.9 2.1 1.5 3.5 1.5s2.6-.6 3.5-1.5c.9.9 2.1 1.5 3.5 1.5s2.6-.6 3.5-1.5c.9.9 2.1 1.5 3.5 1.5v2c-1.4 0-2.6-.4-3.5-1-.9.6-2.1 1-3.5 1s-2.6-.4-3.5-1c-.9.6-2.1 1-3.5 1s-2.6-.4-3.5-1c-.9.6-2.1 1-3.5 1z"/></svg>',
  spk: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="5" y="2.5" width="14" height="19" rx="2.5"/><circle cx="12" cy="14.5" r="4"/><circle cx="12" cy="14.5" r="1.3" fill="currentColor"/><circle cx="12" cy="6.8" r="1.7"/></svg>',
  bed: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 19V6M3 16h18v3M21 16v-2a4 4 0 00-4-4h-6v6"/><circle cx="7" cy="12" r="1.8"/></svg>',
  mic: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="15.5" cy="8.5" r="5"/><path d="M11.7 11.800L4 21l-1-1 8-8.500M12 5l7 7"/></svg>',
  lift: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="3" width="16" height="18" rx="1.5"/><path d="M12 3v18M6.5 11L8 8.5 9.5 11M14.5 13l1.5 2.5 1.5-2.5"/></svg>',
  car: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"><path d="M3 17v-4l2-1 2-5h9l3 5 2 1v4z"/><path d="M6 12h12"/><circle cx="7.5" cy="17.5" r="2" fill="currentColor"/><circle cx="16.5" cy="17.5" r="2" fill="currentColor"/></svg>',
  star: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2l2.9 6.3 6.9.7-5.2 4.6 1.5 6.8L12 17l-6.1 3.4 1.5-6.8L2.2 9l6.9-.7z"/></svg>',
  wave: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M2 9c2.5-2.5 5-2.5 7.5 0s5 2.5 7.5 0 4-2 5-1M2 15c2.5-2.5 5-2.5 7.5 0s5 2.5 7.5 0 4-2 5-1"/></svg>',
  flag: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M2 4h20l-2 3H4zM4 7l2.5 5L9 7zM10 7l2 5 2-5zM15 7l2.5 5L20 7z"/></svg>',
  sndOn:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16.5 8.5a5 5 0 010 7M19 6a8.5 8.5 0 010 12"/></svg>',
  sndOff:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h4l5 4V5L8 9z"/><path d="M17 9l5 6M22 9l-5 6"/></svg>',
};

;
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

;
defineMap('ma', {
  name: 'Maranhão',
  about: 'Compre as cidades do Maranhão, feche conjuntos, levante hotel e quebre a banca dos amigos. Égua!',
  scene: 'ilha',
  words: { place: 'cidade', jail: 'Prisão', jailed: 'preso', pass: 'Habeas corpus', ride: 'ferryboat', guide: 'Boi' },
  station: { one: 'radiola', many: 'radiolas', fem: true, icon: 'spk' },
  decks: { s: 'Maré', t: 'Arraial' },
  pot: 'Cofre dos Lençóis',
  ouch: 'Égua!',
  groups: ['Interior', 'Baixada', 'Lençóis', 'Mearim', 'Centro', 'Sul', 'Polos', 'Ilha'],
  places: [
    ['Zé Doca|Zé Doca|ZDC', 'Presidente Dutra|Pres. Dutra|PDT', 'Santa Luzia|Santa Luzia|STL'],
    ['Alcântara|Alcântara|ALC', 'Pinheiro|Pinheiro|PIN', 'Viana|Viana|VIA', 'São Bento|São Bento|SBE'],
    ['Tutóia|Tutóia|TUT', 'Barreirinhas|Barreirinhas|BAR', 'Chapadinha|Chapadinha|CHA', 'Santo Amaro|Santo Amaro|STA'],
    ['Pedreiras|Pedreiras|PED', 'Coroatá|Coroatá|COR', 'Bacabal|Bacabal|BAC', 'Lago da Pedra|L. da Pedra|LDP'],
    ['Barra do Corda|Barra do Corda|BDC', 'Grajaú|Grajaú|GRA', 'Santa Inês|Santa Inês|STI', 'Arame|Arame|ARA'],
    ['Carolina|Carolina|CAR', 'Balsas|Balsas|BAL', 'Açailândia|Açailândia|AÇA', 'Estreito|Estreito|EST'],
    ['Caxias|Caxias|CAX', 'Timon|Timon|TIM', 'Imperatriz|Imperatriz|IMP', 'Codó|Codó|COD'],
    ['São José de Ribamar|Ribamar|RIB', 'São Luís|São Luís|SLZ', 'Paço do Lumiar|Paço|PAÇ'],
  ],
  stations: [
    'Radiola Raiz|Radiola Raiz',
    'Radiola Maré Alta|Maré Alta',
    'Radiola Pedrada|Pedrada',
    'Radiola Ilha Bela|Ilha Bela',
  ],
  utils: ['Arraial do Boi|Arraial|star', 'Ferry-boat da Baía|Ferry-boat|ship'],
  vacation: 'Férias nos Lençóis|Lençóis',
  shouts: [
    'Égua!',
    'Vixe Maria…',
    'Paga o que me deve!',
    'Tá pávulo, né?',
    'Bora logo, criatura!',
    'Essa cidade é minha',
    'Chora não',
    'Me vende essa aí',
    'Só de boa',
    'Agora lascou',
  ],
  festivals: [
    'São João',
    'Noite de reggae',
    'Bumba-meu-boi',
    'Maré alta',
    'Feriado prolongado',
    'Alta temporada',
    'Mutirão de obras',
  ],
  comments: {
    buy: ['Égua, já comprou!', 'Agora é gente importante na ilha.'],
    rent: ['Égua, essa doeu!', 'Lá se foi o dinheiro da juçara.'],
    hotel: ['Vai lotar no São João.'],
    jail: ['Perdeu o reggae de hoje.'],
    broke: ['Nem para o guaraná Jesus sobrou.'],
  },
  cards: {
    s: [
      ['Maré boa', 'A correnteza te levou.'],
      ['Bora pro Centro', ''],
      ['Excursão do colégio', ''],
      ['Passeio de fim de semana', ''],
      ['Chamado pro reggae', ''],
      ['Maré alta!', 'A água subiu e não deu pra passar.'],
      ['Blitz na Litorânea', 'O documento ficou em casa.'],
      ['Pix do primo', 'Seu primo pagou o que devia.'],
      ['Flanelinha', 'Você estacionou na Praia Grande.'],
      ['Boi campeão', 'Seu grupo ganhou o concurso do arraial.'],
      ['Rodada de juçara', 'A juçara de todo mundo é por sua conta.'],
      ['Azulejo caiu do casarão', 'Reforma geral.'],
      ['Habeas corpus', ''],
    ],
    t: [
      ['Volta pra casa', ''],
      ['Erro do banco', 'Pela primeira vez, a seu favor.'],
      ['Dentista', 'Era só uma limpeza.'],
      ['Cuxá na feira', 'Seu arroz de cuxá fez sucesso.'],
      ['Habeas corpus', ''],
      ['Malha fina', 'A Receita te achou.'],
      ['Aniversário com radiola', 'Teve festa até de manhã.'],
      ['Restituição do imposto', 'Caiu na conta.'],
      ['Mensalidade venceu', 'A faculdade não esquece.'],
      ['Tocou no bumba-meu-boi', 'Cachê de tocador de matraca.'],
      ['Obra na rua', 'E sobrou pra você.'],
      ['Herança da tia de Alcântara', 'Ela gostava de você.'],
      ['Seguro do carro', ''],
    ],
  },
});

;
// As capitais e os aeroportos já são os nomes de base do tabuleiro (js/base/data.js).
defineMap('br', {
  name: 'Brasil',
  about: 'De Rio Branco a São Paulo: compre as capitais, junte aeroportos e deixe os amigos sem um real.',
  scene: 'ilha',
  words: {
    place: 'cidade',
    jail: 'Prisão',
    jailed: 'preso',
    pass: 'Habeas corpus',
    ride: 'avião',
    guide: 'Caramelo',
  },
  station: { one: 'aeroporto', many: 'aeroportos', fem: false, icon: 'air' },
  decks: { s: 'Surpresa', t: 'Tesouro' },
  pot: 'Cofre das Férias',
  ouch: 'Eita!',
  shouts: [
    'Eita!',
    'Meu Deus do céu…',
    'Faz o Pix aí!',
    'Tá se achando, hein?',
    'Anda, meu filho!',
    'Essa é minha',
    'Aceita que dói menos',
    'Me vende essa aí',
    'Suave na nave',
    'Deu ruim',
  ],
  festivals: [
    'Festa da padroeira',
    'Promoção de passagem',
    'Décimo terceiro',
    'Greve no banco',
    'Feriadão',
    'Carnaval',
    'Feirão da construção',
  ],
  cards: {
    s: [
      ['Vento a favor', ''],
      ['Reunião na Paulista', ''],
      ['Excursão pra Brasília', ''],
      ['Reggae em São Luís', ''],
      ['Última chamada', 'Seu portão mudou, corra.'],
      ['Esqueceu a carteira', 'Teve que voltar.'],
      ['Lei seca', 'Foi só um bombom de licor, seu guarda.'],
      ['Pix errado', 'E a pessoa mandou ficar com o troco.'],
      ['Taxa de conveniência', 'Conveniente pra quem?'],
      ['Bolão da firma', 'Desta vez você tinha entrado.'],
      ['Rodada de pão de queijo', 'Você se empolgou e pagou pra mesa toda.'],
      ['Infiltração', 'O pedreiro disse que era coisa simples.'],
      ['Habeas corpus', ''],
    ],
    t: [
      ['Saudade de casa', ''],
      ['Erro do banco', 'Pela primeira vez, a seu favor.'],
      ['Mala extraviada', 'Você teve que comprar tudo de novo.'],
      ['Vendeu brigadeiro', 'Acabou em dez minutos.'],
      ['Habeas corpus', ''],
      ['Malha fina', 'A Receita te achou.'],
      ['Vaquinha de aniversário', 'O bolo foi você quem comeu.'],
      ['Restituição do imposto', 'Caiu na conta.'],
      ['IPVA atrasado', 'Com juros.'],
      ['Achou na calça', 'Nota esquecida no bolso.'],
      ['Condomínio extra', 'Assembleia que ninguém foi.'],
      ['Herança do tio-avô', 'Você nem sabia que ele existia.'],
      ['Assinatura esquecida', 'Era teste grátis em 2019.'],
    ],
  },
});

;
// Para adultos: nomes de motel, site e boate, e o tabuleiro xinga quem joga. Duplo sentido, sem nada explícito, e nada
// sobre raça, religião, corpo ou orientação. Os sites são paródias: não use marcas de verdade.
// "adult" tira a propaganda. "taunts" acompanham os avisos (função taunt, em js/base/maps.js); as de "call" aparecem em
// letra grande no meio do tabuleiro e têm até 15 letras.
defineMap('sexy', {
  name: '+18',
  adult: true,
  about:
    'Motel, boate, cabaré e site duvidoso. Compre tudo, cobre a diária e aguente o xingamento. Se chora fácil, vaza.',
  scene: 'cena-sexy',
  words: {
    place: 'espelunca',
    jail: 'Seca',
    jailed: 'na seca',
    pass: 'Contatinho',
    ride: 'táxi discreto',
    guide: 'Cupido',
  },
  station: { one: 'boate', many: 'boates', fem: true, icon: 'mic' },
  decks: { s: 'Tentação', t: 'Esporro' },
  pot: 'Cofrinho do Prazer',
  ouch: 'Toma no cu!',
  groups: [
    'Lojinhas',
    'Sites',
    'Massagens',
    'Motéis de estrada',
    'Cabarés',
    'Casas de swing',
    'Motéis de luxo',
    'Império do Prazer',
  ],
  places: [
    ['Sex Shop do Bairro|Sex Shop|SEX', 'Banca da Esquina|Banca|BAN', 'Locadora da Cortininha|Locadora|LOC'],
    ['PornRubi|PornRubi|PRB', 'XVidros|XVidros|XVD', 'RedTubo|RedTubo|RDT', 'OnlyFama|OnlyFama|OLF'],
    ['Massagem da Lu|Massagem|MSG', 'Sauna do Tonhão|Sauna|SAU', 'Termas do Suor|Termas|TER', 'Spa Sem Toalha|Spa|SPA'],
    [
      'Motel Só um Cochilo|Só Cochilo|COC',
      'Motel Te Vi Lá|Te Vi Lá|TVL',
      'Motel Entra e Sai|Entra e Sai|EES',
      'Motel Colchão Duro|Colchão|COL',
    ],
    [
      'Cabaré da Zefa|Cabaré|CAB',
      'Clube das Mulheres|Clube|CLU',
      'Pole Dance da Praça|Pole Dance|POL',
      'Inferninho da Rua 9|Inferninho|INF',
    ],
    [
      'Swing dos Casados|Casados|SWG',
      'Troca-Troca Club|Troca-Troca|TRO',
      'Festa do Roupão|Roupão|ROU',
      'Clube do Casal|Casal|CSL',
    ],
    [
      'Motel Hidro Fria|Hidro Fria|HID',
      'Motel Espelho no Teto|Espelho|ESP',
      'Motel Cinco Estrelas|5 Estrelas|5ES',
      'Motel Cama Redonda|Redonda|RED',
    ],
    ['Mansão da Luxúria|Mansão|MAN', 'Cassino Puta que Pariu|PQP|PQP', 'Ilha do Naturismo|Naturismo|NAT'],
  ],
  stations: ['Boate Azul|Azul', 'Boate Puro Suor|Puro Suor', 'Boate Pecado|Pecado', 'Boate Fim de Noite|Fim de Noite'],
  utils: ['Pilhas e Cia.|Pilhas|bolt', 'Lavanderia de Motel|Lavanderia|drop'],
  taxes: ['Taxa de sigilo|Sigilo', 'Multa por fazer merda|Fez merda'],
  vacation: 'Foda-se|Foda-se',
  shouts: [
    'Puta que pariu!',
    'Que cagada a minha…',
    'Paga, caloteiro de merda!',
    'Tá animadinho, né, safado?',
    'Joga logo, porra!',
    'Essa espelunca é minha, otário',
    'Chora no travesseiro, cuzão',
    'Passa pra cá, mão de vaca',
    'Foda-se vocês tudo',
    'Tô fodido, me deixem',
  ],
  festivals: [
    'Semana dos namorados',
    'Noite open bar',
    'Esmola pra todo fodido',
    'Ninguém merece vocês',
    'Família em casa',
    'Sexta à noite, porra',
    'Reforma do quarto',
  ],
  taunts: {
    call: ['Joga, porra!', 'Vai, caralho!', 'Anda, cuzão!', 'Tua vez, corno!', 'Rola, desgraça!'],
    turn: [
      'Anda, sua lesma do caralho!',
      'É tu, cabeça de bagre.',
      'Acorda, seu merda!',
      'Joga logo, porra, a diária tá correndo.',
      'Vai, faz cagada de novo.',
      'Tua vez, arrombado.',
      'Tá pensando o quê, ô jumento?',
      'Bora, filho da puta!',
    ],
    rent: [
      'Bem feito, otário!',
      'Quem manda ser burro pra caralho?',
      'Chora mais, cuzão.',
      'Se fodeu!',
      'Obrigado, trouxa. Volte sempre.',
      'Paga e não geme, porra.',
    ],
    jail: [
      'Já foi tarde, filho da puta!',
      'Nem o contatinho te quis.',
      'Sua mãe já sabia que ia dar merda.',
      'Se fodeu, e nem foi do jeito bom.',
    ],
    tax: ['Otário paga dobrado.', 'Tomou no cu do Leão.', 'O sigilo custa caro, safado.'],
    pass: ['Mão de vaca do caralho!', 'Frouxo de merda!', 'Tá economizando pra quê, seu fodido?', 'Cagão!'],
    lost: ['Vaza, peso morto!', 'Nem pra perder tu presta, porra.', 'Vai pedir dinheiro pra tua mãe, seu fodido.'],
  },
  comments: {
    buy: [
      'Mais um pardieiro na conta, seu safado.',
      'Comprou com o lençol e tudo, porra.',
      'A família vai adorar saber dessa merda.',
    ],
    house: ['Mais quarto pra tua clientela de corno.', 'Parede fina pra caralho.'],
    hotel: ['Agora fodeu pra todo mundo.', 'Espelho no teto e facada na conta.'],
    auction: ['Brigou por essa merda. Parabéns.'],
    broke: ['Vaza, peso morto!', 'Vai pedir dinheiro pra tua mãe, seu fodido.'],
  },
  cards: {
    s: [
      ['Mensagem de “tá acordado?”', 'Saiu correndo de cueca, seu desesperado.'],
      ['Mandaram você pra puta que pariu', 'E tem endereço.'],
      ['Convite pra uma festa diferente', 'Leve roupão e vergonha na cara.'],
      ['Mau jeito nas costas', 'Sei bem como foi, safado. Vai suar um pouco.'],
      ['A noite é uma criança', 'E você, um velho cansado. Anda, porra.'],
      ['Era a tua sogra na porta', 'Meia-volta, disfarça, caralho!'],
      ['Mandou no grupo da família', 'Não deu tempo de apagar, seu jumento.'],
      ['Devolução sem perguntas', 'Não era do tamanho que você achava.'],
      ['Gemeu alto demais', 'O vizinho gravou tudo.'],
      ['Funcionário do mês do sex shop', 'Explicou o produto bem demais, safado.'],
      ['Conectou no som errado', 'A festa inteira ouviu o vídeo. Pague pelo silêncio.'],
      ['A cama quebrou', 'E a do vizinho de baixo também, porra.'],
      ['Contatinho', 'Todo safado tem um guardado.'],
    ],
    t: [
      ['Esqueceu a cueca no motel', 'Volta lá, relaxado do caralho.'],
      ['O banco fez cagada', 'Estornou em dobro e não falou o nome da loja.'],
      ['Entalou no brinquedo', 'O médico riu e ainda cobrou.'],
      ['Aula de dança sensual', 'Dançou mal pra caralho, mas pagaram.'],
      ['Contatinho', 'Todo safado tem um guardado.'],
      ['Esqueceu o aniversário de namoro', 'De novo, seu merda.'],
      ['Vaquinha pra você transar', 'Todo mundo ficou com dó.'],
      ['Vendeu a coleção de revistas', 'As páginas estavam coladas, seu nojento.'],
      ['Assinou site por engano', 'Aham. Engano. Doze meses.'],
      ['Troco no provador', 'Ninguém teve coragem de voltar.'],
      ['Espelho no teto', 'O pedreiro viu cada merda e cobrou caro.'],
      ['Herança da tia moderna', 'O baú dela tinha senha, a danada.'],
      ['Conta do motel', 'Vinte minutos e três cervejas, campeão.'],
    ],
  },
});

;
defineMap('boteco', {
  name: 'Boteco',
  about: 'Compre do isopor do Juca ao bar da praia, dispute o karaokê e fuja da saideira. Fiado só amanhã.',
  scene: 'cena-boteco',
  words: {
    place: 'bodega',
    jail: 'Ressaca',
    jailed: 'de ressaca',
    pass: 'Café forte',
    ride: 'mototáxi',
    guide: 'Garçom',
  },
  station: { one: 'karaokê', many: 'karaokês', fem: false, icon: 'mic' },
  decks: { s: 'Saideira', t: 'Fiado' },
  pot: 'Caixinha do Garçom',
  ouch: 'Garçom, socorro!',
  groups: [
    'Ambulantes',
    'Espetinhos',
    'Pés-sujos',
    'Petiscarias',
    'Cachaçarias',
    'Cervejarias',
    'Bares da moda',
    'Lendários',
  ],
  places: [
    ['Isopor do Juca|Isopor|ISO', 'Carrinho de Amendoim|Amendoim|AMD', 'Kombi do Caldo|Kombi|KOM'],
    [
      'Espetinho de Gato|De Gato|GAT',
      'Espetinho da Lurdes|Da Lurdes|LUR',
      'Churrasquinho Grego|Grego|GRE',
      'Espeto Frio|Espeto Frio|FRI',
    ],
    ['Bar do Zé|Bar do Zé|ZÉ', 'Bar Pé-Sujo|Pé-Sujo|PÉ', 'Bar Sem Nome|Sem Nome|NOM', 'Bar da Esquina|Esquina|ESQ'],
    [
      'Pastelaria de Vento|Pastelaria|PAS',
      'Torresmaria da Vó|Torresmaria|TOR',
      'Bolinho de Ontem|De Ontem|BOL',
      'Mandioca e Cia.|Mandioca|MAN',
    ],
    [
      'Cachaçaria da Vó|Da Vó|VÓ',
      'Cachaçaria Amansa Sogra|Amansa Sogra|AMS',
      'Alambique do Santo|Alambique|ALA',
      'Cachaçaria Só Mais Uma|Só Mais Uma|UMA',
    ],
    [
      'Choperia Sem Espuma|Sem Espuma|CHO',
      'Adega Trincando|Trincando|TRI',
      'Bar do Litrão|Litrão|LIT',
      'Cervejaria do Cunhado|Cunhado|CUN',
    ],
    [
      'Gin Caro Demais|Gin Caro|GIN',
      'Bar no Terraço|Terraço|TER',
      'Pub do Sertão|Pub|PUB',
      'Bar Só pra Foto|Só pra Foto|FTO',
    ],
    ['Bar da Sinuca|Sinuca|SIN', 'Bar da Praia|Praia|PRA', 'Bar Flutuante|Flutuante|FLU'],
  ],
  stations: [
    'Karaokê da Neide|Neide',
    'Karaokê do Sofrido|Sofrido',
    'Karaokê Desafinado|Desafinado',
    'Karaokê Só Brega|Só Brega',
  ],
  utils: ['Conserto de Freezer|Freezer|bolt', 'Fábrica de Gelo|Gelo|drop'],
  taxes: ['Dez por cento|Os 10%', 'Couvert artístico|Couvert'],
  vacation: 'Happy hour|Happy hour',
  shouts: [
    'Desce mais uma!',
    'Traz a conta…',
    'Cadê o meu, caloteiro?',
    'Já tá alegrinho, né?',
    'Bebe e joga!',
    'Essa bodega é minha',
    'Afoga no copo',
    'Me vende esse bar',
    'Só mais uma e eu vou',
    'Fechou a conta',
  ],
  festivals: [
    'Rodízio da casa',
    'Noite do karaokê',
    'Rodada grátis',
    'Fila no banheiro',
    'Segunda-feira',
    'Final do campeonato',
    'Puxadinho novo',
  ],
  comments: {
    buy: ['Pagou a primeira rodada e o ponto.', 'Já pediu para tirar o pagode.'],
    rent: ['Fiado não, só no Pix.', 'Os dez por cento já vieram na conta.'],
    hotel: ['Agora tem até guardanapo de pano.'],
    jail: ['Prometeu que nunca mais bebe.'],
    broke: ['Vai lavar copo até amanhã.'],
  },
  cards: {
    s: [
      ['Lembrou da chave', 'Ficou lá no começo.'],
      ['Seu lugar de sempre', 'Já deixaram o copo.'],
      ['Alguém pagou', 'E tá trincando.'],
      ['Fome de madrugada', 'Só tem um lugar aberto.'],
      ['Chamaram seu nome no palco', 'Você nem lembra de ter se inscrito.'],
      ['Banheiro é pra lá', 'Você errou a porta.'],
      ['Misturou tudo', 'Cerveja, cachaça e licor de menta.'],
      ['Ganhou na purrinha', 'Três palitinhos e muita fé.'],
      ['Couvert do violão', 'Ele tocou uma música só.'],
      ['Campeão de sinuca', 'Na sorte, mas vale.'],
      ['"Essa é por minha conta!"', 'Você gritou alto demais.'],
      ['Cadeira de plástico', 'Quebraram todas dançando.'],
      ['Café forte', 'Sem açúcar, pra acordar.'],
    ],
    t: [
      ['Pediu a saideira', 'E ela te levou de volta.'],
      ['Conta errada', 'Cobraram do outro e devolveram pra você.'],
      ['Pendura de março', 'O dono anota tudo.'],
      ['Vendeu espetinho', 'Você virou o churrasqueiro da noite.'],
      ['Café forte', 'Sem açúcar, pra acordar.'],
      ['Ligou pro ex', 'E cantou no telefone.'],
      ['Aniversário no bar', 'Teve vela no torresmo.'],
      ['Devolveram o casco', 'Eram muitos.'],
      ['Quebrou o copo', 'Era a coleção da dona.'],
      ['Gorjeta', 'Confundiram você com o garçom.'],
      ['Goteira no salão', 'Cai bem em cima do freguês.'],
      ['Aposta com o cunhado', 'Ele pagou, tem testemunha.'],
      ['Multa do som', 'O vizinho ligou de novo.'],
    ],
  },
});

;
defineMap('firma', {
  name: 'A Firma',
  about:
    'Compre da lan house à petroleira, cobre aluguel dos concorrentes e escape da reunião que podia ser um e-mail.',
  scene: 'cena-firma',
  words: {
    place: 'empresa',
    jail: 'Reunião',
    jailed: 'em reunião',
    pass: 'Atestado',
    ride: 'carro da firma',
    guide: 'Chefe',
  },
  station: { one: 'prédio', many: 'prédios', fem: false, icon: 'lift' },
  decks: { s: 'E-mail', t: 'Cafezinho' },
  pot: 'Caixinha da Firma',
  ouch: 'Corta do meu bônus!',
  groups: ['Quase falidas', 'Comida', 'Escritórios', 'Agências', 'Informática', 'Vendas', 'Indústrias', 'Gigantes'],
  places: [
    ['Lan House do Juca|Lan House|LAN', 'Loja de Capinha|Capinhas|CAP', 'Locadora de DVD|Locadora|LOC'],
    [
      'Food Truck Parado|Food Truck|FOO',
      'Paleteria Mexicana|Paleteria|PAL',
      'Padaria do Nonato|Padaria|PAD',
      'Marmitaria da Cida|Marmitaria|MAR',
    ],
    [
      'Contabilidade Jeitinho|Contábil|CTB',
      'Advocacia Data Vênia|Advocacia|ADV',
      'Cartório Volte Amanhã|Cartório|CRT',
      'Despachante Já Volto|Já Volto|DSP',
    ],
    [
      'Agência Logo Maior|Logo Maior|LOG',
      'Gráfica Saiu Torto|Gráfica|GRA',
      'Agência de Influencer|Influencer|INF',
      'Produtora Corta Isso|Produtora|PRO',
    ],
    [
      'Já Reiniciou? Suporte|Reiniciou?|REI',
      'Provedor Caiu de Novo|Provedor|NET',
      'Startup Sem Lucro|Startup|STA',
      'Fábrica de Aplicativo|Aplicativo|APP',
    ],
    [
      'Telemarketing Gerúndio|Gerúndio|TEL',
      'Consórcio Confia|Consórcio|CON',
      'Coach Milionário|Coach|COA',
      'Não É Pirâmide S.A.|Pirâmide|PIR',
    ],
    [
      'Fábrica de Crachá|Crachás|CRA',
      'Construtora Atrasou|Construtora|CNS',
      'Cervejaria Sexta-feira|Cervejaria|CER',
      'Metalúrgica Faísca|Metalúrgica|MET',
    ],
    ['Banco Juros Altos|Banco|BCO', 'Petroleira do Dono|Petroleira|PTR', 'Shopping da Firma|Shopping|SHO'],
  ],
  stations: [
    'Edifício Sem Vaga|Sem Vaga',
    'Edifício Elevador Quebrado|Quebrado',
    'Edifício Vista pro Muro|Vista Muro',
    'Edifício do Dono|Do Dono',
  ],
  utils: ['Cia. do Ar-condicionado|Ar gelado|bolt', 'Distribuidora de Água|Galão|drop'],
  taxes: ['Desconto em folha|Desconto', 'Vaquinha do bolo|Vaquinha'],
  vacation: 'Férias vencidas|Férias',
  shouts: [
    'Conforme meu último e-mail…',
    'Vou pedir as contas',
    'Cadê meu reembolso?',
    'Puxa-saco!',
    'O prazo era ontem!',
    'Essa empresa é minha',
    'Fala com o RH',
    'Me vende a sua parte',
    'Já são seis horas?',
    'Fui desligado',
  ],
  festivals: [
    'Auditoria',
    'Prédios disputados',
    'Bônus coletivo',
    'Folha atrasada',
    'Sexta com feriado',
    'Fechamento do mês',
    'Obra no andar',
  ],
  comments: {
    buy: ['Já marcou uma reunião para comemorar.', 'Mandou fazer crachá novo.'],
    rent: ['Essa não passa no reembolso.', 'O financeiro quer falar com alguém.'],
    hotel: ['Agora tem sala com puff colorido.'],
    jail: ['Essa reunião podia ser um e-mail.'],
    broke: ['Atualizou o perfil para “aberto a oportunidades”.'],
  },
  cards: {
    s: [
      ['Volta do almoço', 'Bata o ponto.'],
      ['O dono quer te ver', 'Leve um caderninho.'],
      ['Oportunidade de negócio', 'Era só um cafezinho, sem compromisso.'],
      ['Chegou um processo', 'Melhor falar com quem entende.'],
      ['Visita na sede', 'Leve um documento com foto.'],
      ['Esqueceu o crachá', 'Volte pra buscar.'],
      ['Convite: alinhamento rápido', 'Duração: três horas.'],
      ['Reembolso aprovado', 'Só levou oito meses.'],
      ['Multa da biblioteca da firma', 'Ninguém sabia que tinha uma.'],
      ['Funcionário do mês', 'Sua foto está no elevador.'],
      ['Respondeu a todos', 'Agora o almoço é por sua conta.'],
      ['Troca das cadeiras', 'A ergonomia chegou.'],
      ['Atestado', 'Dois dias, com carimbo.'],
    ],
    t: [
      ['Esqueceu o celular na mesa', ''],
      ['Depósito duplicado', 'O financeiro ainda não viu.'],
      ['Café na camisa', 'Bem no dia da apresentação.'],
      ['Vendeu trufa no setor', 'Até o diretor comprou.'],
      ['Atestado', 'Dois dias, com carimbo.'],
      ['"Tem cinco minutinhos?"', 'Nunca são cinco.'],
      ['Vaquinha do seu aniversário', 'Teve bolo de padaria.'],
      ['Hora extra', 'Desta vez pagaram.'],
      ['Curso obrigatório', 'Por sua conta, claro.'],
      ['Moedas da máquina de café', 'Ela devolveu a mais.'],
      ['Mudança de layout', 'As paredes agora são de vidro.'],
      ['Participação nos lucros', 'Existe mesmo.'],
      ['Amigo secreto', 'Você tirou o chefe.'],
    ],
  },
});

;
defineMap('churrasco', {
  name: 'Churrasco em família',
  about: 'Compre do mercadinho ao sítio da vó, vigie a carne e não deixe sobrar a louça pra você.',
  scene: 'cena-churrasco',
  words: {
    place: 'lojinha',
    jail: 'Louça',
    jailed: 'na louça',
    pass: 'Lava-louças',
    ride: 'Fusca do vô',
    guide: 'Tio',
  },
  station: { one: 'carro', many: 'carros', fem: false, icon: 'car' },
  decks: { s: 'Fofoca', t: 'Marmita' },
  pot: 'Vaquinha da Carne',
  ouch: 'Ô, minha Nossa Senhora!',
  groups: ['Feira', 'Mercadinhos', 'Criançada', 'Bebidas', 'Cunhados S.A.', 'Açougues', 'Churrascarias', 'Sítios'],
  places: [
    ['Banca de Alface|Alface|ALF', 'Barraca do Vinagrete|Vinagrete|VIN', 'Banca da Cebola|Cebola|CEB'],
    [
      'Mercadinho do Fiado|Fiado|FIA',
      'Padaria Pão de Alho|Pão de Alho|PÃO',
      'Empório da Farofa|Farofa|FAR',
      'Quitanda da Vó|Quitanda|QUI',
    ],
    [
      'Loja de Piscina|Piscinas|PIS',
      'Aluguel de Pula-pula|Pula-pula|PUL',
      'Sorveteria do Pote|Sorveteria|SOR',
      'Loja de Pipa|Pipas|PIP',
    ],
    [
      'Depósito de Bebidas|Depósito|DEP',
      'Casa do Gelo|Gelo|GEL',
      'Adega do Vô|Adega|ADE',
      'Refrigerante Genérico|Genérico|GEN',
    ],
    [
      'Oficina do Cunhado|Oficina|OFI',
      'Som do Cunhado|Som Alto|SOM',
      'Construtora do Cunhado|Construtora|CNS',
      'Rifa do Cunhado|Rifa|RIF',
    ],
    [
      'Açougue do Zé|Açougue|AÇO',
      'Casa da Asinha|Asinha|ASI',
      'Boutique de Carnes|Boutique|BOU',
      'Rei da Linguiça|Linguiça|LIN',
    ],
    [
      'Espetinho da Praça|Espetinho|ESP',
      'Rodízio Sem Fundo|Rodízio|ROD',
      'Costela de 12 Horas|Costela|COS',
      'Galeteria de Domingo|Galeteria|GAL',
    ],
    ['Chácara da Piscina|Chácara|CHÁ', 'Sítio da Vó|Sítio da Vó|VÓ', 'Pesqueiro do Vô|Pesqueiro|PES'],
  ],
  stations: ['Uno com Escada|Uno', 'Kombi da Tia|Kombi', 'Corsa Rebaixado|Corsa', 'Carro do Ovo|Do Ovo'],
  utils: ['Carvoaria do Bairro|Carvoaria|bolt', 'Caminhão-pipa|Água|drop'],
  taxes: ['Rateio da carne|Rateio', 'Gelo e carvão|Carvão'],
  vacation: 'Soneca na rede|Soneca',
  shouts: [
    'Olha a carne!',
    'Queimou tudo…',
    'Cadê o dinheiro da carne?',
    'Tá todo metido, né?',
    'Joga, menino!',
    'Essa lojinha é minha',
    'Vai chorar pra vó',
    'Me vende essa aí, vai',
    'É pavê ou pacumê?',
    'Sobrou a louça pra mim',
  ],
  festivals: [
    'Mesa farta',
    'Todo mundo de carro',
    'A vó deu um dinheirinho',
    'Acabou o gás',
    'Soneca coletiva',
    'Chegou visita',
    'Mutirão no quintal',
  ],
  comments: {
    buy: ['O cunhado disse que faria melhor.', 'Já está escolhendo a playlist.'],
    rent: ['Levou só pão de alho e saiu pagando.', 'A vaquinha não cobria isso.'],
    hotel: ['Agora cabe até o primo do primo.'],
    jail: ['Alguém guarda um pedaço de picanha.'],
    broke: ['Voltou para casa com a marmita vazia.'],
  },
  cards: {
    s: [
      ['Esqueceu o refrigerante', 'Volte lá no portão.'],
      ['A vó te chamou', 'E quando ela chama, vai.'],
      ['Cheiro de asinha', 'Você foi pelo faro.'],
      ['Brincar com as crianças', 'Elas escolheram você.'],
      ['Alguém trancou a rua', 'Tem que tirar o carro.'],
      ['Assunto de política', 'Você deu três passos pra trás.'],
      ['Elogiou a cozinha', 'Então ganhou a esponja.'],
      ['Vendeu rifa pra família', 'Ninguém escapou.'],
      ['Pegadinha do tio', 'Era pavê. Você pagou pra ver.'],
      ['Campeão do dominó', 'Bateu de buchada.'],
      ['Trouxe só o apetite', 'Agora vai buscar mais carne.'],
      ['A bola quebrou a janela', 'Todas elas.'],
      ['Lava-louças', 'Herança em vida.'],
    ],
    t: [
      ['Despedida que não acaba', 'Você deu tchau e voltou pro começo.'],
      ['Dinheiro no pote de sorvete', 'Desta vez não era feijão.'],
      ['Multa por estacionar na grama', 'O vô não perdoa.'],
      ['Vendeu a marmita', 'Que a tia tinha feito pra você.'],
      ['Lava-louças', 'Herança em vida.'],
      ['Foi o último a levantar', 'Regra é regra.'],
      ['Parabéns pra você', 'Cantaram duas vezes.'],
      ['O tio pagou o empréstimo', 'De 2008.'],
      ['Compra do mês no cartão', 'O cunhado disse que ia pagar.'],
      ['Moeda no sofá', 'Junto com um controle remoto.'],
      ['Puxadinho do quintal', 'O cunhado conhece um pedreiro.'],
      ['Primo rico bebeu demais', 'E saiu distribuindo.'],
      ['Presente do afilhado', 'Você tinha esquecido.'],
    ],
  },
});

;
// =====================================================================
// UTILITÁRIOS
// =====================================================================
const $ = (s) => document.querySelector(s);
const escapeHtml = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const formatMoney = (v) => (v < 0 ? '-' : '') + 'R$ ' + Math.abs(Math.round(v)).toLocaleString('pt-BR');
const shortMoney = (v) => 'R$' + Math.round(v);
/** Inteiro de 0 a n-1 com o gerador seguro do navegador e sem viés (dados, cartas e códigos de sala). */
const randomInt = (n) => {
  const limit = Math.floor(2 ** 32 / n) * n;
  const box = new Uint32Array(1);
  do crypto.getRandomValues(box);
  while (box[0] >= limit);
  return box[0] % n;
};
const randomId = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('');
const shuffle = (a) => {
  for (let i = a.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
const store = {
  get(k) {
    try {
      return localStorage.getItem(k);
    } catch (e) {
      return null;
    }
  },
  set(k, v) {
    try {
      localStorage.setItem(k, v);
    } catch (e) {}
  },
  del(k) {
    try {
      localStorage.removeItem(k);
    } catch (e) {}
  },
};

/** Versões antigas guardavam os dados com outro prefixo: passa tudo para o atual. */
(function renameOldKeys() {
  try {
    for (const old of Object.keys(localStorage)) {
      const name = /^\w+BR(\.(?:save\.v1|cfg\.v1|snd|turbo|tips|zoom))$/.exec(old)?.[1];
      if (!name) continue;
      if (store.get('donoIlha' + name) == null) store.set('donoIlha' + name, store.get(old));
      store.del(old);
    }
  } catch (e) {}
})();
/** Troca o conteúdo só se ele mudou: redesenhar o que está igual pesa em TV e celular fraco. */
function setHTML(el, html) {
  if (el.shownHTML === html) return;
  el.shownHTML = html;
  el.innerHTML = html;
}

;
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

;
// =====================================================================
// SOM
// =====================================================================
let audioContext = null,
  muted = store.get(KEY_SOUND) === '0';
const SOUNDS = {
  dice: [
    [320, 0.035],
    [240, 0.035],
    [360, 0.035],
    [260, 0.035],
  ],
  step: [[560, 0.025]],
  coin: [
    [880, 0.06],
    [1320, 0.1],
  ],
  buy: [
    [523, 0.07],
    [659, 0.07],
    [784, 0.13],
  ],
  bad: [
    [330, 0.1],
    [247, 0.16],
  ],
  jail: [
    [220, 0.14],
    [150, 0.26],
  ],
  win: [
    [523, 0.1],
    [659, 0.1],
    [784, 0.1],
    [1047, 0.28],
  ],
  click: [[720, 0.03]],
  turn: [
    [587, 0.09],
    [880, 0.18],
  ],
  shout: [
    [500, 0.04],
    [760, 0.05],
  ],
  card: [
    [600, 0.05],
    [900, 0.07],
  ],
  fest: [
    [440, 0.08],
    [554, 0.08],
    [659, 0.08],
    [880, 0.2],
  ],
  ferry: [
    [392, 0.09],
    [523, 0.15],
  ],
};
function playSound(k) {
  if (muted || adPlaying) return;
  try {
    audioContext = audioContext || new (window.AudioContext || window.webkitAudioContext)();
    if (audioContext.state === 'suspended') audioContext.resume();
    let t = audioContext.currentTime;
    for (const [f, d] of SOUNDS[k]) {
      const o = audioContext.createOscillator(),
        g = audioContext.createGain();
      o.type = k === 'step' ? 'sine' : 'triangle';
      o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(k === 'step' ? 0.03 : 0.11, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.connect(g).connect(audioContext.destination);
      o.start(t);
      o.stop(t + d + 0.03);
      t += d * 0.9;
    }
  } catch (e) {}
}
function vibrate(ms) {
  try {
    navigator.vibrate && navigator.vibrate(ms);
  } catch (e) {}
}

;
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

;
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

;
// =====================================================================
// MISSÕES SECRETAS
// =====================================================================
const MISSIONS = [
  {
    k: 'set',
    r: 400,
    n: (a) => `Fechar o conjunto ${GROUPS[a].n}`,
    ok: (p, a) => ownsSet(p.id, a),
    pg: (p, a) => `${GROUP_TILES[a].filter((j) => game.props[j].o === p.id).length}/${GROUP_TILES[a].length}`,
  },
  {
    k: 'air',
    r: 300,
    n: () => `Ter 2 ${currentMap().station.many}`,
    ok: (p) => countKind(p.id, 'air') >= 2,
    pg: (p) => `${countKind(p.id, 'air')}/2`,
  },
  {
    k: 'h3',
    r: 300,
    n: () => 'Ter 3 casas construídas',
    ok: (p) => houseCount(p) >= 3,
    pg: (p) => `${Math.min(3, houseCount(p))}/3`,
  },
  {
    k: 'cash',
    r: 300,
    n: (a) => `Juntar ${formatMoney(a)} em dinheiro`,
    ok: (p, a) => p.money >= a,
    pg: (p, a) => `${formatMoney(Math.max(0, p.money))} de ${formatMoney(a)}`,
  },
  {
    k: 'own',
    r: 300,
    n: (a) => `Ter ${a} propriedades`,
    ok: (p, a) => ownedBy(p.id).length >= a,
    pg: (p, a) => `${ownedBy(p.id).length}/${a}`,
  },
  {
    k: 'rent',
    r: 300,
    n: () => 'Receber R$ 600 de aluguel',
    ok: (p, a, b) => statsOf(p.id).rr - b >= 600,
    pg: (p, a, b) => `${formatMoney(Math.min(600, statsOf(p.id).rr - b))} de R$ 600`,
  },
  {
    k: 'hotel',
    r: 500,
    n: () => 'Construir um hotel',
    ok: (p) => ownedBy(p.id).some((i) => game.props[i].h === 5),
    pg: () => '',
  },
];
const houseCount = (p) => ownedBy(p.id).reduce((s, i) => s + game.props[i].h, 0);
function drawMission(p) {
  for (let t = 0; t < 30; t++) {
    const i = randomInt(MISSIONS.length),
      m = MISSIONS[i];
    const a =
      m.k === 'set'
        ? randomInt(8)
        : m.k === 'cash'
          ? Math.max(2000, Math.ceil((p.money + 900) / 100) * 100)
          : m.k === 'own'
            ? Math.max(6, ownedBy(p.id).length + 3)
            : 0;
    const b = m.k === 'rent' ? statsOf(p.id).rr : 0;
    if (game.miss[p.id] && game.miss[p.id].i === i) continue;
    if (m.k === 'hotel' && !(game.missN[p.id] >= 1)) continue;
    if (m.ok(p, a, b)) continue;
    return { i, a, b };
  }
  return null;
}
function checkMissions() {
  if (!game || !game.cfg.miss || !game.miss || NET.role === 'client' || game.phase === 'over') return;
  for (const p of activePlayers()) {
    const m = game.miss[p.id];
    if (!m) continue;
    const M = MISSIONS[m.i];
    if (!M.ok(p, m.a, m.b)) continue;
    p.money += M.r;
    game.missN[p.id] = (game.missN[p.id] || 0) + 1;
    log(`${nameTag(p)} cumpriu a missão secreta: ${M.n(m.a)} (+${formatMoney(M.r)})`);
    burst('Missão cumprida!', `${escapeHtml(p.name)}: ${M.n(m.a)} (+${formatMoney(M.r)})`, '#7a5cff', true);
    playSound('win');
    game.miss[p.id] = game.missN[p.id] < 3 ? drawMission(p) : null;
  }
}
const missionText = (p) => {
  const m = game.miss && game.miss[p.id];
  if (!m) return '';
  const M = MISSIONS[m.i];
  return `${M.n(m.a)} (+${formatMoney(M.r)})`;
};
function canSeeMission(p) {
  if (!game.cfg.miss || !game.miss || !game.miss[p.id]) return false;
  if (NET.on) return isMine(p);
  if (game.cfg.mode === 'bots') return !p.isBot;
  return p === currentPlayer();
}

;
// =====================================================================
// CARTAS DOS DOIS BARALHOS
// =====================================================================
let pendingCard = null;
function drawCard(p, deck, done) {
  const d = game.decks[deck],
    id = d.shift(),
    c = { ...CARDS[deck][id], ...cardText(deck, id) };
  if (c.k !== 'free') d.push(id);
  log(`${nameTag(p)} tirou ${currentMap().decks[deck]}: ${c.t}`);
  playSound('card');
  if (!p.isBot && NET.on && !isMine(p)) {
    pendingCard = () => applyCard(p, c, deck, id, done); // só anda quando a pessoa confirmar no aparelho dela
    game.ui = { k: 'card', pid: p.id, deck, t: c.t, d: c.d };
    toast(`${escapeHtml(p.name)}: ${c.t}`, p);
    netPush(); // sem isto a carta não chega ao aparelho de quem tirou
  } else if (!p.isBot) {
    pendingCard = () => applyCard(p, c, deck, id, done);
    openModal(
      `<div class="cardv" style="--cc:${deck === 's' ? '#8fd3ff' : '#ffc2d6'}"><small>${currentMap().decks[deck]}</small><h3 class="f">${c.t}</h3><p>${c.d}</p></div><button class="btn gold" data-a="cardOk">Ok</button>`,
      { lock: true },
    );
  } else {
    toast(`${escapeHtml(p.name)}: ${c.t} — ${c.d}`, p);
    schedule(() => applyCard(p, c, deck, id, done), 900);
  }
}
function applyCard(p, c, deck, id, done) {
  const land = () => landOn(p, done);
  switch (c.k) {
    case 'money':
      if (c.v > 0) {
        p.money += c.v;
        playSound('coin');
      } else charge(p, -c.v, null);
      return done();
    case 'goto':
      return walk(p, (boardIndex(c.to) - p.pos + boardSize) % boardSize, 1, land);
    case 'back':
      return walk(p, c.v, -1, land);
    case 'jail':
      sendToJail(p);
      return done();
    case 'near': {
      let j = p.pos,
        n = 0;
      do {
        j = (j + 1) % boardSize;
        n++;
      } while (!STATIONS.includes(j));
      return walk(p, n, 1, land);
    }
    case 'each':
      for (const q of activePlayers()) if (q !== p) charge(p, c.v, q.id);
      return done();
    case 'collect':
      for (const q of activePlayers())
        if (q !== p) {
          const x = Math.min(c.v, Math.max(0, q.money));
          q.money -= x;
          p.money += x;
        }
      playSound('coin');
      return done();
    case 'repair': {
      let h = 0,
        H = 0;
      for (const i of ownedBy(p.id)) {
        const x = game.props[i].h;
        if (x === 5) H++;
        else h += x;
      }
      const v = h * c.h + H * c.H;
      if (v > 0) {
        charge(p, v, null);
        log(`${nameTag(p)} pagou ${formatMoney(v)} de reforma`);
      }
      return done();
    }
    case 'free':
      p.free.push({ d: deck, id });
      return done();
  }
  done();
}

;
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

;
// =====================================================================
// RELÓGIO DA VEZ
// =====================================================================
function resetClock() {
  game.dl = game.cfg.timer ? Date.now() + game.cfg.timer * 1000 : 0;
}
let clockTimer = null,
  clockLast = 0;
function renderClock(left) {
  const el = $('#clock'),
    sec = Math.ceil(left / 1000),
    percent = Math.round(left / (game.cfg.timer * 10));
  el.hidden = false;
  el.classList.toggle('low', sec <= 10);
  el.innerHTML = `<i style="--pc:${percent}%"></i>${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
}
function clockTick() {
  const now = Date.now(),
    dt = now - clockLast;
  clockLast = now;
  if (!game || !game.cfg.timer || !game.dl || game.phase === 'over' || currentPlayer().isBot) {
    $('#clock').hidden = true;
    return;
  }
  const left = Math.max(0, game.dl - now);
  if (NET.role === 'client') return renderClock(left);
  const remoteCard = NET.on && game.ui;
  const busy = !STABLE.has(game.phase) || pendingCard;
  if ((busy && !remoteCard) || document.hidden) {
    game.dl += dt; // pausa em animações, leilão e propostas
    return;
  }
  renderClock(left);
  if (left <= 0) timeUp();
}

;
// =====================================================================
// LEILÃO
// =====================================================================
function startAuction(i) {
  const max = {};
  for (const p of activePlayers()) if (p.isBot) max[p.id] = botMax(p, i);
  game.auc = { i, bid: 0, lead: null, end: Date.now() + 8000 * gameSpeed, max };
  game.phase = 'auction';
  log(`Leilão: ${TILES[i].n}`);
  render();
  if (NET.on ? myPlayer() && !myPlayer().bk : activePlayers().some((p) => !p.isBot)) openAuction();
  clearInterval(auctionTimer);
  auctionTimer = setInterval(aucTick, 100);
  for (const p of activePlayers()) if (p.isBot) botBid(p.id);
}
function botBid(id) {
  schedule(
    () => {
      const a = game.auc;
      if (!a) return;
      const p = game.players[id];
      if (a.lead !== id) {
        const inc = a.bid < 60 ? 10 : Math.random() < 0.3 ? 50 : 10,
          nb = a.bid + inc;
        if (nb <= a.max[id] && nb <= p.money) placeBid(id, inc);
      }
      if (game.auc) botBid(id);
    },
    650 + randomInt(1100),
  );
}
function placeBid(id, inc) {
  const a = game.auc;
  if (!a || game.phase !== 'auction') return;
  const p = game.players[id];
  if (p.bk || a.lead === id) return;
  const nb = a.bid + inc;
  if (nb > p.money) return;
  a.bid = nb;
  a.lead = id;
  a.end = Math.max(a.end, Date.now() + 4000 * gameSpeed);
  playSound('click');
  renderAuction();
  if (NET.role === 'host') netPush();
}
function aucTick() {
  const a = game && game.auc;
  if (!a) {
    clearInterval(auctionTimer);
    auctionTimer = null;
    return;
  }
  if (Date.now() >= a.end) return endAuction();
  const bar = $('#abar');
  if (bar) bar.style.width = Math.max(0, Math.min(100, (a.end - Date.now()) / (80 * gameSpeed))) + '%';
}
function endAuction() {
  clearInterval(auctionTimer);
  auctionTimer = null;
  const a = game.auc;
  game.auc = null;
  if (!a) return;
  if (a.lead != null) {
    const p = game.players[a.lead];
    p.money -= a.bid;
    game.props[a.i].o = p.id;
    statsOf(p.id).buy++;
    game.paid[a.i] = { p: p.id, v: a.bid, h: 'leilão' };
    log(`${nameTag(p)} arrematou ${TILES[a.i].n} por ${formatMoney(a.bid)}`);
    toast(`${escapeHtml(p.name)} arrematou ${TILES[a.i].n} por ${formatMoney(a.bid)}`, p);
    playSound('buy');
    if (!p.isBot && !(TILES[a.i].k === 'prop' && ownsSet(p.id, TILES[a.i].g)))
      burst('Arrematou!', `${TILES[a.i].n} por ${formatMoney(a.bid)}`, tileColor(a.i), true);
    checkSet(p.id, a.i);
  } else log(`Ninguém deu lance em ${TILES[a.i].n}`);
  if (modalKind === 'auction') closeModal(true);
  enterPhase('end');
}

;
// ----- Troca -----
let tradeDraft = null;
function tradable(i) {
  const t = TILES[i];
  return game.props[i].o != null && !(t.k === 'prop' && GROUP_TILES[t.g].some((j) => game.props[j].h > 0));
}
function tradeProposer() {
  if (NET.on) return myPlayer();
  if (game.cfg.mode === 'local') {
    const c = currentPlayer();
    return !c.isBot && !c.bk ? c : activePlayers().find((p) => !p.isBot);
  }
  return game.players.find((p) => !p.isBot && !p.bk);
}
function openTrade() {
  if (!game || game.phase === 'over') return;
  if (game.phase === 'auction' || game.auc) return ltoast('Espere o leilão acabar para negociar.');
  const me =
    tradeDraft && tradeDraft.from != null && game.cfg.mode === 'local' && !game.players[tradeDraft.from].bk
      ? game.players[tradeDraft.from]
      : tradeProposer();
  if (!me || me.bk) return ltoast(NET.spect ? 'Quem assiste não negocia.' : 'Você não está mais na partida.');
  const others = activePlayers().filter((p) => p !== me);
  if (!others.length) return ltoast('Não tem com quem negociar.');
  if (!tradeDraft || tradeDraft.from !== me.id || !others.some((p) => p.id === tradeDraft.to) || tradeDraft.rev)
    tradeDraft = { from: me.id, to: others[0].id, give: [], get: [], gm: 0, wm: 0, note: '' };
  tradeDraft.note = '';
  tradeDraft.counter = null;
  tradeDraft.tab = NET.on && offersTo(me.id).length ? 'in' : 'new';
  seeTip('trade');
  renderTrade();
}
function renderTrade() {
  const me = game.players[tradeDraft.from],
    th = game.players[tradeDraft.to];
  tradeDraft.give = tradeDraft.give.filter((i) => game.props[i].o === me.id && tradable(i));
  tradeDraft.get = tradeDraft.get.filter((i) => game.props[i].o === th.id && tradable(i));
  tradeDraft.gm = Math.min(tradeDraft.gm, Math.max(0, me.money));
  tradeDraft.wm = Math.min(tradeDraft.wm, Math.max(0, th.money));
  const li = (pid, arr, side) => {
    const o = ownedBy(pid);
    return o.length
      ? o
          .map(
            (i) =>
              `<button class="pi ${arr.includes(i) ? 'sel' : ''}" data-a="tTog" data-s="${side}" data-i="${i}" ${tradable(i) ? '' : 'disabled'}><span class="sq" style="--g:${TILES[i].k === 'prop' ? GROUPS[TILES[i].g].c : '#64748b'}"></span><span class="x">${escapeHtml(TILES[i].s || TILES[i].n)}${game.props[i].m ? ' (hip.)' : ''}<small style="display:block;color:var(--mut);font:700 10.5px Asap,sans-serif">${tradable(i) ? '' : 'tem casas no conjunto: venda antes · '}vale ${shortMoney(TILES[i].p)}${paidTxt(i) ? ' · ' + paidTxt(i).replace('pago ', 'pago ') : ''}</small></span></button>`,
          )
          .join('')
      : '<p style="font-size:13px">Nenhuma</p>';
  };
  const others = activePlayers().filter((p) => p !== me);
  const empty = !tradeDraft.give.length && !tradeDraft.get.length && tradeDraft.gm === tradeDraft.wm;
  const froms = game.cfg.mode === 'local' && !tradeDraft.rev ? activePlayers().filter((p) => !p.isBot) : [];
  const nIn = NET.on ? offersTo(me.id).length : 0;
  const tabs =
    NET.on && !tradeDraft.rev
      ? `<div class="seg" style="grid-template-columns:1fr 1fr 1fr;margin-bottom:8px"><button data-a="tTab" data-v="new" class="${tradeDraft.tab !== 'in' && tradeDraft.tab !== 'all' ? 'on' : ''}">Nova</button><button data-a="tTab" data-v="in" class="${tradeDraft.tab === 'in' ? 'on' : ''}">Recebidas${nIn ? ' (' + nIn + ')' : ''}</button><button data-a="tTab" data-v="all" class="${tradeDraft.tab === 'all' ? 'on' : ''}">Todas${(game.tq || []).length ? ' (' + game.tq.length + ')' : ''}</button></div>`
      : '';
  if (NET.on && (tradeDraft.tab === 'in' || tradeDraft.tab === 'all') && !tradeDraft.rev) {
    tradeDraft.inKey = JSON.stringify([game.tq, me.money]);
    return openModal(
      `<h3>Negociar</h3>${tabs}${inboxHTML(me)}<button class="btn ghost" data-a="close">Fechar</button>`,
      { kind: 'trade' },
    );
  }
  openModal(
    `<h3>${tradeDraft.rev ? `Contraproposta de ${escapeHtml(me.name)}` : 'Negociar'}</h3>${tabs}${froms.length > 1 ? `<div><span class="lbl">Quem propõe</span><div class="row" style="gap:6px">${froms.map((p) => `<button class="btn sm ${p.id === tradeDraft.from ? 'gold' : ''}" data-a="tFrom" data-id="${p.id}" style="flex:0 1 auto">${avatar(p, 20)}${escapeHtml(p.name)}</button>`).join('')}</div></div><span class="lbl">Com quem</span>` : ''}${tradeDraft.rev ? `<p>${escapeHtml(me.name)}, monte sua resposta para ${escapeHtml(th.name)}.</p>` : ''}
    <div class="row" style="gap:6px" ${tradeDraft.rev ? 'hidden' : ''}>${others.map((p) => `<button class="btn sm ${p.id === tradeDraft.to ? 'gold' : ''}" data-a="tTo" data-id="${p.id}" style="flex:0 1 auto">${avatar(p, 20)}${escapeHtml(p.name)}</button>`).join('')}</div>
    <div class="tcols"><div><h4>Você dá</h4><div class="plist">${li(me.id, tradeDraft.give, 'g')}</div></div><div><h4>Você pede de ${escapeHtml(th.name)}</h4><div class="plist">${li(th.id, tradeDraft.get, 'w')}</div></div></div>
    <div><span class="lbl">Dinheiro que você dá: <span class="mval" id="gmv">${formatMoney(tradeDraft.gm)}</span></span><input type="range" class="rng" id="rg-gm" min="0" max="${Math.max(0, me.money)}" step="10" value="${tradeDraft.gm}" ${me.money <= 0 ? 'disabled' : ''}></div>
    <div><span class="lbl">Dinheiro que você pede: <span class="mval" id="wmv">${formatMoney(tradeDraft.wm)}</span></span><input type="range" class="rng" id="rg-wm" min="0" max="${Math.max(0, th.money)}" step="10" value="${tradeDraft.wm}" ${th.money <= 0 ? 'disabled' : ''}></div>
    ${tradeDraft.note ? `<div class="note ${tradeDraft.noteOk ? 'ok' : 'bad'}" id="tnote">${tradeDraft.note}${tradeDraft.counter ? '<div class="row" style="margin-top:8px"><button class="btn ok sm" data-a="tCounter">Aceitar contraproposta</button><button class="btn sm" data-a="tEdit">Ajustar e reenviar</button></div>' : ''}</div>` : ''}
    <div class="row"><button class="btn" data-a="close">Cancelar</button><button class="btn ok" data-a="tSend" id="tsend" ${empty ? 'disabled' : ''}>Enviar proposta</button></div>`,
    { kind: 'trade' },
  );
}
// ---- caixa de propostas (online) ----
function offerProblem(q) {
  const a = game.players[q.from],
    b = game.players[q.to];
  if (!a || !b || a.bk || b.bk) return 'Um dos jogadores saiu.';
  if (q.give.some((i) => game.props[i].o !== a.id || !tradable(i)))
    return `${escapeHtml(a.name)} não tem mais tudo o que ofereceu.`;
  if (q.get.some((i) => game.props[i].o !== b.id || !tradable(i)))
    return `${escapeHtml(b.name)} não tem mais tudo o que foi pedido.`;
  if (q.gm > Math.max(0, a.money)) return `${escapeHtml(a.name)} não tem mais esse dinheiro.`;
  if (q.wm > Math.max(0, b.money)) return `${escapeHtml(b.name)} não tem esse dinheiro agora.`;
  return '';
}
function answerQueued(pid, n, kind) {
  const q = (game.tq || []).find((x) => x.n === n);
  if (!q) return;
  if (kind === 'can') {
    if (q.from !== pid) return;
    game.tq = game.tq.filter((x) => x !== q);
    toast(`${escapeHtml(game.players[pid].name)} cancelou a proposta`, game.players[pid]);
    return render();
  }
  if (q.to !== pid) return;
  const a = game.players[q.from],
    b = game.players[q.to];
  if (kind === 'rej') {
    game.tq = game.tq.filter((x) => x !== q);
    toast(`${escapeHtml(b.name)} recusou a proposta de ${escapeHtml(a.name)}`, b);
    playSound('bad');
    return render();
  }
  if (game.phase === 'auction' || game.auc || game.phase === 'over')
    return ltoast('Espere o leilão acabar para aceitar.');
  const bad = offerProblem(q);
  if (bad) {
    game.tq = game.tq.filter((x) => x !== q);
    toast('Proposta cancelada: ' + bad, b);
    return render();
  }
  game.tq = game.tq.filter((x) => x !== q);
  execTrade(a, b, q.give, q.get, q.gm, q.wm);
  toast(`${escapeHtml(b.name)} aceitou a proposta de ${escapeHtml(a.name)}!`, b);
  afterManage();
}
const offersTo = (pid) => (game.tq || []).filter((q) => q.to === pid);
const offersFrom = (pid) => (game.tq || []).filter((q) => q.from === pid);
function inboxHTML(me) {
  const l = (a) => a.map((i) => escapeHtml(TILES[i].s || TILES[i].n)).join(', ');
  const side = (arr, m) => [l(arr), m ? formatMoney(m) : ''].filter(Boolean).join(' + ') || 'nada';
  const inc = offersTo(me.id),
    out = offersFrom(me.id);
  const item = (q, recv) => {
    const o = game.players[recv ? q.from : q.to],
      bad = offerProblem(q);
    return `<div class="note" style="text-align:left"><div style="display:flex;align-items:center;gap:8px;margin-bottom:4px">${avatar(o, 22)}<b>${recv ? 'De ' : 'Para '}${escapeHtml(o.name)}</b></div>
      ${recv ? `Você recebe: <b>${side(q.give, q.gm)}</b><br>Você dá: <b>${side(q.get, q.wm)}</b>` : `Você dá: <b>${side(q.give, q.gm)}</b><br>Você recebe: <b>${side(q.get, q.wm)}</b>`}
      ${bad ? `<div style="color:var(--bad,#d6245c);font-weight:800;margin-top:4px">${bad}</div>` : ''}
      <div class="row" style="margin-top:8px;gap:6px">${recv ? `<button class="btn ok sm" data-a="tqAcc" data-n="${q.n}" ${bad ? 'disabled' : ''}>Aceitar</button><button class="btn gold sm" data-a="tqRen" data-n="${q.n}">Contraproposta</button><button class="btn bad sm" data-a="tqRej" data-n="${q.n}">Recusar</button>` : `<button class="btn sm" data-a="tqCan" data-n="${q.n}">Cancelar</button>`}</div></div>`;
  };
  if (tradeDraft && tradeDraft.tab === 'all') {
    const others = (game.tq || []).filter((q) => q.from !== me.id && q.to !== me.id);
    const oItem = (q) => {
      const a = game.players[q.from],
        b = game.players[q.to];
      return `<div class="note" style="text-align:left"><div style="display:flex;align-items:center;gap:6px;margin-bottom:4px">${avatar(a, 20)}<b>${escapeHtml(a.name)}</b> para ${avatar(b, 20)}<b>${escapeHtml(b.name)}</b></div>${escapeHtml(a.name)} dá: <b>${side(q.give, q.gm)}</b><br>${escapeHtml(a.name)} pede: <b>${side(q.get, q.wm)}</b></div>`;
    };
    return `<span class="lbl">Pra você</span>${inc.length ? inc.map((q) => item(q, true)).join('') : '<p style="color:var(--mut)">Nenhuma.</p>'}
      <span class="lbl">Que você mandou</span>${out.length ? out.map((q) => item(q, false)).join('') : '<p style="color:var(--mut)">Nenhuma.</p>'}
      <span class="lbl">Entre os outros jogadores</span>${others.length ? others.map(oItem).join('') : '<p style="color:var(--mut)">Nenhuma.</p>'}`;
  }
  return `${inc.length ? inc.map((q) => item(q, true)).join('') : '<p style="text-align:center;color:var(--mut)">Nenhuma proposta recebida.</p>'}
    ${out.length ? `<span class="lbl">Enviadas, esperando resposta</span>${out.map((q) => item(q, false)).join('')}` : ''}`;
}
function execTrade(a, b, give, get, gm, wm) {
  const net = gm - wm;
  for (const i of give)
    game.paid[i] = { p: b.id, v: !get.length && net < 0 ? Math.round(-net / give.length) : null, h: 'troca' };
  for (const i of get)
    game.paid[i] = { p: a.id, v: !give.length && net > 0 ? Math.round(net / get.length) : null, h: 'troca' };
  for (const i of give) game.props[i].o = b.id;
  for (const i of get) game.props[i].o = a.id;
  const done = new Set();
  for (const i of give)
    if (TILES[i].k === 'prop' && !done.has(TILES[i].g) && ownsSet(b.id, TILES[i].g)) {
      done.add(TILES[i].g);
      checkSet(b.id, i);
    }
  for (const i of get)
    if (TILES[i].k === 'prop' && !done.has(TILES[i].g) && ownsSet(a.id, TILES[i].g)) {
      done.add(TILES[i].g);
      checkSet(a.id, i);
    }
  a.money += wm - gm;
  b.money += gm - wm;
  log(`${nameTag(a)} e ${nameTag(b)} fecharam negócio`);
  playSound('buy');
}
/** Fecha a troca se ela ainda vale: dinheiro e cidades podem ter mudado desde a proposta. */
function closeDeal(deal) {
  const from = game.players[deal.from],
    to = game.players[deal.to],
    problem = offerProblem(deal);
  if (problem) toast(`A troca não vale mais. ${problem}`);
  else {
    execTrade(from, to, deal.give, deal.get, deal.gm, deal.wm);
    toast(`Negócio fechado com ${escapeHtml(to.name)}!`, to);
  }
  tradeDraft = null;
  closeModal(true);
  afterManage();
}
function counterOffer(bot, me, d) {
  const ok = (c) => botEval(bot, me, c.give, c.get, c.gm, c.wm).ok;
  let c = { give: [...d.give], get: [...d.get], gm: d.gm, wm: d.wm };
  while (c.wm > 0 && !ok(c)) c.wm = Math.max(0, c.wm - 10);
  if (ok(c)) return c;
  const cap = Math.max(0, me.money);
  for (let g = c.gm; g <= cap; g += 10) if (ok({ ...c, gm: g })) return { ...c, gm: g };
  const mine = ownedBy(me.id)
    .filter((i) => tradable(i) && !c.give.includes(i) && !c.get.includes(i))
    .sort((a, b) => TILES[a].p - TILES[b].p);
  for (const i of mine) {
    const cc = { ...c, give: [...c.give, i] };
    for (let g = d.gm; g <= cap; g += 10) if (ok({ ...cc, gm: g })) return { ...cc, gm: g };
  }
  return null;
}
const descTrade = (c) => {
  const l = (a) => a.map((i) => escapeHtml(TILES[i].s || TILES[i].n)).join(', ');
  return `Você dá: <b>${[l(c.give), c.gm ? formatMoney(c.gm) : ''].filter(Boolean).join(' + ') || 'nada'}</b><br>Você recebe: <b>${[l(c.get), c.wm ? formatMoney(c.wm) : ''].filter(Boolean).join(' + ') || 'nada'}</b>`;
};
function sendTrade() {
  const me = game.players[tradeDraft.from],
    th = game.players[tradeDraft.to],
    d = tradeDraft;
  if (game.phase === 'auction' || game.auc) {
    d.note = 'Espere o leilão acabar para negociar.';
    d.noteOk = false;
    if (isMine(me)) renderTrade();
    return;
  }
  const fail = (m) => {
    d.note = m;
    d.noteOk = false;
    d.counter = null;
    playSound('bad');
    if (!isMine(me)) {
      game.tr = { pid: me.id, n: Date.now(), note: m };
      netPush();
      return;
    }
    renderTrade();
  };
  if (!d.give.length && !d.get.length && d.gm === d.wm)
    return fail('A proposta não muda nada. Escolha uma cidade ou valores diferentes.');
  if (d.gm > Math.max(0, me.money)) return fail('Você não tem esse dinheiro para oferecer.');
  if (d.wm > th.money) return fail(`${escapeHtml(th.name)} não tem esse dinheiro.`);
  const problem = offerProblem(d);
  if (problem) return fail(problem);
  if (th.isBot) {
    const ev = botEval(th, me, d.give, d.get, d.gm, d.wm);
    if (ev.ok) {
      execTrade(me, th, d.give, d.get, d.gm, d.wm);
      toast(`${escapeHtml(th.name)} aceitou a troca!`, th);
      if (isMine(me)) {
        tradeDraft = null;
        closeModal(true);
      } else {
        game.tr = { pid: me.id, n: Date.now(), note: `${escapeHtml(th.name)} aceitou!`, ok: 1 };
      }
      afterManage();
    } else {
      d.noteOk = false;
      d.counter = counterOffer(th, me, d);
      d.note = d.counter
        ? `${escapeHtml(th.name)} recusou, mas fez uma contraproposta:<br>${descTrade(d.counter)}`
        : `${escapeHtml(th.name)} recusou e não tem contraproposta.`;
      playSound('bad');
      if (!isMine(me)) {
        game.tr = { pid: me.id, n: Date.now(), note: d.note, counter: d.counter };
        netPush();
        return;
      }
      renderTrade();
    }
  } else if (NET.on) {
    game.tq = (game.tq || []).filter((q) => q.n !== d.rep);
    const mine = game.tq.filter((q) => q.from === me.id);
    if (mine.length >= 3) game.tq = game.tq.filter((q) => q !== mine[0]);
    game.tqn = (game.tqn || 0) + 1;
    game.tq.push({ n: game.tqn, from: me.id, to: th.id, give: [...d.give], get: [...d.get], gm: d.gm, wm: d.wm });
    if (game.tq.length > 8) game.tq.shift();
    if (isMine(me)) {
      tradeDraft = null;
      closeModal(true);
    }
    toast(`${escapeHtml(me.name)} mandou uma proposta para ${escapeHtml(th.name)}`, me);
    netPush();
    render();
  } else {
    applyRotation(th, true);
    const sum = (arr) => arr.map((i) => escapeHtml(TILES[i].n)).join(', ');
    openModal(
      `<h3>Passe o aparelho para ${escapeHtml(th.name)}</h3>
      <div class="note"><b>${escapeHtml(me.name)}</b> oferece: ${[sum(d.give), d.gm ? formatMoney(d.gm) : ''].filter(Boolean).join(' + ') || 'nada'}</div>
      <div class="note"><b>Em troca de:</b> ${[sum(d.get), d.wm ? formatMoney(d.wm) : ''].filter(Boolean).join(' + ') || 'nada'}</div>
      <div class="row"><button class="btn ok" data-a="tAccept">${escapeHtml(th.name)} aceita</button><button class="btn gold" data-a="tRenego">Contraproposta</button><button class="btn bad" data-a="tReject">Recusar</button></div>`,
      { lock: true, kind: 'tconf' },
    );
  }
}

;
// =====================================================================
// BOTS
// =====================================================================
/** Nível do bot. O da partida vale para todos; "p.lvl" só existe na medição de equilíbrio. */
const isSmart = (p) => (p.lvl || game.cfg.lvl) === 'hard';
function scheduleBot() {
  clearTimeout(botTimer);
  botTimer = null;
  if (!game || game.phase === 'over') return;
  const p = currentPlayer();
  if (!p.isBot || !STABLE.has(game.phase)) return;
  const g = matchId;
  botTimer = setTimeout(
    () => {
      botTimer = null;
      if (g === matchId && game) botStep();
    },
    (game.phase === 'roll' ? 480 : 420) * speedFactor(),
  );
}
function botStep() {
  const p = currentPlayer();
  if (!p.isBot) return;
  switch (game.phase) {
    case 'roll':
      botManage(p);
      if (botTradeBots(p)) {
        botManage(p);
        render();
      }
      if (botPropose(p)) return;
      if (p.jail) {
        if (p.free.length) useFree();
        else if (p.money >= 50 + (isSmart(p) ? 150 : 250) && (game.round < 25 || losesRentInJail(p))) payBail();
      }
      return roll();
    case 'action':
      return botWants(p, p.pos) ? buy() : passBuy();
    case 'end': {
      if (canFerry(p)) {
        const escape = botEscape(p);
        if (escape != null) return takeFerry(escape);
      }
      if (canTakeOver(p)) {
        const i = p.pos,
          v = TILES[i].p * 2;
        const worthIt = p.money - v >= reserve(p) + 60 && wantsTakeover(p, i);
        const urgent = completes(p.id, i) || (isSmart(p) && blocks(p.id, i));
        if (p.money - v >= 20 && (urgent || worthIt)) takeOver();
      }
      botManage(p);
      render();
      return endTurn();
    }
    case 'debt':
      botRaise(p);
      if (settleIfCovered(p)) return enterPhase('end');
      return bankrupt(p);
  }
}
/** No fim do jogo a cadeia protege, mas não para quem deixa de receber das próprias casas. */
const losesRentInJail = (p) => game.cfg.jail && houseCount(p) > 0;
/** Tomar custa o dobro: o Esperto só toma onde já tem cidade da cor; o Tranquilo decide no impulso. */
const wantsTakeover = (p, i) =>
  isSmart(p) ? GROUP_TILES[TILES[i].g].some((j) => game.props[j].o === p.id) : Math.random() < 0.65;
/** Quem viaja não compra: o bot só embarca para fugir de um aluguel caro logo à frente. */
function botEscape(p) {
  const cost = ferryCost(p);
  const free = STATIONS.filter((i) => i !== p.pos && [null, p.id].includes(game.props[i].o)).sort(
    (a, b) => worstRentAhead(p, a) - worstRentAhead(p, b),
  );
  if (!free.length || p.money - cost < reserve(p)) return null;
  return worstRentAhead(p, free[0]) + cost + 40 < worstRentAhead(p) ? free[0] : null;
}
/** Maior aluguel que o jogador pode pagar no próximo lance. */
function worstRentAhead(p, from = p.pos) {
  let worst = 0;
  for (let step = 2; step <= 12; step++) {
    const i = (from + step) % boardSize,
      o = isOwn(i) ? game.props[i].o : null;
    if (o != null && o !== p.id) worst = Math.max(worst, rentOf(i, 7));
  }
  return worst;
}
/** Dinheiro que o bot guarda. O Esperto olha o perigo à frente; o Tranquilo guarda sempre o mesmo. */
const reserve = (p) => (isSmart(p) ? Math.max(40, Math.min(300, worstRentAhead(p) * 0.5)) : 170);
function completes(pid, i) {
  const t = TILES[i];
  return t.k === 'prop' && GROUP_TILES[t.g].every((j) => j === i || game.props[j].o === pid);
}
function blocks(pid, i) {
  const t = TILES[i];
  if (t.k !== 'prop') return false;
  return game.players.some(
    (q) => q.id !== pid && !q.bk && GROUP_TILES[t.g].every((j) => j === i || game.props[j].o === q.id),
  );
}
function botWants(p, i) {
  const t = TILES[i];
  if (p.money < t.p) return false;
  const after = p.money - t.p;
  if (completes(p.id, i) || blocks(p.id, i)) return after >= 20;
  if (isSmart(p) && game.round < 10) return after >= 20;
  return after >= reserve(p) - (game.round < 6 ? 80 : 0);
}
function botManage(p) {
  for (const i of ownedBy(p.id)) if (game.props[i].m && p.money - redeemCost(i) >= 380) redeemCity(p.id, i);
  for (let k = 0; k < boardSize; k++) {
    const o = ownedBy(p.id).filter(
      (i) => canBuild(p.id, i) && p.money - houseCost(i) >= reserve(p) + (isSmart(p) ? 0 : 60),
    );
    if (!o.length) break;
    // o Esperto põe a casa onde cada real gasto rende mais aluguel
    const gain = (i) => (TILES[i].r[game.props[i].h + 1] - TILES[i].r[game.props[i].h]) / houseCost(i);
    if (isSmart(p)) o.sort((a, b) => gain(b) - gain(a));
    else o.sort((a, b) => game.props[a].h - game.props[b].h || TILES[b].p - TILES[a].p);
    buildHouse(p.id, o[0]);
  }
}
function botRaise(p) {
  for (let k = 0; k < 120 && p.money < 0; k++) {
    const s = ownedBy(p.id).filter((i) => canSellHouse(p.id, i));
    if (s.length) {
      s.sort((a, b) => houseCost(b) - houseCost(a));
      sellHouse(p.id, s[0]);
      continue;
    }
    const m = ownedBy(p.id).filter((i) => canMortgage(p.id, i));
    if (m.length) {
      m.sort((a, b) => {
        const sa = TILES[a].k === 'prop' && ownsSet(p.id, TILES[a].g) ? 1 : 0,
          sb = TILES[b].k === 'prop' && ownsSet(p.id, TILES[b].g) ? 1 : 0;
        return sa - sb || TILES[a].p - TILES[b].p;
      });
      mortgageCity(p.id, m[0]);
      continue;
    }
    const sc = ownedBy(p.id).filter((i) => canSellCity(p.id, i));
    if (sc.length) {
      sc.sort((a, b) => bankValue(a) - bankValue(b));
      sellCity(p.id, sc[0]);
      continue;
    }
    break;
  }
}
function botMax(p, i) {
  const t = TILES[i];
  let v = t.p * (isSmart(p) ? 1 : 0.85) * (0.85 + Math.random() * 0.3);
  if (completes(p.id, i)) v *= 1.7;
  else if (blocks(p.id, i)) v *= 1.3;
  return Math.max(0, Math.min(Math.round(v), p.money - (isSmart(p) ? 30 : 60)));
}
// Avalia uma troca do ponto de vista do bot. give = o que o bot recebe; get = o que o bot entrega
function setBonus(pid, own) {
  let b = 0;
  for (let g = 0; g < 8; g++) {
    const ts = GROUP_TILES[g],
      c = ts.filter((i) => own[i] === pid).length,
      v = ts.reduce((s, i) => s + TILES[i].p, 0);
    if (c === ts.length) b += v * 0.75;
    else if (c === ts.length - 1 && c > 0) b += v * 0.12;
  }
  const a = STATIONS.filter((i) => own[i] === pid).length;
  b += [0, 0, 40, 120, 260][a];
  return b;
}
function botEval(bot, other, recv, give, cashIn, cashOut, pen = 1.25) {
  if (cashOut > bot.money || cashIn > other.money) return { ok: false, need: 0, why: 'dinheiro' };
  const before = {},
    after = {};
  for (const i of OWNABLE) {
    before[i] = after[i] = game.props[i].o;
  }
  for (const i of recv) after[i] = bot.id;
  for (const i of give) after[i] = other.id;
  const val = (i) => (game.props[i].m ? TILES[i].p * 0.45 : TILES[i].p);
  let sc = recv.reduce((s, i) => s + val(i), 0) - give.reduce((s, i) => s + val(i), 0) + cashIn - cashOut;
  sc += setBonus(bot.id, after) - setBonus(bot.id, before);
  sc -= pen * (setBonus(other.id, after) - setBonus(other.id, before));
  if (bot.money - cashOut + cashIn < 40) sc -= 60;
  const need = isSmart(bot) ? 30 : 8;
  return { ok: sc >= need, need: Math.ceil((need - sc) / 10) * 10 };
}
// Bot tenta fechar conjunto comprando ou trocando com outro bot
function botTradeBots(p) {
  if (!isSmart(p) && Math.random() > 0.35) return false;
  for (let g = 0; g < 8; g++) {
    const ts = GROUP_TILES[g];
    if (ts.filter((i) => game.props[i].o === p.id).length !== ts.length - 1) continue;
    const miss = ts.find((i) => game.props[i].o !== p.id),
      oid = game.props[miss].o;
    if (oid == null) continue;
    const o = game.players[oid];
    if (!o.isBot || o.bk || ts.some((i) => game.props[i].h > 0)) continue;
    const key = p.id + '-' + miss;
    if ((game.asked[key] ?? -99) > game.round - 5) continue;
    game.asked[key] = game.round;
    // 1) troca: uma cidade minha que ajuda o conjunto dele
    const swaps = ownedBy(p.id).filter(
      (j) =>
        tradable(j) &&
        TILES[j].k === 'prop' &&
        TILES[j].g !== g &&
        GROUP_TILES[TILES[j].g].filter((x) => game.props[x].o === o.id).length >= GROUP_TILES[TILES[j].g].length - 1,
    );
    for (const j of swaps)
      for (const m of [0, 0.3, 0.6]) {
        const cash = Math.round((TILES[miss].p * m) / 10) * 10;
        if (p.money - cash < 120) continue;
        if (botEval(o, p, [j], [miss], cash, 0, 0.8).ok) {
          execTrade(p, o, [j], [miss], cash, 0);
          log(`${nameTag(p)} trocou ${TILES[j].n} por ${TILES[miss].n} com ${nameTag(o)}`);
          toast(`${escapeHtml(p.name)} e ${escapeHtml(o.name)} trocaram cidades`, p);
          return true;
        }
      }
    // 2) compra em dinheiro
    for (const m of [1.4, 1.8, 2.3]) {
      const cash = Math.round((TILES[miss].p * m) / 10) * 10;
      if (p.money - cash < 120) break;
      if (botEval(o, p, [], [miss], cash, 0, 0.45).ok) {
        execTrade(p, o, [], [miss], cash, 0);
        log(`${nameTag(p)} comprou ${TILES[miss].n} de ${nameTag(o)} por ${formatMoney(cash)}`);
        toast(`${escapeHtml(p.name)} comprou ${TILES[miss].n} de ${escapeHtml(o.name)}`, p);
        return true;
      }
    }
  }
  return false;
}
function botPropose(p) {
  if (game.cfg.mode !== 'bots' || Math.random() > 0.4) return false;
  for (let g = 0; g < 8; g++) {
    const ts = GROUP_TILES[g];
    if (ts.filter((i) => game.props[i].o === p.id).length !== ts.length - 1) continue;
    const miss = ts.find((i) => game.props[i].o !== p.id),
      oid = game.props[miss].o;
    if (oid == null) continue;
    const o = game.players[oid];
    if (o.isBot || o.bk || ts.some((i) => game.props[i].h > 0)) continue;
    const key = p.id + '-' + miss;
    if ((game.asked[key] ?? -99) > game.round - 6) continue;
    const cash = Math.round((TILES[miss].p * (1.4 + Math.random() * 0.5)) / 10) * 10;
    if (p.money - cash < 150) continue;
    let max = cash;
    for (let c = cash + 10; c <= p.money - 100; c += 10) {
      if (botEval(p, o, [miss], [], 0, c).ok) max = c;
      else break;
    }
    game.asked[key] = game.round;
    game.offer = { from: p.id, to: oid, i: miss, cash, max, round: 0 };
    game.phase = 'offer';
    render();
    if (isMine(o))
      openModal(
        `<div class="ph" style="--g:${GROUPS[TILES[miss].g].c}"><small>Proposta de ${escapeHtml(p.name)}</small><h3 class="f">${TILES[miss].n}</h3></div>
      <p style="text-align:center;color:var(--ink);font-size:16px">${escapeHtml(p.name)} quer comprar <b>${TILES[miss].n}</b> por <b style="color:var(--money)">${formatMoney(cash)}</b>.<br><span style="color:var(--mut);font-size:14px">Vale ${formatMoney(TILES[miss].p)}. Com ela, ${escapeHtml(p.name)} fecha o conjunto ${GROUPS[TILES[miss].g].n}.</span></p>
      <div class="row"><button class="btn ok" data-a="offerYes">Aceitar ${formatMoney(cash)}</button><button class="btn gold" data-a="offerAsk">Pedir mais</button><button class="btn" data-a="offerNo">Recusar</button></div>`,
        { lock: true },
      );
    playSound('card');
    return true;
  }
  return false;
}
function offerAsk() {
  const o = game.offer;
  if (!o) return;
  const b = game.players[o.from],
    hi = Math.max(o.cash + 10, Math.min(b.money, o.cash * 3));
  o.ask = Math.min(hi, Math.round((o.cash * 1.3) / 10) * 10);
  openModal(
    `<h3>Quanto você quer por ${TILES[o.i].n}?</h3><p>${escapeHtml(b.name)} ofereceu ${formatMoney(o.cash)}. Vale ${formatMoney(TILES[o.i].p)}${paidTxt(o.i) ? ', você ' + paidTxt(o.i).replace('pago', 'pagou') : ''}.</p>
    <div><span class="lbl">Seu pedido: <span class="mval" id="askv">${formatMoney(o.ask)}</span></span><input type="range" class="rng" id="rg-ask" min="${o.cash + 10}" max="${hi}" step="10" value="${o.ask}"></div>
    <div class="row"><button class="btn gold" data-a="offerSend">Enviar pedido</button><button class="btn" data-a="offerNo">Desistir</button></div>`,
    { lock: true },
  );
}
function offerSend() {
  const o = game.offer;
  if (!o) return;
  const b = game.players[o.from];
  o.round++;
  if (o.ask <= o.max && b.money >= o.ask) {
    o.cash = o.ask;
    playSound('coin');
    return answerOffer(true);
  }
  playSound('bad');
  if (o.max > o.cash && o.round < 2) {
    o.cash = o.max;
    if (!isMine(game.players[o.to])) {
      o.final = 1;
      netPush();
      return;
    }
    openModal(
      `<h3>${escapeHtml(b.name)} achou caro</h3><p style="color:var(--ink)">Última oferta: <b style="color:var(--money)">${formatMoney(o.max)}</b> por ${TILES[o.i].n}.</p><div class="row"><button class="btn ok" data-a="offerYes">Aceitar ${formatMoney(o.max)}</button><button class="btn" data-a="offerNo">Recusar</button></div>`,
      { lock: true },
    );
  } else {
    toast(`${escapeHtml(b.name)} não quis pagar isso`, b);
    answerOffer(false);
  }
}
function answerOffer(yes) {
  const o = game.offer;
  if (!o || game.phase !== 'offer') return;
  game.offer = null;
  if (isMine(game.players[o.to])) closeModal(true);
  const b = game.players[o.from],
    h = game.players[o.to];
  if (yes && game.props[o.i].o === h.id && b.money >= o.cash) {
    b.money -= o.cash;
    h.money += o.cash;
    game.props[o.i].o = b.id;
    game.paid[o.i] = { p: b.id, v: o.cash, h: 'negociação' };
    log(`${nameTag(h)} vendeu ${TILES[o.i].n} para ${nameTag(b)} por ${formatMoney(o.cash)}`);
    playSound('buy');
  } else log(`${nameTag(h)} recusou a proposta de ${nameTag(b)}`);
  enterPhase('roll');
}

;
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
function newState(cfg, players) {
  const big = players.length >= 6;
  setBoard(big);
  const props = {};
  for (const i of OWNABLE) props[i] = { o: null, h: 0, m: false };
  const log0 = ['A partida começou. Boa sorte!'];
  const paid = {};
  if (cfg.duel) {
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
    log0.unshift('Duelo rápido: cada um ganhou 3 cidades sorteadas');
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
  game.cfg.map = mapOrDefault(game.cfg.map);
  if (game.miss && !Object.keys(game.miss).length)
    for (const p of game.players) game.miss[p.id] = p.bk || game.missN[p.id] >= 3 ? null : drawMission(p);
  for (const k in lastMoney) delete lastMoney[k];
  $('#lobby').hidden = true;
  $('#game').hidden = false;
  holdBack();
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
  renderTv();
  renderReturn();
  releaseBack();
}

;
// =====================================================================
// CENÁRIO: o desenho da ilha, com poucas peças e cor chapada. Cada tema
//    escolhe as cores (--s-*) e as peças que aparecem (--d-*: inline ou none).
//    No tabuleiro tudo vira silhueta de uma cor só (css/board.css).
// =====================================================================
const drawTimes = (n, draw) => Array.from({ length: n }, (_, k) => draw(k)).join('');
const piece = (name, svg) => `<g style="display:var(--d-${name})">${svg}</g>`;
/** Altura da rua: tudo fica em pé em cima dela. */
const GROUND = 566;

// ---- casarões ----
const HOUSES = [
  { x: 100, top: 446, w: 116, columns: 3, wall: 1 },
  { x: 216, top: 412, w: 88, columns: 2, wall: 2 },
  { x: 304, top: 474, w: 126, columns: 3, wall: 3 },
  { x: 430, top: 424, w: 112, columns: 3, wall: 4 },
  { x: 542, top: 468, w: 78, columns: 2, wall: 2 },
  { x: 620, top: 440, w: 100, columns: 2, wall: 1 },
];
const archway = (x, bottom, w, h, fill) =>
  `<path d="M${x} ${bottom}v${-h}a${w / 2} ${w / 2} 0 0 1 ${w} 0v${h}z" fill="var(--s-${fill})"/>`;
function drawHouse({ x, top, w, columns, wall }) {
  const pitch = w / columns,
    openings = (bottom, h, door) =>
      drawTimes(columns, (k) =>
        k === door
          ? archway(x + pitch * (k + 0.5) - 11, GROUND, 22, 32, 'door')
          : archway(x + pitch * (k + 0.5) - 9, bottom, 18, h, 'glass'),
      );
  return `<path d="M${x - 8} ${top}l16 -26h${w - 16}l16 26z" fill="var(--s-roof)"/>
    <path d="M${x} ${top}h${w}V${GROUND}h${-w}z" fill="var(--s-wall${wall})"/>
    ${GROUND - top > 110 ? openings(top + 50, 20) : ''}${openings(GROUND - 16, 20, columns - 2)}`;
}

// ---- praia, serra e jardim ----
const DUNES = `<path d="M0 520Q150 410 330 486T620 452Q720 436 800 490V566H0z" fill="var(--s-dune2)"/>
  <path d="M0 548Q180 486 380 540T800 520V566H0z" fill="var(--s-dune)"/>`;
/** Chapada das Mesas: paredões de topo reto, com um mandacaru na frente. */
const MESAS = `<path d="M0 566V470L30 396H214L258 566zM470 566L508 430H640L684 566z" fill="var(--s-rock)"/>
  <path d="M380 566V432M380 524H346V480M380 502H412V456" fill="none" stroke="var(--s-leaf)" stroke-width="20" stroke-linecap="round" stroke-linejoin="round"/>`;
const flower = (x, height, size, color) => `<path d="M${x} 566v${-height}" stroke="var(--s-leaf)" stroke-width="8"/>
  <g transform="translate(${x} ${GROUND - height}) scale(${size})">${drawTimes(
    5,
    (k) => `<circle cx="0" cy="-20" r="15" transform="rotate(${k * 72})" fill="var(--f${color})"/>`,
  )}<circle r="11" fill="var(--s-sun)"/></g>`;
const FLOWERS =
  flower(170, 74, 1.1, 2) +
  flower(270, 116, 1.5, 1) +
  flower(390, 84, 1.2, 4) +
  flower(510, 128, 1.6, 2) +
  flower(630, 82, 1.2, 1);
const guara = (x, y, size) => `<g transform="translate(${x} ${y}) scale(${size})" fill="var(--s-bird)">
  <path d="M-40 12C-14 13 12 14 28 5Q36 -2 48 -2L46 -8Q34 -8 26 -2C10 -9 -10 -6 -40 12z"/><path d="M-6 3C4 -22 26 -38 56 -38C42 -24 32 -8 18 5zM2 2C-8 -20 -30 -34 -60 -30C-42 -20 -32 -8 -18 7z"/></g>`;
const BIRDS = guara(300, 372, 1.2) + guara(440, 318, 0.9) + guara(520, 420, 0.7);

// ---- festa, porto e estádio ----
const speakerBox = (x, y, color) => `<path d="M${x} ${y}h92v92h-92z" fill="var(--f${color})"/>
  <circle cx="${x + 46}" cy="${y + 46}" r="32" fill="var(--s-ink)"/><circle cx="${x + 46}" cy="${y + 46}" r="11" fill="var(--f${color})"/>`;
/** Paredão de radiola. */
const SPEAKERS =
  drawTimes(5, (k) => speakerBox(170 + k * 92, 474, (k % 3) + 1)) +
  drawTimes(3, (k) => speakerBox(262 + k * 92, 382, ((k + 2) % 3) + 1));
/** Meia toalha de renda, como um sol nascendo. */
const DOILY = `<g fill="none" stroke="var(--s-lace)" stroke-width="6"><circle cx="400" cy="566" r="186"/><circle cx="400" cy="566" r="70"/>
  ${drawTimes(11, (k) => `<path transform="rotate(${-90 + k * 18} 400 566)" d="M400 488Q430 440 400 388Q370 440 400 488z"/>`)}</g>
  <g fill="var(--s-lace)">${drawTimes(11, (k) => `<circle transform="rotate(${-90 + k * 18} 400 566)" cx="400" cy="362" r="13"/>`)}</g>`;
const DOCKS = `<path d="M196 566L216 372M312 566L292 372M70 372H452M254 312L84 370M254 312L440 370M254 312V372M206 470H302" fill="none" stroke="var(--s-crane)" stroke-width="12"/>
  <path d="M400 372v74" stroke="var(--s-crane)" stroke-width="5"/>
  ${[
    [360, 446, 1],
    [440, 522, 2],
    [524, 522, 3],
    [608, 522, 1],
    [482, 478, 5],
    [566, 478, 2],
  ]
    .map(([x, y, color]) => `<path d="M${x} ${y}h80v40h-80z" fill="var(--f${color})"/>`)
    .join('')}`;
const floodlight = (x) =>
  `<path d="M${x} 480V300" stroke="var(--s-crane)" stroke-width="12"/><path d="M${x - 50} 244h100v62h-100z" fill="var(--s-sun)"/>`;
const STANDS = `${floodlight(110)}${floodlight(690)}<path d="M0 452Q400 396 800 452V566H0z" fill="var(--s-rock)"/>
  <path d="M304 566V462H496V566" fill="none" stroke="var(--s-foam)" stroke-width="9"/>`;

// ---- céu e barco ----
const SUN = '<circle cx="640" cy="330" r="96" fill="var(--s-sun)"/>';
const SAILBOAT = `<g style="transform:translateX(var(--boat,0px))"><path d="M652 622H788L764 652H676z" fill="var(--f2)"/>
  <path d="M722 498Q776 552 774 608H722zM710 520Q676 566 670 608H710z" fill="var(--s-trim)"/></g>`;

/** Recorte tremido, para as formas parecerem cortadas à mão. */
const HAND_CUT = `<filter id="tremido" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="1" seed="4"/><feDisplacementMap in="SourceGraphic" scale="5" xChannelSelector="R" yChannelSelector="G"/></filter>`;
/** Céu, chão e um desenho em cima da rua. */
const makeScene = (
  id,
  art,
  front = '',
) => `<symbol id="${id}" viewBox="0 0 800 800" preserveAspectRatio="xMidYMax slice">
  <rect y="-800" width="800" height="1700" fill="var(--s-sky)"/><g style="transform:translateY(var(--drop,0px));filter:var(--wobble)">${art}
  <rect x="-40" y="562" width="880" height="16" fill="var(--s-quay)"/><rect x="-40" y="577" width="880" height="330" fill="var(--s-sea)"/>${front}</g></symbol>`;

$('#art').innerHTML +=
  HAND_CUT +
  makeScene(
    'ilha',
    piece('sun', SUN) +
      piece('doily', DOILY) +
      piece('mesas', MESAS) +
      piece('dunes', DUNES) +
      piece('docks', DOCKS) +
      piece('stands', STANDS) +
      piece('speakers', SPEAKERS) +
      piece('houses', HOUSES.map(drawHouse).join('')) +
      piece('flowers', FLOWERS) +
      piece('birds', BIRDS),
    piece('boat', SAILBOAT),
  );

;
// =====================================================================
// CENAS DOS MAPAS ENGRAÇADOS: um desenho por mapa, com as cores do tema.
//    Mesmo quadro da ilha (scenery.js): rua em y = 566 e chão embaixo,
//    onde ficam o cofre e o último acontecimento. Na partida o desenho encolhe
//    e desce (--art e --drop, em css/board.css) para caber embaixo dos dados.
// =====================================================================
const OUTLINE = 'stroke="var(--s-ink)" stroke-width="3" stroke-linejoin="round"';
const block = (x, y, w, h, fill, extra = '') =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" ${OUTLINE} ${extra}/>`;
const lettering = (x, y, size, text, fill = 'var(--s-trim)') =>
  `<text x="${x}" y="${y}" font-size="${size}" text-anchor="middle" fill="${fill}" style="font-family:var(--font-title)">${text}</text>`;
/** Toldo listrado com a barra recortada. */
const awning = (x, y, w, stripes, a, b) => {
  const s = w / stripes;
  return `<g ${OUTLINE}>${drawTimes(stripes, (k) => `<path d="M${x + k * s} ${y}h${s}v44q${-s / 2} 22 ${-s} 0z" fill="${k % 2 ? b : a}"/>`)}</g>`;
};
const HEART = 'M0 30C-44 0 -34 -34 -12 -34Q0 -34 0 -20Q0 -34 12 -34C34 -34 44 0 0 30z';

const MOTEL = `${block(130, 326, 540, 240, 'var(--s-wall3)')}
  ${block(170, 270, 460, 66, 'var(--s-ink)', 'rx="8"')}${lettering(400, 318, 40, 'Motel Te Vi Lá', 'var(--f1)')}
  <path d="${HEART}" transform="translate(196 304) scale(.5)" fill="var(--f2)"/><path d="${HEART}" transform="translate(604 304) scale(.5)" fill="var(--f2)"/>
  ${awning(130, 340, 540, 12, 'var(--f2)', 'var(--s-trim)')}
  ${block(166, 418, 236, 122, 'var(--s-glass)')}
  <path d="M168 420h64q-6 70 -64 118zM400 420h-64q6 70 64 118z" fill="var(--f2)" ${OUTLINE}/>
  <path d="${HEART}" transform="translate(284 486) scale(1.1)" fill="var(--f1)" ${OUTLINE}/>
  ${block(446, 414, 104, 152, 'var(--s-ink)')}
  ${drawTimes(7, (k) => `<path d="M${453 + k * 14} 416q${k % 2 ? 7 : -7} 74 0 148" stroke="var(--f${(k % 2) + 1})" stroke-width="9" fill="none"/>`)}
  <circle cx="610" cy="462" r="36" fill="var(--s-trim)" ${OUTLINE}/>${lettering(610, 474, 32, '18+', 'var(--s-ink)')}
  <path d="M590 566v-46h44v46z" fill="#b98a57" ${OUTLINE}/><path d="M600 520q0 -16 12 -16t12 16" fill="none" ${OUTLINE}/>`;

const beer = (x, y) =>
  `<path d="M${x} ${y}v-34q0 -8 5 -12v-14h9v14q5 4 5 12v34z" fill="var(--s-roof)" ${OUTLINE}/><path d="M${x + 1} ${y - 26}h17v14h-17z" fill="var(--f1)"/>`;
const plasticTable = (x) => `${beer(x + 10, 508)}${beer(x + 52, 508)}
  <path d="M${x - 6} 508h96v10h-96zM${x + 6} 518l-8 48M${x + 78} 518l8 48" fill="var(--f1)" ${OUTLINE}/>
  <path d="M${x - 46} 470v96M${x - 46} 528h34v38M${x + 130} 470v96M${x + 130} 528h-34v38" fill="none" stroke="var(--f1)" stroke-width="9" stroke-linejoin="round"/>`;
const BOTECO = `${block(110, 336, 580, 230, 'var(--s-wall2)')}
  ${block(210, 268, 380, 70, 'var(--s-roof)', 'rx="6"')}${lettering(400, 322, 48, 'Boteco')}
  ${awning(110, 346, 580, 10, 'var(--f3)', 'var(--s-trim)')}
  ${block(286, 416, 228, 150, 'var(--s-door)')}
  <path d="M296 452h208M296 486h208" stroke="var(--s-trunk)" stroke-width="7"/>
  ${drawTimes(8, (k) => `<path d="M${304 + k * 25} 449v-17q0 -4 4 -6v-6h5v6q4 2 4 6v17z" fill="var(--f${(k % 3) + 1})"/>`)}
  ${block(276, 508, 248, 58, 'var(--s-trunk)')}
  ${block(548, 412, 116, 62, 'var(--s-ink)')}${lettering(606, 438, 19, 'Fiado só')}${lettering(606, 462, 19, 'amanhã')}
  ${plasticTable(150)}${plasticTable(566)}`;

const officeWindow = (col, row) => {
  const lit = (col * 7 + row * 5) % 4 === 0;
  return `<rect x="${258 + col * 50}" y="${306 + row * 42}" width="36" height="28" fill="${lit ? 'var(--f1)' : 'var(--s-glass)'}" stroke="var(--s-ink)" stroke-width="2"/>`;
};
const FIRMA = `${block(60, 430, 170, 136, 'var(--s-wall4)')}${block(570, 400, 180, 166, 'var(--s-wall1)')}
  ${drawTimes(6, (k) => `<rect x="${80 + (k % 3) * 48}" y="${450 + Math.floor(k / 3) * 44}" width="32" height="26" fill="var(--s-glass)"/><rect x="${590 + (k % 3) * 50}" y="${422 + Math.floor(k / 3) * 46}" width="34" height="28" fill="var(--s-glass)"/>`)}
  ${block(234, 286, 332, 280, 'var(--s-trim)')}
  ${block(270, 250, 260, 52, 'var(--s-door)')}${lettering(400, 291, 40, 'A Firma')}
  ${drawTimes(24, (k) => officeWindow(k % 6, Math.floor(k / 6)))}
  ${block(340, 482, 120, 84, 'var(--s-dune2)')}<path d="M400 482v84" ${OUTLINE}/>
  <path d="M360 516l8 -11l8 11zM424 509l8 11l8 -11z" fill="var(--s-ink)"/>
  <path d="M260 566v-30M260 536q-24 -6 -24 -30q22 2 24 30q4 -34 26 -34q0 28 -26 34" fill="var(--s-leaf)" ${OUTLINE}/>
  <path d="M500 566v-30M500 536q-24 -6 -24 -30q22 2 24 30q4 -34 26 -34q0 28 -26 34" fill="var(--s-leaf)" ${OUTLINE}/>`;

const skewer = (y) => `<path d="M512 ${y}h176" stroke="var(--s-ink)" stroke-width="4"/>
  ${drawTimes(4, (k) => `<rect x="${538 + k * 30}" y="${y - 11}" width="25" height="22" rx="7" fill="${k % 2 ? 'var(--f5)' : 'var(--s-roof)'}" stroke="var(--s-ink)" stroke-width="2"/>`)}`;
const CHURRASCO = `${block(96, 412, 250, 154, 'var(--s-wall2)')}
  <path d="M70 416L221 318L372 416z" fill="var(--s-roof)" ${OUTLINE}/>
  ${block(196, 470, 58, 96, 'var(--s-door)')}${block(122, 452, 50, 46, 'var(--s-glass)')}${block(280, 452, 50, 46, 'var(--s-glass)')}
  <path d="M356 440Q440 482 520 430" fill="none" ${OUTLINE}/>
  <path d="M384 455l40 11l-4 50l-36 -9zM440 466l42 -10l5 40l-42 9z" fill="var(--f3)" ${OUTLINE}/>
  <path d="M590 300q-30 -30 0 -58t0 -56M632 306q-26 -28 4 -54t-2 -52" fill="none" stroke="var(--s-halo)" stroke-width="13" stroke-linecap="round"/>
  <path d="M556 402l24 -92h56l24 92z" fill="var(--s-wall1)" ${OUTLINE}/>
  ${block(530, 400, 156, 166, 'var(--s-wall1)')}
  <path d="M530 432h156M530 536h156M582 402v30M634 402v30M556 536v30M608 536v30M660 536v30" stroke="var(--s-ink)" stroke-width="2"/>
  ${block(546, 440, 124, 90, 'var(--s-ink)')}<path d="M552 528q14 -34 24 -8q12 -34 24 -4q14 -30 24 2q14 -26 40 10z" fill="var(--f2)"/>
  ${skewer(458)}${skewer(486)}
  <path d="M396 528h104v9h-104zM408 537v29M488 537v29" fill="var(--s-trim)" ${OUTLINE}/><path d="M424 528q24 -30 48 0z" fill="var(--s-leaf)" ${OUTLINE}/>`;

/** O prédio com letreiro no alto encolhe mais, para o botão de rolar não tampar o nome. */
const mapScene = (id, art, scale = '--art') =>
  makeScene(
    id,
    `<g style="transform:scale(var(${scale},1));transform-origin:400px 566px"><circle cx="400" cy="420" r="300" fill="var(--s-halo)"/>${art}</g>`,
  );
$('#art').innerHTML +=
  mapScene('cena-sexy', MOTEL, '--art-tall') +
  mapScene('cena-boteco', BOTECO, '--art-tall') +
  mapScene('cena-firma', FIRMA) +
  mapScene('cena-churrasco', CHURRASCO);

;
// =====================================================================
// PERSONAGENS: a figura de cada jogador no peão, no painel e nas cidades.
//    O fundo é a cor do jogador (--c); a figura é desenhada em 40 x 40.
// =====================================================================
const INK = '#1d1830';
const eyes = (y, gap, r = 3) =>
  [-gap, gap].map((dx) => `<circle cx="${20 + dx}" cy="${y}" r="${r}" fill="${INK}"/>`).join('');
/** Contorno branco para a figura aparecer sobre qualquer cor de jogador. */
const outlined = (paths) =>
  `<g stroke="#fff" stroke-width="3" stroke-linejoin="round" paint-order="stroke">${paths}</g>`;

const AVATARS = {
  cara: {
    name: 'Carinha',
    art: `<circle cx="13.5" cy="17" r="5.6" fill="#fff"/><circle cx="26.5" cy="17" r="5.6" fill="#fff"/><circle cx="14.6" cy="17.8" r="2.9" fill="${INK}"/><circle cx="25.4" cy="17.8" r="2.9" fill="${INK}"/><path d="M13 27q7 6 14 0" stroke="${INK}" stroke-width="2.6" stroke-linecap="round" fill="none"/>`,
  },
  boi: {
    name: 'Boi',
    art: `<path d="M13 14C6 14 4 9 6 4C9 9 13 10 17 11zM27 14C34 14 36 9 34 4C31 9 27 10 23 11z" fill="#fff4d6" stroke="${INK}" stroke-width="1.4"/><path d="M10 14L4 18L11 20zM30 14L36 18L29 20z" fill="${INK}"/><path d="M11 12Q20 7 29 12L27 29Q20 37 13 29z" fill="${INK}"/><ellipse cx="20" cy="29" rx="7" ry="5" fill="#f3a8b6"/><circle cx="17.5" cy="29" r="1.3" fill="${INK}"/><circle cx="22.5" cy="29" r="1.3" fill="${INK}"/><circle cx="15.5" cy="20" r="2" fill="#fff"/><circle cx="24.5" cy="20" r="2" fill="#fff"/><path d="M20 10.5l1.5 3l3.300 .4l-2.400 2.200l.6 3.200l-3 -1.600l-3 1.600l.6 -3.200l-2.400 -2.200l3.300 -.4z" fill="#ffc93c"/>`,
  },
  guara: {
    name: 'Guará',
    art:
      outlined(
        '<path d="M4 27C9 15 20 14 25 20C26 28 17 32 4 27z" fill="#e8344e"/><path d="M22 23C30 20 21 12 25 7C27 4 32 5 32 9C31 13 28 12 29 17C30 23 27 27 22 27z" fill="#e8344e"/>',
      ) +
      `<path d="M31 6Q38 9 36.500 19Q34 12 29.500 11z" fill="${INK}"/><path d="M4 27C8 20 14 18 19 21C16 27 11 29 4 27z" fill="#a3162f"/><path d="M14 29.500V37M19 29V37" stroke="#a3162f" stroke-width="2"/><circle cx="28.800" cy="8" r="1.300" fill="${INK}"/>`,
  },
  caranguejo: {
    name: 'Caranguejo',
    art:
      outlined(
        '<path d="M9 21C3 18 3 10 8 7L10 12L14 9C15 15 13 19 11 21zM31 21C37 18 37 10 32 7L30 12L26 9C25 15 27 19 29 21zM8 25L4 27M9 29L5 32M32 25L36 27M31 29L35 32" fill="#f0622d"/><ellipse cx="20" cy="25" rx="12" ry="8.500" fill="#f0622d"/>',
      ) +
      `<path d="M8 25L4 27M9 29L5 32M32 25L36 27M31 29L35 32" stroke="#c8431a" stroke-width="2.200" stroke-linecap="round"/><circle cx="15.500" cy="21" r="3.600" fill="#fff"/><circle cx="24.500" cy="21" r="3.600" fill="#fff"/>${eyes(21.5, 4.5, 1.8)}<path d="M16 28q4 3 8 0" stroke="${INK}" stroke-width="2" stroke-linecap="round" fill="none"/>`,
  },
  barco: {
    name: 'Barco',
    art: outlined(
      '<path d="M18.500 6V26H7Q9 14 18.500 6z" fill="#fff"/><path d="M21.500 9Q31 16 32 26H21.500z" fill="#ffc93c"/><path d="M5 28H35L30 35H10z" fill="#7a2f1d"/>',
    ),
  },
  radiola: {
    name: 'Radiola',
    art:
      outlined(`<rect x="9" y="5" width="22" height="30" rx="3" fill="${INK}"/>`) +
      `<circle cx="20" cy="24.500" r="7.500" fill="#ffc93c"/><circle cx="20" cy="24.500" r="4.600" fill="${INK}"/><circle cx="20" cy="24.500" r="1.800" fill="#fff"/><circle cx="20" cy="12" r="3.600" fill="#34c06b"/><circle cx="20" cy="12" r="1.400" fill="${INK}"/><circle cx="13" cy="9" r="1.500" fill="#ff5a4f"/><circle cx="27" cy="9" r="1.500" fill="#ff5a4f"/>`,
  },
  palmeira: {
    name: 'Palmeira',
    art: outlined(
      '<path d="M18.500 35Q21 25 19 16H22Q24 26 23 35z" fill="#8a5a34"/><path d="M20.500 16C13 9 6 12 5 20C10 15 15 15 20.500 16C13 17 10 23 12 28C14 22 17 19 20.500 16C27 17 31 22 29 28C27 22 24 19 20.500 16C26 14 31 15 36 20C35 12 28 9 20.500 16C20 10 15 6 11 7C16 9 18 12 20.500 16C21 10 26 6 30 7C25 9 23 12 20.500 16z" fill="#1c8a4f"/>',
    ),
  },
  flor: {
    name: 'Flor',
    art: `${[0, 72, 144, 216, 288].map((a) => `<path transform="rotate(${a} 20 20)" d="M20 20C10 14 11 3 20 3C29 3 30 14 20 20z" fill="#fff" stroke="#f3a8c4" stroke-width="1.400"/>`).join('')}<circle cx="20" cy="20" r="5.500" fill="#ffc93c"/>${eyes(19, 2, 1)}<path d="M18 21.500q2 1.800 4 0" stroke="${INK}" stroke-width="1.200" fill="none" stroke-linecap="round"/>`,
  },
  gato: {
    name: 'Gato',
    art: `<path d="M8 16L9 4L17 10H23L31 4L32 16Q35 33 20 34Q5 33 8 16z" fill="#fff" stroke="${INK}" stroke-width="1.600" stroke-linejoin="round"/><path d="M11 8.500L15 11.500L11 14zM29 8.500L25 11.500L29 14z" fill="#f3a8b6"/><path d="M24 10H23L31 4L32 16Q27 18 24 10z" fill="#ff9f45"/>${eyes(20, 5.5, 2.4)}<path d="M18.500 24h3L20 26z" fill="#e2557a"/><path d="M20 26q-3 4 -5 1M20 26q3 4 5 1M5 22l7 1.500M35 22l-7 1.500" stroke="${INK}" stroke-width="1.400" fill="none" stroke-linecap="round"/>`,
  },
  bola: {
    name: 'Bola',
    art: `<circle cx="20" cy="20" r="14.500" fill="#fff" stroke="${INK}" stroke-width="1.600"/><path d="M20 14l6 4.400l-2.300 7h-7.400l-2.300 -7zM20 5.500l4 2.600l-4 2.900l-4 -2.900zM33.800 16l-.300 4.800l-4.600 -1.300l-.200 -4.700zM6.200 16l.300 4.800l4.600 -1.300l.200 -4.700zM28.500 31.800l-4.400 1.900l-.600 -4.700l4 -2.600zM11.500 31.800l4.400 1.900l.600 -4.700l-4 -2.600z" fill="${INK}"/>`,
  },
  coroa: {
    name: 'Coroa',
    art:
      outlined('<path d="M6 13L13 20L20 8L27 20L34 13L31 32H9z" fill="#ffc93c"/>') +
      '<path d="M9.500 28H30.500" stroke="#c98500" stroke-width="2.600"/><circle cx="20" cy="22.500" r="2.800" fill="#e23b4e"/><circle cx="13" cy="24" r="1.900" fill="#2f80d8"/><circle cx="27" cy="24" r="1.900" fill="#2f80d8"/>',
  },
  chapeu: {
    name: 'Vaqueiro',
    art:
      outlined(
        '<path d="M10 23C10 9 15 7 20 10C25 7 30 9 30 23z" fill="#a4632f"/><path d="M3 21C10 27 30 27 37 21C37 31 29 33 20 33C11 33 3 31 3 21z" fill="#7d4520"/>',
      ) + '<path d="M10.300 20.500C15 24 25 24 29.700 20.500" stroke="#ffc93c" stroke-width="2.600" fill="none"/>',
  },
};
const AVATAR_KEYS = Object.keys(AVATARS);
const safeAvatar = (key) => (Object.hasOwn(AVATARS, key) ? key : AVATAR_KEYS[0]);

$('#art').innerHTML += AVATAR_KEYS.map(
  (key) =>
    `<symbol id="av-${key}" viewBox="0 0 40 40"><circle cx="20" cy="20" r="20" fill="var(--c)"/><path d="M1.500 26A20 20 0 0 0 38.500 26A21 21 0 0 1 1.500 26z" fill="#000" opacity=".2"/>${AVATARS[key].art}</symbol>`,
).join('');

const avatarArt = (key) => `<svg viewBox="0 0 40 40" aria-hidden="true"><use href="#av-${safeAvatar(key)}"/></svg>`;
/** Figura do jogador. Aceita um jogador da partida ou só { color, av }. */
const avatar = ({ color, av }, size) =>
  `<span class="av" style="--c:${color}${size ? `;--av:${size}px` : ''}">${avatarArt(av)}</span>`;

/** Cada um fica com a figura que escolheu; quem não escolheu ganha uma que ninguém usa. */
function dealAvatars(players) {
  const free = new Set(AVATAR_KEYS);
  for (const p of players) if (p.av) free.delete(p.av);
  const spare = shuffle([...free]);
  return players.map((p) => ({ ...p, av: p.av ? safeAvatar(p.av) : spare.pop() || AVATAR_KEYS[0] }));
}
/** Botões para escolher a figura. */
const avatarPicker = (chosen, color) =>
  AVATAR_KEYS.map(
    (key) =>
      `<button data-a="pickAvatar" data-v="${key}" class="${key === chosen ? 'on' : ''}" aria-pressed="${key === chosen}" aria-label="${AVATARS[key].name}" title="${AVATARS[key].name}">${avatar({ color, av: key }, 38)}</button>`,
  ).join('');

;
// =====================================================================
// TEMAS: a lista que aparece no menu. As cores e a paisagem de cada um
//    ficam em css/themes.css, na regra [data-skin='...'].
// =====================================================================
const SKIN_GROUPS = [
  {
    name: 'Meio limpo, sem desenho',
    skins: [
      ['papel', 'Papel', 'Branco e azul, bem claro'],
      ['rosinha', 'Rosinha', 'Rosa clarinho'],
      ['grafite', 'Grafite', 'Escuro com verde'],
      ['mesa', 'Mesa de jogo', 'Feltro verde liso'],
    ],
  },
  {
    name: 'Da ilha',
    skins: [
      ['azulejo', 'Azulejo', 'Casarões e azul de azulejo'],
      ['praia', 'Praia', 'Dunas dos Lençóis'],
      ['reggae', 'Reggae', 'Paredão de radiola'],
      ['boi', 'Bumba-boi', 'Vinho e dourado'],
      ['dark', 'Noite', 'Lua cheia e janelas acesas'],
      ['classic', 'Clássico', 'Verde de mesa de jogo'],
    ],
  },
  {
    name: 'Delicados',
    skins: [
      ['guara', 'Guarás', 'Guarás no pôr do sol'],
      ['renda', 'Renda', 'Renda de bilro em lilás'],
      ['flores', 'Buganvília', 'Flores no jardim'],
    ],
  },
  {
    name: 'Marcantes',
    skins: [
      ['couro', 'Vaqueiro', 'Chapada das Mesas e mandacaru'],
      ['porto', 'Porto', 'Guindaste e contêineres'],
      ['estadio', 'Estádio', 'Noite de clássico'],
    ],
  },
];
/** Letra do título de cada tema, baixada só quando ele aparece. Quem não está aqui usa a Shrikhand do index.html. */
const SKIN_FONTS = {
  guara: 'Pacifico',
  renda: 'Berkshire+Swash',
  flores: 'Oleo+Script+Swash+Caps:wght@700',
  couro: 'Rye',
  porto: 'Black+Ops+One',
  estadio: 'Alfa+Slab+One',
};
const loadedFonts = new Set();
function loadSkinFonts(keys) {
  const fonts = keys.map((key) => SKIN_FONTS[key]).filter((font) => font && !loadedFonts.has(font));
  if (!fonts.length) return;
  fonts.forEach((font) => loadedFonts.add(font));
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = `https://fonts.googleapis.com/css2?${fonts.map((font) => `family=${font}`).join('&')}&display=swap`;
  document.head.append(link);
}
const SKINS = SKIN_GROUPS.flatMap((group) => group.skins);
const DEFAULT_SKIN = SKINS.find(([key]) => key === 'azulejo');
const currentSkin = () => SKINS.find(([key]) => key === document.documentElement.dataset.skin) || DEFAULT_SKIN;

function applySkin(key) {
  if (!SKINS.some(([k]) => k === key)) key = DEFAULT_SKIN[0];
  document.documentElement.dataset.skin = key;
  loadSkinFonts([key]);
  store.set(KEY_SKIN, key);
  $('#r-skin').value = key;
}
/** Miniatura de verdade: o cartão usa as cores e a paisagem do próprio tema. */
const skinCard = ([key, name, about], chosen) =>
  `<button class="skin ${key === chosen ? 'on' : ''}" data-a="setSkin" data-v="${key}" aria-pressed="${key === chosen}">
    <span class="mini" data-skin="${key}"><svg class="scene" aria-hidden="true"><use href="#ilha"/></svg><span class="f">${name}</span></span>
    <b>${name}</b><small>${about}</small></button>`;
function skinModal() {
  const [chosen] = currentSkin();
  loadSkinFonts(SKINS.map(([key]) => key));
  openModal(
    `<h3>Escolha o visual</h3>${SKIN_GROUPS.map(
      (group) =>
        `<section><h4 class="lbl">${group.name}</h4><div class="skins">${group.skins.map((s) => skinCard(s, chosen)).join('')}</div></section>`,
    ).join('')}<button class="btn gold" data-a="close">Pronto</button>`,
    { kind: 'skins' },
  );
}
$('#r-skin').innerHTML = SKIN_GROUPS.map(
  (group) =>
    `<optgroup label="${group.name}">${group.skins.map(([key, name]) => `<option value="${key}">${name}</option>`).join('')}</optgroup>`,
).join('');

;
// =====================================================================
// MODO LEVE: TV e celular fraco não aguentam redesenhar a mesa a cada
//    passo do peão. Aqui a tela muda menos vezes, sem animação e com os
//    dados de frente. As regras e o que aparece são os mesmos.
// =====================================================================
/** De quanto em quanto tempo o convidado olha a mesa. Quem demora para desenhar olha menos vezes. */
const LIGHT_PACE_MS = 350,
  SLOWEST_PACE_MS = 2000,
  REST_PER_RENDER = 4;
/** Se desenhar a mesa leva mais que isso, em média, o aparelho é fraco. */
const HEAVY_RENDER_MS = 40;
const RENDER_SAMPLES = 8;
let lightMode = false,
  lastRenderMs = 0,
  renderTimes = [],
  nextLook = null;

function goLight() {
  lightMode = true;
  document.documentElement.classList.add('light');
}
function noteRenderTime(ms) {
  lastRenderMs = ms;
  if (lightMode) return;
  renderTimes.push(ms);
  if (renderTimes.length < RENDER_SAMPLES) return;
  const average = renderTimes.reduce((sum, t) => sum + t, 0) / RENDER_SAMPLES;
  renderTimes = [];
  if (average > HEAVY_RENDER_MS) goLight();
}
/** O convidado acompanha a mesa. No modo leve, pula direto para o estado mais novo. */
function followTable() {
  if (!lightMode || !NET.started) return netClientPeers();
  const pace = Math.min(SLOWEST_PACE_MS, Math.max(LIGHT_PACE_MS, lastRenderMs * REST_PER_RENDER));
  nextLook ??= setTimeout(() => {
    nextLook = null;
    netClientPeers();
  }, pace);
}

;
// =====================================================================
// LOG E AVISOS
// =====================================================================
function log(h) {
  game.log.unshift(localize(h));
  if (game.log.length > 40) game.log.pop();
}
/** Um aviso por vez: o que passou fica no histórico. */
const MAX_TOASTS = 1;
function ltoast(h, p) {
  toast(h, p, 1);
}
function toast(h, p, local) {
  h = localize(h);
  if (!local && NET.role === 'host') netFx({ k: 't', h, p: p ? p.id : -1 });
  const box = $('#toasts');
  while (box.children.length >= MAX_TOASTS) box.firstChild.remove();
  const d = document.createElement('div');
  d.className = 'toast';
  d.innerHTML = (p ? `${avatar(p)}` : '') + `<span>${h}</span>`;
  box.appendChild(d);
  setTimeout(() => d.classList.add('out'), 2600);
  setTimeout(() => d.remove(), 2950);
}

const HOUSE_ICON =
  '<svg class="hs" viewBox="0 0 12 12" aria-hidden="true"><path d="M6 1.2L11 5.6V11H1V5.6Z" fill="#18a957" stroke="#fff" stroke-width="1.3" stroke-linejoin="round"/><path d="M4.8 11V8h2.4v3" fill="#0e7a3d"/></svg>';
const HOTEL_ICON =
  '<svg class="ht" viewBox="0 0 20 14" aria-hidden="true"><path d="M1 13V5L10 1L19 5V13Z" fill="#e0263a" stroke="#fff" stroke-width="1.3" stroke-linejoin="round"/><path d="M4.5 7.2h2.2M8.9 7.2h2.2M13.3 7.2h2.2M4.5 10.2h2.2M13.3 10.2h2.2" stroke="#fff" stroke-width="1.5"/><path d="M8.9 13v-3h2.2v3" fill="#fff"/></svg>';
const tileColor = (i) => (TILES[i].k === 'prop' ? GROUPS[TILES[i].g].c : TILES[i].k === 'air' ? '#475569' : '#0284c7');
/** Some com avisos e confetes que ainda estiverem na tela. */
function clearEffects() {
  for (const id of ['#burst', '#fly', '#toasts']) $(id).innerHTML = '';
}
function burst(title, sub, color, conf) {
  title = localize(title);
  sub = localize(sub);
  if (NET.role === 'host') netFx({ k: 'b', t: title, s: sub, c: color, f: conf ? 1 : 0 });
  const b = $('#burst');
  b.innerHTML = '';
  const d = document.createElement('div');
  d.className = 'bx';
  d.style.setProperty('--bc', color);
  d.innerHTML = `<b>${title.replaceAll('-', '\u2011')}</b>${sub ? `<small>${sub}</small>` : ''}`;
  b.appendChild(d);
  if (conf && !lightMode)
    for (let k = 0; k < 28; k++) {
      const c = document.createElement('i');
      c.className = 'cf';
      const a = Math.random() * Math.PI * 2,
        r = 90 + Math.random() * 140;
      c.style.cssText = `--c:${PLAYER_COLORS[k % 6]};--x:${Math.round(Math.cos(a) * r)}px;--y:${Math.round(Math.sin(a) * r + 70)}px;--r:${randomInt(720) - 360}deg`;
      b.appendChild(c);
    }
  clearTimeout(burstTimer);
  burstTimer = setTimeout(() => {
    b.innerHTML = '';
  }, 1800);
}
const statsOf = (pid) => (game.stats[pid] = game.stats[pid] || { rp: 0, rr: 0, buy: 0, build: 0, jail: 0 });
function checkSet(pid, i) {
  const t = TILES[i];
  if (t.k === 'prop' && ownsSet(pid, t.g)) {
    const p = game.players[pid];
    toast(`${escapeHtml(p.name)} fechou o conjunto ${GROUPS[t.g].n}!`, p);
    burst(`Conjunto ${GROUPS[t.g].n}!`, `${escapeHtml(p.name)} pode construir`, GROUPS[t.g].c, true);
    if (game.cfg.trio && closedSets(pid) === SETS_TO_WIN - 1)
      toast(`Cuidado: falta 1 conjunto para ${escapeHtml(p.name)} levar o jogo!`, p);
    playSound('win');
  }
}

;
// =====================================================================
// RENDERIZAÇÃO
// =====================================================================
const DIE_PIPS = { 1: [4], 2: [2, 6], 3: [2, 4, 6], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
const FACE_ROTATION = { 1: [0, 0], 6: [0, 180], 3: [0, -90], 4: [0, 90], 2: [-90, 0], 5: [90, 0] };
const FACE_POSITION = {
  1: 'translateZ(H)',
  6: 'rotateY(180deg) translateZ(H)',
  3: 'rotateY(90deg) translateZ(H)',
  4: 'rotateY(-90deg) translateZ(H)',
  2: 'rotateX(90deg) translateZ(H)',
  5: 'rotateX(-90deg) translateZ(H)',
};
let cubeSpin = [0, 0],
  shownDice = '';
function buildCubes() {
  for (const id of ['d1', 'd2']) {
    const c = $('#' + id);
    c.innerHTML = [1, 2, 3, 4, 5, 6]
      .map(
        (v) =>
          `<div class="die" style="transform:${FACE_POSITION[v].replace('H', 'calc(var(--d)/2)')}">${dieHTML(v)}</div>`,
      )
      .join('');
  }
}
function rotateDie(k, v, anim) {
  const c = $('#d' + (k + 1)),
    [x, y] = FACE_ROTATION[v];
  c.dataset.v = v;
  c.style.transition = anim ? 'transform .75s cubic-bezier(.15,.85,.25,1)' : 'none';
  c.style.transform = `rotateX(${x - 18 + cubeSpin[k] * 360}deg) rotateY(${y + 22 + cubeSpin[k] * 720}deg)`;
}
const dieHTML = (v) =>
  Array.from({ length: 9 }, (_, k) => `<i class="${DIE_PIPS[v].includes(k) ? 'pp' : ''}"></i>`).join('');
function gridPos(i) {
  const L = boardSize / 4,
    E = L + 1; // lado do tabuleiro (10 ou 12) e última linha/coluna
  if (i <= L) return { r: E, c: E - i, s: i % L ? 'b' : 'k' };
  if (i <= 2 * L) return { r: 2 * L + 1 - i, c: 1, s: i === 2 * L ? 'k' : 'l' };
  if (i <= 3 * L) return { r: 1, c: i - 2 * L + 1, s: i === 3 * L ? 'k' : 't' };
  return { r: i - 3 * L + 1, c: E, s: 'r' };
}
let tileEls = [];
const VOWEL = '[aeiouáéíóúâêôãõà]',
  ONSET = `(?:[bcdfgptv][rl]|[cln]h|[gq]u|[b-df-hj-np-tv-zç])${VOWEL}`,
  SYLLABLE_END = new RegExp(`${VOWEL}(?:[lmnrsz](?!h))?(?=${ONSET})`, 'gi');
/** Marca onde uma palavra comprida pode quebrar, para caber numa casa estreita. */
const softBreaks = (name) =>
  name.replace(/\p{L}{7,}/gu, (word) =>
    word.replace(SYLLABLE_END, (end, at) => (at + end.length > 1 ? end + '\u00AD' : end)),
  );
function buildBoard() {
  const b = $('#board');
  b.dataset.map = game.cfg.map;
  $('#center .scene').innerHTML = `<use href="#${currentMap().scene}"/>`;
  $('#btn-mine-label').textContent = localize('Cidades');
  b.querySelectorAll('.tile').forEach((e) => e.remove());
  tileEls = [];
  TILES.forEach((t, i) => {
    const g = gridPos(i),
      el = document.createElement('button');
    el.className = 'tile ' + g.s;
    el.style.gridRow = g.r;
    el.style.gridColumn = g.c;
    el.dataset.a = 'tile';
    el.dataset.i = i;
    el.setAttribute('aria-label', t.n);
    const nm = escapeHtml(softBreaks(t.s || t.n)),
      sm = (t.s || t.n).split(' ').some((w) => w.length > 8) ? ' sm' : '';
    if (g.s === 'k') {
      el.classList.add('corner');
      const sub = { go: '+R$200', jail: 'visitas', free: '', gojail: '' }[t.k];
      const col = { go: '#22c55e', jail: 'var(--tink)', free: '#f59e0b', gojail: '#4f7bff' }[t.k];
      el.innerHTML = `<span class="ti" style="--ic:${col}">${ICON[t.k]}</span><span class="nm">${nm}</span><span class="sub" ${t.k === 'free' ? 'id="potTile"' : ''}>${sub}</span>`;
    } else if (t.k === 'prop') {
      el.innerHTML = `<div class="band" style="--g:${GROUPS[t.g].c}"></div><div class="tb"><span class="nm${sm}">${nm}</span><span class="pr"></span></div>`;
    } else {
      let ic = '';
      if (t.k === 'chance') ic = `<span class="ti" style="--ic:#1f8fd6">${ICON.wave}</span>`;
      else if (t.k === 'chest') ic = `<span class="ti" style="--ic:#e0457b">${ICON.flag}</span>`;
      else if (t.k === 'tax')
        ic = `<span class="ti" style="--ic:#c2410c">${t.a >= 200 ? '<span class="tbig" style="--ic:#c2410c;width:100%;height:100%;font-size:1.7cqw">IR</span>' : ICON.gem}</span>`;
      else if (t.k === 'air') ic = `<span class="ti" style="--ic:var(--tmut)">${ICON[t.ic || 'air']}</span>`;
      else if (t.k === 'util')
        ic = `<span class="ti" style="--ic:${{ bolt: '#eab308', star: '#e0457b', ship: '#1f8fd6' }[t.ic] || '#0ea5e9'}">${ICON[t.ic]}</span>`;
      el.innerHTML = `<div class="tb">${ic}<span class="nm${sm}">${nm}</span>${isOwn(i) ? '<span class="pr"></span>' : t.k === 'tax' ? `<span class="pr">-${shortMoney(t.a)}</span>` : ''}</div>`;
    }
    b.insertBefore(el, $('#tok'));
    tileEls[i] = el;
  });
}
function renderTiles() {
  for (const i of OWNABLE) {
    const el = tileEls[i],
      P = game.props[i],
      o = P.o != null ? game.players[P.o] : null,
      t = TILES[i];
    el.classList.toggle('own', !!o);
    el.classList.toggle('mort', P.m);
    const color = o ? o.color : '';
    if (el.dataset.color !== color) {
      el.dataset.color = color;
      el.style.setProperty('--oc', color || 'transparent');
      el.style.setProperty('--tint', color ? color + '3d' : 'transparent'); // 24% da cor
    }
    let txt = shortMoney(t.p);
    if (o) txt = P.m ? 'HIP' : t.k === 'util' ? (countKind(o.id, 'util') === 2 ? '10×' : '4×') : shortMoney(rentOf(i));
    const tag = (o ? `<i class="mk">${avatarArt(o.av)}</i>` : '') + `<span>${txt}</span>`;
    if (el.dataset.tag !== tag) el.querySelector('.pr').innerHTML = el.dataset.tag = tag;
    if (t.k === 'prop') {
      const h = P.h;
      setHTML(el.querySelector('.band'), h === 5 ? HOTEL_ICON : HOUSE_ICON.repeat(h));
    }
  }
  tileEls.forEach((el, i) => el.classList.toggle('hl', i === game.land));
  const pt = $('#potTile');
  if (pt) pt.textContent = game.cfg.pot && game.pot > 0 ? shortMoney(game.pot) : '';
}
const TOKEN_OFFSETS = {
  8: [
    [-0.7, -0.62],
    [0, -0.62],
    [0.7, -0.62],
    [-0.7, 0],
    [0.7, 0],
    [-0.7, 0.62],
    [0, 0.62],
    [0.7, 0.62],
  ],
  7: [
    [-0.7, -0.62],
    [0, -0.62],
    [0.7, -0.62],
    [0, 0],
    [-0.7, 0.62],
    [0, 0.62],
    [0.7, 0.62],
  ],
  1: [[0, 0]],
  2: [
    [-0.55, 0],
    [0.55, 0],
  ],
  3: [
    [-0.55, -0.45],
    [0.55, -0.45],
    [0, 0.5],
  ],
  4: [
    [-0.55, -0.5],
    [0.55, -0.5],
    [-0.55, 0.5],
    [0.55, 0.5],
  ],
  5: [
    [-0.6, -0.55],
    [0.6, -0.55],
    [0, 0],
    [-0.6, 0.55],
    [0.6, 0.55],
  ],
  6: [
    [-0.6, -0.6],
    [0.6, -0.6],
    [-0.6, 0],
    [0.6, 0],
    [-0.6, 0.6],
    [0.6, 0.6],
  ],
};
function renderTokens() {
  if (!game) return;
  const board = $('#board'),
    wrap = $('#tok'),
    bw = board.clientWidth;
  if (!bw) return;
  const size = bw * 0.036,
    by = {};
  for (const p of activePlayers()) (by[p.pos] = by[p.pos] || []).push(p);
  for (const p of game.players) {
    let el = wrap.querySelector(`[data-p="${p.id}"]`);
    if (!el) {
      el = document.createElement('div');
      el.className = 'tk';
      el.dataset.p = p.id;
      el.innerHTML = `<b><i>${avatarArt(p.av)}</i></b>`;
      el.style.setProperty('--c', p.color);
    }
    if (p.bk) {
      el.hidden = true;
      continue;
    }
    el.hidden = false;
    const te = tileEls[p.pos],
      list = by[p.pos],
      k = list.indexOf(p),
      n = list.length,
      side = gridPos(p.pos).s;
    const x0 = te.offsetLeft,
      y0 = te.offsetTop,
      w = te.offsetWidth,
      h = te.offsetHeight;
    let cx, cy;
    if (side === 'k') {
      const o = TOKEN_OFFSETS[Math.min(n, 8)][Math.min(k, 7)];
      const a =
        p.pos === jailPos() && p.jail
          ? [0.5, 0.36]
          : {
              [0]: [0.24, 0.22],
              [jailPos()]: [0.76, 0.22],
              [vacationPos()]: [0.76, 0.78],
              [goToJailPos()]: [0.24, 0.78],
            }[p.pos];
      cx = x0 + w * a[0] + o[0] * size * 0.8;
      cy = y0 + h * a[1] + o[1] * size * 0.8;
    } else {
      const row = Math.floor(k / 2),
        rc = Math.min(2, n - row * 2),
        al = ((k % 2) - (rc - 1) / 2) * size * 0.95,
        inw = row * size * 0.9;
      if (side === 'b') {
        cx = x0 + w / 2 + al;
        cy = y0 + h * 0.115 - inw;
      } else if (side === 't') {
        cx = x0 + w / 2 + al;
        cy = y0 + h * 0.885 + inw;
      } else if (side === 'l') {
        cx = x0 + w * 0.885 + inw;
        cy = y0 + h / 2 + al;
      } else {
        cx = x0 + w * 0.115 - inw;
        cy = y0 + h / 2 + al;
      }
    }
    const x = cx - size / 2,
      y = cy - size / 2;
    el.style.transform = `translate(${x}px,${y}px)`;
    if (!el.isConnected) wrap.appendChild(el); // nasce já na casa, sem deslizar do canto
    el.classList.toggle('me', p === currentPlayer() && game.phase !== 'over');
  }
}
const OX_ICON =
  '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M3 5c1.5 2.5 3.5 3.5 5.5 3.5h7C17.5 8.5 19.5 7.5 21 5c.4 2.8-.6 5-3 6v4.5c0 2.5-2.7 4.5-6 4.5s-6-2-6-4.5V11C3.6 10 2.6 7.8 3 5zm6.3 7.2a1.2 1.2 0 100 2.4 1.2 1.2 0 000-2.4zm5.4 0a1.2 1.2 0 100 2.4 1.2 1.2 0 000-2.4z"/></svg>';
/** Quem aparece no terceiro dado. Sem ícone próprio, vai o boi. */
const GUIDE_ICONS = {
  br: '<svg viewBox="0 0 24 24" fill="currentColor"><ellipse cx="5.5" cy="11" rx="2.2" ry="3"/><ellipse cx="9.5" cy="6.5" rx="2.2" ry="3"/><ellipse cx="14.5" cy="6.5" rx="2.2" ry="3"/><ellipse cx="18.5" cy="11" rx="2.2" ry="3"/><path d="M12 11.500c3 0 6 4 6 6.500s-2.500 3-6 2.500c-3.500.5-6 0-6-2.500s3-6.500 6-6.500z"/></svg>',
  sexy: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 21C1 13 3.500 4 8.500 4 11 4 12 6.500 12 7c0-.5 1-3 3.500-3C20.500 4 23 13 12 21z"/></svg>',
  boteco:
    '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M3 17h18v2.500H3zM4 15.500a8 8 0 0116 0zM10.800 4.500h2.400v3h-2.400z"/></svg>',
  firma:
    '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8.500 3h7l-1.500 4.500L17 17l-5 5-5-5 3-9.500z"/></svg>',
  churrasco:
    '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M11 2h2v20h-2z"/><rect x="6.500" y="4.500" width="11" height="4.500" rx="2"/><rect x="6.500" y="10" width="11" height="4.500" rx="2"/><rect x="6.500" y="15.500" width="11" height="4" rx="2"/></svg>',
};
function renderBoi() {
  const w = $('#w3');
  if (!w) return;
  w.hidden = !game.cfg.boi;
  if (!game.cfg.boi) return;
  const v = game.boi || 0;
  w.classList.toggle('money', v === 6);
  w.classList.toggle('idle', !v);
  const guide = GUIDE_ICONS[game.cfg.map] || OX_ICON;
  setHTML(w, !v ? guide : v <= 3 ? '+' + v : v === 6 ? 'R$50' : guide);
  w.title = !v
    ? `Dado do ${currentMap().words.guide}`
    : v <= 3
      ? `Anda +${v}`
      : v === 6
        ? 'Ganha R$ 50'
        : `O ${currentMap().words.guide} leva até a próxima propriedade à venda`;
}
function renderDice(anim) {
  renderBoi();
  const k = game.dice.join();
  if (k === shownDice && !anim) return;
  shownDice = k;
  if (anim) {
    cubeSpin[0] += 2;
    cubeSpin[1] += 3;
  }
  rotateDie(0, game.dice[0], anim);
  rotateDie(1, game.dice[1], anim);
}
function renderCenter() {
  renderDice();
  setHTML($('#cpot'), game.cfg.pot && game.pot > 0 ? `${currentMap().pot} <b>${formatMoney(game.pot)}</b>` : '');
  renderStory();
  setHTML($('#round'), `<span class="rl">Rodada </span>${game.round}/${game.cfg.lim || '∞'}`);
  const cf = $('#cfest');
  if (game.fest && game.phase !== 'over') {
    cf.hidden = false;
    setHTML(cf, `<b>${festName()}</b>${localize(FESTIVALS[game.fest.i].d())}`);
  } else cf.hidden = true;
}

;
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

;
// =====================================================================
// VISTA DO TABULEIRO: girar a tela, zoom e seguir o peão
// =====================================================================
let rotation = 0,
  manualRotation = null;
const SEAT_ROTATION = { b: 0, r: -90, t: 180, l: 90 };
function setRotation(deg) {
  rotation = deg;
  const st = $('#stage'),
    W = innerWidth,
    H = innerHeight;
  let w = W,
    h = H,
    tf = 'translate(0px,0px)';
  if (deg === 180) tf = `translate(${W}px,${H}px) rotate(180deg)`;
  else if (deg === 90) {
    w = H;
    h = W;
    tf = `translate(${W}px,0px) rotate(90deg)`;
  } else if (deg === -90) {
    w = H;
    h = W;
    tf = `translate(0px,${H}px) rotate(-90deg)`;
  }
  st.style.width = w + 'px';
  st.style.height = h + 'px';
  st.style.transform = tf;
}
function rotationFor(p) {
  if (manualRotation != null) return manualRotation;
  if (!game || game.cfg.mode !== 'local' || !game.cfg.rot || !p || !p.seat) return 0;
  return SEAT_ROTATION[p.seat] || 0;
}
function applyRotation(p, now) {
  const d = rotationFor(p || (game && currentPlayer()));
  if (d === rotation) return;
  const st = $('#stage');
  if (now) {
    setRotation(d);
    return;
  }
  st.style.opacity = 0;
  setTimeout(() => {
    setRotation(d);
    st.style.opacity = 1;
    requestAnimationFrame(() => {
      renderTokens();
      follow();
    });
  }, 180);
}
// Android avisa a rotação antes de atualizar as medidas: recalcula de novo logo depois
function fitScreen() {
  setRotation(rotation);
  if (game && !$('#game').hidden) {
    try {
      renderTokens();
      follow();
    } catch (e) {}
  }
}
function fitSoon() {
  fitScreen();
  setTimeout(fitScreen, 150);
  setTimeout(fitScreen, 500);
}
addEventListener('resize', fitSoon);
addEventListener('orientationchange', fitSoon);
if (window.visualViewport) visualViewport.addEventListener('resize', fitSoon);
setTimeout(fitScreen, 0);
/** Põe uma parte do tabuleiro no meio da tela. */
function scrollToPart(el) {
  const area = $('#barea');
  let left = el.offsetWidth / 2,
    top = el.offsetHeight / 2;
  for (let at = el; at && at !== area; at = at.offsetParent) {
    left += at.offsetLeft;
    top += at.offsetTop;
  }
  area.scrollTo({
    left: left - area.clientWidth / 2,
    top: top - area.clientHeight / 2,
    behavior: 'smooth',
  });
}
/** Com zoom, mantém à vista o botão de rolar, quem joga ou o que o tutorial está mostrando. */
function follow() {
  if (!zoom || !game || pinching) return;
  const el = tutorialTile() || (centerAction() ? $('.csky') : tileEls[currentPlayer().pos]);
  if (el) scrollToPart(el);
}
let zoomLevel = 1,
  pinching = false;
function applyZoom(v, mx, my) {
  const ba = $('#barea'),
    bd = $('#board');
  v = Math.max(1, Math.min(2.6, v));
  let rx = 0.5,
    ry = 0.5;
  if (mx != null && zoom) {
    rx = (ba.scrollLeft + mx - bd.offsetLeft) / bd.offsetWidth;
    ry = (ba.scrollTop + my - bd.offsetTop) / bd.offsetHeight;
  } else if (mx != null) {
    rx = (mx - bd.offsetLeft) / bd.offsetWidth;
    ry = (my - bd.offsetTop) / bd.offsetHeight;
  }
  zoomLevel = v;
  zoom = v > 1.03;
  ba.classList.toggle('zoom', zoom);
  ba.style.setProperty('--zl', v);
  $('#btn-zoom').classList.toggle('on', zoom);
  $('#btn-zoom').setAttribute('aria-label', zoom ? 'Ver o tabuleiro inteiro' : 'Aproximar o tabuleiro');
  if (mx != null && zoom) {
    ba.scrollLeft = bd.offsetLeft + rx * bd.offsetWidth - mx;
    ba.scrollTop = bd.offsetTop + ry * bd.offsetHeight - my;
  }
  renderTokens();
}
function setZoom(v, keep) {
  if (!keep) store.set(KEY_ZOOM, v ? '1' : '0');
  seeTip('zoom');
  applyZoom(v ? 1.8 : 1);
  requestAnimationFrame(() => {
    renderTokens();
    if (v) follow();
    else $('#barea').scrollTo(0, 0);
  });
}
/** Volta ao zoom escolhido da última vez. No celular, começa aproximado. */
function restoreZoom() {
  const saved = store.get(KEY_ZOOM);
  setZoom(saved ? saved === '1' : innerWidth < 600, true);
}

;
// =====================================================================
// ENQUANTO ESPERA: o que a pessoa da vez está fazendo e, no lugar dos
//    botões, dois quadros com o que interessa a quem está olhando.
// =====================================================================
/** O dono deste aparelho, ou null se ele só assiste. */
function watcher() {
  if (NET.on) return myPlayer() || null;
  if (game.cfg.mode === 'bots') return game.players.find((p) => !p.isBot) || null;
  return currentPlayer().isBot ? null : currentPlayer();
}
/** O que o jogador da vez está fazendo agora, em uma frase. */
function whatIsHappening(p) {
  const name = `<b>${escapeHtml(p.name)}</b>`;
  switch (game.phase) {
    case 'roll':
      return p.jail ? `${name} tenta sair da Prisão.` : `${name} vai rolar os dados.`;
    case 'action':
      return `${name} pensa se compra <b>${TILES[p.pos].s || TILES[p.pos].n}</b>.`;
    case 'debt':
      return `${name} precisa levantar ${formatMoney(-p.money)}.`;
    case 'auction':
      return 'Leilão em andamento…';
    case 'end':
      return game.again && !p.jail ? `${name} tirou dupla e joga de novo.` : `${name} está terminando a vez.`;
  }
  return `Vez de ${name}.`;
}
const goalTile = (action, label, text) =>
  `<button class="goal" ${action}><small>${label}</small><b>${text}</b></button>`;
function missionGoal(p) {
  if (!canSeeMission(p)) return '';
  const { i, a, b } = game.miss[p.id],
    progress = MISSIONS[i].pg(p, a, b).replace(/ de .*/, ''); // o alvo já está no texto da missão
  return goalTile(
    `data-a="player" data-id="${p.id}"`,
    `Missão${progress ? `: ${progress}` : ' secreta'}`,
    missionText(p),
  );
}
/** O conjunto mais caro em que só falta uma cidade. */
function lastMissing(p) {
  const missing = GROUPS.map((_, g) => GROUP_TILES[g].filter((i) => game.props[i].o !== p.id));
  return missing.findLast((cities, g) => cities.length === 1 && GROUP_TILES[g].length > 1)?.[0];
}
function missingGoal(p) {
  const i = lastMissing(p);
  if (i == null) return '';
  const owner = game.players[game.props[i].o],
    name = TILES[i].s || TILES[i].n;
  return owner
    ? goalTile(`data-a="askFor" data-i="${i}"`, 'Falta uma: negocie', `${name}, de ${escapeHtml(owner.name)}`)
    : goalTile(`data-a="tile" data-i="${i}"`, 'Falta só uma', `${name}, à venda`);
}
function rankGoal(p) {
  const ranking = activePlayers().sort((a, b) => netWorth(b) - netWorth(a)),
    place = ranking.indexOf(p),
    rival = ranking[place ? place - 1 : 1];
  if (!rival) return '';
  const gap = formatMoney(Math.abs(netWorth(rival) - netWorth(p)));
  const text = place ? `${gap} atrás de ${escapeHtml(rival.name)}` : `${gap} à frente de ${escapeHtml(rival.name)}`;
  return goalTile(`data-a="player" data-id="${p.id}"`, `Você está em ${place + 1}º`, text);
}
/** Os dois quadros mais úteis no momento. */
function goalsHTML() {
  const p = watcher();
  if (!p || p.bk || tutorial) return '';
  const tiles = [missionGoal(p), missingGoal(p), rankGoal(p)].filter(Boolean).slice(0, 2);
  return tiles.length ? `<div class="goals">${tiles.join('')}</div>` : '';
}

;
// =====================================================================
// PAINEL: JOGADORES, AÇÕES DA VEZ E DICAS
// =====================================================================
const lastMoney = {};
const countOf = (n, one, many = one + 's') => `${n} ${n === 1 ? one : many}`;
function renderChips() {
  const box = $('#chips');
  box.style.setProperty('--n', game.players.length);
  $('#panel').classList.toggle('many', game.players.length > 5);
  const chips = game.players
    .map(
      (p) =>
        `<button class="chip ${p === currentPlayer() && game.phase !== 'over' ? 'cur' : ''} ${p.bk ? 'bk' : ''}" style="--pc:${p.color}" data-a="player" data-id="${p.id}">${avatar(p)}<span class="ci"><span class="cn">${escapeHtml(p.isBot ? p.name.replace(/^Bot /, '') : p.name)}<span class="tag">${p.left ? 'saiu' : p.bk ? 'faliu' : isAway(p) ? 'fora' : p.jail ? currentMap().words.jailed : ''}</span></span><span class="cm ${p.money < 0 ? 'neg' : ''}">${formatMoney(p.money).replace('R$ ', 'R$')}</span><span class="cown">${countOf(ownedBy(p.id).length, currentMap().words.place)}</span>${tvMode() ? setsHTML(p) : ''}</span></button>`,
    )
    .join('');
  setHTML(box, chips);
  const up = [],
    dn = [];
  for (const p of game.players) {
    const prev = lastMoney[p.id];
    lastMoney[p.id] = p.money;
    if (prev == null || prev === p.money) continue;
    (p.money > prev ? up : dn).push([p.id, Math.abs(p.money - prev)]);
    const chip = box.querySelector(`[data-id="${p.id}"]`),
      d = p.money - prev,
      f = document.createElement('span');
    f.className = 'fl ' + (d > 0 ? 'up' : 'dn');
    f.textContent = (d > 0 ? '+' : '-') + Math.abs(Math.round(d));
    chip.appendChild(f);
    setTimeout(() => f.remove(), 1400);
  }
  const av = (id) => box.querySelector(`[data-id="${id}"] .av`),
    bank = () => $('.cdice');
  if (dn.length && up.length) fly(av(dn[0][0]), av(up[0][0]), dn[0][1]);
  else if (dn.length) fly(av(dn[0][0]), bank(), dn[0][1]);
  else if (up.length) fly(bank(), av(up[0][0]), up[0][1]);
}
function fly(a, b, amt) {
  if (!a || !b || document.hidden || rotation || lightMode) return;
  const ra = a.getBoundingClientRect(),
    rb = b.getBoundingClientRect();
  if (!ra.width || !rb.width) return;
  const n = Math.min(7, 2 + Math.floor(amt / 60)),
    box = $('#fly');
  for (let k = 0; k < n; k++) {
    const c = document.createElement('i');
    c.className = 'coin';
    const x0 = ra.left + ra.width / 2 - 8 + (Math.random() * 14 - 7),
      y0 = ra.top + ra.height / 2 - 8;
    c.style.transform = `translate(${x0}px,${y0}px)`;
    box.appendChild(c);
    setTimeout(
      () => {
        c.style.transform = `translate(${rb.left + rb.width / 2 - 8}px,${rb.top + rb.height / 2 - 8}px) scale(.8)`;
        c.style.opacity = '0';
      },
      30 + k * 70,
    );
    setTimeout(() => c.remove(), 900 + k * 70);
  }
}
let shownPanel = { msg: '', act: '' },
  focusActions = false;
/** Troca os botões da vez. Quem joga pelo teclado continua com o foco neles. */
function replaceActions(act, html) {
  const focused = document.activeElement;
  if (act.contains(focused)) focusActions = true;
  else if (focused !== document.body) focusActions = false;
  act.innerHTML = html;
  if (focusActions) act.querySelector('button:not(:disabled)')?.focus({ preventScroll: true });
}
function renderPanel() {
  const p = currentPlayer(),
    me = isMine(p),
    msg = $('#msg'),
    act = $('#act');
  let m = '',
    b = '';
  const who = game.cfg.mode === 'local' ? `Vez de <b>${escapeHtml(p.name)}</b>. ` : '';
  if (game.phase === 'over') {
    m = 'Partida encerrada';
    b = `<button class="btn gold" data-a="again">Jogar de novo</button><button class="btn" data-a="toLobby">Menu</button>`;
  } else if (NET.on && NET.started && NET.room && !isConnected()) {
    m = 'Sem internet. O jogo continua sozinho quando ela voltar.';
    b = goalsHTML();
  } else if (!me) {
    m =
      NET.on && !p.isBot
        ? isAway(p)
          ? `<b>${escapeHtml(p.name)}</b> ${p.out ? 'saiu' : 'caiu'}. Se não voltar em 1 minuto e meio, sai da partida.`
          : whatIsHappening(p)
        : `<b>${escapeHtml(p.name)}</b> está jogando…`;
    b = p.isBot
      ? NET.role === 'client'
        ? goalsHTML()
        : `<button class="btn ${turbo ? 'gold' : ''}" data-a="turbo">${turbo ? 'Bots rápidos: ligado' : 'Acelerar bots'}</button>`
      : goalsHTML();
  } else
    switch (game.phase) {
      case 'roll':
        if (p.jail) {
          m = `${who}Você está preso (tentativa ${p.jt + 1}/3). Tire dupla, pague ou use o Habeas corpus.`;
          b = `<button class="btn" data-a="bail" ${p.money < 50 ? 'disabled' : ''}>Pagar R$ 50</button>${p.free.length ? '<button class="btn ok" data-a="free">Habeas corpus</button>' : ''}`;
        } else {
          m = game.doubles > 0 ? `${who}Dupla! Role de novo.` : `${who || turnTaunt()}Role os dados.`;
          b = goalsHTML();
        }
        break;
      case 'moving':
        m = '…';
        b = goalsHTML();
        break;
      case 'action': {
        const t = TILES[p.pos],
          can = p.money >= t.p;
        if (tutorial && tutorial.k <= 2) {
          m = 'Você parou em <b>' + t.n + '</b>.';
          b = `<button class="btn ok" data-a="buy">Comprar ${formatMoney(t.p).replace(' ', '\u00a0')}</button>`;
          break;
        }
        m = `${who}Você parou em <b>${t.n}</b>. ${can ? 'Quer comprar?' : 'Dinheiro insuficiente.'}${game.cfg.auc ? ' Se quiser, mande a leilão.' : ''}`;
        b = `<button class="btn ok" data-a="buy" ${can ? '' : 'disabled'}>Comprar ${formatMoney(t.p).replace(' ', '\u00a0')}</button>${game.cfg.auc ? '<button class="btn" data-a="skip">Leilão</button>' : ''}${canFerry(p) ? '<button class="btn" data-a="ferry">Ferryboat</button>' : ''}<button class="btn" data-a="pass">${game.again ? 'Não comprar' : 'Encerrar vez'}</button>`;
        break;
      }
      case 'end':
        m =
          game.again && !p.jail
            ? `${who}Você tirou dupla: jogue de novo.`
            : game.ferried && isOwn(p.pos) && game.props[p.pos].o == null
              ? `${who}Você chegou viajando: <b>${TILES[p.pos].n}</b> não pode ser comprado agora.`
              : `${who}Construa, negocie ou encerre a vez.`;
        b =
          (game.again && !p.jail ? '' : `<button class="btn gold" data-a="end">Encerrar vez</button>`) +
          (canFerry(p)
            ? `<button class="btn" data-a="ferry">Ferryboat${ferryCost(p) ? '' : ' (grátis)'}</button>`
            : '') +
          (canTakeOver(p)
            ? `<button class="btn bad" data-a="take" ${p.money < TILES[p.pos].p * 2 ? 'disabled' : ''}>Tomar ${TILES[p.pos].n} por ${formatMoney(TILES[p.pos].p * 2).replace(' ', '\u00a0')}</button>`
            : '') +
          ([0, 1, 2, 3, 4, 5, 6, 7].some((g) => ownsSet(p.id, g) && GROUP_TILES[g].some((j) => canBuild(p.id, j)))
            ? `<button class="btn ok" data-a="mine">Construir</button>`
            : '');
        break;
      case 'debt': {
        const owe = -p.money,
          lq = liquid(p);
        m = `${who}Você deve <b style="color:var(--bad)">${formatMoney(owe)}</b>. ${lq >= owe ? 'Venda casas, hipoteque ou venda cidades ao banco para pagar.' : 'Nem vendendo tudo dá: só resta declarar falência ou negociar.'}`;
        b = `<button class="btn gold" data-a="mine">Levantar dinheiro</button><button class="btn bad" data-a="bkAsk">Falência</button>`;
        break;
      }
      case 'auction':
        m = 'Leilão em andamento…';
        b = `<button class="btn" data-a="reopenAuc">Ver leilão</button>`;
        break;
      case 'offer':
        m = 'Proposta recebida';
        break;
    }
  m = localize(m);
  b = localize(b);
  if (m !== shownPanel.msg) msg.innerHTML = m;
  if (b !== shownPanel.act) replaceActions(act, b);
  shownPanel = { msg: m, act: b };
  $('#btn-trade').disabled = game.phase === 'over';
  $('#btn-trade').style.opacity = game.phase === 'auction' ? '.55' : '';
  const mineFor = NET.on ? myPlayer() : game.cfg.mode === 'bots' ? game.players.find((q) => !q.isBot) : p;
  $('#btn-mine').disabled = !mineFor;
  const canBNow =
    mineFor &&
    !mineFor.bk &&
    [0, 1, 2, 3, 4, 5, 6, 7].some((g) => ownsSet(mineFor.id, g) && GROUP_TILES[g].some((j) => canBuild(mineFor.id, j)));
  let dot = $('#btn-mine .build-dot');
  if (canBNow) {
    if (!dot) {
      dot = document.createElement('i');
      dot.className = 'build-dot';
      $('#btn-mine').appendChild(dot);
    }
  } else if (dot) dot.remove();
}
const TIP_TEXT = {
  roll: 'Toque em Rolar dados, no meio do tabuleiro. A soma dos dados é quantas casas você anda.',
  jail: 'Você está preso! Tente tirar dupla de graça, pague R$ 50 ou use o Habeas corpus.',
  action: 'Casa sem dono! Comprando, você cobra aluguel de quem parar aqui. Não quer? Encerre a vez ou mande a leilão.',
  end: 'Toque em qualquer casa do tabuleiro para ver aluguel e dono. Quando terminar, encerre a vez.',
  set: 'Conjunto fechado! Toque numa cidade dele para construir casas e multiplicar o aluguel.',
  debt: 'Você ficou devendo. Toque em Levantar dinheiro e venda casas ou hipoteque cidades.',
  trade: 'Falta uma cidade para fechar um conjunto? Use Negociar para comprar de outro jogador.',
  zoom: 'A lupa no topo alterna entre seguir o jogador da vez e ver o tabuleiro inteiro. A pinça também funciona.',
};
function seeTip(k) {
  if (tipsSeen.has(k)) return;
  tipsSeen.add(k);
  store.set(KEY_TIPS, JSON.stringify([...tipsSeen]));
}
function pickTip(p) {
  if (!game.cfg.tips || p.isBot) return null;
  const c = [],
    ph = game.phase;
  if (ph === 'roll') {
    if (p.jail) c.push('jail');
    c.push('roll');
    c.push('zoom');
    if (game.round >= 3 && ownedBy(p.id).length) c.push('trade');
  }
  if (ph === 'action') c.push('action');
  if (ph === 'end') {
    if (ownedBy(p.id).some((i) => TILES[i].k === 'prop' && ownsSet(p.id, TILES[i].g))) c.push('set');
    c.push('end');
  }
  if (ph === 'debt') c.push('debt');
  return c.find((k) => !tipsSeen.has(k)) || null;
}
function renderTip() {
  const el = $('#tip'),
    k = game.phase === 'over' ? null : pickTip(currentPlayer());
  if (!k) {
    el.hidden = true;
    return;
  }
  el.hidden = false;
  el.innerHTML = `<span>${localize(TIP_TEXT[k])}</span><button data-a="tipOk" data-k="${k}">Ok</button><button data-a="tipOff">Desligar</button>`;
}
function render() {
  if (!game) return;
  const start = Date.now();
  renderTv();
  renderTokens(); // mede as casas: antes de mexer no resto, para o navegador não refazer a conta
  renderTiles();
  renderCenter();
  renderChips();
  renderPanel();
  renderMyTurn();
  renderTip();
  renderUI();
  noteRenderTime(Date.now() - start);
  if (NET.role === 'host') netPush();
}

;
// =====================================================================
// SUA VEZ: o aviso e o botão de rolar, no meio do tabuleiro.
//    Também toca um som, vibra e muda o título da aba, para quem estava
//    olhando outra coisa.
// =====================================================================
const PAGE_TITLE = document.title;
const ROLL_ANSWER_MS = 5000; // sem resposta do anfitrião nesse tempo, o botão volta
let sentRoll = ''; // momento da partida em que este aparelho já pediu para rolar
let calledTurn = ''; // vez que já foi anunciada, para não repetir a cada dupla

/** O que o botão do meio faz agora, ou null se não é hora de rolar. */
function centerAction() {
  if (!game || !isMine(currentPlayer())) return null;
  const { jail } = currentPlayer();
  if (game.phase === 'roll') {
    if (jail) return { a: 'roll', label: 'Tentar dupla' };
    return { a: 'roll', label: game.doubles > 0 ? 'Rolar de novo' : 'Rolar dados' };
  }
  if (game.phase === 'end' && game.again && !jail) return { a: 'end', label: 'Rolar de novo' };
  return null;
}
const momentKey = () => `${game.round}-${game.turn}-${game.phase}-${game.rollN}`;
/** No online, o pedido leva um instante: trava o botão para a pessoa não clicar duas vezes. */
function waitForRoll() {
  const key = momentKey();
  sentRoll = key;
  renderMyTurn();
  setTimeout(() => {
    if (sentRoll !== key) return;
    sentRoll = '';
    if (game) renderMyTurn();
  }, ROLL_ANSWER_MS);
}
function renderMyTurn() {
  const action = centerAction(),
    p = currentPlayer(),
    mine = isMine(p) && game.phase !== 'over',
    shared = game.cfg.mode === 'local',
    button = $('#croll');
  $('#board').classList.toggle('mine', mine);
  $('#ccall').textContent = !action ? '' : shared ? `Vez de ${p.name}` : turnCall();
  button.hidden = !action;
  if (action) {
    button.dataset.a = action.a;
    const waiting = sentRoll === momentKey();
    button.disabled = waiting;
    button.textContent = waiting ? 'Rolando…' : action.label;
    if (focusActions && document.activeElement === document.body) button.focus({ preventScroll: true });
  }
  document.title = mine && !shared ? `Sua vez! ${PAGE_TITLE}` : PAGE_TITLE;
  callPlayer(mine && game.phase === 'roll');
}
function callPlayer(starting) {
  const turn = `${game.round}-${game.turn}`;
  if (!starting) {
    if (!isMine(currentPlayer())) calledTurn = '';
    return;
  }
  if (calledTurn === turn) return;
  calledTurn = turn;
  playSound('turn');
  vibrate([60, 50, 60]);
}

;
// =====================================================================
// MODAIS
// =====================================================================
let modalLock = false,
  modalKind = null,
  modalRef = null;
let modalOpener = null; // recebe o foco de volta quando a janela fecha
function openModal(html, { lock = false, kind = null, ref = null } = {}) {
  if (modalLock && !lock) return false;
  const sheet = $('#sheet'),
    wasOpen = !$('#ov').hidden,
    redraw = wasOpen && kind !== null && kind === modalKind && ref === modalRef;
  const restore = redraw ? rememberPlace(sheet) : null;
  if (!wasOpen) modalOpener = document.activeElement;
  modalLock = lock;
  modalKind = kind;
  modalRef = ref;
  sheet.innerHTML = localize(html);
  $('#ov').hidden = false;
  if (restore) restore();
  else {
    sheet.scrollTop = 0;
    sheet.focus({ preventScroll: true });
  }
  return true;
}
/** Redesenhar a mesma janela não pode perder a rolagem nem o botão em foco. */
function rememberPlace(sheet) {
  const scrolls = () => [sheet, ...sheet.querySelectorAll('.plist')];
  const tops = scrolls().map((el) => el.scrollTop);
  const { a, i, s, id } = document.activeElement?.dataset ?? {};
  return () => {
    scrolls().forEach((el, k) => (el.scrollTop = tops[k] || 0));
    const same = [...sheet.querySelectorAll('[data-a]')].find(
      ({ dataset: d }) => d.a === a && d.i === i && d.s === s && d.id === id,
    );
    (same && !same.disabled ? same : sheet).focus({ preventScroll: true });
  };
}
function closeModal(force) {
  if (modalLock && !force) return;
  modalLock = false;
  modalKind = null;
  modalRef = null;
  $('#ov').hidden = true;
  $('#sheet').innerHTML = '';
  if (modalOpener?.isConnected) modalOpener.focus({ preventScroll: true });
  modalOpener = null;
}

function paidTxt(i) {
  const x = game && game.paid && game.paid[i];
  if (!x || game.props[i].o !== x.p) return '';
  return x.v != null
    ? `pago ${formatMoney(x.v)} (${x.h})`
    : { troca: 'recebida em troca', falência: 'recebida na falência' }[x.h] || '';
}
function propCard(i) {
  const t = TILES[i],
    P = game ? game.props[i] : { o: null, h: 0, m: false },
    o = game && P.o != null ? game.players[P.o] : null;
  const col = t.k === 'prop' ? GROUPS[t.g].c : t.k === 'air' ? '#475569' : t.ic === 'bolt' ? '#ca8a04' : '#0284c7';
  let rows = '';
  if (t.k === 'prop') {
    const L = ['Aluguel', 'Com 1 casa', 'Com 2 casas', 'Com 3 casas', 'Com 4 casas', 'Com hotel'];
    const full = o && game.cfg.x2 && ownsSet(o.id, t.g),
      lv = !o ? -1 : P.h > 0 ? P.h : full ? 'set' : 0;
    const R = [[0, L[0], t.r[0]]];
    if (game && game.cfg.x2) R.push(['set', 'Conjunto completo', t.r[0] * 2]);
    for (let k = 1; k < 6; k++) R.push([k, (k < 5 ? HOUSE_ICON.repeat(k) : HOTEL_ICON) + ' ' + L[k], t.r[k]]);
    rows = R.map(
      ([k, l, v]) => `<tr class="${k === lv ? 'on' : ''}"><td>${l}</td><td>${formatMoney(v)}</td></tr>`,
    ).join('');
  } else if (t.k === 'air') {
    const n = o ? countKind(o.id, 'air') : 0;
    rows = [25, 50, 100, 200]
      .map(
        (v, k) =>
          `<tr class="${n === k + 1 ? 'on' : ''}"><td>${k + 1} ${currentMap().station[k ? 'many' : 'one']}</td><td>${formatMoney(v)}</td></tr>`,
      )
      .join('');
  } else {
    const n = o ? countKind(o.id, 'util') : 0;
    rows = `<tr class="${n === 1 ? 'on' : ''}"><td>Só esta</td><td>4× os dados</td></tr><tr class="${n === 2 ? 'on' : ''}"><td>As duas (${escapeHtml(TILES[12].s || TILES[12].n)} e ${escapeHtml(TILES[28].s || TILES[28].n)})</td><td>10× os dados</td></tr>`;
  }
  const mine = game && o && canManageNow() && o.id === currentPlayer().id;
  let acts = '';
  if (mine) {
    const pid = o.id;
    if (t.k === 'prop') acts += houseShop(pid, t.g, i);
    acts += `<div class="row"><button class="btn ghost" data-a="sellcAsk" data-i="${i}" ${canSellCity(pid, i) ? '' : 'disabled'}>Vender ao banco +${formatMoney(bankValue(i))}</button>`;
    if (game.cfg.mort)
      acts += P.m
        ? `<button class="btn gold" data-a="unmort" data-i="${i}" ${canRedeem(pid, i) ? '' : 'disabled'}>Resgatar hipoteca -${formatMoney(redeemCost(i))}</button>`
        : `<button class="btn" data-a="mort" data-i="${i}" ${canMortgage(pid, i) ? '' : 'disabled'}>Hipotecar +${formatMoney(mortgageValue(i))}</button>`;
    acts += '</div>';
    const why = [];
    if (t.k === 'prop') {
      const broke = game.players[pid].money < houseCost(i);
      if (!ownsSet(pid, t.g)) why.push(`Para construir, feche o conjunto ${GROUPS[t.g].n}.`);
      else if (GROUP_TILES[t.g].some((j) => game.props[j].m))
        why.push('Para construir, resgate antes as hipotecas do conjunto.');
      else if (P.h >= 5) why.push('Já tem hotel: não dá pra construir mais.');
      else if (broke) why.push('Dinheiro insuficiente para construir.');
      else if (game.cfg.even) why.push('Construção uniforme: as casas se dividem por igual no conjunto.');
      if (GROUP_TILES[t.g].some((j) => game.props[j].h > 0))
        why.push('Para hipotecar ou vender a cidade, venda antes todas as casas do conjunto.');
    }
    if (P.m && game.players[pid].money < redeemCost(i)) why.push('Dinheiro insuficiente para resgatar a hipoteca.');
    if (why.length) acts += `<div class="note" style="font-size:13px">${why.join('<br>')}</div>`;
  }
  const html = `<div class="ph" style="--g:${col}"><small>${t.k === 'prop' ? escapeHtml(GROUPS[t.g].n) + (t.uf ? ' · ' + t.uf : '') : t.k === 'air' ? `<span class="cap">${currentMap().station.one}</span>` : t.ic === 'bolt' || t.ic === 'drop' ? 'Companhia' : 'Atração'}</small><h3 class="f">${t.n}</h3></div>
    ${o ? `<div class="who">${avatar(o)}Dono: ${escapeHtml(o.name)}${paidTxt(i) ? ', ' + paidTxt(i) : ''}${P.m ? ', hipotecada' : ''}${P.h ? `, ${P.h === 5 ? 'hotel' : P.h + ' casa' + (P.h > 1 ? 's' : '')}` : ''}</div>` : '<div class="who">Sem dono</div>'}
    <table class="rt">${rows}</table>
    <div class="facts"><div><small>Preço</small>${formatMoney(t.p)}</div><div><small>${t.k === 'prop' ? 'Casa/hotel' : 'Hipoteca'}</small>${t.k === 'prop' ? formatMoney(houseCost(i)) : formatMoney(mortgageValue(i))}</div><div><small>${t.k === 'prop' ? 'Hipoteca' : 'Resgate'}</small>${t.k === 'prop' ? formatMoney(mortgageValue(i)) : formatMoney(redeemCost(i))}</div></div>
    ${acts}<button class="btn ghost" data-a="close">Fechar</button>`;
  openModal(html, { kind: 'prop', ref: i });
}
function specialCard(i) {
  const t = TILES[i];
  const txt = {
    go: 'Passou ou parou aqui, recebe R$ 200.',
    jail:
      'Só de passagem? Você está visitando. Preso: tire dupla, pague R$ 50 ou use o Habeas corpus. Na 3ª falha, paga e sai.' +
      (game?.cfg.jail ? ' Enquanto isso, não cobra aluguel.' : ''),
    free:
      game && game.cfg.pot
        ? `Quem parar aqui leva o ${currentMap().pot}: ${formatMoney(game.pot)} agora.`
        : 'Descanse. Nada acontece.',
    gojail: 'Vá direto para a Prisão, sem passar pelo Início.',
    chance: `Tire uma carta de ${currentMap().decks.s}: pode ajudar ou atrapalhar.`,
    chest: `Tire uma carta de ${currentMap().decks.t}.`,
    tax: `Pague ${formatMoney(t.a || 0)}${game && game.cfg.pot ? ` (vai pro ${currentMap().pot})` : ''}.`,
  }[t.k];
  openModal(
    `<div class="ph" style="--g:#3d3270"><h3 class="f">${t.n}</h3></div><p style="text-align:center;color:var(--ink)">${txt}</p><button class="btn ghost" data-a="close">Fechar</button>`,
  );
}
/** Quantidade escolhida em cada ficha: "i12" é uma cidade, "g3" um conjunto. */
let pickedHouses = {};
const levelName = (h) => (h === 5 ? 'hotel' : h);
/** Seletor de quantidade com os botões de construir e vender. */
function houseShop(pid, g, first) {
  const key = first == null ? `g${g}` : `i${first}`,
    target = first == null ? `data-g="${g}"` : `data-i="${first}"`,
    [build, sell] = first == null ? ['bround', 'sround'] : ['build', 'sell'];
  const toBuild = buildPlan(pid, g, first),
    toSell = sellPlan(pid, g, first),
    most = Math.max(toBuild.length, toSell.length);
  if (!most) return '';
  const n = Math.min(most, pickedHouses[key] || 1),
    price = houseCost(GROUP_TILES[g][0]);
  const step = (label, sign, side, to) =>
    `<button data-a="qty" data-id="${key}" data-s="${side}" data-v="${to}" aria-label="${label}" ${to < 1 || to > most ? 'disabled' : ''}>${sign}</button>`;
  const added = (i) => toBuild.slice(0, n).filter((j) => j === i).length;
  const after = GROUP_TILES[g]
    .filter(added)
    .map((i) => `${escapeHtml(TILES[i].s || TILES[i].n)} ${levelName(game.props[i].h + added(i))}`);
  return `<div class="shop"><div class="qty"><span>Quantas casas</span><span class="step">${step('Uma a menos', '\u2212', 'less', n - 1)}<b>${n}</b>${step('Uma a mais', '+', 'more', n + 1)}</span></div>
    <div class="row"><button class="btn ok" data-a="${build}" ${target} data-n="${n}" ${n > toBuild.length ? 'disabled' : ''}>Construir por ${formatMoney(n * price)}</button><button class="btn" data-a="${sell}" ${target} data-n="${n}" ${n > toSell.length ? 'disabled' : ''}>Vender por ${formatMoney(n * Math.round(price / 2))}</button></div>
    ${n <= toBuild.length ? `<small>Construindo, fica: ${after.join(', ')}</small>` : toBuild.length ? `<small>Dá para construir até ${toBuild.length}</small>` : ''}</div>`;
}
function setsPanel(pid) {
  const sets = GROUPS.map((_, g) => g).filter((g) => ownsSet(pid, g));
  if (!sets.length) return '';
  return `<div><span class="lbl">Casas nos seus conjuntos</span>${sets
    .map((g) => {
      const mortgaged = GROUP_TILES[g].some((i) => game.props[i].m),
        now = GROUP_TILES[g].map((i) => `${escapeHtml(TILES[i].s || TILES[i].n)} ${levelName(game.props[i].h)}`);
      return `<div class="setbox"><b><span class="sq" style="--g:${GROUPS[g].c}"></span>${escapeHtml(GROUPS[g].n)}</b><small>Agora: ${now.join(', ')}</small>
      ${mortgaged ? '<small>Para construir, resgate antes as hipotecas.</small>' : ''}${houseShop(pid, g) || (mortgaged ? '' : '<small>Falta dinheiro para construir.</small>')}</div>`;
    })
    .join('')}</div>`;
}
function portfolio(pid) {
  const p = game.players[pid],
    own = ownedBy(pid);
  const isMe = canManageNow() && currentPlayer().id === pid;
  const quick = isMe ? setsPanel(pid) : '';
  const list = own.length
    ? own
        .map((i) => {
          const t = TILES[i],
            P = game.props[i];
          return `<button class="pi" data-a="tile" data-i="${i}"><span class="sq" style="--g:${t.k === 'prop' ? GROUPS[t.g].c : '#64748b'}"></span><span class="x">${t.n}</span><span class="m">${[P.m ? 'hipotecada' : P.h === 5 ? 'hotel' : P.h ? P.h + ' casa' + (P.h > 1 ? 's' : '') : t.k === 'prop' && ownsSet(pid, t.g) ? 'conjunto' : '', paidTxt(i)].filter(Boolean).join(' · ')}</span></button>`;
        })
        .join('')
    : '<p style="text-align:center">Nenhuma cidade ainda.</p>';
  openModal(
    `<div style="display:flex;align-items:center;gap:10px">${avatar(p, 38)}<div style="flex:1"><h3>${escapeHtml(p.name)}</h3><p>Saldo ${formatMoney(p.money)} · Patrimônio ${formatMoney(netWorth(p))}${p.free.length ? ' · ' + p.free.length + ' Habeas corpus' : ''}</p></div></div>
    ${isMe && game.phase === 'debt' ? `<div class="note bad">Você deve ${formatMoney(-p.money)}. Toque numa cidade para vender casas, hipotecar ou vender a cidade ao banco.</div>` : isMe ? '<p>Toque numa cidade para construir, vender ou hipotecar.</p>' : ''}
    ${canSeeMission(p) ? `<div class="mbox"><small>Missão secreta (${(game.missN[pid] || 0) + 1} de 3)</small>${missionText(p)}${MISSIONS[game.miss[pid].i].pg(p, game.miss[pid].a, game.miss[pid].b) ? ` · <span style="color:var(--mut)">${MISSIONS[game.miss[pid].i].pg(p, game.miss[pid].a, game.miss[pid].b)}</span>` : ''}</div>` : ''}
    ${quick}<div class="plist">${list}</div><button class="btn ghost" data-a="close">Fechar</button>`,
    { kind: 'port', ref: pid },
  );
}
function openAuction() {
  openModal('<div id="auc"></div>', { lock: true, kind: 'auction' });
  renderAuction();
}
function renderAuction() {
  const a = game && game.auc,
    box = $('#auc');
  if (!a || !box) return;
  const t = TILES[a.i],
    lead = a.lead != null ? game.players[a.lead] : null;
  const humans = activePlayers().filter((p) => (NET.on ? isMine(p) : !p.isBot));
  box.innerHTML = `<div style="display:grid;gap:14px"><div class="ph" style="--g:${t.k === 'prop' ? GROUPS[t.g].c : '#475569'}"><small>Leilão · vale ${formatMoney(t.p)}</small><h3 class="f">${t.n}</h3></div>
    <div class="abid"><span style="color:var(--mut);font-weight:800;font-size:13px">Maior lance</span><span class="v">${formatMoney(a.bid)}</span><span class="who">${lead ? `${avatar(lead)}${escapeHtml(lead.name)}` : 'Ninguém ainda'}</span></div>
    <div class="tbar"><i id="abar"></i></div>
    ${humans.map((p) => `<div class="brow">${avatar(p)}<span class="x">${escapeHtml(p.name)}<br><span style="color:var(--mut);font-size:12px">${formatMoney(p.money)}</span></span>${[10, 50, 100].map((v) => `<button class="btn ${v === 10 ? 'gold' : ''}" data-a="bid" data-id="${p.id}" data-v="${v}" ${a.lead === p.id || a.bid + v > p.money ? 'disabled' : ''}>+${v}</button>`).join('')}</div>`).join('')}
    <p style="text-align:center;font-size:13px">Cada lance reinicia o tempo. Quando a barra zerar, o maior lance leva.</p></div>`;
  aucTick();
}

;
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

;
// =====================================================================
// MENU INICIAL
// =====================================================================
const LOBBY_DEFAULTS = {
  mode: 'bots',
  bots: 2,
  local: 2,
  lvl: 'normal',
  ocol: 0,
  av: 'cara',
  names: [],
  seats: [],
  faces: [],
};
const lobby = { ...LOBBY_DEFAULTS, names: [], seats: [], faces: [] };
const defaultName = (k) => `Jogador ${k + 1}`;
/** Regra da partida -> campo do menu */
const SWITCHES = {
  x2: 'r-x2',
  pot: 'r-pot',
  auc: 'r-auc',
  jail: 'r-jail',
  mort: 'r-mort',
  even: 'r-even',
  rnd: 'r-rnd',
  tips: 'r-tips',
  rot: 'r-rot',
  duel: 'r-duel',
  take: 'r-take',
  fest: 'r-fest',
  ferry: 'r-ferry',
  miss: 'r-miss',
  boi: 'r-boi',
  third: 'r-third',
  trio: 'r-trio',
};
/** Tipos de partida: o que muda em relação ao padrão do menu. */
const PRESETS = {
  completa: { name: 'Completa', about: 'Com festas, missões e viagens. Até 35 rodadas.', rules: {} },
  rapida: {
    name: 'Rápida',
    about: 'Até 20 rodadas, mais dinheiro, e quem fechar 3 conjuntos leva.',
    rules: { trio: true, lim: 20, cash: 2000 },
  },
  raiz: {
    name: 'Raiz',
    about: 'Só dados, cidades e aluguel, sem as novidades.',
    rules: { fest: false, ferry: false, miss: false, boi: false },
  },
};
const PRESET_RULES = ['fest', 'ferry', 'miss', 'boi', 'trio', 'lim', 'cash'];
const defaultRule = (key) => {
  const field = $('#' + (SWITCHES[key] || NUMBERS[key]));
  return key in SWITCHES ? field.defaultChecked : +[...field.options].find((o) => o.defaultSelected).value;
};
const presetRule = (preset, key) => PRESETS[preset].rules[key] ?? defaultRule(key);
function applyPreset(preset) {
  for (const key of PRESET_RULES) {
    if (key in SWITCHES) $('#' + SWITCHES[key]).checked = presetRule(preset, key);
    else $('#' + NUMBERS[key]).value = String(presetRule(preset, key));
  }
  renderPresets();
}
/** Mostra qual tipo está valendo; nenhum, se a pessoa mexeu nas regras. */
function renderPresets() {
  const cfg = readCfg();
  const current = Object.keys(PRESETS).find((k) => PRESET_RULES.every((key) => cfg[key] === presetRule(k, key)));
  $('#pick-preset').innerHTML = Object.entries(PRESETS)
    .map(
      ([k, { name }]) =>
        `<button data-a="preset" data-v="${k}" class="${k === current ? 'on' : ''}" aria-pressed="${k === current}">${name}</button>`,
    )
    .join('');
  $('#preset-about').textContent = current ? PRESETS[current].about : 'Do seu jeito: você mudou as regras.';
}
const NUMBERS = { cash: 'r-cash', lim: 'r-lim', spd: 'r-spd', timer: 'r-timer' };
const SEATS = [
  ['b', 'Embaixo'],
  ['r', 'Direita'],
  ['t', 'Em cima'],
  ['l', 'Esquerda'],
];
const DEFAULT_SEATS = {
  2: ['b', 't'],
  3: ['b', 'r', 't'],
  4: ['b', 'r', 't', 'l'],
  5: ['b', 'r', 't', 'l', 'b'],
  6: ['b', 'r', 't', 'l', 'b', 't'],
  7: ['b', 'r', 't', 'l', 'b', 'r', 't'],
  8: ['b', 'r', 't', 'l', 'b', 'r', 't', 'l'],
};
/** Figura de quem joga no mesmo aparelho; toque nela para trocar. */
const faceOf = (k) => safeAvatar(lobby.faces[k] || AVATAR_KEYS[k]);
const seatOf = (k) => lobby.seats[k] || DEFAULT_SEATS[lobby.local][k] || 'b';
function readCfg() {
  const cfg = { mode: lobby.mode, lvl: lobby.lvl, map: $('#r-map').value };
  for (const key in SWITCHES) cfg[key] = $('#' + SWITCHES[key]).checked;
  for (const key in NUMBERS) cfg[key] = +$('#' + NUMBERS[key]).value;
  cfg.third = cfg.third && lobby.mode === 'local';
  return cfg;
}
/** Na versão 2, "Preso não cobra aluguel" passou a vir ligado: a escolha guardada antes não vale. */
const CONFIG_VERSION = 2;
function saveLobby() {
  store.set(KEY_CONFIG, JSON.stringify({ v: CONFIG_VERSION, L: lobby, cfg: readCfg(), name: $('#pname').value }));
}
function loadLobby() {
  let saved = null;
  try {
    saved = JSON.parse(store.get(KEY_CONFIG));
  } catch (e) {}
  if (!saved) return;
  const { L = {}, cfg = {}, name } = saved;
  if (saved.v !== CONFIG_VERSION) delete cfg.jail;
  Object.assign(lobby, {
    mode: ['bots', 'local', 'online'].includes(L.mode) ? L.mode : 'bots',
    bots: isIntIn(L.bots, 1, 7) ? L.bots : 2,
    local: isIntIn(L.local, 2, 8) ? L.local : 2,
    lvl: L.lvl === 'hard' ? 'hard' : 'normal',
    ocol: isIntIn(L.ocol, 0, PLAYER_COLORS.length - 1) ? L.ocol : 0,
    av: safeAvatar(L.av),
    names: Array.isArray(L.names) ? L.names : [],
    faces: Array.isArray(L.faces) ? L.faces.map(safeAvatar) : [],
    seats: Array.isArray(L.seats) ? L.seats : [],
    oname: String(L.oname || ''),
  });
  $('#pname').value = name || 'Você';
  $('#oname').value = lobby.oname;
  for (const key in SWITCHES) if (key in cfg) $('#' + SWITCHES[key]).checked = !!cfg[key];
  for (const key in NUMBERS) if (key in cfg) $('#' + NUMBERS[key]).value = String(cfg[key]);
  if (Object.hasOwn(MAPS, cfg.map)) $('#r-map').value = cfg.map;
}
function resetLobby() {
  store.del(KEY_CONFIG);
  Object.assign(lobby, LOBBY_DEFAULTS, { names: [], seats: [], faces: [], oname: '' });
  $('#pname').value = 'Você';
  $('#oname').value = '';
  for (const key in SWITCHES) $('#' + SWITCHES[key]).checked = $('#' + SWITCHES[key]).defaultChecked;
  for (const id of [...Object.values(NUMBERS), 'r-map'])
    $('#' + id).value = [...$('#' + id).options].find((o) => o.defaultSelected).value;
  $('#names').innerHTML = '';
  renderLobby();
  ltoast('Padrões restaurados');
}
$('#r-map').innerHTML = Object.entries(MAPS)
  .map(([id, map]) => `<option value="${id}" ${id === 'ma' ? 'selected' : ''}>${map.name}</option>`)
  .join('');
/** O cartaz do menu mostra o mapa escolhido. */
function renderMapPicker() {
  const chosen = mapOrDefault($('#r-map').value),
    { about, scene } = MAPS[chosen];
  $('#pick-map').innerHTML = Object.entries(MAPS)
    .map(
      ([id, { name }]) =>
        `<button data-a="map" data-v="${id}" class="${id === chosen ? 'on' : ''}" aria-pressed="${id === chosen}">${name}</button>`,
    )
    .join('');
  $('#lobby').dataset.map = chosen;
  $('#lobby .poster .scene').innerHTML = `<use href="#${scene}"/>`;
  $('#map-about').textContent = about;
}
function renderLobby() {
  renderPresets();
  renderMapPicker();
  $('#third-row').hidden = lobby.mode !== 'local';
  $('#m-bots').classList.toggle('on', lobby.mode === 'bots');
  $('#m-local').classList.toggle('on', lobby.mode === 'local');
  $('#m-online').classList.toggle('on', lobby.mode === 'online');
  $('#cfg-bots').hidden = lobby.mode !== 'bots';
  $('#cfg-local').hidden = lobby.mode !== 'local';
  $('#cfg-online').hidden = lobby.mode !== 'online';
  $('#btn-start').hidden = lobby.mode === 'online';
  for (const m of ['bots', 'local', 'online']) $('#m-' + m).setAttribute('aria-pressed', lobby.mode === m);
  $('#pick-ocol').innerHTML = PLAYER_COLORS.map(
    (c, k) =>
      `<button data-a="ocol" data-v="${k}" aria-label="Cor ${k + 1}" class="${(lobby.ocol || 0) === k ? 'on' : ''}" style="background:${c};min-width:42px;${(lobby.ocol || 0) === k ? 'box-shadow:0 0 0 3px var(--ink)' : ''}"></button>`,
  ).join('');
  $('#pick-face').innerHTML = avatarPicker(lobby.av, PLAYER_COLORS[0]);
  $('#pick-oface').innerHTML = avatarPicker(lobby.av, PLAYER_COLORS[lobby.ocol || 0]);
  $('#pick-bots').innerHTML = [1, 2, 3, 4, 5, 6, 7]
    .map((n) => `<button data-a="nb" data-v="${n}" class="${n === lobby.bots ? 'on' : ''}">${n}</button>`)
    .join('');
  $('#pick-local').innerHTML = [2, 3, 4, 5, 6, 7, 8]
    .map((n) => `<button data-a="nl" data-v="${n}" class="${n === lobby.local ? 'on' : ''}">${n}</button>`)
    .join('');
  document.querySelectorAll('#pick-lvl button').forEach((b) => b.classList.toggle('on', b.dataset.v === lobby.lvl));
  document.querySelectorAll('#names input').forEach((e, k) => (lobby.names[k] = e.value));
  $('#names').innerHTML = Array.from(
    { length: lobby.local },
    (_, k) =>
      `<div><button type="button" class="face" data-a="nextFace" data-v="${k}" aria-label="Trocar o peão de ${escapeHtml(lobby.names[k] || defaultName(k))}: ${AVATARS[faceOf(k)].name}">${avatar({ color: PLAYER_COLORS[k], av: faceOf(k) }, 40)}</button><input class="inp" id="ln${k}" maxlength="14" value="${escapeHtml(lobby.names[k] || defaultName(k))}" autocomplete="off" aria-label="Nome do jogador ${k + 1}"><select class="sel" id="ls${k}" aria-label="Lugar na mesa de ${escapeHtml(lobby.names[k] || defaultName(k))}">${SEATS.map(([v, n]) => `<option value="${v}" ${seatOf(k) === v ? 'selected' : ''}>${n}</option>`).join('')}</select></div>`,
  ).join('');
}

;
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
    t: () =>
      'Toque em Rolar dados, no meio do tabuleiro. Neste tutorial eu combinei os dados pra você cair no lugar certo.',
    el: () => $('#croll'),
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
    t: () => `Conjunto fechado! Repare que suas casas ganharam a sua cor. Agora toque em ${TILES[8].n} no tabuleiro.`,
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
    `<small>Tutorial ${tutorial.k + 1} de ${TUTORIAL_STEPS.length}</small><p>${localize(st0.t())}</p>` +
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

;
// =====================================================================
// FIM DE PARTIDA: classificação, gráfico do patrimônio e títulos
// =====================================================================
/** Guarda o patrimônio de cada um, uma linha por rodada: [rodada, [valores]]. */
function noteWealth() {
  const history = (game.wealth = game.wealth || []);
  const row = [game.round, game.players.map((p) => (p.bk ? 0 : netWorth(p)))];
  if (history.at(-1)?.[0] === game.round) history[history.length - 1] = row;
  else history.push(row);
}

/** Do primeiro ao último: quem ficou, por patrimônio, e depois quem faliu por último. */
function finalRanking() {
  const standing = activePlayers().sort(
    (a, b) => (b.id === game.champ) - (a.id === game.champ) || netWorth(b) - netWorth(a),
  );
  const bankrupted = [...game.out].reverse().map((id) => game.players[id]);
  return [...standing, ...bankrupted];
}
function rankingHTML(ranking) {
  const row = (p, k) =>
    `<li><span class="n">${k + 1}º</span>${avatar(p)}<span class="x">${escapeHtml(p.name)}</span><span>${p.bk ? 'Faliu' : formatMoney(netWorth(p))}</span></li>`;
  return `<ol class="rank">${ranking.map(row).join('')}</ol>`;
}

// ---- gráfico ----
const CHART = { width: 480, height: 210, left: 46, right: 30, top: 12, bottom: 24 };
/** Número redondo logo acima do maior valor, para a escala. */
function niceCeiling(value) {
  const step = 10 ** Math.floor(Math.log10(Math.max(value, 1)));
  return [1, 2, 2.5, 5, 10].map((m) => m * step).find((v) => v >= value);
}
function chartScale(rows) {
  const top = niceCeiling(Math.max(...rows.flatMap(([, values]) => values)));
  const { width, height, left, right, top: y0, bottom } = CHART;
  return {
    top,
    x: (k) => left + (k / Math.max(1, rows.length - 1)) * (width - left - right),
    y: (value) => height - bottom - (Math.max(0, value) / top) * (height - bottom - y0),
  };
}
function wealthChart() {
  const rows = game.wealth || [];
  if (rows.length < 3) return '';
  const { x, y, top } = chartScale(rows),
    last = rows.length - 1;
  const money = (v) => (v >= 1000 ? `${(v / 1000).toLocaleString('pt-BR')} mil` : v);
  const grid = [0, top / 2, top]
    .map(
      (v) =>
        `<path class="grid" d="M${CHART.left} ${y(v)}H${CHART.width - CHART.right}"/><text x="${CHART.left - 6}" y="${y(v) + 4}" text-anchor="end">${money(v)}</text>`,
    )
    .join('');
  const rounds = [0, Math.floor(last / 2), last]
    .map((k) => `<text x="${x(k)}" y="${CHART.height - 6}" text-anchor="middle">${rows[k][0]}</text>`)
    .join('');
  const line = (p) =>
    `<path class="serie" d="M${rows.map(([, values], k) => `${x(k).toFixed(1)} ${y(values[p.id]).toFixed(1)}`).join('L')}" stroke="${p.color}"/>`;
  const faces = [...game.players]
    .sort((a, b) => rows[last][1][a.id] - rows[last][1][b.id])
    .map(
      (p) =>
        `<svg x="${x(last) - 2}" y="${y(rows[last][1][p.id]) - 9}" width="18" height="18" viewBox="0 0 40 40" style="--c:${p.color}"><use href="#av-${safeAvatar(p.av)}"/></svg>`,
    )
    .join('');
  const table = `<details class="numbers"><summary>Ver os números</summary><div class="scroll"><table><thead><tr><th>Rodada</th>${game.players.map((p) => `<th>${escapeHtml(p.name)}</th>`).join('')}</tr></thead><tbody>${rows.map(([round, values]) => `<tr><th>${round}</th>${values.map((v) => `<td>${v.toLocaleString('pt-BR')}</td>`).join('')}</tr>`).join('')}</tbody></table></div></details>`;
  return `<section><h4>Patrimônio por rodada, em R$</h4>
    <div class="chart" id="wchart"><svg viewBox="0 0 ${CHART.width} ${CHART.height}" role="img" aria-label="Patrimônio de cada jogador por rodada. Os números estão na tabela abaixo.">${grid}${rounds}${game.players.map(line).join('')}${faces}<path class="cursor" id="wcursor" hidden/></svg><div class="tipbox" id="wtip" hidden></div></div>${table}</section>`;
}
/** Passar o dedo ou o mouse mostra os valores daquela rodada. */
function followChart(event) {
  const box = event.target.closest?.('#wchart');
  if (!box) return;
  const rows = game.wealth,
    { x } = chartScale(rows),
    area = box.getBoundingClientRect();
  const at = ((event.clientX - area.left) / area.width) * CHART.width,
    k = Math.max(
      0,
      Math.min(rows.length - 1, Math.round(((at - x(0)) / (x(rows.length - 1) - x(0))) * (rows.length - 1))),
    );
  const [round, values] = rows[k];
  const cursor = $('#wcursor'),
    tip = $('#wtip');
  cursor.removeAttribute('hidden');
  cursor.setAttribute('d', `M${x(k)} ${CHART.top}V${CHART.height - CHART.bottom}`);
  tip.hidden = false;
  tip.innerHTML = `<b>Rodada ${round}</b>${[...game.players]
    .sort((a, b) => values[b.id] - values[a.id])
    .map((p) => `<span>${avatar(p, 16)}${escapeHtml(p.name)}<em>${formatMoney(values[p.id])}</em></span>`)
    .join('')}`;
  tip.style[x(k) > CHART.width / 2 ? 'left' : 'right'] = '0';
  tip.style[x(k) > CHART.width / 2 ? 'right' : 'left'] = 'auto';
}
document.addEventListener('pointermove', followChart);
document.addEventListener('pointerdown', followChart);

// ---- títulos ----
const plural = (one, many) => (v) => `${v} ${v === 1 ? one : many}`;
const TITLES = [
  ['Rei do aluguel', (s) => s.rr, (v) => `recebeu ${formatMoney(v)}`],
  ['Bolso furado', (s) => s.rp, (v) => `pagou ${formatMoney(v)} de aluguel`],
  ['Mestre de obras', (s) => s.build, plural('construção', 'construções')],
  ['Mão aberta', (s) => s.buy, plural('compra', 'compras')],
  ['Freguês da Prisão', (s) => s.jail, plural('visita', 'visitas')],
];
function titlesHTML() {
  const rows = TITLES.map(([title, count, describe]) => {
    const best = Math.max(...game.players.map((p) => count(statsOf(p.id))));
    const owners = game.players.filter((p) => count(statsOf(p.id)) === best);
    if (!best || owners.length > 2) return '';
    return `<li>${owners.map((p) => avatar(p, 26)).join('')}<span><b>${title}</b>${owners.map((p) => escapeHtml(p.name)).join(' e ')}, ${describe(best)}</span></li>`;
  });
  const [city, earned] = Object.entries(game.tileRent).sort((a, b) => b[1] - a[1])[0] || [];
  if (city)
    rows.push(
      `<li><i class="sq" style="--g:${tileColor(city)}"></i><span><b>Ponto de ouro</b>${TILES[city].n} rendeu ${formatMoney(earned)}</span></li>`,
    );
  return rows.some(Boolean)
    ? `<section><h4>Títulos da partida</h4><ul class="titles">${rows.join('')}</ul></section>`
    : '';
}

// ---- encerramento ----
function gameOver(reason) {
  game.phase = 'over';
  clearInterval(auctionTimer);
  auctionTimer = null;
  game.auc = null;
  noteWealth();
  const winner = finalRanking()[0];
  log(`${nameTag(winner)} venceu a partida!`);
  playSound('win');
  burst(`${escapeHtml(winner.name)} venceu!`, '', winner.color, true);
  store.del(KEY_SAVE);
  if (NET.on) forgetSeat();
  lastSave = null;
  recordMatch();
  render();
  showResults(
    reason,
    '<button class="btn gold" data-a="again">Jogar de novo</button><button class="btn" data-a="toLobby">Menu</button>',
  );
}
function showResults(reason, buttons) {
  const ranking = finalRanking();
  openModal(
    `<div class="winner">${avatar(ranking[0], 76)}<h3 class="f">${escapeHtml(ranking[0].name)} é dono da ilha</h3>${reason ? `<p>${escapeHtml(reason)}</p>` : ''}</div>
    ${rankingHTML(ranking)}${wealthChart()}${titlesHTML()}<div class="row">${buttons}</div>`,
    { lock: true, kind: 'over' },
  );
}

;
// =====================================================================
// CARREIRA: placar e figurinhas de quem joga neste aparelho.
//    Fica só no navegador. Partidas no mesmo aparelho não contam,
//    porque o jogo não sabe quem é o dono do celular.
// =====================================================================
const KEY_CAREER = 'donoIlha.carreira.v1';
const EMPTY_CAREER = { matches: 0, wins: 0, streak: 0, bestStreak: 0, bestWorth: 0, stickers: [] };

/** Cada figurinha: nome, como ganhar e a condição, conferida no fim da partida. */
const STICKERS = [
  { k: 'estreia', av: 'cara', n: 'Pisou na ilha', d: 'Termine uma partida', when: () => true },
  { k: 'dono', av: 'coroa', n: 'Dono da ilha', d: 'Vença uma partida', when: (m) => m.won },
  { k: 'tres', av: 'boi', n: 'Boi campeão', d: 'Vença três seguidas', when: (m) => m.career.streak >= 3 },
  { k: 'espertos', av: 'gato', n: 'Gato escaldado', d: 'Vença bots Espertos', when: (m) => m.won && m.hardBots },
  {
    k: 'cheia',
    av: 'caranguejo',
    n: 'Caranguejada',
    d: 'Vença com 6 ou mais na mesa',
    when: (m) => m.won && m.table >= 6,
  },
  { k: 'hotel', av: 'palmeira', n: 'Hoteleiro', d: 'Acabe com 3 hotéis de pé', when: (m) => m.hotels >= 3 },
  { k: 'cores', av: 'flor', n: 'Jardim completo', d: 'Acabe com 3 conjuntos fechados', when: (m) => m.sets >= 3 },
  {
    k: 'radiola',
    av: 'radiola',
    n: 'Paredão',
    d: 'Seja dono das 4 radiolas ou aeroportos',
    when: (m) => m.stations === 4,
  },
  {
    k: 'aluguel',
    av: 'chapeu',
    n: 'Coronel',
    d: 'Receba R$ 3.000 de aluguel numa partida',
    when: (m) => m.stats.rr >= 3000,
  },
  {
    k: 'cadeia',
    av: 'bola',
    n: 'Saiu no segundo tempo',
    d: 'Vença depois de ir preso 2 vezes',
    when: (m) => m.won && m.stats.jail >= 2,
  },
  { k: 'missoes', av: 'guara', n: 'Voo certeiro', d: 'Cumpra as 3 missões secretas', when: (m) => m.missions >= 3 },
  { k: 'online', av: 'barco', n: 'Travessia', d: 'Termine uma partida online', when: (m) => m.online },
];

function loadCareer() {
  try {
    const saved = JSON.parse(store.get(KEY_CAREER)) || {};
    const count = (key) => Math.max(0, Math.floor(+saved[key] || 0));
    return {
      ...Object.fromEntries(['matches', 'wins', 'streak', 'bestStreak', 'bestWorth'].map((key) => [key, count(key)])),
      stickers: STICKERS.map((s) => s.k).filter((k) => Array.isArray(saved.stickers) && saved.stickers.includes(k)),
    };
  } catch (e) {
    return { ...EMPTY_CAREER, stickers: [] };
  }
}
/** Quem está jogando neste aparelho, ou null quando não dá para saber. */
function careerPlayer() {
  if (NET.on) return myPlayer() || null;
  return game.cfg.mode === 'bots' ? game.players.find((p) => !p.isBot) || null : null;
}
function recordMatch() {
  const me = careerPlayer();
  if (!me || tutorial) return;
  const career = loadCareer(),
    won = finalRanking()[0] === me;
  career.matches++;
  career.wins += won;
  career.streak = won ? career.streak + 1 : 0;
  career.bestStreak = Math.max(career.bestStreak, career.streak);
  career.bestWorth = Math.max(career.bestWorth, me.bk ? 0 : netWorth(me));
  const match = {
    won,
    career,
    stats: statsOf(me.id),
    table: game.players.length,
    online: NET.on,
    hardBots: game.players.some((p) => p.isBot && isSmart(p)),
    hotels: ownedBy(me.id).filter((i) => game.props[i].h === 5).length,
    sets: closedSets(me.id),
    stations: countKind(me.id, 'air'),
    missions: game.missN?.[me.id] || 0,
  };
  const earned = STICKERS.filter((s) => !career.stickers.includes(s.k) && s.when(match));
  career.stickers.push(...earned.map((s) => s.k));
  store.set(KEY_CAREER, JSON.stringify(career));
  earned.forEach((s, k) =>
    setTimeout(() => toast(`Figurinha nova: <b>${s.n}</b>`, { color: PLAYER_COLORS[2], av: s.av }, 1), 1200 + k * 900),
  );
}
function careerModal() {
  const c = loadCareer();
  const facts = [
    ['Partidas', c.matches],
    ['Vitórias', c.wins],
    ['Maior sequência', c.bestStreak],
    ['Maior patrimônio', formatMoney(c.bestWorth)],
  ];
  openModal(
    `<h3>Seu álbum</h3><dl class="score">${facts.map(([name, value]) => `<div><dt>${name}</dt><dd>${value}</dd></div>`).join('')}</dl>
    <p>${c.stickers.length} de ${STICKERS.length} figurinhas. Contam as partidas contra bots e online.</p>
    <ul class="album">${STICKERS.map((s, k) => {
      const has = c.stickers.includes(s.k);
      return `<li class="${has ? 'has' : ''}">${avatar({ color: has ? PLAYER_COLORS[k % 8] : '#8b8f9a', av: s.av }, 54)}<b>${s.n}</b><small>${s.d}</small><span class="sr">${has ? 'Conquistada' : 'Falta'}</span></li>`;
    }).join('')}</ul><button class="btn gold" data-a="close">Fechar</button>`,
  );
}

;
// =====================================================================
// GRITOS: frases prontas que saem do peão. Servem para quem espera a vez,
//    para quem já faliu e para os bots. Só o número da frase vai pela rede.
// =====================================================================
/** As frases são do mapa. A posição de cada uma na lista diz a situação em que os bots a usam. */
const shouts = () => currentMap().shouts;
const SHOUT_WAIT_MS = 2500;
/** O que os bots dizem em cada situação. */
const BOT_SHOUTS = { paid: [5, 6, 8], broke: [1, 9], rich: [2, 3] };
const lastShoutAt = {};

/** Quem fala por este aparelho: no online, o dono dele; senão, quem está na vez ou o único humano. */
function speaker() {
  if (NET.on) return myPlayer();
  const humans = game.players.filter((p) => !p.isBot);
  return humans.length > 1 && !currentPlayer().isBot ? currentPlayer() : humans[0];
}
function shoutModal() {
  if (!speaker()) return;
  openModal(
    `<h3>Falar pra mesa</h3><div class="shouts">${shouts()
      .map((text, k) => `<button data-a="shout" data-v="${k}">${text}</button>`)
      .join('')}</div>`,
    { kind: 'shouts' },
  );
}
/** Mostra o balão e, no anfitrião, avisa os outros aparelhos. Devolve false se for cedo demais. */
function shout(pid, index) {
  const player = game?.players[pid];
  if (!player || !shouts()[index]) return false;
  const now = Date.now();
  if (now - (lastShoutAt[pid] || 0) < SHOUT_WAIT_MS) return false;
  lastShoutAt[pid] = now;
  if (NET.role === 'host') {
    netFx({ k: 'r', p: pid, v: index });
    netPush();
  }
  showShout(player, shouts()[index]);
  return true;
}
/** O peão pode estar fora da tela (falido, ou com o tabuleiro aproximado em outro canto). */
function tokenInView(player) {
  const token = player.bk ? null : $(`#tok [data-p="${player.id}"]`);
  if (!token) return null;
  const at = token.getBoundingClientRect(),
    area = $('#barea').getBoundingClientRect();
  return at.top >= area.top && at.bottom <= area.bottom && at.left >= area.left && at.right <= area.right
    ? token
    : null;
}
function showShout(player, text) {
  const anchor = tokenInView(player) || $(`#chips [data-id="${player.id}"]`);
  const box = anchor?.getBoundingClientRect();
  if (!box?.width) return;
  const balloon = document.createElement('div');
  balloon.className = 'balloon';
  balloon.style.setProperty('--c', player.color);
  balloon.innerHTML = `${avatar(player, 24)}<span>${escapeHtml(text)}</span>`;
  $('#balloons').appendChild(balloon);
  const half = balloon.offsetWidth / 2 + 6,
    middle = box.left + box.width / 2;
  balloon.style.left = `${Math.min(innerWidth - half, Math.max(half, middle))}px`;
  balloon.style.top = `${Math.max(balloon.offsetHeight + 12, box.top)}px`;
  playSound('shout');
  setTimeout(() => balloon.remove(), 2600);
}
/** De vez em quando o bot comenta o que acabou de acontecer com ele. */
function botComment(player, mood) {
  if (!player.isBot || player.bk || randomInt(5) > 1) return;
  const options = BOT_SHOUTS[mood];
  schedule(() => shout(player.id, options[randomInt(options.length)]), 500);
}

;
// =====================================================================
// PROPAGANDA: só entre uma partida e outra, nunca durante a vez.
//    Desligada por padrão. Quem liga é postar/montar.js, que põe o código
//    do Google na página. Sem esse código, tudo aqui segue direto.
//    Guia do Google: https://developers.google.com/ad-placement/apis
// =====================================================================
const AD_WAIT_MS = 3000; // sem resposta nesse tempo, a partida começa sem anúncio
let adsOn = document.querySelector('meta[name="anuncios"]')?.content === 'adsense',
  adsReady = false,
  adPlaying = false,
  adPending = false,
  matchesStarted = 0;

if (adsOn) {
  window.adsbygoogle = window.adsbygoogle || [];
  window.adsbygoogle.push({ preloadAdBreaks: 'on', sound: 'on', onReady: () => (adsReady = true) });
}

/** Mostra um anúncio, se houver, e depois chama "next" uma única vez. */
function showAdBreak(name, next) {
  if (adPending) return;
  if (!adsOn || !adsReady) return next();
  adPending = true;
  const finish = () => {
    if (!adPending) return;
    adPending = adPlaying = false;
    next();
  };
  window.adsbygoogle.push({
    type: 'start',
    name,
    beforeAd: () => (adPlaying = true),
    afterAd: () => (adPlaying = false),
    adBreakDone: finish,
  });
  setTimeout(() => {
    if (!adPlaying) finish();
  }, AD_WAIT_MS);
}

/** A primeira partida da visita começa sem anúncio, e o mapa 18+ nunca tem: o Google não aceita. */
function startWithAd(start) {
  const adult = MAPS[mapOrDefault($('#r-map').value)].adult;
  if (matchesStarted++ && !adult) showAdBreak('nova_partida', start);
  else start();
}

;
// =====================================================================
// SAIR SEM QUERER: o botão voltar do celular e fechar a aba
// =====================================================================
const matchRunning = () => !!game && game.phase !== 'over';
/** Põe um passo a mais no histórico: o primeiro "voltar" cai aqui, não fora do jogo. */
function holdBack() {
  try {
    if (!history.state?.match) history.pushState({ match: 1 }, '');
  } catch (e) {} // página aberta como arquivo ou dentro de outra
}
function releaseBack() {
  try {
    if (history.state?.match) history.back();
  } catch (e) {}
}
addEventListener('popstate', () => {
  if (!matchRunning()) return;
  holdBack();
  if (modalLock) return; // carta, leilão e proposta esperam resposta
  if (!$('#ov').hidden) closeModal();
  else if (NET.on) ACTIONS.quitAsk();
  else menuModal();
});
addEventListener('beforeunload', (e) => {
  if (NET.on && NET.started && matchRunning()) e.preventDefault();
});

;
// =====================================================================
// AÇÕES DOS BOTÕES (um único ouvinte de clique)
// =====================================================================
/** A vez é de um humano, e a jogada vem do aparelho dele. */
const canAct = () => !!game && !currentPlayer().isBot && (NET.exec || isMine(currentPlayer()));
const ACTIONS = {
  mode: (d) => {
    lobby.mode = d.v;
    renderLobby();
    if (d.v === 'online') warmUpRooms();
  },
  nb: (d) => {
    lobby.bots = +d.v;
    renderLobby();
  },
  nl: (d) => {
    lobby.local = +d.v;
    lobby.seats = [];
    renderLobby();
  },
  preset: (d) => applyPreset(d.v),
  map: (d) => {
    $('#r-map').value = d.v;
    renderMapPicker();
  },
  album: () => careerModal(),
  story: () => storyModal(),
  shoutAsk: () => shoutModal(),
  shout: (d) => {
    closeModal();
    if (NET.role === 'client') netAct('shout', { v: +d.v });
    else shout(speaker()?.id, +d.v);
  },
  pickAvatar: (d) => {
    lobby.av = safeAvatar(d.v);
    renderLobby();
  },
  nextFace: (d) => {
    const at = AVATAR_KEYS.indexOf(faceOf(+d.v));
    lobby.faces[+d.v] = AVATAR_KEYS[(at + 1) % AVATAR_KEYS.length];
    renderLobby();
  },
  lvl: (d) => {
    lobby.lvl = d.v;
    renderLobby();
  },
  start: () => startWithAd(startGame),
  resetCfg: () => resetLobby(),
  resume: () => {
    if (resumeSaved(store.get(KEY_SAVE))) return;
    store.del(KEY_SAVE);
    toLobby();
    ltoast('A partida salva estava corrompida e foi apagada.');
  },
  again: () => {
    const s = lastSetup || { cfg: game.cfg, name: game.players.find((p) => !p.isBot)?.name };
    startWithAd(() => launch(newState(s.cfg, makePlayers(s.cfg, s.name))));
  },
  toLobby: () => toLobby(),
  help: () => {
    closeModal();
    helpModal();
  },
  menu: () => menuModal(),
  sound: () => {
    muted = !muted;
    store.set(KEY_SOUND, muted ? '0' : '1');
    renderSoundIcon();
    if (!muted) playSound('click');
  },
  abandonAsk: () =>
    openModal(
      `<h3>Abandonar a partida?</h3><p>O jogo salvo será apagado.</p><div class="row"><button class="btn" data-a="close">Voltar</button><button class="btn bad" data-a="abandon">Abandonar</button></div>`,
    ),
  quitAsk: () =>
    openModal(
      `<h3>Quer sair mesmo?</h3><p>Se sair sem querer, toque em Voltar para a sala, na tela inicial, em até 1 minuto e meio. Depois disso suas cidades voltam ao banco e os outros podem comprar.</p><div class="row"><button class="btn gold" data-a="close">Ficar</button><button class="btn bad" data-a="quit">Sair</button></div>`,
    ),
  quit: () => quitMatch(),
  abandon: () => {
    store.del(KEY_SAVE);
    lastSave = null;
    toLobby();
  },
  close: () => closeModal(),
  roll: () => {
    if (!canAct()) return;
    seeTip(currentPlayer().jail ? 'jail' : 'roll');
    roll();
  },
  tipOk: (d) => {
    seeTip(d.k);
    renderTip();
  },
  tipOff: () => {
    game.cfg.tips = false;
    save();
    renderTip();
  },
  tipsReset: () => {
    tipsSeen.clear();
    store.del(KEY_TIPS);
    if (game) {
      game.cfg.tips = true;
      save();
      renderTip();
    }
    closeModal();
  },
  turbo: () => {
    turbo = !turbo;
    store.set(KEY_TURBO, turbo ? '1' : '0');
    renderPanel();
  },
  zoom: () => {
    if (game) setZoom(!zoom);
  },
  skin: () => skinModal(),
  setSkin: (d) => {
    applySkin(d.v);
    skinModal();
  },
  bail: () => {
    if (!canAct()) return;
    seeTip('jail');
    payBail();
  },
  free: () => canAct() && useFree(),
  buy: () => canAct() && buy(),
  skip: () => canAct() && skipBuy(),
  pass: () => canAct() && passBuy(),
  ferry: () => canAct() && ferryModal(),
  ferryGo: (d) => canAct() && takeFerry(+d.i),
  take: () => canAct() && takeOver(),
  end: () => {
    if (!canAct() || game.phase !== 'end') return;
    seeTip('end');
    finishTurn();
  },
  bkAsk: () =>
    openModal(
      `<h3>Declarar falência?</h3><p>Você sai da partida e suas cidades voltam ao banco, sem dono.</p><div class="row"><button class="btn" data-a="close">Voltar</button><button class="btn bad" data-a="bkYes">Declarar falência</button></div>`,
    ),
  bkYes: () => {
    if (!canAct() || game.phase !== 'debt') return;
    closeModal(true);
    bankrupt(currentPlayer());
  },
  tile: (d) => {
    if (!game) return;
    const i = +d.i;
    if (isOwn(i)) propCard(i);
    else specialCard(i);
  },
  qty: (d) => {
    pickedHouses = { [d.id]: +d.v };
    refreshModal();
  },
  build: (d) => {
    if (!canManageNow()) return;
    const t = TILES[+d.i];
    if (t?.k !== 'prop' || !buildMany(currentPlayer().id, t.g, +d.n || 1, +d.i)) return;
    pickedHouses = {};
    afterManage();
    refreshModal();
  },
  sell: (d) => {
    if (!canManageNow()) return;
    const t = TILES[+d.i];
    if (t?.k !== 'prop' || !sellMany(currentPlayer().id, t.g, +d.n || 1, +d.i)) return;
    pickedHouses = {};
    afterManage();
    refreshModal();
  },
  mort: (d) => {
    if (!canManageNow()) return;
    mortgageCity(currentPlayer().id, +d.i) && (afterManage(), refreshModal());
  },
  bround: (d) => {
    if (!canManageNow()) return;
    const n = buildMany(currentPlayer().id, +d.g, +d.n || 1);
    pickedHouses = {};
    if (!n) ltoast('Não deu pra construir: falta dinheiro ou o conjunto tem hipoteca.');
    afterManage();
    refreshModal();
  },
  sround: (d) => {
    if (!canManageNow()) return;
    sellMany(currentPlayer().id, +d.g, +d.n || 1);
    pickedHouses = {};
    afterManage();
    refreshModal();
  },
  sellcAsk: (d) => {
    const i = +d.i;
    if (!game || !canManageNow()) return;
    openModal(
      `<h3>Vender ${TILES[i].n} ao banco?</h3><p>Você recebe ${formatMoney(bankValue(i))} e a cidade volta a ficar sem dono${game.props[i].m ? ' (como já estava hipotecada, o banco paga só 20% do preço)' : ''}. Não dá pra desfazer.</p><div class="row"><button class="btn" data-a="tile" data-i="${i}">Voltar</button><button class="btn bad" data-a="sellc" data-i="${i}">Vender por ${formatMoney(bankValue(i))}</button></div>`,
    );
  },
  sellc: (d) => {
    if (!canManageNow()) return;
    const i = +d.i,
      pid = currentPlayer().id;
    if (sellCity(pid, i)) {
      afterManage();
      if (isMine(game.players[pid])) portfolio(pid);
    }
  },
  unmort: (d) => {
    if (!canManageNow()) return;
    redeemCity(currentPlayer().id, +d.i) && (afterManage(), refreshModal());
  },
  mine: () => {
    const p = NET.on ? myPlayer() : game.cfg.mode === 'bots' ? game.players.find((q) => !q.isBot) : currentPlayer();
    if (p) portfolio(p.id);
    else ltoast('Você está assistindo.');
  },
  player: (d) => portfolio(+d.id),
  trade: () => openTrade(),
  askFor: (d) => {
    const i = +d.i,
      me = tradeProposer(),
      owner = game?.props[i]?.o;
    openTrade();
    if (game.auc || !me || me.bk || owner == null || owner === me.id) return;
    tradeDraft = { from: me.id, to: owner, give: [], get: tradable(i) ? [i] : [], gm: 0, wm: 0, note: '', tab: 'new' };
    renderTrade();
    $('#sheet .pi.sel')?.scrollIntoView?.({ block: 'nearest' });
  },
  tFrom: (d) => {
    const f = +d.id;
    const o = activePlayers().find((p) => p.id !== f);
    tradeDraft = {
      from: f,
      to: tradeDraft.to !== f ? tradeDraft.to : o ? o.id : tradeDraft.to,
      give: [],
      get: [],
      gm: 0,
      wm: 0,
      note: '',
    };
    renderTrade();
  },
  tTab: (d) => {
    if (!tradeDraft) return;
    tradeDraft.tab = ['in', 'all'].includes(d.v) ? d.v : 'new';
    renderTrade();
  },
  tqAcc: (d) => {
    const me = myPlayer();
    if (me) answerQueued(me.id, +d.n, 'acc');
    if (tradeDraft) renderTrade();
  },
  tqRej: (d) => {
    const me = myPlayer();
    if (me) answerQueued(me.id, +d.n, 'rej');
    if (tradeDraft) renderTrade();
  },
  tqCan: (d) => {
    const me = myPlayer();
    if (me) answerQueued(me.id, +d.n, 'can');
    if (tradeDraft) renderTrade();
  },
  tqRen: (d) => {
    const q = (game.tq || []).find((x) => x.n === +d.n);
    const me = myPlayer();
    if (!q || !me || q.to !== me.id) return;
    tradeDraft = {
      from: q.to,
      to: q.from,
      give: [...q.get],
      get: [...q.give],
      gm: q.wm,
      wm: q.gm,
      note: '',
      counter: null,
      rev: true,
      rep: q.n,
    };
    renderTrade();
    ltoast('Mude o que quiser e envie de volta');
  },
  tTo: (d) => {
    tradeDraft.to = +d.id;
    tradeDraft.get = [];
    tradeDraft.wm = 0;
    tradeDraft.note = '';
    tradeDraft.counter = null;
    renderTrade();
  },
  tTog: (d) => {
    const i = +d.i,
      arr = d.s === 'g' ? tradeDraft.give : tradeDraft.get,
      k = arr.indexOf(i);
    k < 0 ? arr.push(i) : arr.splice(k, 1);
    tradeDraft.note = '';
    tradeDraft.counter = null;
    renderTrade();
  },
  tSend: () => sendTrade(),
  tRenego: () => {
    const d = tradeDraft;
    if (!d) return;
    closeModal(true);
    tradeDraft = {
      from: d.to,
      to: d.from,
      give: [...d.get],
      get: [...d.give],
      gm: d.wm,
      wm: d.gm,
      note: '',
      counter: null,
      rev: true,
    };
    ltoast('Mude o que quiser e envie de volta');
    renderTrade();
  },
  tutStart: () => startTutorial(),
  rotOff: () => {
    if (game) {
      game.cfg.rot = false;
      save();
    }
    manualRotation = null;
    closeModal(true);
    setRotation(0);
    requestAnimationFrame(() => {
      renderTokens();
      follow();
    });
    ltoast('A tela não vai mais girar');
  },
  rotate: () => {
    const o = [0, 90, 180, -90];
    manualRotation = o[(o.indexOf(rotation) + 1) % 4];
    closeModal(true);
    applyRotation(currentPlayer(), true);
    requestAnimationFrame(() => {
      renderTokens();
      follow();
    });
  },
  tutNext: () => nextTutorialStep(),
  tutDone: () => {
    endTutorial();
    playSound('win');
    toast('Bom jogo!');
  },
  tutLobby: () => {
    endTutorial();
    toLobby();
  },
  tEdit: () => {
    const c = tradeDraft && tradeDraft.counter;
    if (!c) return;
    Object.assign(tradeDraft, { give: [...c.give], get: [...c.get], gm: c.gm, wm: c.wm, note: '', counter: null });
    renderTrade();
    ltoast('Contraproposta carregada: mude o que quiser e envie de novo');
  },
  offerAsk: () => offerAsk(),
  offerSend: () => offerSend(),
  tCounter: () => {
    const c = tradeDraft && tradeDraft.counter;
    if (!c || game.phase === 'auction') return;
    closeDeal({ ...c, from: tradeDraft.from, to: tradeDraft.to });
  },
  tAccept: () => {
    applyRotation(currentPlayer(), true);
    closeDeal(tradeDraft);
  },
  tReject: () => {
    const th = game.players[tradeDraft.to];
    closeModal(true);
    applyRotation(game.players[tradeDraft.from], true);
    toast(`${escapeHtml(th.name)} recusou`, th);
    tradeDraft.note = `${escapeHtml(th.name)} recusou.`;
    tradeDraft.noteOk = false;
    renderTrade();
  },
  offerYes: () => answerOffer(true),
  offerNo: () => answerOffer(false),
  bid: (d) => placeBid(+d.id, +d.v),
  reopenAuc: () => {
    if (game.auc) openAuction();
  },
  cardOk: () => {
    const f = pendingCard;
    pendingCard = null;
    closeModal(true);
    f && f();
  },
};
function refreshModal() {
  if (modalKind === 'prop') propCard(modalRef);
  else if (modalKind === 'port') portfolio(modalRef);
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-a]');
  if (!b || b.disabled) return;
  if (NET.on && netIntercept(b.dataset.a, b.dataset)) return;
  const f = ACTIONS[b.dataset.a];
  if (!f) return;
  if (['roll', 'buy', 'end', 'close', 'start', 'skip'].includes(b.dataset.a)) playSound('click');
  f(b.dataset, b, e);
});
document.addEventListener('input', (e) => {
  if (!tradeDraft && e.target.id !== 'rg-ask') return;
  if (e.target.id === 'rg-ask' && game && game.offer) {
    game.offer.ask = +e.target.value;
    $('#askv').textContent = formatMoney(game.offer.ask);
    return;
  }
  if (e.target.id === 'rg-gm') {
    tradeDraft.gm = +e.target.value;
    $('#gmv').textContent = formatMoney(tradeDraft.gm);
  } else if (e.target.id === 'rg-wm') {
    tradeDraft.wm = +e.target.value;
    $('#wmv').textContent = formatMoney(tradeDraft.wm);
  } else return;
  tradeDraft.note = '';
  tradeDraft.counter = null;
  const tn = $('#tnote');
  if (tn) tn.remove();
  const s = $('#tsend');
  if (s) s.disabled = !tradeDraft.give.length && !tradeDraft.get.length && tradeDraft.gm === tradeDraft.wm;
});
document.addEventListener('keydown', (e) => {
  if ($('#ov').hidden) return;
  if (e.key === 'Escape') return closeModal();
  if (e.key !== 'Tab') return;
  // Tab circula só dentro da janela aberta
  const stops = [...$('#sheet').querySelectorAll('button:not(:disabled), input:not(:disabled), select')],
    first = stops[0],
    last = stops[stops.length - 1],
    at = document.activeElement;
  if (!first) return e.preventDefault();
  if (e.shiftKey ? at === first || at === $('#sheet') : at === last) {
    e.preventDefault();
    (e.shiftKey ? last : first).focus();
  }
});
$('#ov').addEventListener('click', (e) => {
  if (e.target.id === 'ov') closeModal();
});
document.addEventListener('change', (e) => {
  if (e.target.id === 'r-skin') applySkin(e.target.value);
  if (e.target.closest('.groups')) renderPresets();
  const m = /^ls(\d)$/.exec(e.target.id);
  if (m) lobby.seats[+m[1]] = e.target.value;
});
// Pinça: bloqueia o zoom do navegador e aplica zoom só no tabuleiro
{
  const ba = $('#barea');
  let pd = 0,
    z0 = 1;
  const dist = (e) =>
    Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
  const mid = (e) => {
    const r = ba.getBoundingClientRect();
    return [
      (e.touches[0].clientX + e.touches[1].clientX) / 2 - r.left,
      (e.touches[0].clientY + e.touches[1].clientY) / 2 - r.top,
    ];
  };
  document.addEventListener(
    'touchmove',
    (e) => {
      if (e.touches.length > 1) e.preventDefault();
    },
    { passive: false },
  );
  for (const g of ['gesturestart', 'gesturechange', 'gestureend'])
    document.addEventListener(g, (e) => e.preventDefault(), { passive: false });
  ba.addEventListener(
    'touchstart',
    (e) => {
      if (e.touches.length === 2 && game) {
        pd = dist(e);
        z0 = zoomLevel;
        pinching = true;
      }
    },
    { passive: true },
  );
  ba.addEventListener(
    'touchmove',
    (e) => {
      if (!pd || e.touches.length !== 2 || !game) return;
      e.preventDefault();
      if (rotation) {
        applyZoom((z0 * dist(e)) / pd);
        return;
      }
      const [mx, my] = mid(e);
      applyZoom((z0 * dist(e)) / pd, mx, my);
    },
    { passive: false },
  );
  ba.addEventListener(
    'touchend',
    (e) => {
      if (e.touches.length < 2 && pd) {
        pd = 0;
        pinching = false;
        store.set(KEY_ZOOM, zoom ? '1' : '0');
        seeTip('zoom');
      }
    },
    { passive: true },
  );
}
function renderSoundIcon() {
  $('#btn-snd').innerHTML = muted ? ICON.sndOff : ICON.sndOn;
}
let followTimer = null;
const boardObserver = new ResizeObserver(() => {
  renderTokens();
  clearTimeout(followTimer);
  followTimer = setTimeout(follow, 60);
});
boardObserver.observe($('#board'));

;
// =====================================================================
// SALA: o que é igual em qualquer servidor.
//    Imita a "room" do Claude: cada aparelho publica a própria presença e
//    vê a dos outros. Quem herda só precisa saber enviar e fechar:
//      send(presence) -> true se chegou     close()
//    Usada por firebase-room.js e servidor/sala.js.
// =====================================================================
const ROOM_RETRY_MS = 400;
class BaseRoom {
  constructor() {
    this.me = null;
    this.presenceData = {};
    this.snapshot = [];
    this.peerListeners = new Set();
    this.connectionListeners = new Set();
    this.online = false;
    this.closed = false;
    this.sending = false;
    this.dirty = false;
  }

  /** Recebe a lista completa de aparelhos: [{ peer, presence, updatedAt }]. */
  receive(list) {
    const before = new Set(this.snapshot.map((p) => p.peer));
    this.snapshot = list.map(({ peer, presence, updatedAt }) => {
      const isMe = peer === this.me;
      return Object.freeze({
        peer,
        isMe,
        sameTab: isMe,
        kind: 'viewer',
        guest: false,
        presence: isMe ? this.presenceData : presence,
        updatedAt,
      });
    });
    this.notify(this.snapshot.filter((p) => !before.has(p.peer)));
  }

  notify(joined = []) {
    const change = { peers: this.snapshot, joined, left: [], updated: this.snapshot };
    setTimeout(() => this.peerListeners.forEach((listener) => listener(change)), 0);
  }

  setOnline(value) {
    if (this.online === value) return;
    this.online = value;
    this.connectionListeners.forEach((listener) => listener(value));
  }

  /** Um envio por vez e sempre o estado mais novo: um pacote atrasado nunca apaga o seguinte. */
  async queueSend() {
    this.dirty = true;
    if (this.sending) return;
    this.sending = true;
    while (this.dirty && this.online && !this.closed) {
      this.dirty = false;
      const ok = await this.send(this.presenceData).catch(() => false);
      if (!ok) {
        this.dirty = true;
        await new Promise((r) => setTimeout(r, ROOM_RETRY_MS));
      }
    }
    this.sending = false;
  }

  async presence(patch) {
    const next = { ...this.presenceData, ...patch };
    for (const key in next) if (next[key] === null) delete next[key];
    this.presenceData = next;
    this.snapshot = this.snapshot.map((p) => (p.isMe ? Object.freeze({ ...p, presence: next }) : p));
    this.notify();
    this.queueSend();
  }

  peers() {
    return this.snapshot;
  }

  connected() {
    return this.online;
  }

  onPeers(listener) {
    this.peerListeners.add(listener);
    setTimeout(() => listener({ peers: this.snapshot, joined: this.snapshot, left: [], updated: [] }), 0);
    return () => this.peerListeners.delete(listener);
  }

  onConnection(listener) {
    this.connectionListeners.add(listener);
    setTimeout(() => listener(this.online), 0);
    return () => this.connectionListeners.delete(listener);
  }

  async leave() {
    if (this.closed) return;
    this.closed = true;
    this.close();
  }
}

const roomSlug = (name) =>
  String(name)
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, '')
    .slice(0, 40);

;
// Dados do seu projeto no Firebase. Com "null", o online pelo Firebase fica desligado.
// Troque null pelo { ... } que o Firebase mostra em Configurações do projeto > Seus apps.
// Esses dados são públicos mesmo: quem protege as salas é firebase/database.rules.json.
const FIREBASE_CONFIG = {
  apiKey: 'AIzaSyCnG6-9mJWgd8o0WDUlBLfWMMDn9esPnOI',
  authDomain: 'dono-da-ilha.firebaseapp.com',
  databaseURL: 'https://dono-da-ilha-default-rtdb.firebaseio.com',
  projectId: 'dono-da-ilha',
  appId: '1:667826840740:web:b8ebf55f96296d85ee7231',
};

;
// =====================================================================
// SALA NO FIREBASE (Realtime Database)
//    salas/<sala>/<aparelho> = { p: presença em JSON, t: hora do servidor }
//    Quem pode ler e escrever está em firebase/database.rules.json. Cada
//    aparelho entra com uma conta anônima e só mexe no próprio espaço.
//    O código do Firebase só é baixado quando alguém abre o online.
// =====================================================================
const FIREBASE_SDK = 'https://www.gstatic.com/firebasejs/13.5.1/';
const FIREBASE_JOIN_MS = 20000;
/** O Firebase espera cada vez mais para tentar de novo, até 5 minutos. Aqui ele tenta pelo menos neste ritmo. */
const RECONNECT_MS = 15000;
/** Esperas entre uma tentativa e outra quando a internet corta a conexão. */
const RETRY_WAITS_MS = [200, 400, 800, 1500, 2500, 4000];

/** Repete a tarefa se a falha for de internet. Recusa do Firebase (outro código de erro) não adianta repetir. */
async function insist(task) {
  for (let tries = 0; ; tries++) {
    try {
      return await task();
    } catch (error) {
      const refused = error.code && error.code !== 'auth/network-request-failed';
      if (refused || tries >= RETRY_WAITS_MS.length) throw error;
      await new Promise((resolve) => setTimeout(resolve, RETRY_WAITS_MS[tries]));
    }
  }
}
/** Deixa o arquivo guardado no navegador. O import() não serve para tentar de novo: o Chrome repete a primeira falha. */
const cacheFile = (url) =>
  insist(async () => {
    const answer = await fetch(url);
    if (!answer.ok) throw new Error('HTTP ' + answer.status);
    await answer.arrayBuffer();
    return url;
  });

let firebasePromise = null;
/** Baixa o Firebase e devolve só as funções que a sala usa. */
function loadFirebase() {
  if (!firebasePromise)
    firebasePromise = Promise.all(
      ['app', 'auth', 'database'].map((part) => cacheFile(`${FIREBASE_SDK}firebase-${part}.js`)),
    )
      .then((urls) => Promise.all(urls.map((url) => import(url))))
      .then(([app, auth, database]) => {
        // Depois de uma queda, o Firebase trocaria o WebSocket por um caminho que a CSP bloqueia, e gravaria
        // essa escolha no aparelho: ele não entraria mais em sala nenhuma.
        database.forceWebSockets();
        return { ...app, ...auth, ...database };
      });
  firebasePromise.catch(() => (firebasePromise = null)); // sem internet: a próxima tentativa baixa de novo
  return firebasePromise;
}

const readPresence = (text) => {
  try {
    const value = JSON.parse(text);
    return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
  } catch (e) {
    return {};
  }
};

class FirebaseRoom extends BaseRoom {
  constructor(name, sdk) {
    super();
    this.name = name;
    this.sdk = sdk;
    this.privatePresence = false; // todos leem tudo: as missões vão criptografadas (secrets.js)
    this.stops = [];
  }

  async open() {
    const { sdk } = this;
    // Conta nova a cada entrada, só na memória: duas abas nunca viram o mesmo aparelho.
    this.project = sdk.initializeApp(FIREBASE_CONFIG, randomId());
    const auth = sdk.initializeAuth(this.project, { persistence: sdk.inMemoryPersistence });
    const db = (this.db = sdk.getDatabase(this.project));
    try {
      this.user = (await insist(() => sdk.signInAnonymously(auth))).user;
    } catch (error) {
      sdk.deleteApp(this.project).catch(() => {});
      throw error;
    }
    this.me = this.user.uid;
    this.seat = sdk.ref(db, `salas/${this.name}/${this.me}`);
    await new Promise((resolve, reject) => {
      const timeout = setTimeout(() => fail(new Error('O Firebase não respondeu')), FIREBASE_JOIN_MS);
      const fail = (error) => {
        clearTimeout(timeout);
        this.leave();
        reject(error);
      };
      this.stops.push(
        sdk.onValue(sdk.ref(db, '.info/connected'), (snap) => this.connectionChanged(snap.val() === true)),
        sdk.onValue(
          sdk.ref(db, `salas/${this.name}`),
          (snap) => {
            const seats = snap.val() || {};
            // A limpeza de uma queda antiga pode apagar este aparelho depois que ele já voltou.
            if (!seats[this.me]) return this.queueSend();
            this.receive(
              Object.entries(seats).map(([peer, seat]) => ({
                peer,
                presence: readPresence(seat?.p),
                updatedAt: Number(seat?.t) || 0,
              })),
            );
            clearTimeout(timeout);
            resolve();
          },
          fail,
        ),
      );
    });
    addEventListener('pagehide', () => this.leave());
    return this;
  }

  async connectionChanged(connected) {
    if (this.closed) return;
    clearInterval(this.reconnecting);
    if (!connected) {
      this.reconnecting = setInterval(() => this.reconnect(), RECONNECT_MS);
      return this.setOnline(false);
    }
    // Primeiro combina a saída, depois aparece: se a internet cair, o Firebase tira este aparelho da sala.
    await this.sdk
      .onDisconnect(this.seat)
      .remove()
      .catch(() => {});
    this.setOnline(true);
    this.queueSend();
  }

  reconnect() {
    this.sdk.goOffline(this.db);
    this.sdk.goOnline(this.db);
  }

  async send(presence) {
    await this.sdk.set(this.seat, { p: JSON.stringify(presence), t: this.sdk.serverTimestamp() });
    return true;
  }

  close() {
    const { sdk } = this;
    clearInterval(this.reconnecting);
    this.stops.forEach((stop) => stop());
    // Sai da sala, apaga a conta anônima e fecha a conexão: o plano grátis aceita poucas ao mesmo tempo.
    sdk
      .remove(this.seat)
      .then(() => this.user.delete())
      .catch(() => {})
      .then(() => sdk.deleteApp(this.project))
      .catch(() => {});
  }
}

const firebaseRooms = {
  join: async (name) => new FirebaseRoom(roomSlug(name), await loadFirebase()).open(),
};

;
// =====================================================================
// ESTADO DA PARTIDA NO ONLINE: compactar para enviar, conferir ao receber
// =====================================================================
const MAX_STATE = 3100; // bytes. A sala recusa mais de 4 KB por aparelho, e chaves e missões também contam
const PAID_CODE = { compra: 'c', leilão: 'l', troca: 't', negociação: 'n', falência: 'f', presente: 'p', tomada: 'k' },
  PAID_NAME = { c: 'compra', l: 'leilão', t: 'troca', n: 'negociação', f: 'falência', p: 'presente', k: 'tomada' };
function pack() {
  const c = game.cfg;
  const g = {
    t: game.turn,
    ph: game.phase,
    d: game.dice,
    dn: game.doubles,
    ag: game.again ? 1 : 0,
    pot: game.pot,
    r: game.round,
    l: game.land,
    rn: game.rollN || 0,
    cf: [
      c.x2 ? 1 : 0,
      c.pot ? 1 : 0,
      c.auc ? 1 : 0,
      c.jail ? 1 : 0,
      c.mort ? 1 : 0,
      c.even ? 1 : 0,
      c.lim || 0,
      c.map || 'br',
      c.timer || 0,
      c.take ? 1 : 0,
      c.fest ? 1 : 0,
      c.ferry ? 1 : 0,
      c.miss ? 1 : 0,
      c.boi ? 1 : 0,
      c.lvl === 'hard' ? 1 : 0,
      c.trio ? 1 : 0,
    ],
    fe: game.fest ? [game.fest.i, game.fest.g] : 0,
    fo: game.ferryOk == null ? -1 : game.ferryOk,
    fd: game.ferried ? 1 : 0,
    bo: game.boi || 0,
    mn: game.missN || {},
    tq: (game.tq || []).map((q) => [q.n, q.from, q.to, q.give, q.get, q.gm, q.wm]),
    tk: game.takeOk == null ? -1 : game.takeOk,
    bg: game.big ? 1 : 0,
    db: game.debts.map((d) => [d.to, d.amt]),
    P: game.players.map((p) => [
      p.name,
      p.color,
      p.money,
      p.pos,
      p.jail ? 1 : 0,
      p.jt,
      p.free.map((f) => f.d).join(''),
      p.bk ? (p.left ? 2 : 1) : 0, // 2: saiu da partida
      p.isBot ? 1 : 0,
      p.cid || '',
      AVATAR_KEYS.indexOf(p.av),
      p.out ? 1 : 0, // tocou em Sair e ainda pode voltar
    ]),
    O: OWNABLE.map((i) => {
      const P = game.props[i];
      return (P.o == null ? '-' : P.o) + '' + P.h + (P.m ? 1 : 0);
    }).join(''),
    pd: OWNABLE.map((i) => {
      const x = game.paid[i];
      return x && x.p === game.props[i].o ? [x.v, PAID_CODE[x.h] || 't'] : 0;
    }),
    L: game.log.slice(0, 8),
    out: game.out,
    ch: game.champ ?? -1,
    A: game.auc ? { i: game.auc.i, b: game.auc.bid, ld: game.auc.lead, lf: Math.max(0, game.auc.end - Date.now()) } : 0,
    OF: game.offer
      ? { f: game.offer.from, to: game.offer.to, i: game.offer.i, c: game.offer.cash, fi: game.offer.final ? 1 : 0 }
      : 0,
    U: game.ui || 0,
    TR: game.tr || 0,
    FX: NET.fx,
    cl: game.cfg.timer && game.dl ? Math.max(0, game.dl - Date.now()) : 0,
    ST: game.players.map((p) => {
      const s = statsOf(p.id);
      return [s.rp, s.rr, s.buy, s.build, s.jail];
    }),
    RT: game.tileRent,
  };
  // Passou do limite: abre mão primeiro do que só enfeita.
  const size = () => new TextEncoder().encode(JSON.stringify(g)).length;
  while (size() > MAX_STATE && g.L.length > 3) g.L.pop();
  if (size() > MAX_STATE) g.RT = 0;
  if (size() > MAX_STATE) g.FX = NET.fx.slice(-1);
  if (size() > MAX_STATE) g.pd = 0;
  while (size() > MAX_STATE && g.L.length > 1) g.L.pop();
  return g;
}
// ---- leitura do estado recebido: nada do que vem da rede entra no jogo sem conferir ----
const uniqueCities = (list) => (Array.isArray(list) ? [...new Set(list)].filter((i) => OWNABLE.includes(i)) : []);
const wholeMoney = (v) => Math.max(0, Math.round(+v || 0));
function readStats(raw) {
  const rows = Array.isArray(raw) ? raw.slice(0, 8).filter(Array.isArray) : [];
  return Object.fromEntries(
    rows.map(([rp, rr, buy, build, jail], id) => [
      id,
      { rp: +rp || 0, rr: +rr || 0, buy: +buy || 0, build: +build || 0, jail: +jail || 0 },
    ]),
  );
}
/** Cartas de Habeas corpus guardadas: "s" e "t" dizem de qual baralho. */
const readFreeCards = (text) =>
  ['s', 't'].filter((d) => String(text).includes(d)).map((d) => ({ d, id: CARDS[d].findIndex((c) => c.k === 'free') }));
const readDebts = (raw, last) =>
  (Array.isArray(raw) ? raw : [])
    .slice(0, 8)
    .filter((d) => Array.isArray(d) && +d[1] > 0)
    .map((d) => ({ to: isIntIn(d[0], 0, last) ? d[0] : null, amt: wholeMoney(d[1]) }));
function readCard(u) {
  if (!u || u.k !== 'card') return null;
  return { k: 'card', pid: +u.pid, deck: u.deck === 's' ? 's' : 't', t: String(u.t), d: String(u.d) };
}
function readReply(tr) {
  if (!tr) return null;
  const c = tr.counter;
  const counter = c && {
    give: uniqueCities(c.give),
    get: uniqueCities(c.get),
    gm: wholeMoney(c.gm),
    wm: wholeMoney(c.wm),
  };
  return { pid: +tr.pid, n: +tr.n || 0, note: String(tr.note || ''), ok: !!tr.ok, counter: counter || null };
}
function readOffer(o, playerCount) {
  const valid =
    o && isIntIn(o.i, 0, boardSize - 1) && isIntIn(o.f, 0, playerCount - 1) && isIntIn(o.to, 0, playerCount - 1);
  return valid && TILES[o.i].k === 'prop'
    ? { from: o.f, to: o.to, i: o.i, cash: wholeMoney(o.c), final: !!o.fi }
    : null;
}
const isIntIn = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi;
function unpack(g) {
  const cf = g.cf || [];
  const cfg = {
    x2: !!cf[0],
    pot: !!cf[1],
    auc: !!cf[2],
    jail: !!cf[3],
    mort: !!cf[4],
    even: !!cf[5],
    lim: +cf[6] || 0,
    map: mapOrDefault(cf[7]),
    timer: +cf[8] || 0,
    take: !!cf[9],
    fest: !!cf[10],
    ferry: !!cf[11],
    miss: !!cf[12],
    boi: !!cf[13],
    lvl: cf[14] ? 'hard' : 'normal',
    trio: !!cf[15],
    mode: 'online',
    tips: false,
    spd: 1,
  };
  const players = (g.P || []).slice(0, 8).map((a, k) => ({
    id: k,
    name: String(a[0] || '?').slice(0, 14),
    color: safeColor(a[1]),
    money: +a[2] || 0,
    pos: isIntIn(a[3], 0, boardSize - 1) ? a[3] : 0,
    jail: !!a[4],
    jt: +a[5] || 0,
    free: readFreeCards(a[6]),
    bk: !!a[7],
    left: a[7] === 2,
    isBot: !!a[8],
    cid: String(a[9] || ''),
    av: safeAvatar(AVATAR_KEYS[a[10]]),
    out: !!a[11],
    seat: 'b',
  }));
  const props = {};
  OWNABLE.forEach((i, k) => {
    const t = String(g.O || '').substr(k * 3, 3);
    const o = +t[0];
    props[i] = {
      o: t[0] === '-' || !isIntIn(o, 0, players.length - 1) ? null : o,
      h: Math.min(5, +t[1] || 0),
      m: t[2] === '1',
    };
  });
  const paid = {};
  if (g.pd)
    OWNABLE.forEach((i, k) => {
      const x = g.pd[k];
      if (x && props[i].o != null)
        paid[i] = { p: props[i].o, v: x[0] == null ? null : +x[0], h: PAID_NAME[x[1]] || 'troca' };
    });
  const A = g.A,
    last = players.length - 1;
  return {
    v: 1,
    cfg,
    players,
    props,
    turn: isIntIn(g.t, 0, players.length - 1) ? g.t : 0,
    phase: String(g.ph || 'roll'),
    dice: Array.isArray(g.d) && isIntIn(g.d[0], 1, 6) && isIntIn(g.d[1], 1, 6) ? g.d : [3, 4],
    doubles: +g.dn || 0,
    again: !!g.ag,
    pot: +g.pot || 0,
    debts: readDebts(g.db, last),
    log: (g.L || []).map(String).slice(0, 8),
    round: +g.r || 1,
    land: isIntIn(g.l, 0, boardSize - 1) ? g.l : null,
    out: (g.out || []).filter((x) => isIntIn(x, 0, last)),
    champ: isIntIn(g.ch, 0, last) ? g.ch : null,
    asked: {},
    offer: readOffer(g.OF, players.length),
    auc:
      A && isIntIn(A.i, 0, boardSize - 1)
        ? {
            i: A.i,
            bid: +A.b || 0,
            lead: isIntIn(A.ld, 0, last) ? A.ld : null,
            end: Date.now() + (+A.lf || 0),
            max: {},
          }
        : null,
    stats: readStats(g.ST),
    tileRent: Object.fromEntries(OWNABLE.filter((i) => +g.RT?.[i] > 0).map((i) => [i, +g.RT[i]])),
    paid,
    decks: { s: [], t: [] },
    ui: readCard(g.U),
    tr: readReply(g.TR),
    takeOk: isIntIn(g.tk, 0, boardSize - 1) ? g.tk : null,
    big: !!g.bg,
    fest:
      Array.isArray(g.fe) && isIntIn(g.fe[0], 0, FESTIVALS.length - 1)
        ? { i: g.fe[0], g: isIntIn(g.fe[1], 0, 7) ? g.fe[1] : 0 }
        : null,
    ferryOk: isIntIn(g.fo, 0, boardSize - 1) ? g.fo : null,
    ferried: !!g.fd,
    boi: isIntIn(g.bo, 0, 6) ? g.bo : 0,
    miss: null, // chega à parte, só a do dono (secrets.js)
    missN: Object.fromEntries(players.map((p) => [p.id, +g.mn?.[p.id] || 0])),
    tq: Array.isArray(g.tq)
      ? g.tq
          .slice(0, 8)
          .filter((q) => Array.isArray(q) && isIntIn(q[1], 0, last) && isIntIn(q[2], 0, last))
          .map((q) => ({
            n: +q[0] || 0,
            from: q[1],
            to: q[2],
            give: uniqueCities(q[3]),
            get: uniqueCities(q[4]),
            gm: wholeMoney(q[5]),
            wm: wholeMoney(q[6]),
          }))
      : [],
    rollN: +g.rn || 0,
    dl: g.cl ? Date.now() + +g.cl : 0,
  };
}

;
// =====================================================================
// MISSÕES SECRETAS NO ONLINE
//     Tudo que vai para a sala chega a todos os aparelhos. Por isso cada
//     missão segue fechada para o dono:
//     - sala do Claude: criptografada com a chave do aparelho dele;
//     - servidor do PC: o servidor entrega o campo "priv" só a ele.
// =====================================================================
const SECRET_SIZE = 24; // tamanho fixo: o comprimento não entrega qual é a missão
const toBase64 = (bytes) => btoa(String.fromCharCode(...bytes));
const fromBase64 = (text) => Uint8Array.from(atob(text), (c) => c.charCodeAt(0));
const canSeal = () => !!(window.crypto && crypto.subtle);
const ECDH = { name: 'ECDH', namedCurve: 'P-256' };

let deviceKey = null; // Promise<{ pair, publicKey }>
function getDeviceKey() {
  if (!deviceKey)
    deviceKey = (async () => {
      const pair = await crypto.subtle.generateKey(ECDH, false, ['deriveKey']);
      return { pair, publicKey: toBase64(new Uint8Array(await crypto.subtle.exportKey('raw', pair.publicKey))) };
    })();
  return deviceKey;
}
/** Chave que só este aparelho e o dono de "publicKey" conseguem calcular. */
async function sharedKey(publicKey) {
  const { pair } = await getDeviceKey();
  const other = await crypto.subtle.importKey('raw', fromBase64(publicKey), ECDH, false, []);
  return crypto.subtle.deriveKey(
    { name: 'ECDH', public: other },
    pair.privateKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  );
}
async function seal(value, publicKey) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const text = new TextEncoder().encode(JSON.stringify(value).padEnd(SECRET_SIZE));
  const box = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await sharedKey(publicKey), text);
  return toBase64(new Uint8Array([...iv, ...new Uint8Array(box)]));
}
async function unseal(text, publicKey) {
  const bytes = fromBase64(text);
  const plain = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: bytes.slice(0, 12) },
    await sharedKey(publicKey),
    bytes.slice(12),
  );
  return JSON.parse(new TextDecoder().decode(plain));
}

const packMission = (m) => (m ? [m.i, m.a, m.b] : 0);
const readMission = (m) =>
  Array.isArray(m) && isIntIn(m[0], 0, MISSIONS.length - 1) ? { i: m[0], a: +m[1] || 0, b: +m[2] || 0 } : null;

/** Avisa a sala qual é a chave pública deste aparelho. */
async function publishDeviceKey() {
  const room = NET.room;
  if (!room || room.privatePresence || !canSeal()) return;
  const { publicKey } = await getDeviceKey();
  if (NET.room === room) room.presence({ k: publicKey }).catch(() => {});
}

// ---- anfitrião: fecha a missão de cada um ----
const sealed = new Map(); // id do jogador -> { key: o que foi fechado e para quem, box }
async function pushSecrets() {
  if (NET.role !== 'host' || !NET.started || !game || !game.miss) return;
  const room = NET.room;
  const targets = room.peers().flatMap((peer) => {
    const cid = !peer.sameTab && trustedCid(peer),
      player = cid && game.players.find((p) => p.cid === cid && !p.isBot);
    return player ? [{ player, peer, mission: packMission(game.miss[player.id]) }] : [];
  });

  if (room.privatePresence) {
    const priv = Object.fromEntries(targets.map((t) => [t.peer.peer, t.mission]));
    const text = JSON.stringify(priv);
    if (text === NET.lastSecrets) return;
    NET.lastSecrets = text;
    room.presence({ priv }).catch(() => {});
    return;
  }

  if (!canSeal()) return;
  for (const { player, peer, mission } of targets) {
    const publicKey = peer.presence.k,
      key = JSON.stringify([publicKey, mission]);
    if (!publicKey || sealed.get(player.id)?.key === key) continue;
    const entry = { key, box: null };
    sealed.set(player.id, entry);
    try {
      entry.box = await seal(mission, publicKey);
    } catch (e) {
      sealed.delete(player.id); // chave inválida: esse aparelho só fica sem ver a missão
    }
  }
  if (NET.role !== 'host' || NET.room !== room || !game) return;
  const sec = game.players.map((p) => sealed.get(p.id)?.box || 0);
  const text = JSON.stringify(sec);
  if (text === NET.lastSecrets) return;
  NET.lastSecrets = text;
  room.presence({ sec }).catch(() => {});
}

// ---- convidado: abre só a própria ----
async function readSecret(host) {
  const me = myPlayer();
  if (!me) return;
  if (NET.room.privatePresence) return setMyMission(readMission(host.presence.priv));
  const box = host.presence.sec?.[me.id];
  if (!box || !host.presence.k || box === NET.secretBox || !canSeal()) return;
  NET.secretBox = box;
  try {
    const mission = readMission(await unseal(String(box), String(host.presence.k)));
    if (NET.secretBox === box) setMyMission(mission);
  } catch (e) {
    console.warn('Missão que este aparelho não conseguiu abrir');
  }
}
function setMyMission(mission) {
  if (JSON.stringify(mission) === JSON.stringify(NET.myMission)) return;
  NET.myMission = mission;
  if (NET.role !== 'client' || !game || !game.miss) return;
  showMyMission();
  render();
}
/** O convidado só conhece a própria missão; as outras nem chegam aqui. */
function showMyMission() {
  const me = myPlayer();
  game.miss = game.cfg.miss ? (me ? { [me.id]: NET.myMission } : {}) : null;
}
function forgetSecrets() {
  sealed.clear();
  Object.assign(NET, { lastSecrets: '', secretBox: '', myMission: null });
}

;
// =====================================================================
// QUANDO ALGUÉM CAI NO ONLINE
//     - Ninguém joga por ninguém. Quem cai ou toca em Sair tem um tempo para
//       voltar; depois disso, deixa a partida e o que era dele volta à venda.
//       Quem tocou em Sair perde a vez enquanto está fora, para a mesa andar.
//     - Anfitrião fora: outro jogador assume a mesa do último momento
//       estável da partida. Se o antigo voltar, entra como convidado.
//     Cada anfitrião tem um número (ep) maior que o do anterior: é assim
//     que todos sabem quem manda na mesa.
// =====================================================================
const TICK_MS = 1000,
  BEAT_EVERY = 4, // sinal de vida do anfitrião, em ticks
  FROZEN_MS = 5000, // relógio parado por mais que isso: este aparelho dormiu
  HOST_LOST_MS = 12000,
  NEXT_IN_LINE_MS = 6000, // espera extra de cada jogador na fila para assumir
  PLAYER_AWAY_MS = 90000, // saiu ou caiu e não voltou nesse tempo: saiu da partida
  BACK_AFTER_MS = 3000, // o aparelho de quem sai ainda aparece na sala por um instante
  QUIT_GRACE_MS = 1000, // tempo para o último recado chegar antes de largar a sala
  MAY_YIELD_MS = 60000; // só devolve a mesa quem caiu ou assumiu há pouco

const playerByCid = (cid) => game && game.players.find((p) => cid && p.cid === cid && !p.isBot);
const isConnected = () => {
  try {
    return NET.room.connected();
  } catch (e) {
    return true;
  }
};
/** Jogador de outro aparelho que não está na sala agora. */
function isAway(p) {
  if (!NET.on || !NET.started || !NET.room || p.isBot || p.bk || isMine(p)) return false;
  return !NET.room.peers().some((peer) => peer.presence?.c === p.cid);
}

function startWatch() {
  clearInterval(NET.watch);
  Object.assign(NET, { tickAt: Date.now(), ticks: 0, away: {} });
  NET.watch = setInterval(watchRoom, TICK_MS);
}
function watchRoom() {
  if (!NET.room) return;
  const now = Date.now(),
    asleep = now - NET.tickAt > FROZEN_MS || !isConnected();
  NET.tickAt = now;
  NET.ticks++;
  if (asleep) NET.lapsedAt = NET.beatAt = now;
  if (!NET.started || !game) return;
  if (NET.role === 'host') watchAsHost(now);
  else if (!asleep) watchAsGuest(now);
}

// ---- anfitrião ----
function watchAsHost(now) {
  if (yieldIfReplaced(now)) return;
  if (NET.ticks % BEAT_EVERY === 0) NET.room.presence({ hb: NET.ticks }).catch(() => {});
  if (game.phase === 'over' || now - NET.lapsedAt < FROZEN_MS) return;
  for (const p of game.players) {
    if (!isAway(p)) delete NET.away[p.cid];
    else NET.away[p.cid] = NET.away[p.cid] || now;
  }
  for (const p of activePlayers()) {
    if (now - (NET.away[p.cid] || now) >= PLAYER_AWAY_MS) leaveMatch(p);
    else if (p.out) holdSeat(p, now);
    if (game.phase === 'over') return;
  }
}
/** Um convidado tocou em Sair. */
function stepOut(p) {
  p.out = true;
  NET.outAt[p.cid] = Date.now();
  toast(`${escapeHtml(p.name)} saiu. Tem 1 minuto e meio para voltar antes de perder as cidades.`, p);
}
/** O lugar de quem saiu fica guardado, mas a mesa não espera por ele. */
function holdSeat(p, now) {
  if (!isAway(p)) {
    if (now - (NET.outAt[p.cid] || 0) < BACK_AFTER_MS) return;
    p.out = false;
    toast(`${escapeHtml(p.name)} voltou para a partida`, p);
    return render();
  }
  if (game.phase === 'offer' && game.offer.to === p.id) return answerOffer(false);
  if (p === currentPlayer()) passTurn(`${escapeHtml(p.name)} saiu: a vez passou`);
}
/** Sai da partida de propósito: avisa a mesa antes de largar a sala. O lugar fica guardado por um tempo. */
function quitMatch() {
  const room = NET.room,
    me = myPlayer(),
    playing = NET.started && me && !me.bk && game.phase !== 'over';
  if (playing && NET.role === 'client') netAct('quit');
  else if (playing) {
    save();
    me.out = true;
    clearTimeout(NET.pushT);
    NET.pushT = null;
    room.presence({ g: pack() }).catch(() => {});
  } else forgetSeat();
  NET.room = null; // netLeave não fecha a sala: o recado ainda está a caminho
  setTimeout(() => room?.leave().catch(() => {}), QUIT_GRACE_MS);
  toLobby();
}
function yieldIfReplaced(now) {
  if (now - NET.lapsedAt > MAY_YIELD_MS) return false;
  const rank = (cid) => playerByCid(cid)?.id ?? 99;
  const rival = NET.room.peers().find((peer) => {
    const x = peer.presence || {};
    if (peer.sameTab || !x.h || x.code !== NET.code || !x.g || !playerByCid(x.c)) return false;
    return x.ep > NET.ep || (x.ep === NET.ep && rank(x.c) < rank(NET.cid));
  });
  if (!rival) return false;
  clearAll();
  closeModal(true);
  tradeDraft = null;
  store.del(KEY_SAVE); // a partida que vale agora é a do outro aparelho
  lastSave = null;
  forgetSecrets();
  Object.assign(NET, { role: 'client', started: false, host: null, lastG: '', seq: now, q: [], ep: 0 });
  NET.room
    .presence({ h: null, st: null, g: null, ep: null, hb: null, sec: null, priv: null, bots: null, ...guestCard() })
    .catch(() => {});
  ltoast('Outro jogador assumiu a mesa enquanto você estava fora.');
  netClientPeers();
  return true;
}

// ---- convidado ----
function watchAsGuest(now) {
  const quiet = now - NET.beatAt;
  NET.hostLost = quiet > HOST_LOST_MS;
  if (!NET.hostLost || game.phase === 'over') return;
  const before = NET.host,
    host = netHostPeer();
  if (host && host.peer !== before) return netClientPeers(); // alguém já assumiu
  if (!NET.warnedLost) {
    NET.warnedLost = true;
    ltoast('Quem comandava a mesa saiu. Outro jogador vai assumir.');
  }
  const present = (p) => p.cid === NET.cid || !isAway(p);
  const line = game.players
    .filter((p) => !p.isBot && p.cid !== NET.hostCid && present(p))
    .sort((a, b) => a.bk - b.bk || a.id - b.id);
  const place = line.findIndex((p) => p.cid === NET.cid);
  if (place >= 0 && NET.stableG && quiet > HOST_LOST_MS + place * NEXT_IN_LINE_MS) takeTable();
}
/** O que falta no estado recebido (baralhos e missões) é sorteado de novo. */
function rebuildState(packed) {
  const state = unpack(packed);
  const held = state.players.flatMap((p) => p.free);
  for (const deck of ['s', 't'])
    state.decks[deck] = shuffle(
      CARDS[deck].map((_, id) => id).filter((id) => !held.some((f) => f.d === deck && f.id === id)),
    );
  state.miss = state.cfg.miss ? {} : null;
  state.tqn = Math.max(0, ...state.tq.map((q) => q.n));
  return state;
}
function takeTable() {
  const state = rebuildState(NET.stableG);
  state.wealth = game.wealth;
  state.players.forEach((p, id) => (p.out ||= !!game.players[id]?.out));
  const now = Date.now();
  state.net = { code: NET.code, ep: NET.ep + 1 };
  tradeDraft = null;
  forgetSecrets();
  Object.assign(NET, {
    role: 'host',
    ep: NET.ep + 1,
    host: null,
    lapsedAt: now,
    last: {},
    owners: {},
    away: {},
    outAt: {},
    q: [],
    fx: [],
    fxN: 0,
    lastG: '',
    warnedLost: false,
  });
  // jogadas que já estavam na fila eram para o anfitrião anterior
  for (const peer of NET.room.peers()) {
    const cid = trustedCid(peer);
    if (cid && Array.isArray(peer.presence.q)) NET.last[cid] = lastSeq(peer.presence.q);
  }
  NET.room.presence({ h: 1, code: NET.code, ep: NET.ep, hb: 0, q: null }).catch(() => {});
  launch(state);
  rememberSeat();
  const me = myPlayer();
  log(`${nameTag(me)} assumiu a mesa${game.miss ? '. As missões secretas foram sorteadas de novo' : ''}`);
  toast(`${escapeHtml(me.name)} assumiu a mesa e a partida continua`, me);
  render();
}

;
// =====================================================================
// QR CODE do convite: a câmera do celular abre o jogo já nesta sala.
//    Feito aqui para não depender de outro site nem mandar o código da
//    sala para fora. Versões 1 a 6, correção M: até 106 letras.
// =====================================================================
/** Por versão: tamanho do bloco, quanto dele é texto e quantos blocos são. */
const QR_BLOCKS = [
  [26, 16, 1],
  [44, 28, 1],
  [70, 44, 1],
  [50, 32, 2],
  [67, 43, 2],
  [43, 27, 4],
];
const QR_MASKS = [
  (x, y) => (x + y) % 2,
  (x, y) => y % 2,
  (x) => x % 3,
  (x, y) => (x + y) % 3,
  (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2,
  (x, y) => ((x * y) % 2) + ((x * y) % 3),
  (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2,
  (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2,
];

/** Multiplicação do código de correção (Reed-Solomon, em GF(256)). */
function qrTimes(a, b) {
  let product = 0;
  for (let k = 7; k >= 0; k--) {
    product = (product << 1) ^ ((product >> 7) * 0x11d);
    if ((b >> k) & 1) product ^= a;
  }
  return product;
}
/** Bytes extras que deixam a câmera ler mesmo com reflexo ou sujeira. */
function qrRepair(data, count) {
  let divisor = [1],
    root = 1;
  for (let k = 0; k < count; k++) {
    divisor = [...divisor, 0].map((v, i) => v ^ (i ? qrTimes(divisor[i - 1], root) : 0));
    root = qrTimes(root, 2);
  }
  const rest = [...data, ...Array(count).fill(0)];
  data.forEach((_, k) => {
    const lead = rest[k];
    divisor.forEach((v, i) => (rest[k + i] ^= qrTimes(v, lead)));
  });
  return rest.slice(data.length);
}
/** O texto em bytes, com a correção, já na ordem de desenhar. */
function qrBytes(text, [total, useful, blocks]) {
  const bytes = [...new TextEncoder().encode(text)],
    nibbles = [4, bytes.length >> 4, bytes.length & 15, ...bytes.flatMap((b) => [b >> 4, b & 15]), 0];
  const data = [];
  for (let k = 0; k < nibbles.length; k += 2) data.push((nibbles[k] << 4) | nibbles[k + 1]);
  for (let pad = 0xec; data.length < useful * blocks; pad ^= 0xec ^ 0x11) data.push(pad);
  const parts = Array.from({ length: blocks }, (_, k) => {
    const part = data.slice(k * useful, (k + 1) * useful);
    return [...part, ...qrRepair(part, total - useful)];
  });
  return parts[0].flatMap((_, k) => parts.map((part) => part[k]));
}
/** Os desenhos fixos: três cantos, o quadradinho de alinhamento e as linhas pontilhadas. */
function qrFrame(version) {
  const size = 17 + 4 * version,
    grid = Array.from({ length: size }, () => Array(size).fill(null));
  const square = (cx, cy, reach, light) => {
    for (let y = -reach; y <= reach; y++)
      for (let x = -reach; x <= reach; x++)
        if (grid[cy + y]?.[cx + x] !== undefined)
          grid[cy + y][cx + x] = !light.includes(Math.max(Math.abs(x), Math.abs(y)));
  };
  for (const [x, y] of [
    [3, 3],
    [size - 4, 3],
    [3, size - 4],
  ])
    square(x, y, 4, [2, 4]);
  if (version > 1) square(size - 7, size - 7, 2, [1]);
  for (let k = 8; k < size - 8; k++) grid[6][k] = grid[k][6] = k % 2 === 0;
  return grid;
}
/** Diz à câmera qual máscara foi usada. */
function qrFormat(grid, mask) {
  const size = grid.length;
  let rest = mask;
  for (let k = 0; k < 10; k++) rest = (rest << 1) ^ ((rest >> 9) * 0x537);
  const bits = ((mask << 10) | rest) ^ 0x5412,
    bit = (k) => ((bits >> k) & 1) === 1;
  for (let k = 0; k < 15; k++) {
    if (k < 8) grid[8][size - 1 - k] = bit(k);
    else grid[size - 15 + k][8] = bit(k);
    if (k < 6) grid[k][8] = bit(k);
    else if (k < 8) grid[k + 1][8] = bit(k);
    else grid[8][k === 8 ? 7 : 14 - k] = bit(k);
  }
  grid[size - 8][8] = true;
}
/** Sobe e desce a grade em faixas de duas colunas, preenchendo o que está livre. */
function qrFill(grid, bytes, mask) {
  const size = grid.length;
  let at = 0;
  for (let right = size - 1; right > 0; right -= 2) {
    if (right === 6) right = 5;
    for (let step = 0; step < size; step++) {
      const y = (right + 1) & 2 ? step : size - 1 - step;
      for (const x of [right, right - 1]) {
        if (grid[y][x] !== null) continue;
        const on = (bytes[at >> 3] >> (7 - (at & 7))) & 1;
        grid[y][x] = (on === 1) !== (QR_MASKS[mask](x, y) === 0);
        at++;
      }
    }
  }
}
/** Quanto a grade confunde a câmera: faixas longas, blocos e falsos cantos. */
function qrNoise(grid) {
  const size = grid.length,
    lines = [...grid, ...grid.map((_, x) => grid.map((row) => row[x]))].map((line) => line.map(Number).join(''));
  let noise = 0;
  for (const line of lines) {
    for (const [run] of line.matchAll(/0{5,}|1{5,}/g)) noise += run.length - 2;
    noise += 40 * [...line.matchAll(/(?=10111010000|00001011101)/g)].length;
  }
  for (let y = 1; y < size; y++)
    for (let x = 1; x < size; x++)
      if (grid[y][x] === grid[y - 1][x] && grid[y][x] === grid[y][x - 1] && grid[y][x] === grid[y - 1][x - 1])
        noise += 3;
  const dark = grid.flat().filter(Boolean).length / (size * size);
  return noise + 10 * Math.floor(Math.abs(dark - 0.5) * 20);
}
/** A grade do QR code (true = escuro), ou null se o texto não couber. */
function qrGrid(text, onlyMask) {
  const length = new TextEncoder().encode(text).length,
    k = QR_BLOCKS.findIndex(([, useful, blocks]) => useful * blocks >= length + 2);
  if (k < 0) return null;
  const bytes = qrBytes(text, QR_BLOCKS[k]);
  const options = (onlyMask == null ? QR_MASKS.map((_, mask) => mask) : [onlyMask]).map((mask) => {
    const grid = qrFrame(k + 1);
    qrFormat(grid, mask);
    qrFill(grid, bytes, mask);
    return { grid, noise: qrNoise(grid) };
  });
  return options.reduce((best, next) => (next.noise < best.noise ? next : best)).grid;
}
/** Sempre preto no branco, com a margem que a câmera precisa, em qualquer visual do jogo. */
function qrSvg(text) {
  const grid = qrGrid(text);
  if (!grid) return '';
  const side = grid.length + 8,
    dots = grid.flatMap((row, y) => row.map((on, x) => (on ? `M${x + 4} ${y + 4}h1v1h-1z` : '')));
  return `<svg class="qr" viewBox="0 0 ${side} ${side}" role="img" aria-label="QR code para entrar na sala"><path fill="#fff" d="M0 0h${side}v${side}H0z"/><path fill="#000" shape-rendering="crispEdges" d="${dots.join('')}"/></svg>`;
}

;
// =====================================================================
// JANELAS DO ONLINE: sala de espera, propostas e cartas do convidado
// =====================================================================
function clientOfferAsk() {
  const o = game.offer;
  if (!o) return;
  const b = game.players[o.from],
    hi = Math.max(o.cash + 10, Math.min(b.money, o.cash * 3));
  o.ask = Math.min(hi, Math.round((o.cash * 1.3) / 10) * 10);
  openModal(
    `<h3>Quanto você quer por ${TILES[o.i].n}?</h3><p>${escapeHtml(b.name)} ofereceu ${formatMoney(o.cash)}. Vale ${formatMoney(TILES[o.i].p)}.</p>
    <div><span class="lbl">Seu pedido: <span class="mval" id="askv">${formatMoney(o.ask)}</span></span><input type="range" class="rng" id="rg-ask" min="${o.cash + 10}" max="${hi}" step="10" value="${o.ask}"></div>
    <div class="row"><button class="btn gold" data-a="offerSend">Enviar pedido</button><button class="btn" data-a="offerNo">Desistir</button></div>`,
    { lock: true, kind: 'naask' },
  );
}
// janelas que dependem do estado (todos os aparelhos)
function renderUI() {
  if (!NET.on || !game) return;
  const me = myPlayer(),
    u = game.ui;
  dropDeadOffers();
  if (me) {
    const inc = offersTo(me.id),
      bt = $('#btn-trade');
    if (bt) {
      let bd = bt.querySelector('.tqb');
      if (inc.length) {
        if (!bd) {
          bd = document.createElement('b');
          bd.className = 'tqb';
          bt.appendChild(bd);
        }
        bd.textContent = inc.length;
      } else if (bd) bd.remove();
    }
    const top = inc.length ? inc[inc.length - 1].n : 0;
    if (top > (NET.lastTq || 0)) {
      if (NET.lastTq != null) {
        const q = inc[inc.length - 1];
        ltoast(`Nova proposta de ${escapeHtml(game.players[q.from].name)}. Veja em Negociar`);
        playSound('card');
        vibrate(40);
      }
    }
    NET.lastTq = Math.max(NET.lastTq || 0, top);
    if (
      modalKind === 'trade' &&
      tradeDraft &&
      (tradeDraft.tab === 'in' || tradeDraft.tab === 'all') &&
      tradeDraft.inKey !== JSON.stringify([game.tq, me.money])
    )
      renderTrade();
  }
  // carta do convidado
  if (NET.role === 'client') {
    if (u && u.k === 'card' && me && u.pid === me.id) {
      if (modalKind !== 'ncard')
        openModal(
          `<div class="cardv" style="--cc:${u.deck === 's' ? '#8fd3ff' : '#ffc2d6'}"><small>${currentMap().decks[u.deck]}</small><h3 class="f">${escapeHtml(plainText(u.t))}</h3><p>${escapeHtml(plainText(u.d))}</p></div><button class="btn gold" data-a="cardOk">Ok</button>`,
          { lock: true, kind: 'ncard' },
        );
    } else if (modalKind === 'ncard') closeModal(true);
    if (game.auc && me && !me.bk) {
      if (modalKind !== 'auction') openModal('<div id="auc"></div>', { lock: true, kind: 'auction' });
      renderAuction();
    } else if (modalKind === 'auction') closeModal(true);
    const o = game.offer;
    if (o && me && o.to === me.id && game.phase === 'offer') {
      const b = game.players[o.from];
      if (
        (modalKind !== 'noffer' && modalKind !== 'naask') ||
        (modalKind === 'noffer' && modalRef !== o.cash + '|' + o.final)
      )
        openModal(
          o.final
            ? `<h3>${escapeHtml(b.name)} achou caro</h3><p style="color:var(--ink)">Última oferta: <b style="color:var(--money)">${formatMoney(o.cash)}</b> por ${TILES[o.i].n}.</p><div class="row"><button class="btn ok" data-a="offerYes">Aceitar ${formatMoney(o.cash)}</button><button class="btn" data-a="offerNo">Recusar</button></div>`
            : `<div class="ph" style="--g:${GROUPS[TILES[o.i].g].c}"><small>Proposta de ${escapeHtml(b.name)}</small><h3 class="f">${TILES[o.i].n}</h3></div><p style="text-align:center;color:var(--ink);font-size:16px">${escapeHtml(b.name)} quer comprar <b>${TILES[o.i].n}</b> por <b style="color:var(--money)">${formatMoney(o.cash)}</b>. Vale ${formatMoney(TILES[o.i].p)}.</p><div class="row"><button class="btn ok" data-a="offerYes">Aceitar ${formatMoney(o.cash)}</button><button class="btn gold" data-a="offerAsk">Pedir mais</button><button class="btn" data-a="offerNo">Recusar</button></div>`,
          { lock: true, kind: 'noffer', ref: o.cash + '|' + o.final },
        );
    } else if (modalKind === 'noffer' || modalKind === 'naask') closeModal(true);
  }
  // resposta de troca para quem propôs
  const tr = game.tr;
  if (NET.role === 'client' && tr && me && tr.pid === me.id && tr.n !== NET.lastTr) {
    NET.lastTr = tr.n;
    const note = escapeHtml(plainText(tr.note));
    if (tradeDraft && modalKind === 'trade') {
      if (tr.ok) {
        tradeDraft = null;
        closeModal(true);
        toast(note);
      } else {
        tradeDraft.note = note;
        tradeDraft.noteOk = false;
        tradeDraft.counter = tr.counter || null;
        if (tradeDraft.counter)
          tradeDraft.note += ' Contraproposta: ' + escapeHtml(plainText(descTrade(tradeDraft.counter)));
        renderTrade();
      }
    } else toast(note);
  }
}
/** Link que abre o jogo já com o código desta sala. */
const inviteLink = (code) => `${location.origin}${location.pathname}?sala=${encodeURIComponent(code)}`;
/** No servidor do PC o endereço é "localhost", que o celular dos outros não abre. */
function phoneCanOpen() {
  return hasInviteLink() && !/^(localhost|127\.|\[)/.test(location.hostname);
}
let shownQr = { code: '', html: '' };
/** O código da sala e, para quem criou a sala ou assiste na TV, o QR code que já abre nela. */
function roomCodeHTML(host) {
  const code = `<div class="roomcode">${escapeHtml(NET.code)}</div>`;
  if (!phoneCanOpen() || !(host || onlyWatching())) return code;
  if (shownQr.code !== NET.code) shownQr = { code: NET.code, html: qrSvg(inviteLink(NET.code)) };
  return `<div class="join">${shownQr.html}<div>${code}<p>Aponte a câmera do celular para entrar na sala.</p></div></div>`;
}
async function netInvite() {
  const url = inviteLink(NET.code);
  try {
    if (navigator.share)
      return await navigator.share({ title: 'Dono da Ilha', text: 'Bora jogar? Entra na minha sala:', url });
    await navigator.clipboard.writeText(url);
    ltoast('Link copiado. É só colar na conversa.');
  } catch (e) {
    if (e.name !== 'AbortError') ltoast(`Mande este link: ${url}`); // AbortError: a pessoa fechou o menu de compartilhar
  }
}
/** Chegou por um convite: abre o modo online com o código preenchido. */
function readInvite() {
  const code = new URLSearchParams(location.search).get('sala');
  if (!code || !hasRooms()) return;
  lobby.mode = 'online';
  $('#ocode').value = code
    .toUpperCase()
    .replace(/[^A-Z]/g, '')
    .slice(0, 4);
  history.replaceState(null, '', location.pathname);
  renderLobby();
  $('#oname').focus();
}
const limitName = (lim) => (lim ? `${lim} rodadas` : 'Sem limite');
/** Quem criou a sala escolhe a duração ali mesmo; os outros veem o que vale. */
function roomRulesHTML(host) {
  const [lim, jail] = host ? roomRules() : netHostPeer()?.presence.rl || [];
  if (host)
    return `<div><span class="lbl">Duração, em rodadas</span><div class="seg">${[20, 35, 50, 0].map((n) => `<button data-a="roomLimit" data-v="${n}" class="${n === lim ? 'on' : ''}" aria-pressed="${n === lim}">${n ? n : 'Sem limite'}</button>`).join('')}</div></div>`;
  if (!isIntIn(lim, 0, 99)) return '';
  return `<p>Duração: <b>${limitName(lim).toLowerCase()}</b>. Quem está preso ${jail ? 'não cobra' : 'continua cobrando'} aluguel.</p>`;
}
function waitRoom(msg) {
  if (!NET.room || NET.started) return;
  renderTv();
  settleColor();
  if (NET.role === 'client' && netHostPeer()) NET.wmsg = null;
  msg = msg || NET.wmsg;
  let conn = true;
  try {
    conn = NET.room.connected();
  } catch (e) {}
  const ps = lobbyPeers(),
    host = NET.role === 'host';
  const players = ps.filter((x) => x.role === 'p' && !(x.host && NET.role0 === 's' && host));
  const taken = new Set(ps.filter((x) => !x.me).map((x) => x.col));
  const myCol = PLAYER_COLORS[lobby.ocol || 0];
  const list = ps
    .map(
      (x) =>
        `<div class="pi" style="cursor:default">${avatar({ color: x.col, av: x.av })}<span class="x">${escapeHtml(x.name)}${x.me ? ' (você)' : ''}</span><span class="m">${x.host ? 'criou a sala, ' : ''}${x.role === 's' || (x.host && NET.role0 === 's' && host) ? 'assiste' : 'joga'}</span></div>`,
    )
    .join('');
  openModal(
    `<h3>Sala de espera</h3><p>${host ? (hasInviteLink() ? 'Quem está perto lê o QR code. Para quem está longe, mande o convite.' : 'Passe este código para os amigos. Eles abrem o jogo no Claude, tocam em Online e entram com ele.') : 'Esperando quem criou a sala começar.'}</p>
    ${msg ? `<div class="note bad">${escapeHtml(msg)}</div>` : ''}
    ${roomCodeHTML(host)}
    <div><span class="lbl">Na sala (${conn ? 'conectado' : 'conectando…'}, ${NET.room.peers().length} aparelho${NET.room.peers().length === 1 ? '' : 's'})</span><div class="plist">${list || '<p>Conectando…</p>'}</div></div>
    ${hasInviteLink() ? '<button class="btn ok" data-a="netInvite">Convidar amigos</button>' : ''}
    ${host ? '<p style="font-size:13px">Até começar, deixe o jogo aberto na tela. Depois, se você sair, outro jogador assume a mesa.</p>' : ''}
    ${roomRulesHTML(host)}
    <div><span class="lbl">Você vai</span><div class="seg" style="grid-template-columns:1fr 1fr"><button data-a="netRole" data-v="p" class="${NET.role0 === 'p' ? 'on' : ''}">Jogar</button><button data-a="netRole" data-v="s" class="${NET.role0 === 's' ? 'on' : ''}">Só assistir</button></div></div>
    ${host || NET.role0 === 's' ? '' : `<div><span class="lbl">Sua cor</span><div class="pick">${PLAYER_COLORS.map((c, k) => `<button data-a="ncol" data-v="${k}" ${taken.has(c) && c !== myCol ? 'disabled' : ''} aria-label="Cor ${k + 1}" style="background:${c};min-width:42px;${c === myCol ? 'box-shadow:0 0 0 3px var(--ink)' : ''};${taken.has(c) && c !== myCol ? 'opacity:.25' : ''}"></button>`).join('')}</div></div>`}
    ${
      host
        ? `<div><span class="lbl">Bots na partida</span><div class="pick">${[0, 1, 2, 3, 4, 5].map((n) => `<button data-a="nbots" data-v="${n}" class="${NET.bots === n ? 'on' : ''}">${n}</button>`).join('')}</div></div>
      <button class="btn gold" data-a="netStart" ${players.length + NET.bots >= 2 ? '' : 'disabled'}>Começar (${countOf(players.length + NET.bots, 'jogador', 'jogadores')})</button>`
        : ''
    }
    <button class="btn ghost" data-a="netCancel">Sair da sala</button>`,
    { lock: true, kind: 'wait' },
  );
}

;
// =====================================================================
// ONLINE (sala do Claude): o celular de quem cria roda o jogo e publica
//     o estado compactado na presença; os outros mandam jogadas numa fila.
// =====================================================================
const NET = {
  on: false,
  role: null,
  spect: false,
  code: '',
  room: null,
  cid: '',
  host: null,
  seq: 0,
  q: [],
  last: {},
  fx: [],
  fxN: 0,
  seenFx: 0,
  lastTr: 0,
  exec: false,
  pushT: null,
  lastG: '',
  offs: [],
  owners: {}, // cid -> aparelho que o usa (só no anfitrião)
  lostT: null,
  started: false,
  bots: 0,
  role0: 'p',
  // continuidade (handover.js) e missões (secrets.js)
  ep: 0, // número do anfitrião atual
  hostCid: '',
  hostLost: false,
  stableG: null, // último momento estável da partida, para outro jogador assumir
  hb: null,
  beatAt: 0,
  tickAt: 0,
  ticks: 0,
  lapsedAt: 0,
  warnedLost: false,
  away: {}, // cid -> desde quando está fora
  outAt: {}, // cid -> quando tocou em Sair
  joinedAt: 0, // ordem de chegada na sala
  watch: null,
  lastSecrets: '',
  secretBox: '',
  myMission: null,
};
function setCid(cid) {
  NET.cid = cid;
  try {
    sessionStorage.setItem('donoIlha.cid', cid);
  } catch (e) {}
}
setCid(
  (() => {
    try {
      return sessionStorage.getItem('donoIlha.cid');
    } catch (e) {
      return null;
    }
  })() || randomId(),
);
// Quem fecha o navegador e volta com o mesmo código retoma o próprio lugar na mesa.
const KEY_SEAT = 'donoIlha.seat';
const SEAT_LASTS_MS = 2 * 60 * 60 * 1000;
const rememberSeat = () =>
  store.set(KEY_SEAT, JSON.stringify({ code: NET.code, cid: NET.cid, role: NET.role, at: Date.now() }));
/** Sala que a pessoa deixou no meio e para onde ainda pode voltar. */
function seatToReturn() {
  try {
    const seat = JSON.parse(store.get(KEY_SEAT));
    return /^[A-Z]{4}$/.test(seat?.code) && Date.now() - seat.at < SEAT_LASTS_MS ? seat : null;
  } catch (e) {
    return null;
  }
}
/** Código da sala da partida salva neste aparelho, se ela for online. */
function savedRoom() {
  try {
    return JSON.parse(store.get(KEY_SAVE))?.net?.code || '';
  } catch (e) {
    return '';
  }
}
/** A partida online acabou ou não vale mais: tira o caminho de volta. */
function forgetSeat() {
  store.del(KEY_SEAT);
  if (savedRoom()) store.del(KEY_SAVE);
}
/** Botões da tela inicial para continuar o que ficou no meio. */
function renderReturn() {
  const seat = hasRooms() ? seatToReturn() : null,
    back = $('#btn-back');
  back.hidden = !seat;
  if (seat) back.textContent = `Voltar para a sala ${seat.code}`;
  $('#btn-resume').hidden = !store.get(KEY_SAVE) || (!!seat && savedRoom() === seat.code);
}
async function returnToRoom() {
  const seat = seatToReturn();
  if (!seat) return renderReturn();
  if (seat.role === 'host' && savedRoom() === seat.code && resumeSaved(store.get(KEY_SAVE))) return;
  $('#oname').value ||= lobby.oname || 'Jogador';
  $('#ocode').value = seat.code;
  await netJoin();
  if (!NET.room) return;
  setTimeout(() => {
    if (NET.role !== 'client' || NET.started || NET.code !== seat.code) return;
    netLeave();
    closeModal(true);
    forgetSeat();
    renderReturn();
    ltoast(`A partida da sala ${seat.code} já acabou.`);
  }, FIND_TABLE_MS);
}
const FIND_TABLE_MS = 25000; // cobre a troca de anfitrião, se quem saiu era quem mandava
function reclaimSeat(code) {
  try {
    const seat = JSON.parse(store.get(KEY_SEAT));
    if (seat?.code !== code || !/^[a-z0-9]{8,32}$/.test(seat.cid)) return;
    if (!NET.room.peers().some((p) => !p.sameTab && p.presence?.c === seat.cid)) setCid(seat.cid);
  } catch (e) {}
}
function myPlayer() {
  return game && game.players.find((p) => p.cid && p.cid === NET.cid && !p.isBot);
}
function isMine(p) {
  return !!p && !p.isBot && (NET.on ? !!p.cid && p.cid === NET.cid : true);
}
const safeColor = (c) => (/^#[0-9a-f]{6}$/i.test(c || '') ? c : '#888888');
/** Tira o HTML de um texto que veio de outro aparelho. O DOMParser não executa nada do que lê. */
const plainText = (h) => {
  const html = String(h || '').replace(/<br\s*\/?>/gi, ' ');
  return new DOMParser().parseFromString(html, 'text/html').body.textContent;
};
let roomPromise = null;
/** Num site comum não há sala: o online fica escondido. */
const hasRooms = () => !!(window.__mockRoom || window.claude || FIREBASE_CONFIG);
/** No Claude quem convida é o botão Compartilhar; fora dele, um link abre direto na sala. */
const hasInviteLink = () => !!window.__mockRoom || !window.claude;
function getRoomNs() {
  if (window.__mockRoom) return Promise.resolve(window.__mockRoom());
  if (!window.claude) return Promise.resolve(FIREBASE_CONFIG ? firebaseRooms : null);
  if (!roomPromise)
    roomPromise = new Promise((r) => {
      let done = false;
      setTimeout(() => {
        if (!done) r(null);
      }, 20000);
      try {
        Promise.resolve(window.claude && window.claude.use && window.claude.use('room')).then(
          (x) => {
            done = true;
            r(x || null);
          },
          () => {
            done = true;
            r(null);
          },
        );
      } catch (e) {
        r(null);
      }
    });
  return roomPromise;
}
function netFx(o) {
  NET.fxN++;
  NET.fx.push({ n: NET.fxN, ...o });
  if (NET.fx.length > 4) NET.fx.shift();
}
// ---- quem cria (host) ----
function netPush() {
  if (NET.role !== 'host' || !NET.room || !game) return;
  if (NET.pushT) return;
  NET.pushT = setTimeout(() => {
    NET.pushT = null;
    if (NET.role !== 'host' || !game) return;
    const g = pack();
    const j = JSON.stringify(g);
    if (j === NET.lastG) return pushSecrets();
    NET.lastG = j;
    NET.room.presence({ h: 1, code: NET.code, ep: NET.ep, st: 'game', g, nm: null, lob: null }).catch(() => {});
    pushSecrets();
  }, 60);
}
/** O que os convidados veem das regras antes de começar: [rodadas, preso não cobra]. */
const roomRules = () => {
  const { lim, jail } = readCfg();
  return [lim || 0, jail ? 1 : 0];
};
function netLobbyPush() {
  if (NET.role !== 'host' || !NET.room) return;
  NET.room
    .presence({
      h: 1,
      code: NET.code,
      st: 'lobby',
      nm: lobby.oname || 'Anfitrião',
      col: PLAYER_COLORS[lobby.ocol || 0],
      av: lobby.av,
      role: NET.role0,
      bots: NET.bots,
      rl: roomRules(),
      g: null,
    })
    .catch(() => {});
}
/**
 * Identidade do jogador dono desta presença, ou '' se não for confiável.
 * O cid aparece para todos na sala, então o anfitrião o prende ao primeiro aparelho que o usou:
 * outro aparelho só assume o lugar depois que aquele sair (reconexão).
 */
function trustedCid(peer) {
  const cid = String(peer.presence?.c || '');
  if (!/^[a-z0-9]{8,32}$/.test(cid)) return '';
  if (NET.role !== 'host') return cid;
  if (cid === NET.cid) return peer.sameTab ? cid : '';
  const owner = NET.owners[cid];
  if (owner && owner !== peer.peer && NET.room.peers().some((p) => p.peer === owner)) return '';
  NET.owners[cid] = peer.peer;
  return cid;
}
function lobbyPeers() {
  const out = [];
  const seen = new Set();
  for (const pr of NET.room.peers()) {
    const x = pr.presence || {},
      cid = trustedCid(pr);
    if (!cid || seen.has(cid)) continue;
    seen.add(cid);
    out.push({
      cid,
      name: String(x.nm || 'Jogador').slice(0, 14),
      col: safeColor(x.col),
      av: safeAvatar(x.av),
      role: x.role === 's' ? 's' : 'p',
      at: +x.at || 0,
      host: !!x.h,
      me: pr.sameTab,
    });
  }
  return out;
}
/** Ninguém fica com a cor de outro: quem entrou por último troca sozinho para uma livre. */
function settleColor() {
  if (NET.role !== 'client' || NET.started) return;
  const others = lobbyPeers().filter((x) => !x.me),
    mine = PLAYER_COLORS[lobby.ocol || 0];
  const cameFirst = (x) => x.host || x.at < NET.joinedAt || (x.at === NET.joinedAt && x.cid < NET.cid);
  if (!others.some((x) => x.col === mine && cameFirst(x))) return;
  const free = PLAYER_COLORS.findIndex((color) => !others.some((x) => x.col === color));
  if (free < 0) return;
  lobby.ocol = free;
  NET.room.presence({ col: PLAYER_COLORS[free] }).catch(() => {});
  ltoast('Essa cor já era de alguém na sala. Você ficou com outra.');
}
/** Os mesmos avisos servem aos dois papéis, porque eles podem trocar no meio da partida. */
function listenToRoom() {
  NET.offs.push(
    NET.room.onPeers((ch) => {
      if (NET.role === 'client') followTable();
      else if (NET.started) netHostPeers(ch);
      else waitRoom();
    }),
    NET.room.onConnection(() => {
      if (!NET.started) return waitRoom();
      renderPanel(); // mostra ou tira o aviso de que está sem internet
      NET.lastG = '';
      if (NET.role === 'host') netPush();
      else netClientPeers();
    }),
  );
  startWatch();
  publishDeviceKey();
}
const guestCard = () => ({
  c: NET.cid,
  at: NET.joinedAt,
  nm: lobby.oname || 'Jogador',
  col: PLAYER_COLORS[lobby.ocol || 0],
  av: lobby.av,
  role: NET.role0,
  q: [],
});
async function netCreate() {
  const nm = ($('#oname').value || '').trim();
  if (!nm) return ltoast('Digite seu nome.');
  lobby.oname = nm;
  saveLobby();
  const ns = await netConnect();
  if (!ns) return;
  const code = Array.from({ length: 4 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ'[randomInt(24)]).join('');
  try {
    NET.room = await ns.join('dono-' + code.toLowerCase());
  } catch (e) {
    return ltoast('A sala não abriu: a internet falhou. Tente de novo.');
  }
  Object.assign(NET, {
    on: true,
    role: 'host',
    code,
    spect: false,
    last: {},
    owners: {},
    fx: [],
    fxN: 0,
    ep: 1,
    started: false,
  });
  forgetSecrets();
  NET.room.presence({ c: NET.cid }).catch(() => {});
  netLobbyPush();
  listenToRoom();
  waitRoom();
}
function netResumeHost(code) {
  getRoomNs().then(async (ns) => {
    if (!ns || !game) return;
    try {
      NET.room = await ns.join('dono-' + code.toLowerCase());
    } catch (e) {
      return;
    }
    Object.assign(NET, {
      on: true,
      role: 'host',
      code,
      started: true,
      ep: game.net.ep || 1,
      lapsedAt: Date.now(), // se alguém assumiu a mesa nesse meio-tempo, ela fica com ele
      last: {},
      owners: {},
      fx: [],
      fxN: 0,
    });
    reclaimSeat(code);
    rememberSeat();
    forgetSecrets();
    NET.room.presence({ c: NET.cid }).catch(() => {});
    for (const pr of NET.room.peers()) {
      const cid = trustedCid(pr);
      if (cid && Array.isArray(pr.presence.q)) NET.last[cid] = lastSeq(pr.presence.q);
    }
    listenToRoom();
    render();
    netPush();
  });
}
const lastSeq = (queue) => Math.max(0, ...queue.slice(-6).map((item) => +item?.[0] || 0));
function netHostPeers(ch) {
  for (const pr of ch.peers) {
    const queue = pr.presence?.q,
      cid = trustedCid(pr);
    if (!cid || cid === NET.cid || !Array.isArray(queue)) continue;
    if (!(cid in NET.last)) {
      NET.last[cid] = lastSeq(queue);
      continue;
    }
    for (const item of queue.slice(-6)) {
      const seq = +item?.[0];
      if (!(seq > NET.last[cid])) continue;
      NET.last[cid] = seq;
      try {
        netExec(item[1], cid);
      } catch (e) {
        console.warn('Jogada recusada', e);
      }
    }
  }
  if (ch.joined && ch.joined.length) {
    NET.lastG = '';
    netPush();
  }
  pushSecrets();
  showWhoIsAway();
}
let shownAway = '';
function showWhoIsAway() {
  const away = game.players
    .filter(isAway)
    .map((p) => p.id)
    .join();
  if (away === shownAway) return;
  shownAway = away;
  renderChips();
  renderPanel();
}
function netStart() {
  const ps = [];
  const peers = lobbyPeers().filter((x) => !x.host && x.role === 'p');
  if (NET.role0 === 'p')
    peers.unshift({
      cid: NET.cid,
      name: lobby.oname || 'Anfitrião',
      col: PLAYER_COLORS[lobby.ocol || 0],
      av: lobby.av,
    });
  const used = new Set();
  for (const x of peers.slice(0, 8)) {
    let c = x.col;
    if (used.has(c) || !PLAYER_COLORS.includes(c)) c = PLAYER_COLORS.find((k) => !used.has(k));
    used.add(c);
    ps.push({ name: x.name, color: c, av: x.av, isBot: false, cid: x.cid });
  }
  for (let k = 0; k < NET.bots && ps.length < 8; k++) {
    const c = PLAYER_COLORS.find((z) => !used.has(z));
    used.add(c);
    ps.push({ name: BOT_NAMES[k], color: c, isBot: true, cid: '' });
  }
  if (ps.length < 2) return ltoast('Precisa de pelo menos 2 jogadores (pode adicionar bots).');
  const cfg = { ...readCfg(), mode: 'online', rot: false };
  if (cfg.rnd) shuffle(ps);
  const players = dealAvatars(ps).map((p, k) => ({
    id: k,
    name: p.name,
    color: p.color,
    av: p.av,
    isBot: p.isBot,
    cid: p.cid,
    seat: 'b',
    money: cfg.cash,
    pos: 0,
    jail: false,
    jt: 0,
    free: [],
    bk: false,
  }));
  NET.started = true;
  NET.spect = NET.role0 === 's';
  const st = newState(cfg, players);
  st.net = { code: NET.code, ep: NET.ep };
  closeModal(true);
  const keep = { ...NET };
  launch(st);
  Object.assign(NET, { on: true, role: 'host', room: keep.room, code: keep.code, started: true, spect: keep.spect });
  for (const x of lobbyPeers()) NET.last[x.cid] = NET.last[x.cid] ?? 0;
  NET.lastG = '';
  rememberSeat();
  render();
}
function netExec(a, cid) {
  if (a?.a === 'shout') return shout(playerByCid(cid)?.id, +a.v);
  if (!game || game.phase === 'over' || !a || typeof a !== 'object') return;
  const sp = game.players.find((p) => p.cid === cid && !p.isBot && !p.bk);
  if (!sp) return;
  if (a.a === 'quit') return stepOut(sp);
  const TURN_ACTIONS = [
    'ferryGo',
    'take',
    'roll',
    'bail',
    'free',
    'buy',
    'skip',
    'pass',
    'end',
    'build',
    'sell',
    'mort',
    'unmort',
    'sellc',
    'bround',
    'sround',
    'bkYes',
  ];
  NET.exec = true;
  try {
    if (TURN_ACTIONS.includes(a.a)) {
      if (currentPlayer() !== sp) return;
      if (a.a === 'bkYes') {
        if (game.phase === 'debt') bankrupt(sp);
        return;
      }
      ACTIONS[a.a]({
        i: String(+a.i || 0),
        g: String(Math.min(7, Math.max(0, +a.g || 0))),
        n: String(Math.min(20, Math.max(1, Math.round(+a.n) || 1))),
      });
    } else if (a.a === 'bid') {
      if ([10, 50, 100].includes(+a.v)) placeBid(sp.id, +a.v);
    } else if (a.a === 'cardOk') {
      if (pendingCard && game.ui && game.ui.k === 'card' && game.ui.pid === sp.id) {
        game.ui = null;
        const f = pendingCard;
        pendingCard = null;
        f();
      }
    } else if (a.a === 'offerYes' || a.a === 'offerNo') {
      if (game.offer && game.offer.to === sp.id && game.phase === 'offer') answerOffer(a.a === 'offerYes');
    } else if (a.a === 'offerSend') {
      if (game.offer && game.offer.to === sp.id && game.phase === 'offer') {
        game.offer.ask = Math.max(game.offer.cash, Math.round(+a.v || 0));
        offerSend();
      }
    } else if (a.a === 'tqAcc' || a.a === 'tqRej' || a.a === 'tqCan') {
      answerQueued(sp.id, +a.n, a.a === 'tqAcc' ? 'acc' : a.a === 'tqRej' ? 'rej' : 'can');
    } else if (a.a === 'trade') {
      const td = a.td || {};
      const d = {
        from: sp.id,
        to: +td.to,
        give: uniqueCities(td.give),
        get: uniqueCities(td.get),
        gm: wholeMoney(td.gm),
        wm: wholeMoney(td.wm),
        note: '',
        counter: null,
      };
      const th = game.players[d.to];
      if (!th || th.bk || th === sp) return;
      if (game.phase === 'over' || game.phase === 'auction' || game.auc) return;
      const rq = (game.tq || []).find((q) => q.n === +td.rep && q.to === sp.id);
      if (rq) d.rep = rq.n;
      tradeDraft = d;
      sendTrade();
    }
  } finally {
    NET.exec = false;
    render();
    netPush();
  }
}
// ---- convidado (client) ----
async function netJoin() {
  const nm = ($('#oname').value || '').trim();
  if (!nm) return ltoast('Digite seu nome.');
  const code = ($('#ocode').value || '').trim().toUpperCase();
  if (!/^[A-Z]{4}$/.test(code)) return ltoast('O código tem 4 letras.');
  lobby.oname = nm;
  saveLobby();
  store.set('donoIlha.lastCode', code);
  const ns = await netConnect();
  if (!ns) return;
  try {
    NET.room = await ns.join('dono-' + code.toLowerCase());
  } catch (e) {
    return ltoast('Você não entrou na sala: a internet falhou. Tente de novo.');
  }
  Object.assign(NET, {
    on: true,
    role: 'client',
    code,
    spect: false,
    host: null,
    seq: Date.now(), // sempre cresce: recarregar a página não repete números que o anfitrião já viu
    q: [],
    seenFx: 0,
    lastTr: 0,
    started: false,
    ep: 0,
    role0: 'p',
  });
  reclaimSeat(code);
  forgetSecrets();
  // sempre depois de quem já está na sala, mesmo com o relógio do aparelho atrasado
  NET.joinedAt = Math.max(Date.now(), ...NET.room.peers().map((p) => (+p.presence?.at || 0) + 1));
  NET.room.presence(guestCard()).catch(() => {});
  listenToRoom();
  waitRoom();
  setTimeout(() => {
    if (NET.role === 'client' && !netHostPeer() && !NET.started) {
      NET.wmsg = `Ainda não achei quem criou a sala ${NET.code}. Confira o código e peça pra quem criou deixar o jogo aberto na tela, sem trocar de app. Assim que ele aparecer, esta tela atualiza sozinha.`;
      waitRoom();
    }
  }, 6000);
}
/** Quem comanda a mesa. Fica com o mesmo aparelho enquanto ele der sinal de vida. */
function netHostPeer() {
  const peers = NET.room ? NET.room.peers() : [],
    isHost = (p) => p.presence?.h && p.presence.code === NET.code && !p.sameTab;
  const current = peers.find((p) => p.peer === NET.host && isHost(p));
  if (current && !NET.hostLost) return current;
  const next = peers
    .filter((p) => p.peer !== NET.host && isHost(p) && mayLead(p.presence))
    .sort((a, b) => (+b.presence.ep || 0) - (+a.presence.ep || 0))[0];
  if (!next) return current || null;
  Object.assign(NET, {
    host: next.peer,
    hostCid: String(next.presence.c || ''),
    ep: +next.presence.ep || 1,
    hostLost: false,
    warnedLost: false,
    beatAt: Date.now(),
    hb: null,
    lastG: '',
    secretBox: '',
    seenFx: null,
  });
  return next;
}
/** Com a partida andando, só vale o anfitrião de volta ou um jogador que assumiu depois dele. */
function mayLead(x) {
  if (!NET.started || !NET.hostCid) return true;
  return x.c === NET.hostCid || (x.ep > NET.ep && !!playerByCid(x.c));
}
function netClientPeers() {
  if (NET.role !== 'client') return;
  const h = netHostPeer();
  if (!h) {
    if (!NET.started) waitRoom();
    return;
  }
  const x = h.presence;
  if (x.hb !== NET.hb) Object.assign(NET, { hb: x.hb, beatAt: Date.now(), hostLost: false });
  if (x.st === 'lobby' || !x.g) {
    if (!NET.started) waitRoom();
    return;
  }
  const js = JSON.stringify(x.g);
  if (js !== NET.lastG || !NET.started) {
    NET.lastG = js;
    netApply(x.g);
  }
  readSecret(h);
  showWhoIsAway();
}
function netApply(g) {
  setBoard(!!(g && g.bg));
  const first = !game || !NET.started;
  const prevRn = game ? game.rollN : 0,
    prevMap = game ? game.cfg.map : null;
  const wealth = first ? null : game.wealth; // cada aparelho anota o próprio gráfico: não gasta a rede
  const known = first ? [] : game.log;
  game = unpack(g);
  game.log = joinLog(game.log, known);
  game.wealth = wealth;
  noteWealth();
  showMyMission();
  if (STABLE.has(game.phase)) NET.stableG = g;
  if (first) {
    NET.started = true;
    rememberSeat(); // a TV que só assiste também volta com um toque
    holdBack();
    closeModal(true);
    clearAll();
    $('#lobby').hidden = true;
    $('#game').hidden = false;
    setRotation(0);
    applyMap(game.cfg.map);
    buildBoard();
    buildCubes();
    shownDice = '';
    $('#tok').innerHTML = '';
    restoreZoom();
    for (const k in lastMoney) delete lastMoney[k];
    clearInterval(clockTimer);
    clockTimer = setInterval(clientTick, 250);
  } else if (prevMap !== game.cfg.map || tileEls.length !== TILES.length) {
    applyMap(game.cfg.map);
    buildBoard();
    $('#tok').innerHTML = '';
  }
  NET.spect = !myPlayer();
  if (!first && game.rollN !== prevRn) {
    playSound('dice');
    const w1 = $('#w1'),
      w2 = $('#w2');
    w1.classList.add('rolling');
    w2.classList.add('rolling');
    setTimeout(() => {
      w1.classList.remove('rolling');
      w2.classList.remove('rolling');
      if (!game) return; // saiu da partida enquanto os dados rolavam
      shownDice = '';
      renderDice(true);
    }, 450);
  }
  if (NET.seenFx == null || first) NET.seenFx = Math.max(0, ...(g.FX || []).map((f) => f.n || 0));
  for (const f of g.FX || []) {
    if (!(f.n > NET.seenFx)) continue;
    NET.seenFx = f.n;
    if (f.k === 't') toast(escapeHtml(plainText(f.h)), game.players[f.p], 1);
    else if (f.k === 'b') burst(escapeHtml(plainText(f.t)), escapeHtml(plainText(f.s)), safeColor(f.c), !!f.f);
    else if (f.k === 'r' && game.players[f.p] && isIntIn(f.v, 0, shouts().length - 1))
      showShout(game.players[f.p], shouts()[f.v]);
  }
  render();
  if (game.phase === 'over' && modalKind !== 'over') clientOver();
}
function clientTick() {
  clockTick();
  const a = game && game.auc;
  const bar = $('#abar');
  if (a && bar) bar.style.width = Math.max(0, Math.min(100, (a.end - Date.now()) / 80)) + '%';
}
function clientOver() {
  forgetSeat();
  recordMatch();
  showResults('', '<button class="btn gold" data-a="toLobby">Voltar ao menu</button>');
}
function netAct(a, extra) {
  NET.seq++;
  NET.q.push([NET.seq, { a, ...extra }]);
  NET.q = NET.q.slice(-6);
  NET.room && NET.room.presence({ q: NET.q }).catch(() => {});
  playSound('click');
}
const REMOTE_ACTIONS = new Set([
  'tqAcc',
  'tqRej',
  'tqCan',
  'ferryGo',
  'take',
  'roll',
  'bail',
  'free',
  'buy',
  'skip',
  'pass',
  'end',
  'build',
  'sell',
  'mort',
  'unmort',
  'sellc',
  'bround',
  'sround',
  'bkYes',
  'bid',
  'cardOk',
  'offerYes',
  'offerNo',
]);
function netIntercept(a, d) {
  if (NET.role !== 'client') return hostLocalUI(a);
  if (a === 'quit') return false;
  if (a === 'toLobby' || a === 'abandon' || a === 'again') {
    netLeave();
    return false;
  }
  if (REMOTE_ACTIONS.has(a)) {
    const me = myPlayer();
    if (!me) return true;
    if (a === 'bid') {
      netAct('bid', { v: +d.v });
      return true;
    }
    if (a === 'ferryGo') {
      closeModal(true);
      netAct('ferryGo', { i: +d.i });
      return true;
    }
    if (a === 'tqAcc' || a === 'tqRej' || a === 'tqCan') {
      netAct(a, { n: +d.n });
      if (tradeDraft) {
        if (tradeDraft.tab !== 'all') tradeDraft.tab = 'in';
        setTimeout(() => {
          if (modalKind === 'trade' && tradeDraft && tradeDraft.tab !== 'new') renderTrade();
        }, 500);
      }
      return true;
    }
    if (['build', 'sell', 'mort', 'unmort'].includes(a)) {
      netAct(a, { i: +d.i, n: +d.n || 1 });
      pickedHouses = {};
      setTimeout(() => refreshModal(), 300);
      return true;
    }
    if (a === 'sellc') {
      netAct(a, { i: +d.i });
      closeModal(true);
      return true;
    }
    if (a === 'bround' || a === 'sround') {
      netAct(a, { g: +d.g, n: +d.n || 1 });
      pickedHouses = {};
      setTimeout(() => refreshModal(), 350);
      return true;
    }
    if (a === 'cardOk' || a === 'offerYes' || a === 'offerNo') {
      closeModal(true);
      netAct(a, {});
      return true;
    }
    if (a === 'bkYes') {
      closeModal(true);
    }
    netAct(a, {});
    if (a === 'roll' || a === 'end') waitForRoll();
    return true;
  }
  if (a === 'tSend') {
    const td = tradeDraft;
    if (!td) return true;
    netAct('trade', { td: { to: td.to, give: td.give, get: td.get, gm: td.gm, wm: td.wm, rep: td.rep || 0 } });
    if (td.rev) {
      tradeDraft = null;
      closeModal(true);
      ltoast('Contraproposta enviada');
      return true;
    }
    tradeDraft.note = 'Proposta enviada. Aguardando resposta…';
    tradeDraft.noteOk = true;
    renderTrade();
    return true;
  }
  if (a === 'tCounter') {
    const c = tradeDraft && tradeDraft.counter;
    if (!c) return true;
    netAct('trade', { td: { to: tradeDraft.to, give: c.give, get: c.get, gm: c.gm, wm: c.wm } });
    tradeDraft.note = 'Enviando a contraproposta…';
    tradeDraft.counter = null;
    renderTrade();
    return true;
  }
  if (a === 'offerSend') {
    const o = game.offer;
    if (o) {
      netAct('offerSend', { v: o.ask || o.cash });
    }
    closeModal(true);
    return true;
  }
  if (a === 'offerAsk') {
    clientOfferAsk();
    return true;
  }
  return ['rotate', 'tutStart', 'tipsReset', 'turbo'].includes(a);
}
/** No anfitrião, estes botões não valem durante uma partida online. */
function hostLocalUI(a) {
  if (a === 'cardOk' && game && game.ui) return true;
  return ['rotate', 'tutStart'].includes(a);
}
/** Um toque de cada vez: tocar de novo enquanto conecta não abre outra sala. */
let connecting = false;
async function connectOnce(enter) {
  if (connecting) return;
  connecting = true;
  const slow = setTimeout(() => ltoast('A internet está instável. Ainda tentando…'), 6000);
  try {
    await enter();
  } finally {
    clearTimeout(slow);
    connecting = false;
  }
}
/** Já baixa o Firebase quando a pessoa abre a aba Online, para a sala abrir mais rápido. */
function warmUpRooms() {
  if (FIREBASE_CONFIG && !window.__mockRoom && !window.claude) loadFirebase().catch(() => {});
}
async function netConnect() {
  ltoast('Conectando…');
  const ns = await getRoomNs();
  if (!ns) {
    openModal(
      `<h3>O online não abriu</h3><p>Confira a internet e tente de novo. Contra bots e no mesmo aparelho continuam funcionando.</p><button class="btn gold" data-a="close">Entendi</button>`,
    );
    return null;
  }
  return ns;
}
function netLeave() {
  NET.lastG = null;
  NET.lastTq = null;
  for (const f of NET.offs)
    try {
      f();
    } catch (e) {}
  NET.offs = [];
  clearInterval(NET.watch);
  if (NET.room) NET.room.leave().catch(() => {});
  forgetSecrets();
  Object.assign(NET, {
    on: false,
    role: null,
    room: null,
    spect: false,
    started: false,
    host: null,
    q: [],
    last: {},
    owners: {},
    wmsg: null,
    ep: 0,
    hostCid: '',
    hostLost: false,
    stableG: null,
    away: {},
    outAt: {},
  });
  renderTv();
}
Object.assign(ACTIONS, {
  ocol: (d) => {
    lobby.ocol = +d.v;
    renderLobby();
  },
  netCreate: () => connectOnce(netCreate),
  netJoin: () => connectOnce(netJoin),
  netReturn: () => connectOnce(returnToRoom),
  netInvite: () => netInvite(),
  netStart: () => netStart(),
  netCancel: () => {
    netLeave();
    closeModal(true);
  },
  netRole: (d) => {
    NET.role0 = d.v === 's' ? 's' : 'p';
    if (NET.role === 'host') netLobbyPush();
    else NET.room && NET.room.presence({ role: NET.role0 }).catch(() => {});
    if (IS_TV && NET.role0 === 's') goFullScreen();
    waitRoom();
  },
  ncol: (d) => {
    lobby.ocol = +d.v;
    NET.room && NET.room.presence({ col: PLAYER_COLORS[lobby.ocol] }).catch(() => {});
    waitRoom();
  },
  roomLimit: (d) => {
    $('#r-lim').value = d.v;
    renderPresets();
    saveLobby();
    netLobbyPush();
    waitRoom();
  },
  nbots: (d) => {
    NET.bots = +d.v;
    netLobbyPush();
    waitRoom();
  },
});

;
// =====================================================================
// TV: letras grandes para ver do sofá e a tela que não pode apagar
//    Quem só assiste não aperta nada, e a TV acha que não tem ninguém.
// =====================================================================
const KEY_TV = 'donoIlha.tv';
const IS_TV = /\bTV\b|SmartTV|Tizen|Web0S|NetCast|BRAVIA|VIDAA|Viera|CrKey|\bAFT/i.test(navigator.userAgent || '');
/** Partida parada por este tempo: ninguém está olhando, e a tela pode descansar. */
const IDLE_SCREEN_MS = 30 * 60 * 1000;

let shownScale = '';
if (IS_TV) goLight();

const onlyWatching = () => NET.spect || (NET.on && !NET.started && NET.role0 === 's');
/** Tela grande vale para quem assiste, para TVs e para quem ligou no menu. */
function tvMode() {
  const saved = store.get(KEY_TV);
  return onlyWatching() || (saved ? saved === '1' : IS_TV);
}
function renderTv() {
  const page = document.documentElement,
    on = tvMode();
  page.classList.toggle('tv', on);
  const scale = Math.max(1, Math.min(innerWidth / 1100, innerHeight / 620)).toFixed(2);
  if (scale !== shownScale) page.style.setProperty('--k', (shownScale = scale));
  $('#game').classList.toggle('spect', NET.spect);
  $('#btn-full').hidden = !on || !document.fullscreenEnabled || !!document.fullscreenElement;
  if (on && zoom && innerWidth > innerHeight) setZoom(false, true);
  keepScreenOn();
}
async function goFullScreen() {
  try {
    await document.documentElement.requestFullscreen();
  } catch (e) {} // a TV pode não deixar: o jogo continua do mesmo jeito
}

// ---- tela acesa ----
let screenLock = null,
  askingLock = false,
  screenVideo = null,
  lastSight = '',
  lastSightAt = 0,
  idleTimer = null;
/** O que muda quando a partida anda. */
const sight = () =>
  game ? [game.round, game.turn, game.phase, game.rollN, game.log[0]].join() : `sala ${NET.room?.peers().length}`;
function shouldStayOn() {
  if (document.hidden || !(NET.on || (game && tvMode()))) return false;
  const now = sight();
  if (now !== lastSight) {
    lastSight = now;
    lastSightAt = Date.now();
  }
  return Date.now() - lastSightAt < IDLE_SCREEN_MS;
}
function letScreenSleep() {
  screenLock?.release().catch(() => {});
  screenLock = null;
  screenVideo?.pause();
}
/** Pede a tela acesa ao navegador. Se ele não tem esse pedido, um vídeo parado atrás da página faz o serviço. */
async function keepScreenOn() {
  clearTimeout(idleTimer);
  if (!shouldStayOn()) return letScreenSleep();
  idleTimer = setTimeout(keepScreenOn, IDLE_SCREEN_MS);
  if (askingLock) return;
  if (!screenLock && navigator.wakeLock) {
    askingLock = true;
    try {
      const lock = await navigator.wakeLock.request('screen');
      lock.addEventListener('release', () => {
        if (screenLock === lock) screenLock = null;
      });
      screenLock = lock;
    } catch (e) {} // bateria fraca ou aparelho que não deixa: tenta o vídeo
    askingLock = false;
    if (!shouldStayOn()) return letScreenSleep();
  }
  if (!screenLock || IS_TV) playScreenVideo();
}
function playScreenVideo() {
  if (!screenVideo) {
    screenVideo = document.createElement('video');
    Object.assign(screenVideo, { muted: true, loop: true, playsInline: true, src: 'midia/tela-acesa.mp4' });
    screenVideo.className = 'awake';
    screenVideo.setAttribute('aria-hidden', 'true');
    document.body.prepend(screenVideo);
  }
  if (screenVideo.paused) screenVideo.play()?.catch(() => {}); // recusado: tenta de novo na próxima jogada ou toque
}
document.addEventListener('visibilitychange', keepScreenOn);
document.addEventListener('fullscreenchange', renderTv);
document.addEventListener('pointerdown', () => {
  lastSightAt = Date.now();
  if (screenVideo?.paused) keepScreenOn();
});
addEventListener('resize', renderTv);

/** As cidades de cada um, por cor: cheia é da pessoa, vazada ainda falta. */
const setsHTML = (p) =>
  `<span class="sets">${GROUPS.map((group, g) => {
    const cities = GROUP_TILES[g].map((i) => (game.props[i].o === p.id ? '<i class="on"></i>' : '<i></i>'));
    return cities.some((city) => city.includes('on')) ? `<span style="--g:${group.c}">${cities.join('')}</span>` : '';
  }).join('')}</span>`;

Object.assign(ACTIONS, {
  tv: () => {
    store.set(KEY_TV, tvMode() ? '0' : '1');
    closeModal();
    render();
  },
  full: goFullScreen,
});
