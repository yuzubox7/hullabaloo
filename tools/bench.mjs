// Frame cost per screen, measured the way a player meets it: the same state drawn
// over and over, which is what steady-state play looks like.
//
// Caveat: this machine throttles CPU in bursts, so a handful of frames in a long run
// can carry seconds of scheduler pause that no drawing code caused. Read the median and
// p95, not the worst frame.
import { createCanvas } from '@napi-rs/canvas';
import * as S from '../src/sim.js';
import * as R from '../src/render.js';
import * as FX from '../src/fx.js';

globalThis.__hullabalooCanvas = (w, h) => createCanvas(w, h);

const W = 1600, H = 900;
const canvas = createCanvas(W, H);
const ctx = canvas.getContext('2d');
const view = R.layout(W, H);
const ui = { mode: 'match', joined: [true, false, false, false], difficulty: 'fair', muted: false, hoverCharm: -1, showHelp: false };

function measure(name, phase, setup, n = 120) {
  const st = S.createMatch({ humanSlots: [true, false, false, false], seed: 42 });
  S.startRound(st);
  st.phase = phase;
  st.round = 3;
  st.players.forEach((p, i) => { p.charm = i; });
  if (setup) setup(st);
  const fx = FX.createFx();
  R.draw(ctx, view, st, fx, { ...ui }, 0);
  const times = [];
  for (let i = 0; i < n; i++) {
    st.shake = 0.3;
    const t0 = process.hrtime.bigint();
    R.draw(ctx, view, st, fx, { ...ui }, i / 60);
    times.push(Number(process.hrtime.bigint() - t0) / 1e6);
  }
  times.sort((a, b) => a - b);
  const p = (q) => times[Math.min(times.length - 1, Math.floor(times.length * q))].toFixed(2);
  console.log(`${name.padEnd(14)} median ${p(0.5)} ms   p95 ${p(0.95)} ms   p99 ${p(0.99)} ms`);
}

measure('title', S.PHASE.LOBBY, null);
measure('announce', S.PHASE.ANNOUNCE, null);
measure('pick', S.PHASE.PICK, null);
measure('reveal', S.PHASE.REVEAL, null);
measure('brawl', S.PHASE.BRAWL, (st) => { st.radius = 340; st.brawlT = 8; });
measure('result', S.PHASE.RESULT, (st) => { st.roundWinner = 1; });
measure('over', S.PHASE.OVER, (st) => { st.matchWinner = 1; st.players[1].rosettes = 3; });

// A brawl with the particle budget maxed out.
{
  const st = S.createMatch({ humanSlots: [true, false, false, false], seed: 42 });
  S.startRound(st);
  st.phase = S.PHASE.BRAWL;
  st.radius = 320;
  const fx = FX.createFx();
  FX.confetti(fx, 0, 0, 600, 200);
  for (let i = 0; i < 700; i++) FX.puff(fx, (i % 20) * 20 - 200, ((i / 20) | 0) * 12 - 200, 1, '#ffe9c9', 40);
  R.draw(ctx, view, st, fx, { ...ui }, 0);
  const times = [];
  for (let i = 0; i < 120; i++) {
    const t0 = process.hrtime.bigint();
    R.draw(ctx, view, st, fx, { ...ui }, i / 60);
    times.push(Number(process.hrtime.bigint() - t0) / 1e6);
  }
  times.sort((a, b) => a - b);
  const p = (q) => times[Math.min(times.length - 1, Math.floor(times.length * q))].toFixed(2);
  console.log(`${'brawl + 900 fx'.padEnd(14)} median ${p(0.5)} ms   p95 ${p(0.95)} ms   p99 ${p(0.99)} ms`);
}
