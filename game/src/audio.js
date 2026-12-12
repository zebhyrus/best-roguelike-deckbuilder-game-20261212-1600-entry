// Synthesized WebAudio for The Ninth Gale: card snaps, electric crackle,
// bell tolls and a low storm wash, all generated, no audio files. The
// context only starts after a user gesture, as browsers require.

let ctx = null;
let master = null;
let muted = false;
let stormNodes = null;

export function setMuted(value) {
  muted = value;
  if (master) master.gain.value = muted ? 0 : 0.5;
}

export function isMuted() { return muted; }

export function ensureAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.5;
  master.connect(ctx.destination);
  startStormWash();
}

// Filtered noise loop: rain and sea under everything, very quiet.
function startStormWash() {
  const len = ctx.sampleRate * 2;
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    const white = Math.random() * 2 - 1;
    last = (last + 0.02 * white) / 1.02;
    data[i] = last * 3.2;
  }
  const src = ctx.createBufferSource();
  src.buffer = buffer; src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass'; filter.frequency.value = 420;
  const gain = ctx.createGain(); gain.gain.value = 0.05;
  src.connect(filter).connect(gain).connect(master);
  src.start();
  stormNodes = { src, gain };
}

function tone(freq, dur, type = 'sine', vol = 0.2, slideTo = null, delay = 0) {
  if (!ctx || muted) return;
  const t = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t + dur);
  gain.gain.setValueAtTime(vol, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
  osc.connect(gain).connect(master);
  osc.start(t); osc.stop(t + dur + 0.02);
}

function noiseBurst(dur, freq, vol = 0.15, delay = 0) {
  if (!ctx || muted) return;
  const t = ctx.currentTime + delay;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass'; filter.frequency.value = freq; filter.Q.value = 0.8;
  const gain = ctx.createGain(); gain.gain.value = vol;
  src.connect(filter).connect(gain).connect(master);
  src.start(t);
}

// One entry point: the renderer hands over engine fx events by type.
export function playFx(fx) {
  if (!ctx || muted) return;
  switch (fx.type) {
    case 'card': noiseBurst(0.09, 1800, 0.12); tone(520, 0.08, 'triangle', 0.08, 760); break;
    case 'damage': noiseBurst(0.14, fx.electric ? 3200 : 700, 0.2); tone(fx.electric ? 1400 : 180, 0.16, 'sawtooth', 0.1, 60); break;
    case 'playerHit': tone(120, 0.22, 'sawtooth', 0.16, 55); noiseBurst(0.12, 400, 0.14); break;
    case 'block': tone(340, 0.12, 'square', 0.06, 300); break;
    case 'soak': noiseBurst(0.2, 900, 0.12); break;
    case 'kill': tone(660, 0.3, 'triangle', 0.14, 180); noiseBurst(0.3, 600, 0.12); break;
    case 'heal': tone(523, 0.25, 'sine', 0.12); tone(784, 0.3, 'sine', 0.1, null, 0.09); break;
    case 'energy': tone(880, 0.15, 'triangle', 0.12, 1320); break;
    case 'deny': tone(160, 0.12, 'square', 0.08, 130); break;
    case 'endTurn': tone(392, 0.15, 'triangle', 0.1, 330); break;
    case 'turn': tone(440, 0.1, 'triangle', 0.06, 554); break;
    case 'travel': noiseBurst(0.25, 500, 0.08); tone(262, 0.2, 'sine', 0.08, 392); break;
    case 'reward': case 'relic': case 'cardGained': case 'buy': case 'upgrade':
      [523, 659, 784].forEach((f, i) => tone(f, 0.22, 'triangle', 0.11, null, i * 0.08)); break;
    case 'victory': [392, 523, 659, 784, 1046].forEach((f, i) => tone(f, 0.45, 'triangle', 0.14, null, i * 0.14)); break;
    case 'defeat': [330, 262, 196, 131].forEach((f, i) => tone(f, 0.5, 'sine', 0.14, null, i * 0.2)); break;
    case 'buff': case 'debuff': tone(220, 0.3, 'sawtooth', 0.07, 330); break;
    case 'stunned': tone(1560, 0.2, 'square', 0.07, 900); break;
    case 'event': tone(587, 0.2, 'sine', 0.1); tone(880, 0.25, 'sine', 0.08, null, 0.1); break;
    default: break;
  }
}
