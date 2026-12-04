# Agent Project Instructions

## Context Management

Before starting work:

1. Read `.agent/STATE.md`.
2. Read `.agent/TODO.md`.
3. Read `.agent/INDEX.md` only when necessary.
4. Do not read `.agent/CHANGELOG.md` or `.agent/archive/` in full at session start.
5. Do not read the entire project automatically.

## Working Rules

- Treat source code as the source of truth.
- Do not copy large code blocks into context documents.
- Do not rewrite completed work without a reason.
- Keep `.agent/STATE.md` concise (within the configured line limit, default 120 lines): keep only current state and the latest 3-5 completed milestones, moving older details to `.agent/CHANGELOG.md` and durable choices to `.agent/DECISIONS.md`.
- Keep `.agent/TODO.md` for pending tasks (within the configured line limit, default 100 lines); archive completed items into `.agent/CHANGELOG.md` with their original keywords.
- Before adding a feature, changing existing behavior, or fixing a recurring bug, search (grep) `.agent/CHANGELOG.md` and `.agent/DECISIONS.md` by keyword to avoid duplicate work.
- Respect existing architectural decisions.
- Check `.agent/DECISIONS.md` before reversing an important decision.
- Update project state after major milestones.

## Checkpoint

When the conversation becomes large or before switching to a new Agent conversation:

Run:

```bash
agent-context checkpoint
```

The checkpoint only writes inside `.agent/`. It:

- refreshes `.agent/STATE.md` (Last Updated, and repairs missing sections)
- restores a missing `# TODO` heading in `.agent/TODO.md`
- appends a note to `.agent/CHANGELOG.md`
- stores a snapshot under `.agent/archive/` (disable with `archive_enabled` in the user config)
- records a content snapshot of every context file under `.agent/versions/`, which is what the
  GUI change view diffs against (never hand-edit it; the tool prunes it automatically)

It does not rewrite your TODO items, `.agent/DECISIONS.md` or `.agent/INDEX.md`.
Update those yourself when the work changes; the tool cannot guess their content.

## Resume

When starting a new Agent conversation:

Run:

```bash
agent-context resume
```

Only load the minimum information required to continue the project.

## Project-Specific Commands & Environment

- **Runtime**: Pure zero-dependency browser ES Modules + Node.js built-in HTTP server (`server.mjs`, no `package.json`, no build step).
- **Start local server**: `node server.mjs` (serves `http://127.0.0.1:5178/`, override port with `PORT` env var).
- **Static syntax check**: Run `node --check` against `server.mjs`, `js/**/*.js` and `tests/**/*.mjs`.
- **Automated tests**: Zero-dependency `node:test`; run `node --test tests/*.test.mjs`. No linter is configured.

## Key Directories & Boundaries

- `index.html`: Primary entry point (`SITE-09 ARCHITECT` 56×36 Prison-Architect top-down canvas with 3 GoI raid airlocks, Dispatch Desk, Tech Tree, and 1:2 archival cards).
- `js/registries/`: Declarative data-driven registries (`events-registry.js`, `packs-registry.js`, `recipes-registry.js`, `tech-tree-registry.js`, `facility-registry.js`, `containment-registry.js`, `anomaly-art-registry.js`, `meta-ui-registry.js`, dormant `original-anomalies-registry.js`).
- `js/data.js` & `js/pixel-art.js`: Active 10-anomaly catalog and procedural `96×52` concrete Containment Cell pixel renderer.
- `css/`: Layered active stylesheets (`tokens.css` → `card.css` → `pa-shared.css` → `pa.css` → `themes.css`).
- **Do not hand-edit**: `.agent/archive/` and `.agent/versions/` (managed by `agent-context`).

## Project Design & Code Invariants

- **Art direction locked**: Style A (Risograph Archival Print) — **0 external images, 0 system emojis**. Use etched SVG sigils in `js/sigils.js` and procedural `<canvas>` pixel art in `js/pixel-art.js`.
- **1:2 3D card container query rule**: Keep `container-type: inline-size` on `.archival-card .card-face` (not `.card-inner`) so `cqi` units inside `.card-inner` resolve against card width rather than the viewport.
- **Pure-Cultist zero-spoiler rule**: Never expose undiscovered hidden recipes in the UI or Codex (active meta key `archive_zero_pa_meta_v1`; legacy `archive_zero_meta_v3` is migration-only and must not be written by the PA game).

## Delivery Workflow (Single Agent: Plan -> Implement -> Verify -> Review)

Feature and milestone work in this repository is done by this agent alone: no Orca workers, no child Git worktrees, no external coder delegation.

- **Plan**: Read `.agent/STATE.md`, `.agent/TODO.md`, the relevant `.agent/DECISIONS.md` entries and the exact source files first, then slice the milestone into atomic steps.
- **Implement**: Touch only the files a step needs and keep existing public shapes (such as `state.world`) additive.
- **Verify**: Run `node --check` on every modified `.js` / `.mjs` file and `node --test tests/*.test.mjs` (0 failures) before reporting.
- **Review**: Re-read the final diff (`git diff`) against the step's spec and the invariants above and fix what fails before reporting.
- **State Ownership**: Update `.agent/STATE.md`, `.agent/TODO.md`, `.agent/CHANGELOG.md` and `.agent/DECISIONS.md` after each milestone.

