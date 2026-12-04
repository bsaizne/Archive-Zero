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

## 10. v0.9.1 P0 Physical Containment & Riot Balance Hardening
- **Decision**: Treat containment as a physical qualification: an occupied cell needs an intact door (powered for Remote) plus a structural route to the Entrance Airlock before it can receive anomalies, pay stipends, or count as secure. Reality sabotage uses LOS and equipment HP; repairs are prohibited near active breaches and cost less than replacement by door type. Entity chain immunity belongs to the target cell for `18s` across all attackers. Suppression DPS scales by tier (`WAW 0.85`, `ALEPH 0.55`), ALEPH Entity door DPS uses `1.25`, and suppression rewards use `60%` of the tier fine with `+0.08` Hume.
- **Reason**: Live multi-cycle CDP tests exposed permanent wall imprisonment with continued stipends, instant through-wall Generator destruction, unlimited combat repairs, stalled moving-target pursuit, simultaneous multi-attacker chain hits, and profitable low-risk breach farming. The WAW `0.85` tier preserves a narrow zero-tech Agent + D-Class victory (D-Class sacrifice, Agent about `12 SAN`), while ALEPH still requires specialized reinforcement.
- **Alternatives**: Raise basic wall/cable prices, globally nerf MTF, keep per-attacker chain cooldowns, or add a permanent test framework.
- **Rejected**: Price increases would not close the physical/economic exploits; global MTF nerfs would flatten low-risk play; per-attacker cooldowns allow synchronized chain breaches; the test harness remains `待确认`, so verification used a temporary zero-dependency CDP script instead of adding project dependencies.

## 11. v0.10.0 Non-Modal Event Dispatch Supersedes Main-Loop Card-Pack Acquisition
- **Decision**: Replace main-loop pack purchasing and mandatory even-cycle 3-Choose-1 with weighted random dispatch events in a non-modal desk. Events use declarative registry data and real world effects rather than foil-pack rewards. New anomalies physically travel from the Entrance Airlock to a valid cell through A\* pathfinding. Keep `1:2` archival cards in the Inspector/Codex and retain the foil-pack implementation dormant for reference; do not delete legacy prototypes.
- **Reason**: Full-screen pack tearing interrupted architecture, building, and riot management with a separate modal game. Random events provide the same personnel, budget, equipment, research, and anomaly progression through map-integrated decisions without forcing a pause. Physical transfers preserve spatial continuity and make anomaly acquisition part of the site simulation.
- **Alternatives**: Keep packs but add transitions; replace packs with fullscreen text-event modals; delete all pack/card code.
- **Rejected**: Transition polish would not remove repeated interruption; fullscreen event modals would preserve the same problem; deleting dormant assets is unnecessary and violates the archive-preservation constraint.

## 12. v0.11.0 Persistent Patrols & Powered CCTV Surveillance
- **Decision**: Implement Prison-Architect-style routes as persistent per-staff waypoint loops with closing-path validation and explicit-order cancellation. CCTV uses real powered objects rather than a decorative overlay: an online Security console expands coverage and covered combat receives +20% suppression DPS. Surveillance contrast is opt-in through `V` so the default architectural view remains readable.
- **Reason**: Patrols and security coverage are core Prison-Architect routines and make staff positioning, power failures, and CCTV construction tactically meaningful without adding another modal system.
- **Alternatives**: Random idle walking only; always-on fog-of-war; camera coverage with no power or combat requirements.
- **Rejected**: Random walking cannot express player intent; always-on darkness harms the building UI; decorative cameras would not create meaningful infrastructure tradeoffs.

## 13. v0.12.0 Non-Modal Room Actions & Mobile Zoom
- **Decision**: Put room quick actions inside the existing Inspector for both occupied and empty cells rather than adding a modal. Relocations reuse physical A\* transfers with source exclusion and defer/resume. Door upgrades and sealing affect actual door state. Lighting is visual-only until individual anomaly rules are explicitly designed. Mobile zoom uses a small one-handed pill that yields to overlays.
- **Reason**: Frequent room operations should preserve map context and reuse proven physical simulation instead of introducing teleportation or another dialog. Mobile controls must remain reachable without conflicting with the Inspector, Dispatch Desk, or bottom toolbar.
- **Alternatives**: Separate room modal; instant anomaly teleport; lighting-driven anomaly behavior; desktop zoom buttons on all viewports.
- **Rejected**: Another modal would recreate interruption; teleport would break spatial continuity; lighting effects belong to the deferred individual-anomaly design; desktop already has wheel and keyboard navigation.

