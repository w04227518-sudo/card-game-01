// Tiny WebAudio synth: no audio files, everything is generated.
let ctx = null;
let muted = false;

export function setMuted(m) { muted = m; }
export function isMuted() { return muted; }

function ac() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; }
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', vol = 0.12, slide = 0, delay = 0) {
  if (muted) return;
  const a = ac(); if (!a) return;
  const t0 = a.currentTime + delay;
  const osc = a.createOscillator();
  const gain = a.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t0 + dur);
  gain.gain.setValueAtTime(vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain).connect(a.destination);
  osc.start(t0); osc.stop(t0 + dur + 0.02);
}

function noise(dur, vol = 0.08, delay = 0) {
  if (muted) return;
  const a = ac(); if (!a) return;
  const t0 = a.currentTime + delay;
  const len = Math.floor(a.sampleRate * dur);
  const buf = a.createBuffer(1, len, a.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = a.createBufferSource(); src.buffer = buf;
  const gain = a.createGain(); gain.gain.value = vol;
  const filt = a.createBiquadFilter(); filt.type = 'lowpass'; filt.frequency.value = 900;
  src.connect(filt).connect(gain).connect(a.destination);
  src.start(t0);
}

export const sfx = {
  click() { tone(660, 0.06, 'triangle', 0.06); },
  draw() { noise(0.12, 0.05); tone(520, 0.08, 'sine', 0.04, 180); },
  play() { tone(392, 0.12, 'triangle', 0.1); tone(587, 0.16, 'triangle', 0.09, 0, 0.07); noise(0.08, 0.04); },
  summon() { tone(262, 0.2, 'sawtooth', 0.05, 260); tone(523, 0.22, 'triangle', 0.1, 0, 0.08); },
  hit() { noise(0.16, 0.14); tone(140, 0.18, 'square', 0.07, -70); },
  bigHit() { noise(0.3, 0.18); tone(90, 0.35, 'square', 0.1, -40); tone(1200, 0.2, 'sawtooth', 0.04, -800, 0.02); },
  heal() { tone(523, 0.18, 'sine', 0.08); tone(659, 0.18, 'sine', 0.08, 0, 0.1); tone(784, 0.26, 'sine', 0.08, 0, 0.2); },
  shield() { tone(880, 0.2, 'sine', 0.07, -220); tone(1320, 0.24, 'sine', 0.05, -330, 0.05); },
  freeze() { tone(1560, 0.3, 'sine', 0.06, -900); noise(0.2, 0.03); },
  death() { tone(330, 0.3, 'triangle', 0.09, -200); noise(0.25, 0.08, 0.03); },
  turn() { tone(440, 0.1, 'triangle', 0.07); tone(554, 0.14, 'triangle', 0.07, 0, 0.09); },
  win() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.32, 'triangle', 0.1, 0, i * 0.13)); },
  lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.36, 'triangle', 0.09, 0, i * 0.16)); },
  error() { tone(180, 0.14, 'square', 0.05); },
};
