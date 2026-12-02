# PROJECT STATE

## Project

ARCHIVE ZERO (`archive-zero-demo`, codename `SITE-09`) — a zero-dependency pure-frontend endless tabletop strategy game fusing Cultist Simulator's freeform Verb tabletop, Stacklands' physical Pack Shelf & real-time cycle rhythm, SCP Foundation's containment/anomalies, and Lobotomy Corporation's breaches & E.G.O extraction, styled in Risograph Archival Print.

## Current Phase

v0.4.1 Playable Vertical Slice (SCP Meta UI Anomalies + Mobile Touch & Responsive Adaptation + Stacklands Physical Pack Shelf).

## Current Task

Completed mobile responsive & touch adaptation (`390×844` / `844×390` / `1280×800` verified) and pushed backup to GitHub; ready to plan next v0.4 P1 feature with the user.

## Completed

- Locked Art Direction to **Style A (Risograph Archival Print)** with 0 external images, 0 emojis (`js/sigils.js`), `96×52` concrete Containment Cell pixel art (`js/pixel-art.js`), and `1:2` 3D linen archival cards (`css/card.css`, `js/card.js`).
- Refactored core gameplay into 4 extensible declarative registries (`packs-registry.js`, `recipes-registry.js`, `spatial-rules.js`, `meta-ui-registry.js`) + `eventBus` in `js/tabletop.js`, with 16 hidden Pure-Cultist recipes, Scheme D spatial links, endless upkeep, CK-Class meltdown, and `localStorage` Codex (`archive_zero_meta_v3`).
- Implemented Lean Day 1 start, Stacklands-style physical top Pack Shelf, real-time flowing cycle bar, every-cycle periodic draws, duplicate anomaly ascension (`Lv.2+`), and `1280×800` zero-overlap polish.
- Implemented **v0.4 SCP Meta UI Anomalies**: unshielded memetic neighbor text corruption (restored instantly via B2 isolation or Faraday cage), 3-stage antimemetic `T-08-204` fade/cloaking with stealth Hume drain, and `W级记忆强化剂` (`mnestics`) 260px teal reveal field + full-desk sonar pulse.
- Implemented **v0.4.1 Mobile Responsive & Touch Adaptation**: 2-finger pinch-to-zoom, touch double-tap & `pointercancel` safety, floating `+`/`−`/`全览↔聚焦` zoom dock, 2-row compact mobile HUD (`75px` at `390×844`), Bottom Sheet inspector, vertical pack-reveal modal, horizontal 3-Choose-1 cards, and zero desktop regression.

## Current Problem

- No active runtime or layout errors (`node --check` passed on all 15 JS/MJS files; live browser verified `390×844`, `844×390`, and `1280×800` with `0` console errors, `0` failed requests, and `0px` horizontal overflow).

## Current Implementation

- **Entry**: `index.html` → ES module `js/tabletop.js` served via `node server.mjs` (`http://127.0.0.1:5178/`).
- **Registries**: `packs-registry.js` (4 packs + 3-choose-1 generator), `recipes-registry.js` (13 registry rules + 3 inline WORK modifiers = 16 hidden recipes), `spatial-rules.js` (4 blueprint sectors + 3 pairwise rules + protocol radii + memetic neighbor spread), `meta-ui-registry.js` (memetic profiles + 3-stage antimeme fade rules).
- **Persistence**: `localStorage` key `archive_zero_meta_v3` stores best cycle, discovered anomalies (10), and discovered recipe count (16). No mid-run board save yet.
- **Git / Packages**: Git initialized on `main` with remote `origin` (`https://github.com/bsaizne/Archive-Zero.git`); no `package.json` or test suite.

## Current Decision

- Locked **Risograph Archival Print (Style A)** with 0 external images and 0 emojis.
- Locked **Real-time flowing cycle + Spacebar pause** with physical tabletop Pack Shelf (no shop popup) and Pure-Cultist zero-spoiler discovery.
- Keep extensible declarative Registry Pattern for all future content additions.

## Next Actions

1. Confirm with user which v0.4 P1 feature to plan next: Agent SAN sanity & mutation, tabletop QoL (auto-tidy layout, mid-run auto-save/resume, Codex reset), or `findOpenSpotNear` home-sector ejection improvement.

## Important Constraints

- Pure zero-dependency native ES Modules unless user explicitly approves introducing a bundler (`待确认`).
- Zero emojis and zero external image files; all icons via `js/sigils.js`, all art via `js/pixel-art.js` / `js/pack.js`.
- Keep `.card-face` as the `inline-size` query container for `1:2` archival cards.
- Preserve `legacy-layouts.html`, `js/app.js`, and `js/diorama.js` untouched unless user asks to remove legacy prototypes.

## Known Issues

- No automated test suite, no mid-run tabletop save/load, and no in-UI Codex reset button.
- `B1` card ejection after `STUDY` can occasionally place returned cards near viewport edges when many cards occupy center space.

## Last Updated

2026-12-02 18:49
