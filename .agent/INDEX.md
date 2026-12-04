# PROJECT INDEX

> Synced to v0.21.0 plus the uncommitted M0–M9 work (see `.agent/STATE.md`). Source code is authoritative; archived legacy prototypes were removed in v0.17.0.

## Active Entry & Runtime

- **Main chain**: `index.html` → `js/pa-app.js` → `js/pa-world.js` / `js/pa-renderer.js` → `css/pa.css`.
- `index.html` — Current `100×80` top-down SITE-09 shell loading `pa-app.js` and active stylesheets (`tokens.css`, `card.css`, `pa-shared.css`, `pa.css`, `themes.css`). Dormant foil-pack modals removed in v0.18.0.
- `server.mjs` — Zero-dependency Node ESM static server (`127.0.0.1:5178`, `PORT` override); allows only `index.html`, `css/`, and `js/`, with path/Host/method checks, CSP/nosniff headers, and ETag/304.
- `PRD.md` — Product and architecture summary.

## Active Core (`js/`)

- `pa-app.js` — UI/input and simulation orchestration: 3-tab Command Desk (Dispatch / Grants / Intake), Deployment `[D]`, staff/construction scheduling, multi-airlock raids, containment research, economy/tech, `eventBus`, fixed-step loop and persistence.
- `pa-world.js` — `100×80` tiles, `SITE_ANCHORS` (South/West/East GoI raid airlocks & entrance), doors/objects, exact cell & functional room zoning (`tryZoneContainmentCell`, `tryZoneFunctionalRoom`), heap A*, weak spatial indexes, lockdown/path rules, shaft portals, the pre-placed D-class cell block (`DCLASS_CELLS`) and the surface tile types.
- `pa-renderer.js` — Canvas renderer; offscreen tile-keyed static terrain cache plus dynamic functional rooms, Deployment `[D]` sectors, Utilities `[U]` load/overload gauges, breach/raider/Blood Moon/light/cell state, exact concave overlays, construction previews, a dirty-rectangle terrain cache, procedural base materials and surface features/decor.

- `floors.js`, `pa-surface.js`, `surface-rules.js`, `dclass-rules.js` — Two-floor and rule modules: floor ids and membership, the pre-placed G0 layout (gates, features, decor) with snapshot conversion, convoy/exposure/zone helpers, and D-class escort and cell rules.

## Simulation & Core Framework Modules

| Area | Files | Responsibility |
| --- | --- | --- |
| Rooms | `registries/rooms-registry.js` | Declarative functional room types (`power`, `security`, `medical`, `research`, `armory`), tile helpers and operational/manned checks. |
| Power Grid | `power-grid.js` | Connected-component BFS power solver with generator (`100`) + capacitor (`+45`) capacity vs consumer load and overload trips. |
| Deployment | `deployment.js` | Deployment `[D]` sectors, staff allocation, autonomous intercept/fieldwork/station-manning/armory-equip planner, and Site Danger Thermometer. |
| Grants & Intake | `grants-intake.js` | 6 O5 architectural Grants (advance + auto-completion rewards) and cycle-gated Voluntary Intake tiers with signing bonuses. |
| Construction | `construction.js` | Job specs (including `capacitor`, `research_desk`, `armory_rack`), validation, work-tile A* and atomic world mutation. |
| Containment | `containment-rules.js`, `registries/containment-registry.js` | DOM-free resolver for declared traits, facilities, interactions and run mutations. |
| Research | `anomaly-research.js` | Idempotent partial-save migration, pure Inspector/card selectors, unknown-first disclosure and persistent evidence logs. |
| Economy | `economy-transactions.js`, `registries/facility-registry.js` | Deterministic insight spending, settlement guards, upkeep/stipend parameters. |
| Saves | `save-game.js` | Defensive `100×80` run/meta normalization (legacy `56×36` saves are padded) (`rooms`, `deployment`, `grants`, `raiders`, `goiState`, `difficulty`, `surface`, `portals`, `features`, `decor`, `convoy`) and schema checks (`archive_zero_pa_v9`, `archive_zero_pa_meta_v1`). |
| Save Slots & JSON | `save-slots.js` | 4 manual slots (`archive_zero_pa_slot_1..4`), slot/export envelopes, import validation, quota-safe writes and export filenames. |
| Difficulty | `difficulty-registry.js` | 4 declarative run presets (`intern` / `standard` / `hardened` / `apocalypse`) with multiplier helpers for funds, stipend, upkeep, pressure, SAN drain and raids. |
| Clock | `simulation-clock.js` | Fixed 1/60 simulation steps with backlog cap and rate-based probability. |
| Topology cache | `topology-cache.js` | Structural FNV signatures and WeakMap containment A* cache keyed against `SITE_ANCHORS.entranceTiles`. |
| Staff | `staff-rules.js` | Shared SAN-zero death/withdrawal/collapse outcomes and order cleanup (including raider & station orders). |
| GoI & Raids | `goi-events.js`, `registries/events-registry.js` | Pure GoI consequence state machine (GOC standing/ultimatum, MC&D heat/fallout, Blood Moon modifiers, multi-airlock CI raid squads) wired via `eventBus`. |
| Tests | `tests/*.test.mjs` | 109 permanent zero-dependency `node:test` checks across 19 files; run `node --test tests/*.test.mjs` (add `--experimental-test-isolation=none` when the sandbox blocks child processes). |

