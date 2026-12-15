// Headless captures of the real renderer, using the same code the browser runs.
import { createCanvas, GlobalFonts } from '@napi-rs/canvas';
import fs from 'node:fs';
import * as S from '../src/sim.js';
import * as R from '../src/render.js';
import * as FX from '../src/fx.js';

const W = 1600, H = 900;
const outDir = new URL('./out/', import.meta.url);
fs.mkdirSync(outDir, { recursive: true });
GlobalFonts; // the game draws its own type; no system face is used
globalThis.__hullabalooCanvas = (w, h) => createCanvas(w, h);

const view = R.layout(W, H);

function shot(name, state, fx, ui, t) {
  const canvas = createCanvas(W, H);
  const ctx = canvas.getContext('2d');
  R.draw(ctx, view, state, fx, ui, t);
  const buf = canvas.toBuffer('image/png');
  fs.writeFileSync(new URL(name + '.png', outDir), buf);
  console.log('wrote', name + '.png', (buf.length / 1024).toFixed(0) + 'KB');
}

const ui = { mode: 'title', joined: [false, false, false, false], difficulty: 'fair', muted: false, hoverCharm: -1, showHelp: false };

// 1. Title screen.
{
  const st = S.createMatch({ humans: 0, seed: 5 });
  const fx = FX.createFx();
  FX.confetti(fx, 0, -300, 1200, 30);
  shot('01-title', st, fx, { ...ui }, 0.8);
}

// 2. Title with two players joined.
{
  const st = S.createMatch({ humans: 0, seed: 5 });
  shot('02-title-joined', st, FX.createFx(), { ...ui, joined: [true, true, false, false] }, 2.2);
}

// 3. A live brawl: mid-match, charms on, someone already out.
{
  const st = S.createMatch({ humanSlots: [true, false, false, false], seed: 42, difficulty: 'fair' });
  S.startRound(st);
  st.gimmick = 3;
  st.round = 3;
  st.phase = S.PHASE.BRAWL;
  st.radius = 330;
  st.brawlT = 12;
  st.players[0].charm = 2;
  st.players[1].charm = 1;
  st.players[2].charm = 0;
  st.players[3].charm = 3;
  st.players[0].rosettes = 1;
  st.players[3].rosettes = 2;
  st.players[0].x = -60; st.players[0].y = 120; st.players[0].vx = 300; st.players[0].vy = -120;
  st.players[0].face = { x: 1, y: -0.4 };
  st.players[0].dashT = 0.12;
  st.players[1].x = 120; st.players[1].y = -40;
  st.players[2].x = -190; st.players[2].y = -150;
  st.players[2].out = true; st.players[2].falling = false; st.players[2].tomato = 1;
  st.players[2].rx = 40; st.players[2].ry = 10;
  st.players[3].x = 60; st.players[3].y = 210; st.players[3].y = 190;
  st.players[3].face = { x: -0.3, y: -1 };
  const fx = FX.createFx();
  FX.burst(fx, 120, -40, 14, '#fff2dc', 320);
  FX.puff(fx, -60, 120, 8, '#ffe9c9', 160);
  FX.pop(fx, 120, -90, 'BONK', '#ffc94a', 30);
  for (let i = 0; i < 6; i++) FX.debris(fx, 0, 0, '#c98a5e');
  shot('03-brawl', st, fx, { ...ui, mode: 'match' }, 4.2);
}

// 4. The secret pick.
{
  const st = S.createMatch({ humanSlots: [true, false, false, false], seed: 9 });
  S.startRound(st);
  st.round = 2; st.gimmick = 1;
  st.phase = S.PHASE.PICK;
  st.phaseT = 2.6;
  st.players[0].ready = true;
  st.players[2].ready = true;
  shot('04-pick', st, FX.createFx(), { ...ui, mode: 'match', hoverCharm: 1 }, 1.4);
}

// 5. Reveal.
{
  const st = S.createMatch({ humanSlots: [true, false, false, false], seed: 9 });
  S.startRound(st);
  st.round = 2;
  st.phase = S.PHASE.REVEAL;
  st.phaseT = 1.5;
  st.players.forEach((p, i) => { p.charm = [2, 1, 0, 3][i]; });
  shot('05-reveal', st, FX.createFx(), { ...ui, mode: 'match' }, 2.0);
}

// 6. Round result.
{
  const st = S.createMatch({ humanSlots: [true, false, false, false], seed: 9 });
  S.startRound(st);
  st.round = 3;
  st.phase = S.PHASE.RESULT;
  st.phaseT = 1.2;
  st.roundWinner = 1;
  st.players[0].rosettes = 2;
  st.players[1].rosettes = 1;
  st.players[1].charm = 1;
  const fx = FX.createFx();
  FX.confetti(fx, 0, -260, 900, 60);
  shot('06-result', st, fx, { ...ui, mode: 'match' }, 3.0);
}

// 7. Match over.
{
  const st = S.createMatch({ humanSlots: [true, false, false, false], seed: 9 });
  S.startRound(st);
  st.round = 5;
  st.phase = S.PHASE.OVER;
  st.matchWinner = 2;
  st.players[2].rosettes = 3;
  st.players[0].rosettes = 1;
  st.players[3].rosettes = 1;
  const fx = FX.createFx();
  FX.confetti(fx, 0, -280, 1000, 70);
  shot('07-over', st, fx, { ...ui, mode: 'match' }, 4.0);
}

// 8. The gimmick card.
{
  const st = S.createMatch({ humanSlots: [true, false, false, false], seed: 9 });
  S.startRound(st);
  st.round = 4; st.gimmick = 4;
  st.phase = S.PHASE.ANNOUNCE;
  st.phaseT = 1.4;
  shot('08-announce', st, FX.createFx(), { ...ui, mode: 'match' }, 1.1);
}
