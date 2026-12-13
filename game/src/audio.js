// Tiny WebAudio synth: gamelan-ish plucks, hits, heals. No audio files, works offline.
let ctx = null, muted = false;
export function setMuted(m) { muted = m; }
export function isMuted() { return muted; }
function ac() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; } }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}
function tone(freq, dur, type = 'sine', vol = 0.12, when = 0, slide = 0) {
  if (muted) return;
  const a = ac(); if (!a) return;
  const t = a.currentTime + when;
  const o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(a.destination);
  o.start(t); o.stop(t + dur + 0.02);
}
export const sfx = {
  select: () => tone(660, 0.08, 'triangle', 0.07),
  move: () => { tone(330, 0.09, 'triangle', 0.06); tone(440, 0.09, 'triangle', 0.05, 0.07); },
  hit: () => tone(180, 0.16, 'sawtooth', 0.10, 0, -110),
  crit: () => { tone(220, 0.2, 'sawtooth', 0.13, 0, -150); tone(880, 0.18, 'square', 0.05, 0.02); },
  miss: () => tone(520, 0.14, 'sine', 0.06, 0, 260),
  heal: () => { tone(523, 0.16, 'sine', 0.08); tone(784, 0.22, 'sine', 0.08, 0.1); },
  special: () => { [392, 523, 659, 784].forEach((f, i) => tone(f, 0.2, 'triangle', 0.09, i * 0.07)); },
  death: () => tone(300, 0.4, 'triangle', 0.1, 0, -220),
  turn: () => tone(494, 0.12, 'triangle', 0.07),
  arrow: () => tone(900, 0.12, 'sine', 0.05, 0, -500),
  splash: () => tone(240, 0.22, 'sine', 0.07, 0, -140),
  win: () => { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.32, 'triangle', 0.1, i * 0.13)); },
  lose: () => { [392, 330, 262].forEach((f, i) => tone(f, 0.4, 'triangle', 0.1, i * 0.18)); },
};