## Content, Registries & Shared Presentation

- `data.js` — Active anomaly catalog: `INITIAL_ANOMALIES` + `PACK_POOL` = **10 active** entries; also shared weather/realm/protocol data.
- `registries/packs-registry.js` — Active anomaly catalog export (`ALL_ANOMALIES`, deliberately excludes dormant originals).
- `registries/original-anomalies-registry.js` — **6 dormant originals**, preserved outside active acquisition/Codex. `original-pixel-art.js` retains their procedural art.
- Active app registries: `toolbar-registry.js`, `rooms-registry.js`, `events-registry.js`, `tech-tree-registry.js`, `facility-registry.js`, `packs-registry.js`, `recipes-registry.js`, `meta-ui-registry.js`, `containment-registry.js`, `anomaly-art-registry.js`.
- Shared presentation JS: `card.js`, `pixel-art.js`, `audio.js`, `sigils.js` (47 solid pictograms, rebuilt in v0.21.0), `data.js` (`pack.js` remains unused/dormant).
- Art rules: Style A, procedural Canvas/SVG only, 0 external images and 0 emoji; `.archival-card .card-face` remains the inline-size query container.

## Stylesheets (`css/`)

- `tokens.css`, `card.css`, `pa-shared.css`, `pa.css`, `themes.css` — Active Style A stylesheets.

## Permanent Tests

- `anomaly-research.test.mjs` (5), `economy-transactions.test.mjs` (4), `goi-events.test.mjs` (7), `grants-intake.test.mjs` (2), `meta-store.test.mjs` (2), `power-grid.test.mjs` (3), `recipes-registry.test.mjs` (4).
- `rooms-deployment.test.mjs` (3), `save-game.test.mjs` (3), `server.test.mjs` (5), `simulation-clock.test.mjs` (3), `staff-rules.test.mjs` (3), `toolbar-registry.test.mjs` (2), `topology-cache.test.mjs` (5), `world-topology.test.mjs` (7).
- Phase C: `difficulty-registry.test.mjs` (5), `save-slots.test.mjs` (8).
- Two-floor, materials and D-class: `two-floor-data.test.mjs` (29).
- Total: **109 checks / 19 files**.

## Agent Context

- `.agent/STATE.md` — Current verified snapshot; `.agent/TODO.md` — Pending work.
- `.agent/DECISIONS.md` — Durable decisions; `.agent/CHANGELOG.md` — Completed milestones.
- `.agent/INDEX.md` — This map. Do not hand-edit managed `.agent/archive/` or `.agent/versions/`.
