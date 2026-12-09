// Canvas toys with no score, timer or fail state. Each setup(env) returns
// { frame(ctx, dt, t), down?(x, y), move?(x, y), up?(), end?() }; env gives the
// live canvas size, the card's palette and the sound module. end runs when the
// card leaves.

import { h, rgba, shell } from './dom.js';
import { sound } from './audio.js';

const rand = (a, b) => a + Math.random() * (b - a);

// Under the reduced-motion setting every game runs at half speed.
const PACE = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 0.5 : 1;

// lines: optional sentences that fade in over the canvas, centred, or along
// its top edge when high is set. Touches pass through them.
// clear: the game draws its own stars, so the background stars are kept out
// of its play area (app.js reads data-clear).
export function canvasCard({ kicker = 'play', title, hint, lines = [], high, clear }, setup) {
  const canvas = h('canvas', { 'data-play': '' }); // data-play: touches here do not scroll the feed
  const el = shell({ kicker, title, hint }, canvas);
  if (clear) canvas.dataset.clear = '';
  const ps = lines.map((l) => h('p', {}, l));
  if (ps.length) el.querySelector('.stage').append(h('div', { class: 'lines over' + (high ? ' high' : '') }, ...ps));
  const ctx = canvas.getContext('2d');
  let raf, sim, last, w = 0, ht = 0, held = false, timers = [];

  function size() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = canvas.clientWidth;
    ht = canvas.clientHeight;
    canvas.width = w * dpr;
    canvas.height = ht * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  function loop(now) {
    const dt = Math.min((now - last) / 1000, 0.05) * PACE;
    last = now;
    ctx.clearRect(0, 0, w, ht);
    sim.frame(ctx, dt, now / 1000);
    raf = requestAnimationFrame(loop);
  }
  const at = (e) => {
    const r = canvas.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  };
  canvas.addEventListener('pointerdown', (e) => {
    held = true;
    try { canvas.setPointerCapture(e.pointerId); } catch { /* a pointer that cannot be captured still plays */ }
    sim?.down?.(...at(e));
  });
  canvas.addEventListener('pointermove', (e) => { if (held) sim?.move?.(...at(e)); });
  const release = () => { held = false; sim?.up?.(); };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);
  canvas.addEventListener('contextmenu', (e) => e.preventDefault()); // a held finger must not open the long-press menu
  window.addEventListener('resize', () => { if (sim) size(); });

  return {
    el,
    start(pal) {
      size();
      sim = setup({ get w() { return w; }, get h() { return ht; }, pal, sound });
      last = performance.now();
      raf = requestAnimationFrame(loop);
      timers = ps.map((p, i) => setTimeout(() => p.classList.add('on'), 900 + i * 7000));
    },
    stop() {
      cancelAnimationFrame(raf);
      sim?.end?.();
      sim = null;
      timers.forEach(clearTimeout);
      ps.forEach((p) => p.classList.remove('on'));
    },
  };
}

// ---------- pond: touches become slow ripples ----------