## 14. v0.13.0 Physical Engineer Construction Queue
- **Decision**: Physical build tools create paid persistent jobs rather than changing tiles, doors, cables, or objects immediately. Autonomous Engineers claim one job each, path to a safe work tile, spend a tool-specific construction duration, then apply completion atomically. Sites support full-refund cancellation; jobs and elapsed progress survive save/reload. Engineers do not perform anomaly fieldwork or combat.
- **Reason**: Instant map mutation made construction weightless and allowed remote building through the site. A visible worker queue adds Prison-Architect logistics while reusing existing A\*, doors, power, rendering, and persistence without dependencies.
- **Alternatives**: Keep instant construction; instant build with cosmetic worker animation; construction timers without physical access; introduce a job-system dependency or permanent test harness.
- **Rejected**: Cosmetic-only workers would preserve remote instant building; timers without access would not create spatial logistics; new dependencies remain unauthorized and temporary zero-dependency domain/CDP checks covered this milestone.

## 15. v0.14.0 Data-Driven Containment Rules Before Original Roster Expansion
- **Decision**: Build original-monster content on composable trait, facility/environment, directional interaction and persistent mutation registries rather than per-monster controller branches. A pure resolver feeds every live modifier and the Inspector. Lighting remains visual-only by default, but may affect an anomaly only when an explicit individual rule such as Statue gaze defines it.
- **Reason**: The game's distinguishing loop is containment-build puzzle solving through interacting original anomalies and roguelite run variation. A shared rule engine keeps combinations consistent, testable and understandable before content volume grows.
- **Alternatives**: Add 25+ monsters immediately with bespoke conditionals; keep interactions as archive text; use a global rules table with no source/direction; reroll mutations after reload.
- **Rejected**: Immediate content volume would entrench contradictory mechanics; text-only interactions do not create strategy; undirected global effects obscure causality; rerolling would enable save exploitation and destroy run identity.

## 16. v0.15.0 Original-First Combo Roster & Procedural Identity
- **Decision**: Keep original anomalies in a dedicated registry that joins the shared acquisition pools. Each original must combine recognizable traits with an actual containment tradeoff and at least one facility or neighbor interaction; visual identity uses new procedural dioramas and top-down silhouettes rather than recolored generic sprites. Future roster growth remains original-first.
- **Reason**: The roster is the game's primary content and must create different architectural decisions, not merely different names, cards or tier numbers. Dedicated registries preserve the existing ten archive entries while making original authorship and combination design explicit.
- **Alternatives**: Append generic stat variants to data.js; create six isolated bespoke mechanics; use one recolored sprite for all originals; delay visuals until the roster reaches 25+.
- **Rejected**: Stat variants would not satisfy the containment-puzzle pillar; isolated mechanics would prevent emergent combinations; recolors would weaken readability; delaying visual identity would make live combo evaluation harder.

## 17. v0.15.1 Unknown-First Research and Foundation Before Roster Growth
- **Decision**: Supersede active roster expansion from #16 for now. Keep the six originals dormant and the active pool at ten until research and site foundations are mature. All anomaly mechanics begin unknown: fieldwork exposes archive rules and traits, while actual facility/neighbor configurations expose environmental evidence. Exact pressure, mutation identity and interaction sources remain gated by research.
- **Reason**: User explicitly identified premature content growth and the loss of discovery as direction errors. Containment puzzles must be learned through experiments, not read from a complete rule sheet on intake.
- **Alternatives**: Keep originals active but hide their summaries; reveal all traits after the first inspection; delete the original prototype; continue with map interaction overlays before research gating.
- **Rejected**: Hiding only new content would leave the base game inconsistent; one-inspection full reveals would collapse the research loop; deleting prototypes is unnecessary; overlays without evidence gates would leak undiscovered interactions.

## 18. v0.15.2 Atomic Economy and Idempotent Cycle Transactions
- **Decision**: Use mode-aware recipe execution for the active PA game, exact-target consumption/breach, one-shot EGO extraction, no-resource unmatched outcomes, deterministic insight payments and persisted per-cycle settlement guards. Establish permanent zero-dependency node:test regression before further topology work.
- **Reason**: The full-project review showed that repeated sales, free fallbacks, unsupported outputs, unpaid tech and manual settlement could invalidate the entire economy. These correctness defects take priority over caching or new content.
- **Alternatives**: Patch only individual button handlers; rewrite every recipe into a new engine and break legacy; leave settlement as an unlimited debug shortcut; continue using only temporary CDP scripts.
- **Rejected**: Local patches would preserve inconsistent transaction semantics; legacy prototypes must remain untouched; unlimited settlement is not safe in the active game; permanent pure-module tests are required to prevent recurrence.

