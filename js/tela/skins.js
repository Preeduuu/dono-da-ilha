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
      ['azulejo', 'Azulejo', 'Casarões e azulejo azul'],
      ['praia', 'Praia', 'Areia e lagoa dos Lençóis'],
      ['reggae', 'Reggae', 'Verde, amarelo e vermelho'],
      ['boi', 'Bumba-boi', 'Veludo vinho e bordado dourado'],
      ['dark', 'Noite', 'Lua cheia e janelas acesas'],
      ['classic', 'Clássico', 'Feltro verde e madeira'],
    ],
  },
  {
    name: 'Delicados',
    skins: [
      ['guara', 'Guarás', 'Revoada vermelha no pôr do sol'],
      ['renda', 'Renda', 'Renda de bilro em lilás e rosé'],
      ['flores', 'Buganvília', 'Flores e borboletas no jardim'],
    ],
  },
  {
    name: 'Marcantes',
    skins: [
      ['couro', 'Vaqueiro', 'Couro costurado na Chapada das Mesas'],
      ['porto', 'Porto', 'Aço, navios e guindastes'],
      ['estadio', 'Estádio', 'Noite de clássico com refletores'],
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
    <span class="mini" data-skin="${key}"><svg class="scene" aria-hidden="true"><use href="#ilha"/></svg><svg class="flags" aria-hidden="true"><use href="#enfeite"/></svg><span class="f">${name}</span></span>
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
