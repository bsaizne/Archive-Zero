# PROJECT STATE

## Project

ARCHIVE ZERO (`archive-zero-demo`, codename `SITE-09`) — a zero-dependency pure-frontend SCP Foundation Underground Multi-Layer Site Management strategy game styled in Risograph Archival Print (Style A), combining a 4-level architectural cross-section (`G0 / B1 / B2 / B3`) with real-time pixel corridor entities & 3-tier physical lockdowns, 4-domain anomaly research & 13-node Tech Tree, tactile foil requisition pack opening, and `1:2` 3D archival cards.

## Current Phase

v0.8.0 Underground Multi-Layer Architectural Cross-Section (`SITE-09` vertical blueprint facility, physical elevator & corridor walking/combat, 3-tier lockdowns, bottom Tactical Hand + Staff Roster dock, full Pure SCP economy & 13-node Tech Tree).

## Current Task

Completed v0.8.0 architectural cross-section redesign (`index.html`, `css/site.css`, `js/site-sprites.js`, `js/site-app.js`), archived v0.7 tabletop to `legacy-tabletop.html`, verified live on Desktop (`1280×800`) and Mobile (`390×844`) with 0 console errors, polished bottom dock spacing, and synced `PRD.md` + `.agent/*`.

## Completed

- Locked Art Direction to **Style A (Risograph Archival Print)** with 0 external images, 0 emojis (`js/sigils.js`), `96×52` concrete Containment Cell pixel art (`js/pixel-art.js`), and `1:2` 3D linen archival cards (`css/card.css`, `js/card.js`).
- Implemented **v0.5.1 Tactile Pack-Opening Ceremony** (`js/pack.js`, full-viewport HiDPI `PackRevealFX`, swipe/tap foil tear, embossed 3D card flip, Risograph stamp slam, mobile sticky CTA).
- Implemented **v0.7.0 / v0.7.1 Pure SCP Frontier Site Management**: single Budget `₵`, 4-domain 13-node Tech Tree (`R1–R3`, `M1–M3`, `C1–C3`, `F1–F3`, Capstone `Z0` → Victory / Endless), 16 Pure-Cultist zero-spoiler recipes, modal auto-pause & directive queueing, and archived the v0.7.1 tabletop at `legacy-tabletop.html`.
- Implemented **v0.8.0 Underground Multi-Layer Architectural Cross-Section (Option A)**:
  - **4-Layer Vertical Blueprint (`G0 / B1 / B2 / B3`)**: `G0` Surface Command & Logistics Deck (O5 pack lift, elevator machine room, Rest Bay, Direct Procurement, lobby corridor), `B1` Observation Deck, `B2` Double-Lead Isolation, and expandable `B3` Deep Abyss (`₵180`, `+25%` WAW/ALEPH stipends, heavy doors).
  - **Live Corridor Pixel Simulation (`js/site-sprites.js`, `js/site-app.js`)**: Real-time walking personnel (`Agent`, `D-Class`, `MTF`), animated vertical elevator cab, 5s chamber fieldwork dispatch, and 4-domain corridor breaches (`Entity` door/neighbor bashing, `Reality` shockwaves knocking equipment offline, `Memetic` corridor glitch & SAN drain, `Antimeme` cloaked prowling needing W-Class Mnestics sonar wave) with suppression beams & realistic casualties.
  - **3-Tier Physical Lockdowns**: Level 1 Chamber Airlock Seal (`doorHp`), Level 2 Corridor Bulkhead Blast Gates (`left`/`right` steel hazard doors with `hp`), Level 3 Floor Elevator Shaft Lockdown (`₵40`, `20s`, physically blocks cross-floor breaches & elevator transit).
  - **Bottom Tactical Hand & Staff Dock + Command Terminal (`研究/外交`)**: Clean click-to-dispatch / click-to-deploy hand bar, pack-to-chamber placement flow, `1:2` 3D Card Inspector drawer, and mid-run `localStorage` auto-save/resume (`archive_zero_site_v8`) + Codex 2-click reset.
  - **Live Verified (`1280×800` & `390×844`)**: 0 console/runtime errors, zero overflow on desktop and mobile, verified elevator fieldwork, all 3 lockdown tiers, foil pack → chamber placement, Research/Ops terminal, and 3D Inspector.

## Current Problem

- None (all static `node --check`, zero-emoji, desktop `1280×800`, and mobile `390×844` visual/functional checks passed).

## Current Implementation

- **Primary Entry**: `index.html` → ES module `js/site-app.js` + `js/site-sprites.js` + `css/site.css`, served via `node server.mjs` (`http://127.0.0.1:5178/`).
- **Registries (6)**: `tech-tree-registry.js`, `facility-registry.js`, `packs-registry.js`, `recipes-registry.js`, `spatial-rules.js`, `meta-ui-registry.js`.
- **Persistence**: `archive_zero_meta_v3` (permanent Codex/discoveries) and `archive_zero_site_v8` (mid-run facility auto-save/resume).
- **Archived Prototypes**: `legacy-tabletop.html` (v0.7.1 freeform tabletop), `legacy-layouts.html`, `js/app.js`, `js/diorama.js`.

## Current Decision

- Locked **v0.8.0 Underground Multi-Layer Architectural Cross-Section (Option A)** as primary entry (`index.html`), preserving Style A Risograph Print, 0 images, 0 emojis, pure zero-dependency ESM, Pure SCP economy, and 13-node Tech Tree (see `.agent/DECISIONS.md` #8).

## Next Actions

1. Live playtest full multi-cycle breach combat & cross-floor elevator hijack scenarios (Entity door-bash domino cascade, Antimeme cloaked corridor reveal, MTF suppression, B3 Abyss excavation).
2. Add corridor drag-and-drop support from Tactical Hand cards onto chambers/wings alongside click-to-deploy, plus floating `+₵` / `洞察+1` popups directly over chambers on fieldwork completion.
3. Expand anomaly roster (25+ across 4 domains) & add GoI periodic events via `eventBus`.

## Important Constraints

- Pure zero-dependency native ES Modules unless user explicitly approves introducing a bundler (`待确认`).
- Zero emojis and zero external image files; all icons via `js/sigils.js`, all art via `js/pixel-art.js` / `js/site-sprites.js` / `js/pack.js`.
- Keep `.card-face` as the `inline-size` query container for `1:2` archival cards.
- Preserve `legacy-tabletop.html`, `legacy-layouts.html`, `js/app.js`, and `js/diorama.js` untouched unless user asks to remove legacy prototypes.

## Last Updated

2026-12-03 11:25
