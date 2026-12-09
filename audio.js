// Generated ambient sound: a quiet mid-range pad and a soft band of filtered
// noise. No audio files. Off until the user turns it on, which also satisfies
// browser autoplay rules.
//
// Nothing here plays below about 200 Hz. An earlier version used a 110 Hz
// drone and looped brown noise, whose sub-bass and loop seam crackled on
// laptop speakers.

let ctx, master;
let on = false;

const PAD = [220, 277.18, 329.63, 440]; // A major triad, A3 upward
const PLUCK = [220, 246.94, 277.18, 329.63, 369.99, 440]; // A major pentatonic

function lfo(ac, target, rate, depth) {
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.frequency.value = rate;
  gain.gain.value = depth;
  osc.connect(gain).connect(target);
  osc.start();
}

// Builds the ambient graph on any audio context and returns its master gain,
// so the same graph can be rendered offline to measure its level.
export function graph(ac) {
  const out = ac.createGain();
  out.gain.value = 0;
  const guard = ac.createBiquadFilter(); // keeps stray low end away from small speakers
  guard.type = 'highpass';
  guard.frequency.value = 120;
  out.connect(guard).connect(ac.destination);

  const warm = ac.createBiquadFilter();
  warm.type = 'lowpass';
  warm.frequency.value = 700;
  warm.connect(out);
  PAD.forEach((f, i) => {
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.frequency.value = f;
    osc.detune.value = (i % 2 ? 3 : -3);
    gain.gain.value = i === 3 ? 0.012 : 0.03;
    lfo(ac, gain.gain, 0.03 + i * 0.013, gain.gain.value * 0.6); // each voice swells at its own pace
    osc.connect(gain).connect(warm);
    osc.start();
  });

  // White noise has no memory, so its loop point is inaudible; the filters
  // shape it into a soft hush between 300 and 900 Hz that rises and falls.
  const len = ac.sampleRate * 6;
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  const noise = ac.createBufferSource();
  noise.buffer = buf;
  noise.loop = true;
  const high = ac.createBiquadFilter();
  high.type = 'highpass';
  high.frequency.value = 300;
  const low = ac.createBiquadFilter();
  low.type = 'lowpass';
  low.frequency.value = 900;
  const hush = ac.createGain();
  hush.gain.value = 0.03;
  lfo(ac, hush.gain, 0.06, 0.02);
  noise.connect(high).connect(low).connect(hush).connect(out);
  noise.start();
  return out;
}

function build() {
  ctx = new (window.AudioContext || window.webkitAudioContext)();
  master = graph(ctx);
}

export const sound = {
  get on() { return on; },

  toggle() {
    if (!ctx) build();
    on = !on;
    const t = ctx.currentTime;
    master.gain.cancelScheduledValues(t);
    master.gain.setValueAtTime(master.gain.value, t);
    if (on) {
      ctx.resume();
      master.gain.linearRampToValueAtTime(0.5, t + 4);
    } else {
      master.gain.linearRampToValueAtTime(0, t + 1.5);
    }
    window.dispatchEvent(new CustomEvent('soundchange', { detail: on }));
  },

  // A soft note for touches in the games; pos in 0..1 picks the pitch.
  pluck(pos = Math.random()) {
    if (!on) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.frequency.value = PLUCK[Math.min(PLUCK.length - 1, Math.floor(pos * PLUCK.length))];
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(0.07, t + 0.06);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 2.2);
    osc.connect(gain).connect(master);
    osc.start(t);
    osc.stop(t + 2.3);
  },
};
