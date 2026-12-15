// HULLABALOO — simulation core.
//
// Pure, deterministic, DOM-free. Everything the game decides lives here so the same
// code runs in the browser, in Node tests, and in the headless screenshot tool.
//
// World units: the arena is a circle of radius R0 around the origin. One player is PR.
// Time is seconds. All randomness comes from a seeded generator carried on the state.

export const R0 = 420;        // arena radius at the start of a round
export const PR = 38;         // player body radius
export const ROUNDS = 5;      // rounds in a match
export const BRAWL_MAX = 21;  // seconds before the floor gives up and collapses fast
export const HARD_MAX = 40;   // absolute cap; the ring is a speck long before this

export const PHASE = {
  LOBBY: 'lobby',
  ANNOUNCE: 'announce',
  PICK: 'pick',
  REVEAL: 'reveal',
  BRAWL: 'brawl',
  RESULT: 'result',
  OVER: 'over',
};

export const DUR = {
  announce: 2.2,
  pick: 5.5,
  reveal: 1.7,
  result: 2.5,
};

// ---------------------------------------------------------------- helpers

export function mulberry32(a) {
  a = a >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), 1 | t);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const dist = (x, y) => Math.hypot(x, y);

// ---------------------------------------------------------------- content

export const SLOTS = [
  { name: 'RUBY', color: '#ff6b57', deep: '#a92f22', keys: 'WASD', dash: 'F' },
  { name: 'MINT', color: '#2ec4b6', deep: '#0c6f66', keys: 'ARROWS', dash: '/' },
  { name: 'SUN', color: '#ffc94a', deep: '#9c6a06', keys: 'IJKL', dash: 'U' },
  { name: 'PLUM', color: '#a06cd5', deep: '#5a2f8c', keys: 'NUMPAD', dash: '0' },
];

// Charms are picked in secret at the start of every round and revealed together.
// Directions map onto the diamond on screen: 0 up, 1 right, 2 down, 3 left.
export const CHARMS = [
  {
    key: 'plume', name: 'PLUME',
    line: 'Light, quick, and easy to throw.',
    mass: 0.62, speed: 1.34, dashCd: 0.55, dashMul: 1.0, dashPush: 1.0, knockTake: 1.32,
    saves: 0, botBias: 0.9,
  },
  {
    key: 'anvil', name: 'ANVIL',
    line: 'Slow. Impossible to move. Mostly.',
    mass: 1.78, speed: 0.84, dashCd: 1.15, dashMul: 1.0, dashPush: 1.05, knockTake: 0.5,
    saves: 0, botBias: 0.85,
  },
  {
    key: 'hornet', name: 'HORNET',
    line: 'The dash lands like a dropped piano.',
    mass: 0.96, speed: 1.0, dashCd: 0.95, dashMul: 1.9, dashPush: 1.0, knockTake: 1.02,
    saves: 0, botBias: 1.15,
  },
  {
    key: 'cork', name: 'CORK',
    line: 'The floor spits you back. Once.',
    mass: 1.1, speed: 1.02, dashCd: 1.25, dashMul: 0.9, dashPush: 0.95, knockTake: 0.78,
    saves: 1, botBias: 0.7,
  },
];

export const GIMMICKS = [
  { key: 'calm', name: 'CALM AFTERNOON', line: 'No tricks. Just the floor.', botPref: [0, 0, 0, 0] },
  { key: 'grease', name: 'GREASED FLOOR', line: 'Nobody stops. Ever.', botPref: [-0.2, 0.6, 0.2, 0.4] },
  { key: 'bounce', name: 'BOUNCY CASTLE', line: 'Everything hits twice as hard.', botPref: [-0.6, 0.7, 0.2, 0.1] },
  { key: 'spin', name: 'THE CALLIOPE SPINS', line: 'The floor turns under your feet.', botPref: [0.7, -0.5, 0.1, 0.2] },
  { key: 'hungry', name: 'THE FLOOR IS HUNGRY', line: 'It eats the edge twice as fast.', botPref: [0.8, -0.7, 0.4, 0.1] },
  { key: 'gust', name: 'GUSTY AFTERNOON', line: 'The wind picks a side. Often.', botPref: [0.3, 0.2, -0.2, 0.3] },
];

