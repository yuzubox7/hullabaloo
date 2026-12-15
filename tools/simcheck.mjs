// Quick balance/stability probe: plays whole bot matches headlessly.
import * as S from '../src/sim.js';

const dt = 1 / 120;
const matches = Number(process.argv[2] || 40);

function runMatch(seed, difficulty = 'fair') {
  const st = S.createMatch({ seed, humans: 0, difficulty });
  S.startRound(st);
  let frames = 0;
  const roundLens = [];
  let lastRound = 0;
  while (st.phase !== S.PHASE.OVER && frames < 120 * 400) {
    S.step(st, dt, null);
    st.events.length = 0;
    frames++;
    if (st.round !== lastRound) { lastRound = st.round; }
    if (st.phase === S.PHASE.RESULT && st.phaseT < dt * 1.5) roundLens.push(st.brawlT);
    for (const p of st.players) {
      if (!Number.isFinite(p.x) || !Number.isFinite(p.y) || !Number.isFinite(p.vx)) {
        throw new Error('NaN at seed ' + seed + ' round ' + st.round);
      }
    }
  }
  return { st, frames, roundLens, seconds: frames * dt };
}

const wins = [0, 0, 0, 0];
const charmWins = [0, 0, 0, 0];
let timeSum = 0, maxTime = 0, fallen = 0, shoves = 0, tossed = 0;
let rlAll = [];
for (let i = 0; i < matches; i++) {
  const { st, seconds, roundLens } = runMatch(1000 + i * 7);
  wins[st.matchWinner] = (wins[st.matchWinner] || 0) + 1;
  timeSum += seconds; maxTime = Math.max(maxTime, seconds);
  rlAll = rlAll.concat(roundLens);
  for (const p of st.players) {
    charmWins[p.charm]++;
    shoves += p.shoves;
  }
}
const avg = (a) => (a.reduce((x, y) => x + y, 0) / a.length).toFixed(2);
console.log('matches', matches);
console.log('win split', wins.join(' / '));
console.log('avg match seconds', (timeSum / matches).toFixed(1), 'max', maxTime.toFixed(1));
console.log('avg brawl seconds', avg(rlAll), 'n', rlAll.length);
console.log('shoves per match', (shoves / matches).toFixed(1));
