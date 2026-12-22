// Sound effects made on the fly with the Web Audio API (no audio files), plus
// phone vibration. Everything is a no-op when muted or unsupported.

let ctx = null;
let master = null;
let enabled = true;

export function setSoundEnabled(on) {
  enabled = !!on;
  if (master) master.gain.value = enabled ? 0.5 : 0;
}

export const soundEnabled = () => enabled;

/** Browsers only allow audio after a tap or key press: call this from one. */
export function unlockAudio() {
  if (!enabled) return;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  if (!ctx) {
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.5;
    master.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
}

function ready() {
  return enabled && ctx && ctx.state === 'running';
}

/** One note: oscillator through an envelope. */
function tone(freq, { at = 0, dur = 0.18, type = 'triangle', vol = 0.3, slide = 0, attack = 0.008 } = {}) {
  if (!ready()) return;
  const t = ctx.currentTime + at;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq * slide), t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(master);
  osc.start(t);
  osc.stop(t + dur + 0.05);
}

/** A burst of filtered noise: footsteps, shutters, wind. */
function noise({ at = 0, dur = 0.08, vol = 0.25, freq = 1800, q = 0.8, type = 'bandpass' } = {}) {
  if (!ready()) return;
  const t = ctx.currentTime + at;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const f = ctx.createBiquadFilter();
  f.type = type;
  f.frequency.value = freq;
  f.Q.value = q;
  const g = ctx.createGain();
  g.gain.value = vol;
  src.connect(f).connect(g).connect(master);
  src.start(t);
}

const vibrate = (pattern) => {
  if (enabled && navigator.vibrate) {
    try {
      navigator.vibrate(pattern);
    } catch {
      /* ignore */
    }
  }
};

// A major pentatonic ladder: every signpost passed climbs one step.
const LADDER = [392, 440, 523.25, 587.33, 659.25, 783.99, 880, 1046.5];

export const sfx = {
  countdown(n) {
    tone(n > 0 ? 660 : 990, { dur: n > 0 ? 0.09 : 0.18, type: 'square', vol: 0.08 });
  },
  lowTime() {
    tone(1200, { dur: 0.04, type: 'square', vol: 0.05 });
  },
  wrong() {
    tone(180, { dur: 0.16, type: 'sawtooth', vol: 0.09, slide: 0.7 });
    vibrate(25);
  },
  submit() {
    noise({ dur: 0.12, vol: 0.18, freq: 900, q: 0.6 });
    tone(520, { dur: 0.12, vol: 0.12, slide: 1.5 });
  },
  step(i) {
    noise({ dur: 0.04, vol: 0.06, freq: 500 + (i % 2) * 140, q: 1.4 });
  },
  dig() {
    noise({ dur: 0.13, vol: 0.45, freq: 160, q: 0.8, type: 'lowpass' });
    noise({ at: 0.09, dur: 0.12, vol: 0.12, freq: 900, q: 0.6 });
    vibrate(30);
  },
  signpost(i) {
    const f = LADDER[Math.min(i, LADDER.length - 1)];
    tone(f, { dur: 0.22, vol: 0.22 });
    tone(f * 2, { at: 0.02, dur: 0.14, type: 'sine', vol: 0.06 });
    vibrate(12);
  },
  region() {
    tone(392, { dur: 0.3, type: 'sine', vol: 0.12 });
    tone(587.33, { at: 0.12, dur: 0.4, type: 'sine', vol: 0.12 });
  },
  land(tierId) {
    switch (tierId) {
      case 'lost':
        tone(220, { dur: 0.6, type: 'sine', vol: 0.12, slide: 0.6 });
        break;
      case 'path':
        noise({ dur: 0.14, vol: 0.3, freq: 300, q: 0.7, type: 'lowpass' });
        tone(330, { dur: 0.25, vol: 0.18 });
        vibrate(20);
        break;
      case 'trap':
        // Camera shutter, twice, then a deflating "wah-wah".
        noise({ dur: 0.03, vol: 0.5, freq: 4000, q: 0.5 });
        noise({ at: 0.06, dur: 0.05, vol: 0.4, freq: 2500, q: 0.5 });
        noise({ at: 0.22, dur: 0.03, vol: 0.5, freq: 4000, q: 0.5 });
        noise({ at: 0.28, dur: 0.05, vol: 0.4, freq: 2500, q: 0.5 });
        tone(392, { at: 0.45, dur: 0.28, type: 'sawtooth', vol: 0.08 });
        tone(370, { at: 0.75, dur: 0.28, type: 'sawtooth', vol: 0.08 });
        tone(349, { at: 1.05, dur: 0.6, type: 'sawtooth', vol: 0.08, slide: 0.85 });
        vibrate([20, 60, 20]);
        break;
      case 'trod':
        tone(523.25, { dur: 0.25, vol: 0.2 });
        tone(659.25, { at: 0.1, dur: 0.35, vol: 0.2 });
        vibrate(30);
        break;
      case 'scenic':
        [523.25, 659.25, 783.99].forEach((f, i) => tone(f, { at: i * 0.09, dur: 0.4, vol: 0.2 }));
        tone(1046.5, { at: 0.27, dur: 0.6, type: 'sine', vol: 0.1 });
        vibrate([30, 40, 30]);
        break;
      case 'remote':
        noise({ dur: 0.35, vol: 0.35, freq: 140, q: 0.7, type: 'lowpass' });
        [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, { at: 0.05 + i * 0.08, dur: 0.5, vol: 0.2 }));
        [1318.5, 1567.98].forEach((f, i) => tone(f, { at: 0.4 + i * 0.07, dur: 0.6, type: 'sine', vol: 0.07 }));
        vibrate([40, 40, 60]);
        break;
      case 'uncharted':
        noise({ dur: 0.6, vol: 0.45, freq: 110, q: 0.7, type: 'lowpass' });
        tone(65.41, { dur: 1.2, type: 'sine', vol: 0.3 });
        [392, 523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, { at: 0.08 + i * 0.09, dur: 0.5, type: 'square', vol: 0.06 }));
        [523.25, 659.25, 783.99, 1046.5].forEach((f) => tone(f, { at: 0.62, dur: 1.4, vol: 0.12, attack: 0.03 }));
        for (let i = 0; i < 8; i++) tone(1568 + i * 220, { at: 0.7 + i * 0.06, dur: 0.25, type: 'sine', vol: 0.04 });
        vibrate([60, 50, 60, 50, 160]);
        break;
      case 'gem':
        // The chest is up: a creaking lid, then coins and a golden chord.
        tone(140, { at: 0.08, dur: 0.38, type: 'sawtooth', vol: 0.05, slide: 1.9 });
        for (let i = 0; i < 10; i++) tone(2093 + (i % 4) * 330, { at: 0.45 + i * 0.045, dur: 0.12, type: 'sine', vol: 0.05 });
        [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => tone(f, { at: 0.45 + i * 0.07, dur: 0.6, vol: 0.14 }));
        [261.63, 523.25, 659.25, 783.99, 1046.5].forEach((f) => tone(f, { at: 0.85, dur: 1.8, vol: 0.1, attack: 0.04 }));
        vibrate([30, 400, 200]);
        break;
      default:
    }
  },
  tally(i) {
    tone(LADDER[i % LADDER.length], { dur: 0.12, type: 'sine', vol: 0.12 });
  },
  fanfare() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, { at: i * 0.11, dur: 0.45, vol: 0.16 }));
  },
};
