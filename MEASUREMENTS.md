# STARFALL SALVAGE — Measurements (Variant A)

Game: top-down 2D star-map exploration. Pilot the salvage ship *Kestrel* across a
seeded star system (the Kestrel Reach): scan 5 worlds, dock to salvage each one,
return to Home Station before fuel or the 3:00 mission clock runs out. Fuel burns
on thrust; gravity slingshots around the star Solen save fuel; docking a world
salvages +25 fuel back. Win: 5/5 charted + home. Lose: fuel 0 (adrift) or clock 0.

## Files (bytes)

| Path | Bytes |
|---|---:|
| game/index.html | 861 |
| game/src/main.js | 5,270 |
| game/src/world.js | 10,788 |
| game/src/render.js | 16,288 |
| game/src/config.js | 3,294 |
| game/src/ship.js | 2,802 |
| game/src/input.js | 3,157 |
| game/src/autopilot.js | 3,224 |
| game/src/shots.js | 2,413 |
| game/src/random.js | 427 |
| game/ total | 48,524 |
| main.ts | 2,290 |
| serve.ts | 2,224 |
| vendor/makefun-game.ts | 56,282 (kit copy, sha256 dc67187521b24025ff952f8c231485a6eb92d6d71d29edd2a08154ffb4376129) |
| LICENSE (MIT, SPDX line 1) | 1,116 |
| .makefun/owner.json | 57 |
| shots.json | 211 |

## Dossier run (main.ts, twice)

- `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts` run twice (out, out2):
  both wrote identical bytes — `diff -r out out2` empty.
- dossier.json: 360,471 bytes, sha256
  `fdda76690161034f97b58047f647a03c43ab7c502d722539995b1377fa6703ae`
- Dossier keys: cover, images, schema, text. No refusals, exit 0.

## Headless sims (Node, real rules + autopilot, /tmp/sim.mjs)

Win sim (autopilot, seed 1): WON in 26.4 s sim time, 5/5 charted, 200 salvage,
fuel 91.5 (min 91.5), thrust 5.6 s, clock 153.5 s left, 5 scans.
Win sims also passed on seeds 7, 42, 99, 1234 (all won, 26–28 s, fuel 91–92).
Loss sim (wasteful pilot, full thrust in circles, seed 1): LOST on fuel at 14.3 s,
0/5 charted, 0 salvage — fuel-out loss proven.

## Browser playtest (Playwright, Chromium headless, 1280x720)

Across all 4 `?shot=` scenes + a plain load: 0 page errors, 0 console errors,
0 failed/external requests.
- Thrust (hold W 1.5 s after Space): ship x 170 → 485 (+315 px), fuel 100 → 89.5,
  velocity 417 px/s. (The script's `moved` flag read false only because its
  `before` snapshot lacked a `y` field — NaN comparison; the ship plainly moved.)
- Turn (hold A 0.7 s): angle 0 → −1.93 rad.
- Keyboard scan (E): ship parked beside VELL, pressed E → VELL scanned, log gained
  a `SCAN:` entry.
- Mouse click-to-scan: ship parked beside KESS, real click on KESS at its canvas
  position → KESS scanned.
- Pause (P): screen `paused`, resumes with P.

## Screenshots (Playwright, real renders, ?shot=<name>&seed=1, JPEG q85)

| File | Bytes | Size | Scene |
|---|---|---:|---|
| 1-start.jpg | 51,412 | 1280x720 | Title / how-to-play panel over the system |
| 2-play.jpg | 59,630 | 1280x720 | Ship mid-flight at TARN, scan pulse answering, HUD + log visible |
| 3-discovery.jpg | 70,169 | 1280x720 | CHARTED: TARN banner + pulse, log entry, docked ship |
| 4-end.jpg | 50,688 | 1280x720 | MISSION COMPLETE, 200 salvage, final log + totals |

All four ≤ 256 KiB, all valid JPEG (SOI marker checked). Cover (1-start.jpg) is
legible at small size: title, ship, station, planets, rules and controls all read.

## Bugs found and fixed during the build

1. `resetWorld` built a throwaway system and never cleared worlds' charted flags —
   a restart would have kept old progress. Fixed: reset flags in place on the same system.
2. `main.js` consumed the SCAN action in `handleActions` before `step()` could see
   it — the E key would never have scanned. Fixed: scan presses queue separately
   (`scanQueued`) and are spent by the next simulation step.
3. The title screen stepped the full world, so the mission clock would have run out
   before launch. Fixed: `stepWorld(..., idle=true)` ages only visuals on the title.
4. First autopilot (pure pursuit) circled targets and burned the tank dry on some
   seeds (seed 7 lost). Rewrote as velocity steering — 5/5 seeds now win.
5. `render.js` said "The clock gives you 5:00" after the clock was retuned to 3:00.
   Fixed the text.
6. Balance: first tuning (burn 5/s, clock 300 s) made fuel and clock irrelevant
   (autopilot won with 91 fuel left and 274 s spare). Retuned to burn 7/s,
   clock 180 s, salvage +25 fuel — fuel now bites careless flying (wasteful pilot
   dies in 14 s) while a clean run still wins with margin.

## Honest weaknesses

- The autopilot wins in ~27 s with ~91 fuel left: a careful player faces little
  fuel pressure; the tension lands mostly on first-time players who overshoot and
  over-thrust. The clock (180 s) is the sharper constraint for a new player.
- Planets are static (seeded positions, no orbits): the map does not change while
  you fly it. Gravity around Solen is real but mild — slingshots help, they are
  not required to win.
- The cover's title panel hides the star Solen behind it; the star only shows in
  the play/discovery shots.
- No audio at all (visual pulse only, by design) — a sound-free game by choice.
