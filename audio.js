// Generated ambient sound: a quiet drone and slow filtered noise. No audio files.
// Off until the user turns it on, which also satisfies browser autoplay rules.

let ctx, master;
let on = false;

const DRONE = [110, 164.81, 220, 277.18]; // A major, low
const PLUCK = [220, 246.94, 277.18, 329.63, 369.99, 440]; // A major pentatonic

function lfo(target, rate, depth) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.frequency.value = rate;
  gain.gain.value = depth;
  osc.connect(gain).connect(target);
  osc.start();
}

function build() {
  ctx = new (window.AudioContext || window.webkitAudioContext)();
  master = ctx.createGain();
  master.gain.value = 0;
  master.connect(ctx.destination);

  const warm = ctx.createBiquadFilter();
  warm.type = 'lowpass';
  warm.frequency.value = 900;
  warm.connect(master);
  DRONE.forEach((f, i) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.frequency.value = f;
    osc.detune.value = (i % 2 ? 4 : -4);
    gain.gain.value = 0.05;
    lfo(gain.gain, 0.04 + i * 0.017, 0.03); // each voice swells at its own pace
    osc.connect(gain).connect(warm);
    osc.start();
  });

  // Brown noise through a low filter reads as distant surf.
  const len = ctx.sampleRate * 4;
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  let v = 0;
  for (let i = 0; i < len; i++) {
    v = (v + 0.02 * (Math.random() * 2 - 1)) / 1.02;
    data[i] = v * 3.5;
  }
  const noise = ctx.createBufferSource();
  noise.buffer = buf;
  noise.loop = true;
  const low = ctx.createBiquadFilter();
  low.type = 'lowpass';
  low.frequency.value = 480;
  const surf = ctx.createGain();
  surf.gain.value = 0.09;
  lfo(surf.gain, 0.07, 0.06);
  noise.connect(low).connect(surf).connect(master);
  noise.start();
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
      master.gain.linearRampToValueAtTime(0.6, t + 3);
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
    gain.gain.linearRampToValueAtTime(0.12, t + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 2.2);
    osc.connect(gain).connect(master);
    osc.start(t);
    osc.stop(t + 2.3);
  },
};