function pond(env) {
  const rings = [];
  let lastX = 0, lastY = 0, rain = 1.5;
  const drop = (x, y, big) => rings.push({ x, y, age: 0, life: big ? 5 : 3.5, speed: big ? 38 : 24 });
  return {
    down(x, y) { drop(x, y, true); lastX = x; lastY = y; env.sound.pluck(x / env.w); },
    move(x, y) {
      if (Math.hypot(x - lastX, y - lastY) > 34) { drop(x, y, false); lastX = x; lastY = y; }
    },
    frame(ctx, dt) {
      rain -= dt;
      if (rain < 0) { drop(rand(0, env.w), rand(0, env.h), false); rain = rand(1.8, 4); }
      ctx.lineWidth = 1.5;
      for (let i = rings.length - 1; i >= 0; i--) {
        const r = rings[i];
        r.age += dt;
        if (r.age > r.life) { rings.splice(i, 1); continue; }
        const fade = 1 - r.age / r.life;
        for (let k = 0; k < 3; k++) {
          const radius = r.age * r.speed - k * 14;
          if (radius <= 0) continue;
          ctx.strokeStyle = rgba(env.pal.ink, 0.5 * fade * (1 - k * 0.3));
          ctx.beginPath();
          ctx.arc(r.x, r.y, radius, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
    },
  };
}

// ---------- sand: rake lines that the wind slowly smooths ----------

const TINES = [-15, -5, 5, 15]; // px offsets of the rake's four teeth
const SAND_LIFE = 60; // seconds until a stroke has faded

function sand(env) {
  const strokes = [];
  let cur = null;
  const stones = [[0.28, 0.3, 26], [0.7, 0.62, 34], [0.3, 0.76, 16]];

  function tine(ctx, pts, off, dy) {
    ctx.beginPath();
    pts.forEach((p, i) => {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      // Offset each tooth along the stroke's normal so the lines stay parallel.
      const x = p[0] - (b[1] - a[1]) / len * off, y = p[1] + (b[0] - a[0]) / len * off + dy;
      i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
    });
    ctx.stroke();
  }

  // The rake cannot cross a stone. Each stone has a keep-out ellipse, wider
  // than the stone by the rake's outer tooth. The rake follows the finger in
  // 3 px steps; a step that would enter an ellipse slides round its edge
  // toward the finger instead, so the lines bend round the stone as they do
  // in a real sand garden. The ellipses do not overlap one another.
  const KEEP = TINES[TINES.length - 1] + 5;
  const zones = () => stones.map(([fx, fy, r]) => ({ cx: fx * env.w, cy: fy * env.h, rx: r + KEEP, ry: r * 0.72 + KEEP }));
  const inside = (z, x, y) => Math.hypot((x - z.cx) / z.rx, (y - z.cy) / z.ry) < 1;
  const angle = (z, x, y) => Math.atan2((y - z.cy) / z.ry, (x - z.cx) / z.rx);

  function start(x, y) { // a touch on a stone begins at its nearest edge
    const z = zones().find((k) => inside(k, x, y));
    if (!z) return [x, y];
    const a = angle(z, x, y);
    return [z.cx + Math.cos(a) * z.rx, z.cy + Math.sin(a) * z.ry];
  }

  function follow(pts, tx, ty) {
    const all = zones();
    let [x, y] = pts[pts.length - 1];
    for (let n = 0; n < 600; n++) {
      const d = Math.hypot(tx - x, ty - y);
      if (d < 3) return;
      let nx = x + (tx - x) / d * 3, ny = y + (ty - y) / d * 3;
      const z = all.find((k) => inside(k, nx, ny));
      if (z) {
        const a = angle(z, x, y);
        const turn = Math.atan2(Math.sin(angle(z, tx, ty) - a), Math.cos(angle(z, tx, ty) - a));
        if (Math.abs(turn) < 0.03) return; // the finger is on the stone: wait at its edge
        const na = a + Math.sign(turn) * Math.min(Math.abs(turn), 6 / (z.rx + z.ry));
        nx = z.cx + Math.cos(na) * z.rx * 1.002;
        ny = z.cy + Math.sin(na) * z.ry * 1.002;
      }
      x = nx; y = ny;
      if (z || n % 2) pts.push([x, y]); // every step on a curve, every second one on a straight
    }
  }

  return {
    down(x, y) { cur = { pts: [start(x, y)], age: 0 }; strokes.push(cur); if (strokes.length > 40) strokes.shift(); env.sound.pluck(x / env.w); },
    move(x, y) { if (cur) follow(cur.pts, x, y); },
    up() { cur = null; },
    frame(ctx, dt) {
      ctx.lineCap = ctx.lineJoin = 'round';
      ctx.lineWidth = 2;
      for (let i = strokes.length - 1; i >= 0; i--) {
        const s = strokes[i];
        if (s !== cur) s.age += dt;
        if (s.age > SAND_LIFE) { strokes.splice(i, 1); continue; }
        if (s.pts.length < 2) continue;
        const fade = 1 - s.age / SAND_LIFE;
        for (const off of TINES) {
          ctx.strokeStyle = rgba(env.pal.ink, 0.28 * fade); // groove
          tine(ctx, s.pts, off, 0);
          ctx.strokeStyle = rgba('#ffffff', 0.4 * fade); // lit edge below it
          tine(ctx, s.pts, off, 2);
        }
      }
      for (const [fx, fy, r] of stones) {
        ctx.fillStyle = rgba(env.pal.ink, 0.6);
        ctx.beginPath();
        ctx.ellipse(fx * env.w, fy * env.h, r, r * 0.72, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    },
  };
}

// ---------- lanterns: tap to release one into the evening ----------

function lanterns(env) {
  const list = [];
  let spawn = 0;
  const add = (x, y) => list.push({ x, y, vy: rand(14, 24), phase: rand(0, 6), size: rand(9, 14), age: 0 });
  for (let i = 0; i < 5; i++) add(rand(0.1, 0.9) * env.w, rand(0.2, 0.95) * env.h);
  return {
    down(x, y) { add(x, y); env.sound.pluck(x / env.w); },
    frame(ctx, dt, t) {
      spawn -= dt;
      if (spawn < 0 && list.length < 9) { add(rand(0.1, 0.9) * env.w, env.h + 30); spawn = rand(3, 6); }
      for (let i = list.length - 1; i >= 0; i--) {
        const l = list[i];
        l.age += dt;
        l.y -= l.vy * dt;
        l.x += Math.sin(t * 0.5 + l.phase) * 7 * dt;
        if (l.y < -60) { list.splice(i, 1); continue; }
        const a = Math.min(1, l.age / 1.5) * (0.8 + 0.2 * Math.sin(t * 2 + l.phase)); // fade in, then flicker
        const glow = ctx.createRadialGradient(l.x, l.y, 0, l.x, l.y, l.size * 4.5);
        glow.addColorStop(0, rgba(env.pal.accent, 0.55 * a));
        glow.addColorStop(1, rgba(env.pal.accent, 0));
        ctx.fillStyle = glow;
        ctx.fillRect(l.x - l.size * 5, l.y - l.size * 5, l.size * 10, l.size * 10);
        ctx.fillStyle = rgba('#fff3dc', 0.9 * a);
        ctx.beginPath();
        ctx.roundRect(l.x - l.size * 0.55, l.y - l.size * 0.8, l.size * 1.1, l.size * 1.6, l.size * 0.35);
        ctx.fill();
      }
    },
  };
}

// ---------- bubbles: slow bubbles that pop softly ----------

function bubbles(env) {
  const list = [], pops = [];
  const add = (y) => list.push({ x: rand(0.08, 0.92) * env.w, y, r: rand(16, 34), vy: rand(10, 20), phase: rand(0, 6) });
  for (let i = 0; i < 9; i++) add(rand(0.1, 1) * env.h);
  return {
    down(x, y) {
      const i = list.findIndex((b) => Math.hypot(b.x - x, b.y - y) < b.r * 1.35);
      if (i < 0) return;
      const [b] = list.splice(i, 1);
      pops.push({ x: b.x, y: b.y, r: b.r, age: 0 });
      env.sound.pluck(1 - b.r / 36); // small bubbles sound higher
      add(env.h + 60);
    },
    frame(ctx, dt, t) {
      ctx.lineWidth = 1.5;
      for (const b of list) {
        b.y -= b.vy * dt;
        b.x += Math.sin(t * 0.6 + b.phase) * 6 * dt;
        if (b.y < -b.r) { b.y = env.h + b.r; b.x = rand(0.08, 0.92) * env.w; }
        ctx.fillStyle = rgba('#ffffff', 0.16);
        ctx.strokeStyle = rgba(env.pal.ink, 0.35);
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = rgba('#ffffff', 0.7); // highlight
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r * 0.68, Math.PI * 1.1, Math.PI * 1.45);
        ctx.stroke();
      }
      for (let i = pops.length - 1; i >= 0; i--) {
        const p = pops[i];
        p.age += dt;
        if (p.age > 0.9) { pops.splice(i, 1); continue; }
        ctx.strokeStyle = rgba(env.pal.accent, 0.7 * (1 - p.age / 0.9));
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r + p.age * 30, 0, Math.PI * 2);
        ctx.stroke();
      }
    },
  };
}

// ---------- petals: one stroke repeated in eight-fold symmetry ----------

const PETAL_LIFE = 90; // seconds until a stroke has faded

function petals(env) {
  const strokes = [];
  let cur = null;
  // One faint petal to start from, so the card is not empty before a touch.
  const seed = { pts: [], age: PETAL_LIFE / 3 };
  for (let i = 0; i <= 24; i++) {
    const a = i / 24 * Math.PI / 4;
    const r = Math.min(env.w, env.h) * 0.36 * Math.sin(a * 4);
    seed.pts.push([r * Math.cos(a), r * Math.sin(a)]);
  }
  strokes.push(seed);
  const rel = (x, y) => [x - env.w / 2, y - env.h / 2];
  return {
    down(x, y) { cur = { pts: [rel(x, y)], age: 0 }; strokes.push(cur); if (strokes.length > 30) strokes.shift(); env.sound.pluck(x / env.w); },
    move(x, y) {
      if (!cur) return;
      const p = cur.pts[cur.pts.length - 1], q = rel(x, y);
      if (Math.hypot(q[0] - p[0], q[1] - p[1]) > 4) cur.pts.push(q);
    },
    up() { cur = null; },
    frame(ctx, dt) {
      ctx.lineCap = ctx.lineJoin = 'round';
      ctx.lineWidth = 2;
      ctx.save();
      ctx.translate(env.w / 2, env.h / 2);
      for (let i = strokes.length - 1; i >= 0; i--) {
        const s = strokes[i];
        if (s !== cur) s.age += dt;
        if (s.age > PETAL_LIFE) { strokes.splice(i, 1); continue; }
        if (s.pts.length < 2) continue;
        ctx.strokeStyle = rgba(env.pal.accent, 0.85 * (1 - s.age / PETAL_LIFE));
        for (let k = 0; k < 8; k++) { // four quarter turns, each drawn plain and mirrored
          ctx.save();
          ctx.rotate((k >> 1) * Math.PI / 2);
          if (k & 1) ctx.scale(-1, 1);
          ctx.beginPath();
          s.pts.forEach((pt, j) => (j ? ctx.lineTo(pt[0], pt[1]) : ctx.moveTo(pt[0], pt[1])));
          ctx.stroke();
          ctx.restore();
        }
      }
      ctx.restore();
    },
  };
}

// ---------- grass: blades that bend under a dragged finger and spring back ----------

function grass(env) {
  const blades = [];
  for (let x = -10; x < env.w + 10; x += rand(4, 8)) {
    blades.push({ x, len: rand(0.18, 0.42) * env.h, bend: 0, v: 0, phase: rand(0, 6), shade: rand(0.25, 0.6) });
  }
  let px = null, rush = 0; // rush: how fast the hand is moving, 0..1, for the whoosh
  return {
    down(x) { px = x; },
    move(x) {
      const push = Math.max(-30, Math.min(30, x - px));
      px = x;
      rush = Math.min(1, rush + Math.abs(push) / 60);
      for (const b of blades) {
        const d = Math.abs(b.x - x);
        if (d < 70) b.v += push * 0.05 * (1 - d / 70);
      }
    },
    end() { env.sound.swish(0); },
    frame(ctx, dt, t) {
      // The whoosh follows the hand: it builds while the hand moves and dies
      // away within half a second of it stopping.
      rush *= Math.exp(-dt * 5);
      env.sound.swish(rush);
      ctx.lineCap = 'round';
      ctx.lineWidth = 2;
      for (const b of blades) {
        // Each blade is a damped spring pulled toward the wind, which crosses in slow gusts.
        const wind = 0.12 * Math.sin(t * 0.7 - b.x * 0.012) + 0.08 * Math.sin(t * 0.23 + b.phase);
        b.v += ((wind - b.bend) * 18 - b.v * 3.2) * dt;
        b.bend = Math.max(-1.1, Math.min(1.1, b.bend + b.v * dt));
        ctx.strokeStyle = rgba(env.pal.ink, b.shade);
        ctx.beginPath();
        ctx.moveTo(b.x, env.h);
        ctx.quadraticCurveTo(b.x, env.h - b.len * 0.5, b.x + Math.sin(b.bend) * b.len, env.h - Math.cos(b.bend) * b.len);
        ctx.stroke();
      }
    },
  };
}

// ---------- cairn: stones settle onto a stack that cannot fall ----------

const CAIRN_MAX = 7; // stones in the stack before the lowest sinks away
const CAIRN_NOTES = [0, 2, 4, 1, 3]; // positions in the pentatonic scale: D, F sharp, B, E, A

function cairn(env) {
  const stones = [];
  let placed = 0;
  const standing = () => stones.filter((s) => !s.sink);
  const add = (fall) => stones.push({
    w: rand(0.2, 0.34) * env.w * (1 - standing().length * 0.07), h: rand(20, 32),
    off: rand(-10, 10), tilt: rand(-0.06, 0.06), y: fall ? -40 : null, a: 1 });
  add(false);
  add(false);
  return {
    down() {
      add(true);
      // Taps land in the same place, so the note cannot come from position:
      // each stone takes the next of five notes instead.
      env.sound.note(env.sound.scale[CAIRN_NOTES[placed++ % CAIRN_NOTES.length]]);
      if (standing().length > CAIRN_MAX) standing()[0].sink = true;
    },
    frame(ctx, dt) {
      const ground = env.h * 0.84;
      ctx.strokeStyle = rgba(env.pal.ink, 0.25);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(env.w * 0.12, ground);
      ctx.lineTo(env.w * 0.88, ground);
      ctx.stroke();
      let top = ground;
      for (let i = 0; i < stones.length; i++) {
        const s = stones[i];
        if (s.sink) {
          s.a -= dt / 2;
          s.y += 12 * dt;
          if (s.a <= 0) { stones.splice(i--, 1); continue; }
        } else {
          const rest = top - s.h / 2;
          s.y = s.y === null ? rest : s.y + (rest - s.y) * Math.min(1, dt * 5);
          top -= s.h - 2;
        }
        ctx.fillStyle = rgba(env.pal.ink, 0.6 * s.a);
        ctx.beginPath();
        ctx.ellipse(env.w / 2 + s.off, s.y, s.w / 2, s.h / 2, s.tilt, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = rgba('#ffffff', 0.3 * s.a); // lit upper edge
        ctx.beginPath();
        ctx.ellipse(env.w / 2 + s.off, s.y, s.w / 2 - 3, s.h / 2 - 3, s.tilt, Math.PI * 1.15, Math.PI * 1.75);
        ctx.stroke();
      }
    },
  };
}

// ---------- tide: water rises for 4 s and falls for 6 s ----------

function tide(env) {
  const prints = [];
  let c = 0, edge = env.h, lastX = 0, lastY = 0;
  const print = (x, y) => {
    if (y > edge) return; // under water
    prints.push({ x, y, a: 1 });
    if (prints.length > 40) prints.shift();
    lastX = x; lastY = y;
  };
  return {
    down: print,
    move(x, y) { if (Math.hypot(x - lastX, y - lastY) > 28) print(x, y); },
    frame(ctx, dt, t) {
      c = (c + dt) % 10;
      // 0..1: how far up the sand the water is, eased at both ends like a breath.
      const p = c < 4 ? (1 - Math.cos(Math.PI * c / 4)) / 2 : (1 + Math.cos(Math.PI * (c - 4) / 6)) / 2;
      edge = env.h * (0.78 - 0.42 * p);
      env.sound.breath(p); // the breathing card's rush of air doubles as surf
      const wet = ctx.createLinearGradient(0, env.h * 0.28, 0, env.h * 0.44); // sand the water reaches is tinted
      wet.addColorStop(0, rgba(env.pal.ink, 0));
      wet.addColorStop(1, rgba(env.pal.ink, 0.07));
      ctx.fillStyle = wet;
      ctx.fillRect(0, env.h * 0.28, env.w, env.h);
      for (let i = prints.length - 1; i >= 0; i--) {
        const f = prints[i];
        if (edge < f.y) f.gone = true; // the next wave takes it
        if (f.gone) f.a -= dt * 1.5;
        if (f.a <= 0) { prints.splice(i, 1); continue; }
        ctx.fillStyle = rgba(env.pal.ink, 0.22 * f.a);
        ctx.beginPath();
        ctx.ellipse(f.x, f.y, 9, 12, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.beginPath();
      ctx.moveTo(0, env.h);
      for (let x = 0; x <= env.w + 12; x += 12) ctx.lineTo(x, edge + 5 * Math.sin(x * 0.03 + t * 0.8));
      ctx.lineTo(env.w, env.h);
      ctx.fillStyle = rgba(env.pal.accent, 0.3);
      ctx.fill();
      ctx.beginPath();
      for (let x = 0; x <= env.w + 12; x += 12) ctx.lineTo(x, edge + 5 * Math.sin(x * 0.03 + t * 0.8));
      ctx.strokeStyle = rgba('#ffffff', 0.7); // foam
      ctx.lineWidth = 3;
      ctx.stroke();
    },
    end() { env.sound.breath(0); },
  };
}

// ---------- fireflies: they gather round a finger that holds still ----------

function fireflies(env) {
  const flies = Array.from({ length: 16 }, () => ({
    x: rand(0, env.w), y: rand(0, env.h), vx: 0, vy: 0,
    phase: rand(0, 6), rate: rand(0.6, 1.3), spot: rand(0, 6.28), dist: rand(18, 60) }));
  let finger = null, still = 0;
  return {
    down(x, y) { finger = { x, y }; still = 0; },
    move(x, y) {
      if (!finger) return;
      if (Math.hypot(x - finger.x, y - finger.y) > 4) { // movement sends them drifting off
        if (still > 0.6) for (const f of flies) { f.vx += rand(-45, 45); f.vy += rand(-45, 45); }
        still = 0;
      }
      finger = { x, y };
    },
    up() { finger = null; },
    frame(ctx, dt, t) {
      if (finger) still += dt;
      const gather = finger && still > 0.6;
      for (const f of flies) {
        let ax = Math.cos(t * 0.3 + f.phase * 3) * 6, ay = Math.sin(t * 0.37 + f.phase * 2) * 6; // idle wander
        if (gather) { // each fly circles its own spot near the finger
          ax += (finger.x + Math.cos(f.spot + t * 0.2) * f.dist - f.x) * 0.9;
          ay += (finger.y + Math.sin(f.spot + t * 0.2) * f.dist - f.y) * 0.9;
        }
        ax += f.x < 12 ? 20 : f.x > env.w - 12 ? -20 : 0; // stay on the card
        ay += f.y < 12 ? 20 : f.y > env.h - 12 ? -20 : 0;
        f.vx = (f.vx + ax * dt) * (1 - 1.2 * dt);
        f.vy = (f.vy + ay * dt) * (1 - 1.2 * dt);
        f.x += f.vx * dt;
        f.y += f.vy * dt;
        const a = 0.15 + 0.85 * Math.max(0, Math.sin(t * f.rate + f.phase)) ** 2; // slow blink
        const glow = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, 16);
        glow.addColorStop(0, rgba('#fff3dc', 0.9 * a));
        glow.addColorStop(0.25, rgba(env.pal.accent, 0.5 * a));
        glow.addColorStop(1, rgba(env.pal.accent, 0));
        ctx.fillStyle = glow;
        ctx.fillRect(f.x - 16, f.y - 16, 32, 32);
      }
    },
  };
}

// ---------- embers: coals warm under a held finger and never go out ----------

function embers(env) {
  const coals = Array.from({ length: 13 }, () => ({
    x: env.w * (0.5 + rand(-0.26, 0.26)), y: env.h * (0.74 + rand(-0.07, 0.09)),
    r: rand(16, 30), heat: rand(0.2, 0.35), phase: rand(0, 6) }));
  const sparks = [];
  let finger = null;
  return {
    down(x, y) { finger = { x, y }; },
    move(x, y) { finger = { x, y }; },
    up() { finger = null; },
    frame(ctx, dt, t) {
      for (const c of coals) {
        const near = finger ? Math.max(0, 1 - Math.hypot(c.x - finger.x, c.y - finger.y) / 110) : 0;
        const want = Math.max(0.25 + 0.08 * Math.sin(t * 0.9 + c.phase), near); // resting glow, or the finger's warmth
        c.heat += (want - c.heat) * dt * (want > c.heat ? 0.9 : 0.25); // quick to warm, slow to cool
        if (c.heat > 0.6 && Math.random() < dt * 0.5 * c.heat) {
          sparks.push({ x: c.x + rand(-8, 8), y: c.y, vy: rand(18, 34), age: 0, life: rand(2, 4), phase: rand(0, 6) });
        }
        const glow = ctx.createRadialGradient(c.x, c.y, 0, c.x, c.y, c.r * 2.4);
        glow.addColorStop(0, rgba('#ff9a4d', 0.6 * c.heat));
        glow.addColorStop(1, rgba('#ff9a4d', 0));
        ctx.fillStyle = glow;
        ctx.fillRect(c.x - c.r * 2.4, c.y - c.r * 2.4, c.r * 4.8, c.r * 4.8);
        ctx.fillStyle = rgba('#2a1512', 0.55);
        ctx.beginPath();
        ctx.ellipse(c.x, c.y, c.r, c.r * 0.7, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = rgba('#ffb070', 0.7 * c.heat);
        ctx.beginPath();
        ctx.ellipse(c.x, c.y, c.r * 0.7, c.r * 0.45, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.age += dt;
        if (s.age > s.life) { sparks.splice(i, 1); continue; }
        s.y -= s.vy * dt;
        s.x += Math.sin(t * 2 + s.phase) * 10 * dt;
        ctx.fillStyle = rgba('#ffd9a0', 0.9 * (1 - s.age / s.life));
        ctx.beginPath();
        ctx.arc(s.x, s.y, 1.6, 0, Math.PI * 2);
        ctx.fill();
      }
    },
  };
}

// ---------- constellation: touched stars join; there is no shape to find ----------

const LINE_LIFE = 120; // seconds until a joining line has faded

function constellation(env) {
  const stars = Array.from({ length: 30 }, () => ({
    x: rand(0.06, 0.94) * env.w, y: rand(0.05, 0.95) * env.h, r: rand(1.2, 2.6), phase: rand(0, 6), lit: 0 }));
  const lines = [];
  let last = null, lastAt = -99, clock = 0;
  const touch = (x, y) => {
    let best = null, reach = 38;
    for (const s of stars) {
      const d = Math.hypot(s.x - x, s.y - y);
      if (d < reach) { reach = d; best = s; }
    }
    if (!best || best === last) return;
    best.lit = 1;
    env.sound.pluck(best.x / env.w);
    if (last && clock - lastAt < 8) lines.push({ a: last, b: best, age: 0 }); // joins the star touched just before
    last = best;
    lastAt = clock;
  };
  return {
    down: touch,
    move: touch,
    frame(ctx, dt, t) {
      clock = t;
      ctx.lineWidth = 1.2;
      for (let i = lines.length - 1; i >= 0; i--) {
        const l = lines[i];
        l.age += dt;
        if (l.age > LINE_LIFE) { lines.splice(i, 1); continue; }
        ctx.strokeStyle = rgba(env.pal.ink, 0.55 * (1 - l.age / LINE_LIFE));
        ctx.beginPath();
        ctx.moveTo(l.a.x, l.a.y);
        ctx.lineTo(l.b.x, l.b.y);
        ctx.stroke();
      }
      for (const s of stars) {
        s.lit *= Math.exp(-dt / 1.5);
        ctx.fillStyle = rgba(env.pal.ink, 0.55 + 0.3 * Math.sin(t * 1.3 + s.phase) + s.lit); // twinkle
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r * (1 + s.lit), 0, Math.PI * 2);
        ctx.fill();
      }
    },
  };
}

// ---------- lights out: windows on a hillside go dark and stars come out ----------

function lightsOut(env) {
  const hill = (x) => env.h * (0.5 + 0.1 * Math.sin(x / env.w * 3.1 + 0.6) + 0.03 * Math.sin(x / env.w * 9));
  // Twenty windows on a loose 5 by 4 grid below the ridge. Each goes dark on
  // a touch, or without one after its own time of up to 90 s.
  const wins = Array.from({ length: 20 }, (_, i) => {
    const x = env.w * (0.1 + 0.8 * (i % 5 + rand(0.15, 0.85)) / 5);
    const top = hill(x) + 30;
    return { x, y: top + (env.h - top - 30) * (Math.floor(i / 5) + rand(0.1, 0.8)) / 4,
      w: rand(9, 13), h: rand(11, 15), on: 1, off: false, life: rand(15, 90) };
  });
  const stars = Array.from({ length: 45 }, () => ({
    x: rand(0.03, 0.97) * env.w, y: rand(0.03, 0.4) * env.h, r: rand(0.8, 2), phase: rand(0, 6), a: 0 }));
  let age = 0;
  return {
    down(x, y) {
      let best = null, reach = 34;
      for (const w of wins) {
        const d = Math.hypot(w.x - x, w.y - y);
        if (!w.off && d < reach) { reach = d; best = w; }
      }
      if (best) { best.off = true; env.sound.pluck(best.x / env.w); }
    },
    frame(ctx, dt, t) {
      age += dt;
      const dark = wins.filter((w) => w.off).length / wins.length;
      stars.forEach((s, i) => { // one more star for each window that has gone out
        s.a += ((i < stars.length * dark ? 1 : 0) - s.a) * Math.min(1, dt * 0.6);
        ctx.fillStyle = rgba('#ffffff', s.a * (0.6 + 0.3 * Math.sin(t * 1.2 + s.phase)));
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.fillStyle = rgba('#141322', 0.45);
      ctx.beginPath();
      ctx.moveTo(0, env.h);
      for (let x = 0; x <= env.w + 10; x += 10) ctx.lineTo(x, hill(x));
      ctx.lineTo(env.w, env.h);
      ctx.fill();
      for (const w of wins) {
        if (!w.off && age > w.life) w.off = true;
        if (w.off) w.on = Math.max(0, w.on - dt / 2.5);
        ctx.fillStyle = rgba('#141322', 0.5); // the house
        ctx.fillRect(w.x - w.w / 2 - 7, w.y - w.h / 2 - 8, w.w + 14, w.h + 18);
        if (w.on <= 0) continue;
        const glow = ctx.createRadialGradient(w.x, w.y, 0, w.x, w.y, 26);
        glow.addColorStop(0, rgba('#ffd9a0', 0.35 * w.on));
        glow.addColorStop(1, rgba('#ffd9a0', 0));
        ctx.fillStyle = glow;
        ctx.fillRect(w.x - 26, w.y - 26, 52, 52);
        ctx.fillStyle = rgba('#ffd9a0', 0.9 * w.on);
        ctx.fillRect(w.x - w.w / 2, w.y - w.h / 2, w.w, w.h);
      }
    },
  };
}

// ---------- branch: a tree grows toward a held finger and sways when left alone ----------

const BRANCH_MAX = 900; // segments; the tree is full after this

function branch(env) {
  const segs = [];
  const tips = [{ x: env.w / 2, y: env.h, a: -Math.PI / 2, w: 7, depth: 0, seg: null, ox: 0, oy: 0 }];
  let finger = null, calm = 1;

  function grow(tip, dt, target) {
    if (target) { // turn toward the finger, at most 0.8 rad a second
      // Each fork aims a little to one side of the finger (ox, oy), so the
      // branches spread into a crown and do not merge into one line.
      const tx = target.x + tip.ox, ty = target.y + tip.oy;
      if (Math.hypot(tx - tip.x, ty - tip.y) < 14) return;
      let d = Math.atan2(ty - tip.y, tx - tip.x) - tip.a;
      d = Math.atan2(Math.sin(d), Math.cos(d));
      tip.a += Math.max(-0.8 * dt, Math.min(0.8 * dt, d));
    }
    tip.a += rand(-0.8, 0.8) * dt;
    const nx = tip.x + Math.cos(tip.a) * 26 * dt, ny = tip.y + Math.sin(tip.a) * 26 * dt;
    if (nx < 6 || nx > env.w - 6 || ny < 6) return;
    // A segment is extended until it is 10 px long, then a new one starts.
    if (!tip.seg || Math.hypot(nx - tip.seg.x1, ny - tip.seg.y1) > 10) {
      tip.seg = { x1: tip.x, y1: tip.y, x2: nx, y2: ny, w: tip.w };
      segs.push(tip.seg);
    } else { tip.seg.x2 = nx; tip.seg.y2 = ny; }
    tip.x = nx; tip.y = ny;
    tip.w = Math.max(1, tip.w - 0.12 * dt);
  }
  for (let i = 0; i < 150; i++) grow(tips[0], 1 / 60, null); // a short trunk to start from

  return {
    down(x, y) { finger = { x, y }; },
    move(x, y) { finger = { x, y }; },
    up() { finger = null; },
    frame(ctx, dt, t) {
      if (finger && segs.length < BRANCH_MAX) {
        for (const tip of [...tips]) {
          grow(tip, dt, finger);
          if (tips.length < 28 && tip.depth < 5 && Math.random() < 0.5 * dt) { // fork
            tips.push({ x: tip.x, y: tip.y, a: tip.a + rand(0.5, 0.9) * (Math.random() < 0.5 ? -1 : 1),
              w: tip.w * 0.7, depth: tip.depth + 1, seg: null, ox: rand(-80, 80), oy: rand(-80, 80) });
            tip.w *= 0.85;
          }
        }
      }
      calm += ((finger ? 0.3 : 1) - calm) * Math.min(1, dt); // it sways less while it is growing
      const sway = (y) => Math.sin(t * 0.9 + y * 0.008) * 7 * ((env.h - y) / env.h) ** 2 * calm;
      ctx.lineCap = 'round';
      ctx.strokeStyle = env.pal.ink; // opaque, so overlapping segment ends do not show as beads
      for (const g of segs) {
        ctx.lineWidth = g.w;
        ctx.beginPath();
        ctx.moveTo(g.x1 + sway(g.y1), g.y1);
        ctx.lineTo(g.x2 + sway(g.y2), g.y2);
        ctx.stroke();
      }
      ctx.fillStyle = rgba(env.pal.accent, 0.85); // a bud at every tip
      for (const tip of tips) {
        ctx.beginPath();
        ctx.arc(tip.x + sway(tip.y), tip.y, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    },
  };
}

// ---------- singing bowl: slow circling on the rim swells a tone ----------

function bowl(env) {
  const rings = [];
  let energy = 0, last = null, omega = 0, ringIn = 0;
  const geo = () => ({ cx: env.w / 2, cy: env.h / 2, R: Math.min(env.w, env.h) * 0.34 });
  const feel = (x, y) => {
    const { cx, cy, R } = geo();
    const now = performance.now() / 1000;
    if (Math.abs(Math.hypot(x - cx, y - cy) - R) > 46) { last = null; omega = 0; return; } // off the rim
    const a = Math.atan2(y - cy, x - cx);
    if (last) {
      const d = Math.atan2(Math.sin(a - last.a), Math.cos(a - last.a));
      omega += (Math.abs(d) / Math.max(0.008, now - last.t) - omega) * 0.3; // smoothed turning speed, rad/s
    }
    last = { a, t: now };
  };
  return {
    down(x, y) { last = null; feel(x, y); },
    move: feel,
    up() { last = null; omega = 0; },
    frame(ctx, dt) {
      const { cx, cy, R } = geo();
      // Full effect between 0.2 and 2.5 rad/s (a turn every 2.5 to 30 s);
      // it falls to nothing by 4.5 rad/s, so rubbing fast does almost nothing.
      const fit = omega < 0.2 ? 0 : omega < 2.5 ? 1 : Math.max(0, 1 - (omega - 2.5) / 2);
      const feeding = last && performance.now() / 1000 - last.t < 0.25;
      const want = feeding ? fit : 0;
      energy += (want - energy) * dt * (want > energy ? 0.5 : 0.18); // swells in about 2 s, rings on for about 6
      env.sound.sing(energy);
      ringIn -= dt * energy;
      if (energy > 0.1 && ringIn < 0) { rings.push({ age: 0 }); ringIn = 0.5; }
      ctx.lineWidth = 1.5;
      for (let i = rings.length - 1; i >= 0; i--) { // ripples run from the rim to the centre
        const r = rings[i];
        r.age += dt;
        if (r.age > 5) { rings.splice(i, 1); continue; }
        ctx.strokeStyle = rgba(env.pal.accent, 0.4 * (1 - r.age / 5));
        ctx.beginPath();
        ctx.arc(cx, cy, R * (1 - r.age / 5), 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.strokeStyle = rgba(env.pal.ink, 0.45);
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = rgba(env.pal.accent, 0.9 * energy);
      ctx.lineWidth = 14;
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, Math.PI * 2);
      ctx.stroke();
    },
    end() { env.sound.sing(0); },
  };
}

// ---------- candle: burns down, then the card stays dark ----------

const CANDLE_BURN = 90; // seconds

function candle(env) {
  const smoke = [], drips = [];
  let age = 0, finger = null, puff = 0, drip = 3, pool = 0;
  return {
    down(x, y) { finger = { x, y }; },
    move(x, y) { finger = { x, y }; },
    up() { finger = null; },
    frame(ctx, dt, t) {
      age += dt;
      const left = Math.max(0, 1 - age / CANDLE_BURN);
      const lit = age < CANDLE_BURN;
      const cx = env.w / 2, base = env.h * 0.88;
      const tall = env.h * 0.42 * (0.12 + 0.88 * left), top = base - tall;
      const size = Math.min(1, (CANDLE_BURN - age) / 5); // the flame shrinks over its last 5 s
      const lean = Math.sin(t * 9) * 1.2 + Math.sin(t * 23) * 0.6;

      // Thin smoke while lit, a thicker wisp for 4 s after the flame goes out.
      puff -= dt;
      if (puff < 0 && age < CANDLE_BURN + 4) {
        smoke.push({ x: cx + rand(-2, 2), y: top - (lit ? 34 * size : 6), vx: 0, age: 0, life: rand(3, 5) });
        puff = lit ? 0.35 : 0.1;
      }
      for (let i = smoke.length - 1; i >= 0; i--) {
        const s = smoke[i];
        s.age += dt;
        if (s.age > s.life) { smoke.splice(i, 1); continue; }
        if (finger) { // smoke bends away from a finger
          const dx = s.x - finger.x, d = Math.hypot(dx, s.y - finger.y);
          if (d < 90) s.vx += Math.sign(dx || 1) * 70 * (1 - d / 90) * dt;
        }
        s.vx *= 1 - 0.8 * dt;
        s.x += (s.vx + Math.sin(t * 1.3 + s.y * 0.03) * 6) * dt;
        s.y -= 22 * dt;
        ctx.fillStyle = rgba(env.pal.ink, 0.13 * (1 - s.age / s.life));
        ctx.beginPath();
        ctx.arc(s.x, s.y, 3 + s.age * 3, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.fillStyle = rgba('#f3e6d3', 0.85);
      ctx.beginPath();
      ctx.roundRect(cx - 17, top, 34, tall, 5);
      ctx.fill();

      // Wax: every 5 to 9 s a drop leaves the rim and runs down the side,
      // slowing until it sets as a streak with a bead at its end. Drops that
      // reach the foot widen a small pool. As the candle shortens, the top of
      // each streak burns away with it.
      drip -= dt;
      if (lit && drip < 0) {
        drips.push({ x: cx + rand(-14, 14), from: top, y: top, v: rand(9, 14), run: rand(25, 110) });
        drip = rand(5, 9);
      }
      ctx.fillStyle = rgba('#f3e6d3', 0.7);
      ctx.beginPath();
      ctx.ellipse(cx, base, 17 + pool, 3 + pool * 0.25, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineCap = 'round';
      for (let i = drips.length - 1; i >= 0; i--) {
        const d = drips[i];
        if (d.v > 0) {
          d.y += d.v * dt;
          d.v -= d.v * 0.12 * dt; // cools and slows
          if (d.y >= base - 2) { d.y = base - 2; d.v = 0; pool = Math.min(14, pool + 2.5); }
          else if (d.y - d.from > d.run) d.v = 0; // sets where it is
        }
        if (d.y < top) { drips.splice(i, 1); continue; } // the flame has reached it
        // A darker line under a lighter one, so pale wax shows on a pale candle.
        for (const [color, alpha, wide, bead] of [['#b89f82', 0.55, 5, 1.2], ['#fffaf0', 0.95, 3, 0]]) {
          ctx.strokeStyle = ctx.fillStyle = rgba(color, alpha);
          ctx.lineWidth = wide;
          ctx.beginPath();
          ctx.moveTo(d.x, Math.max(d.from, top + 1));
          ctx.lineTo(d.x, d.y);
          ctx.stroke();
          ctx.beginPath();
          ctx.ellipse(d.x, d.y, 2.8 + bead, 3.6 + bead, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.strokeStyle = rgba('#2a1512', 0.8);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(cx, top);
      ctx.lineTo(cx, top - 6);
      ctx.stroke();
      if (lit) {
        const glow = ctx.createRadialGradient(cx, top - 18, 0, cx, top - 18, 100 * size);
        glow.addColorStop(0, rgba('#ffcf8a', 0.4));
        glow.addColorStop(1, rgba('#ffcf8a', 0));
        ctx.fillStyle = glow;
        ctx.fillRect(cx - 100, top - 118, 200, 200);
        ctx.fillStyle = rgba('#ffd9a0', 0.95);
        ctx.beginPath();
        ctx.ellipse(cx + lean, top - 6 - 15 * size, 7 * size, 16 * size, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = rgba('#fff6e6', 0.95);
        ctx.beginPath();
        ctx.ellipse(cx + lean * 0.5, top - 6 - 9 * size, 3.5 * size, 8 * size, 0, 0, Math.PI * 2);
        ctx.fill();
      } else { // once it is out, the card darkens over 6 s and stays that way
        ctx.fillStyle = rgba('#0f0e1a', 0.55 * Math.min(1, (age - CANDLE_BURN) / 6));
        ctx.fillRect(0, 0, env.w, env.h);
      }
    },
  };
}

// ---------- like water: leaves flow around stones the user places ----------

const FLOW = 34; // px a second, left to right

function water(env) {
  const stones = [{ x: env.w * 0.45, y: env.h * 0.5, R: 24, a: 1 }];
  const bits = Array.from({ length: 54 }, (_, i) => ({ x: rand(0, env.w), y: rand(0, env.h), leaf: i < 14, phase: rand(0, 6) }));
  // Ideal flow around a cylinder, summed over the stones: the water speeds
  // up beside each stone and parts in front of it.
  const flowAt = (x, y) => {
    let vx = FLOW, vy = 0;
    for (const s of stones) {
      const dx = x - s.x, dy = y - s.y, r2 = Math.max(dx * dx + dy * dy, s.R * s.R * 0.6), f = s.R * s.R / r2 * s.a;
      vx -= FLOW * f * (dx * dx - dy * dy) / r2;
      vy -= FLOW * f * 2 * dx * dy / r2;
    }
    return [vx, vy];
  };
  return {
    down(x, y) {
      stones.push({ x, y, R: rand(18, 28), a: 0.01 });
      env.sound.pluck(x / env.w);
      const kept = stones.filter((s) => !s.go);
      if (kept.length > 6) kept[0].go = true; // the oldest stone fades out
    },
    frame(ctx, dt, t) {
      for (let i = stones.length - 1; i >= 0; i--) {
        const s = stones[i];
        s.a = s.go ? s.a - dt / 2 : Math.min(1, s.a + dt);
        if (s.a <= 0) { stones.splice(i, 1); continue; }
        ctx.fillStyle = rgba(env.pal.ink, 0.6 * s.a);
        ctx.beginPath();
        ctx.ellipse(s.x, s.y, s.R, s.R * 0.8, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.lineCap = 'round';
      for (const b of bits) {
        const [vx, vy] = flowAt(b.x, b.y);
        b.x += vx * dt;
        b.y += (vy + Math.sin(t * 0.6 + b.phase) * 3) * dt;
        if (b.x > env.w + 12) { b.x = -12; b.y = rand(0, env.h); }
        if (b.leaf) {
          ctx.fillStyle = rgba(env.pal.accent, 0.85);
          ctx.beginPath();
          ctx.ellipse(b.x, b.y, 7, 3, Math.atan2(vy, vx), 0, Math.PI * 2);
          ctx.fill();
        } else { // a streak of current
          ctx.strokeStyle = rgba(env.pal.ink, 0.18);
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(b.x, b.y);
          ctx.lineTo(b.x - vx * 0.35, b.y - vy * 0.35);
          ctx.stroke();
        }
      }
    },
  };
}

// ---------- mend with gold: tracing a bowl's cracks fills them with gold ----------

function kintsugi(env) {
  const cx = env.w / 2, cy = env.h * 0.5, R = Math.min(env.w * 0.4, env.h * 0.3);
  // Four cracks, each a jagged line from the rim to a point inside the bowl.
  const cracks = [-0.62, -0.2, 0.25, 0.66].map((u) => {
    const sx = cx + R * u, sy = cy + 6;
    const ex = cx + R * (u * 0.3 + rand(-0.1, 0.1)), ey = cy + R * rand(0.5, 0.85);
    const pts = [];
    for (let i = 0; i <= 9; i++) pts.push([sx + (ex - sx) * i / 9 + (i % 9 ? rand(-9, 9) : 0), sy + (ey - sy) * i / 9]);
    return { pts, gold: new Array(9).fill(0), done: false };
  });
  const trace = (x, y) => {
    for (const c of cracks) {
      c.gold.forEach((g, i) => {
        const mx = (c.pts[i][0] + c.pts[i + 1][0]) / 2, my = (c.pts[i][1] + c.pts[i + 1][1]) / 2;
        if (!g && Math.hypot(mx - x, my - y) < 24) c.gold[i] = 0.01;
      });
      if (!c.done && c.gold.every((g) => g > 0)) { c.done = true; env.sound.pluck(x / env.w); }
    }
  };
  return {
    down: trace,
    move: trace,
    frame(ctx, dt, t) {
      ctx.fillStyle = rgba(env.pal.ink, 0.55);
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, Math.PI); // the lower half of a circle
      ctx.closePath();
      ctx.fill();
      ctx.fillRect(cx - R * 0.28, cy + R - 2, R * 0.56, 10); // foot
      ctx.fillStyle = rgba(env.pal.ink, 0.3);
      ctx.beginPath();
      ctx.ellipse(cx, cy, R, R * 0.12, 0, 0, Math.PI * 2); // rim
      ctx.fill();
      ctx.lineCap = 'round';
      const mended = cracks.every((c) => c.done);
      for (const c of cracks) {
        c.gold.forEach((g, i) => {
          if (g) c.gold[i] = g = Math.min(1, g + dt * 1.2); // gold flows in over about a second
          ctx.strokeStyle = g ? rgba('#e0b04a', g * (mended ? 0.8 + 0.2 * Math.sin(t * 1.5 + i) : 1)) : rgba(env.pal.bg1, 0.9);
          ctx.lineWidth = g ? 3.5 : 1.6;
          ctx.beginPath();
          ctx.moveTo(c.pts[i][0], c.pts[i][1]);
          ctx.lineTo(c.pts[i + 1][0], c.pts[i + 1][1]);
          ctx.stroke();
        });
      }
    },
  };
}

// ---------- name and let pass: a touched thought gets a label and dissolves ----------

const NOTES = ['planning', 'remembering', 'worrying', 'wanting', 'judging'];

function noting(env) {
  const list = [];
  let spawn = 2, word = Math.floor(rand(0, NOTES.length));
  const add = (x) => list.push({ x, y: rand(0.15, 0.85) * env.h, r: rand(26, 40), vx: rand(6, 12), phase: rand(0, 6), named: null, age: 0 });
  for (let i = 0; i < 5; i++) add(rand(0.05, 0.85) * env.w);
  return {
    down(x, y) {
      const b = list.find((c) => !c.named && Math.hypot(c.x - x, c.y - y) < c.r * 1.3);
      if (!b) return;
      b.named = NOTES[word++ % NOTES.length]; // the labels come round in turn
      env.sound.pluck(x / env.w);
    },
    frame(ctx, dt, t) {
      spawn -= dt;
      if (spawn < 0 && list.filter((c) => !c.named).length < 6) { add(-50); spawn = rand(3, 6); }
      ctx.textAlign = 'center';
      ctx.font = '18px "Iowan Old Style", Palatino, Georgia, serif';
      for (let i = list.length - 1; i >= 0; i--) {
        const b = list[i];
        b.x += b.vx * dt;
        b.y += Math.sin(t * 0.4 + b.phase) * 4 * dt;
        if (b.named) { b.age += dt; b.y -= 8 * dt; }
        const fade = 1 - b.age / 4; // a named thought is gone in 4 s
        if (fade <= 0 || b.x > env.w + 60) { list.splice(i, 1); continue; }
        const r = b.r * (1 + b.age * 0.25);
        const g = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, r);
        g.addColorStop(0, rgba(env.pal.ink, 0.3 * fade));
        g.addColorStop(1, rgba(env.pal.ink, 0));
        ctx.fillStyle = g;
        ctx.fillRect(b.x - r, b.y - r, r * 2, r * 2);
        if (b.named) {
          ctx.fillStyle = rgba(env.pal.ink, Math.min(1, b.age / 0.6) * fade);
          ctx.fillText(b.named, b.x, b.y + 6);
        }
      }
    },
  };
}

// Early games suit the light sky at the start of a session; the others are
// drawn for the darker sky in the middle of it.
const DEFS = {
  pond: [{ title: 'Still water', hint: 'touch the water' }, pond],
  sand: [{ title: 'Sand garden', hint: 'drag to rake the sand. the lines slowly fade', early: true }, sand],
  lanterns: [{ title: 'Lanterns', hint: 'tap to let one go', clear: true }, lanterns],
  bubbles: [{ title: 'Bubbles', hint: 'pop one, or don’t', early: true }, bubbles],
  petals: [{ title: 'Mirror petals', hint: 'draw a line and watch it repeat around the centre', early: true }, petals],
  grass: [{ title: 'Wind grass', hint: 'drag gently across the grass', early: true }, grass],
  cairn: [{ title: 'Cairn', hint: 'tap to set a stone', early: true }, cairn],
  tide: [{ title: 'Tide', hint: 'breathe in as the water rises' }, tide],
  fireflies: [{ title: 'Fireflies', hint: 'rest a finger on the screen and watch the fireflies gather', clear: true }, fireflies],
  embers: [{ title: 'Embers', hint: 'press and hold near the embers to make them glow' }, embers],
  constellation: [{ title: 'Constellation', hint: 'touch stars to join them', clear: true }, constellation],
  lightsOut: [{ title: 'Lights out', hint: 'touch a window to dim it' }, lightsOut],
  branch: [{ title: 'Branch', hint: 'press and hold to grow the branch. lift your finger to pause', early: true }, branch],
  bowl: [{ title: 'Singing bowl', hint: 'circle the rim, slowly' }, bowl],
  candle: [{ title: 'Candle', hint: 'watch it burn down' }, candle],
  water: [{ title: 'Like water', hint: 'tap the stream to place a stone · after the Tao Te Ching', early: true, high: true,
    lines: ['Water does not argue with the stone.', 'It goes around, and keeps going.'] }, water],
  kintsugi: [{ title: 'Mend with gold', hint: 'trace the cracks slowly · kintsugi, a Japanese repair craft', early: true, high: true,
    lines: ['This bowl broke. It happens to bowls.', 'The mend is not hidden. It becomes part of the bowl.'] }, kintsugi],
  noting: [{ title: 'Name and let pass', hint: 'tap a drifting glow to reveal a word, then watch it fade · from Burmese insight meditation' }, noting],
};

// One entry per game: its title and hint for the index pages, early for the
// session recipe, and make() to build its card.
export const GAMES = Object.values(DEFS).map(([info, setup]) => ({ ...info, make: () => canvasCard(info, setup) }));
