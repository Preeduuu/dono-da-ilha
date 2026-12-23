// Carrega os scripts do jogo dentro do Node com um navegador de mentira.
// O relógio também é simulado: as partidas inteiras rodam em milissegundos.
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.join(__dirname, '..');

/** Elemento falso: aceita qualquer leitura, escrita ou chamada. */
function fakeElement() {
  const store = { hidden: false, checked: false, value: '', innerHTML: '', textContent: '', dataset: {}, children: [] };
  const self = new Proxy(function () {}, {
    get(_, key) {
      if (key in store) return store[key];
      if (key === Symbol.toPrimitive) return () => 0;
      if (key === Symbol.iterator) return undefined;
      if (typeof key === 'string' && /^(offset|client|scroll)(Left|Top|Width|Height)$/.test(key)) return 0;
      if (key === 'style') return (store.style = { setProperty() {} });
      if (key === 'classList') return { add() {}, remove() {}, toggle() {}, contains: () => false };
      if (key === 'getBoundingClientRect') return () => ({ left: 0, top: 0, width: 0, height: 0 });
      if (key === 'querySelectorAll') return () => [];
      if (['querySelector', 'closest', 'firstChild', 'appendChild'].includes(key)) {
        return key === 'firstChild' ? fakeElement() : () => fakeElement();
      }
      return () => undefined;
    },
    set(_, key, value) {
      store[key] = value;
      return true;
    },
  });
  return self;
}

/** Fila de timers com tempo virtual. */
function fakeClock() {
  let now = 1_700_000_000_000;
  let nextId = 1;
  const queue = new Map();
  const add = (fn, ms, every) => {
    queue.set(nextId, { fn, at: now + Math.max(0, ms || 0), every });
    return nextId++;
  };
  return {
    now: () => now,
    setTimeout: (fn, ms) => add(fn, ms, 0),
    setInterval: (fn, ms) => add(fn, ms, Math.max(1, ms)),
    clear: (id) => queue.delete(id),
    /** Executa o próximo timer. Devolve false se não houver nenhum. */
    step() {
      let best = null;
      for (const [id, t] of queue) if (!best || t.at < best[1].at) best = [id, t];
      if (!best) return false;
      const [id, timer] = best;
      now = Math.max(now, timer.at);
      if (timer.every) timer.at = now + timer.every;
      else queue.delete(id);
      timer.fn();
      return true;
    },
  };
}

/** Com um relógio em comum, vários aparelhos jogam a mesma partida (online.test.js). */
function createGame({ clock = fakeClock(), saved = new Map(), extras = {}, files = {} } = {}) {
  const elements = new Map();
  const get = (selector) => {
    if (!elements.has(selector)) elements.set(selector, fakeElement());
    return elements.get(selector);
  };
  class FakeDate extends Date {
    static now() {
      return clock.now();
    }
  }
  const sandbox = {
    console,
    crypto: globalThis.crypto,
    Date: FakeDate,
    document: {
      querySelector: get,
      querySelectorAll: () => [],
      createElement: fakeElement,
      addEventListener() {},
      documentElement: fakeElement(),
      activeElement: null,
      hidden: true,
    },
    navigator: {},
    location: { search: '', pathname: '/', origin: 'http://localhost' },
    history: { replaceState() {} },
    URLSearchParams,
    localStorage: {
      getItem: (k) => saved.get(k) ?? null,
      setItem: (k, v) => saved.set(k, String(v)),
      removeItem: (k) => saved.delete(k),
    },
    ResizeObserver: class {
      observe() {}
    },
    DOMParser: class {
      parseFromString(html) {
        return { body: { textContent: html.replace(/<[^>]*>/g, '') } };
      }
    },
    addEventListener() {},
    matchMedia: () => ({ matches: false, addEventListener() {} }),
    requestAnimationFrame: (fn) => clock.setTimeout(fn, 16),
    setTimeout: clock.setTimeout,
    setInterval: clock.setInterval,
    clearTimeout: clock.clear,
    clearInterval: clock.clear,
    innerWidth: 1280,
    innerHeight: 800,
    TextEncoder,
    TextDecoder,
    btoa,
    atob,
    ...extras,
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);

  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const scripts = [...html.matchAll(/<script src="(js\/[^"]+)"/g)].map((m) => m[1]);
  for (const file of scripts) {
    vm.runInContext(files[file] ?? fs.readFileSync(path.join(ROOT, file), 'utf8'), sandbox, { filename: file });
  }
  return { clock, saved, run: (code) => vm.runInContext(code, sandbox) };
}

const DEFAULT_CFG = {
  mode: 'bots',
  lvl: 'normal',
  x2: true,
  pot: true,
  auc: true,
  jail: false,
  mort: true,
  even: true,
  rnd: true,
  cash: 1500,
  lim: 35,
  spd: 1,
  timer: 0,
  map: 'ma',
  tips: false,
  rot: false,
  duel: false,
  take: true,
  fest: true,
  ferry: true,
  miss: true,
  boi: true,
  third: false,
};

module.exports = { createGame, fakeClock, DEFAULT_CFG };
