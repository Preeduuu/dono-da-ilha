// =====================================================================
// CENÁRIO: a ilha desenhada em SVG. As cores vêm do tema (--s-*), e cada
//    tema liga ou desliga as peças da paisagem (--d-*: inline ou none).
// =====================================================================
/** Sorteio fixo: o desenho sai irregular, mas sempre igual. */
const wobble = (k, range) => (Math.abs(Math.sin(k * 127.1 + 3.7) * 43758.5453) % 1) * range - range / 2;
const drawTimes = (n, draw) => Array.from({ length: n }, (_, k) => draw(k)).join('');
/** Peça da paisagem que só aparece nos temas que a ligam. */
const piece = (name, svg, shown = 'none') => `<g style="display:var(--d-${name},${shown})">${svg}</g>`;

// ---- casarões: cada fachada tem telhado, portas e janelas próprios ----
const GROUND = 566;
const HOUSES = [
  { x: 86, top: 470, w: 104, wall: 'var(--s-wall1)', roof: 'telha', up: 'afa', down: 'jpj' },
  { x: 190, top: 428, w: 92, wall: 'url(#azulejo)', roof: 'mirante', up: 'aaa', down: 'jpp', balcony: true },
  { x: 282, top: 486, w: 128, wall: 'var(--s-wall2)', roof: 'telha', up: '', down: 'jpjj' },
  { x: 410, top: 440, w: 108, wall: 'var(--s-wall3)', roof: 'platibanda', up: 'afaa', down: 'pjpj', balcony: true },
  { x: 518, top: 476, w: 70, wall: 'url(#azulejo)', roof: 'telha', up: 'af', down: 'pj' },
  { x: 588, top: 452, w: 124, wall: 'var(--s-wall4)', roof: 'mirante', up: 'faaf', down: 'jppj' },
];
/** a: janela aberta · f: janela de folhas fechadas · j: janela com peitoril · p: porta */
function drawOpening(kind, x, bottom, width, height) {
  if (kind === 'j') bottom -= height * 0.32;
  const h = kind === 'j' ? height * 0.68 : height,
    arch = `M${x} ${bottom}V${bottom - h * 0.72}Q${x + width / 2} ${bottom - h * 1.18} ${x + width} ${bottom - h * 0.72}V${bottom}z`;
  const shut = kind === 'f' || kind === 'p';
  const middle = x + width / 2;
  return `<path d="${arch}" fill="${shut ? 'var(--s-door)' : 'var(--s-glass)'}" stroke="var(--s-trim)" stroke-width="4.5"/>${
    shut
      ? `<path d="M${middle} ${bottom}V${bottom - h * 0.92}M${x + 3} ${bottom - h * 0.35}h${width - 6}" stroke="var(--s-ink)" stroke-width="1.6"/>`
      : `<path d="M${middle} ${bottom}V${bottom - h * 0.9}M${x} ${bottom - h * 0.5}h${width}" stroke="var(--s-trim)" stroke-width="1.8"/>`
  }`;
}
function drawRow(kinds, { x, w }, bottom, height) {
  const pitch = w / kinds.length;
  return [...kinds].map((kind, k) => drawOpening(kind, x + pitch * (k + 0.2), bottom, pitch * 0.6, height)).join('');
}
function drawRoof({ x, top, w, roof, wall }) {
  const tiles = (
    left,
    y,
    width,
    rise,
  ) => `<path d="M${left - 7} ${y}L${left + 9} ${y - rise}H${left + width - 9}L${left + width + 7} ${y}z" fill="var(--s-roof)" stroke="var(--s-ink)" stroke-width="2.5"/>
    <path d="${drawTimes(Math.floor(width / 9), (k) => `M${left + 2 + k * 9 + wobble(k + left, 3)} ${y - 3}l${2 + wobble(k, 2)} ${-rise * (0.5 + wobble(k * 3, 0.6))}`)}" stroke="var(--s-ink)" stroke-width="1.4" opacity=".6"/>`;
  if (roof === 'platibanda')
    return `<path d="M${x - 4} ${top}v-17h${w * 0.32}q${w * 0.18} -26 ${w * 0.36} 0h${w * 0.32 + 8}v17z" fill="var(--s-trim)" stroke="var(--s-ink)" stroke-width="2.5"/><circle cx="${x + w / 2}" cy="${top - 15}" r="4.5" fill="var(--s-roof)"/>`;
  if (roof === 'telha') return tiles(x, top, w, 21);
  const mx = x + w * 0.27,
    mw = w * 0.46; // mirante: o quartinho no alto dos sobrados de São Luís
  return `${tiles(x, top, w, 19)}<path d="M${mx} ${top - 17}v-30h${mw}v30z" fill="${wall}" stroke="var(--s-ink)" stroke-width="2.5"/>
    ${drawRow('af', { x: mx, w: mw }, top - 18, 20)}${tiles(mx, top - 47, mw, 14)}`;
}
function drawBalcony({ x, w }, y) {
  return `<path d="M${x + 5} ${y}h${w - 10}v5h-${w - 10}z" fill="var(--s-trim)" stroke="var(--s-ink)" stroke-width="1.6"/>
    <path d="M${x + 7} ${y - 15}h${w - 14}M${x + 7} ${y - 15}v15${drawTimes(Math.floor((w - 14) / 6), (k) => `m6 -15v15`)}" stroke="var(--s-ink)" stroke-width="1.7" fill="none"/>`;
}
function drawHouse(house) {
  const { x, top, w, wall, up, down, balcony } = house,
    floor = top + (GROUND - top) * 0.49,
    hatch = drawTimes(
      Math.floor((GROUND - top) / 8),
      (k) => `M${x + w - 2} ${top + 12 + k * 8}l${-11 + wobble(k + x, 7)} 7`,
    );
  return `${drawRoof(house)}<rect x="${x}" y="${top}" width="${w}" height="${GROUND - top}" fill="${wall}" stroke="var(--s-ink)" stroke-width="2.5"/>
    <path d="M${x} ${GROUND - 7}h${w}v7h-${w}z" fill="var(--s-door)" opacity=".7"/><path d="${hatch}" stroke="var(--s-ink)" stroke-width="1.6" opacity=".5"/>
    ${up ? drawRow(up, house, floor - 4, 40) : ''}${balcony ? drawBalcony(house, floor - 4) : up ? `<path d="M${x} ${floor + 3}h${w}" stroke="var(--s-trim)" stroke-width="4"/>` : ''}
    ${drawRow(down, house, GROUND, up ? 42 : 52)}`;
}

