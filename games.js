// Canvas toys with no score, timer or fail state. Each setup(env) returns
// { frame(ctx, dt, t), down?(x, y), move?(x, y), up?() }; env gives the live
// canvas size, the card's palette and the sound module.

import { h, rgba, shell } from './dom.js';
import { sound } from './audio.js';

const rand = (a, b) => a + Math.random() * (b - a);

export function canvasCard({ kicker = 'play', title, hint }, setup) {
  const canvas = h('canvas', { 'data-play': '' }); // data-play: touches here do not scroll the feed
  const el = shell({ kicker, title, hint }, canvas);
  const ctx = canvas.getContext('2d');
  let raf, sim, last, w = 0, ht = 0, held = false;

  function size() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = canvas.clientWidth;
    ht = canvas.clientHeight;
    canvas.width = w * dpr;
    canvas.height = ht * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  function loop(now) {
    const dt = Math.min((now - last) / 1000, 0.05);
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
    canvas.setPointerCapture(e.pointerId);
    sim?.down?.(...at(e));
  });
  canvas.addEventListener('pointermove', (e) => { if (held) sim?.move?.(...at(e)); });
  const release = () => { held = false; sim?.up?.(); };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);
  window.addEventListener('resize', () => { if (sim) size(); });

  return {
    el,
    start(pal) {
      size();
      sim = setup({ get w() { return w; }, get h() { return ht; }, pal, sound });
      last = performance.now();
      raf = requestAnimationFrame(loop);
    },
    stop() { cancelAnimationFrame(raf); sim = null; },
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
  const stones = [[0.28, 0.3, 26], [0.7, 0.62, 34], [0.62, 0.7, 16]];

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

  return {
    down(x, y) { cur = { pts: [[x, y]], age: 0 }; strokes.push(cur); if (strokes.length > 40) strokes.shift(); env.sound.pluck(x / env.w); },
    move(x, y) {
      if (!cur) return;
      const p = cur.pts[cur.pts.length - 1];
      if (Math.hypot(x - p[0], y - p[1]) > 6) cur.pts.push([x, y]);
    },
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

const DEFS = {
  pond: [{ title: 'Still water', hint: 'touch the water' }, pond],
  sand: [{ title: 'Sand garden', hint: 'drag to rake; the wind smooths it' }, sand],
  lanterns: [{ title: 'Lanterns', hint: 'tap to let one go' }, lanterns],
  bubbles: [{ title: 'Bubbles', hint: 'pop one, or don’t' }, bubbles],
};

export const GAMES = Object.fromEntries(
  Object.entries(DEFS).map(([key, [info, setup]]) => [key, () => canvasCard(info, setup)]));

export const GAME_INFO = Object.values(DEFS).map(([info]) => info);