export const DIFFICULTY = {
  chill: { think: 0.24, aim: 0.5, aggr: 0.55, dash: 0.45, label: 'CHILL' },
  fair: { think: 0.14, aim: 0.24, aggr: 0.85, dash: 0.78, label: 'FAIR' },
  fierce: { think: 0.07, aim: 0.09, aggr: 1.0, dash: 0.95, label: 'FIERCE' },
};

// ---------------------------------------------------------------- tuning

const ACCEL = 2250;
const FRICTION = 7.6;
const SLICK = 2.1;
const DASH_TIME = 0.22;
const DASH_V = 880;
const MAXV = 2400;
const SHOVE = 1200;
const REST = 0.55;
const BOUNCE_REST = 1.35;
const STUN_TIME = 0.22;
const HITSTOP = 0.05;

// ---------------------------------------------------------------- state

export function makeInput() {
  return { mx: 0, my: 0, dash: false, aimx: 0, aimy: 0, toss: false, pick: -1 };
}

function blankPlayer(i) {
  return {
    id: i,
    name: SLOTS[i].name,
    color: SLOTS[i].color,
    deep: SLOTS[i].deep,
    human: false,
    x: 0, y: 0, vx: 0, vy: 0,
    face: { x: 0, y: 1 },
    charm: 0,
    pick: -1,
    ready: false,
    dashT: 0,
    dashCd: 0,
    stun: 0,
    flash: 0,
    squash: 0,
    spin: 0,
    falling: false,
    fallT: 0,
    out: false,
    cork: false,
    tomato: 0,
    rx: 0, ry: 0,
    rosettes: 0,
    shoves: 0,
    lastHitBy: -1,
    hurt: 0,
    bot: null,
    sway: Math.random(),
  };
}

export function createMatch(opts = {}) {
  const seed = (opts.seed ?? Date.now()) >>> 0;
  const humans = opts.humans ?? 1;
  const humanSlots = opts.humanSlots || [0, 1, 2, 3].map((i) => i < humans);
  const difficulty = opts.difficulty ?? 'fair';
  const rng = mulberry32(seed);

  const players = [];
  for (let i = 0; i < 4; i++) {
    const p = blankPlayer(i);
    p.human = !!humanSlots[i];
    if (!p.human) {
      p.bot = {
        thinkT: rng() * 0.2,
        mx: 0, my: 0, wantDash: 0,
        target: -1,
        pickAt: 0,
        mood: 0.7 + rng() * 0.6,
        urge: 0,
      };
    }
    p.sway = rng();
    players.push(p);
  }

  const state = {
    seed,
    rng,
    difficulty,    players,
    inputs: players.map(() => makeInput()),
    phase: PHASE.LOBBY,
    phaseT: 0,
    t: 0,
    round: 0,
    gimmick: 0,
    radius: R0,
    brawlT: 0,
    sudden: false,
    hitstop: 0,
    shake: 0,
    gust: null,
    gustT: 0,
    spinA: 0,
    events: [],
    roundWinner: -1,
    matchWinner: -1,
    lastGimmick: -1,
    crowd: 0,
    totalTime: 0,
  };
  return state;
}

export function enter(state, phase) {
  state.phase = phase;
  state.phaseT = 0;
}

function emit(state, type, data) {
  state.events.push({ type, t: state.t, ...data });
}

// ---------------------------------------------------------------- rounds

