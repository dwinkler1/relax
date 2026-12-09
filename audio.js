// Generated ambient sound: a synthesised brook over a quiet pad, with a sparse
// chime. No audio files. Off until the user turns it on, which also satisfies
// browser autoplay rules.
//
// Design rules, each from the studies listed on the references page:
//   - quiet, with no sudden changes in level (loudness drives arousal);
//   - no pulse and few events (sleep music is slower and sparser);
//   - dark: little energy from 2.5 to 5.5 kHz, where sounds are rated harshest;
//   - consonant: no two sustained notes within one critical band of each other;
//   - it stops by itself (all-night noise may disturb sleep).
// Nothing plays below about 290 Hz, because phone speakers carry little
// under 300 Hz. An earlier version used a 110 Hz drone and looped brown noise,
// whose sub-bass and loop seam crackled on laptop speakers.

let ctx, master, parts;
let on = false;
let holds = 0; // cards currently asking for the ambient bed to be silent
let horizon = 0; // audio time up to which brook bubbles are already scheduled
let ticker, chimeTimer;
let humWanted = false, humOsc, humGain;
let offTimer;
let voices = []; // touch notes still sounding, oldest first
let lastNote = 0;
let singGain; // the singing bowl's tone, created on first use and left running at zero

// D4, A4, D5: a fifth and an octave. An earlier E5 sat 72 Hz from D5, inside
// one critical band, which makes two sustained tones sound rough.
const PAD = [293.66, 440, 587.33];
const AUTO_OFF = 30 * 60 * 1000; // ms of play before the sound fades out
const MAX_VOICES = 4; // touch notes heard at once; listeners follow about three
const NOTE_GAP = 0.12; // s between touch notes, so a fast drag is not a smear
// D major pentatonic over two octaves: any two of these sound consonant.
const SCALE = [293.66, 329.63, 369.99, 440, 493.88, 587.33, 659.25, 739.99, 880, 987.77];

const rand = (a, b) => a + Math.random() * (b - a);

function lfo(ac, target, rate, depth) {
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.frequency.value = rate;
  gain.gain.value = depth;
  osc.connect(gain).connect(target);
  osc.start();
}

function filter(ac, type, freq, q) {
  const f = ac.createBiquadFilter();
  f.type = type;
  f.frequency.value = freq;
  if (q) f.Q.value = q;
  return f;
}

// Higher notes get less gain, about 3 dB an octave above D4, because the ear
// is more sensitive toward 2 to 5 kHz and bright sounds are rated as tenser.
const taper = (freq) => Math.sqrt(PAD[0] / Math.max(PAD[0], freq));

// One sine note with a soft attack and a long tail. Returns its gain node.
function ping(ac, dest, t, freq, peak, decay, attack = 0.06) {
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(0, t);
  gain.gain.linearRampToValueAtTime(peak * taper(freq), t + attack);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + decay);
  osc.connect(gain).connect(dest);
  osc.start(t);
  osc.stop(t + decay + 0.1);
  return gain;
}

// A brook's "bubbles": short quiet sines that rise in pitch. Their density
// drifts, so the water comes in runs with lulls between them. The 20 ms attack
// keeps each one from clicking.
export function babble(ac, dest, from, to) {
  let t = from;
  for (;;) {
    const rate = 0.8 + 2.2 * (0.5 + 0.5 * Math.sin(t * 0.55)); // 0.8 to 3 bubbles a second, at irregular times
    t += -Math.log(1 - Math.random()) / rate;
    if (t >= to) return;
    const f = rand(450, 1000);
    const dur = rand(0.09, 0.2);
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.frequency.setValueAtTime(f, t);
    osc.frequency.exponentialRampToValueAtTime(f * rand(1.3, 1.7), t + dur);
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(rand(0.003, 0.009), t + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain).connect(dest);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }
}

