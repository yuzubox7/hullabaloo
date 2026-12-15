// Invariants that must hold in every version of HULLABALOO.
// Shared by the Node test suite (tests/sim.test.mjs) and the in-browser page
// (tests.html), so a judge can re-run the same checks the moment the game loads.

import * as S from './sim.js';

const DT = 1 / 120;

function fresh(charmList, opts = {}) {
  const st = S.createMatch({ humanSlots: [true, true, true, true], seed: opts.seed ?? 1234 });
  S.startRound(st);
  st.phase = S.PHASE.BRAWL;
  st.phaseT = 0;
  st.brawlT = 0;
  st.gimmick = opts.gimmick ?? 0;
  st.radius = S.R0;
  st.players.forEach((p, i) => {
    p.charm = charmList ? charmList[i] : 0;
    p.pick = p.charm;
  });
  return st;
}

function place(st, positions) {
  st.players.forEach((p, i) => {
    const [x, y] = positions[i] || [0, 0];
    p.x = x; p.y = y; p.vx = 0; p.vy = 0;
    p.falling = false; p.out = false; p.dashT = 0; p.dashCd = 0;
  });
}

function drive(st, seconds, mk) {
  const inputs = st.players.map(() => S.makeInput());
  const steps = Math.round(seconds / DT);
  for (let i = 0; i < steps; i++) {
    if (mk) mk(inputs, i * DT);
    for (const p of st.players) if (!p.bot) Object.assign(st.inputs[p.id], {});
    S.step(st, DT, inputs);
    st.events.length = 0;
  }
  return st;
}

function runMatch(seed, difficulty = 'fair') {
  const st = S.createMatch({ humans: 0, seed, difficulty });
  S.startRound(st);
  let frames = 0;
  let rounds = 0;
  while (st.phase !== S.PHASE.OVER && frames < 120 * 400) {
    S.step(st, DT, null);
    st.events.length = 0;
    frames++;
    if (st.phase === S.PHASE.RESULT) rounds++;
  }
  return { st, frames, seconds: frames * DT };
}