export function startRound(state) {
  state.round += 1;
  state.brawlT = 0;
  state.sudden = false;
  state.radius = R0;
  state.roundWinner = -1;
  state.hitstop = 0;
  state.gust = null;
  state.gustT = 2.4;
  state.spinA = 0;

  // Round one always opens calm so a new table learns the floor before the tricks.
  if (state.round === 1) {
    state.gimmick = 0;
  } else {
    let g = 0;
    for (let i = 0; i < 8; i++) {
      g = Math.floor(state.rng() * GIMMICKS.length);
      if (g !== state.lastGimmick) break;
    }
    state.gimmick = g;
  }
  state.lastGimmick = state.gimmick;

  const n = state.players.length;
  const base = state.rng() * Math.PI * 2;
  for (let i = 0; i < n; i++) {
    const p = state.players[i];
    const a = base + (i / n) * Math.PI * 2;
    p.x = Math.cos(a) * R0 * 0.56;
    p.y = Math.sin(a) * R0 * 0.56;
    p.vx = 0; p.vy = 0;
    p.face = { x: -Math.cos(a), y: -Math.sin(a) };
    p.charm = 0;
    p.pick = -1;
    p.ready = false;
    p.dashT = 0; p.dashCd = 0;
    p.stun = 0; p.flash = 0; p.squash = 0; p.spin = 0;
    p.falling = false; p.fallT = 0; p.out = false; p.cork = false;
    p.tomato = 0;
    p.rx = 0; p.ry = 0;
    p.shoves = 0;
    p.lastHitBy = -1;
    p.hurt = 0;
    if (p.bot) {
      p.bot.target = -1;
      p.bot.pickAt = 1.1 + p.bot.mood * 2.2;
      p.bot.thinkT = 0;
      p.bot.urge = 0;
    }
  }
  enter(state, PHASE.ANNOUNCE);
  emit(state, 'round', { round: state.round, gimmick: state.gimmick });
}

function endRound(state, winner) {
  state.roundWinner = winner;
  if (winner >= 0) {
    state.players[winner].rosettes += 1;
    emit(state, 'rosette', { id: winner });
  }
  emit(state, 'roundend', { winner });
  enter(state, PHASE.RESULT);
}

function endMatch(state) {
  let best = -1, bestWins = -1, tie = false;
  for (const p of state.players) {
    if (p.rosettes > bestWins) { bestWins = p.rosettes; best = p.id; tie = false; }
    else if (p.rosettes === bestWins) tie = true;
  }
  // A tied match plays one more round until somebody is ahead.
  if (tie && state.round < ROUNDS + 3) {
    emit(state, 'tiebreak', {});
    startRound(state);
    return;
  }
  state.matchWinner = best;
  enter(state, PHASE.OVER);
  emit(state, 'matchend', { winner: best });
}

// ---------------------------------------------------------------- picks

function charmScoreForBot(state, p, c) {
  const g = GIMMICKS[state.gimmick];
  let s = CHARMS[c].botBias + (g.botPref[c] || 0);
  s += (p.bot.mood - 1) * 0.3 * (c === 2 ? 1 : 0);
  // The bot remembers what threw it out last round and leans away from it.
  if (p.lastHitBy >= 0) {
    const killer = state.players[p.lastHitBy];
    if (killer && killer.charm === 2) s += c === 1 ? 0.35 : 0;      // anvil walls a hornet
    if (killer && killer.charm === 0) s += c === 2 ? 0.3 : 0;       // hornet catches a plume
  }
  return s + state.rng() * 0.55;
}

function botPick(state, p) {
  let best = 0, bestS = -1e9;
  for (let c = 0; c < CHARMS.length; c++) {
    const s = charmScoreForBot(state, p, c);
    if (s > bestS) { bestS = s; best = c; }
  }
  p.pick = best;
  p.ready = true;
  emit(state, 'lock', { id: p.id, bot: true });
}

// ---------------------------------------------------------------- input

// ---------------------------------------------------------------- bots

function nearestRival(state, p) {
  let best = -1, bd = 1e9;
  for (const q of state.players) {
    if (q.id === p.id || q.out || q.falling) continue;
    const d = dist(q.x - p.x, q.y - p.y);
    if (d < bd) { bd = d; best = q.id; }
  }
  return best;
}

