// =====================================================================
// MODO LEVE: TV e celular fraco não aguentam redesenhar a mesa a cada
//    passo do peão. Aqui a tela muda menos vezes, sem animação e com os
//    dados de frente. As regras e o que aparece são os mesmos.
// =====================================================================
/** De quanto em quanto tempo o convidado olha a mesa. Quem demora para desenhar olha menos vezes. */
const LIGHT_PACE_MS = 350,
  SLOWEST_PACE_MS = 2000,
  REST_PER_RENDER = 4;
/** Se desenhar a mesa leva mais que isso, em média, o aparelho é fraco. */
const HEAVY_RENDER_MS = 40;
const RENDER_SAMPLES = 8;
let lightMode = false,
  lastRenderMs = 0,
  renderTimes = [],
  nextLook = null;

function goLight() {
  lightMode = true;
  document.documentElement.classList.add('light');
}
function noteRenderTime(ms) {
  lastRenderMs = ms;
  if (lightMode) return;
  renderTimes.push(ms);
  if (renderTimes.length < RENDER_SAMPLES) return;
  const average = renderTimes.reduce((sum, t) => sum + t, 0) / RENDER_SAMPLES;
  renderTimes = [];
  if (average > HEAVY_RENDER_MS) goLight();
}
/** O convidado acompanha a mesa. No modo leve, pula direto para o estado mais novo. */
function followTable() {
  if (!lightMode || !NET.started) return netClientPeers();
  const pace = Math.min(SLOWEST_PACE_MS, Math.max(LIGHT_PACE_MS, lastRenderMs * REST_PER_RENDER));
  nextLook ??= setTimeout(() => {
    nextLook = null;
    netClientPeers();
  }, pace);
}
