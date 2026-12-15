// HULLABALOO — the whole visual layer, drawn into any Canvas 2D context.
// No DOM here, so the same code renders in the browser and headlessly for captures.

import * as S from './sim.js';

const INK = '#2b1533';
const CREAM = '#fff2dc';
const CORAL = '#ff6b57';
const TEAL = '#2ec4b6';
const GOLD = '#ffc94a';
const PLUM = '#a06cd5';
const SKY_TOP = '#3c1b50';
const SKY_MID = '#8f3355';
const SKY_LOW = '#f2734c';

export const DESIGN_W = 1600;
export const DESIGN_H = 900;

// ------------------------------------------------------------------ type

// A hand-drawn 5x7 display alphabet. Chunky, slightly tipsy, and ours — no system
// font ever appears in the game.
const GLYPHS = {
  A: ['.###.', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
  B: ['####.', '#...#', '#...#', '####.', '#...#', '#...#', '####.'],
  C: ['.###.', '#...#', '#....', '#....', '#....', '#...#', '.###.'],
  D: ['####.', '#...#', '#...#', '#...#', '#...#', '#...#', '####.'],
  E: ['#####', '#....', '#....', '####.', '#....', '#....', '#####'],
  F: ['#####', '#....', '#....', '####.', '#....', '#....', '#....'],
  G: ['.###.', '#...#', '#....', '#.###', '#...#', '#...#', '.###.'],
  H: ['#...#', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
  I: ['#####', '..#..', '..#..', '..#..', '..#..', '..#..', '#####'],
  J: ['..###', '...#.', '...#.', '...#.', '...#.', '#..#.', '.##..'],
  K: ['#...#', '#..#.', '#.#..', '##...', '#.#..', '#..#.', '#...#'],
  L: ['#....', '#....', '#....', '#....', '#....', '#....', '#####'],
  M: ['#...#', '##.##', '#.#.#', '#...#', '#...#', '#...#', '#...#'],
  N: ['#...#', '##..#', '#.#.#', '#..##', '#...#', '#...#', '#...#'],
  O: ['.###.', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
  P: ['####.', '#...#', '#...#', '####.', '#....', '#....', '#....'],
  Q: ['.###.', '#...#', '#...#', '#...#', '#.#.#', '#..#.', '.##.#'],
  R: ['####.', '#...#', '#...#', '####.', '#.#..', '#..#.', '#...#'],
  S: ['.####', '#....', '#....', '.###.', '....#', '....#', '####.'],
  T: ['#####', '..#..', '..#..', '..#..', '..#..', '..#..', '..#..'],
  U: ['#...#', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
  V: ['#...#', '#...#', '#...#', '#...#', '#...#', '.#.#.', '..#..'],
  W: ['#...#', '#...#', '#...#', '#.#.#', '#.#.#', '##.##', '#...#'],
  X: ['#...#', '#...#', '.#.#.', '..#..', '.#.#.', '#...#', '#...#'],
  Y: ['#...#', '#...#', '.#.#.', '..#..', '..#..', '..#..', '..#..'],
  Z: ['#####', '....#', '...#.', '..#..', '.#...', '#....', '#####'],
  0: ['.###.', '#...#', '#..##', '#.#.#', '##..#', '#...#', '.###.'],
  1: ['..#..', '.##..', '..#..', '..#..', '..#..', '..#..', '.###.'],
  2: ['.###.', '#...#', '....#', '...#.', '..#..', '.#...', '#####'],
  3: ['#####', '...#.', '..#..', '...#.', '....#', '#...#', '.###.'],
  4: ['...#.', '..##.', '.#.#.', '#..#.', '#####', '...#.', '...#.'],
  5: ['#####', '#....', '####.', '....#', '....#', '#...#', '.###.'],
  6: ['..##.', '.#...', '#....', '####.', '#...#', '#...#', '.###.'],
  7: ['#####', '....#', '...#.', '..#..', '.#...', '.#...', '.#...'],
  8: ['.###.', '#...#', '#...#', '.###.', '#...#', '#...#', '.###.'],
  9: ['.###.', '#...#', '#...#', '.####', '....#', '...#.', '.##..'],
  '.': ['.....', '.....', '.....', '.....', '.....', '..##.', '..##.'],
  ',': ['.....', '.....', '.....', '.....', '..##.', '..##.', '.#...'],
  '!': ['..#..', '..#..', '..#..', '..#..', '..#..', '.....', '..#..'],
  '?': ['.###.', '#...#', '....#', '..#..', '..#..', '.....', '..#..'],
  ':': ['.....', '..#..', '..#..', '.....', '..#..', '..#..', '.....'],
  '-': ['.....', '.....', '.....', '#####', '.....', '.....', '.....'],
  '+': ['.....', '..#..', '..#..', '#####', '..#..', '..#..', '.....'],
  "'": ['..#..', '..#..', '.....', '.....', '.....', '.....', '.....'],
  '/': ['....#', '....#', '...#.', '..#..', '.#...', '#....', '#....'],
  '*': ['.....', '#.#.#', '.###.', '#####', '.###.', '#.#.#', '.....'],
  '<': ['...#.', '..#..', '.#...', '#....', '.#...', '..#..', '...#.'],
  '>': ['.#...', '..#..', '...#.', '....#', '...#.', '..#..', '.#...'],
  '#': ['.#.#.', '#####', '.#.#.', '.#.#.', '#####', '.#.#.', '.....'],
  '%': ['##..#', '##.#.', '..#..', '.#...', '#..##', '...##', '.....'],
  ' ': ['.....', '.....', '.....', '.....', '.....', '.....', '.....'],
};

const COL_W = 6;   // 5 cells + 1 gap
const ROW_H = 7;

export function textWidth(str, size, tracking = 0) {
  const cell = size / 7;
  const n = String(str).length;
  return n * COL_W * cell + (n - 1) * tracking * cell;
}

function hashRot(i, c) {
  let h = (i + 1) * 374761393 + c.charCodeAt(0) * 668265263;
  h = (h ^ (h >>> 13)) * 1274126177;
  return ((((h ^ (h >>> 16)) >>> 0) / 4294967296) - 0.5) * 2;
}

function cellsOf(ch) {
  const g = GLYPHS[ch] || GLYPHS['?'];
  const out = [];
  for (let r = 0; r < ROW_H; r++) {
    const row = g[r];
    for (let c = 0; c < 5; c++) if (row[c] === '#') out.push([c, r]);
  }
  return out;
}

// Text is rasterised a whole line at a time into one offscreen canvas and cached,
// so a frame costs one blit per string rather than one per glyph. The hand-pressed
// tilt is baked in, which also keeps rotated blits out of the frame loop.
const lineCache = new Map();
const CACHE_MAX = 900;
const CACHE_BYTES_MAX = 48 * 1024 * 1024;
let cacheBytes = 0;

function makeCanvas(w, h) {
  if (globalThis.__hullabalooCanvas) return globalThis.__hullabalooCanvas(w, h);
  if (typeof document !== 'undefined' && document.createElement) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }
  return null;
}

function lineImage(str, size, tracking, fill, outline, ow, wobble, q) {
  const key = `${str}|${size.toFixed(1)}|${tracking}|${q.toFixed(2)}|${fill}|${outline || ''}|${outline ? ow.toFixed(1) : 0}|${wobble}`;
  const hit = lineCache.get(key);
  if (hit) {
    lineCache.delete(key);
    lineCache.set(key, hit);
    return hit;
  }
  const cell = size / 7;
  const total = textWidth(str, size, tracking);
  const pad = (outline ? Math.ceil(ow * 1.7) : 2) + 1;
  const w = total + pad * 2;
  const h = size + pad * 2;
  const cv = makeCanvas(Math.ceil(w * q), Math.ceil(h * q));
  if (!cv) return null;
  const g = cv.getContext('2d');
  g.scale(q, q);
  const round = Math.max(0.6, cell * 0.52);

  const glyphs = [];
  for (let i = 0; i < str.length; i++) {
    const ch = str[i];
    if (ch === ' ') continue;
    glyphs.push({
      cells: cellsOf(ch),
      x: pad + (COL_W * i + 2.5) * cell,
      y: pad + 3.5 * cell,
      rot: wobble === 0 ? 0 : hashRot(i, ch) * wobble,
    });
  }
  const paint = (color, dx, dy, grow) => {
    g.fillStyle = color;
    for (const gl of glyphs) {
      g.save();
      g.translate(gl.x + dx, gl.y + dy);
      if (gl.rot) g.rotate(gl.rot);
      for (const [c, r] of gl.cells) {
        rrect(g, (c - 2.5) * cell - grow, (r - 3.5) * cell - grow,
          cell + grow * 2, cell + grow * 2, round + grow);
        g.fill();
      }
      g.restore();
    }
  };
  if (outline) {
    for (let a = 0; a < 8; a++) {
      const ang = (a / 8) * Math.PI * 2;
      paint(outline, Math.cos(ang) * ow, Math.sin(ang) * ow, ow * 0.5);
    }
    paint(outline, 0, 0, ow * 0.5);
  }
  paint(fill, 0, 0, 0);

  const entry = { cv, w, h, pad, bytes: cv.width * cv.height * 4 };
  lineCache.set(key, entry);
  cacheBytes += entry.bytes;
  // Evict in one batch, not one entry per insert: a screen's working set is small, and
  // trimming a little at a time would rebuild it every frame once the cap is reached.
  if (lineCache.size > CACHE_MAX || cacheBytes > CACHE_BYTES_MAX) {
    let drop = Math.max(64, Math.floor(lineCache.size / 4));
    while (drop-- > 0 && lineCache.size > 8) {
      const oldest = lineCache.keys().next().value;
      const dead = lineCache.get(oldest);
      cacheBytes -= dead.bytes;
      lineCache.delete(oldest);
    }
  }
  return entry;
}

// Draws a string of the display face.
export let TEXT_SCALE = 1;
export function setTextScale(v) { TEXT_SCALE = Math.max(1, Math.min(2.5, v)); }

export function drawText(ctx, str, x, y, opt = {}) {
  const size = opt.size ?? 28;
  const cell = size / 7;
  const tracking = opt.tracking ?? 1;
  const wobble = opt.wobble ?? 0.035;
  const align = opt.align ?? 'left';
  str = String(str).toUpperCase();
  if (!str.length) return 0;
  const total = textWidth(str, size, tracking);
  const px = align === 'center' ? x - total / 2 : align === 'right' ? x - total : x;
  const fill = opt.color ?? CREAM;
  const outline = opt.outline;
  const ow = opt.outlineWidth ?? Math.max(1.5, size * 0.09);
  const q = TEXT_SCALE;

  const img = lineImage(str, size, tracking, fill, outline, ow, wobble, q);
  if (img) {
    ctx.save();
    if (opt.alpha !== undefined) ctx.globalAlpha *= opt.alpha;
    ctx.drawImage(img.cv, px - img.pad, y - img.pad, img.w, img.h);
    ctx.restore();
  }
  return total;
}

export function textFitSize(str, maxW, tracking = 0) {
  const n = String(str).length;
  const units = (n * COL_W + (n - 1) * tracking) / 7;
  return maxW / units;
}

// Draws text scaled down until it fits maxW.
export function drawTextFit(ctx, str, x, y, maxW, opt = {}) {
  const size = Math.min(opt.size ?? 40, textFitSize(str, maxW, opt.tracking ?? 1));
  return drawText(ctx, str, x, y, { ...opt, size });
}

export function rrect(ctx, x, y, w, h, r) {
  r = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function circle(ctx, x, y, r) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, 6.2832);
}

// ------------------------------------------------------------------ layout

export const K = 0.90;      // world unit -> design pixel

export function layout(w, h) {
  const s = Math.min(w / DESIGN_W, h / DESIGN_H);
  const ox = (w - DESIGN_W * s) / 2;
  const oy = (h - DESIGN_H * s) / 2;
  const cx = DESIGN_W / 2;
  const cy = 446;
  return {
    w, h, s: 1, S: s, ox, oy, cx, cy, k: K,
    proj: (x, y) => [cx + x * K, cy + y * K],
    unproj: (sx, sy) => [(sx - cx) / K, (sy - cy) / K],
  };
}

export function applyCamera(ctx, view, shakeX = 0, shakeY = 0) {
  setTextScale(view.S);
  ctx.setTransform(view.S, 0, 0, view.S, view.ox + shakeX * view.S, view.oy + shakeY * view.S);
}

export function resetCamera(ctx, view) {
  setTextScale(view.S);
  ctx.setTransform(view.S, 0, 0, view.S, view.ox, view.oy);
}

// ------------------------------------------------------------------ backdrop

function drawSky(ctx, view, t, state) {
  const g = ctx.createLinearGradient(0, 0, 0, DESIGN_H);
  g.addColorStop(0, SKY_TOP);
  g.addColorStop(0.45, SKY_MID);
  g.addColorStop(0.78, SKY_LOW);
  g.addColorStop(1, '#ffc078');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, DESIGN_W, DESIGN_H);

  // Sunburst behind the ring.
  const cx = view.cx, cy = view.cy;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(t * 0.04);
  const rays = 18;
  for (let i = 0; i < rays; i++) {
    const a0 = (i / rays) * Math.PI * 2;
    const a1 = a0 + (Math.PI * 2) / rays / 2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, 1400, a0, a1);
    ctx.closePath();
    ctx.fillStyle = i % 2 ? 'rgba(255,214,150,0.055)' : 'rgba(255,240,220,0.02)';
    ctx.fill();
  }
  ctx.restore();

  // Distant hills and tents.
  ctx.fillStyle = '#5d1f4a';
  ctx.beginPath();
  ctx.moveTo(-40, 560);
  for (let x = -40; x <= DESIGN_W + 40; x += 40) {
    ctx.lineTo(x, 560 - 26 * Math.sin(x * 0.006) - 14 * Math.sin(x * 0.017 + 1));
  }
  ctx.lineTo(DESIGN_W + 40, 900);
  ctx.lineTo(-40, 900);
  ctx.closePath();
  ctx.fill();

  // Ferris wheel silhouette, turning slowly.
  drawWheel(ctx, 1290, 470, 132, t * 0.16);
  drawWheel(ctx, 292, 486, 86, -t * 0.22);
  drawTents(ctx);

  // Bunting.
  drawBunting(ctx, -20, 6, 900, 30, t);
  drawBunting(ctx, 620, 22, 1620, 52, t);

  // Airborne motes.
  ctx.fillStyle = 'rgba(255,240,200,0.30)';
  for (let i = 0; i < 26; i++) {
    const seed = i * 977;
    const x = ((seed * 37 + t * (14 + (i % 5) * 6)) % (DESIGN_W + 80)) - 40;
    const y = 120 + ((seed * 71) % 640) + Math.sin(t * 0.6 + i) * 14;
    ctx.beginPath();
    ctx.arc(x, y, 1.6 + (i % 3), 0, 6.2832);
    ctx.fill();
  }
  void state;
}

