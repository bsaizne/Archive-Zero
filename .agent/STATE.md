# PROJECT STATE

## Project

ARCHIVE ZERO (`archive-zero-demo`, codename `SITE-09`) — a zero-dependency pure-frontend SCP Foundation Frontier Site Management tabletop strategy game styled in Risograph Archival Print (Style A), combining freeform spatial containment equipment, 4-domain anomaly research & 13-node Tech Tree, deep multi-stage containment breach cascades, and tactile foil requisition pack opening.

## Current Phase

v0.7.0 Pure SCP Frontier Site Management (Route C: Containment Stipends + Decryption Grants, 4-Domain 13-Node Tech Tree, Freeform Spatial Wings + Direct Procurement, Deep Multi-Stage Breach Cascades & 3 Game Over Endings).

## Current Task

Completed full v0.7.0 refactor & deep breach cascade engine, verified all JS/ESM/DOM invariants, pushed backup to GitHub, and prepared clean session handoff.

## Completed

- Locked Art Direction to **Style A (Risograph Archival Print)** with 0 external images, 0 emojis (`js/sigils.js`), `96×52` concrete Containment Cell pixel art (`js/pixel-art.js`), and `1:2` 3D linen archival cards (`css/card.css`, `js/card.js`).
- Implemented **v0.4.1 Mobile Touch & Responsive Adaptation** + **v0.5.1 Tactile Pack-Opening Ceremony** (instant Pack Shelf unseal, direct swipe/tap foil rip, full-viewport HiDPI `PackRevealFX`, embossed 3D card back flip, Risograph stamp slam, mobile sticky CTA).
- Implemented **v0.7.0 Pure SCP Frontier Site Management (Route C)**:
  - **Worldbuilding & Single Budget Economy (`₵`)**: Removed "anomalies produce electricity"; SITE-09 runs on **O5 Periodic Containment Stipends** (35s cycle, paid only for safe unbreached/uncloaked anomalies) + **Fieldwork Decryption Research Grants** minus escalating Site Upkeep (deficit lowers Hume & triggers pressure instead of instant death).
  - **4-Domain 13-Node Tech Tree (`js/registries/tech-tree-registry.js`)**: All 10 anomalies mapped across `reality` (3), `memetic` (3), `antimeme` (2), `entity` (2). Dual-condition unlock (Budget `₵` + Domain Insight), pure unlock + global passives across 4 branches (`R1–R3`, `M1–M3`, `C1–C3`, `F1–F3`) converging on Capstone **`Z0 零号归档协议`** (O5 Lv.5 victory + seamless Endless Mode).
  - **Open Freeform Wings & Dual-Track Procurement**: Restored open B1/B2 blueprint wings (with header Upgrade / Repair / `₵40` Emergency Lockdown Gate), added B3 Rest Bay + Tech-gated **Direct Procurement Panel**, and kept top Requisition Shelf (`₵`) + even-cycle 3-Choose-1 for anomaly/curiosity packs.
  - **Direct Card-on-Card Fieldwork & Equipment**: Drag Agent onto Anomaly for 5s on-card fieldwork (stability +1, decrypt rule, grant `₵`, domain insight +1, SAN drain); drag Amnestics to heal stability/SAN; drag E.G.O onto Agent (with `C2`); compass equipment (`SRA`, `Faraday`, `Mnestics`) visibly covers multiple anomalies on the open desk.
  - **Deep Multi-Stage Breach Cascades & 3 Endings**: Multi-breach support; 4-domain Stage I damage (Reality shocks equipment offline, Memetic drains SAN & spawns Fear, Antimeme steals `₵` & cloaks until W-Class Mnestics reveal, Entity damages B1/B2 wing); Stage II (10s) & III (20s+) domino cascades + Rest Bay power knockout; realistic casualties (D-Class sacrifice, ordinary Agent MIA risk on WAW/ALEPH, E.G.O/MTF counter); 3 Game Over endings (CK-Class Hume collapse, O5 Alpha Warhead nuke at `>= 3` simultaneous breaches, O5 administrative takeover on staff wipe or repeated deficit+breach).

## Current Problem

- No syntax or ESM logic errors (`node --check` passed on all JS/MJS files; v0.7 Tech Tree, 4-domain, Pure SCP economy, damaged-equipment spatial, stale-symbol, DOM ID, and 0-emoji assertions all passed).
- Live Chrome DevTools visual playtest was skipped in this session because Chrome remote debugging was not enabled; playtest & numeric balance tuning should be the first step next session.

## Current Implementation

- **Entry**: `index.html` → ES module `js/tabletop.js` served via `node server.mjs` (`http://127.0.0.1:5178/`).
- **Registries (6)**: `tech-tree-registry.js`, `facility-registry.js`, `packs-registry.js`, `recipes-registry.js`, `spatial-rules.js`, `meta-ui-registry.js`.
- **Persistence**: `localStorage` key `archive_zero_meta_v3` stores best cycle, discovered anomalies (10), discovered recipes (16), and total suppressed breaches. No mid-run save/load yet.
- **Git**: Clean `main` synced with `origin` (`https://github.com/bsaizne/Archive-Zero.git`).

## Current Decision

- Locked **Style A (Risograph Archival Print)**, **0 external images**, **0 emojis**, pure zero-dependency native ESM.
- Locked **v0.7 Route C Pure SCP Frontier Site Management**: no anomaly electricity generation; single Budget `₵` + 4-domain Insights; 13-node Tech Tree (unlock + global passives); freeform B1/B2 wings + dual-track procurement; deep 4-domain multi-stage breach cascades (see `.agent/DECISIONS.md`).

## Next Actions

1. Live playtest v0.7 on desktop (`1280×800`) and mobile (`390×844`) — tune stipends/upkeep/insight pacing, breach cascade intensity, and Tech Tree modal ergonomics.
2. Add mid-run auto-save/resume (`localStorage`) + tabletop auto-tidy + Codex reset confirmation.
3. Expand anomaly roster (25+ across 4 domains) & add GoI periodic events via `eventBus`.

## Important Constraints

- Pure zero-dependency native ES Modules unless user explicitly approves introducing a bundler (`待确认`).
- Zero emojis and zero external image files; all icons via `js/sigils.js`, all art via `js/pixel-art.js` / `js/pack.js`.
- Keep `.card-face` as the `inline-size` query container for `1:2` archival cards.
- Preserve `legacy-layouts.html`, `js/app.js`, and `js/diorama.js` untouched unless user asks to remove legacy prototypes.

## Last Updated

2026-12-03 00:32
