# PROJECT STATE

## Project

ARCHIVE ZERO (`archive-zero-demo`, codename `SITE-09 ARCHITECT`) — a zero-dependency pure-frontend **Prison Architect × SCP Foundation** 2D top-down architectural site management game styled in Risograph Archival Print (Style A), combining a full-viewport `56×36` tilemap canvas with multi-room zoning, capacitor-backed electrical load grids (`U`), CCTV surveillance (`V`), sector Deployment & autonomous staff (`D`), 3 GoI Raid Airlocks, O5 Grants & Voluntary Intake, physical breach riots & Blood Moons, master `LOCKDOWN`, 13-node Tech Tree, and `1:2` 3D archival cards.

## Current Phase

v0.18.1 SITE-09 ARCHITECT Prison Architect Core Framework & 3-Level Toolbar Complete (56×36 map with 3 GoI raid airlocks, multi-room zoning, power load & capacitors, Deployment `[D]` & staff autonomy, O5 Grants & Voluntary Intake, Danger Thermometer, and 3-level categorized build/facility toolbar).

## Current Task

Completed v0.18.1 3-level toolbar refactor (`js/registries/toolbar-registry.js`, `index.html`, `js/pa-app.js`, `css/pa.css`, `tests/toolbar-registry.test.mjs`), splitting `建造` / `设施` / `编制` / `协议` into compact subcategory tabs with inline tool hints and scoped view auto-toggles. Verified with `node --check` and `node --test tests/toolbar-registry.test.mjs` (full/CDP suites skipped per user instruction). Ready for clean session handoff.

## Completed

- **v0.18.1 Three-Level Bottom Toolbar**: Extracted `js/registries/toolbar-registry.js`, split Build/Facilities/Staff into subcategories (`结构墙地 / 门禁闸口 / 房间划区`, `电力管网 / 收容与安保 / 站点设备`, `人员征召 / 执勤调度`), added inline tool hints and click-to-collapse; 59 total permanent tests.
- **v0.18.0 PA Core Framework Complete**: Added 5 functional room types, capacitor power load/overload grid, Deployment `[D]` & staff autonomy, O5 Grants + Voluntary Intake tabs, Site Danger Thermometer, and removed dormant pack modals.
- **v0.17.0 Expanded 56×36 Map, Raid Airlocks & Legacy Cleanup**: Upgraded SITE-09 to `56×36` with South/West/East GoI raid airlocks, removed 13 archived legacy prototype files, and tightened `server.mjs`.
- **v0.16.0 GoI Periodic Events & Raids**: Added Chaos Insurgency raids, Blood Moon resonance, GOC repeat-inspection ultimatums, Black Market fallout, and GoI intel strip.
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

1. Core Prison Architect × SCP gameplay framework and 3-level toolbar are complete and pushed to `origin/main`.
2. Next major phase (when resumed): awaken the 6 dormant original anomalies and expand content (25+ anomalies / 30+ recipes / distinct top-down animations), OR finish optional engineering items (`pa-app.js` split, PWA/LAN server).

## Important Constraints

- Pure zero-dependency native ES Modules unless user explicitly approves introducing a bundler (`待确认`).
- Zero emojis and zero external image files; all icons via `js/sigils.js`, all world rendering via `<canvas>`.
- Keep `.card-face` as the `inline-size` query container for `1:2` archival cards.
- Keep original 6 anomalies dormant until content expansion is explicitly started.

## Known Issues

- None known.

## Last Updated

2026-12-04 00:12