## 19. v0.15.3 Atomic Persistence, Fixed Simulation Clock and Meta Namespaces
- **Decision**: Validate and hydrate complete candidate saves before one commit, retain corrupt backups, and never alter live state on rejected restore. Run rules on fixed 60Hz simulation steps with explicit backlog caps and separate visual ticks. Migrate active meta to archive_zero_pa_meta_v1 while leaving legacy meta readable but isolated.
- **Reason**: Partial restore could create mixed states, frame-dependent probabilities changed gameplay across devices, and legacy pages could corrupt current Unknown-First research and discovery boundaries. Deterministic time and namespace ownership are prerequisites for topology caching and future multi-floor saves.
- **Alternatives**: Keep best-effort restore; use variable-dt everywhere; let old prototypes share the same meta key; grant missing staff for compatibility; suppress corrupt backups.
- **Rejected**: Best-effort mutation is not transactional; variable-dt keeps device-dependent rules; shared meta violates active/dormant ownership; free staff undermines personnel economy; retaining corrupt evidence is necessary for support and migration.

## 20. v0.15.4 Exact World Topology Before Query Caching
- **Decision**: A* uses a real binary heap, map-wide safe expansion budget and per-search door index. New rooms preserve exact tile sets and every intact door; queries, centers, qualification and sealing consume those relations. Isolation is derived from actual tile majority, and door visuals share blocking semantics. Add caches only after these invariants are covered.
- **Reason**: Caching bounding-box rooms, primary-door assumptions and truncated search results would accelerate incorrect rules. Exact topology is the prerequisite for larger maps and multi-floor expansion.
- **Alternatives**: Raise maxSteps alone; keep bounding boxes for performance; treat one intact door as sufficient; preserve one-tile whole-room isolation; cache immediately.
- **Rejected**: A budget increase without a heap leaves avoidable cost; bounding boxes misrepresent concave rooms; one-door rules mis-handle breaches and sealing; one-tile isolation bypasses construction investment; premature caching hides correctness defects.

## 21. v0.15.5 Derived Topology Cache, Shared Staff Outcomes and Public Server Boundary
- **Decision**: Cache containment access behind structural signatures after invariant tests, use weak spatial indexes, centralize SAN-zero outcomes, and expose only explicit frontend public paths through a hardened testable static server with conditional caching.
- **Reason**: Repeated containment A* was a clear scaling cost, SAN lifecycle had contradictory consumers, and serving the whole project root created avoidable disclosure and path risks. These are foundation fixes rather than new gameplay.
- **Alternatives**: Manual invalidation at every mutation; separate SAN rules per source; keep readFile-only server with prefix checks; add LAN/PWA first.
- **Rejected**: Manual invalidation is easy to miss while direct mutations remain; per-source SAN logic caused zero-SAN active staff; prefix checks and whole-root serving are insufficient; LAN/PWA remain later work.

## 22. v0.15.6 Disclosure DTOs and Static Terrain Cache
- **Decision**: Research initialization/migration, evidence advancement and pure view selection are separate operations. All card displays consume a disclosure DTO; experiment logs contain only confirmed evidence. Cache only static floors/walls, while exact room state and lighting remain dynamic.
- **Reason**: Partial saves and secondary card fields leaked information or risked runtime failures. Static map redraw was expensive, but caching the entire room layer would freeze breach and lighting feedback.
- **Alternatives**: Hide only the Inspector summary; reset all old saves; cache the entire tilemap including lights; leave art colors duplicated.
- **Rejected**: Partial hiding violates unknown-first research; destructive resets lose valid progress; full-layer caching breaks dynamic feedback; centralized palettes reduce content synchronization errors.

## 23. v0.15.7 Active Shared UI and Accessible Input Boundaries
- **Decision**: Extract the active shared stylesheet without moving or rewriting historical styles, synchronize PRD/INDEX, and provide reduced motion, modal focus semantics, browser zoom and gesture-safe construction as foundation behavior.
- **Reason**: The PA game still depended on large historical CSS bundles, while motion, modal focus and touch gestures could undermine usability or accidentally spend funds. Shared-layer ownership must be explicit before feature work resumes.
- **Alternatives**: Keep loading all historical CSS; delete legacy styles; add ARIA without focus behavior; leave first-touch construction active during pinch.
- **Rejected**: Keeping bundles preserves hidden coupling; deletion violates prototype preservation; ARIA alone is insufficient; accidental paid jobs are a correctness issue.

## 24. v0.15.8 Foundation Scope Closure and Maintenance Reward Cadence
- **Decision**: Limit maintenance grants and insight eligibility to once per anomaly per cycle, preserve first-time decryption rewards, and close the foundation-hardening scope only after permanent and comprehensive browser regression. Content, floors and GoI expansion remain outside this objective.
- **Reason**: Five-second repeat inspections otherwise produced unbounded income and undermined the atomic economy work. A clear scope boundary prevents foundation work from turning back into premature feature growth.
- **Alternatives**: Global inspection cooldown; remove all maintenance grants; continue tuning content under the foundation goal.
- **Rejected**: A global cooldown would unnecessarily block research across rooms; removing maintenance rewards would flatten repeat inspection; content work belongs to a separate explicit objective.