// Builds the sound graph on any audio context, so the same graph can be
// rendered offline to measure its level. Returns:
//   master  overall gain, 0 until the sound is turned on
//   bed     the ambient layers; cards can silence it and keep their own notes
//   soft    where brook bubbles are sent
//   air     gain of a noise band the breathing card swells with each breath
//   rustle  a noise band for a hand passing through grass: its gain and its filter
export function graph(ac) {
  const out = ac.createGain();
  out.gain.value = 0;
  out.connect(filter(ac, 'highpass', 120)).connect(ac.destination); // keeps stray low end away from small speakers
  const bed = ac.createGain();
  bed.connect(out);

  const warm = filter(ac, 'lowpass', 1400);
  warm.connect(bed);
  PAD.forEach((f, i) => {
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.frequency.value = f;
    osc.detune.value = (i % 2 ? 3 : -3);
    gain.gain.value = [0.02, 0.02, 0.01][i];
    lfo(ac, gain.gain, 0.03 + i * 0.013, gain.gain.value * 0.4); // each voice swells a little, at its own pace
    osc.connect(gain).connect(warm);
    osc.start();
  });

  // White noise has no memory, so its loop point is inaudible.
  const len = ac.sampleRate * 6;
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  const noise = ac.createBufferSource();
  noise.buffer = buf;
  noise.loop = true;
  noise.start();
  const band = (gain, rate, depth, ...filters) => {
    const g = ac.createGain();
    g.gain.value = gain;
    if (rate) lfo(ac, g.gain, rate, depth);
    filters.reduce((node, f) => node.connect(f), noise).connect(g).connect(bed);
    return g;
  };
  band(0.022, 0.07, 0.008, filter(ac, 'highpass', 500), filter(ac, 'lowpass', 1800)); // the body of the water
  band(0.005, 0.19, 0.003, filter(ac, 'bandpass', 1900, 0.8), filter(ac, 'lowpass', 2500)); // a thinner trickle above it
  const air = band(0, 0, 0, filter(ac, 'highpass', 300), filter(ac, 'lowpass', 900));

  // The rustle goes to the output directly, not the bed, so it still sounds
  // while a listening card holds the bed silent. It is cut above 2400 Hz to
  // stay out of the harsh 2.5 to 5.5 kHz range.
  const sweep = filter(ac, 'bandpass', 800, 0.7);
  const rustle = ac.createGain();
  rustle.gain.value = 0;
  noise.connect(sweep).connect(filter(ac, 'lowpass', 2400)).connect(rustle).connect(out);

  const soft = filter(ac, 'lowpass', 1800);
  soft.connect(bed);
  return { master: out, bed, soft, air: air.gain, rustle: { gain: rustle.gain, freq: sweep.frequency } };
}

function build() {
  ctx = new (window.AudioContext || window.webkitAudioContext)();
  parts = graph(ctx);
  master = parts.master;
  if (holds) parts.bed.gain.value = 0;
}

function ramp(param, value, secs) {
  const t = ctx.currentTime;
  param.cancelScheduledValues(t);
  param.setValueAtTime(param.value, t);
  param.linearRampToValueAtTime(value, t + secs);
}

// Bubbles are scheduled about 1.6 s ahead and topped up from a timer, so a
// throttled background tab leaves a gap in the water, not a glitch.
function topUp() {
  const now = ctx.currentTime;
  const from = Math.max(horizon, now + 0.05);
  const to = now + 1.6;
  if (to > from) { babble(ctx, parts.soft, from, to); horizon = to; }
}

// A single quiet note at random gaps averaging 7 s.
function chime() {
  if (!holds) ping(ctx, parts.bed, ctx.currentTime + 0.05, SCALE[Math.floor(rand(3, 9))], 0.022, 4);
  chimeTimer = setTimeout(chime, rand(3000, 11000));
}

function applyHum() {
  const should = on && humWanted;
  if (should && !humOsc) {
    humOsc = ctx.createOscillator();
    humGain = ctx.createGain();
    humOsc.frequency.value = 329.63; // E4, a note of the pad's chord
    humGain.gain.value = 0;
    humOsc.connect(humGain).connect(master);
    humOsc.start();
    ramp(humGain.gain, 0.035, 2);
  } else if (!should && humOsc) {
    ramp(humGain.gain, 0, 1.5);
    humOsc.stop(ctx.currentTime + 1.6);
    humOsc = null;
  }
}