function thinkBot(state, p, dt) {
  const b = p.bot;
  const cfg = DIFFICULTY[state.difficulty] || DIFFICULTY.fair;

  if (p.out) {
    // Ghosts lob one tomato. Aim it at the thickest crowd.
    if (p.tomato > 0) {
      let tx = 0, ty = 0, n = 0;
      for (const q of state.players) {
        if (q.out || q.falling) continue;
        tx += q.x; ty += q.y; n++;
      }
      if (n) { tx /= n; ty /= n; }
      const dx = tx - p.rx, dy = ty - p.ry;
      const d = Math.hypot(dx, dy) || 1;
      b.mx = dx / d; b.my = dy / d;
      if (d < 60 && p.rx * p.rx + p.ry * p.ry < state.radius * state.radius) {
        state.inputs[p.id].toss = true;
      }
    } else { b.mx = 0; b.my = 0; }
    return;
  }
  if (p.falling) { b.mx = 0; b.my = 0; return; }

  b.thinkT -= dt;
  if (b.thinkT <= 0) {
    b.thinkT = cfg.think * (0.75 + state.rng() * 0.5);

    const t = nearestRival(state, p);
    b.target = t;
    const my = dist(p.x, p.y);
    const safe = state.radius * 0.55;

    if (t < 0) { b.mx = 0; b.my = 0; return; }
    const q = state.players[t];
    const dx = q.x - p.x, dy = q.y - p.y;
    const d = Math.hypot(dx, dy) || 1;

    let dxn, dyn;
    if (my > safe) {
      // Getting close to the void outranks everything else.
      dxn = -p.x / my; dyn = -p.y / my;
    } else {
      // Stand between the ring's centre and the rival, so a dash sends them out.
      const qd = dist(q.x, q.y) || 1;
      const gx = q.x - (q.x / qd) * (PR * 2.1);
      const gy = q.y - (q.y / qd) * (PR * 2.1);
      const ax = gx - p.x, ay = gy - p.y;
      const ad = Math.hypot(ax, ay) || 1;
      // Close enough to line up? Then charge straight in.
      if (ad < 46) { dxn = dx / d; dyn = dy / d; }
      else { dxn = ax / ad; dyn = ay / ad; }
    }

    // Aim error: the lower the difficulty, the wider the miss.
    const err = (state.rng() * 2 - 1) * cfg.aim;
    const ca = Math.cos(err), sa = Math.sin(err);
    const rx = dxn * ca - dyn * sa;
    const ry = dxn * sa + dyn * ca;
    b.mx = rx; b.my = ry;

    // Dash when a rival is in reach, roughly ahead, and the rim is not behind us.
    b.wantDash = 0;
    if (p.dashCd <= 0 && d < 235 && state.rng() < cfg.dash * state.rng() * 1.35 + 0.12) {
      const facing = (dx / d) * b.mx + (dy / d) * b.my;
      const outward = (p.x / (my || 1)) * b.mx + (p.y / (my || 1)) * b.my;
      const rimRisk = my > state.radius * 0.66 && outward > 0.25;
      if (facing > 0.55 && !rimRisk) b.wantDash = 1;
    }
    b.urge = b.wantDash ? 0.14 : 0;
  }

  if (b.urge > 0) b.urge -= dt;
}

function writeBotInput(state, p) {
  const inp = state.inputs[p.id];
  if (p.out) {
    inp.mx = p.bot.mx; inp.my = p.bot.my;
    if (p.tomato > 0 && inp.toss === false && p.bot.mx !== 0) {
      // toss is set by thinkBot for ghosts; leave it
    }
    return;
  }
  inp.mx = p.bot ? p.bot.mx : 0;
  inp.my = p.bot ? p.bot.my : 0;
  inp.dash = !!(p.bot && p.bot.urge > 0);
}

// ---------------------------------------------------------------- physics

