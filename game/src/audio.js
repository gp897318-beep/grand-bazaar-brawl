// GRAND BAZAAR BRAWL — audio.js
// Suara sintetis WebAudio (tanpa aset): pukulan, block, lompat, KO,
// dan jingle ronde. Tidak ada file audio — semua dibuat di kode.
// Aman di headless (tanpa AudioContext): semua fungsi no-op bila
// audio tidak tersedia.

let ctx = null;
let muted = false;

export function isMuted() { return muted; }
export function toggleMute() { muted = !muted; return muted; }

export function ensureAudio() {
  if (ctx || typeof window === 'undefined' || !window.AudioContext) return;
  try {
    ctx = new window.AudioContext();
  } catch {
    ctx = null;
  }
}

function tone(freq, dur, type, gain, slideTo) {
  if (!ctx || muted) return;
  try {
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type || 'square';
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
    g.gain.setValueAtTime(gain || 0.12, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(g).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  } catch { /* abaikan */ }
}

function noise(dur, gain, lowpass) {
  if (!ctx || muted) return;
  try {
    const t = ctx.currentTime;
    const len = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass || 1200;
    const g = ctx.createGain();
    g.gain.value = gain || 0.2;
    src.connect(filter).connect(g).connect(ctx.destination);
    src.start(t);
  } catch { /* abaikan */ }
}

export const sfx = {
  hitLight() { noise(0.08, 0.18, 1800); tone(180, 0.07, 'square', 0.1, 90); },
  hitHeavy() { noise(0.16, 0.3, 900); tone(120, 0.16, 'sawtooth', 0.14, 45); },
  block() { tone(420, 0.06, 'triangle', 0.1, 300); noise(0.05, 0.1, 3000); },
  jump() { tone(280, 0.12, 'sine', 0.08, 520); },
  ko() {
    tone(90, 0.5, 'sawtooth', 0.18, 30);
    noise(0.4, 0.3, 600);
    setTimeout(() => tone(523, 0.25, 'square', 0.08), 350);
    setTimeout(() => tone(784, 0.4, 'square', 0.08), 600);
  },
  round() { tone(440, 0.12, 'square', 0.1); setTimeout(() => tone(660, 0.2, 'square', 0.1), 120); },
  select() { tone(660, 0.06, 'square', 0.08); },
  super() {
    tone(220, 0.4, 'sawtooth', 0.12, 880);
    noise(0.3, 0.2, 2400);
  },
};