export const sound = {
  get on() { return on; },
  scale: SCALE,

  toggle() {
    if (!ctx) build();
    on = !on;
    clearInterval(ticker);
    clearTimeout(chimeTimer);
    clearTimeout(offTimer);
    if (on) {
      offTimer = setTimeout(() => { // fade over a minute, then switch off
        ramp(master.gain, 0, 60);
        offTimer = setTimeout(() => { if (on) sound.toggle(); }, 61000);
      }, AUTO_OFF);
      ctx.resume();
      ramp(master.gain, 0.5, 4);
      topUp();
      ticker = setInterval(topUp, 700);
      chimeTimer = setTimeout(chime, rand(3000, 11000));
    } else {
      ramp(master.gain, 0, 1.5);
    }
    applyHum();
    window.dispatchEvent(new CustomEvent('soundchange', { detail: on }));
  },

  // A note that a card plays itself; it sounds even while the bed is held.
  // At most MAX_VOICES are heard: a new note fades the oldest out, and a note
  // within NOTE_GAP of the last one is dropped.
  note(freq, peak = 0.07, decay = 2.2) {
    if (!on) return;
    const t = ctx.currentTime;
    if (t - lastNote < NOTE_GAP) return;
    lastNote = t;
    voices = voices.filter((v) => v.end > t);
    while (voices.length >= MAX_VOICES) {
      const old = voices.shift().gain.gain;
      old.cancelScheduledValues(t);
      old.setTargetAtTime(0, t, 0.05);
    }
    voices.push({ gain: ping(ctx, master, t, freq, peak, decay), end: t + decay });
  },

  // A soft note for touches in the games; pos in 0..1 picks the pitch.
  pluck(pos = Math.random()) {
    this.note(SCALE[Math.min(5, Math.floor(pos * 6))]);
  },

  // One bell: a fundamental and two quieter harmonics that die away sooner.
  // The partials are exact multiples; listeners prefer harmonic spectra to
  // the inharmonic ones of a real bell.
  bell() {
    if (!on) return;
    const t = ctx.currentTime;
    ping(ctx, master, t, 440, 0.05, 12, 0.03);
    ping(ctx, master, t, 880, 0.018, 5, 0.03);
    ping(ctx, master, t, 1320, 0.01, 3, 0.03);
  },

  // The breathing card calls this every frame with the orb's size, 0..1.
  breath(level) {
    if (on) parts.air.setTargetAtTime(level * 0.03, ctx.currentTime, 0.15);
  },

  // A whoosh for a hand moving through grass, at level 0..1 (the hand's
  // speed). A faster hand is louder and a little brighter: the band's centre
  // moves from 700 to 1500 Hz. It rises in about 0.1 s and fades in about 0.4 s.
  swish(level) {
    if (!on) return;
    const t = ctx.currentTime, { gain, freq } = parts.rustle;
    gain.setTargetAtTime(level * 0.06, t, level * 0.06 > gain.value ? 0.04 : 0.15);
    freq.setTargetAtTime(700 + 800 * level, t, 0.1);
  },

  // A steady tone to hum along with, while a card wants it and sound is on.
  hum(want) {
    humWanted = want;
    if (ctx) applyHum();
  },

  // The singing bowl's tone at level 0..1: two sines 1.1 Hz apart, which beat
  // slowly, and a quiet third harmonic.
  sing(level) {
    if (!on) return;
    if (!singGain) {
      singGain = ctx.createGain();
      singGain.gain.value = 0;
      singGain.connect(master);
      [[293.66, 1], [294.76, 1], [880.98, 0.25]].forEach(([f, g]) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.frequency.value = f;
        gain.gain.value = g;
        osc.connect(gain).connect(singGain);
        osc.start();
      });
    }
    singGain.gain.setTargetAtTime(level * 0.05, ctx.currentTime, 0.4);
  },

  // hold: fade the brook, pad and chime to silence over secs. release: bring
  // them back once no card is holding. A card's own notes are not affected.
  hold(secs = 3) {
    holds++;
    if (ctx) ramp(parts.bed.gain, 0, secs);
  },
  release() {
    holds = Math.max(0, holds - 1);
    if (ctx && !holds) ramp(parts.bed.gain, 1, 4);
  },
};