function drawWheel(ctx, x, y, r, a) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = 'rgba(60,20,62,0.75)';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(0, 0, r, 0, 6.2832); ctx.stroke();
  ctx.lineWidth = 2.5;
  for (let i = 0; i < 10; i++) {
    const ang = a + (i / 10) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(ang) * r, Math.sin(ang) * r);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(Math.cos(ang) * r, Math.sin(ang) * r, 8, 0, 6.2832);
    ctx.fillStyle = 'rgba(60,20,62,0.9)';
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(60,20,62,0.75)';
  ctx.beginPath(); ctx.arc(0, 0, 7, 0, 6.2832); ctx.fill();
  ctx.strokeStyle = 'rgba(60,20,62,0.55)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-r * 0.3, r * 0.06); ctx.lineTo(-r * 0.34, r * 1.5);
  ctx.moveTo(r * 0.3, r * 0.06); ctx.lineTo(r * 0.34, r * 1.5);
  ctx.stroke();
  ctx.restore();
}

function drawTents(ctx) {
  const tent = (x, y, w, h, c1, c2) => {
    ctx.fillStyle = c2;
    ctx.beginPath();
    ctx.moveTo(x - w / 2, y);
    ctx.lineTo(x, y - h);
    ctx.lineTo(x + w / 2, y);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = c1;
    for (let i = 0; i < 4; i++) {
      const x0 = x - w / 2 + (w / 4) * i;
      ctx.beginPath();
      ctx.moveTo(x0, y);
      ctx.lineTo(x0 + w / 8, y);
      ctx.lineTo(x + (i - 1.5) * (w / 8) * 0.5, y - h * 0.55);
      ctx.closePath();
      ctx.fill();
    }
  };
  ctx.globalAlpha = 0.55;
  tent(140, 600, 170, 130, '#f2734c', '#7b2550');
  tent(1460, 610, 190, 120, '#ffc94a', '#7b2550');
  tent(560, 596, 120, 96, '#2ec4b6', '#6d2050');
  ctx.globalAlpha = 1;
}

