// =====================================================================
// NAVEGADORES ANTIGOS
//    As TVs de 2022 a 2024 usam navegadores de 2020 a 2022. Aqui entra o
//    que falta neles: alguns comandos e as medidas do tabuleiro (cqw).
//    Em navegador novo, nada daqui muda.
// =====================================================================
{
  const addMissing = (host, name, value) => {
    if (!host[name]) Object.defineProperty(host, name, { value, writable: true, configurable: true });
  };
  addMissing(Object, 'hasOwn', (thing, key) => Object.prototype.hasOwnProperty.call(thing, key));
  addMissing(Array.prototype, 'at', function (k) {
    return this[k < 0 ? this.length + k : k];
  });
  addMissing(Array.prototype, 'findLast', function (test) {
    for (let k = this.length - 1; k >= 0; k--) if (test(this[k], k, this)) return this[k];
  });
}

/** Quem dá a medida de cada cqw: o próprio elemento mede, os filhos usam. */
const MEASURED = ['.poster', '#barea', '#board'];
/** Reescreve os estilos com o que um navegador antigo entende. */
function oldStyles(css) {
  const rules = css
    .replace(/\binset:\s*([^;]+);/g, (_, sides) => {
      const [top, right = top, bottom = top, left = right] = sides.trim().split(/\s+/);
      return `top: ${top}; right: ${right}; bottom: ${bottom}; left: ${left};`;
    })
    .replace(/(-?[\d.]+)cq([wh])/g, (_, n, axis) => `calc(${n} * var(--cq${axis}))`)
    .replace(/([\d.]+)dvh/g, '$1vh')
    .replace(/:is\(/g, ':-webkit-any(');
  const sizes = MEASURED.map((el, k) => `${el} > * { --cqw: var(--w${k}); --cqh: var(--h${k}); }`);
  return `:root { --cqw: 1vw; --cqh: 1vh; }\n${rules}\n${sizes.join('\n')}`;
}
function measure() {
  MEASURED.forEach((selector, k) => {
    const el = document.querySelector(selector),
      box = getComputedStyle(el),
      inside = (size, ...pads) => pads.reduce((left, side) => left - parseFloat(box[side]), size) / 100;
    el.style.setProperty(`--w${k}`, `${inside(el.clientWidth, 'paddingLeft', 'paddingRight')}px`);
    el.style.setProperty(`--h${k}`, `${inside(el.clientHeight, 'paddingTop', 'paddingBottom')}px`);
  });
}
async function useOldStyles() {
  const links = [...document.querySelectorAll('link[rel="stylesheet"][href^="css/"]')];
  const files = await Promise.all(links.map((link) => fetch(link.href).then((answer) => answer.text())));
  const style = document.createElement('style');
  style.textContent = oldStyles(files.join('\n'));
  links[0].before(style);
  for (const link of links) link.remove();
  const watch = new ResizeObserver(measure);
  for (const selector of MEASURED) watch.observe(document.querySelector(selector));
  measure();
}
if (window.CSS?.supports && !CSS.supports('width', '1cqw')) useOldStyles().catch(() => {});
