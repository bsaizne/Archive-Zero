# PROJECT STATE

## Project

ARCHIVE ZERO (`archive-zero-demo`, codename `SITE-09 ARCHITECT`) — a zero-dependency pure-frontend **Prison Architect × SCP Foundation** 2D top-down architectural site management game styled in Risograph Archival Print (Style A), combining a full-viewport `56×36` tilemap canvas with multi-room zoning, capacitor-backed electrical load grids (`U`), CCTV surveillance (`V`), sector Deployment & autonomous staff (`D`), 3 GoI Raid Airlocks, O5 Grants & Voluntary Intake, physical breach riots & Blood Moons, master `LOCKDOWN`, 13-node Tech Tree, and `1:2` 3D archival cards.

## Current Phase

v0.18.0 SITE-09 ARCHITECT Prison Architect Core Framework Complete (multi-room zoning, power load & capacitor trips, Deployment `[D]` & staff autonomy, O5 Grants & Voluntary Intake, Site Danger Thermometer, and dormant pack modal cleanup).

## Current Task

Completed v0.18.0 PA core framework overhaul: created DOM-free `rooms-registry.js`, `power-grid.js`, `deployment.js`, and `grants-intake.js`, wired multi-room zoning, capacitor/research/armory objects, power overload trips, `[D]` deployment overlay, autonomous staff scheduling, 3-tab Command Desk (`电报调度 / O5 拨款 / 自主接收`), HUD power/danger readouts, and removed dead foil-pack modals. Verified with 47/47 `node --check`, 57/57 permanent `node:test` checks, 0-emoji check, and live Chrome CDP regression (0 console errors or overflow). Ready to push to GitHub.

## Completed

- **v0.18.0 PA Core Framework Complete**: Added 5 functional room types, capacitor power load/overload grid, Deployment `[D]` & staff autonomy (auto-intercept, auto-fieldwork, manned Security/Research, Armory auto-equip), O5 Grants + Voluntary Intake tabs, Site Danger Thermometer, and 8 new tests (57 total).
- **v0.17.0 Expanded 56×36 Map, Raid Airlocks & Legacy Cleanup**: Upgraded SITE-09 to `56×36` with South/West/East GoI raid airlocks, removed 13 archived legacy prototype files, and tightened `server.mjs`.
- **v0.16.0 GoI Periodic Events & Raids**: Added Chaos Insurgency raids, Blood Moon resonance, GOC repeat-inspection ultimatums, Black Market fallout, and GoI intel strip.
- **v0.15.8 Foundation Hardening Complete**: Closed atomic economy/save/topology/rendering/accessibility scope.
- Locked Style A mineral-archival palette, 0 external images, 0 emojis, procedural canvas art, `1:2` archival cards, and dormant 6 original anomalies.

## Current Problem

- None (57 permanent tests, 47 syntax checks, `git diff --check`, and live Chrome CDP regression passed with 0 console errors or overflow).

## Current Implementation

- **Primary Entry**: `index.html` → ES module `js/pa-app.js` + `js/pa-world.js` + `js/pa-renderer.js`; active styles `tokens/card/pa-shared/pa/themes`. Served via `node server.mjs` (`http://127.0.0.1:5178/`).
- **Rooms & Power Grid**: `js/registries/rooms-registry.js` defines `power`/`security`/`medical`/`research`/`armory`; `js/power-grid.js` computes per-circuit generator (`100`) + capacitor (`+45`) capacity vs consumer load with overload trips; `js/pa-world.js` owns `56×36` tiles, `SITE_ANCHORS`, `tryZoneFunctionalRoom`, and heap A*.
- **Deployment & Autonomy**: `js/deployment.js` owns Deployment `[D]` sectors, staff allocation, autonomous intercept/fieldwork/station-manning/armory-equip planning, and the Site Danger Thermometer.
- **Grants, Intake & GoI**: `js/grants-intake.js` owns 6 O5 architectural Grants and Voluntary Intake tiers; `js/goi-events.js` + `js/registries/events-registry.js` own GoI consequence chains, Blood Moons, and multi-airlock CI raids via `eventBus`.
- **Foundation Modules**: `construction.js`, `containment-rules.js`, `anomaly-research.js`, `economy-transactions.js`, `staff-rules.js`, `topology-cache.js`, `simulation-clock.js`, `save-game.js` (validates `56×36` `archive_zero_pa_v9` with `rooms`, `deployment`, `grants`, `raiders`, `goiState`), and hardened `server.mjs`.
- **Tests**: `tests/*.test.mjs` runs **57 permanent checks** across 14 files via `node --test tests/*.test.mjs`.

## Current Decision

- Locked **56×36 Prison Architect Core Skeleton × SCP Unknown-First Containment** (`index.html`), keeping the 6 original anomalies dormant until content expansion begins (see `.agent/DECISIONS.md` #9 and #11–27).

## Next Actions

1. Push v0.18.0 to GitHub (`origin/main`).
2. Core gameplay framework is now complete; ready to either expand content (awaken 6 dormant originals → 25+ anomalies / 30+ recipes / distinct top-down animations) or finish optional engineering items (PWA/LAN server, permanent CDP smoke test, further `pa-app.js` UI/sim splitting).

## Important Constraints

- Pure zero-dependency native ES Modules unless user explicitly approves introducing a bundler (`待确认`).
- Zero emojis and zero external image files; all icons via `js/sigils.js`, all world rendering via `<canvas>`.
- Keep `.card-face` as the `inline-size` query container for `1:2` archival cards.
- Keep original 6 anomalies dormant until content expansion is explicitly started.

## Known Issues

- None known.

## Last Updated

2026-12-03 23:33