function drawBunting(ctx, x0, y0, x1, y1, t) {
  const n = 12;
  const cols = [CORAL, GOLD, TEAL, PLUM, CREAM];
  ctx.strokeStyle = 'rgba(43,21,51,0.55)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let i = 0; i <= 40; i++) {
    const k = i / 40;
    const x = x0 + (x1 - x0) * k;
    const y = y0 + (y1 - y0) * k * k + Math.sin(k * Math.PI) * 34;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
  for (let i = 0; i < n; i++) {
    const k = (i + 0.5) / n;
    const x = x0 + (x1 - x0) * k;
    const y = y0 + (y1 - y0) * k * k + Math.sin(k * Math.PI) * 34;
    const sway = Math.sin(t * 1.6 + i) * 0.12;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(sway);
    ctx.fillStyle = cols[i % cols.length];
    ctx.beginPath();
    ctx.moveTo(-11, 0); ctx.lineTo(11, 0); ctx.lineTo(0, 26); ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

// ------------------------------------------------------------------ arena

export function arenaPath(ctx, view, radius) {
  const [cx, cy] = view.proj(0, 0);
  ctx.beginPath();
  ctx.arc(cx, cy, radius * view.k, 0, 6.2832);
}

function drawArena(ctx, view, state, t, fx) {
  const [cx, cy] = view.proj(0, 0);
  const R = state.radius * view.k;
  const R0s = S.R0 * view.k;

  // Shadow under the platform.
  const sh = ctx.createRadialGradient(cx, cy + 26, R * 0.5, cx, cy + 26, R * 1.25);
  sh.addColorStop(0, 'rgba(40,10,40,0.45)');
  sh.addColorStop(1, 'rgba(40,10,40,0)');
  ctx.fillStyle = sh;
  ctx.beginPath();
  ctx.ellipse(cx, cy + 26, R * 1.24, R * 0.72, 0, 0, 6.2832);
  ctx.fill();

  // Bole / side of the disc.
  ctx.fillStyle = '#8a3b2f';
  circle(ctx, cx, cy + 16, R + 10);
  ctx.fill();

  // Face.
  circle(ctx, cx, cy, R);
  ctx.fillStyle = '#f8e5c4';
  ctx.fill();

  // Concentric bands, tied to world rings so they get eaten as the floor shrinks.
  ctx.save();
  circle(ctx, cx, cy, R);
  ctx.clip();
  const bands = [1.0, 0.84, 0.68, 0.52, 0.36, 0.2];
  for (let i = 0; i < bands.length; i++) {
    circle(ctx, cx, cy, R0s * bands[i]);
    ctx.fillStyle = i % 2 ? '#ffcf9c' : '#fff6e6';
    ctx.fill();
    ctx.strokeStyle = 'rgba(43,21,51,0.16)';
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  // Painted spokes so the floor has a grain to slide across.
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(state.spinA * 0.35);
  ctx.fillStyle = 'rgba(255,107,87,0.10)';
  for (let i = 0; i < 12; i++) {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, R0s, (i / 12) * 6.2832, (i / 12) * 6.2832 + 0.05);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  // Rotating ribbons read the calliope spin.
  if (S.GIMMICKS[state.gimmick].key === 'spin') {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(state.spinA);
    ctx.fillStyle = 'rgba(46,196,182,0.13)';
    for (let i = 0; i < 8; i++) {
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, R0s, (i / 8) * 6.2832, (i / 8) * 6.2832 + 0.07);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }
  // Centre mark, small enough not to swallow the fighters.
  ctx.strokeStyle = 'rgba(43,21,51,0.30)';
  ctx.lineWidth = 4;
  circle(ctx, cx, cy, R0s * 0.1);
  ctx.stroke();
  star(ctx, cx, cy, R0s * 0.075, 'rgba(255,107,87,0.45)');
  // Inner shadow so the disc reads as a plate and not a sticker.
  const ig = ctx.createRadialGradient(cx, cy - R * 0.1, R * 0.5, cx, cy, R);
  ig.addColorStop(0, 'rgba(120,55,35,0)');
  ig.addColorStop(1, 'rgba(120,55,35,0.20)');
  ctx.fillStyle = ig;
  circle(ctx, cx, cy, R);
  ctx.fill();
  ctx.restore();

  // Rim.
  circle(ctx, cx, cy, R);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 7;
  ctx.stroke();
  circle(ctx, cx, cy, R + 3);
  ctx.strokeStyle = 'rgba(255,240,220,0.5)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // The next bite the floor will take, telegraphed a hair inside the edge.
  ctx.save();
  ctx.setLineDash([12, 14]);
  ctx.lineDashOffset = -t * 30;
  circle(ctx, cx, cy, R - 26);
  ctx.strokeStyle = 'rgba(255,90,70,0.55)';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.restore();

  // Debris peeling off the rim as it shrinks.
  if (fx) {
    if (fx.lastR && fx.lastR - R > 0.6) {
      const n = Math.min(4, 1 + Math.floor((fx.lastR - R) / 2));
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2;
        const px = cx + Math.cos(a) * R;
        const py = cy + Math.sin(a) * R;
        const d = {
          kind: 'debris', x: 0, y: 0,
          vx: Math.cos(a) * 60, vy: Math.sin(a) * 60 + 40,
          life: 1.2, max: 1.2, size: 4 + Math.random() * 7,
          color: Math.random() < 0.5 ? '#c98a5e' : '#f8e5c4',
          drag: 0.2, grav: 520, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 8,
        };
        // Debris lives in screen space here; stash in a small local list.
        fx.parts.push(d);
        const idx = fx.parts.length - 1;
        fx.parts[idx].screen = [px, py];
      }
    }
    fx.lastR = R;
  }
}

// ------------------------------------------------------------------ players

function charmHat(ctx, p, r, t) {
  const c = S.CHARMS[p.charm].key;
  ctx.save();
  ctx.lineCap = 'round';
  if (c === 'plume') {
    ctx.strokeStyle = INK;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.6);
    ctx.quadraticCurveTo(r * 0.1, -r * 1.5, r * 0.55, -r * 1.65);
    ctx.stroke();
    ctx.strokeStyle = '#ffd9a8';
    ctx.lineWidth = 2.5;
    for (let i = 0; i < 4; i++) {
      const k = i / 4;
      ctx.beginPath();
      ctx.moveTo(r * 0.06 * k, -r * (0.75 + 0.8 * k));
      ctx.lineTo(r * 0.06 * k + r * 0.3, -r * (0.9 + 0.85 * k));
      ctx.stroke();
    }
  } else if (c === 'anvil') {
    ctx.fillStyle = '#b9c2cc';
    rrect(ctx, -r * 0.62, -r * 1.12, r * 1.24, r * 0.2, 4);
    ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = '#8a94a1';
    rrect(ctx, -r * 0.26, -r * 1.28, r * 0.52, r * 0.2, 3);
    ctx.fill();
    ctx.stroke();
  } else if (c === 'hornet') {
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4;
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(s * r * 0.35, -r * 0.62);
      ctx.quadraticCurveTo(s * r * 0.55, -r * 1.3, s * r * 0.3, -r * 1.5);
      ctx.stroke();
      ctx.fillStyle = '#2b1533';
      circle(ctx, s * r * 0.3, -r * 1.5, r * 0.11);
      ctx.fill();
    }
  } else if (c === 'cork') {
    ctx.fillStyle = '#e0b982';
    rrect(ctx, -r * 0.36, -r * 1.34, r * 0.72, r * 0.5, r * 0.14);
    ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = 'rgba(120,80,40,0.5)';
    for (let i = 0; i < 3; i++) {
      circle(ctx, -r * 0.15 + i * r * 0.15, -r * 1.18, r * 0.04);
      ctx.fill();
    }
  }
  void t;
  ctx.restore();
}

