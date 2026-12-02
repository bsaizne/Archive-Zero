# PROJECT INDEX

## Entry Points & Server

- `index.html` — Main playable app shell: floating HUD (time controls, real-time cycle bar, archive counters), pannable/zoomable tabletop with physical Pack Shelf, 4 Scheme D blueprint sectors, Verb drawer, right `1:2` 3D inspector drawer, Pack Tear vitrine, 3-Choose-1 ritual, Codex, and CK-Class report modals.
- `server.mjs` — Zero-dependency Node.js ESM static server (`127.0.0.1:5178`, configurable via `PORT`).
- `PRD.md` — Product Requirements Document (synced to v0.3.5).
- `AGENTS.md` — Agent context protocol, working rules, commands, and project invariants.

## Core Engine (`js/`)

- `js/tabletop.js` — Main game engine: camera pan/zoom, card drag/stack physics, Pack Shelf buying/restocking, Verb execution loop, `eventBus`, CK-Class meltdown, `localStorage` Codex (`archive_zero_meta_v3`), and 60fps/12fps animation loop.
- `js/data.js` — Master catalog of 10 original SCP × Lobotomy abnormalities (`INITIAL_ANOMALIES`, `PACK_POOL`), 5 containment cell atmospheres (`WEATHERS`), 4 categories (`REALMS`), and 5 containment protocols (`PROTOCOLS`, including `W级记忆强化剂`).
- `js/tabletop-data.js` — Lean Day 1 starting cards (`createInitialDeskCards`), 5 core Verb definitions (`createInitialVerbs`), and Aspect tag metadata (`ASPECT_META`).
- `js/pixel-art.js` — Procedural `96×52` concrete Containment Cell renderer (`renderStyledDiorama`) with 10 hand-crafted abnormality sprites + `72×38` bespoke pixel art for personnel, protocols, energy, clues, E.G.O, fear, and pouches (`renderIconicCardArt`).
- `js/sigils.js` — Complete 0-emoji custom etched geometric SVG sigil library (`SIGILS`, `sigil()`).
- `js/card.js` — Full `1:2` 3D archival card DOM builder (`createFullCardElement`), inline SVG 6-axis radar chart, redacted bars, and pointer-tracked 3D tilt/glare/lenticular interaction.
- `js/pack.js` — Procedural `104:150` metallic foil pouch `<canvas>` renderer (`renderFoilPack`) supporting 4 themed palettes (`standard`, `logistics`, `keter`, `blackmarket`).
- `js/audio.js` — Web Audio API procedural sound synthesizer (`sound`: clicks, stamps, foil rip, rarity reveal chords, alarms, unlocks).

## Extensible Declarative Registries (`js/registries/`)

- `js/registries/packs-registry.js` — `PACK_DEFS` (4 tactical foil packs with cost, unlockCycle, stockPerCycle, roll tables), `registerPackDef`, and `generateThreeChoiceOffers` (blind-quote 3-Choose-1 generator).
- `js/registries/recipes-registry.js` — `RECIPE_REGISTRY` (13 declarative Pure-Cultist recipes + 3 inline WORK modifiers = 16 total, plus `registerRecipe`, `matchAndExecuteRecipe`, `getTotalRecipeCount`).
- `js/registries/spatial-rules.js` — `SECTOR_DEFS` (dual wings `B1`/`B2` + full-width `B3`), `CONDUIT_PIPES`, `SPATIAL_PAIR_RULES`, `registerSpatialRule`, and `evaluateSpatialGraph` (including `redHazardCardIds`, `memeticInfected`, and `mnesticRevealed`).
- `js/registries/meta-ui-registry.js` — Declarative SCP Meta UI anomalies registry: per-source memetic corruption profiles & whispers, plus `T-08-204` 3-stage antimemetic cognitive fade/cloaking config & helpers.

## Stylesheets (`css/`)

- `css/tokens.css` — Base variables, graph-paper/breach/Hume-warp animations.
- `css/themes.css` — Locked Style A (Risograph Archival Print) mineral-ink palette, risk tiers (`ZAYIN`–`ALEPH`), embossed Verb tiles, and SVG sigil sizing.
- `css/card.css` — `1:2` 3D slab thickness (`.edge`), `.card-face` `inline-size` container query, linen texture, glare, and lenticular ridges.
- `css/layout.css` — Pack tearing modal and `720px` side-by-side reveal vitrine (`.pack-modal-box.is-revealed`).
- `css/tabletop.css` — Fullscreen tabletop, physical Pack Shelf, blueprint sectors, compass rings, dynamic links, Verb drawer, inspector drawer, Codex, and 3-Choose-1 modal.

## Legacy Reference Files (Do Not Confuse with Main Entry)

- `legacy-layouts.html`, `js/app.js`, `js/diorama.js` — Preserved early Scheme 1 (Desk Grid) vs Scheme 3 (Blueprint Facility Cross-Section) comparison prototype.

## Agent Context Files (`.agent/`)

- `.agent/STATE.md` — Live project snapshot.
- `.agent/TODO.md` — Prioritized next tasks.
- `.agent/INDEX.md` — This file map.
- `.agent/DECISIONS.md` — Durable architectural and design decisions.
- `.agent/CHANGELOG.md` — Chronological record of completed milestones.
