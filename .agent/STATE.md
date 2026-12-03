# PROJECT STATE

## Project

ARCHIVE ZERO (`archive-zero-demo`, codename `SITE-09 ARCHITECT`) — a zero-dependency pure-frontend **Prison Architect × SCP Foundation** 2D top-down architectural site management game styled in Risograph Archival Print (Style A), combining a full-viewport `42×26` tilemap canvas with wall/door/room building, BFS power grids (`U` Utilities View), A\* pathfinding, physical door-bashing breach riots, Chaos Insurgency entrance raids & Blood Moon resonances, master `LOCKDOWN`, 13-node Tech Tree, tactile foil pack opening, and `1:2` 3D archival cards.

## Current Phase

v0.16.0 SITE-09 ARCHITECT GoI Periodic Events & Raids (`eventBus`-driven Chaos Insurgency entrance raids, Blood Moon resonance, GOC repeat-inspection ultimatums, and Black Market follow-up consequences).

## Current Task

Completed v0.16.0 GoI periodic events & raids: added pure `js/goi-events.js` consequence state machine, expanded `js/registries/events-registry.js` with `ci_entrance_raid`, `blood_moon`, `goc_ultimatum`, and `black_market_fallout`, wired physical A* CI raiders, Blood Moon atmospheric rendering/modifiers, Dispatch Desk GoI intel strip, and `eventBus` follow-up dispatch with full v9 save validation. Verified with 48 permanent `node:test` checks, 47-file `node --check`, `git diff --check`, 0-emoji check, and live desktop/mobile/legacy Chrome + CDP regression (0 console errors or overflow). Ready to push to GitHub.

## Completed

- **v0.16.0 GoI Periodic Events & Raids**: Added Chaos Insurgency entrance raids (physical A* raiders + door-bashing/sabotage/firefights), Blood Moon resonance, GOC repeat-inspection ultimatums, Black Market fallout, Dispatch Desk GoI intel strip, and 7 new permanent tests (48 total).
- **v0.15.8 Foundation Hardening Complete**: Capped maintenance rewards per cycle and passed 41 permanent tests plus comprehensive current/legacy/mobile browser regression.
- **v0.15.7 Shared Layer & Accessibility**: Extracted active CSS with 1238-element equivalence, synced architecture docs, added reduced motion/focus semantics and gesture-safe mobile construction.
- **v0.15.6 Research & Cached Rendering**: Added full research migration/disclosure, evidence logs, static terrain caching, exact concave overlays and centralized art palettes; 40 permanent tests.
- Locked Style A mineral-archival palette, 0 external images, 0 emojis, procedural canvas art, `1:2` archival cards, dormant 6 original anomalies, and preserved legacy prototypes.

## Current Problem

- None (48 permanent tests, all syntax/diff checks and live Chrome + CDP regression passed with 0 console errors or overflow).

## Current Implementation

- **Primary Entry**: `index.html` → ES module `js/pa-app.js` + `js/pa-world.js` + `js/pa-renderer.js`; styles `tokens/card/pa-shared/pa/themes`. `layout.css` and `tabletop.css` are no longer active-entry dependencies. Served via `node server.mjs` (`http://127.0.0.1:5178/`).
- **World Topology**: `js/pa-world.js` owns heap A*, exact cells and weak spatial indexes; `js/topology-cache.js` fingerprints structural state and caches containment qualification. `js/staff-rules.js` owns unified SAN-zero outcomes (including raider order cleanup).
- **GoI & Events**: `js/goi-events.js` owns pure GoI standing/heat/follow-ups, Blood Moon modifiers, Black Market asset-surrender selection, and CI raid squad specs; `js/registries/events-registry.js` declares 12 events (including 4 GoI events) wired through `eventBus` (`cycleSettled`, `goiRaidStarted`, `goiRaidRepelled`, `bloodMoonStarted`, `bloodMoonEnded`).
- **Server**: `server.mjs` exports a testable hardened static server with public allowlists, Host/method checks, security headers and ETag/304.
- **Construction**: `js/construction.js` owns job specs, validation, work-tile pathfinding and atomic completion; `js/pa-app.js` schedules autonomous Engineers and persistence; `js/pa-renderer.js` draws sites, raiders, Blood Moon wash and animation.
- **Containment & Research**: `js/containment-rules.js` + `js/registries/containment-registry.js` resolve traits/interactions without DOM; `js/anomaly-research.js` handles idempotent migration, evidence logs and pure disclosure selectors. Original 6 anomalies remain dormant.
- **Economy & Persistence**: `js/economy-transactions.js` owns deterministic insight payments and cycle guards; `js/save-game.js` validates `archive_zero_pa_v9` (including `raiders` and `goiState`) and `archive_zero_pa_meta_v1`; `tests/*.test.mjs` runs 48 permanent checks via `node --test tests/*.test.mjs`.
- **Archived Prototypes**: `legacy-cross-section.html`, `legacy-tabletop.html`, `legacy-layouts.html`, `js/app.js`, `js/diorama.js`.

## Current Decision

- Locked **v0.9.0 Prison-Architect 2D Top-Down Canvas Architecture** as primary entry (`index.html`), with **v0.10–0.16.0 dispatch, construction, research, atomic economy/persistence, cached topology/rendering, isolated accessible UI, and `eventBus`-driven GoI raids/events** (see `.agent/DECISIONS.md` #9 and #11–25).

## Next Actions

1. Push v0.16.0 to GitHub (`origin/main`).
2. Await next feature/content instructions (keep 6 original anomalies dormant until explicitly resumed).
3. Optional later work: multi-floor/B2 or larger map (`56×36`), content expansion, PWA/LAN server, and permanent CDP smoke coverage.

## Important Constraints

- Pure zero-dependency native ES Modules unless user explicitly approves introducing a bundler (`待确认`).
- Zero emojis and zero external image files; all icons via `js/sigils.js`, all world rendering via `<canvas>` (`js/pa-renderer.js`, `js/pixel-art.js`, `js/pack.js`).
- Keep `.card-face` as the `inline-size` query container for `1:2` archival cards.
- Preserve archived legacy prototypes untouched unless user asks to remove them.

## Known Issues

- None known.

## Last Updated

2026-12-03 21:06