function drawBody(ctx, p, r, t, opts = {}) {
  const squash = p.squash || 0;
  const sy = 1 - squash * 0.28;
  const sx = 1 + squash * 0.26;
  const bob = Math.sin(t * 6 + p.sway * 9) * (1.4 + (p.dashT > 0 ? 2.5 : 0));

  ctx.save();
  ctx.translate(0, bob);

  // Speed streaks.
  const sp = Math.hypot(p.vx, p.vy);
  if (sp > 420) {
    const a = Math.atan2(p.vy, p.vx);
    ctx.save();
    ctx.rotate(a);
    ctx.fillStyle = 'rgba(255,242,220,0.20)';
    for (let i = 0; i < 3; i++) {
      const len = 18 + i * 14 + sp * 0.02;
      rrect(ctx, -r - len, -r * 0.45 + i * r * 0.34, len, r * 0.24, r * 0.12);
      ctx.fill();
    }
    ctx.restore();
  }

  ctx.scale(sx, sy);

  // Underside.
  ctx.fillStyle = p.deep;
  circle(ctx, 0, r * 0.14, r);
  ctx.fill();

  // Main body.
  const g = ctx.createRadialGradient(-r * 0.35, -r * 0.45, r * 0.15, 0, 0, r * 1.15);
  g.addColorStop(0, shade(p.color, 0.35));
  g.addColorStop(0.55, p.color);
  g.addColorStop(1, p.deep);
  ctx.fillStyle = g;
  circle(ctx, 0, 0, r);
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = Math.max(2.5, r * 0.14);
  ctx.stroke();

  // Charm marks sit on the body itself, so a glance reads the pick.
  charmHat(ctx, p, r, t);

  // Eyes.
  const faceAng = Math.atan2(p.face.y, p.face.x);
  const look = p.dashT > 0 ? 0.5 : 0.34;
  const lx = Math.cos(faceAng) * r * look;
  const ly = Math.sin(faceAng) * r * look * 0.8;
  const eyeR = r * 0.27;
  const blink = Math.sin(t * 2.1 + p.sway * 20) > 0.985 ? 0.12 : 1;
  for (const s of [-1, 1]) {
    const ex = s * r * 0.33 + lx * 0.35;
    const ey = -r * 0.14 + ly * 0.4;
    ctx.fillStyle = CREAM;
    ctx.beginPath();
    ctx.ellipse(ex, ey, eyeR * 0.92, eyeR * blink, 0, 0, 6.2832);
    ctx.fill();
    if (blink > 0.5) {
      ctx.fillStyle = INK;
      circle(ctx, ex + lx * 0.5, ey + ly * 0.5, eyeR * 0.44);
      ctx.fill();
    }
    // Brow: angry when dashing, worried when hurt.
    ctx.strokeStyle = INK;
    ctx.lineWidth = Math.max(2, r * 0.1);
    ctx.beginPath();
    if (p.hurt > 0.2) {
      ctx.moveTo(ex - s * -eyeR * 0.9, ey - eyeR * 1.1);
      ctx.lineTo(ex + s * -eyeR * 0.9, ey - eyeR * 0.75);
    } else {
      ctx.moveTo(ex - eyeR * 0.95, ey - eyeR * 1.15);
      ctx.lineTo(ex + eyeR * 0.95, ey - eyeR * 0.72);
    }
    ctx.stroke();
  }

  // Mouth.
  ctx.strokeStyle = INK;
  ctx.lineWidth = Math.max(2, r * 0.1);
  ctx.beginPath();
  if (p.dashT > 0) {
    ctx.ellipse(0, r * 0.35, r * 0.2, r * 0.16, 0, 0, 6.2832);
  } else if (p.hurt > 0.2) {
    ctx.arc(0, r * 0.5, r * 0.18, Math.PI * 1.15, Math.PI * 1.85);
  } else {
    ctx.arc(0, r * 0.24, r * 0.26, 0.25, Math.PI - 0.25);
  }
  ctx.stroke();

  ctx.restore();

  if (p.flash > 0) {
    ctx.globalAlpha = Math.min(0.75, p.flash * 0.8);
    ctx.fillStyle = '#fff';
    circle(ctx, 0, 0, r * 1.02);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  if (p.stun > 0) {
    for (let i = 0; i < 3; i++) {
      const a = t * 7 + (i / 3) * 6.2832;
      star(ctx, Math.cos(a) * r * 0.95, -r * 1.05 + Math.sin(a) * r * 0.22, r * 0.16, '#ffe27a');
    }
  }
}

function drawPlayer(ctx, view, p, t, state) {
  const [x, y] = view.proj(p.x, p.y);
  const r = S.PR * view.k;
  const falling = p.falling;
  let scale = 1;
  let alpha = 1;
  if (falling) {
    const k = Math.min(1, p.fallT / 0.75);
    scale = 1 - k * 0.85;
    alpha = 1 - k * 0.85;
  }
  ctx.save();
  ctx.globalAlpha = alpha;
  // Contact shadow.
  ctx.fillStyle = 'rgba(60,20,40,0.28)';
  ctx.beginPath();
  ctx.ellipse(x, y + r * 0.85, r * 0.95 * scale, r * 0.4 * scale, 0, 0, 6.2832);
  ctx.fill();

  ctx.translate(x, y);
  if (falling) ctx.rotate(p.fallT * 7);
  ctx.scale(scale, scale);
  if (p.cork === false && S.CHARMS[p.charm].key === 'cork') {
    // Cork still unused: a life ring.
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 3;
    ctx.setLineDash([6, 8]);
    circle(ctx, 0, 0, r * 1.3);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  drawBody(ctx, p, r, t);
  ctx.restore();

  // Player marker under the feet while it is alive.
  if (!falling) {
    ctx.strokeStyle = hexA(p.color, 0.85);
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(x, y + r * 0.85, r * 0.95, r * 0.4, 0, 0, 6.2832);
    ctx.stroke();
  }

  // Reach line while charging a dash: shows where the body is pointed.
  if (p.dashT > 0) {
    const a = Math.atan2(p.vy, p.vx);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(a);
    ctx.globalAlpha = 0.5;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.moveTo(r * 0.8, -r * 0.25);
    ctx.lineTo(r * 1.7, 0);
    ctx.lineTo(r * 0.8, r * 0.25);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  void state;
}

function drawGhost(ctx, view, p, t) {
  const [x, y] = view.proj(p.x, p.y);
  const r = S.PR * view.k * 0.7;
  const bob = Math.sin(t * 2.4 + p.sway * 8) * 6;
  ctx.save();
  ctx.globalAlpha = 0.55;
  ctx.translate(x, y - r * 1.5 + bob);
  ctx.fillStyle = p.color;
  ctx.beginPath();
  ctx.arc(0, 0, r, Math.PI, 0);
  ctx.lineTo(r, r * 0.7);
  for (let i = 0; i < 3; i++) {
    ctx.quadraticCurveTo(r - (i * 2 + 1) * (r / 3), r * 1.3, r - (i + 1) * (2 * r / 3), r * 0.7);
  }
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = hexA(INK, 0.5);
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = CREAM;
  for (const s of [-1, 1]) {
    circle(ctx, s * r * 0.35, -r * 0.1, r * 0.22);
    ctx.fill();
  }
  ctx.fillStyle = INK;
  for (const s of [-1, 1]) {
    circle(ctx, s * r * 0.35, -r * 0.1, r * 0.1);
    ctx.fill();
  }
  if (p.tomato > 0) {
    const [tx, ty] = view.proj(p.rx, p.ry);
    ctx.restore();
    ctx.save();
    ctx.globalAlpha = 0.9;
    ctx.setLineDash([7, 9]);
    ctx.lineDashOffset = -t * 40;
    ctx.strokeStyle = hexA(p.color, 0.9);
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(tx, ty, 165 * view.k, 0, 6.2832);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = hexA(p.color, 0.4);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, y - r * 1.5);
    ctx.lineTo(tx, ty);
    ctx.stroke();
  } else {
    ctx.restore();
    ctx.save();
  }
  // The tomato itself, ready to go, bobbing beside the ghost.
  if (p.tomato > 0) {
    const bx = x + Math.cos(t * 3) * r * 1.2;
    const by = y - r * 1.9;
    ctx.globalAlpha = 0.9;
    ctx.fillStyle = '#e2453a';
    circle(ctx, bx, by, r * 0.45);
    ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.fillStyle = '#3f8f4a';
    circle(ctx, bx, by - r * 0.2, r * 0.15);
    ctx.fill();
  }
  ctx.restore();
}

// ------------------------------------------------------------------ bits

function star(ctx, x, y, r, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * 6.2832 - Math.PI / 2;
    const rr = i % 2 ? r * 0.45 : r;
    ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function rosette(ctx, x, y, r, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = hexA(color, 0.9);
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(s * r * 0.55, r * 1.35);
    ctx.lineTo(s * r * 0.2, r * 1.3);
    ctx.lineTo(s * r * 0.5, r * 0.35);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = color;
  circle(ctx, 0, 0, r);
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = Math.max(1.4, r * 0.28);
  ctx.stroke();
  ctx.fillStyle = CREAM;
  circle(ctx, 0, 0, r * 0.42);
  ctx.fill();
  ctx.restore();
}

function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  const f = (v) => Math.round(Math.min(255, v + (255 - v) * amt));
  return `rgb(${f(r)},${f(g)},${f(b)})`;
}

export function hexA(hex, a) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}

// ------------------------------------------------------------------ charm icons

export function drawCharmIcon(ctx, idx, x, y, s, opt = {}) {
  const key = S.CHARMS[idx].key;
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = INK;
  ctx.lineWidth = Math.max(2, s * 0.075);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  if (key === 'plume') {
    ctx.fillStyle = '#ffe3b8';
    ctx.beginPath();
    ctx.moveTo(-s * 0.42, s * 0.5);
    ctx.quadraticCurveTo(-s * 0.5, -s * 0.35, s * 0.22, -s * 0.55);
    ctx.quadraticCurveTo(s * 0.42, s * 0.05, -s * 0.42, s * 0.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-s * 0.4, s * 0.46);
    ctx.lineTo(s * 0.24, -s * 0.5);
    ctx.stroke();
    ctx.lineWidth = Math.max(1.4, s * 0.04);
    for (let i = 0; i < 5; i++) {
      const k = 0.15 + i * 0.16;
      ctx.beginPath();
      ctx.moveTo(-s * 0.4 + k * s * 0.64, s * 0.46 - k * s * 0.96);
      ctx.lineTo(-s * 0.4 + k * s * 0.64 + s * 0.18, s * 0.46 - k * s * 0.96 - s * 0.1);
      ctx.stroke();
    }
  } else if (key === 'anvil') {
    // Plate with a horn, a waist, and a flared foot — the classic silhouette.
    ctx.fillStyle = '#b9c2cc';
    ctx.beginPath();
    ctx.moveTo(-s * 0.46, -s * 0.34);
    ctx.lineTo(s * 0.26, -s * 0.34);
    ctx.lineTo(s * 0.54, -s * 0.2);
    ctx.lineTo(s * 0.24, -s * 0.16);
    ctx.lineTo(-s * 0.46, -s * 0.16);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#9aa5b1';
    ctx.beginPath();
    ctx.moveTo(-s * 0.2, -s * 0.16);
    ctx.lineTo(s * 0.18, -s * 0.16);
    ctx.lineTo(s * 0.1, s * 0.08);
    ctx.lineTo(-s * 0.12, s * 0.08);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#b9c2cc';
    ctx.beginPath();
    ctx.moveTo(-s * 0.12, s * 0.08);
    ctx.lineTo(s * 0.1, s * 0.08);
    ctx.lineTo(s * 0.34, s * 0.34);
    ctx.lineTo(-s * 0.34, s * 0.34);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    rrect(ctx, -s * 0.4, -s * 0.31, s * 0.4, s * 0.06, 3);
    ctx.fill();
  } else if (key === 'hornet') {
    ctx.fillStyle = '#3b2a20';
    ctx.beginPath();
    ctx.ellipse(0, s * 0.08, s * 0.3, s * 0.4, 0, 0, 6.2832);
    ctx.fill();
    ctx.fillStyle = '#ffc94a';
    for (let i = 0; i < 3; i++) {
      rrect(ctx, -s * 0.3, -s * 0.12 + i * s * 0.22, s * 0.6, s * 0.09, 3);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,242,220,0.85)';
    for (const d of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(d * s * 0.34, -s * 0.28, s * 0.22, s * 0.34, d * 0.6, 0, 6.2832);
      ctx.fill();
      ctx.strokeStyle = 'rgba(43,21,51,0.5)';
      ctx.lineWidth = Math.max(1.2, s * 0.03);
      ctx.stroke();
    }
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.moveTo(0, s * 0.48);
    ctx.lineTo(-s * 0.08, s * 0.72);
    ctx.lineTo(s * 0.08, s * 0.72);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#3b2a20';
    circle(ctx, 0, -s * 0.36, s * 0.16);
    ctx.fill();
  } else {
    // Cork: a plug with a flared top, speckled like the real thing.
    ctx.fillStyle = '#e0b982';
    ctx.beginPath();
    ctx.moveTo(-s * 0.26, -s * 0.44);
    ctx.lineTo(s * 0.26, -s * 0.44);
    ctx.lineTo(s * 0.3, -s * 0.14);
    ctx.lineTo(s * 0.24, s * 0.42);
    ctx.lineTo(-s * 0.24, s * 0.42);
    ctx.lineTo(-s * 0.3, -s * 0.14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(138,90,43,0.85)';
    rrect(ctx, -s * 0.3, -s * 0.2, s * 0.6, s * 0.1, 3);
    ctx.fill();
    ctx.fillStyle = 'rgba(120,80,40,0.45)';
    const dots = [[-0.1, -0.32], [0.09, -0.05], [-0.12, 0.12], [0.07, 0.28], [-0.04, 0.36]];
    for (const [dx, dy] of dots) {
      circle(ctx, dx * s, dy * s, s * 0.045);
      ctx.fill();
    }
    ctx.strokeStyle = 'rgba(43,21,51,0.35)';
    ctx.lineWidth = Math.max(1.2, s * 0.03);
    ctx.beginPath();
    ctx.moveTo(-s * 0.24, -s * 0.34);
    ctx.lineTo(s * 0.24, -s * 0.34);
    ctx.stroke();
  }
  void opt;
  ctx.restore();
}

// ------------------------------------------------------------------ HUD

function playerChip(ctx, view, p, x, y, w, h, state, t) {
  const dead = p.out || p.falling;
  ctx.save();
  ctx.globalAlpha = dead ? 0.5 : 1;
  rrect(ctx, x, y, w, h, h * 0.35);
  ctx.fillStyle = 'rgba(43,21,51,0.74)';
  ctx.fill();
  ctx.strokeStyle = hexA(p.color, dead ? 0.4 : 1);
  ctx.lineWidth = 3;
  ctx.stroke();

  // Colour dot at the left.
  const cx = x + h * 0.55;
  const cy = y + h * 0.5;
  ctx.fillStyle = p.color;
  circle(ctx, cx, cy, h * 0.3);
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.stroke();

  drawText(ctx, p.name, x + h * 1.1, y + (p.human ? h * 0.34 : h * 0.28), {
    size: h * 0.32, color: CREAM, tracking: 0.6, wobble: 0.02,
  });
  if (!p.human) {
    drawText(ctx, 'BOT', x + h * 1.1, y + h * 0.64, {
      size: h * 0.17, color: hexA(CREAM, 0.5), wobble: 0,
    });
  }

  // Rosettes, right of the name.
  const rx0 = x + h * 1.1 + textWidth(p.name, h * 0.32, 0.6) + h * 0.34;
  for (let i = 0; i < p.rosettes; i++) {
    rosette(ctx, rx0 + i * h * 0.4, cy, h * 0.16, p.color);
  }

  // Charm, pinned to the right end.
  if (state.phase === S.PHASE.BRAWL || state.phase === S.PHASE.RESULT || state.phase === S.PHASE.REVEAL) {
    ctx.save();
    ctx.translate(x + w - h * 0.6, cy);
    drawCharmIcon(ctx, p.charm, 0, 0, h * 0.62);
    ctx.restore();
  }
  ctx.restore();
  void t;
}

function drawHud(ctx, view, state, t, ui) {
  // Round counter, top left.
  const label = state.phase === S.PHASE.OVER ? 'FINAL' : `ROUND ${Math.min(state.round, S.ROUNDS)} OF ${S.ROUNDS}`;
  drawText(ctx, label, 46, 30, { size: 26, color: CREAM, outline: INK, outlineWidth: 5, tracking: 0.8 });

  // Gimmick, top right.
  if (state.round > 0) {
    const g = S.GIMMICKS[state.gimmick];
    const w = textWidth(g.name, 20, 0.6);
    drawText(ctx, g.name, DESIGN_W - 46, 32, {
      size: 20, color: GOLD, outline: INK, outlineWidth: 4, align: 'right', tracking: 0.6,
    });
    void w;
  }

  // Player chips along the bottom.
  const n = state.players.length;
  const cw = 236, ch = 52;
  const gap = 14;
  const totalW = n * cw + (n - 1) * gap;
  let x = (DESIGN_W - totalW) / 2;
  const y = DESIGN_H - ch - 16;
  for (const p of state.players) {
    playerChip(ctx, view, p, x, y, cw, ch, state, t);
    x += cw + gap;
  }

  // Controls hint, bottom left, fades once the first brawl is done.
  if (ui.mode === 'match' && state.round <= 1) {
    ctx.globalAlpha = 0.65;
    drawText(ctx, 'MOVE', 46, DESIGN_H - 100, { size: 18, color: CREAM, outline: INK, outlineWidth: 3.5 });
    drawText(ctx, 'DASH', 146, DESIGN_H - 100, { size: 18, color: GOLD, outline: INK, outlineWidth: 3.5 });
    ctx.globalAlpha = 1;
  }

  if (ui.muted) {
    drawText(ctx, 'SOUND OFF', DESIGN_W - 46, DESIGN_H - 100, {
      size: 16, color: hexA(CREAM, 0.7), align: 'right', outline: INK, outlineWidth: 3,
    });
  }
}

// ------------------------------------------------------------------ overlays

function scrim(ctx, a = 0.45) {
  ctx.fillStyle = `rgba(32,10,38,${a})`;
  ctx.fillRect(0, 0, DESIGN_W, DESIGN_H);
}

function card(ctx, x, y, w, h, rot = -0.012, fill = CREAM) {
  ctx.save();
  ctx.translate(x + w / 2, y + h / 2);
  ctx.rotate(rot);
  ctx.fillStyle = 'rgba(40,10,35,0.35)';
  rrect(ctx, -w / 2 + 6, -h / 2 + 10, w, h, 22);
  ctx.fill();
  ctx.fillStyle = fill;
  rrect(ctx, -w / 2, -h / 2, w, h, 20);
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 6;
  ctx.stroke();
  ctx.restore();
}

function drawAnnounce(ctx, view, state, t) {
  // A poster card slams down from the top and settles.
  const k = Math.min(1, state.phaseT / 0.35);
  const ease = 1 - Math.pow(1 - k, 3);
  const y = -260 + ease * 280;
  const g = S.GIMMICKS[state.gimmick];
  ctx.save();
  ctx.translate(DESIGN_W / 2, y + 120);
  ctx.rotate(-0.02 + Math.sin(state.phaseT * 1.6) * 0.004);
  const w = 720, h = 190;
  ctx.fillStyle = 'rgba(40,10,35,0.35)';
  rrect(ctx, -w / 2 + 8, -h / 2 + 12, w, h, 24);
  ctx.fill();
  const bg = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
  bg.addColorStop(0, '#fff6e2');
  bg.addColorStop(1, '#ffdfae');
  ctx.fillStyle = bg;
  rrect(ctx, -w / 2, -h / 2, w, h, 22);
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 7;
  ctx.stroke();

  drawText(ctx, `ROUND ${Math.min(state.round, S.ROUNDS)}`, 0, -h / 2 + 22, {
    size: 24, color: hexA(INK, 0.55), align: 'center', tracking: 1.6, wobble: 0.02,
  });
  drawTextFit(ctx, g.name, 0, -h / 2 + 58, w - 70, {
    size: 52, color: CORAL, align: 'center', outline: INK, outlineWidth: 5, tracking: 1.2,
  });
  drawTextFit(ctx, g.line, 0, h / 2 - 58, w - 90, {
    size: 23, color: hexA(INK, 0.8), align: 'center', tracking: 0.5,
  });
  ctx.restore();
  void view; void t;
}

function drawPick(ctx, view, state, t, ui) {
  scrim(ctx, 0.55);
  const cx = DESIGN_W / 2;
  const cy = 434;

  // The diamond: one direction per charm, the same for every player.
  const pos = [
    [cx, cy - 165],
    [cx + 215, cy],
    [cx, cy + 165],
    [cx - 215, cy],
  ];
  const shorts = ['FAST', 'HEAVY', 'BIG SHOVE', 'ONE SAVE'];
  for (let i = 0; i < 4; i++) {
    const [x, y] = pos[i];
    const bob = Math.sin(t * 2 + i) * 4;
    const s = 70;
    ctx.save();
    ctx.translate(x, y + bob);
    if (ui.hoverCharm === i) ctx.scale(1.07, 1.07);
    ctx.fillStyle = 'rgba(255,246,226,0.95)';
    rrect(ctx, -s, -s, s * 2, s * 2, 24);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 5;
    ctx.stroke();
    drawCharmIcon(ctx, i, 0, -30, 56);
    drawText(ctx, S.CHARMS[i].name, 0, s * 0.3, {
      size: 21, color: INK, align: 'center', tracking: 0.5, wobble: 0.02,
    });
    drawText(ctx, shorts[i], 0, s * 0.62, {
      size: 14, color: hexA(INK, 0.6), align: 'center', tracking: 0.3, wobble: 0,
    });
    ctx.restore();

    // A little arrow pointing at the key that picks it.
    ctx.save();
    ctx.globalAlpha = 0.5;
    ctx.fillStyle = CREAM;
    const dirx = i === 0 ? 0 : i === 2 ? 0 : i === 1 ? 1 : -1;
    const diry = i === 0 ? -1 : i === 2 ? 1 : 0;
    const ax = x + dirx * (s + 40);
    const ay = y + diry * (s + 40) + bob;
    ctx.translate(ax, ay);
    ctx.rotate(Math.atan2(diry, dirx) + Math.PI / 2);
    ctx.beginPath();
    ctx.moveTo(0, -12);
    ctx.lineTo(11, 8);
    ctx.lineTo(-11, 8);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Heading, clear of the diamond.
  drawText(ctx, 'PICK IN SECRET', cx, 70, {
    size: 36, color: CREAM, align: 'center', outline: INK, outlineWidth: 6, tracking: 1.2,
  });
  drawText(ctx, 'PRESS A DIRECTION. NOBODY SEES IT UNTIL THE REVEAL.', cx, 122, {
    size: 18, color: hexA(CREAM, 0.85), align: 'center', outline: INK, outlineWidth: 3.5, tracking: 0.4,
  });

  // Clock.
  const left = Math.max(0, S.DUR.pick - state.phaseT);
  const w = 460;
  rrect(ctx, cx - w / 2, 700, w, 22, 11);
  ctx.fillStyle = 'rgba(32,10,38,0.6)';
  ctx.fill();
  ctx.strokeStyle = hexA(CREAM, 0.5);
  ctx.lineWidth = 2;
  ctx.stroke();
  rrect(ctx, cx - w / 2 + 3, 703, (w - 6) * (left / S.DUR.pick), 16, 8);
  ctx.fillStyle = left < 2 ? CORAL : GOLD;
  ctx.fill();

  // Who has chosen: a pip, never the choice.
  for (let i = 0; i < state.players.length; i++) {
    const p = state.players[i];
    const x = cx - 150 + i * 100;
    const y = 782;
    ctx.save();
    ctx.globalAlpha = p.ready ? 1 : 0.45;
    ctx.fillStyle = p.ready ? p.color : 'rgba(255,242,220,0.25)';
    circle(ctx, x, y, 18);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.stroke();
    if (p.ready) {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(x - 7, y);
      ctx.lineTo(x - 1, y + 7);
      ctx.lineTo(x + 8, y - 7);
      ctx.stroke();
    } else {
      drawText(ctx, '?', x, y - 11, { size: 20, color: hexA(CREAM, 0.8), align: 'center', wobble: 0 });
    }
    ctx.restore();
  }
  void view;
}

function drawReveal(ctx, view, state, t) {
  scrim(ctx, 0.35);
  const n = state.players.length;
  const cw = 250, ch = 236, gap = 20;
  const total = n * cw + (n - 1) * gap;
  let x = (DESIGN_W - total) / 2;
  const y = 300;
  for (let i = 0; i < n; i++) {
    const p = state.players[i];
    const delay = i * 0.16;
    const k = Math.max(0, Math.min(1, (state.phaseT - delay) / 0.32));
    const flip = Math.abs(Math.cos(k * Math.PI)) * (1 - k);
    ctx.save();
    ctx.translate(x + cw / 2, y + ch / 2);
    const sc = 0.6 + 0.4 * k;
    ctx.scale(sc, sc * (1 - flip * 0.9));
    ctx.rotate((i - 1.5) * 0.02);
    ctx.globalAlpha = Math.min(1, k * 1.4);
    ctx.fillStyle = 'rgba(255,246,226,0.97)';
    rrect(ctx, -cw / 2, -ch / 2, cw, ch, 24);
    ctx.fill();
    ctx.strokeStyle = p.color;
    ctx.lineWidth = 8;
    ctx.stroke();
    drawCharmIcon(ctx, p.charm, 0, -56, 60);
    drawText(ctx, S.CHARMS[p.charm].name, 0, 24, {
      size: 27, color: INK, align: 'center', tracking: 0.8, wobble: 0.03,
    });
    drawText(ctx, p.name, 0, 72, {
      size: 17, color: hexA(INK, 0.55), align: 'center', tracking: 0.8, wobble: 0,
    });
    ctx.restore();
    x += cw + gap;
  }
  if (state.phaseT > 1.15) {
    const k = Math.min(1, (state.phaseT - 1.15) / 0.2);
    ctx.save();
    ctx.globalAlpha = k;
    drawText(ctx, 'SHOVE!', DESIGN_W / 2, 646, {
      size: 92 * (1 + (1 - k) * 0.4), color: GOLD, align: 'center', outline: INK, outlineWidth: 8, tracking: 2,
    });
    ctx.restore();
  }
  void view; void t;
}

function drawResult(ctx, view, state, t) {
  const w = state.roundWinner;
  const p = w >= 0 ? state.players[w] : null;
  scrim(ctx, 0.4);
  const cw = 940, ch = 260;
  card(ctx, (DESIGN_W - cw) / 2, 296, cw, ch, -0.012);
  const cx = DESIGN_W / 2;
  if (p) {
    drawTextFit(ctx, `${p.name} TAKES IT`, cx, 340, 820, {
      size: 62, color: p.color, align: 'center', outline: INK, outlineWidth: 7, tracking: 1.2,
    });
    rosette(ctx, cx - 60, 452, 30, p.color);
    drawText(ctx, `ROSETTE ${p.rosettes} OF ${S.ROUNDS}`, cx + 10, 438, {
      size: 24, color: hexA(INK, 0.65), align: 'left', tracking: 0.8,
    });
  } else {
    drawText(ctx, 'EVERYBODY FELL', cx, 350, {
      size: 54, color: CORAL, align: 'center', outline: INK, outlineWidth: 6,
    });
    drawText(ctx, 'NOBODY SCORES', cx, 452, {
      size: 26, color: hexA(INK, 0.65), align: 'center', tracking: 0.6,
    });
  }
  void view; void t;
}

function drawOver(ctx, view, state, t, fx) {
  const w = state.matchWinner;
  const p = state.players[w];
  scrim(ctx, 0.52);
  const cw = 900, chh = 470;
  card(ctx, (DESIGN_W - cw) / 2, 196, cw, chh, 0.008);
  const cx = DESIGN_W / 2;
  drawText(ctx, 'THE FAIR HAS A WINNER', cx, 228, {
    size: 30, color: hexA(INK, 0.7), align: 'center', tracking: 1.4,
  });
  drawTextFit(ctx, p.name, cx, 286, 760, {
    size: 92, color: p.color, align: 'center', outline: INK, outlineWidth: 9, tracking: 1.2,
  });
  // Rosettes row.
  for (let i = 0; i < S.ROUNDS; i++) {
    const rx = cx - (S.ROUNDS - 1) * 30 + i * 60;
    ctx.globalAlpha = i < p.rosettes ? 1 : 0.15;
    rosette(ctx, rx, 432, 22, p.color);
  }
  ctx.globalAlpha = 1;
  drawText(ctx, 'PRESS ENTER FOR A REMATCH', cx, 506, {
    size: 24, color: hexA(INK, 0.8), align: 'center', tracking: 0.8,
  });
  drawText(ctx, 'ESC GOES BACK TO THE TITLE', cx, 552, {
    size: 18, color: hexA(INK, 0.5), align: 'center', tracking: 0.6,
  });
  // The rest of the table, called out by name.
  let x = cx - 400;
  for (const q of state.players) {
    if (q.id === p.id) continue;
    ctx.fillStyle = q.color;
    circle(ctx, x + 9, 631, 10);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.stroke();
    drawText(ctx, `${q.name} ${q.rosettes}`, x + 26, 625, {
      size: 18, color: hexA(INK, 0.65), tracking: 0.6,
    });
    x += 230;
  }
  void view; void t; void fx;
}

// ------------------------------------------------------------------ title

export function drawLout(ctx, x, y, r, color, deep, phase, t) {
  const squash = Math.max(0, Math.sin(t * 2.4 + phase)) * 0.5;
  const p = {
    x: 0, y: 0, vx: 0, vy: 0, face: { x: 0.2, y: 0.4 },
    color, deep, charm: Math.floor(phase) % 4, squash: squash * 0.6,
    dashT: 0, stun: 0, flash: 0, hurt: 0, sway: phase,
  };
  ctx.save();
  ctx.translate(x, y);
  cfgShadow(ctx, r);
  drawBody(ctx, p, r, t);
  ctx.restore();
}

function cfgShadow(ctx, r) {
  ctx.fillStyle = 'rgba(60,20,40,0.25)';
  ctx.beginPath();
  ctx.ellipse(0, r * 0.9, r * 0.95, r * 0.32, 0, 0, 6.2832);
  ctx.fill();
}

function drawTitle(ctx, view, state, t, ui, fx) {
  drawSky(ctx, view, t, state);

  const cx = DESIGN_W / 2;
  const bounce = Math.sin(t * 2.2) * 6;

  // Logo: one pass, drawn to fit, with a printed shadow underneath.
  ctx.save();
  ctx.translate(cx, 112 + bounce);
  ctx.rotate(-0.012);
  ctx.globalAlpha = 0.4;
  drawTextFit(ctx, 'HULLABALOO', 0, 10, 960, {
    size: 104, color: '#5f1c47', align: 'center', tracking: 1.8, wobble: 0.05,
  });
  ctx.globalAlpha = 1;
  drawTextFit(ctx, 'HULLABALOO', 0, 0, 960, {
    size: 104, color: GOLD, align: 'center', outline: INK, outlineWidth: 9, tracking: 1.8, wobble: 0.05,
  });
  ctx.restore();

  drawText(ctx, 'FOUR LOUTS. ONE SHRINKING FLOOR. PICK A CHARM AND SHOVE.', cx, 240, {
    size: 21, color: CREAM, align: 'center', outline: INK, outlineWidth: 5, tracking: 0.6,
  });

  // Four louts bouncing on the title.
  const cols = S.SLOTS;
  for (let i = 0; i < 4; i++) {
    const x = cx - 330 + i * 220;
    const y = 384 + Math.sin(t * 2.4 + i * 1.3) * 14;
    drawLout(ctx, x, y, 44, cols[i].color, cols[i].deep, i * 1.7, t);
  }

  // Join panel.
  const pw = 1100, ph = 246;
  const px = (DESIGN_W - pw) / 2;
  const py = 478;
  card(ctx, px, py, pw, ph, 0.006, 'rgba(255,246,226,0.96)');

  const joined = [];
  for (let i = 0; i < 4; i++) if (ui.joined[i]) joined.push(i);
  if (joined.length === 0) {
    drawTextFit(ctx, 'PRESS YOUR DASH KEY TO JOIN', cx, py + 30, pw - 120, {
      size: 32, color: CORAL, align: 'center', outline: INK, outlineWidth: 4, tracking: 0.8,
    });
  } else {
    drawText(ctx, `${joined.length} JOINED - ENTER STARTS`, cx, py + 30, {
      size: 32, color: '#0b6e64', align: 'center', outline: CREAM, outlineWidth: 3, tracking: 0.8,
    });
  }

  // Key map cards.
  const km = [
    ['P1', 'WASD', 'F'],
    ['P2', 'ARROWS', '/'],
    ['P3', 'IJKL', 'U'],
    ['P4', 'NUMPAD', '0'],
  ];
  const cw = 236, chh = 96;
  const startX = px + (pw - (4 * cw + 3 * 14)) / 2;
  for (let i = 0; i < 4; i++) {
    const x = startX + i * (cw + 14);
    const y = py + 76;
    const on = ui.joined[i];
    ctx.save();
    ctx.fillStyle = on ? cols[i].color : 'rgba(43,21,51,0.08)';
    rrect(ctx, x, y, cw, chh, 16);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4;
    ctx.stroke();
    drawText(ctx, km[i][0], x + 18, y + 16, {
      size: 24, color: INK, tracking: 0.6,
    });
    drawText(ctx, km[i][1], x + 18, y + 54, {
      size: 22, color: INK, tracking: 0.3,
    });
    // Dash badge, top right.
    const bw = 104;
    ctx.fillStyle = on ? 'rgba(43,21,51,0.9)' : 'rgba(43,21,51,0.55)';
    rrect(ctx, x + cw - bw - 12, y + 12, bw, 30, 9);
    ctx.fill();
    drawText(ctx, `DASH ${km[i][2]}`, x + cw - bw / 2 - 12, y + 22, {
      size: 16, color: CREAM, align: 'center', tracking: 0.2,
    });
    if (on) {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x + cw - 74, y + 72);
      ctx.lineTo(x + cw - 58, y + 82);
      ctx.lineTo(x + cw - 30, y + 54);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Difficulty and the notes.
  const dy = py + ph + 30;
  drawText(ctx, 'BOTS', 216, dy, { size: 22, color: CREAM, outline: INK, outlineWidth: 4, tracking: 0.8 });
  const opts = ['CHILL', 'FAIR', 'FIERCE'];
  for (let i = 0; i < 3; i++) {
    const x = 316 + i * 150;
    const on = ui.difficulty === opts[i].toLowerCase();
    ctx.save();
    ctx.fillStyle = on ? GOLD : 'rgba(43,21,51,0.5)';
    rrect(ctx, x, dy - 10, 132, 42, 12);
    ctx.fill();
    ctx.strokeStyle = on ? INK : 'rgba(255,242,220,0.35)';
    ctx.lineWidth = 3;
    ctx.stroke();
    drawText(ctx, opts[i], x + 66, dy + 1, {
      size: 22, color: on ? INK : hexA(CREAM, 0.75), align: 'center', tracking: 0.4,
    });
    ctx.restore();
  }
  drawText(ctx, 'D CYCLES', 772, dy + 1, { size: 18, color: hexA(CREAM, 0.7), outline: INK, outlineWidth: 3 });
  drawText(ctx, 'H HOW TO PLAY', 1090, dy + 1, { size: 18, color: hexA(CREAM, 0.7), outline: INK, outlineWidth: 3 });
  drawText(ctx, 'TAP TO PLAY', DESIGN_W - 90, dy + 1, {
    size: 18, color: hexA(CREAM, 0.7), align: 'right', outline: INK, outlineWidth: 3,
  });
  void fx;
}

// ------------------------------------------------------------------ master

export function draw(ctx, view, state, fx, ui, t) {
  ctx.save();
  resetCamera(ctx, view);
  if (ui.mode === 'title') {
    drawTitle(ctx, view, state, t, ui, fx);
    if (view.w < view.h * 0.92) {
      drawText(ctx, 'TURN THE PHONE SIDEWAYS', DESIGN_W / 2, 830, {
        size: 26, color: GOLD, align: 'center', outline: INK, outlineWidth: 5, tracking: 0.8,
      });
    }
    ctx.restore();
    return;
  }

  // Camera shake.
  const sh = state.shake;
  const sx = sh > 0 ? (Math.sin(t * 61) + Math.sin(t * 43.3)) * 5 * sh : 0;
  const sy = sh > 0 ? (Math.cos(t * 57) + Math.sin(t * 39.7)) * 5 * sh : 0;

  applyCamera(ctx, view, sx, sy);
  drawSky(ctx, view, t, state);
  drawArena(ctx, view, state, t, fx);

  // Bodies sorted so lower ones overlap higher ones.
  const order = state.players.slice().sort((a, b) => {
    const aa = a.out ? -1e6 : a.y;
    const bb = b.out ? -1e6 : b.y;
    return aa - bb;
  });
  // Ghosts first (they hover behind the ring).
  for (const p of order) if (p.out) drawGhost(ctx, view, p, t);
  for (const p of order) if (!p.out) drawPlayer(ctx, view, p, t, state);

  // FX in design space.
  for (const part of fx.parts) {
    if (part.screen) {
      const [px, py] = part.screen;
      ctx.globalAlpha = Math.min(1, part.life / (part.max * 0.5));
      ctx.save();
      ctx.translate(px + (part.x), py + (part.y));
      ctx.rotate(part.rot);
      ctx.fillStyle = part.color;
      ctx.fillRect(-part.size / 2, -part.size / 2, part.size, part.size * 0.8);
      ctx.restore();
      ctx.globalAlpha = 1;
    }
  }
  // World particles are drawn by the caller's fx module in world space; we place them
  // here so everything shares one camera transform.
  ctx.save();
  const P = view.proj;
  for (const part of fx.parts) {
    if (part.screen) continue;
    const a = Math.min(1, part.life / (part.max * 0.5));
    const [px, py] = P(part.x, part.y);
    ctx.globalAlpha = a;
    if (part.kind === 'confetti') {
      const w = part.size, h = part.size * Math.abs(Math.cos(part.flip)) * 0.9 + 1.5;
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(part.rot);
      ctx.fillStyle = part.color;
      ctx.fillRect(-w / 2, -h / 2, w, h);
      ctx.restore();
    } else if (part.kind === 'debris') {
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(part.rot);
      ctx.fillStyle = part.color;
      ctx.fillRect(-part.size / 2, -part.size / 2, part.size, part.size * 0.8);
      ctx.restore();
    } else if (part.kind === 'spark') {
      ctx.fillStyle = part.color;
      circle(ctx, px, py, part.size * a);
      ctx.fill();
    } else {
      ctx.fillStyle = part.color;
      ctx.globalAlpha = a * 0.45;
      circle(ctx, px, py, part.size * (1.5 - a * 0.5));
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
  ctx.restore();

  drawPopupText(ctx, view, fx, t);

  // Overlays sit on the unshaken camera so type stays calm.
  resetCamera(ctx, view);
  if (state.phase === S.PHASE.ANNOUNCE) drawAnnounce(ctx, view, state, t);
  else if (state.phase === S.PHASE.PICK) drawPick(ctx, view, state, t, ui);
  else if (state.phase === S.PHASE.REVEAL) drawReveal(ctx, view, state, t);
  else if (state.phase === S.PHASE.RESULT) drawResult(ctx, view, state, t);
  else if (state.phase === S.PHASE.OVER) drawOver(ctx, view, state, t, fx);

  // Confetti in front of the result card.
  ctx.save();
  for (const part of fx.parts) {
    if (part.kind !== 'confetti' || !part.front) continue;
    const a = Math.min(1, part.life / (part.max * 0.5));
    const [px, py] = view.proj(part.x, part.y);
    ctx.globalAlpha = a;
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(part.rot);
    ctx.fillStyle = part.color;
    ctx.fillRect(-part.size / 2, -(part.size * Math.abs(Math.cos(part.flip)) * 0.9 + 1.5) / 2, part.size, part.size * Math.abs(Math.cos(part.flip)) * 0.9 + 1.5);
    ctx.restore();
  }
  ctx.globalAlpha = 1;
  ctx.restore();

  drawHud(ctx, view, state, t, ui);
  if (ui.showHelp) drawHelp(ctx, t);
  drawTouch(ctx, view, ui, state.phase);

  ctx.restore();
}

function drawPopupText(ctx, view, fx, t) {
  for (const q of fx.pops) {
    const a = Math.min(1, q.life / (q.max * 0.55));
    const [px, py] = view.proj(q.x, q.y);
    ctx.globalAlpha = a;
    const scale = 1 + (1 - Math.min(1, q.life / q.max)) * 0.15;
    ctx.save();
    ctx.translate(px, py);
    ctx.scale(scale, scale);
    drawText(ctx, q.text, 0, 0, {
      size: q.size, color: q.color, align: 'center', outline: INK, outlineWidth: 4, wobble: 0.04,
    });
    ctx.restore();
  }
  ctx.globalAlpha = 1;
  void t;
}

export function drawOverlayHelp(ctx, t) {
  drawHelp(ctx, t);
}

function drawHelp(ctx, t) {
  scrim(ctx, 0.78);
  const w = 1000, h = 590;
  card(ctx, (DESIGN_W - w) / 2, (DESIGN_H - h) / 2, w, h, -0.006);
  const x = (DESIGN_W - w) / 2, y = (DESIGN_H - h) / 2;
  drawText(ctx, 'HOW TO PLAY', DESIGN_W / 2, y + 26, {
    size: 42, color: CORAL, align: 'center', outline: INK, outlineWidth: 6, tracking: 1.2,
  });
  const lines = [
    'EACH ROUND YOU PICK A CHARM IN SECRET, AND EVERYBODY SEES IT AT ONCE.',
    'SHOVE THE OTHERS OFF THE FLOOR. THE LAST LOUT STANDING TAKES THE ROSETTE.',
    'THE FLOOR SHRINKS ALL ROUND. WHEN THE CLOCK RUNS OUT IT COLLAPSES FAST.',
    'IF YOU FALL YOU GET ONE TOMATO TO HURL AT WHOEVER IS STILL STANDING.',
    'MOST ROSETTES OVER FIVE ROUNDS WINS THE MATCH.',
  ];
  lines.forEach((ln, i) => {
    drawText(ctx, ln, x + 54, y + 96 + i * 32, { size: 17, color: hexA(INK, 0.9), tracking: 0.2 });
  });

  drawText(ctx, 'THE FOUR CHARMS', x + 54, y + 292, { size: 20, color: hexA(INK, 0.55), tracking: 1 });
  for (let i = 0; i < 4; i++) {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const ex = x + 70 + col * 470;
    const ey = y + 336 + row * 96;
    drawCharmIcon(ctx, i, ex + 26, ey + 16, 38);
    drawText(ctx, S.CHARMS[i].name, ex + 76, ey, { size: 22, color: INK, tracking: 0.6 });
    drawTextFit(ctx, S.CHARMS[i].line, ex + 76, ey + 30, 350, {
      size: 16, color: hexA(INK, 0.65), tracking: 0.2,
    });
  }

  drawText(ctx, 'H OR ESC CLOSES THIS', DESIGN_W / 2, y + 524, {
    size: 18, color: hexA(INK, 0.5), align: 'center', tracking: 0.6,
  });
  void t;
}

function drawTouch(ctx, view, ui, phase) {
  if (ui.mode !== 'match' || !ui.touch) return;
  if (ui.showHelp) return;
  // Only while bodies can move; the pick screen owns the screen otherwise.
  if (phase !== 'brawl' && phase !== 'reveal') return;
  const bx = ui.stickOrigin ? ui.stickOrigin.x : 190;
  const by = ui.stickOrigin ? ui.stickOrigin.y : 700;
  // Stick.
  ctx.save();
  ctx.globalAlpha = ui.stick ? 0.4 : 0.22;
  ctx.strokeStyle = CREAM;
  ctx.lineWidth = 3;
  circle(ctx, bx, by, 66);
  ctx.stroke();
  const kx = bx + (ui.stick ? ui.stick.x : 0) * 44;
  const ky = by + (ui.stick ? ui.stick.y : 0) * 44;
  ctx.globalAlpha = 0.55;
  ctx.fillStyle = CREAM;
  circle(ctx, kx, ky, 30);
  ctx.fill();
  // Dash.
  ctx.globalAlpha = 0.4;
  ctx.fillStyle = CORAL;
  circle(ctx, 1400, 700, 62);
  ctx.fill();
  ctx.globalAlpha = 0.8;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4;
  ctx.stroke();
  drawText(ctx, 'SHOVE', 1400, 688, {
    size: 20, color: CREAM, align: 'center', tracking: 0.4,
  });
  ctx.restore();
  void view;
}
