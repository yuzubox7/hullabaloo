# Deploying HULLABALOO

Status: **built, tested, pushed. Not yet deployed.** The account's 5 deploys for
2026-12-15 are spent on REMAINS; the allowance resets at **2026-12-16 16:24 Beijing**.
This game needs exactly **1 deploy** (plus publish), so leave 4 spare for REMAINS.

`opengame check .` already passes locally: 9 files, 126,758 bytes, no findings.

## The one command sequence

Run in `/workspace/work/hullabaloo` after 16:24 on 2026-12-16:

```bash
export PATH=/workspace/.tools/node/bin:$PATH
opengame limits                 # confirm deploysPerDay.remaining >= 1
opengame check .
opengame deploy . --wait        # uploads, review runs, private preview plays
opengame status --json          # submission.state should be ready / in review
```

Then publish it straight into the jam, on the party track, as the second and last entry:

```bash
opengame publish . --wait \
  --track party-social-sandbox \
  --models claude \
  --genre party-social-sandbox
```

`--models claude` (Anthropic, llm) is the truthful entry: the game's code, art, type and
sound were made with Claude. No sponsor track applies — nothing here uses ElevenLabs, fal
or Meshy.

Finally confirm what the judges will see:

```bash
opengame status --json          # submission.state = published, live.url present
opengame games                  # both entries listed
```

If `publish` refuses because review is still writing its own words for a first publish,
add `--keep-words` so the title, tagline and description below are used exactly as written.

## What the page should say

- **Title**: HULLABALOO
- **Tagline**: Four louts, one shrinking floor, one secret pick.
- **Description**: (the one in `opengame.json`)

  > Four louts share one shrinking fairground disc. Every round you pick a charm in
  > secret — a feather, an anvil, a hornet, a cork — and then everybody flips at the same
  > moment. Then it is a shove match: ram your rivals over the edge, or watch the floor eat
  > the ground under your feet. Fall, and you get one tomato to hurl at whoever is still
  > standing. Two to four players on one keyboard, or one player against three bots that
  > pick charms, hold grudges and fight dirty.

- **Genre / jam track**: `party-social-sandbox` — "Party, social & sandbox"
- **Controls**: keyboard, mouse (touch also works on phones; the page declares keyboard
  and mouse because that is what the platform lists)
- **Players**: declared `single`, which is what the platform supports for a game with no
  netcode. It is playable alone against three bots, and two to four people can share one
  keyboard. The description says so.

## If something goes wrong

- **Review refuses the build**: `opengame status --json` prints the findings. The usual
  causes are a missing `index.html` entry point (it is there) or an asset that 404s (there
  are no assets).
- **A fix is needed after deploying**: it costs another deploy. Editing and redeploying an
  already-live game publishes by itself once review passes, so the last deploy before
  **2026-12-19 15:59 Beijing** is the version judges play.
- **Wrong track**: `opengame jam track party-social-sandbox` moves the standing entry
  without a deploy.
- **Need the deploy back**: `opengame delete` frees the jam slot, and `opengame rollback`
  restores an earlier release. Neither should be needed.

## What has been verified here, and what has not

Verified on this machine:

- `opengame check .` → ok, 9 files, 126,758 bytes, no findings.
- `npm test` → 30/30 node:test cases pass, including a 12-match all-bot soak.
- `npm run smoke` → the real `src/main.js` boots against a stub DOM, draws, joins,
  starts a match, picks a charm, plays 28 seconds of frames and returns to the title
  without throwing; draw + sim costs 1.45 ms/frame on a software canvas at 1600×900.
- `npm run bench` → every screen medians 1.1–1.4 ms and p95 1.3–1.7 ms; a brawl carrying
  900 particles medians 4.3 ms. (This machine throttles CPU in bursts, so a handful of
  frames in a long run carry scheduler pauses no drawing code caused.)
- `npm run balance` → 60 all-bot matches, no stalls, average match 120 s, average brawl
  9 s, win split 17/10/13/20 across the four seats.

Not verified: nobody has played it by hand on a real keyboard yet, and it has not been
opened in a real browser (this machine has no browser that can reach a local page). The
first thing to do after deploy is play one match in the private preview before publishing.