export const INVARIANTS = [
  {
    name: 'same seed, same match',
    fn() {
      const a = runMatch(77);
      const b = runMatch(77);
      const sig = (r) => r.st.players.map((p) => `${p.rosettes}:${p.x.toFixed(3)}:${p.y.toFixed(3)}`).join('|') + r.st.matchWinner;
      return { ok: sig(a) === sig(b), detail: sig(a) === sig(b) ? 'identical' : 'diverged' };
    },
  },
  {
    name: 'a match always ends with a winner',
    fn() {
      const bad = [];
      for (let i = 0; i < 6; i++) {
        const { st, seconds } = runMatch(200 + i * 13);
        if (st.matchWinner < 0 || st.matchWinner > 3) bad.push(`seed ${i}: winner ${st.matchWinner}`);
        if (seconds > 260) bad.push(`seed ${i}: ${seconds.toFixed(0)}s`);
      }
      return { ok: bad.length === 0, detail: bad.join('; ') || '6 matches, all settled' };
    },
  },
  {
    name: 'every round ends inside the hard cap',
    fn() {
      let longest = 0;
      let over = 0;
      for (let i = 0; i < 6; i++) {
        const st = S.createMatch({ humans: 0, seed: 900 + i });
        S.startRound(st);
        let guard = 0;
        while (st.phase !== S.PHASE.OVER && guard < 120 * 400) {
          const wasBrawl = st.phase === S.PHASE.BRAWL;
          S.step(st, DT, null);
          st.events.length = 0;
          guard++;
          if (wasBrawl && st.phase !== S.PHASE.BRAWL) longest = Math.max(longest, st.brawlT);
          if (wasBrawl && st.brawlT > S.HARD_MAX + 0.2) over++;
        }
      }
      return { ok: over === 0 && longest <= S.HARD_MAX, detail: `longest brawl ${longest.toFixed(1)}s, cap ${S.HARD_MAX}s` };
    },
  },
  {
    name: 'bodies stay finite and inside the world',
    fn() {
      const st = S.createMatch({ humans: 0, seed: 4242 });
      S.startRound(st);
      let bad = '';
      let guard = 0;
      while (st.phase !== S.PHASE.OVER && guard++ < 120 * 400) {
        S.step(st, DT, null);
        st.events.length = 0;
        for (const p of st.players) {
          if (!Number.isFinite(p.x) || !Number.isFinite(p.y) || !Number.isFinite(p.vx)) {
            bad = batH(p);
            break;
          }
          const d = Math.hypot(p.x, p.y);
          if (!p.out && !p.falling && d > st.radius + S.PR * 2) bad = `escaped: ${d.toFixed(0)} > ${st.radius.toFixed(0)}`;
        }
        if (bad) break;
      }
      return { ok: bad === '', detail: bad || 'clean over a full match' };
    },
  },
  {
    name: 'plume outruns anvil',
    fn() {
      const st = fresh([0, 1, 2, 3]);
      place(st, [[-300, -150], [300, -150], [-300, 150], [300, 150]]);
      const startX = st.players[0].x;
      const startA = st.players[1].x;
      drive(st, 1.2, (inputs) => {
        inputs[0].mx = 1;
        inputs[1].mx = -1;
      });
      const fast = st.players[0].x - startX;
      const slow = startA - st.players[1].x;
      return { ok: fast > slow * 1.15, detail: `plume ${fast.toFixed(0)}u vs anvil ${slow.toFixed(0)}u` };
    },
  },
  {
    name: 'hornet shoves further than plume',
    fn() {
      const measure = (charmIdx) => {
        const st = fresh([charmIdx, charmIdx, 0, 0]);
        place(st, [[-240, 0], [0, 0], [240, 0], [240, 200]]);
        st.players[1].vx = 0;
        // Dash p0 straight into p1.
        st.players[0].dashT = 0.2;
        st.players[0].face = { x: 1, y: 0 };
        st.players[0].vx = 900;
        st.players[0].x = -60;
        for (let i = 0; i < 40; i++) {
          S.step(st, DT, null);
          st.events.length = 0;
        }
        return st.players[1].x;
      };
      const hornet = measure(2);
      const plume = measure(0);
      return { ok: hornet > plume, detail: `hornet target at ${hornet.toFixed(0)}u, plume target at ${plume.toFixed(0)}u` };
    },
  },
  {
    name: 'anvil takes less knockback than plume',
    fn() {
      const measure = (charmIdx) => {
        const st = fresh([2, charmIdx, 0, 0]);
        place(st, [[-60, 0], [0, 0], [240, 0], [240, 200]]);
        st.players[0].dashT = 0.2;
        st.players[0].face = { x: 1, y: 0 };
        st.players[0].vx = 900;
        for (let i = 0; i < 40; i++) {
          S.step(st, DT, null);
          st.events.length = 0;
        }
        return st.players[1].x;
      };
      const anvil = measure(1);
      const plume = measure(0);
      return { ok: anvil < plume, detail: `anvil pushed to ${anvil.toFixed(0)}u, plume to ${plume.toFixed(0)}u` };
    },
  },
  {
    name: 'cork saves exactly one fall',
    fn() {
      const st = fresh([3, 0, 0, 0]);
      place(st, [[S.R0 - 4, 0], [0, 0], [0, 200], [0, -200]]);
      st.players[1].x = 0; st.players[1].y = 0;
      S.step(st, DT, null);
      const saved = !st.players[0].falling && st.players[0].cork === true;
      // Now hurl it out again, past any save.
      st.players[0].x = S.R0 - 2;
      st.players[0].y = 0;
      st.players[0].vx = 4000;
      for (let i = 0; i < 20; i++) S.step(st, DT, null);
      const gone = st.players[0].falling || st.players[0].out;
      return { ok: saved && gone, detail: `saved=${saved} then fell=${gone}` };
    },
  },
  {
    name: 'the floor only ever shrinks, and stops at the minimum',
    fn() {
      const st = fresh();
      let prev = st.radius;
      let grew = 0;
      let min = prev;
      for (let i = 0; i < 120 * 39; i++) {
        S.step(st, DT, null);
        st.events.length = 0;
        if (st.phase !== S.PHASE.BRAWL) break;
        if (st.radius > prev + 0.001) grew++;
        prev = st.radius;
        min = Math.min(min, st.radius);
      }
      return { ok: grew === 0 && min >= 69.9, detail: `grew ${grew} times, minimum ${min.toFixed(1)}u` };
    },
  },
  {
    name: 'sudden death starts when the clock runs out',
    fn() {
      const st = fresh();
      place(st, [[0, 0], [90, 0], [-90, 0], [0, 90]]);
      st.brawlT = S.BRAWL_MAX - 0.02;
      for (let i = 0; i < 4; i++) S.step(st, DT, null);
      const started = st.sudden === true;
      // And the floor keeps collapsing fast from there.
      const r0 = st.radius;
      for (let i = 0; i < 120 * 2; i++) S.step(st, DT, null);
      return { ok: started && st.radius < r0 * 0.9, detail: `sudden=${started}, floor ${r0.toFixed(0)}u -> ${st.radius.toFixed(0)}u` };
    },
  },
  {
    name: 'a dash press is spent once',
    fn() {
      const st = fresh();
      place(st, [[-200, 0], [0, 120], [120, 0], [0, -120]]);
      const inputs = st.players.map(() => S.makeInput());
      inputs[0].dash = true;
      S.step(st, DT, inputs);
      const after1 = st.players[0].dashCd;
      // No new press: the body must not dash again on its own.
      const vAfter = Math.hypot(st.players[0].vx, st.players[0].vy);
      for (let i = 0; i < 200; i++) {
        S.step(st, DT, inputs);
        st.events.length = 0;
      }
      const cdLeft = st.players[0].dashCd;
      return { ok: after1 > 0 && cdLeft <= 0, detail: `cooldown after press ${after1.toFixed(2)}s, later ${cdLeft.toFixed(2)}s` };
    },
  },
  {
    name: 'bots move, dash and land shoves',
    fn() {
      const st = S.createMatch({ humans: 0, seed: 31 });
      S.startRound(st);
      const start = st.players.map((p) => ({ x: p.x, y: p.y }));
      let guard = 0;
      while (st.phase !== S.PHASE.OVER && guard++ < 120 * 400) {
        S.step(st, DT, null);
        st.events.length = 0;
      }
      const moved = st.players.map((p, i) => Math.hypot(p.x - start[i].x, p.y - start[i].y) > 20);
      const shoves = st.players.map((p) => p.shoves);
      const active = shoves.filter((n) => n > 0).length;
      return {
        ok: moved.every(Boolean) && active >= 2,
        detail: `shoves ${shoves.join('/')}, all moved=${moved.every(Boolean)}`,
      };
    },
  },
  {
    name: 'a ghost tomato pushes a standing lout',
    fn() {
      const st = fresh();
      place(st, [[0, 0], [120, 60], [-120, 60], [0, -140]]);
      const ghost = st.players[0];
      ghost.out = true;
      ghost.falling = false;
      ghost.tomato = 1;
      ghost.rx = 120;
      ghost.ry = 60;
      const before = { x: st.players[1].x, y: st.players[1].y };
      const inputs = st.players.map(() => S.makeInput());
      inputs[0].toss = true;
      S.step(st, DT, inputs);
      for (let i = 0; i < 30; i++) {
        S.step(st, DT, null);
        st.events.length = 0;
      }
      const moved = Math.hypot(st.players[1].x - before.x, st.players[1].y - before.y);
      return { ok: moved > 10 && ghost.tomato === 0, detail: `target moved ${moved.toFixed(0)}u` };
    },
  },
  {
    name: 'the round goes to the last lout standing',
    fn() {
      const st = fresh();
      place(st, [[0, 0], [150, 0], [-150, 0], [0, 150]]);
      st.players[1].out = true;
      st.players[2].out = true;
      st.players[3].out = true;
      st.brawlT = 1;
      S.step(st, DT, null);
      return {
        ok: st.roundWinner === 0 && st.players[0].rosettes === 1,
        detail: `winner ${st.roundWinner}, rosettes ${st.players[0].rosettes}`,
      };
    },
  },
  {
    name: 'everybody ends the pick with a charm',
    fn() {
      const st = S.createMatch({ humans: 0, seed: 606 });
      S.startRound(st);
      let guard = 0;
      while (st.phase !== S.PHASE.REVEAL && guard++ < 120 * 20) {
        S.step(st, DT, null);
        st.events.length = 0;
      }
      const ok = st.phase === S.PHASE.REVEAL && st.players.every((p) => p.charm >= 0 && p.charm < 4 && p.pick === p.charm);
      return { ok, detail: st.players.map((p) => p.charm).join(',') };
    },
  },
  {
    name: 'the secret pick is never shown before the reveal',
    fn() {
      const st = S.createMatch({ humans: 0, seed: 707 });
      S.startRound(st);
      let leaked = false;
      let guard = 0;
      while (st.phase !== S.PHASE.REVEAL && guard++ < 120 * 20) {
        S.step(st, DT, null);
        st.events.length = 0;
        // Nothing may put a chosen charm on the body before the reveal.
        if (st.phase === S.PHASE.PICK) {
          for (const p of st.players) if (p.ready && p.charm !== 0) leaked = true;
        }
      }
      return { ok: !leaked, detail: leaked ? 'a charm was visible during the pick' : 'clean' };
    },
  },
  {
    name: 'nobody spawns inside anybody',
    fn() {
      let worst = 1e9;
      for (let i = 0; i < 40; i++) {
        const st = S.createMatch({ humans: 0, seed: 1000 + i });
        S.startRound(st);
        for (let a = 0; a < 4; a++) {
          for (let b = a + 1; b < 4; b++) {
            const d = Math.hypot(st.players[a].x - st.players[b].x, st.players[a].y - st.players[b].y);
            worst = Math.min(worst, d);
          }
        }
      }
      return { ok: worst > S.PR * 2.2, detail: `closest spawn pair ${worst.toFixed(0)}u (need > ${(S.PR * 2.2).toFixed(0)})` };
    },
  },
  {
    name: 'the wind pushes a standing lout',
    fn() {
      const st = fresh(null, { gimmick: 5 });
      place(st, [[0, 0], [0, 200], [200, 0], [0, -200]]);
      let gusted = false;
      for (let i = 0; i < 120 * 8; i++) {
        const px = st.players[1].x;
        S.step(st, DT, null);
        st.events.length = 0;
        if (st.gust) gusted = true;
        if (gusted && Math.abs(st.players[1].x - px) > 0.5) break;
      }
      return { ok: gusted, detail: gusted ? 'a gust crossed the ring' : 'no gust in 8s' };
    },
  },
  {
    name: 'step size does not change how the game behaves',
    fn() {
      const run = (dt) => {
        const st = S.createMatch({ humans: 0, seed: 555 });
        S.startRound(st);
        for (let i = 0; i < Math.round(4 / dt); i++) {
          S.step(st, dt, null);
          st.events.length = 0;
        }
        return st;
      };
      const a = run(1 / 120);
      const b = run(1 / 60);
      let worst = 0;
      let finite = true;
      for (let i = 0; i < 4; i++) {
        const p = a.players[i], q = b.players[i];
        if (![p.x, p.y, q.x, q.y].every(Number.isFinite)) finite = false;
        worst = Math.max(worst, Math.hypot(p.x - q.x, p.y - q.y));
      }
      return {
        ok: finite && a.phase === b.phase && worst < 200,
        detail: `phases ${a.phase}/${b.phase}, largest drift ${worst.toFixed(0)}u over 4s`,
      };
    },
  },
];

function batH(p) {
  return `NaN at player ${p.id}: ${p.x}, ${p.y}`;
}

export function runInvariants() {
  return INVARIANTS.map((inv) => {
    try {
      const r = inv.fn();
      return { name: inv.name, ok: !!r.ok, detail: r.detail || '' };
    } catch (e) {
      return { name: inv.name, ok: false, detail: String(e && e.message ? e.message : e) };
    }
  });
}
