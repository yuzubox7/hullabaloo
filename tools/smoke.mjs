// Boots the real browser shell (src/main.js) against a stub DOM + Canvas 2D, then
// plays it with real key events. This is the closest thing to opening the page in a
// browser that a headless machine can do: it catches load-time exceptions, input
// wiring mistakes, and any draw call that throws.
import { createCanvas } from '@napi-rs/canvas';

const W = 1600, H = 900;
const canvas = createCanvas(W, H);
globalThis.__hullabalooCanvas = (w, h) => createCanvas(w, h);
const ctx = canvas.getContext('2d');

// ---------------------------------------------------------------- stub AudioContext

class Param {
  constructor() { this.value = 0; }
  setValueAtTime() { return this; }
  exponentialRampToValueAtTime() { return this; }
  linearRampToValueAtTime() { return this; }
  cancelScheduledValues() { return this; }
}
class Node {
  constructor() { this.gain = new Param(); this.frequency = new Param(); this.Q = new Param(); this.playbackRate = new Param(); this.type = ''; this.buffer = null; }
  connect() { return this; }
  disconnect() { return this; }
  start() {}
  stop() {}
}
class FakeAudioContext {
  constructor() { this.currentTime = 0; this.sampleRate = 48000; this.state = 'running'; this.destination = new Node(); }
  resume() {}
  createGain() { return new Node(); }
  createOscillator() { return new Node(); }
  createBufferSource() { return new Node(); }
  createBiquadFilter() { return new Node(); }
  createBuffer(ch, len) { return { getChannelData: () => new Float32Array(len) }; }
}

// ---------------------------------------------------------------- stub DOM

const listeners = { window: {}, canvas: {}, document: {} };

function addTo(bag) {
  return (type, fn) => {
    (bag[type] = bag[type] || []).push(fn);
  };
}

const canvasEl = {
  width: W,
  height: H,
  style: {},
  getContext: () => ctx,
  addEventListener: addTo(listeners.canvas),
  setPointerCapture: () => {},
  getBoundingClientRect: () => ({ left: 0, top: 0, width: W, height: H, right: W, bottom: H }),
};

const documentEl = {
  getElementById: (id) => (id === 'stage' ? canvasEl : null),
  addEventListener: addTo(listeners.document),
  hidden: false,
  createElement: () => createCanvas(4, 4),
};

let rafCb = null;
const win = {
  innerWidth: W,
  innerHeight: H,
  devicePixelRatio: 1,
  addEventListener: addTo(listeners.window),
  AudioContext: FakeAudioContext,
  requestAnimationFrame: (cb) => { rafCb = cb; return 1; },
  setInterval,
  clearInterval,
  setTimeout,
  Math,
};

globalThis.window = win;
globalThis.document = documentEl;
globalThis.requestAnimationFrame = win.requestAnimationFrame;

// ---------------------------------------------------------------- drive it

function fire(bag, type, ev = {}) {
  for (const fn of bag[type] || []) fn({ preventDefault() {}, ...ev });
}

function key(code, phase = 'down') {
  const ev = { code, repeat: false, clientX: W / 2, clientY: H / 2, pointerType: 'mouse' };
  if (phase === 'down') {
    fire(listeners.window, 'keydown', ev);
  } else {
    fire(listeners.window, 'keyup', ev);
  }
}

let failures = 0;
function check(name, ok, extra = '') {
  if (!ok) { failures++; console.log('FAIL', name, extra); }
  else console.log('ok  ', name, extra);
}

const frames = [];
function tick(ms) {
  if (!rafCb) throw new Error('the game never asked for a frame');
  const cb = rafCb;
  rafCb = null;
  cb(ms);
  frames.push(ms);
}

async function main() {
  const t0 = 1000;
  await import('../src/main.js');
  check('module loads and schedules a frame', typeof rafCb === 'function');
  tick(t0);
  check('first frame draws', true);

  const H_ = globalThis.window.HULLABALOO;
  check('debug hook exposed', !!H_);
  check('starts on the title', H_.state.phase === 'lobby');

  // Sample some pixels: the title must not be a blank screen.
  let nonBlank = 0;
  const data = ctx.getImageData(0, 0, W, H).data;
  for (let i = 0; i < data.length; i += 4 * 97) if (data[i] + data[i + 1] + data[i + 2] > 30) nonBlank++;
  check('title screen has pixels', nonBlank > 100, `${nonBlank} samples`);

  // Join as P1 and start.
  key('KeyF');
  key('KeyF', 'up');
  tick(t0 + 16);
  key('Enter');
  tick(t0 + 32);
  check('match started', H_.state.phase === 'announce', H_.state.phase);

  // Run the announce + pick phases.
  let t = t0 + 32;
  for (let i = 0; i < 260; i++) { t += 16; tick(t); }
  check('reached the pick', H_.state.phase === 'pick' || H_.state.phase === 'reveal', H_.state.phase);

  if (H_.state.phase === 'pick') {
    const before = H_.state.players[0].pick;
    key('KeyD'); // P1 picks the charm on its right
    tick(t + 16);
    const after = H_.state.players[0].pick;
    check('P1 can pick a charm', after !== before && after >= 0, `pick=${after}`);
  }

  // Play a while with movement and dashes.
  for (let i = 0; i < 900; i++) {
    t += 16;
    if (i === 120) key('KeyW');
    if (i === 200) key('KeyW', 'up');
    if (i === 240) key('KeyD');
    if (i === 300) key('KeyD', 'up');
    if (i % 55 === 0) { key('KeyF'); key('KeyF', 'up'); }
    tick(t);
  }
  const st = H_.state;
  check('still running after 14s', !!st && ['brawl', 'reveal', 'result', 'pick', 'announce'].includes(st.phase), st.phase);
  const finite = st.players.every((p) => Number.isFinite(p.x) && Number.isFinite(p.y));
  check('no NaN positions', finite);
  const moved = st.players[0].x !== 0 || st.players[0].y !== 0;
  check('P1 body exists on the floor', moved);

  // Help overlay, mute, title round-trip.
  key('KeyH'); tick(t += 16);
  key('KeyH'); tick(t += 16);
  key('KeyM'); tick(t += 16);
  key('KeyM'); tick(t += 16);
  key('Escape'); tick(t += 16);
  check('escape returns to the title', H_.state.phase === 'lobby', H_.state.phase);

  // Touch start from the title.
  fire(listeners.canvas, 'pointerdown', { pointerType: 'touch', pointerId: 1, clientX: 200, clientY: 800 });
  tick(t += 16);
  check('tap starts a match', H_.state.phase === 'announce', H_.state.phase);

  // Run a long stretch to be sure nothing throws deep into a match.
  for (let i = 0; i < 900; i++) { t += 16; tick(t); }
  check('a full match survives another 14s of frames', !!H_.state.phase, H_.state.phase);

  // Frame cost of the real draw path (software canvas here, so this is a ceiling).
  const t1 = process.hrtime.bigint();
  for (let i = 0; i < 60; i++) { t += 16; tick(t); }
  const ms = Number(process.hrtime.bigint() - t1) / 1e6 / 60;
  console.log(`     draw+sim ${ms.toFixed(2)} ms/frame on a software canvas`);

  console.log(failures ? `\n${failures} FAILURES` : '\nall smoke checks passed');
  process.exit(failures ? 1 : 0);
}

main().catch((e) => {
  console.error('smoke crashed:', e);
  process.exit(1);
});
