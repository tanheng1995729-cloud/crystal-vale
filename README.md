# Crystal Vale — Open World Quest

A self-contained browser open-world game. No build step, no network requests:
serve this folder statically and open `game/index.html`.

## How to play
Elder Mira of the village asks you to recover the **5 Sky Crystals** scattered
across the vale — in the pine forest, the northern meadow, the rocky peaks
(guarded by the Crystal Guardian), the lakeshore and the central crossroads —
then bring them back to her.

- **WASD / Arrow keys** — move (camera follows you across the 3400×2500 world)
- **Mouse** — aim, **Click / J** — sword attack
- **Shift / Space** — dash (uses stamina)
- **P / Esc** — pause, **R** — restart, **Enter** — start
- **Touch** — left thumbstick to move, tap right side to attack

Features: five biomes (forest, meadow, village, lake, peaks) with roads and
landmarks, slime/wolf/guardian enemy AI, quest tracker with objective arrow,
minimap, day–night cycle, particles, synthesized WebAudio sound effects,
health/stamina HUD, start/pause/win/death screens. Healing: rest in the village.

## Layout
- `game/` — the static game (`index.html` + `src/main.js`), fully offline
- `main.ts` — entry program that copies `game/` + `screenshots/` to `/output`
  and writes `dossier.json` via `vendor/makefun-game.ts`
- `screenshots/` — real renders of the game (first is the cover)
- `serve.ts` — local static server: `node serve.ts`, then http://localhost:8080

License: MIT (see `LICENSE`).
