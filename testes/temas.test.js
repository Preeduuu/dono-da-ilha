// Todo tema precisa ser legível: confere o contraste dos pares de cor que o jogo usa.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { createGame } = require('./ambiente');

test('cada letra usada num tema é baixada: no index.html ou junto com o tema', () => {
  const { run } = createGame();
  const fonts = run('SKIN_FONTS');
  for (const [, key, font] of css.matchAll(/\[data-skin='(\w+)'\] \{[^}]*?--font-title:\s*'?([^',;]+)/g))
    assert.equal(fonts[key]?.split(':')[0].replaceAll('+', ' '), font, key);
});

const css = fs.readFileSync(path.join(__dirname, '../css/themes.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const readVars = (body) => Object.fromEntries([...body.matchAll(/(--[\w-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2]]));
const blocks = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(([, selector, body]) => ({
  selector,
  vars: readVars(body),
}));
const base = blocks.find((b) => b.selector.includes(':root')).vars;
const themes = Object.fromEntries(
  blocks
    .filter((b) => !b.selector.includes(':root'))
    .map((b) => [b.selector.match(/data-skin='(\w+)'/)[1], { ...base, ...b.vars }]),
);
themes.azulejo = base;

const luminance = (hex) => {
  const [r, g, b] = [1, 3, 5].map((k) => {
    const c = parseInt(hex.slice(k, k + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

const PAIRS = [
  ['--ink', '--p1'],
  ['--ink', '--p2'],
  ['--ink', '--p3'],
  ['--ink', '--field'],
  ['--soft', '--p1'],
  ['--mut', '--p1'],
  ['--mut', '--p2'],
  ['--money', '--p1'],
  ['--money', '--p2'],
  ['--gold-ink', '--gold'],
  ['--ok-ink', '--ok'],
  ['--sel-ink', '--sel'],
  ['--bad-ink', '--bad'],
  ['--on-bg', '--bg'],
  ['--tink', '--tile'],
  ['--tmut', '--tile'],
  ['--tink', '--corner'],
];

test('a lista de temas do menu bate com o CSS', () => {
  const listed = [...createGame().run('SKINS.map(([key]) => key)')];
  assert.deepEqual(listed.sort(), Object.keys(themes).sort());
});

for (const [name, vars] of Object.entries(themes)) {
  test(`tema ${name}: textos com contraste de pelo menos 4,5`, () => {
    const weak = PAIRS.map(([a, b]) => [a, b, contrast(vars[a], vars[b])]).filter(([, , c]) => c < 4.5);
    const sea = contrast('#ffffff', vars['--s-sea']); // frase e histórico sobre o mar
    if (sea < 4.5) weak.push(['branco', '--s-sea', sea]);
    assert.deepEqual(
      weak.map(([a, b, c]) => `${a} em ${b}: ${c.toFixed(2)}`),
      [],
    );
  });
}
