[![make.fun · best-survival-game-20261130-2200](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/tpmtling/best-survival-game-20261130-2200/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/tpmtling/best-survival-game-20261130-2200/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)

# Emberwild — Survive the Long Night

An original top-down survival game, built for the [make.fun](https://make.fun/)
best survival game bounty. Gather by day, build a campfire before dark, and
hold the firelight against the wolves that come out at night.

## Play

Open `game/index.html` in desktop Chrome (or serve `game/` with any static
server, e.g. `node serve.ts` → http://localhost:8080). No network, no build
step, no libraries — plain canvas and WebAudio.

- **WASD / arrows** — move
- **Mouse + click** (or **Space**) — chop, mine, pick, fight in the direction you face
- **E** — eat a berry or meat
- **1** — hatchet · **2** — torch (1 wood + 1 fiber) · **3** — campfire (3 wood + 2 stone) · **4** — lean-to shelter (4 wood + 2 fiber)
- **M** — mute · **R** — restart after the night takes you

## The game

- A living meadow: trees, rocks, berry bushes and grass that regrow, a pond, flowers, and weather — light rain and fireflies.
- A full day cycle: dawn, day, dusk, then a night when wolves leave the treeline. Hunger drains; a campfire's warmth heals; a lean-to heals faster.
- Wolves circle firelight and close in on anyone caught away from it. A lit torch keeps them at arm's length. A kill leaves meat.
- Survive as many days as you can. The night gets one wolf bolder each day.

## Layout

- `game/index.html` + `game/src/` — the game: `config.js` (tuning), `world.js` (terrain, day/night), `player.js` (gather, build, eat), `creatures.js` (wolves), `render.js` (canvas, light, HUD), `input.js`, `audio.js` (synthesised effects), `shots.js` (deterministic screenshot scenes), `boot.js` (loop).
- `screenshots/` — four real renders of the game's own code: dawn at the campfire, gathering at noon, the wolves at night, the shelter on day two.
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to `/output` and writes `dossier.json` with the kit's `vendor/makefun-game.ts`.
- `serve.ts` — a tiny static server for local play.

## License

MIT — see `LICENSE`.
