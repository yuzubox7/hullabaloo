// HULLABALOO — cosmetic particles and screen-space popups.
// Nothing here feeds the simulation; main.js turns sim events into this.

const PALETTE = ['#ff6b57', '#2ec4b6', '#ffc94a', '#a06cd5', '#fff2dc', '#ff8fa3'];

export function createFx() {
  return { parts: [], pops: [], t: 0, lastR: 0, seed: 12345 };
}

function rnd(fx) {
  fx.seed = (fx.seed * 1664525 + 1013904223) >>> 0;
  return fx.seed / 4294967296;
}

export function addParts(fx, n, fn) {
  for (let i = 0; i < n; i++) {
    if (fx.parts.length > 900) break;
    fx.parts.push(fn(i, rnd));
  }
}

export function puff(fx, x, y, n = 8, color = '#ffe9c9', speed = 120) {
  addParts(fx, n, () => {
    const a = rnd(fx) * Math.PI * 2;
    const s = speed * (0.3 + rnd(fx));
    return {
      kind: 'dust', x, y,
      vx: Math.cos(a) * s, vy: Math.sin(a) * s,
      life: 0.45 + rnd(fx) * 0.3, max: 0.75, size: 5 + rnd(fx) * 7, color,
      drag: 4, grav: 0, rot: 0, vr: 0,
    };
  });
}

export function burst(fx, x, y, n = 10, color = '#fff2dc', speed = 340) {
  addParts(fx, n, () => {
    const a = rnd(fx) * Math.PI * 2;
    const s = speed * (0.35 + rnd(fx));
    return {
      kind: 'spark', x, y,
      vx: Math.cos(a) * s, vy: Math.sin(a) * s,
      life: 0.25 + rnd(fx) * 0.25, max: 0.5, size: 3 + rnd(fx) * 5, color,
      drag: 5, grav: 0, rot: 0, vr: 0,
    };
  });
}

export function confetti(fx, cx, cy, spread, n = 40) {
  addParts(fx, n, () => ({
    kind: 'confetti',
    x: cx + (rnd(fx) - 0.5) * spread,
    y: cy + (rnd(fx) - 0.5) * spread * 0.3,
    vx: (rnd(fx) - 0.5) * 420,
    vy: -260 - rnd(fx) * 380,
    life: 2.6 + rnd(fx) * 1.8, max: 4.4,
    size: 5 + rnd(fx) * 7,
    color: PALETTE[Math.floor(rnd(fx) * PALETTE.length)],
    drag: 0.7, grav: 520, rot: rnd(fx) * 6.28, vr: (rnd(fx) - 0.5) * 14,
    flip: rnd(fx) * 6.28,
  }));
}

export function debris(fx, x, y, color) {
  return {
    kind: 'debris', x, y,
    vx: (rnd(fx) - 0.5) * 70, vy: 10 + rnd(fx) * 40,
    life: 1.1 + rnd(fx) * 0.8, max: 1.9,
    size: 3 + rnd(fx) * 6, color,
    drag: 0.4, grav: 700, rot: rnd(fx) * 6.28, vr: (rnd(fx) - 0.5) * 9,
  };
}

export function pop(fx, x, y, text, color = '#fff2dc', size = 26) {
  fx.pops.push({ x, y, text, color, size, life: 1.1, max: 1.1, vy: -70 });
}

export function updateFx(fx, dt) {
  fx.t += dt;
  const ps = fx.parts;
  for (let i = ps.length - 1; i >= 0; i--) {
    const p = ps[i];
    p.life -= dt;
    if (p.life <= 0) { ps.splice(i, 1); continue; }
    const d = Math.exp(-p.drag * dt);
    p.vx *= d; p.vy *= d;
    p.vy += p.grav * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.rot += p.vr * dt;
    if (p.flip !== undefined) p.flip += dt * 7;
  }
  for (let i = fx.pops.length - 1; i >= 0; i--) {
    const q = fx.pops[i];
    q.life -= dt;
    q.y += q.vy * dt;
    q.vy *= Math.exp(-2.2 * dt);
    if (q.life <= 0) fx.pops.splice(i, 1);
  }
}

export function drawFx(ctx, fx, view, layer = 'world') {
  const P = view.proj;
  for (const p of fx.parts) {
    const a = Math.min(1, p.life / (p.max * 0.5));
    const [sx, sy] = P(p.x, p.y);
    ctx.globalAlpha = a;
    if (p.kind === 'confetti') {
      const w = p.size, h = p.size * Math.abs(Math.cos(p.flip)) * 0.9 + 1.5;
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      ctx.fillRect(-w / 2, -h / 2, w, h);
      ctx.restore();
    } else if (p.kind === 'debris') {
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.8);
      ctx.restore();
    } else if (p.kind === 'spark') {
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(sx, sy, p.size * a, 0, 6.2832);
      ctx.fill();
    } else {
      ctx.fillStyle = p.color;
      ctx.globalAlpha = a * 0.5;
      ctx.beginPath();
      ctx.arc(sx, sy, p.size * (1.6 - a * 0.6), 0, 6.2832);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
  void layer;
}

export function drawPops(ctx, fx, view, drawText) {
  for (const q of fx.pops) {
    const a = Math.min(1, q.life / (q.max * 0.55));
    const [sx, sy] = view.proj(q.x, q.y);
    ctx.globalAlpha = a;
    drawText(ctx, q.text, sx, sy, {
      size: q.size * view.s, color: q.color, align: 'center', outline: '#2b1533', wobble: 0,
    });
  }
  ctx.globalAlpha = 1;
}