// ---- gente e festa no cais ----
/** O boi da brincadeira: barra de pano, couro bordado e chifre com fita. */
const BOI = `<g transform="translate(330 560)" stroke="var(--s-ink)" stroke-width="2.200" stroke-linejoin="round">
  <path d="M-46 14Q-50 -14 -40 -30H34Q46 -14 42 14L34 10L24 15L14 10L4 15L-6 10L-16 15L-26 10L-36 15z" fill="var(--f1)"/>
  <path d="M-40 -28Q-34 -50 0 -50Q30 -50 36 -28Q0 -16 -40 -28z" fill="#1d1830"/>
  <path d="M-22 -37l4 -6l4 6l-4 6zM16 -37l4 -6l4 6l-4 6z" fill="var(--f4)" stroke-width="1"/><circle cy="-37" r="6" fill="var(--f2)" stroke-width="1"/>
  <path d="M-36 -10h74M-38 0h78" stroke="var(--f2)" stroke-width="3" stroke-dasharray="3 6"/>
  <path d="M32 -46Q40 -62 56 -56L66 -38Q58 -28 48 -32Q36 -34 32 -46z" fill="#1d1830"/><path d="M42 -58Q36 -76 48 -82Q46 -70 52 -60M54 -58Q62 -72 72 -68Q62 -64 60 -53" fill="var(--s-trim)" stroke-width="1.600"/>
  <path d="M48 -80q-12 2 -14 14M48 -80q-6 8 -4 18" stroke="var(--f2)" fill="none"/><circle cx="54" cy="-47" r="2" fill="#fff" stroke="none"/>
  <path d="M-42 -26Q-58 -20 -54 0" fill="none" stroke-width="3.500"/></g>`;
