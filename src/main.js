// HULLABALOO — browser shell: input, the loop, and the mapping from game events to
// sound and confetti. All game rules live in sim.js.

import * as S from './sim.js';
import * as R from './render.js';
import * as FX from './fx.js';
import { createSound } from './audio.js';

const canvas = document.getElementById('stage');
const ctx = canvas.getContext('2d', { alpha: false });
const sound = createSound();
const STEP = 1 / 120;

const KEYMAP = [
  { up: ['KeyW'], down: ['KeyS'], left: ['KeyA'], right: ['KeyD'], dash: ['KeyF'] },
  { up: ['ArrowUp'], down: ['ArrowDown'], left: ['ArrowLeft'], right: ['ArrowRight'], dash: ['Slash'] },
  { up: ['KeyI'], down: ['KeyK'], left: ['KeyJ'], right: ['KeyL'], dash: ['KeyU'] },
  { up: ['Numpad8'], down: ['Numpad5'], left: ['Numpad4'], right: ['Numpad6'], dash: ['Numpad0'] },
];
const KEY_LABEL = ['F', '/', 'U', '0'];
const DIFFS = ['chill', 'fair', 'fierce'];

const fx = FX.createFx();
let view = R.layout(1600, 900);
let state = S.createMatch({ humans: 0, seed: 7 });
let inputs = state.players.map(() => S.makeInput());
let ui = {
  mode: 'title',
  joined: [false, false, false, false],
  difficulty: 'fair',
  muted: false,
  hoverCharm: -1,
  showHelp: false,
  touch: false,
  stick: null,
  stickOrigin: null,
};

const held = new Set();
let acc = 0;
let last = performance.now();
let tGlobal = 0;
let paused = false;
let pointer = { x: -999, y: -999 };

// ------------------------------------------------------------------ sizing

function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const w = Math.max(320, window.innerWidth);
  const h = Math.max(240, window.innerHeight);
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  canvas.style.width = w + 'px';
  canvas.style.height = h + 'px';
  view = R.layout(canvas.width, canvas.height);
}
window.addEventListener('resize', resize);
resize();

function toDesign(clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  const dx = ((clientX - rect.left) * (canvas.width / rect.width) - view.ox) / view.S;
  const dy = ((clientY - rect.top) * (canvas.height / rect.height) - view.oy) / view.S;
  return [dx, dy];
}

// ------------------------------------------------------------------ match flow

function startMatch(humanSlots) {
  const slots = humanSlots || [true, false, false, false];
  state = S.createMatch({
    seed: (Date.now() ^ (Math.random() * 1e9)) >>> 0,
    humanSlots: slots,
    difficulty: ui.difficulty,
  });
  inputs = state.players.map(() => S.makeInput());
  fx.parts.length = 0;
  fx.pops.length = 0;
  fx.lastR = 0;
  sound.unlock();
  sound.setIntensity(0.3);
  S.startRound(state);
  ui.mode = 'match';
  ui.showHelp = false;
}

function toTitle() {
  state = S.createMatch({ humans: 0, seed: (Math.random() * 1e9) >>> 0 });
  inputs = state.players.map(() => S.makeInput());
  fx.parts.length = 0;
  fx.pops.length = 0;
  ui.mode = 'title';
  ui.joined = [false, false, false, false];
  ui.showHelp = false;
  sound.setIntensity(0.1);
}

// ------------------------------------------------------------------ events

const WORDS = ['BONK', 'WHAM', 'OOF', 'THWACK', 'KERPUFF', 'SKIDDOOSH'];

function pickWord() {
  return WORDS[Math.floor(Math.random() * WORDS.length)];
}

function drainEvents() {
  const evs = state.events;
  if (!evs.length) return;
  for (const e of evs) {
    switch (e.type) {
      case 'dash':
        sound.dash();
        FX.puff(fx, e.x, e.y, 4, '#ffe9c9', 90);
        break;
      case 'hit': {
        sound.hit(e.power);
        FX.burst(fx, e.x, e.y, 8 + Math.round(e.power * 8), '#fff2dc', 300 + e.power * 200);
        FX.puff(fx, e.x, e.y, 6, '#ffe9c9', 150);
        if (e.power > 0.8) FX.pop(fx, e.x, e.y - 30, pickWord(), '#ffc94a', 30);
        break;
      }
      case 'clash':
        sound.clash();
        FX.burst(fx, e.x, e.y, 18, '#fff2dc', 460);
        FX.pop(fx, e.x, e.y - 30, 'CLASH!', '#fff2dc', 32);
        break;
      case 'fall':
        sound.fall();
        FX.puff(fx, e.x, e.y, 10, '#ffb7a0', 160);
        FX.pop(fx, e.x, e.y - 40, 'OUT!', '#ff6b57', 34);
        break;
      case 'cork':
        sound.cork();
        FX.burst(fx, e.x, e.y, 12, '#e0b982', 320);
        FX.pop(fx, e.x, e.y - 40, 'BOING!', '#ffc94a', 30);
        break;
      case 'splat':
        sound.splat();
        FX.burst(fx, e.x, e.y, 16, '#e2453a', 380);
        FX.puff(fx, e.x, e.y, 8, '#e2453a', 140);
        FX.pop(fx, e.x, e.y - 26, 'SPLAT', '#ff6b57', 26);
        break;
      case 'lock':
        sound.lock();
        break;
      case 'reveal':
        sound.reveal();
        break;
      case 'round':
        sound.announce();
        sound.setIntensity(0.3);
        break;
      case 'brawl':
        sound.setIntensity(0.85);
        FX.confetti(fx, view.cx, 90, 900, 18);
        break;
      case 'sudden':
        sound.oof();
        break;
      case 'rosette':
        sound.roundWin();
        FX.confetti(fx, view.cx, 260, 700, 70);
        break;
      case 'matchend':
        sound.matchWin();
        sound.setIntensity(0.5);
        for (let i = 0; i < 4; i++) FX.confetti(fx, view.cx, 200, 800, 40);
        break;
      default:
        break;
    }
  }
  evs.length = 0;
}

