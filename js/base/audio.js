// =====================================================================
// SOM
// =====================================================================
let audioContext = null,
  muted = store.get(KEY_SOUND) === '0';
const SOUNDS = {
  dice: [
    [320, 0.035],
    [240, 0.035],
    [360, 0.035],
    [260, 0.035],
  ],
  step: [[560, 0.025]],
  coin: [
    [880, 0.06],
    [1320, 0.1],
  ],
  buy: [
    [523, 0.07],
    [659, 0.07],
    [784, 0.13],
  ],
  bad: [
    [330, 0.1],
    [247, 0.16],
  ],
  jail: [
    [220, 0.14],
    [150, 0.26],
  ],
  win: [
    [523, 0.1],
    [659, 0.1],
    [784, 0.1],
    [1047, 0.28],
  ],
  click: [[720, 0.03]],
  turn: [
    [587, 0.09],
    [880, 0.18],
  ],
  shout: [
    [500, 0.04],
    [760, 0.05],
  ],
  card: [
    [600, 0.05],
    [900, 0.07],
  ],
  fest: [
    [440, 0.08],
    [554, 0.08],
    [659, 0.08],
    [880, 0.2],
  ],
  ferry: [
    [392, 0.09],
    [523, 0.15],
  ],
};
function playSound(k) {
  if (muted || adPlaying) return;
  try {
    audioContext = audioContext || new (window.AudioContext || window.webkitAudioContext)();
    if (audioContext.state === 'suspended') audioContext.resume();
    let t = audioContext.currentTime;
    for (const [f, d] of SOUNDS[k]) {
      const o = audioContext.createOscillator(),
        g = audioContext.createGain();
      o.type = k === 'step' ? 'sine' : 'triangle';
      o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(k === 'step' ? 0.03 : 0.11, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.connect(g).connect(audioContext.destination);
      o.start(t);
      o.stop(t + d + 0.03);
      t += d * 0.9;
    }
  } catch (e) {}
}
function vibrate(ms) {
  try {
    navigator.vibrate && navigator.vibrate(ms);
  } catch (e) {}
}
