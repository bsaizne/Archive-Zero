# PROJECT STATE

## Project

ARCHIVE ZERO (`archive-zero-demo`, codename `SITE-09 ARCHITECT`) — a zero-dependency pure-frontend **Prison Architect × SCP Foundation** 2D top-down architectural site management game, combining a full-viewport `56×36` tilemap canvas with multi-room zoning, capacitor-backed electrical load grids (`U`), CCTV surveillance (`V`), sector Deployment & autonomous staff (`D`), 3 GoI Raid Airlocks, O5 Grants & Voluntary Intake, physical breach riots & Blood Moons, master `LOCKDOWN`, 13-node Tech Tree, and `1:2` 3D archival cards.

## Current Phase

v0.21.0-beta UI Shell Overhaul Complete — Prison-Architect chrome, catalog-paper tips, system font stacks and 47 solid pictograms (`node --check` 54 files + `node --test` 80 checks passed). The two-floor site (G0 surface / B1 underground) is approved but not started.

## Current Task

Planning finished and handed over. The approved M0–M5 two-floor plan lives in `.agent/TODO.md` and `.agent/DECISIONS.md` #30; no code for it has been written yet.

## Completed

- **v0.21.0 UI Shell Overhaul**: Chrome follows Prison Architect — corner square controls, a centered dark status strip of icon+number pairs with semantic colors, blueprint square toolbar buttons with labels and red emergency blocks, one tabbed dossier window per site system, and dark flat buttons. All tips (ticker, briefing, context pill, hover tooltips) use catalog-card stock. Fonts are system-only stacks (Segoe UI + Noto Sans SC/DengXian; cards Courier New + DengXian); no font files are bundled. `js/sigils.js` was rebuilt in place from etched outlines to 47 solid pictograms with no duplicate glyphs across the HUD and toolbar.
- **Phase C (`v0.20.0`)**: 4 manual save slots with validated envelopes, JSON export/import, a confirmed New Run dialog with 4 difficulty presets, staged loads guarded by `suppressAutoSave`, and difficulty-aware economy/pressure/SAN/raid scaling.
- **Phase B & Version Badge (`v0.19.0`)**: Physical containment hardware (`obj_damper`, `obj_cryo_vent`), combat temp-unlock, staff `HP / SAN / 士气`, interactive dispatch queue and follow-up chains.
- **Phase A Core-Loop & Organic Economy Overhaul**: Real payroll + power upkeep, stipend multipliers, manned research lab income, ledger/objectives popovers, 3-cycle deficit takeover, `3×` speed and transfer arrival feedback.
- **v0.18.1 / v0.18.0**: Three-level bottom toolbar and the full Prison Architect core skeleton (rooms, power load, Deployment, Grants, Intake, danger thermometer).

## Current Problem

- The dossier tab-switch click path is verified statically (16 tab targets across 4 windows) but was never click-tested in a browser; the temporary CDP check scripts kept hanging and were abandoned.

## Current Implementation

- **Primary Entry**: `index.html` → `js/pa-app.js` + `js/pa-world.js` + `js/pa-renderer.js`; active styles `tokens/card/pa-shared/pa/themes`. Served via `node server.mjs` (`http://127.0.0.1:5178/`).
- **UI Shell**: `css/tokens.css` owns the chrome/card palettes and font stacks; `css/pa-shared.css` owns flat buttons, backdrops and window shells; `css/pa.css` owns the Phase D HUD, blueprint toolbar, dossier tabs and catalog-card tips; `js/pa-app.js` owns HUD rendering, `hydrateIcons` (`data-ico` sigil hydration), `setupTooltips` (title → catalog card) and the dossier tab listener; `js/sigils.js` owns the 47 solid pictograms.
- **World & Systems**: `pa-world.js` (`56×36` tiles, `SITE_ANCHORS`, heap A*, zoning), `pa-renderer.js`, `power-grid.js`, `deployment.js`, `grants-intake.js`, `goi-events.js`, `containment-rules.js`, `anomaly-research.js`, `economy-transactions.js`, `staff-rules.js`, `topology-cache.js`, `simulation-clock.js`, `save-game.js`, `save-slots.js`, `difficulty-registry.js`.
- **Tests**: `tests/*.test.mjs` runs **80 permanent checks across 18 files** via `node --test tests/*.test.mjs`.

## Current Decision

- Locked **56×36 Prison Architect Core Skeleton × SCP Unknown-First Containment** with the 6 original anomalies dormant, plus Phase C slot/difficulty decisions (#28), the v0.21.0 shell language (#29) and the approved two-floor plan (#30, not implemented).

## Next Actions

1. **M0** — status bar grouping (状态 / 资源), thicker separators and a floor-indicator placeholder (`index.html`, `css/pa.css`); about 15 minutes.
2. **M1** — `state.surface`, entity `floor` fields, additive save fields with v9 migration, and an optional portal context in `findPath`.
3. **M2–M5** — rendering and floor switching, cross-floor movement, pre-placed surface content, then surface rules and balance (see `.agent/TODO.md`).
4. Click a dossier tab once manually to confirm window switching.

## Important Constraints

- Pure zero-dependency native ES Modules unless the user approves a bundler (`待确认`).
- Zero emojis and zero external image files; icons via `js/sigils.js`, world rendering via `<canvas>`.
- Keep `.card-face` as the `inline-size` query container for `1:2` archival cards.
- Keep the original 6 anomalies dormant until content expansion is explicitly started.
- Style A (Risograph archival print) governs the world layer and paper tips; the shell chrome is dark industrial by decision #29.
- The two-floor work must stay additive: `state.world` keeps its current shape so the 80 tests and v9 saves keep working.

## Known Issues

- Dossier tab switching is unverified in a browser (see Current Problem).

## Last Updated

2026-12-04 15:02