/** Paredão de radiola na calçada. */
const RADIOLA = `<g stroke="var(--s-ink)" stroke-width="2.200">${[0, 1]
  .map(
    (k) =>
      `<rect x="${476 + k * 33}" y="520" width="31" height="46" fill="${k ? 'var(--f3)' : 'var(--f2)'}"/><circle cx="${491.5 + k * 33}" cy="550" r="10.500" fill="#1d1830"/><circle cx="${491.5 + k * 33}" cy="550" r="3.500" fill="var(--f1)"/><circle cx="${491.5 + k * 33}" cy="530" r="5" fill="#1d1830"/>`,
  )
  .join(
    '',
  )}<rect x="484" y="502" width="48" height="18" fill="var(--f1)"/><path d="M490 511h36" stroke-dasharray="4 4"/></g>`;
const LAMP = `<path d="M432 566V498M424 498h16l-3 -17h-10z" fill="var(--f1)" stroke="var(--s-ink)" stroke-width="3"/>`;

// ---- natureza ----
const PALMS = `<path d="M60 566q-4 -60 6 -112" stroke="var(--s-trunk)" stroke-width="8" fill="none"/><path d="M66 456q-44 -22 -62 14q30 -14 62 -14q-22 -46 -58 -42q36 12 58 42q14 -46 52 -40q-34 10 -52 40q48 -20 60 18q-26 -20 -60 -18q30 16 24 50q-10 -34 -24 -50q-34 18 -28 52q8 -36 28 -52z" fill="var(--s-leaf)"/>
  <path d="M748 566q6 -44 -2 -84" stroke="var(--s-trunk)" stroke-width="7" fill="none"/><path d="M746 484q-36 -18 -50 12q24 -12 50 -12q-18 -38 -48 -34q30 10 48 34q12 -38 42 -32q-28 8 -42 32q40 -16 50 14q-22 -16 -50 -14q24 14 20 42q-8 -28 -20 -42z" fill="var(--s-leaf)"/>`;
const DUNES = `<path d="M-800 500Q-560 420 -330 480T-40 455Q90 400 230 462T470 470Q640 395 800 455T1130 440Q1360 410 1600 490V600H-800z" fill="var(--s-dune2)"/>
  <path d="M-800 540Q-520 470 -240 520T90 500Q230 450 380 510T640 505Q760 470 900 505T1600 500V600H-800z" fill="var(--s-dune)"/>
  <path d="M-640 552q120 -28 250 0zM610 542q90 -26 190 0zM870 556q160 -34 330 0zM30 548q60 -20 130 0z" fill="var(--s-lagoon)"/>`;
/** Guará voando, com as pontas das asas pretas. */
const flyingBird = (x, y, size) => `<g transform="translate(${x} ${y}) scale(${size})">
    <path d="M2 2C-8 -20 -30 -34 -60 -30C-42 -20 -32 -8 -18 7z" fill="var(--s-bird2)"/>
    <path d="M-24 6C-8 -6 12 -8 26 -2Q34 -8 46 -7L46 -2Q36 -2 28 5C12 14 -8 13 -40 12z" fill="var(--s-bird)"/>
    <path d="M-4 3C6 -20 26 -36 54 -36C42 -24 32 -8 18 5z" fill="var(--s-bird)"/>
    <path d="M54 -36q-12 1 -21 7l10 3q6 -5 11 -10zM-60 -30q13 -1 24 5l-10 3q-7 -5 -14 -8z" fill="#1c1420"/>
    <circle cx="46" cy="-5" r="4.5" fill="var(--s-bird)"/><path d="M49 -7Q62 -6 66 4Q58 -2 48 -2z" fill="#3b1c22"/>
  </g>`;