function applyMotion(state, p, inp, dt) {
  if (p.out || p.falling) return;
  const c = CHARMS[p.charm];
  const g = GIMMICKS[state.gimmick].key;

  let mx = inp.mx || 0, my = inp.my || 0;
  const m = Math.hypot(mx, my);
  if (m > 1) { mx /= m; my /= m; }

  p.stun = Math.max(0, p.stun - dt);
  const canSteer = p.stun <= 0 && p.dashT <= 0;

  if (m > 0.08) {
    p.face.x = mx / (m || 1);
    p.face.y = my / (m || 1);
  }

  if (canSteer && m > 0.05) {
    p.vx += mx * ACCEL * c.speed * dt;
    p.vy += my * ACCEL * c.speed * dt;
  }

  // Dash: a burst along the input, or straight ahead when the stick is neutral.
  if (inp.dash && p.dashCd <= 0 && p.stun <= 0 && p.dashT <= 0) {
    let dxf = p.face.x, dyf = p.face.y;
    if (m > 0.2) { dxf = mx; dyf = my; }
    const dl = Math.hypot(dxf, dyf) || 1;
    dxf /= dl; dyf /= dl;
    const power = DASH_V * c.dashMul * (g === 'grease' ? 1.1 : 1);
    p.vx += dxf * power;
    p.vy += dyf * power;
    p.dashT = DASH_TIME;
    p.dashCd = c.dashCd * (g === 'grease' ? 0.75 : 1);
    p.squash = 1;
    p.face = { x: dxf, y: dyf };
    emit(state, 'dash', { id: p.id, x: p.x, y: p.y });
  }
  if (p.dashT > 0) p.dashT -= dt;
  p.dashCd = Math.max(0, p.dashCd - dt);

  // Friction. Dashing keeps momentum; grease removes almost all grip.
  let k = g === 'grease' ? SLICK : FRICTION;
  if (p.dashT > 0) k = Math.min(k, 2.6);
  const damp = Math.exp(-k * dt);
  p.vx *= damp; p.vy *= damp;

  // Gimmick forces.
  if (g === 'spin') {
    const w = 0.62;
    p.vx += -p.y * w * dt * 6.0;
    p.vy += p.x * w * dt * 6.0;
  }
  if (g === 'gust' && state.gust && state.gust.t > 0) {
    const gl = Math.hypot(state.gust.x, state.gust.y) || 1;
    p.vx += (state.gust.x / gl) * 1500 * dt;
    p.vy += (state.gust.y / gl) * 1500 * dt;
  }

  // Speed ceiling.
  const sp = Math.hypot(p.vx, p.vy);
  const cap = MAXV * (0.9 + c.speed * 0.2);
  if (sp > cap) { p.vx = (p.vx / sp) * cap; p.vy = (p.vy / sp) * cap; }

  p.x += p.vx * dt;
  p.y += p.vy * dt;

  // Soft steering limit: fast bodies cannot turn as tightly as slow ones.
  const maxWalk = 560 * c.speed;
  const sp2 = Math.hypot(p.vx, p.vy);
  if (sp2 > maxWalk && p.dashT <= 0 && m > 0.05) {
    const over = 1 - (sp2 - maxWalk) / (MAXV - maxWalk) * 0.9 * dt * 6;
    p.vx *= clamp(over, 0.9, 1);
    p.vy *= clamp(over, 0.9, 1);
  }

  p.flash = Math.max(0, p.flash - dt * 4);
  p.squash = Math.max(0, p.squash - dt * 5);
  p.hurt = Math.max(0, p.hurt - dt * 3);
  p.spin += (sp2 / 900) * dt * 4;
}

function shove(state, a, b, nx, ny, over) {
  const ca = CHARMS[a.charm], cb = CHARMS[b.charm];
  const ma = ca.mass, mb = cb.mass;

  // Positional correction weighted by mass so the light one gives way.
  const wa = 1 / ma, wb = 1 / mb, ws = wa + wb;
  a.x -= nx * over * (wa / ws);
  a.y -= ny * over * (wa / ws);
  b.x += nx * over * (wb / ws);
  b.y += ny * over * (wb / ws);

  const rvx = b.vx - a.vx, rvy = b.vy - a.vy;
  const rv = rvx * nx + rvy * ny;
  const g = GIMMICKS[state.gimmick].key;
  const rest = g === 'bounce' ? BOUNCE_REST : REST;
  if (rv < 0) {
    const j = (-(1 + rest) * rv) / ws;
    a.vx -= nx * j * wa; a.vy -= ny * j * wa;
    b.vx += nx * j * wb; b.vy += ny * j * wb;
  }

  // A dashing body lands a shove. Both dashing is a clash.
  const ad = a.dashT > 0 && !a.out, bd = b.dashT > 0 && !b.out;
  if (!ad && !bd) return;

  let src = null, tgt = null, sgn = 1;
  if (ad && bd) {
    // Clash: both go flying apart, the heavier one keeps more of its footing.
    src = a; tgt = b; sgn = 1;
    const pa = SHOVE * 0.8 * ca.dashMul * ca.dashPush * cb.knockTake * Math.sqrt(ma / mb);
    const pb = SHOVE * 0.8 * cb.dashMul * cb.dashPush * ca.knockTake * Math.sqrt(mb / ma);
    a.vx -= nx * pb * 0.6; a.vy -= ny * pb * 0.6;
    b.vx += nx * pa * 0.6; b.vy += ny * pa * 0.6;
    a.flash = 0.6; b.flash = 0.6;
    a.squash = 1; b.squash = 1;
    state.hitstop = Math.max(state.hitstop, HITSTOP * 1.5);
    state.shake = Math.min(1.4, state.shake + 0.55);
    emit(state, 'clash', { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, a: a.id, b: b.id });
    return;
  }
  if (ad) { src = a; tgt = b; sgn = 1; } else { src = b; tgt = a; sgn = -1; }

  const cs = CHARMS[src.charm], ct = CHARMS[tgt.charm];
  const power = SHOVE * cs.dashPush * cs.dashMul * ct.knockTake * Math.sqrt(cs.mass / ct.mass);
  const dx = nx * sgn, dy = ny * sgn;
  tgt.vx += dx * power * 1.15;
  tgt.vy += dy * power * 1.15;
  tgt.stun = STUN_TIME;
  tgt.flash = 1;
  tgt.squash = 1;
  tgt.hurt = 1;
  tgt.lastHitBy = src.id;
  src.shoves += 1;
  src.squash = 0.7;
  // The shover keeps a little recoil so it feels like contact, not a wave.
  src.vx -= dx * power * 0.12;
  src.vy -= dy * power * 0.12;

  state.hitstop = Math.max(state.hitstop, HITSTOP);
  state.shake = Math.min(1.4, state.shake + 0.16 + Math.min(0.4, power / 3000));
  state.crowd = Math.min(1, state.crowd + 0.35);
  emit(state, 'hit', {
    x: tgt.x, y: tgt.y, id: tgt.id, by: src.id,
    power: Math.min(1.6, power / 1400), dx, dy,
  });
}

