# PROJECT INDEX

> Synced to v0.17.0. Source code is authoritative; archived legacy prototypes were removed in v0.17.0.

## Active Entry & Runtime

- **Main chain**: `index.html` → `js/pa-app.js` → `js/pa-world.js` / `js/pa-renderer.js` → `css/pa.css`.
- `index.html` — Current `56×36` top-down SITE-09 shell loading `pa-app.js` and active stylesheets (`tokens.css`, `card.css`, `pa-shared.css`, `pa.css`, `themes.css`).
- `server.mjs` — Zero-dependency Node ESM static server (`127.0.0.1:5178`, `PORT` override); allows only `index.html`, `css/`, and `js/`, with path/Host/method checks, CSP/nosniff headers, and ETag/304.
- `PRD.md` — Product and architecture summary.

## Active Core (`js/`)

- `pa-app.js` — UI/input and simulation orchestration: dispatch events, staff/construction scheduling, multi-airlock raids, containment research, economy/tech, `eventBus`, fixed-step loop and persistence.
- `pa-world.js` — `56×36` tiles, `SITE_ANCHORS` (South/West/East GoI raid airlocks & entrance), doors/objects, exact cell tiles and door groups, BFS power, heap A*, weak spatial indexes and lockdown/path rules.
- `pa-renderer.js` — Canvas renderer; offscreen tile-keyed static terrain cache plus dynamic breach/raider/Blood Moon/light/cell state, exact concave overlays and construction previews.

## Simulation & Hardening Modules

| Area | Files | Responsibility |
| --- | --- | --- |
| Construction | `construction.js` | Job specs, validation, funded-job data, work-tile A* and atomic world mutation. |
| Containment | `containment-rules.js`, `registries/containment-registry.js` | DOM-free resolver for declared traits, facilities, interactions and run mutations. |
| Research | `anomaly-research.js` | Idempotent partial-save migration, pure Inspector/card selectors, unknown-first disclosure and persistent evidence logs. |
| Economy | `economy-transactions.js`, `registries/facility-registry.js` | Deterministic insight spending, settlement guards, upkeep/stipend parameters. |
| Saves | `save-game.js` | Defensive `56×36` run/meta normalization and schema checks (`archive_zero_pa_v9`, `archive_zero_pa_meta_v1`; `archive_zero_meta_v3` migration-read-only). |
| Clock | `simulation-clock.js` | Fixed 1/60 simulation steps with backlog cap and rate-based probability. |
| Topology cache | `topology-cache.js` | Structural FNV signatures and WeakMap containment A* cache keyed against `SITE_ANCHORS.entranceTiles`. |
| Staff | `staff-rules.js` | Shared SAN-zero death/withdrawal/collapse outcomes and order cleanup (including raider pursuit). |
| GoI & Raids | `goi-events.js`, `registries/events-registry.js` | Pure GoI consequence state machine (GOC standing/ultimatum, MC&D heat/fallout, Blood Moon modifiers, multi-airlock CI raid squads) wired via `eventBus`. |
| Tests | `tests/*.test.mjs` | 49 permanent zero-dependency `node:test` checks; run `node --test tests/*.test.mjs`. |

## Content, Registries & Shared Presentation

- `data.js` — Active anomaly catalog: `INITIAL_ANOMALIES` + `PACK_POOL` = **10 active** entries; also shared weather/realm/protocol data.
- `registries/packs-registry.js` — Active pack/offer pool; `ALL_ANOMALIES` deliberately excludes originals.
- `registries/original-anomalies-registry.js` — **6 dormant originals**, preserved outside active packs/events/Codex. `original-pixel-art.js` retains their procedural art.
- Active app registries: `events-registry.js`, `tech-tree-registry.js`, `facility-registry.js`, `packs-registry.js`, `recipes-registry.js`, `meta-ui-registry.js`, `containment-registry.js` and `anomaly-art-registry.js`.
- Shared presentation JS: `card.js`, `pixel-art.js`, `pack.js`, `audio.js`, `sigils.js`, `data.js`.
- Art rules: Style A, procedural Canvas/SVG only, 0 external images and 0 emoji; `.archival-card .card-face` remains the inline-size query container.

## Stylesheets (`css/`)

- `tokens.css`, `card.css`, `pa-shared.css`, `pa.css`, `themes.css` — Active Style A stylesheets (no legacy CSS files remain).

## Permanent Tests

- `anomaly-research.test.mjs` (5), `economy-transactions.test.mjs` (4), `goi-events.test.mjs` (7), `meta-store.test.mjs` (2), `recipes-registry.test.mjs` (4), `save-game.test.mjs` (3).
- `server.test.mjs` (5), `simulation-clock.test.mjs` (3), `staff-rules.test.mjs` (3), `topology-cache.test.mjs` (5), `world-topology.test.mjs` (7).
- Total: **49 checks / 11 files**. Current verification: 49 passed, 0 failed; all 40 JS/MJS files pass `node --check`.

## Agent Context

- `.agent/STATE.md` — Current verified snapshot; `.agent/TODO.md` — Pending work.
- `.agent/DECISIONS.md` — Durable decisions; `.agent/CHANGELOG.md` — Completed milestones.
- `.agent/INDEX.md` — This map. Do not hand-edit managed `.agent/archive/` or `.agent/versions/`.
