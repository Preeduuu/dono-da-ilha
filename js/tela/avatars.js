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
