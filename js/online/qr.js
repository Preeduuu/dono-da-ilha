// =====================================================================
// QR CODE do convite: a câmera do celular abre o jogo já nesta sala.
//    Feito aqui para não depender de outro site nem mandar o código da
//    sala para fora. Versões 1 a 6, correção M: até 106 letras.
// =====================================================================
/** Por versão: tamanho do bloco, quanto dele é texto e quantos blocos são. */
const QR_BLOCKS = [
  [26, 16, 1],
  [44, 28, 1],
  [70, 44, 1],
  [50, 32, 2],
  [67, 43, 2],
  [43, 27, 4],
];
const QR_MASKS = [
  (x, y) => (x + y) % 2,
  (x, y) => y % 2,
  (x) => x % 3,
  (x, y) => (x + y) % 3,
  (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2,
  (x, y) => ((x * y) % 2) + ((x * y) % 3),
  (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2,
  (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2,
];

/** Multiplicação do código de correção (Reed-Solomon, em GF(256)). */
function qrTimes(a, b) {
  let product = 0;
  for (let k = 7; k >= 0; k--) {
    product = (product << 1) ^ ((product >> 7) * 0x11d);
    if ((b >> k) & 1) product ^= a;
  }
  return product;
}
/** Bytes extras que deixam a câmera ler mesmo com reflexo ou sujeira. */
function qrRepair(data, count) {
  let divisor = [1],
    root = 1;
  for (let k = 0; k < count; k++) {
    divisor = [...divisor, 0].map((v, i) => v ^ (i ? qrTimes(divisor[i - 1], root) : 0));
    root = qrTimes(root, 2);
  }
  const rest = [...data, ...Array(count).fill(0)];
  data.forEach((_, k) => {
    const lead = rest[k];
    divisor.forEach((v, i) => (rest[k + i] ^= qrTimes(v, lead)));
  });
  return rest.slice(data.length);
}
/** O texto em bytes, com a correção, já na ordem de desenhar. */
function qrBytes(text, [total, useful, blocks]) {
  const bytes = [...new TextEncoder().encode(text)],
    nibbles = [4, bytes.length >> 4, bytes.length & 15, ...bytes.flatMap((b) => [b >> 4, b & 15]), 0];
  const data = [];
  for (let k = 0; k < nibbles.length; k += 2) data.push((nibbles[k] << 4) | nibbles[k + 1]);
  for (let pad = 0xec; data.length < useful * blocks; pad ^= 0xec ^ 0x11) data.push(pad);
  const parts = Array.from({ length: blocks }, (_, k) => {
    const part = data.slice(k * useful, (k + 1) * useful);
    return [...part, ...qrRepair(part, total - useful)];
  });
  return parts[0].flatMap((_, k) => parts.map((part) => part[k]));
}
/** Os desenhos fixos: três cantos, o quadradinho de alinhamento e as linhas pontilhadas. */
function qrFrame(version) {
  const size = 17 + 4 * version,
    grid = Array.from({ length: size }, () => Array(size).fill(null));
  const square = (cx, cy, reach, light) => {
    for (let y = -reach; y <= reach; y++)
      for (let x = -reach; x <= reach; x++)
        if (grid[cy + y]?.[cx + x] !== undefined)
          grid[cy + y][cx + x] = !light.includes(Math.max(Math.abs(x), Math.abs(y)));
  };
  for (const [x, y] of [
    [3, 3],
    [size - 4, 3],
    [3, size - 4],
  ])
    square(x, y, 4, [2, 4]);
  if (version > 1) square(size - 7, size - 7, 2, [1]);
  for (let k = 8; k < size - 8; k++) grid[6][k] = grid[k][6] = k % 2 === 0;
  return grid;
}
/** Diz à câmera qual máscara foi usada. */
function qrFormat(grid, mask) {
  const size = grid.length;
  let rest = mask;
  for (let k = 0; k < 10; k++) rest = (rest << 1) ^ ((rest >> 9) * 0x537);
  const bits = ((mask << 10) | rest) ^ 0x5412,
    bit = (k) => ((bits >> k) & 1) === 1;
  for (let k = 0; k < 15; k++) {
    if (k < 8) grid[8][size - 1 - k] = bit(k);
    else grid[size - 15 + k][8] = bit(k);
    if (k < 6) grid[k][8] = bit(k);
    else if (k < 8) grid[k + 1][8] = bit(k);
    else grid[8][k === 8 ? 7 : 14 - k] = bit(k);
  }
  grid[size - 8][8] = true;
}
/** Sobe e desce a grade em faixas de duas colunas, preenchendo o que está livre. */
function qrFill(grid, bytes, mask) {
  const size = grid.length;
  let at = 0;
  for (let right = size - 1; right > 0; right -= 2) {
    if (right === 6) right = 5;
    for (let step = 0; step < size; step++) {
      const y = (right + 1) & 2 ? step : size - 1 - step;
      for (const x of [right, right - 1]) {
        if (grid[y][x] !== null) continue;
        const on = (bytes[at >> 3] >> (7 - (at & 7))) & 1;
        grid[y][x] = (on === 1) !== (QR_MASKS[mask](x, y) === 0);
        at++;
      }
    }
  }
}
/** Quanto a grade confunde a câmera: faixas longas, blocos e falsos cantos. */
function qrNoise(grid) {
  const size = grid.length,
    lines = [...grid, ...grid.map((_, x) => grid.map((row) => row[x]))].map((line) => line.map(Number).join(''));
  let noise = 0;
  for (const line of lines) {
    for (const [run] of line.matchAll(/0{5,}|1{5,}/g)) noise += run.length - 2;
    noise += 40 * [...line.matchAll(/(?=10111010000|00001011101)/g)].length;
  }
  for (let y = 1; y < size; y++)
    for (let x = 1; x < size; x++)
      if (grid[y][x] === grid[y - 1][x] && grid[y][x] === grid[y][x - 1] && grid[y][x] === grid[y - 1][x - 1])
        noise += 3;
  const dark = grid.flat().filter(Boolean).length / (size * size);
  return noise + 10 * Math.floor(Math.abs(dark - 0.5) * 20);
}
/** A grade do QR code (true = escuro), ou null se o texto não couber. */
function qrGrid(text, onlyMask) {
  const length = new TextEncoder().encode(text).length,
    k = QR_BLOCKS.findIndex(([, useful, blocks]) => useful * blocks >= length + 2);
  if (k < 0) return null;
  const bytes = qrBytes(text, QR_BLOCKS[k]);
  const options = (onlyMask == null ? QR_MASKS.map((_, mask) => mask) : [onlyMask]).map((mask) => {
    const grid = qrFrame(k + 1);
    qrFormat(grid, mask);
    qrFill(grid, bytes, mask);
    return { grid, noise: qrNoise(grid) };
  });
  return options.reduce((best, next) => (next.noise < best.noise ? next : best)).grid;
}
/** Sempre preto no branco, com a margem que a câmera precisa, em qualquer visual do jogo. */
function qrSvg(text) {
  const grid = qrGrid(text);
  if (!grid) return '';
  const side = grid.length + 8,
    dots = grid.flatMap((row, y) => row.map((on, x) => (on ? `M${x + 4} ${y + 4}h1v1h-1z` : '')));
  return `<svg class="qr" viewBox="0 0 ${side} ${side}" role="img" aria-label="QR code para entrar na sala"><path fill="#fff" d="M0 0h${side}v${side}H0z"/><path fill="#000" shape-rendering="crispEdges" d="${dots.join('')}"/></svg>`;
}