// ------------------------------------------------------------------ input

function dirToCharmIndex(dir) {
  return dir === 'up' ? 0 : dir === 'right' ? 1 : dir === 'down' ? 2 : 3;
}

function keyDown(code) {
  if (ui.mode === 'title') {
    if (code === 'Enter' || code === 'Space') {
      const joined = ui.joined.slice();
      if (!joined.some(Boolean)) joined[0] = true;
      startMatch(joined);
      return;
    }
    if (code === 'KeyH') { ui.showHelp = !ui.showHelp; sound.clack(); return; }
    if (code === 'KeyM') { ui.muted = sound.toggleMute(); return; }
    if (code === 'KeyD') {
      const i = (DIFFS.indexOf(ui.difficulty) + 1) % DIFFS.length;
      ui.difficulty = DIFFS[i];
      sound.clack();
      return;
    }
    for (let i = 0; i < 4; i++) {
      if (KEYMAP[i].dash.includes(code)) {
        ui.joined[i] = !ui.joined[i];
        sound.lock();
        return;
      }
    }
    return;
  }

  // In a match.
  if (code === 'Escape') { toTitle(); return; }
  if (code === 'KeyM') { ui.muted = sound.toggleMute(); return; }
  if (code === 'KeyH') { ui.showHelp = !ui.showHelp; sound.clack(); return; }

  if (state.phase === S.PHASE.OVER) {
    if (code === 'Enter' || code === 'Space') {
      const slots = state.players.map((p) => p.human);
      startMatch(slots);
    }
    return;
  }

  for (let i = 0; i < 4; i++) {
    const p = state.players[i];
    if (!p || !p.human) continue;
    const km = KEYMAP[i];
    if (km.dash.includes(code)) {
      inputs[i].dash = true;
      continue;
    }
    if (state.phase === S.PHASE.PICK) {
      for (const dir of ['up', 'right', 'down', 'left']) {
        if (km[dir].includes(code)) {
          inputs[i].pick = dirToCharmIndex(dir);
          break;
        }
      }
    }
  }
}

window.addEventListener('keydown', (ev) => {
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Slash', 'Tab'].includes(ev.code)) {
    ev.preventDefault();
  }
  if (ev.repeat) {
    held.add(ev.code);
    return;
  }
  held.add(ev.code);
  sound.unlock();
  keyDown(ev.code);
});

window.addEventListener('keyup', (ev) => {
  held.delete(ev.code);
});

window.addEventListener('blur', () => {
  held.clear();
  paused = true;
});
window.addEventListener('focus', () => { paused = false; });

document.addEventListener('visibilitychange', () => {
  paused = document.hidden;
  sound.suspend(document.hidden);
  if (document.hidden) held.clear();
});

// Pointer: mouse picks charms and presses things; touch drags a stick.
let touchOrigin = null;

