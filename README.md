# SKY COURIER — Kurir Udara Kepulauan Terbang

[![make.fun](https://make.fun/badge/best-flight-game-20261126-0057.svg)](https://make.fun/c/best-flight-game-20261126-0057)
[![rank](https://make.fun/badge/best-flight-game-20261126-0057/intan151/makefun-flight-game-01/rank.svg)](https://make.fun/c/best-flight-game-20261126-0057)
[![reward](https://make.fun/badge/best-flight-game-20261126-0057/intan151/makefun-flight-game-01/reward.svg)](https://make.fun/c/best-flight-game-20261126-0057)

A complete, original flight game for the [Make the best flight game](https://make.fun/c/best-flight-game-20261126-0057) bounty on make.fun. Fly a courier plane over a seeded Indonesian archipelago: chase view, lit instruments, rings, parachute crates, fuel, wind, and landings that are judged by how gently you touch down.

## Play

```sh
node serve.ts
# open http://localhost:8080 in desktop Chrome
```

- **↑ / ↓ (W / S)** — throttle
- **← / → (A / D)** — pitch the nose
- **F** — flaps (slows you down for landing)
- **P** — pause, **R** — retry mission, **M** — mute
- Mouse: click the mission buttons and the on-screen controls.

## Missions

1. **Antar Paket** — fly through 5 golden rings in order, then land on the runway at Pulau Kencana.
2. **Badai Kiriman** — gusty wind; catch 8 supply crates on parachutes before they hit the ground.
3. **Pendaratan Senja** — three rings, then the smoothest possible dusk landing.

Climbing costs speed and diving gains it back, so throttle and pitch discipline decide how far a sortie goes. Fuel burns with throttle; rings and crates top it up. A hard touchdown bounces or crashes — a gentle one on the centreline scores up to +500.

## Layout

- `game/index.html` + `game/src/` — the game, plain static files, no network: `config.js` (tuning), `random.js` (seeded RNG), `terrain.js` (islands + runway), `plane.js` (flight model), `missions.js` (rings, crates, scoring), `input.js` (keyboard + mouse), `audio.js` (synthesised WebAudio sounds), `render.js` (sky, sea, terrain, aircraft), `hud.js` (instruments + screens), `shots.js` (scripted screenshot scenes), `main.js` (loop + state machine).
- `screenshots/` — 4 real renders of the game's own code (cover, ring, landing, title).
- `main.ts` — the entrypoint: copies `game/` + `screenshots/` to `/output` and writes `dossier.json` with the vendored make.fun library, then self-checks the dossier bytes.
- `vendor/makefun-game.ts` — the kit's library, unchanged.

## Screenshots

The cover shows the chase view over the islands: the aircraft in frame, instruments lit, the next ring ahead, and ALT / SPD / HDG on the HUD.