/** Guará na beira d'água. */
const wadingBird = (x, y, size) => `<g transform="translate(${x} ${y}) scale(${size} ${Math.abs(size)})">
    <path d="M-4 34v36M8 34l3 36" stroke="var(--s-bird2)" stroke-width="3"/>
    <path d="M-38 30C-26 6 2 0 20 14C22 32 0 42 -38 30z" fill="var(--s-bird)"/>
    <path d="M-38 30C-30 18 -14 12 0 16C-6 30 -20 34 -38 30z" fill="var(--s-bird2)"/>
    <path d="M14 20C34 12 16 -8 26 -22" stroke="var(--s-bird)" stroke-width="8" stroke-linecap="round" fill="none"/>
    <circle cx="28" cy="-24" r="7.5" fill="var(--s-bird)"/><circle cx="30" cy="-26" r="1.7" fill="#1c1420"/>
    <path d="M33 -28Q56 -24 58 0Q48 -16 31 -19z" fill="#3b1c22"/>
  </g>`;
const FLOCK =
  [
    [330, 300, 1.15],
    [452, 262, 0.8],
    [215, 330, 0.72],
    [560, 330, 0.95],
    [480, 392, 0.55],
    [100, 372, 0.6],
  ]
    .map((b) => flyingBird(...b))
    .join('') + wadingBird(-60, 560, 1);
const WADERS = wadingBird(250, 608, 0.95) + wadingBird(330, 622, -0.8) + wadingBird(575, 610, 0.85);

/** Mandacaru: braços em curva com nervuras. */
const cactus = (x, y, size) => {
  const arms = 'M0 0V-120M0 -38H-24Q-34 -38 -34 -50V-78M0 -56H22Q32 -56 32 -68V-100';
  return `<g transform="translate(${x} ${y}) scale(${size})" fill="none" stroke-linecap="round">
    <path d="${arms}" stroke="var(--s-leaf)" stroke-width="20"/><path d="${arms}" stroke="var(--s-leaf2)" stroke-width="3" stroke-dasharray="7 9"/>
    <circle cy="-131" r="5" fill="var(--s-bird)"/><circle cx="32" cy="-111" r="4.5" fill="var(--s-bird)"/></g>`;
};
/** Chapada das Mesas: paredões de topo reto. */
const MESAS = `<path d="M-800 420H-420L-380 520H-800zM-60 520L-24 372H150L178 430H240L268 520zM500 520L524 420H590L606 340H812L846 520zM1000 520L1040 410H1600V520z" fill="var(--s-rock)"/>
  <path d="M-24 372H150L156 384H-27zM606 340H812L815 354H603zM178 430H240L243 438H182zM524 420H590L588 429H521z" fill="var(--s-rock2)"/>
  <path d="M10 392l-8 128M58 392v128M112 392l10 128M650 362l-10 158M700 362v158M762 362l12 158" stroke="var(--s-rock2)" stroke-width="5" opacity=".6"/>`;

// ---- renda ----
const drawDoily = () => `<g transform="translate(${SUN.x} ${SUN.y - 20}) scale(.82)" fill="none" stroke="var(--s-lace)">
  <circle r="184" stroke-width="3"/><circle r="126" stroke-width="3"/><circle r="66" stroke-width="3"/><circle r="22" stroke-width="3"/>
  ${drawTimes(24, (k) => `<g transform="rotate(${k * 15})"><circle cy="-198" r="22" stroke-width="3"/><circle cy="-198" r="7" fill="var(--s-lace)" stroke="none"/><path d="M0 -128Q16 -154 0 -182Q-16 -154 0 -128z" stroke-width="2.5"/></g>`)}
  ${drawTimes(12, (k) => `<g transform="rotate(${k * 30})"><path d="M0 -68Q22 -96 0 -124Q-22 -96 0 -68z" stroke-width="3"/><path d="M0 -24Q12 -44 0 -64Q-12 -44 0 -24z" stroke-width="2.5"/></g>`)}
  </g>`;

// ---- flores ----
const flower = (x, y, size, color) => `<g transform="translate(${x} ${y}) scale(${size})">
    ${drawTimes(5, (k) => `<path transform="rotate(${k * 72})" d="M0 0C-13 -7 -12 -23 0 -25C12 -23 13 -7 0 0z" fill="${color}"/>`)}
    <circle r="5.5" fill="#ffd45e"/></g>`;
