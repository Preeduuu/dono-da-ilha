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
