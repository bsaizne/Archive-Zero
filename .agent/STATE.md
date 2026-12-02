# PROJECT STATE

## Project

ARCHIVE ZERO (`archive-zero-demo`, codename `SITE-09`) — a zero-dependency pure-frontend endless tabletop strategy game fusing Cultist Simulator's freeform Verb tabletop, Stacklands' physical Pack Shelf & real-time cycle rhythm, SCP Foundation's containment/anomalies, and Lobotomy Corporation's breaches & E.G.O extraction, styled in Risograph Archival Print.

## Current Phase

v0.5.1 Playable Vertical Slice (Scheme A Dual-Wing + Open Action Strip, Decoupled Pack Economy, Automatic Qliphoth Breaches, SCP Meta UI Anomalies, Mobile Touch Support, Tactile Pack-Opening Ceremony).

## Current Task

Upgraded pack-opening ceremony (`js/pack.js`, `js/audio.js`, `js/card.js`, `js/tabletop.js`, CSS) and pushed to GitHub; ready for user's next instruction.

## Completed

- Locked Art Direction to **Style A (Risograph Archival Print)** with 0 external images, 0 emojis (`js/sigils.js`), `96×52` concrete Containment Cell pixel art (`js/pixel-art.js`), and `1:2` 3D linen archival cards (`css/card.css`, `js/card.js`).
- Built 4 extensible declarative registries (`packs-registry.js`, `recipes-registry.js`, `spatial-rules.js`, `meta-ui-registry.js`) + `eventBus` in `js/tabletop.js`, with 16 hidden Pure-Cultist recipes, CK-Class meltdown, and `localStorage` Codex (`archive_zero_meta_v3`).
- Implemented **v0.4 SCP Meta UI Anomalies**: unshielded memetic neighbor text corruption (restored via B2/Faraday), 3-stage antimemetic `T-08-204` fade/cloaking, and `W级记忆强化剂` (`mnestics`) 260px reveal field + full-desk sonar pulse.
- Implemented **v0.4.1 Mobile Responsive & Touch Adaptation**: 2-finger pinch-to-zoom, touch double-tap, floating zoom dock, 2-row compact mobile HUD (`75px` at `390×844`), Bottom Sheet inspector, vertical pack reveal, and horizontal 3-Choose-1 cards.
- Implemented **v0.5 Core Loop & Scheme A Redesign**: rebuilt desktop into symmetrical upper `B1`/`B2` wings + open unboxed horizontal 3-Verb Action Strip (`WORK`/`STUDY`/`TALK` + dynamic right-flank `BREACH`) + full-width `B3` deck; decoupled Pack Shelf from even-cycle anomaly-only 3-Choose-1 directive; wired automatic Qliphoth stability countdown & auto-breach triggers.
- Implemented **v0.5.1 Tactile Pack-Opening Ceremony**: direct swipe-to-rip & 3D pointer tilt on foil pouch, progressive jagged peel with rarity light-leakage slit, Canvas 2D `PackRevealFX` (rip slash, blueprint compass rings, foil confetti/stars, ambient motes), tier-scaled shake/flash/aura, embossed 3D archival `.card-back` 180° flip-in, Risograph classification rubber stamp slam, tiered Web Audio rip/whoosh/chords, and desk card landing pop.

## Current Problem

- No active runtime or syntax errors (`node --check` passed on all JS/MJS files; Pack FX/DOM/invariant ESM assertions passed). Live Chrome DevTools visual check skipped because remote debugging was not enabled in Chrome.

## Current Implementation

- **Entry**: `index.html` → ES module `js/tabletop.js` served via `node server.mjs` (`http://127.0.0.1:5178/`).
- **Registries**: `packs-registry.js` (4 real-cost packs, no refund energy), `recipes-registry.js` (16 hidden recipes), `spatial-rules.js` (3 sectors `B1`/`B2`/`B3` + `redHazardCardIds` + memetic/mnestic graph), `meta-ui-registry.js` (memetic profiles + antimeme fade).
- **Persistence**: `localStorage` key `archive_zero_meta_v3` stores best cycle, discovered anomalies (10), and discovered recipe count (16). No mid-run board save yet.
- **Git / Packages**: Git initialized on `main` with remote `origin` (`https://github.com/bsaizne/Archive-Zero.git`); no `package.json` or test suite.

## Current Decision

- Locked **Risograph Archival Print (Style A)** with 0 external images and 0 emojis.
- Locked **Scheme A Dual-Wing + Open Horizontal Action Strip**, **Decoupled Pack Economy** (real-cost shelf vs. even-cycle anomaly-only directive), and **Automatic Qliphoth Breach Loop** (see `.agent/DECISIONS.md`).
- Keep extensible declarative Registry Pattern for all future content additions.

## Next Actions

1. Sync `PRD.md` to v0.5 if desired, or pick the next feature: PWA `manifest.json` / LAN `server.mjs` for phone play, Agent SAN sanity & mutation, or tabletop QoL (auto-tidy, mid-run auto-save/resume, Codex reset).

## Important Constraints

- Pure zero-dependency native ES Modules unless user explicitly approves introducing a bundler (`待确认`).
- Zero emojis and zero external image files; all icons via `js/sigils.js`, all art via `js/pixel-art.js` / `js/pack.js`.
- Keep `.card-face` as the `inline-size` query container for `1:2` archival cards.
- Preserve `legacy-layouts.html`, `js/app.js`, and `js/diorama.js` untouched unless user asks to remove legacy prototypes.

## Known Issues

- No automated test suite, no mid-run tabletop save/load, and no in-UI Codex reset button.
- `B1` card ejection after `STUDY` can occasionally place returned cards near viewport edges when many cards occupy center space.

## Last Updated

2026-12-02 19:42