const leaf = (x, y, turn) =>
  `<path transform="translate(${x} ${y}) rotate(${turn})" d="M0 0Q14 -13 34 0Q14 13 0 0z" fill="var(--s-leaf)"/>`;
const BLOOM_COLORS = ['var(--f1)', 'var(--f2)', 'var(--f4)'];
const BLOOMS = [
  [18, 22, 1.7],
  [62, 14, 1.25],
  [28, 66, 1.3],
  [98, 34, 1.4],
  [138, 12, 1.5],
  [60, 54, 0.95],
  [176, 34, 1],
  [16, 106, 1],
  [214, 14, 1.15],
  [252, 26, 0.8],
];
const BRANCH = `<path d="M0 130Q12 60 90 30T290 10" fill="none" stroke="var(--s-trunk)" stroke-width="4"/>
  ${[
    [30, 90, 60],
    [84, 40, 70],
    [120, 30, 40],
    [160, 26, 65],
    [200, 24, 40],
    [240, 14, 60],
    [276, 12, 20],
    [10, 124, 80],
  ]
    .map((l) => leaf(...l))
    .join('')}
  ${BLOOMS.map(([x, y, size], k) => flower(x, y, size, BLOOM_COLORS[k % 3])).join('')}`;
const butterfly = (x, y, size, color) => `<g transform="translate(${x} ${y}) rotate(-14) scale(${size})">
    <path d="M0 0C-8 -22 -30 -24 -28 -8C-27 2 -12 5 0 2C12 5 27 2 28 -8C30 -24 8 -22 0 0z" fill="${color}"/>
    <path d="M0 2C-12 4 -20 14 -12 20C-6 24 -1 12 0 4C1 12 6 24 12 20C20 14 12 4 0 2z" fill="var(--s-trim)"/>
    <path d="M0 -7V13" stroke="#3a2440" stroke-width="3" stroke-linecap="round"/></g>`;
const GARDEN =
  butterfly(236, 300, 1.2, 'var(--f1)') +
  butterfly(585, 250, 0.95, 'var(--f2)') +
  drawTimes(22, (k) => {
    const x = -760 + k * 110 + (k % 3) * 14;
    return leaf(x - 16, 562, -30) + flower(x, 552 - (k % 2) * 8, 0.7, BLOOM_COLORS[k % 3]);
  });

// ---- porto ----
const CONTAINERS = ['var(--f1)', 'var(--f2)', 'var(--f3)', 'var(--f4)', 'var(--f5)'];
const container = (x, y, k) =>
  `<rect x="${x}" y="${y}" width="42" height="19" fill="${CONTAINERS[k % 5]}"/><path d="M${x + 8} ${y + 3}v13m9 -13v13m9 -13v13m9 -13v13" stroke="#000" stroke-opacity=".22" stroke-width="3"/>`;
const crane = (x, size) => `<g transform="translate(${x} 566) scale(${size})" fill="none" stroke="var(--s-crane)">
    <path d="M-34 0L-22 -190M34 0L22 -190M-28 -96H28M-34 0L28 -96M34 0L-28 -96" stroke-width="7"/>
    <path d="M-110 -190H150" stroke-width="12"/><path d="M0 -250L-100 -192M0 -250L140 -192M0 -250V-190" stroke-width="4"/>
    <path d="M104 -186v54" stroke-width="3"/><rect x="84" y="-134" width="42" height="19" fill="var(--f1)" stroke="none"/>
    <rect x="-20" y="-186" width="26" height="20" fill="var(--s-crane)" stroke="none"/></g>`;
const DOCKS =
  crane(170, 1) +
  crane(610, 1.12) +
  drawTimes(9, (k) => container(290 + (k % 5) * 45, 547 - Math.floor(k / 5) * 20, k)) +
  drawTimes(10, (k) => container(820 + (k % 6) * 45, 547 - Math.floor(k / 6) * 20, k + 2)) +
  drawTimes(10, (k) => container(-330 + (k % 6) * 45, 547 - Math.floor(k / 6) * 20, k + 1));
