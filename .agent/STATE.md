# PROJECT STATE

## Project

ARCHIVE ZERO (`archive-zero-demo`, codename `SITE-09`) — a zero-dependency pure-frontend endless tabletop strategy game fusing Cultist Simulator's freeform Verb tabletop, Stacklands' physical Pack Shelf & real-time cycle rhythm, SCP Foundation's containment/anomalies, and Lobotomy Corporation's breaches & E.G.O extraction, styled in Risograph Archival Print.

## Current Phase

v0.6.0 Blueprint Facility Management Framework (Automated Containment Rooms, Room Build/Upgrade/Repair, Agent SAN & Rest Bay, Direct Recruitment, Room Breaches & One-Click Dispatch, Tactile Pack Opening).

## Current Task

Built v0.6 Blueprint Facility Management framework (`facility-registry.js`, 6 expandable containment rooms in B1/B2, automated production & SAN/Rest Bay/Security Office, breach door damage & repair) and synced to GitHub; ready for user playtest and detail tuning.

## Completed

- Locked Art Direction to **Style A (Risograph Archival Print)** with 0 external images, 0 emojis (`js/sigils.js`), `96×52` concrete Containment Cell pixel art (`js/pixel-art.js`), and `1:2` 3D linen archival cards (`css/card.css`, `js/card.js`).
- Built 5 extensible declarative registries (`packs-registry.js`, `recipes-registry.js`, `spatial-rules.js`, `meta-ui-registry.js`, `facility-registry.js`) + `eventBus` in `js/tabletop.js`, with 16 hidden Pure-Cultist recipes, CK-Class meltdown, and `localStorage` Codex (`archive_zero_meta_v3`).
- Implemented **v0.4.1 Mobile Responsive & Touch Adaptation** + **v0.5.1 Tactile Pack-Opening Ceremony** (instant Pack Shelf unseal, direct swipe/tap foil tearing, full-viewport HiDPI `PackRevealFX`, embossed 3D card back flip, Risograph stamp slam, mobile sticky CTA).
- Implemented **v0.6.0 Blueprint Facility Management Framework**:
  - Replaced manual `WORK` verb grinding with 6 expandable Blueprint Containment Rooms (`B1-01..03` fast observation + `B2-01..03` double-shielded isolation; 2 pre-built, 4 expandable plots).
  - Rooms support drag-and-drop & 1-click assignment for Anomaly / Agent / Device slots, automatic PE Energy + Funds (`₵`) production loops, Lv.1→Lv.3 upgrades, and auto-housing newly unpacked anomalies.
  - Added Agent SAN bars, B3 **心理休养室** (Lv.1→Lv.2 auto SAN recovery), and B3 **安保招募处** (direct Agent/D-Class/MTF hiring + one-click breach dispatch).
  - Wired Containment Room breaches: SAN panic / stability 0 breaks the blast door (`BREACHED · 门锁损毁`), spawns `BREACH` crisis, and suppression escorts the anomaly back for `₵80` bonus + `₵55` door repair.

## Current Problem

- No active runtime or syntax errors (`node --check` passed on all JS/MJS files; v0.6 facility math, SAN, Verb, and DOM assertions passed). Live browser playtest & balance tuning pending user feedback.

## Current Implementation

- **Entry**: `index.html` → ES module `js/tabletop.js` served via `node server.mjs` (`http://127.0.0.1:5178/`).
- **Registries**: `facility-registry.js` (6 rooms, Lv.1–3 upgrades, Rest Bay, economy/SAN rates), `packs-registry.js`, `recipes-registry.js` (16 hidden recipes), `spatial-rules.js`, `meta-ui-registry.js`.
- **Persistence**: `localStorage` key `archive_zero_meta_v3` stores best cycle, discovered anomalies (10), and discovered recipe count (16). No mid-run board save yet.
- **Git / Packages**: Git initialized on `main` with remote `origin` (`https://github.com/bsaizne/Archive-Zero.git`); no `package.json` or test suite.

## Current Decision

- Locked **Risograph Archival Print (Style A)** with 0 external images and 0 emojis.
- Pivoted core loop to **v0.6 Blueprint Facility Management**: automated containment rooms + room build/upgrade/repair + SAN rotation + breach crisis response, while keeping Pack Shelf tearing as supply/expansion and `STUDY`/`TALK` for hidden recipes & funds conversion (see `.agent/DECISIONS.md`).
- Keep extensible declarative Registry Pattern for all future content additions.

## Next Actions

1. Playtest v0.6 facility loop (desktop + mobile) and iterate on management details: daily/cycle KPI quotas, GoI contracts/orders, room-specific specialized facilities, breach visual drama, or mid-run save/load.

## Important Constraints

- Pure zero-dependency native ES Modules unless user explicitly approves introducing a bundler (`待确认`).
- Zero emojis and zero external image files; all icons via `js/sigils.js`, all art via `js/pixel-art.js` / `js/pack.js`.
- Keep `.card-face` as the `inline-size` query container for `1:2` archival cards.
- Preserve `legacy-layouts.html`, `js/app.js`, and `js/diorama.js` untouched unless user asks to remove legacy prototypes.

## Known Issues

- No automated test suite, no mid-run tabletop save/load, and no in-UI Codex reset button.
- `B1` card ejection after `STUDY` can occasionally place returned cards near viewport edges when many cards occupy center space.

## Last Updated

2026-12-02 21:33
