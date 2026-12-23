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
