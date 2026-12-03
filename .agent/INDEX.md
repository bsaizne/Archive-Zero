# PROJECT INDEX

> Synced to v0.16.0. Source code is authoritative; this map separates the active game, shared modules and preserved prototypes.

## Active Entry & Runtime

- **Main chain**: `index.html` → `js/pa-app.js` → `js/pa-world.js` / `js/pa-renderer.js` → `css/pa.css`.
- `index.html` — Current 42×26 top-down SITE-09 shell. It loads only `pa-app.js` as its module entry, plus `tokens.css`, `card.css`, `pa-shared.css`, `pa.css` and `themes.css`.
- `server.mjs` — Zero-dependency Node ESM static server (`127.0.0.1:5178`, `PORT` override); exports a testable server with public allowlists, path/Host/method checks, security headers and ETag/304.
- `PRD.md` — Current v0.15.6 product and architecture summary.

## Active Core (`js/`)

- `pa-app.js` — UI/input and simulation orchestration: dispatch events, staff/construction scheduling, containment research, economy/tech, eventBus, fixed-step loop and persistence.
- `pa-world.js` — 42×26 tiles, doors/objects, exact cell tiles and door groups, BFS power, heap A*, weak spatial indexes and lockdown/path rules.
- `pa-renderer.js` — Canvas renderer; offscreen tile-keyed static terrain cache plus dynamic breach/light/cell state, exact concave overlays and construction previews.

## Simulation & Hardening Modules

| Area | Files | Responsibility |
| --- | --- | --- |
| Construction | `construction.js` | Job specs, validation, funded-job data, work-tile A* and atomic world mutation; app schedules Engineers and renderer draws sites. |
| Containment | `containment-rules.js`, `registries/containment-registry.js` | DOM-free resolver for declared traits, facilities, interactions and run mutations. |
| Research | `anomaly-research.js` | Idempotent partial-save migration, pure Inspector/card selectors, unknown-first disclosure and persistent evidence logs. |
| Economy | `economy-transactions.js`, `registries/facility-registry.js` | Deterministic insight spending, settlement guards, upkeep/stipend parameters. |
| Saves | `save-game.js` | Defensive run/meta normalization and schema checks. Active keys: `archive_zero_pa_v9`, `archive_zero_pa_meta_v1`; `archive_zero_meta_v3` is migration-read-only. |
| Clock | `simulation-clock.js` | Fixed 1/60 simulation steps with backlog cap and rate-based probability; app persists simulation time/settled cycle and saves every 10 seconds. |
| Topology cache | `topology-cache.js` | Structural FNV signatures and WeakMap containment A* cache; invalidated by topology, door and power changes. |
| Staff | `staff-rules.js` | Shared SAN-zero death/withdrawal/collapse outcomes and order cleanup (including raider pursuit); app handles assignment release/rest/wipe. |
| GoI & Raids | `goi-events.js`, `registries/events-registry.js` | Pure GoI consequence state machine (GOC standing/ultimatum, MC&D heat/fallout, Blood Moon modifiers, CI entrance raid squads) wired via `eventBus`. |
| Tests | `tests/*.test.mjs` | 48 permanent zero-dependency node:test checks; run `node --test tests/*.test.mjs`. |

## Content, Registries & Shared Presentation

- `data.js` — Active anomaly catalog: `INITIAL_ANOMALIES` + `PACK_POOL` = **10 active** entries; also shared weather/realm/protocol data.
- `registries/packs-registry.js` — Active pack/offer pool; `ALL_ANOMALIES` deliberately excludes originals.
- `registries/original-anomalies-registry.js` — **6 dormant originals**, preserved outside active packs/events/Codex. `original-pixel-art.js` retains their procedural art; presence in source is not active acquisition support.
- Active app registries: `events-registry.js`, `tech-tree-registry.js`, `facility-registry.js`, `packs-registry.js`, `recipes-registry.js`, `meta-ui-registry.js`, `containment-registry.js` and `anomaly-art-registry.js`.
- `registries/spatial-rules.js` — Legacy tabletop spatial graph, not part of the PA app import chain.
- Shared JS: `card.js`, `pixel-art.js`, `pack.js`, `audio.js`, `sigils.js` and `data.js` serve current and historical entries. `card.js` also consumes research disclosure; shared edits therefore require compatibility checks beyond the PA entry.
- Art rules: Style A, procedural Canvas/SVG only, 0 external images and 0 emoji; `.archival-card .card-face` remains the inline-size query container.

## Stylesheet Boundaries

- `pa.css` — Active PA viewport, HUD, controls and responsive layout.
- `tokens.css`, `card.css`, `themes.css` — Shared with historical entries and current `index.html`. `pa-shared.css` contains the active modal/HUD/tech/codex/pack subset; `layout.css` and `tabletop.css` remain historical-entry styles and are no longer loaded by the PA game.
- `site.css` — Specific to the preserved cross-section prototype.

## Preserved Historical Entries (Not Main Entry)

| Group | Entry and dedicated modules |
| --- | --- |
| Early Scheme 1/3 layouts | `legacy-layouts.html`, `js/app.js`, `js/diorama.js` |
| v0.7 Cultist tabletop | `legacy-tabletop.html`, `js/tabletop.js`, `js/tabletop-data.js`, `registries/spatial-rules.js` |
| v0.8 architectural cross-section | `legacy-cross-section.html`, `js/site-app.js`, `js/site-sprites.js`, `css/site.css` |

All three remain intentionally available through the hardened server. Do not delete their entries or mistake their controllers for the active PA controller; shared JS/CSS/registries listed above are not exclusively owned by any one group.

## Permanent Tests

- `anomaly-research.test.mjs` (5), `economy-transactions.test.mjs` (4), `goi-events.test.mjs` (7), `meta-store.test.mjs` (2), `recipes-registry.test.mjs` (4), `save-game.test.mjs` (3).
- `server.test.mjs` (5), `simulation-clock.test.mjs` (3), `staff-rules.test.mjs` (3), `topology-cache.test.mjs` (5), `world-topology.test.mjs` (6).
- Total: **48 checks / 11 files**. Current verification: 48 passed, 0 failed; all active/legacy JS and MJS files pass `node --check`.

## Agent Context

- `.agent/STATE.md` — Current verified snapshot; `.agent/TODO.md` — Pending work.
- `.agent/DECISIONS.md` — Durable decisions; `.agent/CHANGELOG.md` — Completed milestones.
- `.agent/INDEX.md` — This map. Do not hand-edit managed `.agent/archive/` or `.agent/versions/`.