function collide(state) {
  const ps = state.players;
  for (let pass = 0; pass < 2; pass++) {
    for (let i = 0; i < ps.length; i++) {
      const a = ps[i];
      if (a.out || a.falling) continue;
      for (let j = i + 1; j < ps.length; j++) {
        const b = ps[j];
        if (b.out || b.falling) continue;
        let dx = b.x - a.x, dy = b.y - a.y;
        let d = Math.hypot(dx, dy);
        const min = PR * 2;
        if (d >= min) continue;
        if (d < 0.0001) { dx = 1; dy = 0; d = 1; }
        const nx = dx / d, ny = dy / d;
        if (pass === 0) shove(state, a, b, nx, ny, min - d);
        else if (d < min - 0.5) {
          const over = min - d;
          const wa = 1 / CHARMS[a.charm].mass, wb = 1 / CHARMS[b.charm].mass;
          const ws = wa + wb;
          a.x -= nx * over * (wa / ws); a.y -= ny * over * (wa / ws);
          b.x += nx * over * (wb / ws); b.y += ny * over * (wb / ws);
        }
      }
    }
  }
}

function checkFalls(state) {
  const R = state.radius;
  for (const p of state.players) {
    if (p.out || p.falling) continue;
    const d = dist(p.x, p.y);
    if (d > R - PR * 0.25) {
      const c = CHARMS[p.charm];
      if (c.saves > 0 && !p.cork) {
        // CORK: the floor spits you back once.
        p.cork = true;
        const nd = d || 1;
        p.x = (p.x / nd) * (R - PR * 1.6);
        p.y = (p.y / nd) * (R - PR * 1.6);
        p.vx = (-p.x / nd) * 420;
        p.vy = (-p.y / nd) * 420;
        p.flash = 1;
        p.squash = 1;
        state.shake = Math.min(1.2, state.shake + 0.3);
        emit(state, 'cork', { id: p.id, x: p.x, y: p.y });
        continue;
      }
      p.falling = true;
      p.fallT = 0;
      p.tomato = 1;
      p.rx = 0;
      p.ry = 0;
      state.shake = Math.min(1.4, state.shake + 0.45);
      state.crowd = 1;
      emit(state, 'fall', { id: p.id, x: p.x, y: p.y });
    }
  }
}

function living(state) {
  let n = 0;
  for (const p of state.players) if (!p.out && !p.falling) n++;
  return n;
}

