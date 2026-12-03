# PROJECT STATE

## Project

ARCHIVE ZERO (`archive-zero-demo`, codename `SITE-09 ARCHITECT`) — a zero-dependency pure-frontend **Prison Architect × SCP Foundation** 2D top-down architectural site management game styled in Risograph Archival Print (Style A), combining a full-viewport `42×26` tilemap canvas with wall/door/room building, BFS power grids (`U` Utilities View), A\* pathfinding, physical door-bashing breach riots & generator blackouts, master `LOCKDOWN`, 13-node Tech Tree, tactile foil pack opening, and `1:2` 3D archival cards.

## Current Phase

v0.9.0 SITE-09 ARCHITECT (Prison-Architect 2D Top-Down Canvas Simulation — full-viewport tilemap, real building & power wiring, A\* pathfinding, 4-domain breach riot AI, master Lockdown, Pure SCP economy & 13-node Tech Tree).

## Current Task

Completed v0.9.0 full Prison-Architect 2D top-down canvas rebuild (`js/pa-world.js`, `js/pa-renderer.js`, `js/pa-app.js`, `css/pa.css`, `index.html`), archived v0.8 cross-section to `legacy-cross-section.html`, verified live on Desktop (`1280×800`) and Mobile (`390×844`) with 0 console errors, polished floor labels & mobile toolbar/camera fit, and synced docs + GitHub.

## Completed

- Locked Style A mineral-archival palette, 0 external images, 0 emojis (`js/sigils.js`), `96×52` concrete cell dioramas (`js/pixel-art.js`), `1:2` 3D linen archival cards (`css/card.css`, `js/card.js`), and v0.5.1 Tactile Foil Pack Tearing Ceremony (`js/pack.js`).
- Preserved v0.7.1 freeform tabletop (`legacy-tabletop.html`) and v0.8.1 cross-section (`legacy-cross-section.html`) cleanly as archived prototypes.
- Implemented **v0.9.0 SITE-09 ARCHITECT (Prison Architect × SCP Foundation)**:
  - **Full-Viewport 2D Top-Down Tilemap (`js/pa-world.js`, `js/pa-renderer.js`)**: `42×26` tile world with pre-built SITE-09 underground floorplan (Power Station, Security Hub, Psych Ward with 2 beds, West Wing B1 4 cells + powered SRA, East Wing B2 4 Lead-Shielded Isolation cells, Remote Bulkhead chokepoints, Entrance Airlock, and South Expansion Bedrock), 3D-extruded walls with southern drop-shadows, animated sliding doors, and top-down round-headed characters & SCP entities.
  - **Real Building, Zoning & Utilities View (`U`)**: Paint walls, excavate bedrock, lay Lead-Shielded flooring, install Standard/Blast/Powered Remote doors, flood-fill zone new Containment Cells, wire Power Cables from Generators to Remote Bulkheads/SRA/Faraday, and toggle the indigo blueprint Utilities overlay.
  - **A\* Pathfinding, 4-Domain Breach Riots & Master `LOCKDOWN` (`js/pa-app.js`)**: Staff navigate via A\* for 5s fieldwork, auto-rest at Medical Beds when low SAN, and intercept breaches with combat beams. Breached anomalies physically bash doors (`hp` + sparks); Reality breaches sabotage Generators causing site-wide blackouts that fail-open Remote Bulkheads; Entity breaches smash neighboring cell doors; Antimeme breaches cloak until W-Class Mnestics sonar pulse reveals them.
  - **Integrated Progression**: Minimal floating HUD + compact bottom category toolbar (`选择 / 建造墙门 / 设施管网 / 编制征召 / 战术协议`), `调拨包` Foil Pack modal → 2D map cell placement, Right `1:2` 3D Inspector with 1-click fieldwork dispatch, 13-node Tech Tree, 16 Pure-Cultist hidden recipes (`研究/外交`), mid-run auto-save/resume (`archive_zero_pa_v9`), and 3 endings.
  - **Live Verified (`1280×800` & `390×844`)**: 0 console/runtime errors, 0 horizontal overflow, verified Utilities overlay, A\* fieldwork (`+₵45`, `+1` insight), build flyout, master Lockdown, and Foil Pack → cell placement.

## Current Problem

- None (all static `node --check`, 0-emoji, desktop `1280×800`, and mobile `390×844` checks passed).

## Current Implementation

- **Primary Entry**: `index.html` → ES module `js/pa-app.js` + `js/pa-world.js` + `js/pa-renderer.js` + `css/pa.css`, served via `node server.mjs` (`http://127.0.0.1:5178/`).
- **Registries (6)**: `tech-tree-registry.js`, `facility-registry.js`, `packs-registry.js`, `recipes-registry.js`, `spatial-rules.js`, `meta-ui-registry.js`.
- **Persistence**: `archive_zero_meta_v3` (permanent Codex) and `archive_zero_pa_v9` (mid-run Prison-Architect world auto-save/resume).
- **Archived Prototypes**: `legacy-cross-section.html`, `legacy-tabletop.html`, `legacy-layouts.html`, `js/app.js`, `js/diorama.js`.

## Current Decision

- Locked **v0.9.0 Prison-Architect 2D Top-Down Canvas Architecture** as primary entry (`index.html`), replacing DOM-box panels with a pure 60fps tilemap canvas world (see `.agent/DECISIONS.md` #9).

## Next Actions

1. Live playtest extended breach riots & blackout cascades (Reality anomaly destroying Generator → Remote Bulkheads failing open → Entity chain breakouts → MTF suppression).
2. Add Patrol Route waypoints (`巡逻路线` tool like Prison Architect), CCTV Cameras + Security Monitor room, and Construction Worker/Engineer visual building animation.
3. Expand anomaly roster (25+ across 4 domains) & add GoI periodic events via `eventBus`.

## Important Constraints

- Pure zero-dependency native ES Modules unless user explicitly approves introducing a bundler (`待确认`).
- Zero emojis and zero external image files; all icons via `js/sigils.js`, all world rendering via `<canvas>` (`js/pa-renderer.js`, `js/pixel-art.js`, `js/pack.js`).
- Keep `.card-face` as the `inline-size` query container for `1:2` archival cards.
- Preserve archived legacy prototypes untouched unless user asks to remove them.

## Last Updated

2026-12-03 16:09
