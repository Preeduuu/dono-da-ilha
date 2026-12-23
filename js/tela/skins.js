// =====================================================================
// TEMAS: a lista que aparece no menu. As cores e a paisagem de cada um
//    ficam em css/themes.css, na regra [data-skin='...'].
// =====================================================================
const SKIN_GROUPS = [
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
const SKINS = SKIN_GROUPS.flatMap((group) => group.skins);
const currentSkin = () => SKINS.find(([key]) => key === document.documentElement.dataset.skin) || SKINS[0];

function applySkin(key) {
  if (!SKINS.some(([k]) => k === key)) key = SKINS[0][0];
  document.documentElement.dataset.skin = key;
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
