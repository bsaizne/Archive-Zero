# PROJECT STATE

## Project

ARCHIVE ZERO (`archive-zero-demo`, codename `SITE-09`) — a zero-dependency pure-frontend endless tabletop strategy game fusing Cultist Simulator's freeform Verb tabletop, Stacklands' physical Pack Shelf & real-time cycle rhythm, SCP Foundation's containment/anomalies, and Lobotomy Corporation's breaches & E.G.O extraction, styled in Risograph Archival Print.

## Current Phase

v0.3.5 Playable Vertical Slice (Extensible Registry Architecture + Stacklands Physical Pack Shelf & Real-Time Cycle Rhythm).

## Current Task

Completed v0.3.5 P0 polish & `1280×800` visual verification; ready to plan v0.4 feature priority with the user.

## Completed

- Built zero-dependency local server (`server.mjs`), 0-emoji etched SVG sigil system (`js/sigils.js`), Web Audio procedural sound synth (`js/audio.js`), and `1:2` 3D linen archival cards (`css/card.css`, `js/card.js`) with 720px side-by-side pack reveal vitrine.
- Locked Art Direction to **Style A (博物印刷 / Risograph Archival Print)** and overhauled all 10 original SCP × Lobotomy abnormalities with `96×52` concrete Containment Cell pixel interiors (`js/data.js`, `js/pixel-art.js`).
- Refactored core gameplay into 3 extensible declarative registries (`js/registries/packs-registry.js`, `recipes-registry.js`, `spatial-rules.js`) + `eventBus` in `js/tabletop.js`, implementing 14 hidden Pure-Cultist recipes, Scheme D spatial links with real numerical effects, endless upkeep escalation, CK-Class meltdown, and `localStorage` Codex (`archive_zero_meta_v3`).
- Implemented Lean Day 1 start, Stacklands-style **physical top Pack Shelf** (4 themed foil packs, drag-energy-to-buy, per-cycle stock restock & unlock), real-time flowing cycle bar (`Space` pause / `1×` / `2×` / `结算本周期`), every-cycle periodic draws (even cycles: 3-Choose-1 blind-quote ritual; odd cycles ≥3: free tabletop pouch), and duplicate anomaly ascension (`Lv.2+`).
- Completed v0.3.5 P0 polish & `1280×800` verification: dynamic `#packRevealHint` for anomaly vs. non-anomaly supply packs (`index.html`, `js/tabletop.js`), refined `centerCamera()` + `.paused-indicator` + `.verb-drawer` vertical clearances (zero overlap verified in browser), and synced `PRD.md` to v0.3.5.

## Current Problem

- No active runtime or layout errors (`node --check` passed on all 14 JS/MJS files; `1280×800` live browser check reported `0` console errors, `0` failed requests, and zero overlap across HUD, Pack Shelf, B3, `.paused-indicator`, and `.verb-drawer`).

## Current Implementation

- **Entry**: `index.html` → ES module `js/tabletop.js` served via `node server.mjs` (`http://127.0.0.1:5178/`).
- **Registries**: `packs-registry.js` (4 packs + 3-choose-1 generator), `recipes-registry.js` (12 registry rules + 2 inline WORK modifiers), `spatial-rules.js` (4 blueprint sectors + 3 pairwise spatial rules + protocol radii).
- **Persistence**: `localStorage` key `archive_zero_meta_v3` stores best cycle, discovered anomalies (10), and discovered recipe count (14). No mid-run board save yet.
- **Git / Packages**: Git initialized on `main` with remote `origin` (`https://github.com/bsaizne/Archive-Zero.git`); no `package.json` or test suite.

## Current Decision

- Locked **Risograph Archival Print (Style A)** with 0 external images and 0 emojis.
- Locked **Real-time flowing cycle + Spacebar pause** with physical tabletop Pack Shelf (no shop popup) and Pure-Cultist zero-spoiler discovery.
- Keep extensible declarative Registry Pattern for all future content additions.

## Next Actions

1. Confirm with user which v0.4 feature to plan and build first: SCP Meta UI anomalies (memetic text corruption / antimemetic `T-08-204` fade), Agent SAN sanity & mutation, or tabletop QoL (auto-tidy layout, mid-run auto-save/resume, Codex reset).

## Important Constraints

- Pure zero-dependency native ES Modules unless user explicitly approves introducing a bundler (`待确认`).
- Zero emojis and zero external image files; all icons via `js/sigils.js`, all art via `js/pixel-art.js` / `js/pack.js`.
- Keep `.card-face` as the `inline-size` query container for `1:2` archival cards.
- Preserve `legacy-layouts.html`, `js/app.js`, and `js/diorama.js` untouched unless user asks to remove legacy prototypes.

## Known Issues

- No automated test suite, no mid-run tabletop save/load, and no in-UI Codex reset button.
- `B1` card ejection after `STUDY` can occasionally place returned cards near viewport edges when many cards occupy center space.

## Last Updated

2026-12-02 18:02
