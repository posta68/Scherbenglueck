/* Kleine Synth-Klänge, komplett im Browser erzeugt */
(function () {
  'use strict';
  let ac = null, on = true;
  function ctx() {
    if (!ac) { const A = window.AudioContext || window.webkitAudioContext; if (A) ac = new A(); }
    if (ac && ac.state === 'suspended') ac.resume();
    return ac;
  }
  function tone(f, at, len, type, vol, to) {
    if (!on || !ctx()) return;
    const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol || 0.1, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(g).connect(ac.destination); o.start(t); o.stop(t + len + 0.03);
  }
  function hiss(at, len, freq, vol) {
    if (!on || !ctx()) return;
    const n = ac.sampleRate * len | 0, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2);
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = b; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 1.2; g.gain.value = vol;
    s.connect(f).connect(g).connect(ac.destination); s.start(ac.currentTime + at);
  }
  window.Sound = {
    toggle() { on = !on; return on; },
    step() { hiss(0, 0.05, 500, 0.05); },
    pick() { tone(880, 0, 0.09, 'triangle', 0.09); tone(1320, 0.06, 0.12, 'triangle', 0.08); },
    crash() { hiss(0, 0.5, 3200, 0.4); for (let i = 0; i < 12; i++) tone(1500 + Math.random() * 3200, Math.random() * 0.45, 0.16, 'triangle', 0.05); },
    no() { tone(300, 0, 0.16, 'square', 0.035, 220); tone(230, 0.15, 0.24, 'square', 0.035, 150); },
    glue() { tone(180, 0, 0.5, 'sine', 0.09, 420); hiss(0, 0.35, 900, 0.05); },
    snap() { hiss(0, 0.04, 2600, 0.25); [659, 988, 1319].forEach((f, i) => tone(f, 0.04 + i * 0.07, 0.35, 'triangle', 0.09)); },
    paint() { hiss(0, 0.3, 1500, 0.09); hiss(0.4, 0.3, 1800, 0.08); },
    magic() { for (let i = 0; i < 26; i++) tone(440 * Math.pow(2, [0, 4, 7, 11, 14][i % 5] / 12 + (i / 9 | 0)), i * 0.095, 0.5, 'sine', 0.06); },
    done() { [523, 659, 784, 1047].forEach(f => tone(f, 0, 1.6, 'triangle', 0.05)); }
  };
})();
