# DECISIONS

## 1. Zero-Dependency Pure-Frontend ESM Architecture
- **Decision**: Build with native browser ES Modules, procedural `<canvas>` + inline `<svg>`, Web Audio API, and a minimal Node.js `server.mjs` with no `package.json`, external images, or bundler.
- **Reason**: Instant local iteration, zero build/install friction, and full programmatic control over pixel shaders, 3D CSS materiality, and procedural audio.
- **Alternatives**: Vite + React + TypeScript scaffold; external PNG sprite sheets.
- **Rejected**: Rejected external image assets (high art maintenance overhead); Vite/TS deferred (`待确认` if project scales past v0.5).

## 2. Tabletop Layout & Interaction Grammar: Dual-Wing Facility + Open Horizontal Action Strip (v0.5)
- **Decision**: Use a freeform pannable/zoomable tabletop with a top physical Pack Shelf, side-by-side upper containment wings (`B1` Control & Observation + `B2` Double-Shielded Isolation), an **open unboxed horizontal Action Strip** in the middle (3 core embossed Verbs: `WORK` / `STUDY` / `TALK`, plus dynamic right-flank `BREACH` tile), and a full-width lower `B3` staging deck (personnel, protocols, energy). Cycle progress lives exclusively in the top HUD bar (no duplicate desk clock tile).
- **Reason**: Eliminates the cramped Excel-like 3-column `B1 | HUB | B2` boxing and redundant desk `TIME PASSES` tile, aligning with Cultist Simulator's unboxed Verb tokens and Stacklands' top shelf + open board while preserving Scheme D spatial links ("distance = containment").
- **Alternatives**: Vertical boxed `HUB` between `B1` and `B2` (v0.2–v0.4); fixed 3×2 desk grid (Scheme 1); multi-floor cross-section (Scheme 3).
- **Rejected**: Vertical `HUB` box fragmented the tabletop and left awkward empty space; duplicate desk clock competed with the top HUD cycle bar.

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

## 5. Decoupled Pack Economy & Automatic Qliphoth Breach Loop (v0.5)
- **Decision**:
  1. **Pack Economy**: Separate active spending (Top Physical Pack Shelf: restocks each cycle, costs real Energy with **no refund energy**; `logistics` supplies personnel/protocols, `standard`/`highrisk`/`blackmarket` expand anomalies/artifacts) from mandatory growth pressure (Even-cycle 3-Choose-1 Blind-Quote Directive drops **only the chosen anomaly** with no free energy). Remove free odd-cycle pouch drops and the redundant `UNSEAL` Verb.
  2. **Automatic Breaches**: Remove the manual `突发危机` debug button from the player HUD. Drive breaches automatically from each anomaly's `stability` counter (`3/3 → 0/3`) via red spatial hazards, expired `精神污染`, unshielded memetic work, unpaid upkeep, and Cycle ≥3 containment pressure (mitigated by SRA & Amnestics).
- **Reason**: Eliminates the zero-cost pack loop where free cycle drops and refund energy undermined Pack Shelf scarcity, and replaces prototype manual breach triggering with authentic Lobotomy-style Qliphoth tension and counterplay.
- **Alternatives**: Free odd-cycle pouches + refund energy inside anomaly packs (v0.3.5); manual HUD breach button (v0.2–v0.4); pure Stacklands mode with no 3-Choose-1 directive.
- **Rejected**: Overlapping free packs neutralized Energy tension; manual breach button broke game immersion.

## 6. Pure-Cultist Zero-Spoiler Discovery + Declarative Registry Pattern
- **Decision**: Hide undiscovered recipes from the UI/Codex (clues live only in card quotes and redacted rules) and isolate packs, recipes, spatial rules, and facility rooms in `js/registries/` plus an `eventBus` in `js/tabletop.js`.
- **Reason**: Preserves authentic Cultist Simulator discovery mystery while ensuring future scaling (50+ anomalies, packs, recipes, rooms, GoI events) requires minimal or zero edits to core engine loops.
- **Alternatives**: Explicit recipe handbook UI; hardcoded `if/else` chains inside `js/tabletop.js`.
- **Rejected**: Recipe handbook spoils discovery; hardcoded logic does not scale cleanly.

## 7. v0.6 Pivot to Blueprint Facility Management Loop
- **Decision**: Upgrade the core loop from manual Cultist-style `WORK` verb repetition into a **Blueprint Facility Management** game: B1/B2 hold 6 expandable Containment Rooms (2 built at start, 4 buildable plots, Lv.1→Lv.3 upgrades, automated PE Energy & Funds `₵` production, breach door damage & repair), B3 hosts a **心理休养室** (SAN recovery) and **安保招募处** (direct staff hiring & emergency breach dispatch), while preserving Pack Shelf tearing for supply/new monsters and `STUDY`/`TALK` for hidden recipes and economy conversion.
- **Reason**: User explicitly prefers a facility-management experience ("收容怪物 + 突破收容 + 自动经营 + 扩建升级") over repetitive manual card-to-WORK micromanagement, while keeping the archival blueprint aesthetic, 1:2 3D cards, and pack-opening thrill.
- **Alternatives**: Pure manual Cultist Simulator verb loop (v0.5); full vertical cross-section side-scroller rebuild discarding tabletop cards.
- **Rejected**: Manual `WORK` felt tedious; discarding the tabletop card system would waste existing Risograph 3D cards, pack opening, and hidden research recipes.
