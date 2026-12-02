# DECISIONS

## 1. Zero-Dependency Pure-Frontend ESM Architecture
- **Decision**: Build with native browser ES Modules, procedural `<canvas>` + inline `<svg>`, Web Audio API, and a minimal Node.js `server.mjs` with no `package.json`, external images, or bundler.
- **Reason**: Instant local iteration, zero build/install friction, and full programmatic control over pixel shaders, 3D CSS materiality, and procedural audio.
- **Alternatives**: Vite + React + TypeScript scaffold; external PNG sprite sheets.
- **Rejected**: Rejected external image assets (high art maintenance overhead); Vite/TS deferred (`待确认` if project scales past v0.5).

## 2. Tabletop Layout & Interaction Grammar: Cultist Simulator + Scheme D Spatial Graph
- **Decision**: Use a freeform pannable/zoomable tabletop with Verb tiles, bidirectional Aspect highlighting, card stacking, and Scheme D facility connections (4 blueprint sectors with conduits + compass influence radii + dynamic blue/gold/red relationship links).
- **Reason**: Preserves Cultist Simulator's tactile freedom while giving SCP containment isolation ("distance = containment") and Lobotomy sector identity real mechanical weight without extra wiring UI.
- **Alternatives**: Fixed 3×2 desk grid (Scheme 1); multi-floor facility cross-section with corridor micro-management (Scheme 3); manual point-to-point cable wiring.
- **Rejected**: Scheme 1 lacked facility topology; Scheme 3 squeezed `1:2` archival cards into popups; manual wiring added interaction friction on top of drag-to-verb.

## 3. Art Direction Locked to Style A (Risograph Archival Print) & 0-Emoji Policy
- **Decision**: Lock visual theme to warm cotton graph paper with muted mineral inks (`ZAYIN`–`ALEPH`), 0 system emojis (custom etched SVG sigils in `js/sigils.js`), and hand-crafted `96×52` concrete Containment Cell pixel dioramas.
- **Reason**: Creates an unmistakable museum/dossier aesthetic with strong contrast against eerie anomalies, eliminating cheap neon colors and generic emoji look.
- **Alternatives**: Style B (monochrome woodcut + spot red/cyan); Style C (dark bronze occult table); system emojis.
- **Rejected**: Style B and Style C were compared live and the user selected Style A; system emojis were completely removed.

## 4. Authentic SCP × Lobotomy Abnormality Roster
- **Decision**: Replace early fantasy/sci-fi RPG characters with 10 original SCP/Lobotomy-authentic anomalies (everyday object anomalies, twisted fairytales, flesh mimicry, antimemetic/spatial paradoxes) housed inside concrete blast-steel containment cells.
- **Reason**: Early elf/cyborg/astronaut cards clashed with SCP & Lobotomy tone; indoor containment cells with yellow-black hazard stripes and blinking CCTV `REC` dots anchor the theme immediately.
- **Alternatives**: Generic multiverse fantasy/cyberpunk/space-opera hero cards with outdoor pixel landscapes.
- **Rejected**: Felt like a generic RPG rather than SCP Foundation / Lobotomy Corporation.

## 5. Pack-Opening as Core Engine: Stacklands Physical Pack Shelf + Real-Time Flowing Cycle
- **Decision**: Use a lean Day 1 start (1 safe anomaly), real-time flowing cycles with `Space` pause (`1×`/`2×` + optional manual `结算本周期`), a physical 4-slot tabletop Pack Shelf (drag Energy to buy, per-cycle restock & unlock), and guaranteed per-cycle draws (even cycles: 3-Choose-1 blind-quote ritual; odd cycles ≥3: free tabletop pouch) with duplicate ascension (`Lv.2+`).
- **Reason**: Keeps pack-opening essential to overcoming escalating upkeep while eliminating detached store popups and matching Stacklands + Cultist Simulator tabletop flow.
- **Alternatives**: Pop-up shop modal (`战术调拨`); pure turn-based manual rounds; starting with 4 anomalies on desk.
- **Rejected**: Pop-up store broke tabletop immersion; pure turn-based was not chosen by user; 4-anomaly start made pack-opening optional.

## 6. Pure-Cultist Zero-Spoiler Discovery + Declarative Registry Pattern
- **Decision**: Hide undiscovered recipes from the UI/Codex (clues live only in card quotes and redacted rules) and isolate packs, recipes, and spatial rules in `js/registries/` plus an `eventBus` in `js/tabletop.js`.
- **Reason**: Preserves authentic Cultist Simulator discovery mystery while ensuring future scaling (50+ anomalies, packs, recipes, GoI events) requires minimal or zero edits to core engine loops.
- **Alternatives**: Explicit recipe handbook UI; hardcoded `if/else` chains inside `js/tabletop.js`.
- **Rejected**: Recipe handbook spoils discovery; hardcoded logic does not scale cleanly.
