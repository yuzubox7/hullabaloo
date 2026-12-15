// Node test suite. `npm test` (or `node --test tests/`) runs it with no dependencies.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as S from '../src/sim.js';
import { INVARIANTS } from '../src/invariants.js';

for (const inv of INVARIANTS) {
  test(inv.name, () => {
    const r = inv.fn();
    assert.ok(r.ok, `${inv.name}: ${r.detail}`);
  });
}

// --- unit-level checks that do not need a whole match -----------------------

test('the charm table is complete and self-consistent', () => {
  assert.equal(S.CHARMS.length, 4);
  for (const c of S.CHARMS) {
    assert.ok(c.name && c.line, 'every charm has a name and a line');
    assert.ok(c.mass > 0 && c.speed > 0 && c.dashCd > 0);
  }
  assert.equal(S.GIMMICKS.length, 6);
  for (const g of S.GIMMICKS) assert.equal(g.botPref.length, 4);
});

test('difficulty presets get harder, never easier', () => {
  assert.ok(S.DIFFICULTY.chill.think > S.DIFFICULTY.fair.think);
  assert.ok(S.DIFFICULTY.fair.think > S.DIFFICULTY.fierce.think);
  assert.ok(S.DIFFICULTY.chill.aim > S.DIFFICULTY.fierce.aim);
});

test('a match opens with a full table and a calm first round', () => {
  const st = S.createMatch({ seed: 1 });
  assert.equal(st.players.length, 4);
  assert.equal(st.players[0].human, true);
  assert.equal(st.players[1].human, false);
  assert.ok(st.players[1].bot, 'seats without a person get a bot');
  S.startRound(st);
  assert.equal(st.round, 1);
  assert.equal(st.gimmick, 0, 'round one never throws a gimmick at a new table');
  assert.equal(st.phase, S.PHASE.ANNOUNCE);
});

test('human slots can be any combination', () => {
  const st = S.createMatch({ seed: 2, humanSlots: [false, true, false, true] });
  assert.deepEqual(st.players.map((p) => p.human), [false, true, false, true]);
  assert.ok(st.players[0].bot && st.players[2].bot);
  assert.ok(!st.players[1].bot && !st.players[3].bot);
});

test('the match is five rounds, first past the post', () => {
  assert.equal(S.ROUNDS, 5);
  const st = S.createMatch({ humans: 0, seed: 8 });
  S.startRound(st);
  let guard = 0;
  while (st.phase !== S.PHASE.OVER && guard++ < 120 * 400) {
    S.step(st, 1 / 120, null);
    st.events.length = 0;
  }
  assert.equal(st.phase, S.PHASE.OVER);
  const total = st.players.reduce((n, p) => n + p.rosettes, 0);
  assert.ok(total >= S.ROUNDS, `all rosettes handed out (${total})`);
  const best = Math.max(...st.players.map((p) => p.rosettes));
  assert.equal(st.players[st.matchWinner].rosettes, best);
});

test('a charm pick can be changed before the reveal', () => {
  const st = S.createMatch({ humanSlots: [true, true, true, true], seed: 3 });
  S.startRound(st);
  // Jump straight to the pick.
  st.phase = S.PHASE.PICK;
  st.phaseT = 0;
  st.pickSettle = 0;
  const inputs = st.players.map(() => S.makeInput());
  inputs[0].pick = 1;
  S.step(st, 1 / 120, inputs);
  assert.equal(st.players[0].pick, 1);
  inputs[0].pick = 3;
  S.step(st, 1 / 120, inputs);
  assert.equal(st.players[0].pick, 3, 'second press replaces the first');
});

test('a round with only one body left ends at once', () => {
  const st = S.createMatch({ humans: 0, seed: 4 });
  S.startRound(st);
  st.phase = S.PHASE.BRAWL;
  st.brawlT = 2;
  for (const p of st.players) { p.out = false; p.falling = false; p.x = 0; p.y = 0; }
  st.players[1].out = st.players[2].out = st.players[3].out = true;
  st.players[0].x = 100;
  S.step(st, 1 / 120, null);
  assert.equal(st.phase, S.PHASE.RESULT);
  assert.equal(st.roundWinner, 0);
  assert.equal(st.players[0].rosettes, 1);
});

test('an empty table is a draw, not a crash', () => {
  const st = S.createMatch({ humans: 0, seed: 5 });
  S.startRound(st);
  st.phase = S.PHASE.BRAWL;
  st.brawlT = 2;
  for (const p of st.players) { p.out = true; p.falling = false; }
  S.step(st, 1 / 120, null);
  assert.equal(st.phase, S.PHASE.RESULT);
  assert.equal(st.roundWinner, -1);
  assert.equal(st.players.reduce((n, p) => n + p.rosettes, 0), 0);
});

test('the loop survives absurd frame times', () => {
  const st = S.createMatch({ humans: 0, seed: 6 });
  S.startRound(st);
  for (let i = 0; i < 400; i++) {
    S.step(st, 5, null); // five seconds in one gulp
    st.events.length = 0;
    for (const p of st.players) {
      assert.ok(Number.isFinite(p.x) && Number.isFinite(p.y));
    }
  }
});

test('events are emitted for the sounds the shell plays', () => {
  const st = S.createMatch({ humans: 0, seed: 7 });
  S.startRound(st);
  const seen = new Set();
  let guard = 0;
  while (guard++ < 120 * 60 && seen.size < 6) {
    S.step(st, 1 / 120, null);
    for (const e of st.events) seen.add(e.type);
    st.events.length = 0;
  }
  for (const want of ['round', 'lock', 'reveal', 'brawl', 'dash', 'hit']) {
    assert.ok(seen.has(want), `expected a ${want} event, saw ${[...seen].join(',')}`);
  }
});

test('a long bot soak stays stable', () => {
  for (let k = 0; k < 12; k++) {
    const st = S.createMatch({ humans: 0, seed: 4000 + k * 31, difficulty: k % 2 ? 'fierce' : 'chill' });
    S.startRound(st);
    let guard = 0;
    while (st.phase !== S.PHASE.OVER && guard++ < 120 * 400) {
      S.step(st, 1 / 120, null);
      st.events.length = 0;
    }
    assert.equal(st.phase, S.PHASE.OVER, `match ${k} finished`);
    assert.ok(st.matchWinner >= 0, `match ${k} had a winner`);
  }
});