## 25. v0.16.0 EventBus-Driven GoI Consequence Machine & Physical Entrance Raids
- **Decision**: Isolate GoI standing, heat, follow-up scheduling, Blood Moon modifiers, and Chaos Insurgency squad specs in a DOM-free module (`js/goi-events.js`) and drive cycle follow-ups via `eventBus` (`cycleSettled`) rather than ad-hoc random rolls. Gate `goc_ultimatum` and `black_market_fallout` behind prior player decisions/outcomes, render CI raiders as physical A* entities entering the south airlock that interact with doors/Lockdown/CCTV/SAN rules, and persist `raiders` + `goiState` as backward-compatible v9 save fields.
- **Reason**: GoI events feel meaningful only when prior bribes, failed inspections, and black-market deals produce traceable delayed consequences and real spatial threats on the 2D floorplan rather than isolated text popups. Keeping the rule engine DOM-free preserves permanent `node:test` verification without breaking legacy v9 saves or dormant original anomalies.
- **Alternatives**: Pure text-only GoI popups without map raiders; immediate random ultimatums unrelated to prior choices; separate save schema version invalidating v9 runs.
- **Rejected**: Text-only raids lacked spatial synergy with Lockdown and corridors; unprovoked ultimatums undermined agency; breaking v9 save compatibility was unnecessary for additive validated fields.

## 26. v0.17.0 Expanded 56×36 Single-Floor Map with Pre-Placed Raid Airlocks & Legacy Cleanup
- **Decision**: Choose the expanded `56×36` single-floor Prison-Architect map over a B1/B2 multi-floor switcher, centralizing all site/airlock coordinates in `SITE_ANCHORS` (`js/pa-world.js`), pre-placing South/West/East GoI raid airlocks with powered inner remote gates, and removing all 13 archived early prototype files (`legacy-*.html`, dedicated legacy JS/CSS) while tightening `server.mjs` to active assets only.
- **Reason**: A larger single-floor map preserves uninterrupted spatial situational awareness, gives generous southern expansion bedrock for future content, and turns Chaos Insurgency raids into multi-vector airlock defense puzzles without the UI/pathfinding overhead of multi-floor switching. Removing unused legacy prototypes eliminates maintenance drag and confusion once explicitly approved by the user.
- **Alternatives**: B1/B2 multi-floor elevator switcher; keeping the `42×26` grid; preserving legacy prototype HTML/JS/CSS indefinitely.
- **Rejected**: Multi-floor switching fragments single-screen monitoring; `42×26` cramped expansion; user explicitly approved removing the archived legacy prototypes.

## 27. v0.18.0 Full Prison Architect Core Skeleton × SCP Unknown-First Containment
- **Decision**: Commit SITE-09's core management skeleton to Prison Architect's systemic loop — multi-room zoning (`power`/`security`/`medical`/`research`/`armory`), connected-component electrical load with capacitors and overload trips, Deployment View `[D]` with autonomous staff orders & station manning, O5 architectural Grants, Voluntary Intake, and a Site Danger Thermometer — while keeping SCP Unknown-First containment puzzles and GoI raids as the signature content layer and removing dormant foil-pack modal UI from the active entry.
- **Reason**: Pure manual clicking broke down at scale on the `56×36` map, unlimited 1-generator electricity removed utility planning, and single-room-type zoning left southern expansion hollow. Folding Grants and Voluntary Intake into non-modal Dispatch Desk tabs gives players agency over expansion pacing without modal interruptions, while isolating all new rules into DOM-free modules keeps permanent regression fast and clean.
- **Alternatives**: Keep manual-only staff micromanagement; add separate fullscreen Grants/Intake modals; retain dormant foil-pack modal DOM in `index.html`.
- **Rejected**: Manual micromanagement causes late-game fatigue; fullscreen modals break non-modal continuity; dead pack UI added maintenance drag with zero active usage.

