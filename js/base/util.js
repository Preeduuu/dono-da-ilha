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
