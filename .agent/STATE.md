# PROJECT STATE

## Project

ARCHIVE ZERO (`archive-zero-demo`, codename `SITE-09 ARCHITECT`) — a zero-dependency pure-frontend **Prison Architect × SCP Foundation** 2D top-down architectural site management game: full-viewport `100×80` tilemap canvas, two floors (B1 underground + G0 surface), multi-room zoning, capacitor-backed power grid (`U`), CCTV (`V`), Deployment & autonomous staff (`D`), O5 Grants & Voluntary Intake, breach riots & Blood Moons, master `LOCKDOWN`, 13-node Tech Tree and `1:2` 3D archival cards.

## Current Phase

Two-floor site complete (M0–M5), map enlarged to Prison Architect's small size (100×80), procedural base materials (M6) and outdoor surface palette (M7) done, terrain cache repaints per dirty tile, D-class supervision tier A (M9) done. Everything since v0.21.0 is **implemented, verified by 109 `node:test` checks and uncommitted**; no browser pass has been done on any of it.

## Current Task

Handover. Nothing is committed: 18 tracked files are modified and 5 new files are untracked (`js/floors.js`, `js/pa-surface.js`, `js/surface-rules.js`, `js/dclass-rules.js`, `tests/two-floor-data.test.mjs`); `style-demos/` is also untracked and was never touched. `agent-context` is not installed in this environment, so the checkpoint could not be run.

## Completed (latest five)

- **M9 D-Class Supervision (tier A)**: D-class personnel are confined to a pre-placed, non-buildable cell block in B1, never wander or self-direct, and only leave under auto-assigned escort (2 guards for intake and ordinary tasks, 3 staff for inspections and suppression); tasks are refused without enough escorts, and inmates are walked back when a task ends or a lockdown starts.
- **Terrain Cache Dirty-Rectangle Repaint**: The per-floor terrain layer is no longer rebuilt whole on every tile edit; each frame compares typed-array tiles and repaints only the changed tile plus its two-tile neighbourhood, and `paintStaticTile()` guarantees a partial repaint matches a full pass.
- **M7 Outdoor Surface Palette**: The surface has Prison-Architect-style separated materials — grass, bare soil, paving stone, dark asphalt with a sidewalk band and lane dashes, water — plus a pond that blocks movement and decorative trees, bushes and rocks; surface tiles and decor persist in saves.
- **M6 Base Materials**: `drawMaterialTile()` gives every tile type a procedural material (rock strata, concrete joints and hairline cracks, lead crosshatch with rivets, industrial studs, ward tile) with deterministic per-tile tone variation; wall tops got formwork detail and doorways a steel frame.
- **M5 Surface Rules & Balance**: Breached anomalies on the surface are revealed and drain hume and funds every pulse; a convoy leaves the motor pool every third cycle and is ambushed when the surface is hostile; a two-step 【撤离】 button sends everyone to the evacuation point and ends the run when the last staffer leaves; GoI raids breach the three surface gates and descend the main shaft.

