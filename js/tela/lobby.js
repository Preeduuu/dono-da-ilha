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
