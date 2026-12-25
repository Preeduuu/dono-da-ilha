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