## 28. v0.20.0 Phase C Manual Save Slots, JSON Export/Import, Confirmed New Run & Difficulty Presets
- **Decision**: Keep the validated `archive_zero_pa_v9` run schema and add manual slots as envelope-wrapped copies (`js/save-slots.js`), stage loads by writing the autosave key and reloading behind a `suppressAutoSave` guard, replace the double-click new-run arming with a real confirmation dialog that also selects one of four declarative difficulty presets (`js/difficulty-registry.js`), and persist difficulty both in `archive_zero_pa_settings_v1` and inside each snapshot.
- **Reason**: Slots and exports must never bypass the existing one-commit validation, a reload-based restore avoids leaking transient UI and simulation state between runs, and pure multiplier presets add replay variety without new rule branches or balance rewrites.
- **Alternatives**: A second slot-specific save schema; in-place state swap for loads; per-rule difficulty code paths; import-and-load-immediately.
- **Rejected**: A second schema would duplicate validation and risk divergence; in-place swaps can leak transient state; per-rule difficulty branches would fragment balance and tests; import-and-load would destroy the current run without an explicit step.

## 29. v0.21.0 Prison-Architect Shell Language, Catalog-Paper Tips & System-Only Fonts
- **Decision**: Rebuild the shell chrome on Prison Architect's language (corner square controls, centered dark status strip of icon+number pairs, blueprint square toolbar buttons with labels, red emergency blocks, tabbed dossier windows) while keeping the paper world and rendering every tip surface as catalog-card stock; use system-only font stacks instead of bundling font files.
- **Reason**: The user rejected three earlier directions and pointed to Prison Architect as the reference; the research showed no comparable game uses light paper print for chrome, and the previous shell read as a generic SaaS dashboard. Bundling fonts would add binary assets to a zero-dependency project, so system stacks (Segoe UI + Noto Sans SC/DengXian, Courier New for cards) were chosen instead.
- **Alternatives**: Archival-print, terminal and brutalist shells (rejected); bundling Inter/JetBrains Mono (rejected); keeping the etched outline icons (rejected after the user reported they were unreadable at 16px).
- **Rejected**: The three earlier shells all failed the user's bar; bundled fonts break the zero-asset constraint; a parallel second icon family would duplicate `js/sigils.js`, so the outline set was replaced in place with 47 solid pictograms.

## 30. Planned Two-Floor Site (G0 Surface + B1 Underground) — Approved, Not Implemented
- **Decision**: Add a playable second floor by additive layering: keep `state.world` as the underground B1 site, add `state.surface` as the surface G0 administrative area (pre-placed only, not buildable during the framework), give entities a `floor` field defaulting to `'b1'`, and extend `findPath` with an optional portal context whose default behaviour is unchanged. Floor switching uses corner buttons plus a keyboard shortcut; the status bar splits into 状态 (danger / cycle / risk) and 资源 (funds / net / power / hume / insight). Consequences of anomalies reaching the surface are deferred to M5.
- **Reason**: The user wants the underground fiction to be playable, the surrounding art to read as underground, and future expansion to stay open. Additive layering protects the 80 permanent tests, the v9 save schema and the single-floor assumptions inside `pa-world.js`, `topology-cache.js`, `construction.js` and `pa-renderer.js` (132 `state.world` references in `pa-app.js` alone).
- **Alternatives**: Restructure the world into a floors map (breaks tests and v9); a non-playable surface band (rejected — the user asked for a playable level); a buildable surface (deferred — cross-floor zoning, construction and power would double M1).
- **Rejected**: Single-floor was chosen in #26 for situational awareness; this decision supersedes #26 because the user explicitly wants two playable floors and a floor switch is cheap next to the fiction value.
- **Status**: Approved by the user on 2026-12-04; M0–M5 are implemented (uncommitted), so the two-floor plan is complete and still needs a browser pass and a commit.

## 33. Procedural Base Materials in the Prison Architect Tradition (M6)
- **Decision**: Replace the flat per-tile fills with a procedural material painter (`drawMaterialTile` in `js/pa-renderer.js`): one readable material per tile type, four deterministic tone variants per tile, asphalt curbs and lane dashes derived from neighbouring tiles, formwork detail on wall tops and a steel frame on doorways. Details stay inside Style A (paper tones plus ink hatching, zero external images).
- **Reason**: The user asked to finish the base materials first and to use Prison Architect as the reference; its readability comes from distinct, slightly varied materials rather than flat colour. A deterministic hash keeps the terrain cache stable and rebuilds cheap.
- **Alternatives**: Pre-rendered pattern canvases per material (rejected — direct drawing keeps the renderer testable in Node and avoids cache invalidation); richer textures with noise images (rejected — zero external images and the Risograph palette).
- **Rejected**: Per-frame material redraw (the terrain layer is still cached per floor); random variation (a hash keeps the same tile identical across rebuilds).
- **Status**: Implemented and verified (104/104 checks, uncommitted) on 2026-12-04; needs a browser pass.

