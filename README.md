[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/sudah-lah/nova-chart/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/sudah-lah/nova-chart/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

# NOVA CHART — Chart the Uncharted

A space exploration game for make.fun's "Make the best space exploration game" bounty ($175).

You are the pilot of the survey ship **Kestrel-9**, chartered to map a procedurally generated star chart in 12 mission days. Fly with thrust and drift, set autopilot waypoints with the mouse, scan for hidden sites, and survey planets to collect samples and credits — but every burn costs fuel, and the clock never stops.

## How to play

- **WASD / arrows** — thrust (inertia and drift; fuel burns while you thrust)
- **Click** — set an autopilot waypoint; the ship steers itself there
- **Space** — scan pulse: resolves nearby sites and shows what waits there (costs 2 fuel)
- **E** — hold beside a site to survey it (2.5 s, ship must be slow and close)
- **F / R** — at a depot: buy fuel (2 cr) / repair hull (3 cr)
- **P** — pause, **Enter** — start / restart

## What matters

- **Fuel** — thrust burns it, gas giants let you scoop it free, depots sell it. Empty tanks mean a rescue tug, a fee, and a lost day.
- **Time** — 12 days, 40 seconds each. When day 12 ends, the charter is tallied.
- **Discoveries change the next move** — an ancient beacon reveals a hidden system, a derelict ark refits your tanks (+25 fuel capacity), a gas giant refuels you.
- **Hazards** — asteroid fields damage the hull, nebulae drag the ship and dim the stars.
- **Score** — samples × 10 + credits + discoveries × 25 + systems charted × 50.

## Files

- `game/index.html` — the page; `game/src/` is split by one clear job each: `config` (tuning), `random` (seeded RNG), `map` (chart generation), `planets` (discovery content), `resources` (fuel/credits/samples/hull/clock), `log` (discovery log), `ship` (physics + autopilot), `input` (keyboard + mouse), `render` (all drawing), `audio` (WebAudio bleeps), `world` (the charter rules), `shots` (screenshot scenes), `main` (loop + screens).
- `main.ts` — hands the game in: copies `game/` and `screenshots/` to `/output` and writes `dossier.json`.
- `screenshots/` — 3–4 renders of the game itself, taken with Playwright Chromium.
