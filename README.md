# HULLABALOO

**Four louts. One shrinking floor. One secret pick.**

A same-screen party brawl for 1–4 players, played in a desktop browser. Every round you
choose a charm in secret, everybody flips at once, and then twenty seconds of shoving
decides who keeps their footing on a fairground disc that is being eaten from the edge.

Made for **OpenGame Game Jam #1** in the *Party, social & sandbox* track. No build step,
no dependencies, no network: open `index.html` and play.

---

## The idea

Most couch brawls are decided by who is fastest on the stick. HULLABALOO puts a decision
in front of every round that the whole table makes at the same time and cannot see:

1. **The floor announces a trick.** Greased boards, a calliope that spins the disc, a
   floor that eats its own edge twice as fast, gusts of wind that pick a side.
2. **Everyone picks a charm in secret** with a direction key. The screen only ever shows
   *that* you have chosen — never what. You can change your mind until the ring closes,
   and watching somebody's hands is part of the game.
3. **The reveal flips all four at once.** Now the table knows: she took the anvil, so
   nobody is moving her, and he took the hornet, so stay out of his lane.
4. **Then it is just shoving.** Last lout standing takes the rosette. The floor shrinks
   the whole time; when the clock runs out it collapses fast and the ring empties itself.

Falling is not the end of your round. Every player who goes over the edge gets **one
tomato** to steer across the ring and drop on whoever is still standing, so the fallen
spend the rest of the round meddling instead of watching.

Most rosettes over five rounds wins the match. A tied match plays on until somebody is
ahead.

## The four charms

| Charm | What it does | What it costs you |
| --- | --- | --- |
| **PLUME** | Fastest feet on the floor, fastest dash recovery | You are light: every shove sends you further |
| **ANVIL** | Enormous mass; you take about half the knockback | Slow, slow dash, and a floor that eats its edge |
| **HORNET** | The dash lands like a dropped piano | No defence — you are a normal body with a hammer |
| **CORK** | The floor spits you back from your first fall | The weakest shove in the fair |

Charms are read at a glance: a feather, an anvil plate, hornet horns, a cork hat.

## The six floors

`CALM AFTERNOON` · `GREASED FLOOR` · `BOUNCY CASTLE` · `THE CALLIOPE SPINS` ·
`THE FLOOR IS HUNGRY` · `GUSTY AFTERNOON`

Round one is always calm, so a new table learns the shoving before the tricks start.

## Controls

| | Move | Dash / shove | Pick a charm |
| --- | --- | --- | --- |
| **P1** | `W A S D` | `F` | `W A S D` |
| **P2** | arrow keys | `/` | arrow keys |
| **P3** | `I J K L` | `U` | `I J K L` |
| **P4** | numpad `8 4 5 6` | numpad `0` | numpad `8 4 5 6` |

On the title screen, each player presses their **dash key** to join; `Enter` starts the
match with bots filling every empty seat. `D` cycles bot difficulty (Chill / Fair /
Fierce), `H` opens the rules, `M` mutes, `Esc` returns to the title, `Enter` at the end of
a match takes a rematch.

On a phone or tablet, tap once to play as P1 against three bots: drag the left half of the
screen to move, tap the right half to dash, and tap a charm card to pick it.

## How it is built

Zero dependencies and no build step. Plain ES modules, one Canvas 2D surface, and every
sound synthesised at runtime with WebAudio (no audio files, nothing fetched).

```
index.html          the only page; one <canvas>
style.css           the page around it
src/sim.js          the whole game: physics, charms, gimmicks, rounds, bots. No DOM.
src/render.js       the whole visual layer: sky, ring, bodies, HUD, every screen
src/fx.js           particles, confetti and floating shout words
src/audio.js        the synth: a calliope loop plus a sound for every event
src/main.js         input, the fixed-step loop, and sim events -> sound + confetti
src/invariants.js   the gameplay invariants, shared by the Node tests and tests.html
tests/sim.test.mjs  node:test suite (30 tests)
tests.html          runs the same invariants in the browser
tools/              headless capture, browser-shell smoke test, balance probe
```

- **The simulation is pure.** `sim.js` has no DOM and no globals; everything random comes
  from a seed carried on the state, so a match can be replayed exactly. That is what lets
  the tests play thousands of bot matches in a second and what lets the capture tool draw
  a real frame without a browser.
- **One clock, fixed step.** The shell runs the sim at 120 Hz regardless of display rate
  and clamps a long frame instead of spiralling.
- **Hitstop and shake on the hit frame.** A landed shove freezes the simulation for 50 ms
  while rendering continues, kicks the camera away from the contact, and drops an impact
  star and a shout on the same frame.
- **Bots use the human input path.** A bot writes the same `{mx, my, dash}` an input
  device writes and is subject to the same mass, cooldown and rim risk. They pick charms
  from the gimmick and from what threw them out last round.
- **Type is drawn, not typed.** The display face is a 5×7 alphabet rendered from
  rectangles and cached per glyph, so no system font appears anywhere in the game.

### Tests

```bash
npm test          # 30 node:test cases: invariants, units, a 12-match bot soak
npm run smoke     # boots src/main.js against a stub DOM and plays it with real key events
npm run shots     # renders the screens headlessly to tools/out/
npm run balance   # plays 60 bot matches and prints the win split and round length
npm run bench     # frame cost per screen, steady state
```

`tests.html` runs the gameplay invariants in the browser, if you want to see the game
prove itself rather than take our word for it.

The invariants cover: determinism from a seed, every match reaching a winner, every round
resolving inside the hard cap, no NaN or escaped bodies across a full match, Plume
outrunning Anvil, Hornet shoving further than Plume, Anvil resisting knockback, Cork saving
exactly one fall, the floor only ever shrinking and stopping at its minimum, sudden death
starting on time, a dash press being spent once, bots moving and landing shoves, a ghost's
tomato pushing a standing lout, the last lout standing taking the round, everybody ending
the pick with a charm, no charm being visible before the reveal, nobody spawning inside
anybody, the wind moving a standing body, and a different step size not changing how the
game behaves.

## Known limits

- Four players need one keyboard, so seats 3 and 4 want a full keyboard with a numpad.
- There is no online play and no netcode; this is a couch game.
- Bots are good at shoving and bad at alliances. They do not team up on the leader, which
  a table of people will.
- Balance numbers come from headless bot matches, not from a full table of people. Across
  two fresh samples of 60 all-bot matches at Fair the four seats won 17/10/13/20 and
  20/10/18/12 — a spread wider than the sample can justify tuning away, and worth a second
  look once real players have taken those seats.
- The average brawl is about 8 seconds, so most rounds are decided by shoving rather than by
  the floor closing in. Long rounds are where the shrinking floor does its work.

## Licence

MIT. See `LICENSE`.