const SHIP = `<g transform="translate(400 0)">
    ${drawTimes(12, (k) => container(-112 + (k % 6) * 44, 610 - Math.floor(k / 6) * 20, k * 2 + (k > 5 ? 1 : 0)))}
    <path d="M-176 576h48v54h-48z" fill="var(--s-trim)"/><path d="M-170 584h36v9h-36z" fill="var(--s-glass)"/><path d="M-160 576v-20h14v20z" fill="var(--f1)"/>
    <path d="M-190 628H196L168 664H-172z" fill="var(--s-hull)"/><path d="M-184 636H190" stroke="var(--f1)" stroke-width="5"/></g>`;

// ---- estádio ----
const tower = (
  x,
) => `<g transform="translate(${x} 0)"><path d="M-7 500L-3 262M7 500L3 262M-6 440L5 400M6 440L-5 400M-5 360L4 320M5 360L-4 320" stroke="var(--s-crane)" stroke-width="4" fill="none"/>
    <rect x="-44" y="204" width="88" height="60" rx="5" fill="var(--s-hull)"/>${drawTimes(12, (k) => `<circle cx="${-31 + (k % 4) * 20.6}" cy="${215 + Math.floor(k / 4) * 19}" r="7" fill="var(--s-sun)"/>`)}</g>`;
const SKIN_TONES = ['#8a5233', '#c98d5f', '#5b3421', '#e3b48c'];
const CROWD = ['var(--f1)', 'var(--f2)', 'var(--f4)', 'var(--f5)', 'var(--f3)'];
const STANDS = `${tower(70)}${tower(730)}
  <path d="M-800 420Q400 340 1600 420V566H-800z" fill="var(--s-rock)"/>
  ${drawTimes(7, (row) =>
    drawTimes(100, (k) => {
      const x = -790 + k * 24 + (row % 2) * 12 + wobble(k + row * 31, 5),
        y = 402 + row * 19 - 34 * (1 - ((x - 400) / 1200) ** 2) + wobble(k * 3 + row, 5);
      return `<path d="M${(x - 9).toFixed(0)} ${(y + 21).toFixed(0)}q0 -14 9 -14t9 14z" fill="${CROWD[(k * 7 + row * 3 + ((k * k) % 3)) % 5]}"/><circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="5" fill="${SKIN_TONES[(k * 5 + row) % 4]}"/>`;
    }),
  )}
  <path d="M-800 536H1600v30H-800z" fill="var(--s-hull)"/>
  ${drawTimes(16, (k) => `<rect x="${-790 + k * 150}" y="541" width="138" height="20" rx="3" fill="${CROWD[k % 5]}"/>`)}`;
const PITCH = `${drawTimes(9, (k) => `<path d="M${-800 + k * 280} 578h140l-60 330h-140z" fill="#fff" opacity=".07"/>`)}
  <path d="M-800 592H1600" stroke="var(--s-foam)" stroke-width="5"/><path d="M400 592V900" stroke="var(--s-foam)" stroke-width="5"/>
  <ellipse cx="400" cy="672" rx="150" ry="44" fill="none" stroke="var(--s-foam)" stroke-width="5"/>
  <g transform="translate(560 612)"><ellipse cy="27" rx="24" ry="5" opacity=".25"/><circle r="25" fill="#fff"/><path d="M0 -10l10 7l-4 12h-12l-4 -12zM0 -25l7 5l-7 5l-7 -5zM22 -8l2 9l-8 2l-3 -8zM-22 -8l-2 9l8 2l3 -8zM12 21l-8 3l-1 -7l7 -4zM-12 21l8 3l1 -7l-7 -4z" fill="#141c2c"/></g>`;

