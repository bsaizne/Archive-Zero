# CHANGELOG

## 2026-12-03

### v0.9.0 SITE-09 ARCHITECT (Prison-Architect 2D Top-Down Canvas Redesign)
- **Full-Viewport 2D Top-Down Canvas Engine**: Replaced the DOM-heavy v0.8 vertical cross-section (archived cleanly to `legacy-cross-section.html`) with a pure 60fps Prison-Architect style 2D tilemap simulation (`js/pa-world.js`, `js/pa-renderer.js`, `js/pa-app.js`, `css/pa.css`, `index.html`). Over 92% of the viewport is now an open pannable/zoomable `42×26` architectural floorplan with 3D-extruded walls, southern drop-shadows, animated sliding doors, and top-down round-headed characters & SCP anomalies.
- **Real Building, Flood-Fill Cell Zoning & Utilities Power Grid (`U`)**: Added Prison-Architect build/paint tools (Concrete Walls, Excavate/Demolish, Lead-Shielded Isolation Floor, Standard/Blast/Powered Remote Doors, Flood-Fill Containment Cell Zoning, Power Cables, Generators, SRA, Faraday, Medical Rest Beds) with BFS power propagation and an indigo blueprint Utilities overlay (`U` key).
- **A\* Pathfinding, 4-Domain Breach Riots & Master `LOCKDOWN`**: Implemented real grid A\* pathfinding for staff fieldwork, medical auto-rest, combat flanking, and escaped anomaly riots. Breached anomalies physically bash doors (`hp` + sparks); Reality breaches sabotage Generators causing blackouts that fail-open Remote Bulkhead Doors; master `紧急封锁` locks down all Blast & powered Remote doors site-wide.
- **Verification**: Passed `node --check` on all JS/MJS files, 0-emoji check, and live browser playtests at `1280×800` & `390×844` (`0` console errors, `0` horizontal overflow; verified Utilities overlay, A\* fieldwork `+₵45` & `+1` insight, Build flyout, master Lockdown, and Foil Pack → cell placement). Synced `PRD.md`, `.agent/DECISIONS.md` (#9), `.agent/STATE.md`, and `.agent/TODO.md`.

### v0.8.0 Underground Multi-Layer Architectural Cross-Section (Option A)
- **Primary Stage Redesign**: Upgraded `index.html` from the flat freeform card tabletop to an adaptive full-viewport 4-level Underground Architectural Cross-Section (`G0 / B1 / B2 / B3`) powered by `js/site-app.js`, `js/site-sprites.js`, and `css/site.css`, preserving the v0.7.1 tabletop intact at `legacy-tabletop.html`.
- **Live Pixel Corridor Simulation & 3-Tier Physical Lockdowns**: Added procedural corridor rendering (`js/site-sprites.js`) with walking personnel (`Agent`, `D-Class`, `MTF`), animated vertical central elevator cab, 5s chamber fieldwork dispatch, and 4-domain corridor breach rampages (`Entity` door/neighbor bashing, `Reality` equipment-shocking waves, `Memetic` corridor glitch & SAN drain, `Antimeme` cloaked prowling needing W-Class Mnestics sonar pulse) with tactical suppression combat beams. Implemented Level 1 Chamber Airlock Seal (`doorHp`), Level 2 Corridor Bulkhead Blast Gates (`left`/`right`), and Level 3 Floor Elevator Shaft Lockdown (`₵40`, `20s`).
- **Tactical Hand & Command Terminal**: Added bottom `SITE STAFF` + `TACTICAL HAND` dock for zero-friction click-to-dispatch / click-to-deploy gameplay, pack-to-chamber placement banner, `研究/外交` Command Terminal preserving all 16 Pure-Cultist hidden recipes, mid-run auto-save/resume (`archive_zero_site_v8`), and Codex 2-click reset.
- **v0.7.1 Tabletop Polish (retained in `legacy-tabletop.html`)**: Fixed HUD right-edge clipping on `1280×800` & `390×844`, moved desktop ticker to bottom-right with auto-dismiss, added modal auto-pause & cycle directive queueing, 2-line Tech Tree node headers, SVG breach shock lines + lockdown seal bar, and auto-tidy/save/resume.
- **Verification**: Passed `node --check` on all JS/MJS files, 0-emoji check, and live browser playtests on Desktop (`1280×800`) and Mobile (`390×844`) with 0 console/runtime errors and 0 horizontal overflow. Synced `PRD.md`, `.agent/DECISIONS.md` (#8), `.agent/STATE.md`, and `.agent/TODO.md`.

## 2026-12-02

### v0.5 Core Loop & Scheme A Tabletop Redesign (Dual-Wing Layout + Decoupled Economy + Auto-Breach)
- **Tabletop Layout (Scheme A)**: Removed the boxed vertical `#sectorHub`, redundant `UNSEAL` Verb, and duplicate desk `TIME PASSES` clock tile (`index.html`, `js/tabletop-data.js`, `js/registries/spatial-rules.js`, `css/tabletop.css`). Rebuilt into symmetrical upper containment wings (`B1` + `B2`), an open unboxed horizontal Action Strip (`.action-strip-guide` + 3 aligned core Verbs `WORK`/`STUDY`/`TALK` + dynamic right-flank `BREACH` tile), and a full-width lower `B3` staging deck.
- **Decoupled Pack Economy**: Removed refund energy from `standard`, `highrisk`, and `blackmarket` anomaly packs (`js/registries/packs-registry.js`), eliminated free odd-cycle tabletop pouch drops, and turned even-cycle 3-Choose-1 into a pure anomaly-only mandatory containment directive (`isMandatoryDirective` in `js/tabletop.js`) so the top Pack Shelf drives genuine Energy spending decisions.
- **Automatic Qliphoth Stability & Breach Loop**: Removed the manual `#btnSpawnBreach` debug button from the HUD (`index.html`, `js/tabletop.js`), added visible `稳 X/Y` stability badges (`.dc-stab-pill`) & low-stability warnings (`.is-low-stability`), and wired `adjustAnomalyStability()` automatic breach triggers from 4 real gameplay causes (red spatial hazards via `redHazardCardIds`, expired `精神污染`, unshielded memetic `WORK`, unpaid upkeep & Cycle ≥3 containment pressure, mitigated by SRA & Amnestics).
- Updated `.agent/DECISIONS.md` (#2 & #5) and verified via `node --check` (15/15), Node ESM v0.5 assertions, and live browser testing at `1280×800` & `390×844` (`0` console errors, `0` failed requests).

### v0.4.1 Mobile Responsive & Touch Adaptation
- Updated `index.html` with `viewport-fit=cover` / `user-scalable=no`, `.desktop-only-hint` span on `.paused-indicator`, and a mobile-only floating zoom dock (`#mobileZoomDock`: `+` / `−` / `全览↔聚焦`).
- Implemented multi-touch 2-finger pinch-to-zoom (`0.30×–1.45×`), 1-finger pan with seamless pointer handoff, `pointercancel` cleanup on cards/viewport/tear slider, touch double-tap for pouches & W-Class Mnestics, and dynamic HUD-aware `centerCamera()` (`focus` readable default at ~0.54× vs `overview` full-desk fit) in `js/tabletop.js`.
- Added responsive stylesheets in `css/tabletop.css` & `css/layout.css` (`touch-action: none`, `env(safe-area-inset-*)`, 2-row compact mobile HUD, Bottom Sheet `.inspect-drawer`, vertically stacked `.pack-modal-box.is-revealed` with `198×396` `1:2` card, 1-column horizontal `.choice-pouch-card`, single-column `.codex-grid`, and compact `.verb-drawer` / `.desk-ticker`).
- Verified across `390×844` portrait phone, `844×390` landscape phone, and `1280×800` desktop (`0` console errors, `0` failed requests, `0px` horizontal overflow, zero desktop regression) plus `node --check` on all 15 JS/MJS files.

### v0.4 SCP Meta UI Anomalies (Memetic Corruption + Antimemetic Fade & W-Class Mnestics)
- Added declarative `js/registries/meta-ui-registry.js` defining per-anomaly memetic text corruption profiles (`mimic`, `redshoes`, `stairwell`), ticker whispers, and 3-stage antimemetic cognitive fade/cloaking rules (`clear` → `fading` after 12s untouched → `cloaked` after 1 untouched cycle).
- Added 5th official containment protocol `W级记忆强化剂` (`mnestics`) across `js/data.js`, `js/sigils.js` (etched eye-ampoule SVG), `js/pixel-art.js` (`SPRITE_MNESTICS`), and `js/audio.js` (`playMnesticPulse`, `playMemeticGlitch`).
- Extended `js/registries/spatial-rules.js` (`memeticInfected` for all neighbors within 265px of unshielded memetic sources outside B2; `mnesticRevealed` 260px teal detection field) and `js/registries/recipes-registry.js` (added `invert_amnestics_to_mnestics` + inline `work_mnestics_antimeme`, bringing total hidden recipes to `16`).
- Wired live Risograph ink-misregistration corruption, antimemetic cloaking interaction block & stealth Hume drain (`hume-unregistered`), double-click/inspector full-desk `.mnestic-pulse-wave` scan (2-cycle anti-fade lock), and B2/Faraday instant text restoration in `js/tabletop.js` and `css/tabletop.css`.
- Verified via `node --check` (15/15 files PASS), Node ESM registry unit assertions (ALL PASS), and `1280×800` live browser playthrough (`0` console errors, `0` failed requests; live verified `F-06-88` & `O-10-999` neighbor corruption + B2 restoration + `W级记忆强化剂` pulse wave).

### v0.3.5 P0 Polish & 1280×800 Visual Verification
- Fixed non-anomaly pack reveal hint text (`#packRevealHint` in `index.html`, dynamic branching in `js/tabletop.js` `finishTear()`): Logistics/Blackmarket supply manifests now display tactical supply guidance instead of referencing the `1:2` 3D archival card, while anomaly reveals keep the 3D tilt hint (plus duplicate-ascension note).
- Verified `1280×800` layout in live browser (`0` console errors, `0` failed requests) and adjusted `centerCamera()` vertical safe corridor (`(vh - 106) / 820`), `.paused-indicator` (`bottom: 10px`), and `.verb-drawer` (`bottom: 44px`) in `js/tabletop.js` / `css/tabletop.css` so Pack Shelf clears `.hud-bar` (`+12.24px`), `#sectorB3` clears `.paused-indicator` (`+7.76px`), and `#verbDrawer` clears `.paused-indicator` (`+9.55px`) with zero overlap.
- Re-ran `node --check` across all 14 JS/MJS files (`ALL PASS`).
- Initialized Git repository (`main` branch), added `.gitignore`, linked `origin` to `https://github.com/bsaizne/Archive-Zero.git`, and pushed initial v0.3.5 backup.

### Context Archive Initialization
- Updated `AGENTS.md` (preserved all existing user/tool context rules and appended verified project commands, directories, legacy boundaries, and design invariants).
- Populated `.agent/STATE.md`, `.agent/TODO.md`, `.agent/INDEX.md`, `.agent/DECISIONS.md`, and `.agent/CHANGELOG.md` based on verified files and `node --check` results (14/14 JS/MJS files passed).
- Synced `PRD.md` (and Artifact PRD) to v0.3.5 covering the Stacklands physical Pack Shelf, real-time flowing cycle bar, per-cycle restock/unlock, and 14 hidden recipes; archived completed PRD-sync TODO.

### Recorded Project Milestones (v0.1 → v0.3.5, Verified from Current Codebase)
- **v0.1 (Legacy Comparison Prototype)**: Built Scheme 1 (Archival Desk) & Scheme 3 (Blueprint Facility Cross-Section) comparison demo (`legacy-layouts.html`, `js/app.js`, `js/diorama.js`) with `1:2` 3D linen card (`css/card.css`, `js/card.js`), foil pack renderer (`js/pack.js`), and Web Audio synth (`js/audio.js`).
- **v0.2 (Cultist Tabletop + Scheme D + Style A Lock + SCP/Lobotomy Overhaul)**:
  - Implemented Cultist-style freeform pan/zoom tabletop (`index.html`, `css/tabletop.css`, `js/tabletop.js`) with Verbs, bidirectional Aspect highlighting, magnetic crisis slots, and Scheme D blueprint sectors + compass radii + blue/gold/red spatial links.
  - Replaced all emojis with custom etched SVG sigils (`js/sigils.js`), locked Style A (`css/themes.css`), and redrew 10 authentic SCP × Lobotomy abnormalities inside `96×52` concrete Containment Cells (`js/data.js`, `js/pixel-art.js`).
  - Fixed `1:2` card `cqi` container query bug (moved `container-type: inline-size` to `.card-face`) and upgraded pack reveal into a `720px` side-by-side vitrine (`css/layout.css`).
- **v0.3 (Registry Architecture + Pack Core Engine)**:
  - Extracted declarative registries (`js/registries/packs-registry.js`, `recipes-registry.js`, `spatial-rules.js`) and added `eventBus` + `PRD.md`.
  - Implemented Lean Day 1 start (`js/tabletop-data.js`), 4 themed foil packs, 3-Choose-1 blind-quote ritual, and duplicate anomaly ascension (`Lv.2+`).
- **v0.3.5 (Stacklands Physical Pack Shelf + Real-Time Cycle Rhythm)**:
  - Replaced shop modal with physical 4-slot Pack Shelf directly on the tabletop (drag Energy to buy, per-cycle restock & unlock at Cycle 2/3).
  - Added top-HUD real-time flowing cycle progress bar, `结算本周期` shortcut, every-cycle periodic draws, single-row 1280px HUD polish, adjusted `centerCamera()`, and moved `.paused-indicator` to bottom-center.

### Notes

- Created `checkpoint-2026-12-02-174024.md` checkpoint (0 modified/untracked file(s)).
