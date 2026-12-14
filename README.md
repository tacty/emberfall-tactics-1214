# Emberfall Tactics

[![make.fun · best-turn-based-tactics-game-20261213-1600](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/tacty/emberfall-tactics-1214/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/tacty/emberfall-tactics-1214/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)

A complete, original turn-based tactics game for make.fun's
"Make the best turn-based tactics game" bounty ($100 shared by the top 50).
Five heroes cross the Ember Ford — a river split by one bridge, cinderwood
on both banks, an old fort on the east road — and rout the six-strong
Ashen Court, warlord included.

Referral code: `kwg9khhh`

## How to play

Open `game/index.html` in a desktop browser (or serve `game/` statically).
No network, no build step, no library — plain ES modules and canvas.

- Click a hero to see its **move range** (blue) over terrain costs:
  cinderwood costs 2 and grants cover, the river and peaks are impassable,
  the fort grants heavy cover and mends its holder each round.
- After moving, strike a foe inside the hero's **weapon ring** (red) —
  archers shoot at 2–3 tiles and cannot fire point-blank, the pyromancer
  blasts at 1–2, the cleric mends an adjacent ally instead. A live
  **damage forecast** shows the blow, the counter, and whether either kills.
- The **turn order** sidebar lists every unit by speed with HP; acted
  units dim. End the turn and the Court plays its phase: each foe scores
  every reachable (tile, target) pairing — damage, kills, cover, counter
  risk, exposure — and advances under cover when nobody is in reach.
- Rout all six enemies to win; lose every hero and the Court keeps the ford.
  `Esc` cancels, `E` ends the turn, `R` restarts, `M` mutes the synth sfx.

## Layout

- `game/index.html` — page, HUD sidebar (objective, turn order, inspect
  card, forecast), title/victory overlay.
- `game/src/config.js` — board geometry, terrain rules, class roster.
- `game/src/map.js` — the Ember Ford map, Dijkstra move ranges, weapon rings.
- `game/src/units.js` — unit construction, exact combat arithmetic, forecasts.
- `game/src/ai.js` — the Ashen Court's scoring brain.
- `game/src/render.js` — all canvas painting: seeded terrain detail,
  vector unit figures with class weapons, overlays, embers, floaters.
- `game/src/audio.js` — WebAudio oscillator sound effects, no audio files.
- `game/src/main.js` — state, turn flow, input, animation, `?shot=` scenes.
- `main.ts` — hand-in: copies `game/` + `screenshots/` to `/output` and
  writes `dossier.json` via the vendored `vendor/makefun-game.ts`.
- `screenshots/` — four real renders of the game (clash, move range,
  title, victory), staged with `?shot=clash|move|title|victory`.

## Hand-in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```
