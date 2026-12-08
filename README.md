# Slagworks

A pinball table set on the tapping floor of a steel mill at night. Brass ladles, cast-iron
crucibles and a river of molten metal score the shift; three balls, no tilt.

[![make.fun](https://make.fun/badge/best-pinball-game-20261208-1600.svg)](https://make.fun/bounty/best-pinball-game-20261208-1600)
[![rank](https://make.fun/badge/best-pinball-game-20261208-1600/gripeinst/slagworks/rank.svg)](https://make.fun/bounty/best-pinball-game-20261208-1600)
[![reward](https://make.fun/badge/best-pinball-game-20261208-1600/gripeinst/slagworks/reward.svg)](https://make.fun/bounty/best-pinball-game-20261208-1600)

## Play

Open `game/index.html` from any static server (or `node ../tools/serve.mjs game 8080` and visit
http://127.0.0.1:8080). Nothing is fetched: no library, no font, no network request.

- `←` `→` or `A` `D` — flippers; `Z` `/` also work.
- `SPACE`, or a click in the right-hand lane — pull the plunger, release to fire.
- Click the table — the left half flips the left flipper, the right half the right one.
- `R` — clock in again.

## The shift

Three crucible bumpers (500), five brass ingots (750 each, and clearing the bank holds a
higher multiplier for 20 seconds), two ladle ramps up to the shared saucer (2,500 + 1,000),
a flywheel spinner (100 a revolution, four a pass), slingshots (100), and a combo multiplier
up to 5x on consecutive shots. Three saucer hits start TAP OUT multiball. The ball is saved for
the first six seconds of every ball, and each ball ends with a bonus of 1,000 x multiplier x
ingots cleared.

## Repo

`main.ts` copies `game/` and `screenshots/` to the output directory and writes the dossier with
`vendor/makefun-game.ts`; `game/` is plain static ES modules, one job per file:

| file | job |
| --- | --- |
| `game/src/table.js` | table geometry and the collider list |
| `game/src/ball.js` | ball physics, segment and capsule bounces |
| `game/src/flippers.js` | flipper swing, throw and paint |
| `game/src/devices.js` | bumpers, ingots, spinner, saucer, ramps |
| `game/src/modes.js` | scoring, ball save, multiball, bonus |
| `game/src/paint.js` | the painted bed and panel plates |
| `game/src/ui.js` | score panel, shift log, banners, shift board |
| `game/src/shots.js` | the three staged screenshot scenes |
| `game/src/main.js` | boot, loop, input, paint order |

MIT licensed.
