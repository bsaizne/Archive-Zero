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

## 7. v0.7 Pure SCP Frontier Site Management, 13-Node Tech Tree & Deep Breach Cascades (Supersedes v0.6 Box Rooms)
- **Decision**: Establish `SITE-09` as a canonical **O5 Frontier Containment & R&D Site** (Route C):
  1. **No Anomaly Electricity**: Anomalies do NOT generate power. Single core currency **Site Budget (`₵`)** comes from **O5 Periodic Containment Stipends** (35s semi-realtime cycles, paid only for safely contained anomalies) and **Fieldwork Decryption Research Grants**, spent on escalating Site Upkeep, Tech Tree R&D, Dual-Track Procurement, Wing Upgrades, Emergency Lockdowns, and Breach Repairs.
  2. **4-Domain Anomaly Taxonomy & 13-Node Tech Tree**: Classify anomalies into `reality`, `memetic`, `antimeme`, and `entity`. Unlock 4 branches × 3 tiers (`R1–R3`, `M1–M3`, `C1–C3`, `F1–F3`) + Capstone `Z0 零号归档协议` (O5 Lv.5 victory → Endless Mode) via **Budget `₵` + Domain Research Insights** (pure procurement unlock + global passives, no free prototype handouts).
  3. **Open Freeform Blueprint Wings + Dual-Track Procurement**: Discard v0.6 fixed 6-box room grid so equipment compass radii (`SRA`, `Faraday`, `Mnestics`) and spatial links shine on open B1/B2 wings. Tech-unlocked equipment/staff are bought predictably in B3 Direct Procurement; top Requisition Shelf & even-cycle 3-Choose-1 preserve foil pack opening for new anomalies and GoI curiosities.
  4. **Direct Card-on-Card Fieldwork & Deep Multi-Stage Breach Cascades**: Agents drag directly onto anomalies for 5s on-card inspection/decryption; breaches support multiple simultaneous crises, 4-domain distinct damage (equipment shock, memetic SAN storm, cloaked antimeme theft, wing structural damage), Stage I/II/III domino cascades, emergency wing lockdown (`₵40`), real suppression casualties (D-Class sacrifice, ordinary Agent MIA risk vs E.G.O/MTF), and 3 Game Over endings (CK-Class Hume collapse, O5 Alpha Warhead nuke at ≥3 simultaneous breaches, O5 administrative takeover).
- **Reason**: Resolved worldbuilding contradiction ("why do monsters produce electricity?") and fixed v0.6's cramped box-grid monotony where spatial equipment felt invisible, delivering an authentic, high-stakes SCP Site Director management game.
- **Alternatives**: Fixed 6-room box grid with dual Energy + Funds currencies (v0.6 prototype); Lobotomy-style employee power extraction (Route B); Hume-differential dam generator (Route A).
- **Rejected**: Fixed 6-room grid killed spatial layout strategy and equipment visibility; dual currency added friction; anomaly power generation clashed with pure SCP containment fantasy.

## 8. v0.8.0 Underground Multi-Layer Architectural Cross-Section (Supersedes v0.7 Flat Card Tabletop as Primary Stage)
- **Decision**: Upgrade `index.html` from the flat Cultist-style freeform card tabletop to an **adaptive full-viewport 4-level Underground Architectural Cross-Section (`G0 / B1 / B2 / B3`)** driven by `js/site-app.js`, `js/site-sprites.js`, and `css/site.css`, while archiving the v0.7 freeform tabletop intact at `legacy-tabletop.html`.
  1. **Right-Sized Visuals**: Contained anomalies live inside dedicated `96×52` concrete pixel containment monitors arranged 4-per-floor around a continuous central elevator shaft (eliminating giant `136×178` cards crammed into small blueprint boxes). `1:2` 3D archival cards shine in their natural roles: the full-screen Tactile Foil Pack Tearing ceremony and the right-side 3D Archival Inspector drawer.
  2. **Physical Multi-Layer Containment & 3-Tier Lockdowns**: Every containment floor features live pixel corridors where staff physically walk, ride the central elevator cab, perform fieldwork, and fight roaming breached anomalies. Lockdowns are physically real and tactical: Level 1 **Chamber Airlock Seal** (`doorHp`), Level 2 **Corridor Bulkhead Blast Gates** (`left`/`right` `hp`), and Level 3 **Floor Elevator Shaft Lockdown** (`20s`, isolating cross-floor breach spread at the cost of trapping floor access).
  3. **Bottom Tactical Hand & Roster Dock**: Protocols (`SRA`, `Faraday`, `Amnestics`, `Mnestics`), `E.G.O`, pouches, and clues dock in a compact bottom Tactical Hand tray alongside the Staff Roster for click-to-dispatch / click-to-deploy ergonomics on both desktop (`1280×800`) and mobile (`390×844`).
  4. **100% Reuse of Core Systems**: Preserves Style A Risograph Archival Print, 0 external images, 0 emojis, Pure SCP single Budget `₵` economy, 4-domain 13-node Tech Tree, 16 Pure-Cultist hidden recipes (via the Command Terminal `研究/外交` modal), 3-Choose-1 blind-quote directives, and 3 Game Over endings.
