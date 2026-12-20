# DAWN COURIER — Archipelago Run

[![make.fun · best-flight-game-20261219-1200](https://make.fun/badge/best-flight-game-20261219-1200.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![rank](https://make.fun/badge/best-flight-game-20261219-1200/ArwaniSuhud/flight-dawn-20261219/rank.svg)](https://make.fun/bounty/best-flight-game-20261219-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![reward](https://make.fun/badge/best-flight-game-20261219-1200/ArwaniSuhud/flight-dawn-20261219/reward.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)

Entry for the make.fun bounty [best-flight-game-20261219-1200](https://make.fun/bounty/best-flight-game-20261219-1200).

A dawn delivery flight over a small island archipelago, built as a single
static web page: Canvas 2D, ES modules, procedural WebAudio, no assets,
no network requests, no build step.

![Cover screenshot](screenshots/1-cover.jpg)

## The mission

You fly the morning mail run. Thread the **five glowing rings** in order —
the gold ring is next, the arrow around your flight-path marker points to
it, and the minimap tracks the whole course — then **land on the island
runway**: gear comes down automatically on short final, approach flashers
and PAPI lights guide you in. Score comes from ring centring, a gentle
touchdown near the centreline, a slow arrival, and a quick run.

Watch your speed: haul the nose up too slowly and the wing stalls — nose
down, add power. The lagoon and the island trees are unforgiving.

## Controls

| Input | Action |
| --- | --- |
| `←` `→` or `A` `D` | Bank left / right (banking turns the aircraft) |
| `↓` `↑` or `S` `W` | Climb / dive (stick back climbs, stick forward dives) |
| `Shift` / `Ctrl` (or `+` / `-`) | Throttle up / down |
| Mouse | Steer — move the pointer to bank and pitch |
| `Space` / click | Take off from the title screen |
| `P` or `Esc` | Pause / resume |
| `R` | Restart the run |

## The world

A chase view over recognisable dawn terrain: a glittering sea under a
rising sun, sand-fringed islands with palm groves, pine forest, a harbour
town with lit windows and moored boats, striped lighthouses sweeping their
beams, snow-capped mountains with a river running to the coast, and the
runway island with its tower, hangar, edge lights and sequenced approach
flashers. The courier plane is in frame throughout — cream-and-coral
livery, spinning propeller blur, glass canopy catching the sunrise, red /
green / white navigation lights and a blinking beacon.

The HUD carries altitude and speed tapes, a compass ribbon with digital
heading, an archipelago minimap, a target cue with distance, and a lit
cockpit panel: attitude indicator, RPM, vertical speed and fuel gauges,
throttle bar, gear lights and engine readout.

Sound is synthesized live (engine hum tied to throttle, wind, ring chimes,
stall warning, landing fanfare) and starts after your first key press or
click.

## Run it

Serve the `game/` folder with any static file server and open it in a
desktop browser, for example:

```sh
python3 -m http.server --directory game 8000
# then open the local address it prints
```

Deterministic screenshot poses render the same game code with a frozen
flight model: `?scene=title`, `?scene=ring`, `?scene=coast`,
`?scene=landing`.

## Layout

- `game/index.html` — page shell and canvas
- `game/src/main.js` — game state, flight model, mission logic, render loop
- `game/src/world.js` — sky, sea, islands, rings, runway, projection
- `game/src/plane.js` — the courier aircraft in chase view
- `game/src/hud.js` — instruments, minimap, overlays
- `game/src/input.js` — keyboard and mouse steering
- `game/src/audio.js` — procedural WebAudio
- `main.ts` — copies `game/` + `screenshots/` to the output directory and
  writes `dossier.json` via `vendor/makefun-game.ts`
- `screenshots/` — real renders of the game (cover first)

## License

MIT — see [LICENSE](LICENSE).
