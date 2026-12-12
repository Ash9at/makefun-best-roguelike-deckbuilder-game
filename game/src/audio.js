// Tiny WebAudio synth for BLOODVAULT: no audio files, every sound is an oscillator.
let ctx = null;
function ac() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; } }
  return ctx;
}
function tone(freq, dur, type, vol, slide) {
  const c = ac(); if (!c) return;
  const o = c.createOscillator(), g = c.createGain();
  o.type = type || 'square'; o.frequency.value = freq;
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), c.currentTime + dur);
  g.gain.value = vol || 0.05;
  g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + dur);
  o.connect(g); g.connect(c.destination);
  o.start(); o.stop(c.currentTime + dur);
}
export const sfx = {
  play() { tone(520, 0.08, 'square', 0.04); },
  blood() { tone(180, 0.22, 'sawtooth', 0.06, -110); },
  hit() { tone(140, 0.12, 'triangle', 0.08, -60); },
  block() { tone(300, 0.09, 'sine', 0.06, 80); },
  hurt() { tone(90, 0.25, 'sawtooth', 0.09, -40); },
  coin() { tone(880, 0.07, 'square', 0.04); setTimeout(() => tone(1320, 0.09, 'square', 0.04), 60); },
  win() { [440, 554, 659, 880].forEach((f, i) => setTimeout(() => tone(f, 0.16, 'triangle', 0.06), i * 90)); },
  lose() { [330, 262, 196, 131].forEach((f, i) => setTimeout(() => tone(f, 0.22, 'sawtooth', 0.05), i * 130)); },
  turn() { tone(392, 0.07, 'sine', 0.05); },
};