Older milestones (M0–M4, map expansion #32, single-agent delivery #31, v0.21.0 shell #29, Phases A/B/C) are in `.agent/CHANGELOG.md` and `.agent/DECISIONS.md`.

## Current Problem

- Nothing since v0.21.0 has been verified in a browser; this agent cannot take screenshots, so the visual checks (status strip, strata, floor switch, shaft, surface materials, gate raids, convoy, evacuation, D-class block) are outstanding.
- Dossier tab switching is still only statically verified (16 tab targets across 4 windows); the temporary CDP scripts kept hanging and were abandoned.

## Current Implementation

- **Primary Entry**: `index.html` → `js/pa-app.js` + `js/pa-world.js` + `js/pa-renderer.js`; active styles `tokens/card/pa-shared/pa/themes`. Served via `node server.mjs` (`http://127.0.0.1:5178/`).
- **UI Shell**: `css/tokens.css` (chrome/card palettes, font stacks), `css/pa-shared.css` (flat buttons, backdrops, window shells), `css/pa.css` (HUD, blueprint toolbar, dossier tabs, catalog-card tips); `js/pa-app.js` owns HUD rendering, `hydrateIcons`, `setupTooltips` and the dossier tab listener; `js/sigils.js` owns the 47 solid pictograms.
- **World & Systems**: `pa-world.js` (`100×80` tiles, `SITE_ANCHORS`, shaft portals, D-class cell block, heap A*, zoning), `pa-renderer.js` (dirty-rect terrain cache, procedural materials, surface features and decor), `power-grid.js`, `deployment.js`, `grants-intake.js`, `goi-events.js`, `containment-rules.js`, `anomaly-research.js`, `economy-transactions.js`, `staff-rules.js`, `topology-cache.js`, `simulation-clock.js`, `save-game.js`, `save-slots.js`, `difficulty-registry.js`, `construction.js`.
- **New modules**: `floors.js` (floor ids, membership, toggle), `pa-surface.js` (G0 layout, gates, features, decor, snapshot conversion), `surface-rules.js` (convoy, exposure, zone helpers), `dclass-rules.js` (escort counts, escort picking, cell assignment), `actor-rig.js` (8-direction split-body humanoid rig with gait/breathing + per-anomaly idle motion; pure helpers exported for tests).
- **Tests**: `node --test tests/*.test.mjs` runs **109 permanent checks across 19 files**. In this sandbox the default parallel runner hits `spawn EPERM`; use `node --test --experimental-test-isolation=none tests/*.test.mjs`.

## Current Decision

- Locked **Prison Architect Core Skeleton (100×80, #32) × SCP Unknown-First Containment** with the 6 original anomalies dormant, plus Phase C slot/difficulty (#28), the v0.21.0 shell language (#29), the two-floor plan (#30, M0–M5 done), single-agent delivery (#31), the outdoor surface palette (#34), the terrain cache (#35), D-class supervision (#36, tier A), reachable-first construction dispatch (#37, underground expansion rolls outward from the frontier) a RimWorld-style 8-direction skeletal actor rig with anomaly idle motion (#38) a containment-economy rework (#39: no selling anomalies; protocols as recurring upkeep; research-yield income) event-cash removal + diplomacy-as-intel rework (#40) and a real-tree tech-tree UI (#41).

## Next Actions

1. Run the game in a browser (`node server.mjs`) and visually check the uncommitted work, then commit it.
2. Click a dossier tab once manually to confirm window switching.
3. D-class tiers B (contract term) and C (sub-grades, roll call, ethics copy) from `.agent/TODO.md`.
4. Playtest the difficulty presets and tune `hardened` / `apocalypse` multipliers if the tightened economy proves unplayable.
5. Pick the next expansion: more anomalies and hidden recipes (P2) or a larger map (PA medium 150×120).

## Important Constraints

- Pure zero-dependency native ES Modules unless the user approves a bundler (`待确认`).
- Zero emojis and zero external image files; icons via `js/sigils.js`, world rendering via `<canvas>`.
- Keep `.card-face` as the `inline-size` query container for `1:2` archival cards.
- Keep the original 6 anomalies dormant until content expansion is explicitly started.
- Style A (Risograph archival print) governs the world layer and paper tips; the shell chrome is dark industrial by decision #29. The surface uses saturated outdoor inks with the same flat-ink technique (#34).
- Two-floor work is additive: `state.world` keeps its shape so the permanent tests and v9 saves keep working; legacy 56×36 saves are padded on load.
- D-class personnel are confined and escorted (#36): no autonomy, no wandering, no manual moves, no psych ward.

## Known Issues

- No browser verification of the uncommitted work; dossier tab switching unverified.
- Escorts only shadow their inmate; they do not react to a D-class riot.
- Trees are decorative and do not block routing; water does.
- Underground expansion (#37) is fixed and unit-probed but not browser-verified; distant bedrock is still only diggable once the frontier reaches it (by design — the fix makes the queue roll outward, it does not let engineers reach isolated rock).
- The #38 actor rig and anomaly idle motion are unit-verified but not browser-verified; art feel (8-direction legibility, gait speed, silhouette depth) needs a visual pass.

## Last Updated

2026-12-04 23:12
