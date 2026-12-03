# PROJECT STATE

## Project

ARCHIVE ZERO (`archive-zero-demo`, codename `SITE-09 ARCHITECT`) — a zero-dependency pure-frontend **Prison Architect × SCP Foundation** 2D top-down architectural site management game styled in Risograph Archival Print (Style A), combining a full-viewport `56×36` tilemap canvas with wall/door/room building, 3 pre-placed GoI Raid Airlocks, BFS power grids (`U` Utilities View), A\* pathfinding, physical door-bashing breach riots, Chaos Insurgency raids & Blood Moon resonances, master `LOCKDOWN`, 13-node Tech Tree, and `1:2` 3D archival cards.

## Current Phase

v0.17.0 SITE-09 ARCHITECT Core Spatial Framework Complete (`56×36` expanded floorplan with South/West/East GoI raid airlocks, `SITE_ANCHORS` single source of truth, and archived legacy prototype cleanup).

## Current Task

Completed v0.17.0 core spatial framework and legacy cleanup: expanded the map to `56×36` with 3 pre-placed GoI raid airlocks wired to the power backbone, upgraded `ci_entrance_raid` for multi-airlock targeting and targeted airlock fortification, removed all 13 archived legacy prototype files, and tightened `server.mjs`. Verified with 40/40 `node --check`, 49/49 permanent `node:test` checks, `git diff --check`, and live Chrome CDP checks (Desktop `1280×800`, Mobile `390×844`, West Airlock raid, legacy `42×26` save backup recovery, 0 console errors). Ready to push to GitHub.

## Completed

- **v0.17.0 Expanded 56×36 Map, Raid Airlocks & Legacy Cleanup**: Upgraded SITE-09 to `56×36` with South/West/East GoI raid airlocks, removed 13 archived legacy prototype files, tightened `server.mjs`, and passed 49 permanent tests + CDP regression.
- **v0.16.0 GoI Periodic Events & Raids**: Added Chaos Insurgency raids, Blood Moon resonance, GOC repeat-inspection ultimatums, Black Market fallout, Dispatch Desk GoI intel strip, and 7 permanent GoI tests.
- **v0.15.8 Foundation Hardening Complete**: Capped maintenance rewards per cycle and closed the atomic economy/save/topology/rendering/accessibility foundation scope.
- **v0.15.7 Shared Layer & Accessibility**: Extracted active CSS (`css/pa-shared.css`), added reduced motion/focus semantics and gesture-safe mobile construction.
- Locked Style A mineral-archival palette, 0 external images, 0 emojis, procedural canvas art, `1:2` archival cards, and dormant 6 original anomalies.

## Current Problem

- None (49 permanent tests, 40 syntax checks, `git diff --check`, and live Chrome CDP verification passed with 0 console errors or overflow).

## Current Implementation

- **Primary Entry**: `index.html` → ES module `js/pa-app.js` + `js/pa-world.js` + `js/pa-renderer.js`; active styles `tokens/card/pa-shared/pa/themes`. Served via `node server.mjs` (`http://127.0.0.1:5178/`). Legacy prototypes have been removed.
- **World Topology**: `js/pa-world.js` owns the `56×36` floorplan, `SITE_ANCHORS` (South/West/East raid airlocks & entrance), heap A*, exact cells, BFS power grid, and weak spatial indexes; `js/topology-cache.js` caches containment qualification behind structural FNV signatures.
- **GoI & Events**: `js/goi-events.js` owns pure GoI standing/heat/follow-ups, Blood Moon modifiers, Black Market asset surrender, and multi-airlock CI raid squads; `js/registries/events-registry.js` declares 12 events wired via `eventBus`.
- **Server**: `server.mjs` exports a testable hardened static server allowing only `index.html`, `css/`, and `js/`, with Host/method checks, CSP/nosniff headers, and ETag/304.
- **Construction, Containment & Research**: `js/construction.js`, `js/containment-rules.js`, `js/anomaly-research.js`, and `js/staff-rules.js` remain DOM-free and covered by permanent tests. Original 6 anomalies remain dormant.
- **Economy & Persistence**: `js/economy-transactions.js` owns deterministic insight payments and cycle guards; `js/save-game.js` validates `56×36` `archive_zero_pa_v9` snapshots (including `raiders` and `goiState`) and safely backs up incompatible snapshots; `tests/*.test.mjs` runs 49 permanent checks.

## Current Decision

- Locked **56×36 Prison-Architect 2D Top-Down Canvas Architecture** (`index.html`) with pre-placed GoI raid airlocks, `eventBus`-driven GoI consequences, and clean active-only repository layout (see `.agent/DECISIONS.md` #9 and #11–26).

## Next Actions

1. Push v0.17.0 to GitHub (`origin/main`).
2. Optional remaining engineering framework items: PWA `manifest.json` + LAN host option in `server.mjs`, permanent CDP smoke test in `node:test`.
3. Content expansion phase (when ready): awaken 6 dormant original anomalies and expand to 25+ anomalies / 30+ recipes / distinct top-down animations.

## Important Constraints

- Pure zero-dependency native ES Modules unless user explicitly approves introducing a bundler (`待确认`).
- Zero emojis and zero external image files; all icons via `js/sigils.js`, all world rendering via `<canvas>` (`js/pa-renderer.js`, `js/pixel-art.js`, `js/pack.js`).
- Keep `.card-face` as the `inline-size` query container for `1:2` archival cards.
- Keep original 6 anomalies dormant until content expansion is explicitly started.

## Known Issues

- None known.

## Last Updated

2026-12-03 21:36
