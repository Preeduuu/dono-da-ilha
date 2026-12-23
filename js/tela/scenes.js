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

const SEXY_SHOP = `${block(130, 326, 540, 240, 'var(--s-wall3)')}
  ${block(170, 270, 460, 66, 'var(--s-ink)', 'rx="8"')}${lettering(400, 320, 46, 'Sexy Shop', 'var(--f1)')}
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

const balloon = (x, y, w, h, tail, text, size, fill, ink) =>
  `<path d="M${x} ${y}h${w}v${h}h${-w * 0.55}l${tail} 34l${-tail * 0.4 - w * 0.12} -34H${x}z" fill="${fill}" ${OUTLINE}/>${lettering(x + w / 2, y + h * 0.7, size, text, ink)}`;
/** Balão de gibi com pontas, para o palavrão que ninguém lê. */
const burstBalloon = (cx, cy, points) =>
  `M${drawTimes(points * 2, (k) => {
    const turn = (k / points) * Math.PI,
      far = k % 2 ? 0.76 : 1 + wobble(k + 3, 0.16);
    return `${k ? 'L' : ''}${(cx + Math.cos(turn) * 236 * far).toFixed(0)} ${(cy + Math.sin(turn) * 124 * far).toFixed(0)}`;
  })}z`;
const BOCA_SUJA = `<path d="${burstBalloon(408, 372, 15)}" fill="var(--f1)" ${OUTLINE}/>${lettering(408, 400, 82, '#@%&amp;!', 'var(--s-ink)')}
  ${balloon(66, 488, 176, 58, -26, 'Otário!', 36, 'var(--s-trim)', 'var(--s-ink)')}${balloon(556, 484, 176, 58, 26, 'Cuzão!', 36, 'var(--f2)', 'var(--s-trim)')}
  <g transform="translate(396 526) rotate(-14)" ${OUTLINE}><path d="M-58 -13L34 -46V46L-58 15z" fill="var(--f2)"/><path d="M34 -46q22 46 0 92z" fill="var(--s-trim)"/><path d="M-76 -14h20v29h-20z" fill="var(--s-ink)"/><path d="M-34 24l8 32h18l-6 -24z" fill="var(--s-ink)"/></g>`;

const mapScene = (
  id,
  art,
) => `<symbol id="${id}" viewBox="0 0 800 800" preserveAspectRatio="xMidYMax slice"><g style="transform:translateY(var(--drop,0px))">
  <rect x="-800" y="-800" width="2400" height="1700" fill="var(--s-sky)"/>
  <g style="filter:var(--wobble)"><g style="transform:scale(var(--art,1));transform-origin:400px 566px"><circle cx="400" cy="420" r="300" fill="var(--s-halo)"/>${art}</g>
  <rect x="-800" y="562" width="2400" height="16" fill="var(--s-quay)"/><path d="M-800 563H1600M-800 578H1600" stroke="var(--s-ink)" stroke-width="2.5"/></g>
  <rect x="-800" y="578" width="2400" height="330" fill="var(--s-sea)"/>
  <rect x="-800" y="-800" width="2400" height="1700" fill="url(#grao)" opacity=".2"/></g>
</symbol>`;
$('#art').innerHTML +=
  mapScene('cena-sexy', SEXY_SHOP) +
  mapScene('cena-boteco', BOTECO) +
  mapScene('cena-firma', FIRMA) +
  mapScene('cena-churrasco', CHURRASCO) +
  mapScene('cena-xingo', BOCA_SUJA);