function updateGhosts(state, p, dt) {
  const inp = state.inputs[p.id];
  if (p.tomato <= 0) { inp.toss = false; return; }
  const mx = inp.mx || 0, my = inp.my || 0;
  p.rx += mx * 760 * dt;
  p.ry += my * 760 * dt;
  const d = dist(p.rx, p.ry);
  const lim = state.radius * 0.98;
  if (d > lim) { p.rx = (p.rx / d) * lim; p.ry = (p.ry / d) * lim; }
  if (inp.toss) {
    inp.toss = false;
    p.tomato = 0;
    const rad = 165;
    for (const q of state.players) {
      if (q.out || q.falling) continue;
      const dx = q.x - p.rx, dy = q.y - p.ry;
      const qd = Math.hypot(dx, dy);
      if (qd < rad) {
        const f = 1 - qd / rad;
        let nxv, nyv;
        if (qd < 1) {
          // Landed dead on somebody: blow them out from the middle of the ring.
          const cd = Math.hypot(q.x, q.y) || 1;
          nxv = q.x / cd || 0;
          nyv = q.y / cd || 1;
        } else {
          nxv = dx / qd;
          nyv = dy / qd;
        }
        q.vx += nxv * 1500 * f * CHARMS[q.charm].knockTake;
        q.vy += nyv * 1500 * f * CHARMS[q.charm].knockTake;
        q.stun = Math.max(q.stun, 0.18);
        q.flash = 1;
        q.squash = 1;
        q.lastHitBy = p.id;
      }
    }
    state.shake = Math.min(1.4, state.shake + 0.4);
    state.hitstop = Math.max(state.hitstop, 0.03);
    emit(state, 'splat', { x: p.rx, y: p.ry, id: p.id });
  }
}

function updateGimmick(state, dt) {
  const g = GIMMICKS[state.gimmick].key;
  if (g === 'gust') {
    if (state.gust) {
      state.gust.t -= dt;
      if (state.gust.t <= 0) state.gust = null;
    } else {
      state.gustT -= dt;
      if (state.gustT <= 0) {
        const a = state.rng() * Math.PI * 2;
        state.gust = { x: Math.cos(a), y: Math.sin(a), t: 0.6, warn: 1.15 };
        state.gustT = 2.6 + state.rng() * 2.2;
        emit(state, 'gust', { x: state.gust.x, y: state.gust.y });
      }
    }
  }
  if (g === 'spin') state.spinA += dt * 0.35;
}

function shrink(state, dt) {
  const g = GIMMICKS[state.gimmick].key;
  const rate = g === 'hungry' ? 1.55 : 1;
  const t = state.brawlT * rate;
  let r;
  if (t <= BRAWL_MAX) {
    r = R0 * (1 - 0.42 * (t / BRAWL_MAX));
  } else {
    const atMax = R0 * 0.58;
    const k = Math.min(1, (state.brawlT - BRAWL_MAX) / 8.5);
    r = atMax * (1 - 0.76 * k);
  }
  state.radius = Math.max(70, r);
  void dt;
}

// ---------------------------------------------------------------- main step

