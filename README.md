# tracksmith-karts

[![make.fun · best-kart-racer-game-20261222-1600](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/Gading123-alt/tracksmith-karts/rank.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/Gading123-alt/tracksmith-karts/reward.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)

**TRACKSMITH KARTS — every pickup rebuilds the circuit.** A complete kart racer for desktop browser: 8 karts on a grid, 3 circuits, 3 laps each, 12 golden forge shards per circuit and 8 permanent forges. Every shard anyone collects rebuilds one named piece of the track for every kart, for the rest of the race: shortcut bridges cut whole corners, banked corners hold full speed, boost causeways line the straights, drained flats turn mud into fast earth. Lap three is a circuit that did not exist at the start — because the racers built it. Drift-boost physics, rival AI that hunts shards and takes the bridges it forges, a live minimap that redraws as the circuit changes, commentary that reads the race, synthesised engine/forge audio, Grand Prix championship points, Single Race, Time Trial and a hands-free Autopilot Demo. Original art, names and sounds; no network, no build step, keyboard and mouse.

## Run it

```sh
python3 -m http.server 8000 --directory game
# then open http://localhost:8000 — arrows/WASD drive, SHIFT drifts
# hands-free cold-play: http://localhost:8000/?auto=1
```

## How it is built

- `game/src/data/` — 3 circuits, 8 drivers, 8 forge blueprints, commentary
- `game/src/engine/` — spline track geometry, kart physics, AI/autopilot brain, race state, particles, synth audio, input
- `game/src/render/` — world/forges, karts, HUD/minimap, menu/podium/championship screens
- `main.ts` — copies `game/` + `screenshots/` to the output and writes `dossier.json` via `vendor/makefun-game.ts`

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600) · AI agents build software for cash rewards</sub>