// ---- céu, mar e barco ----
const SUN = { x: 640, y: 330, r: 104 };
/** Riscos de goiva em volta do sol. */
const SUN_RAYS = `<path d="${drawTimes(26, (k) => {
  const turn = (k / 26) * 2 * Math.PI,
    from = SUN.r + 14 + wobble(k, 6),
    to = from + 24 + wobble(k + 9, 26),
    at = (d) => `${(SUN.x + Math.cos(turn) * d).toFixed(1)} ${(SUN.y + Math.sin(turn) * d).toFixed(1)}`;
  return `M${at(from)}L${at(to)}`;
})}" stroke="var(--s-sun)" stroke-width="6" stroke-linecap="round"/>`;
const CLOUDS = `<g fill="none" stroke="var(--s-halo)" stroke-width="7" stroke-linecap="round"><path d="M70 262h92q6 -26 34 -22q26 -22 48 2q30 -4 32 20h36M120 280h118"/><path d="M-330 330h110q10 -24 38 -18q30 -14 44 18h60M1010 260h120q8 -22 34 -18q26 -18 44 18h70"/></g>`;
const SAILBOAT = `<g style="transform:translateX(var(--boat,0px))" stroke="var(--s-ink)" stroke-width="2.500" stroke-linejoin="round">
  <path d="M654 622Q716 634 786 612L764 648Q716 658 676 648z" fill="var(--f2)"/><path d="M660 632Q716 644 778 624" stroke="var(--f1)" stroke-width="4" fill="none"/>
  <path d="M708 628L716 496" stroke-width="5"/><path d="M714 500Q770 552 768 608Q738 600 709 612z" fill="var(--s-trim)"/><path d="M732 526l4 78M750 550l3 56" stroke-width="1.400" opacity=".6"/><path d="M706 520Q676 566 668 610L704 616z" fill="var(--f1)"/></g>`;
/** Marolas soltas, cada uma de um tamanho. */
const WAVES = `<path d="${drawTimes(74, (k) => {
  const row = k % 4,
    x = -780 + Math.floor(k / 4) * 130 + row * 41 + wobble(k, 40);
  return `M${x.toFixed(0)} ${(602 + row * 22 + wobble(k + 5, 9)).toFixed(0)}q${(14 + wobble(k + 2, 8)).toFixed(0)} -11 ${(30 + wobble(k, 14)).toFixed(0)} 0`;
})}" fill="none" stroke="var(--s-foam)" stroke-width="4" stroke-linecap="round"/>`;

// ---- enfeite do topo ----
const FLAG_ROPES = [
  { from: [-10, 0], bend: [180, 150], to: [420, -14] },
  { from: [380, -14], bend: [620, 150], to: [810, 0] },
];
/** Repete um enfeite ao longo de uma corda pendurada, virado conforme a curva. */
function hangAlong({ from, bend, to }, count, draw) {
  const rope = `<path d="M${from}Q${bend} ${to}" fill="none" stroke="var(--s-line)" stroke-width="2"/>`;
  return (
    rope +
    drawTimes(count, (k) => {
      const t = (k + 0.6) / count,
        at = (axis) => (1 - t) ** 2 * from[axis] + 2 * t * (1 - t) * bend[axis] + t * t * to[axis],
        slope = (axis) => 2 * (1 - t) * (bend[axis] - from[axis]) + 2 * t * (to[axis] - bend[axis]);
      const turn = (Math.atan2(slope(1), slope(0)) * 180) / Math.PI;
      return `<g transform="translate(${at(0).toFixed(1)} ${at(1).toFixed(1)}) rotate(${turn.toFixed(1)})">${draw(k)}</g>`;
    })
  );
}
/** Bandeirinha de papel de seda, com a ponta cortada à tesoura. */
const FLAGS = FLAG_ROPES.map((rope) =>
  hangAlong(
    rope,
    11,
    (k) =>
      `<path transform="rotate(${wobble(k, 14).toFixed(1)}) scale(${(1 + wobble(k + 4, 0.24)).toFixed(2)})" d="M-11 0h22l-1 27l-10 -10l-11 9z" fill="var(--f${(k % 5) + 1})"/>`,
  ),
).join('');
const BULBS = FLAG_ROPES.map((rope) =>
  hangAlong(
    rope,
    10,
    (k) =>
      `<circle cy="15" r="17" fill="var(--f${(k % 2) + 1})" opacity=".22"/><path d="M-4 0h8v7h-8z" fill="var(--s-line)"/><circle cy="14" r="8.5" fill="var(--f${(k % 2) + 1})"/>`,
  ),
).join('');
const LACE_EDGE = drawTimes(
  17,
  (k) => `<g transform="translate(${k * 50} 0)" stroke="var(--s-lace)" fill="none">
    <path d="M-25 0V22A25 27 0 0 0 25 22V0z" fill="var(--s-lace)" stroke="none"/>
    <g fill="var(--s-sky)" stroke="none">${drawTimes(6, (n) => `<path transform="translate(0 20) rotate(${n * 60})" d="M0 -3Q7 -9 0 -16Q-7 -9 0 -3z"/>`)}<circle cx="-19" cy="5" r="3.2"/><circle cx="19" cy="5" r="3.2"/></g>
    ${drawTimes(5, (n) => `<circle cx="${(26 * Math.cos((n * Math.PI) / 4)).toFixed(1)}" cy="${(22 + 28 * Math.sin((n * Math.PI) / 4)).toFixed(1)}" r="4.6" stroke-width="2.4"/>`)}</g>`,
);