- **Reason**: User identified a core structural contradiction in the flat card tabletop — large cards felt cramped inside small wings, breaches lacked physical presence ("cards can't actually escape down corridors"), and multi-layer containment lockdowns clashed with freeform card dragging.
- **Alternatives**: Keep flat card tabletop (`legacy-tabletop.html`); build a top-down 2D architectural floorplan; keep a separate secondary URL `site.html`.
- **Rejected**: Flat tabletop could not authentically sell multi-layer lockdown and physical breach escapes; user explicitly chose Option A (vertical cross-section) as the upgraded primary `index.html`.

## 9. v0.9.0 Prison-Architect Style Full-Viewport 2D Top-Down Canvas Site (Supersedes v0.8 DOM Cross-Section)
- **Decision**: Replace the DOM-heavy v0.8 vertical cross-section UI (archived cleanly to `legacy-cross-section.html`) with a **pure full-viewport 60fps 2D Top-Down Prison-Architect Canvas Simulation** (`js/pa-world.js`, `js/pa-renderer.js`, `js/pa-app.js`, `css/pa.css`, `index.html`), leaving 92%+ of the screen as an open interactive architectural tilemap (`42×26` grid) with minimal floating HUD and a compact bottom build/order dock.
  1. **True Top-Down Architecture & Building**: Players can paint concrete walls, excavate expansion bedrock, upgrade to Lead-Shielded Isolation flooring, install Standard/Blast/Powered Remote doors, lay Power Cables, place Generators/SRA/Faraday/Rest Beds, and zone newly enclosed rooms into Containment Cells via flood-fill enclosure checks.
  2. **Utilities View (`U`) & Power Blackout Breaches**: BFS power-grid propagation powers Remote Bulkheads, SRA, and Faraday Cages; Reality breaches target the Generator to cause site-wide blackouts that fail-open Remote Doors.
  3. **A\* Pathfinding, Riot Breaches & Master LOCKDOWN**: Staff and escaped anomalies navigate via A\* pathfinding; breached anomalies physically bash down doors (`hp` + sparks), hunt staff, or smash neighboring cell doors; the master `紧急封锁` button locks down all Blast & powered Remote doors across the facility.
  4. **Preserved Core Pillars**: Keeps Style A mineral-archival palette, 0 external images, 0 emojis, pure zero-dependency native ESM, Tactile Foil Pack Tearing ceremony, `1:2` 3D Archival Card Inspector drawer, Pure SCP Budget `₵` economy, 13-node Tech Tree, 16 Pure-Cultist hidden recipes, and 3 Game Over endings.
- **Reason**: Even after compacting v0.8, the DOM-box cross-section still looked like a cramped web admin dashboard rather than a living 2D game world. User explicitly chose the Prison Architect top-down tilemap paradigm inside this zero-dependency web project.
- **Alternatives**: Further CSS tweaking of v0.8 DOM boxes; building an external Steam Lua Mod for Prison Architect.
- **Rejected**: DOM boxes could not achieve genuine spatial game feel; user chose keeping the playable pure-frontend web version.