## 34. Outdoor Surface Palette Modelled on Prison Architect (M7)
- **Decision**: Give the surface its own saturated outdoor palette instead of the underground paper tones: grass, bare soil, paving stone, dark asphalt with a sidewalk band and lane dashes, and water; add a pond (impassable) and decorative trees, bushes and rocks. The Risograph technique stays (flat inks plus hatching, zero external images); only the colour separation changes.
- **Reason**: The user found the pale sage surface ugly and pointed at Prison Architect, whose outdoor readability comes from clearly separated materials (grass, dirt, paving, road, sand, water) and from vegetation with shadows.
- **Alternatives**: Keep the paper palette and only add detail (rejected — the user judged the surface ugly); import textures (rejected — zero external images).
- **Rejected**: Trees that block routing (decor only for now, so pathing and saves stay simple); water as walkable decoration (it blocks, as in Prison Architect).
- **Status**: Implemented and verified (105/105 checks, uncommitted) on 2026-12-04; needs a browser pass.

## 35. Terrain Cache Repaints Only Dirty Tiles
- **Decision**: The per-floor terrain layer keeps a typed copy of the tiles; each frame compares it with the live grid and repaints only the changed tile plus its two-tile neighbourhood, instead of rebuilding the whole layer whenever a signature string changes. Static painting is split into `paintStaticTile()` so every tile fully covers its own cell and a partial repaint equals a full pass.
- **Reason**: After the base materials landed, every construction edit repainted all 8000 tiles, which risks a visible hitch while painting walls or cables.
- **Alternatives**: Chunked layers per floor region (rejected — more canvases and seams); a coarser change signature (rejected — it still repaints the whole layer).
- **Rejected**: Rebuilding the layer on a timer; repainting only the changed tile without a margin (wall shadows, road dashes and water banks depend on neighbours).
- **Status**: Implemented and verified (107/107 checks, uncommitted) on 2026-12-04.

## 36. D-Class Personnel Are Confined and Escorted (M9, Tier A)
- **Decision**: D-class personnel are death-row inmates: they live in a pre-placed, non-buildable cell block in B1, stay confined by default (no wandering, no autonomy, no manual moves, no psych ward), and only leave under auto-assigned escort — two guards for intake and ordinary tasks, three staff for inspections and suppression. Tasks are refused when the site cannot spare the escorts, and inmates are walked back to their cell when a task ends or a lockdown starts.
- **Reason**: The user pointed out that D-class are death-row prisoners and asked to follow the SCP documents, which require single cells, two guards for ordinary tasks, at least three staff for special tasks, and an immediate return to cells during lockdown.
- **Alternatives**: Buildable cell block (rejected — the user chose a pre-placed read-only block); manual escort selection (rejected — the user chose auto-assignment); keeping D-class out of suppression (rejected — the documents list them as expendable manpower for special containment, and the user allowed it as a special task).
- **Rejected**: Contract termination, sub-grades and roll-call quarantine for now (tiers B and C, still pending).
- **Status**: Tier A implemented and verified (109/109 checks, uncommitted) on 2026-12-04; tiers B and C remain in the TODO.

## 31. Single-Agent Delivery Workflow (Orca / DSH Coder Delegation Removed)
- **Decision**: All feature and milestone work is planned, implemented, verified and reviewed by this agent alone. The Orca-based multi-agent route is removed: the untracked `.agents/skills/dsh-coder-workflow/` skill (SKILL.md, spec template, review checklist, pre-flight script) is deleted and the `AGENTS.md` workflow section now reads Plan -> Implement -> Verify -> Review.
- **Reason**: The user asked on 2026-12-04 to delete the Orca contamination first and to have this agent do all the work and the review. The Orca CLI is also absent on this machine (`ORCA_CLI_COMMAND` unset, no `orca` executable on PATH or in the npm global directory), so the mandated `--worktree new-child` dispatch could not run; the pre-flight script failed its Orca gate.
- **Alternatives**: Keep the skill file for a future Orca install (rejected by the user); install Orca and dispatch to `dsh` (rejected by the user); use the agent's own subagent plus `create_worktree` (not requested).
- **Rejected**: Delegating milestones to an external coder in a child worktree; the review checklist and spec template that only existed for that route were deleted with it.