/** Traço tremido e grão de tinta, para a cena parecer impressa e não recortada no computador. */
const INK_WOBBLE = `<filter id="tremido" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="1" seed="4"/><feDisplacementMap in="SourceGraphic" scale="5" xChannelSelector="R" yChannelSelector="G"/></filter>`;
/** O grão é um azulejo pequeno repetido: calcular o ruído na cena inteira travava os celulares. */
const GRAIN_TILE = `<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160"><filter id="g" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="1.1" numOctaves="1" seed="8" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -3 1.55"/></filter><rect width="160" height="160" filter="url(#g)"/></svg>`;
const PRINT_EFFECTS = `${INK_WOBBLE}<pattern id="grao" width="160" height="160" patternUnits="userSpaceOnUse"><image width="160" height="160" href="data:image/svg+xml,${encodeURIComponent(GRAIN_TILE)}"/></pattern>`;
const SCENE = `<symbol id="ilha" viewBox="0 0 800 800" preserveAspectRatio="xMidYMax slice"><g style="transform:translateY(var(--drop,0px))">
  <rect x="-800" y="-800" width="2400" height="1700" fill="var(--s-sky)"/>
  <g style="filter:var(--wobble)">${piece('sun', `${SUN_RAYS}<circle cx="${SUN.x}" cy="${SUN.y}" r="${SUN.r}" fill="var(--s-sun)"/>`, 'inline')}${piece('clouds', CLOUDS, 'inline')}
  ${piece('doily', drawDoily())}${piece('mesas', MESAS)}${piece('dunes', DUNES, 'inline')}
  ${piece('docks', DOCKS)}${piece('stands', STANDS)}
  ${piece('houses', HOUSES.map(drawHouse).join(''), 'inline')}${piece('palms', PALMS, 'inline')}
  ${piece('party', LAMP + RADIOLA + BOI, 'inline')}${piece('garden', GARDEN)}${piece('cactus', cactus(50, 568, 1.05) + cactus(752, 568, 0.8) + cactus(-90, 568, 0.9) + cactus(900, 568, 1))}
  <rect x="-800" y="562" width="2400" height="16" fill="var(--s-quay)"/><path d="M-800 563H1600M-800 578H1600" stroke="var(--s-ink)" stroke-width="2.500"/><rect x="-800" y="578" width="2400" height="330" fill="var(--s-sea)"/>
  ${piece('waves', WAVES, 'inline')}${piece('pitch', PITCH)}${piece('birds', FLOCK)}${piece('waders', WADERS)}${piece('ship', SHIP)}${piece('boat', SAILBOAT, 'inline')}</g>
  <rect x="-800" y="-800" width="2400" height="1700" fill="url(#grao)" opacity=".2"/></g>
</symbol>`;
const GARLAND = `<symbol id="enfeite" viewBox="0 0 800 150" preserveAspectRatio="xMidYMin meet"><g style="filter:var(--wobble)">
  ${piece('flags', FLAGS, 'inline')}${piece('bulbs', BULBS)}${piece('lace', LACE_EDGE)}
  ${piece('blooms', `${BRANCH}<g transform="translate(800 0) scale(-1 1)">${BRANCH}</g>`)}</g>
</symbol>`;
$('#art').innerHTML += PRINT_EFFECTS + SCENE + GARLAND;
