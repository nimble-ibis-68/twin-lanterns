// Twin Lanterns — synthesized sound. No audio files: every effect is a few
// oscillators and envelopes built on the fly with WebAudio. The context is
// created lazily on the first user gesture so browsers never block it, and a
// single master gain handles muting.

let ctx = null;
let master = null;
let muted = false;
let unlocked = false;

function ensureContext() {
  // Never create the context before a user gesture: browsers log a warning
  // and leave it suspended anyway. Sounds requested early are just skipped.
  if (!unlocked) return null;
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.5;
  // A gentle low-pass keeps the synth tones warm rather than piercing.
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 5200;
  master.connect(filter);
  filter.connect(ctx.destination);
  return ctx;
}

// One enveloped oscillator note. `when` is seconds from now.
function note(freq, { when = 0, dur = 0.25, type = 'sine', vol = 0.3, slideTo = null } = {}) {
  const ac = ensureContext();
  if (!ac || muted) return;
  const t0 = ac.currentTime + when;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
  gain.gain.setValueAtTime(0, t0);
  gain.gain.linearRampToValueAtTime(vol, t0 + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain);
  gain.connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

// Short filtered noise burst, for thuds and paper rustles.
function noise({ when = 0, dur = 0.15, vol = 0.2, freq = 800 } = {}) {
  const ac = ensureContext();
  if (!ac || muted) return;
  const t0 = ac.currentTime + when;
  const len = Math.max(1, Math.floor(ac.sampleRate * dur));
  const buffer = ac.createBuffer(1, len, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = freq;
  filter.Q.value = 0.8;
  const gain = ac.createGain();
  gain.gain.setValueAtTime(vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter);
  filter.connect(gain);
  gain.connect(master);
  src.start(t0);
}

// Pentatonic ladder so combo finds climb musically instead of repeating.
const LADDER = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51];

export const sound = {
  unlock() {
    unlocked = true;
    ensureContext();
  },
  setMuted(value) {
    muted = !!value;
    if (master && ctx) {
      master.gain.cancelScheduledValues(ctx.currentTime);
      master.gain.linearRampToValueAtTime(muted ? 0 : 0.5, ctx.currentTime + 0.08);
    }
  },
  isMuted() {
    return muted;
  },
  click() {
    note(740, { dur: 0.07, type: 'triangle', vol: 0.16 });
    noise({ dur: 0.04, vol: 0.05, freq: 2400 });
  },
  hover() {
    note(980, { dur: 0.05, type: 'sine', vol: 0.05 });
  },
  // A found difference: a bright pluck plus a harmony a third above; the
  // pitch climbs with the current combo streak.
  find(combo = 0) {
    const base = LADDER[Math.min(combo, LADDER.length - 1)];
    note(base, { dur: 0.42, type: 'triangle', vol: 0.34 });
    note(base * 1.5, { when: 0.055, dur: 0.4, type: 'sine', vol: 0.22 });
    note(base * 2, { when: 0.11, dur: 0.34, type: 'sine', vol: 0.13 });
    noise({ dur: 0.09, vol: 0.05, freq: 3600 });
  },
  // Already-found spot: a soft, forgiving double-tap, no punishment tone.
  already() {
    note(440, { dur: 0.09, type: 'sine', vol: 0.12 });
    note(440, { when: 0.11, dur: 0.09, type: 'sine', vol: 0.1 });
  },
  wrong() {
    note(196, { dur: 0.28, type: 'sawtooth', vol: 0.14, slideTo: 130 });
    note(98, { dur: 0.3, type: 'square', vol: 0.07, slideTo: 73 });
    noise({ dur: 0.16, vol: 0.13, freq: 320 });
  },
  hint() {
    // A little sparkle arpeggio, like a firefly looping past.
    [1567.98, 2093.0, 2637.02, 2093.0].forEach((f, i) =>
      note(f, { when: i * 0.09, dur: 0.22, type: 'sine', vol: 0.13 }));
  },
  tick() {
    note(1174.66, { dur: 0.06, type: 'square', vol: 0.06 });
  },
  levelStart() {
    [392, 523.25, 659.25].forEach((f, i) =>
      note(f, { when: i * 0.1, dur: 0.34, type: 'triangle', vol: 0.2 }));
  },
  win() {
    const seq = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5, 1318.51];
    seq.forEach((f, i) => note(f, { when: i * 0.13, dur: 0.5, type: 'triangle', vol: 0.26 }));
    note(261.63, { dur: 1.1, type: 'sine', vol: 0.16 });
    note(392, { when: 0.26, dur: 0.9, type: 'sine', vol: 0.13 });
    noise({ when: 0.4, dur: 0.5, vol: 0.05, freq: 4200 });
  },
  lose() {
    [392, 349.23, 311.13, 261.63].forEach((f, i) =>
      note(f, { when: i * 0.22, dur: 0.5, type: 'triangle', vol: 0.22 }));
    note(130.81, { when: 0.66, dur: 0.9, type: 'sine', vol: 0.16 });
  },
  star(index = 0) {
    const base = [1046.5, 1318.51, 1567.98][Math.min(index, 2)];
    note(base, { dur: 0.45, type: 'sine', vol: 0.26 });
    note(base * 2, { when: 0.05, dur: 0.3, type: 'sine', vol: 0.1 });
  },
};