## 32. Map Enlarged to Prison Architect's Small Map (100×80)
- **Decision**: Grow the grid from 56×36 to 100×80 (Prison Architect's small map; medium is 150×120 and large is 200×160). The pre-placed facility keeps its original coordinates in the north-west corner and everything else is bedrock (B1) or open ground (G0). Legacy 56×36 v9 saves are padded into the current grid on load (bedrock for B1, open ground for G0) and stay version 9. The default camera still frames the original 56×36 facility region, and the minimum zoom is derived from the viewport so the whole map can always be seen.
- **Reason**: The user judged the 56×36 map too small and asked for Prison Architect as the reference; 56×36 is only a quarter of PA's smallest map. Keeping the facility in place avoids rewriting absolute coordinates, deployment sectors, raid airlocks and the existing tests, and the padding step is generic so a later move to 150×120 only needs another legacy size.
- **Alternatives**: 150×120 or 200×160 right away (rejected for now — each floor's terrain cache would be about 93 MB or larger and chunked caching would be needed); re-centering the facility in the new grid (rejected — it would move every absolute coordinate, sector and save position).
- **Rejected**: A recentered facility; a version bump for the grid change (padding keeps v9 saves loadable); a buildable surface (still deferred to M4/M5).
- **Status**: Implemented and verified (94/94 checks, uncommitted) on 2026-12-04; the user chose to grow to 100×80 first and possibly enlarge later.

## 37. Underground Expansion Rolls Outward From the Reached Frontier
- **Decision**: Engineer job assignment is now reachable-first. An idle engineer scans the queue and only claims a `queued` job it can actually path to right now (`tryAssignReachableJob` in `js/pa-app.js`); a job that is currently unreachable (bedrock with no walkable neighbour yet) gets a short strand cooldown and is skipped, and an already-claimed job that becomes unreachable is released back to the shared queue with a cooldown instead of being retried forever. A per-tick scan cap (24) keeps a large drag-painted queue from triggering a pathfind storm.
- **Reason**: The user reported they could not expand outside the base building. The validation layer already allowed building anywhere in the 100×80 grid; the real blocker was dispatch reachability — excavation (`demolish`) is the only way to turn bedrock into floor, but the old picker grabbed the first `queued` job even when unreachable, throttled and retried that same stranded job forever (and locked it as `assigned` against other engineers). This makes a multi-tile excavation roll outward from the edge as neighbours are dug, instead of leaving far jobs stalled.
- **Alternatives**: Allow excavating any bedrock cell without adjacency (rejected — an engineer must physically reach the tile; keeps pathing and animation honest); special-case a rectangle batch job type (rejected — per-tile jobs plus a reachable-first picker already give the rolling behaviour and keep save/cancel semantics unchanged); surface a per-job "unreachable" warning instead of fixing dispatch (rejected — the user asked for auto-advance, plan A).
- **Rejected**: Auto-excavating rock the player has not queued; letting non-adjacent jobs "teleport" a worker.
- **Status**: Implemented and verified (109/109 checks, uncommitted) on 2026-12-04; the browser pass for the expansion feel is still pending.

## 38. RimWorld-Style 8-Direction Skeletal Actor Rig (+ Anomaly Idle Motion)
- **Decision**: Humanoid actors are now drawn by a dedicated rig (`js/actor-rig.js`) that splits each body into head, torso, two arms and two legs, projects them top-down across 8 quantised compass directions, and animates a gait cycle (alternating legs, counter-swinging arms) while walking plus a breathing pulse while idle. Facing is read through `facingDepth` so front/back features flip (hair covers the back of the head, arms draw behind the torso when facing up). The renderer keeps every existing overlay (vision cone, selection ring, EGO halo, HP/SAN bars, work bar, nameplate). World-layer anomalies and the card diorama reuse `anomalyIdleTransform` for per-sprite hover/bob/sway.
- **Reason**: The user asked to reset the actor and anomaly modelling and give the characters a skeleton with motion, referencing Prison Architect and RimWorld's art style, at 8-direction top-down. RimWorld's readability comes from split-body sprites that visibly step and swing arms; the old renderer was a static ellipse torso plus a round head with only a whole-body sway.
- **Alternatives**: 4-direction sprite sheets (rejected — the user chose 8-direction rig); bake prerendered frames (rejected — procedural rig stays Node-testable and needs no external images); keep the old geometry and just speed up the sway (rejected — no real limbs or step cycle).
- **Rejected**: 3D bone skinning or imported art (zero external images); rotating the whole sprite by angle (breaks the top-down read; only a slight torso lean is applied).
- **Status**: Implemented and verified (118/118 checks, uncommitted) on 2026-12-04; browser visual pass still pending.

## 39. Containment Economy Rework: No Selling Anomalies, Protocols Are Upkeep, Research Is Income
- **Decision**: Rebuild the trade/diplomacy/protocol loop into one coherent management cycle. (a) Remove the 'hand an anomaly over for instant cash' action entirely: anomalies can never be sold or handed away; the only ways an anomaly leaves a cell are a breach or an evacuation. (b) Containment is the income base: the existing per-cycle containment stipend (tierCycleStipend) plus the zero-incident bonus become the primary, visible revenue; decrypt/suppression stay bounded one-offs. (c) Protocols become recurring upkeep, not just breach first-aid: each anomaly declares the protocols it needs to stay stable; while those are provided (installed/stocked/covered) the cell holds, and when missing the cell loses stability every pulse. (d) Research is the growth engine: long-term study of contained anomalies yields protocols / intel / E.G.O that convert into resources, so a fuller, well-run prison is strictly more profitable than an empty one.
- **Reason**: The user rejected the old system outright: handing an anomaly out paid cash immediately, bypassing every cost of running the prison (protocols, stability, breach risk) and rewarding emptying the site; they also called the protocol system useless because it only mattered after a breach.
- **Alternatives**: Add cooldowns/conditions to selling (rejected: the mechanic itself is wrong, not its limits); raise stipend numbers only (rejected: leaves the sell shortcut); keep protocols breach-only (rejected).
- **Rejected**: Selling or trading anomalies in any form; auto-selling; stripping protocols out of the game.
- **Status**: Implemented and verified (130/130 checks, uncommitted) on 2026-12-04: sell-anomaly removed from both runTalkOp and the goi_sell_keter recipe; protocols added to all 10 active anomalies as recurring upkeep (missing protocol drains stability each cycle, new js/containment-rules.js getMissingProtocols); new js/economy-research.js yields funds + protocol re-supply for fully-decrypted anomalies in a manned lab. Headless-verified (cycles advance, no console errors).

## 40. Events Pay No Cash; Diplomacy Is Intel/Relationship (Not Trading)
- **Decision**: (a) Event outcomes no longer pay cash: blood moon, anomaly-whisper, whisper-echo, research paper, GOC inspection/strict-inspection now yield insight / protocols / stability instead of funds (blood moon pays nothing, insight only). (b) The diplomacy panel stops being a pick-a-sample / hand-it-over form. It becomes an O5/GoI intel board (new js/diplomacy.js): four faction standings (GOC, black market, Chaos Insurgency, Serpent's Hand) derived from existing goiState, plus two non-trading actions: court GOC with budget to raise standing / disarm an incoming ultimatum, and spend insight to forecast the next scheduled external threat.
- **Reason**: The user rejected the diplomacy as 'too lame, exchange people, exchange goods', and asked that blood-moon/low-whisper events stop minting cash. Diplomacy must be about relationships and intel under containment performance.
- **Alternatives**: Keep cash for inspection events (rejected); pure read-only dashboard (rejected); any buy/sell-based diplomacy (rejected).
- **Rejected**: Any cash payout from observation/event events; trading anomalies or people.
- **Status**: Implemented and verified (135/135 checks, uncommitted) on 2026-12-04; headless-verified, no console errors.

## 41. Tech Tree Redrawn As a Real Tree (Lanes x Tiers + Prerequisite Rails)
- **Decision**: Replace the four stacked column of tech cards with a tree layout: one horizontal lane per branch, tier 1 -> 2 -> 3 nodes left to right, joined by connector rails whose colour reflects the prerequisite state (passed = solid green, blocked = dashed grey). Node state stays tri-modal (is-unlocked green / is-ready gold / is-locked grey) and each node shows a Tn tier badge, name, cost and action button. A narrow-screen fallback stacks the nodes and drops the rails.
- **Reason**: The user said the tech tree 'does not look like a tech tree at all, and is very cramped and ugly'. The old 4-column list had no visible prerequisite progression; a lanes-times-tiers layout with connecting rails reads as a real branching tech tree.
- **Alternatives**: A star-map layout (rejected for now as heavier); SVG absolute-positioned graph (rejected because CSS flex rails are responsive and simpler); keep columns and just widen (rejected: still not tree-like).
- **Rejected**: Removing the per-node cost/insight info or the capstone block; changing unlock rules or costs.
- **Status**: Implemented and verified (135/135 checks, uncommitted) on 2026-12-04; headless-verified (4 lanes, 12 nodes render, no console errors).

## 42. Forced-Failure Endings Removed (Only Voluntary Evacuation Ends a Run)
- **Decision**: Disable every forced-failure game-over. triggerGameOver now returns immediately for any ending other than 'evacuated', and the four failure paths are neutralised at the source: the CK hume-wipe countdown no longer starts (low hume only warns), mass breaches no longer trigger an O5 nuke wipe, and a budget deficit only strains the site (no O5 takeover). A run now ends only when the whole staff deliberately evacuates.
- **Reason**: The user asked to delete the failure mechanics outright after the ending-warning panel was removed; the forced endings did not reflect actual play.
- **Alternatives**: Keep endings but hide the UI (rejected — user said remove the failure mechanism); per-site toggles (rejected — simpler to remove).
- **Rejected**: Any hume/breach/deficit-triggered game over; keeping the CK countdown banner as decoration.
- **Status**: Implemented and verified (135/135 checks, uncommitted) on 2026-12-05; headless-verified run boots and continues, no game-over modal, no console errors.