export function step(state, dt, rawInputs) {
  dt = Math.min(dt, 1 / 20);
  state.t += dt;
  state.totalTime += dt;
  state.phaseT += dt;
  state.shake = Math.max(0, state.shake - dt * 2.2);
  state.crowd = Math.max(0, state.crowd - dt * 0.9);

  if (rawInputs) {
    for (let i = 0; i < state.players.length; i++) {
      const src = rawInputs[i];
      if (!src) continue;
      const dst = state.inputs[i];
      dst.mx = src.mx ?? 0;
      dst.my = src.my ?? 0;
      dst.aimx = src.aimx ?? 0;
      dst.aimy = src.aimy ?? 0;
      if (src.dash) { dst.dash = true; src.dash = false; }
      if (src.toss) { dst.toss = true; src.toss = false; }
      if (src.pick !== undefined && src.pick >= 0) { dst.pick = src.pick; src.pick = -1; }
    }
  }

  switch (state.phase) {
    case PHASE.ANNOUNCE: {
      if (state.phaseT >= DUR.announce) {
        enter(state, PHASE.PICK);
        for (const p of state.players) { p.pick = -1; p.ready = false; }
      }
      break;
    }

    case PHASE.PICK: {
      // A pick is secret: the screen only ever shows that somebody has chosen.
      // Players may change their mind until the ring closes.
      state.pickSettle = (state.pickSettle ?? 0) + dt;
      for (const p of state.players) {
        if (p.bot) {
          if (!p.ready && state.phaseT >= p.bot.pickAt) botPick(state, p);
        } else {
          const want = state.inputs[p.id].pick;
          if (want >= 0 && want < CHARMS.length) {
            state.inputs[p.id].pick = -1;
            if (p.pick !== want) {
              p.pick = want;
              p.ready = true;
              state.pickSettle = 0;
              emit(state, 'lock', { id: p.id });
            }
          }
        }
      }
      let allReady = true;
      for (const p of state.players) if (!p.ready) allReady = false;
      const settled = allReady && state.phaseT > 1.5 && state.pickSettle > 0.9;
      if (settled || state.phaseT >= DUR.pick) {
        for (const p of state.players) {
          if (p.pick < 0) p.pick = Math.floor(state.rng() * CHARMS.length);
          p.charm = p.pick;
        }
        enter(state, PHASE.REVEAL);
        emit(state, 'reveal', { picks: state.players.map((p) => p.charm) });
      }
      break;
    }

    case PHASE.REVEAL: {
      if (state.phaseT >= DUR.reveal) {
        state.brawlT = 0;
        state.sudden = false;
        enter(state, PHASE.BRAWL);
        emit(state, 'brawl', { round: state.round });
      }
      break;
    }

    case PHASE.BRAWL: {
      if (state.hitstop > 0) {
        state.hitstop -= dt;
        break;
      }
      state.brawlT += dt;
      updateGimmick(state, dt);
      shrink(state, dt);

      for (const p of state.players) {
        if (p.out) {
          if (p.bot) {
            thinkBot(state, p, dt);
            const gi = state.inputs[p.id];
            gi.mx = p.bot.mx; gi.my = p.bot.my;
          }
          updateGhosts(state, p, dt);
          continue;
        }
        if (p.bot) { thinkBot(state, p, dt); writeBotInput(state, p); }
      }

      for (const p of state.players) {
        applyMotion(state, p, state.inputs[p.id], dt);
      }
      collide(state);
      checkFalls(state);

      for (const p of state.players) {
        if (p.falling) {
          p.fallT += dt;
          p.x += p.vx * dt * 0.35;
          p.y += p.vy * dt * 0.35;
          p.vx *= 0.96;
          p.vy *= 0.96;
          if (p.fallT > 0.75) {
            p.out = true;
            p.falling = false;
            emit(state, 'out', { id: p.id });
          }
        }
      }

      // Clear one-shot dashes that were never used so they do not fire later.
      for (const p of state.players) {
        if (!p.bot) state.inputs[p.id].dash = false;
      }

      const n = living(state);
      if (n <= 1 && state.brawlT > 0.5) {
        let w = -1;
        for (const p of state.players) if (!p.out && !p.falling) w = p.id;
        endRound(state, w);
        break;
      }
      const rate = GIMMICKS[state.gimmick].key === 'hungry' ? 1.55 : 1;
      if (!state.sudden && state.brawlT * rate >= BRAWL_MAX) {
        state.sudden = true;
        emit(state, 'sudden', {});
      }
      if (state.brawlT >= HARD_MAX) {
        // Last resort: whoever is closest to the middle takes it.
        let w = -1, bd = 1e9;
        for (const p of state.players) {
          if (p.out || p.falling) continue;
          const d = dist(p.x, p.y);
          if (d < bd) { bd = d; w = p.id; }
        }
        endRound(state, w);
      }
      break;
    }

    case PHASE.RESULT: {
      if (state.phaseT >= DUR.result) {
        if (state.round >= ROUNDS) endMatch(state);
        else startRound(state);
      }
      break;
    }

    default:
      break;
  }

  // Clear one-shot edges so a press acts on exactly one step.
  for (let i = 0; i < state.players.length; i++) {
    if (state.players[i].bot) continue;
    state.inputs[i].dash = false;
    state.inputs[i].toss = false;
  }

  if (state.phase !== PHASE.BRAWL) {
    for (const p of state.players) {
      p.flash = Math.max(0, p.flash - dt * 3);
      p.squash = Math.max(0, p.squash - dt * 4);
    }
  }
}

export function matchOver(state) {
  return state.phase === PHASE.OVER;
}

export function liveCount(state) {
  return living(state);
}