canvas.addEventListener('pointerdown', (ev) => {
  sound.unlock();
  pointer = { cx: ev.clientX, cy: ev.clientY };
  const [dx, dy] = toDesign(ev.clientX, ev.clientY);

  if (ui.mode === 'title') {
    if (ui.showHelp) { ui.showHelp = false; return; }
    // Difficulty segments.
    const dy0 = 520 + 250 + 26;
    for (let i = 0; i < 3; i++) {
      const x = 360 + i * 150;
      if (dx > x && dx < x + 132 && dy > dy0 - 8 && dy < dy0 + 32) {
        ui.difficulty = DIFFS[i];
        sound.clack();
        return;
      }
    }
    ui.touch = ui.touch || ev.pointerType === 'touch';
    startMatch([true, false, false, false]);
    return;
  }

  if (ui.showHelp) { ui.showHelp = false; return; }

  if (state.phase === S.PHASE.OVER) {
    startMatch(state.players.map((p) => p.human));
    return;
  }

  if (state.phase === S.PHASE.PICK) {
    const cards = charmCardRects();
    for (let i = 0; i < cards.length; i++) {
      const c = cards[i];
      if (dx > c.x - c.r && dx < c.x + c.r && dy > c.y - c.r && dy < c.y + c.r) {
        const human = state.players.findIndex((p) => p.human);
        if (human >= 0) {
          inputs[human].pick = i;
          sound.clack();
        }
        return;
      }
    }
  }

  if (ev.pointerType === 'touch' || ev.pointerType === 'pen') {
    ui.touch = true;
    // Left half: a floating stick. Right half: dash.
    if (dx < R.DESIGN_W / 2) {
      touchOrigin = { x: ev.clientX, y: ev.clientY, id: ev.pointerId };
      ui.stick = { x: 0, y: 0, active: true };
      ui.stickOrigin = { x: dx, y: dy };
    } else {
      const human = state.players.findIndex((p) => p.human);
      if (human >= 0 && state.phase === S.PHASE.BRAWL) inputs[human].dash = true;
    }
  }
  canvas.setPointerCapture?.(ev.pointerId);
});

canvas.addEventListener('pointermove', (ev) => {
  pointer = { cx: ev.clientX, cy: ev.clientY };
  if (ui.mode === 'title') return;
  if (touchOrigin && ev.pointerId === touchOrigin.id) {
    const mx = (ev.clientX - touchOrigin.x) / 60;
    const my = (ev.clientY - touchOrigin.y) / 60;
    const m = Math.hypot(mx, my);
    const k = m > 1 ? 1 / m : 1;
    ui.stick = { x: mx * k, y: my * k, active: true };
  }
});

canvas.addEventListener('pointerup', (ev) => {
  if (touchOrigin && ev.pointerId === touchOrigin.id) {
    touchOrigin = null;
    ui.stick = null;
    ui.stickOrigin = null;
  }
});

canvas.addEventListener('pointercancel', () => {
  touchOrigin = null;
  ui.stick = null;
  ui.stickOrigin = null;
});

function charmCardRects() {
  const cx = R.DESIGN_W / 2, cy = 400, r = 62;
  return [
    { x: cx, y: cy - 150, r },
    { x: cx + 190, y: cy, r },
    { x: cx, y: cy + 150, r },
    { x: cx - 190, y: cy, r },
  ];
}

// ------------------------------------------------------------------ loop

function applyHeldInputs() {
  for (let i = 0; i < 4; i++) {
    const p = state.players[i];
    if (!p || p.human === false) { inputs[i].mx = 0; inputs[i].my = 0; continue; }
    const km = KEYMAP[i];
    let mx = 0, my = 0;
    if (km.left.some((k) => held.has(k))) mx -= 1;
    if (km.right.some((k) => held.has(k))) mx += 1;
    if (km.up.some((k) => held.has(k))) my -= 1;
    if (km.down.some((k) => held.has(k))) my += 1;
    inputs[i].mx = mx;
    inputs[i].my = my;
  }
  // A single touch player drives whichever human seat is first.
  if (ui.touch && ui.stick) {
    const human = state.players.findIndex((p) => p.human);
    if (human >= 0) {
      inputs[human].mx = ui.stick.x;
      inputs[human].my = ui.stick.y;
    }
  }
}

function frame(nowMs) {
  const dt = Math.min(0.05, (nowMs - last) / 1000);
  last = nowMs;
  tGlobal += dt;

  const frozen = paused || ui.showHelp;
  if (!frozen) {
    acc += dt;
    let guard = 0;
    while (acc >= STEP && guard++ < 10) {
      applyHeldInputs();
      S.step(state, STEP, inputs);
      acc -= STEP;
    }
    drainEvents();
    FX.updateFx(fx, dt);
  }

  if (state.phase === S.PHASE.PICK && !ui.touch && pointer.cx !== undefined) {
    const [dx, dy] = toDesign(pointer.cx, pointer.cy);
    ui.hoverCharm = -1;
    const cards = charmCardRects();
    for (let i = 0; i < cards.length; i++) {
      const c = cards[i];
      if (dx > c.x - c.r && dx < c.x + c.r && dy > c.y - c.r && dy < c.y + c.r) ui.hoverCharm = i;
    }
  }

  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#2a1030';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  R.draw(ctx, view, state, fx, ui, tGlobal);
  if (ui.showHelp) {
    // draw() already covers the help card for matches; the title needs it too.
    if (ui.mode === 'title') {
      ctx.setTransform(view.S, 0, 0, view.S, view.ox, view.oy);
      R.drawOverlayHelp(ctx, tGlobal);
    }
  }
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);

// Keep a hook for tests and for a quick console poke.
window.HULLABALOO = {
  get state() { return state; },
  startMatch,
  toTitle,
  S,
};
