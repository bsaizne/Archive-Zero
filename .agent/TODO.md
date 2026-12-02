# TODO

## P0 — Current

- [ ] Live playtest v0.7 on desktop (`1280×800`) and mobile (`390×844`) to polish visual spacing (B3 procurement panel width, Tech Tree modal, inline fieldwork overlay, damaged equipment repair button) and tune 35s cycle stipend/upkeep/breach pacing.

## P1 — Next

- [ ] Add tabletop QoL: mid-run auto-save/resume (`localStorage`), one-click auto-tidy desk layout, and in-UI Codex reset confirmation button.
- [ ] Enhance breach visual drama on the open desk (SVG red-black cascade shock lines between breaching anomaly and affected neighbors/equipment, plus lockdown barrier visual over locked wing).
- [ ] Sync `PRD.md` to v0.7 (Route C Pure SCP Site Management, 13-node Tech Tree, deep breach cascade).
- [ ] Improve card ejection placement (`findOpenSpotNear`) to prefer home sectors (`B1`/`B2`/`B3`) and avoid Verb overlap.
- [ ] (Optional) Add gaze-paradox subtle shift for `O-04-66 背对镜子的雕塑` when unobserved outside containment coverage.

## P2 — Later

- [ ] Expand content via registries: 25+ SCP × Lobotomy anomalies balanced across the 4 domains (`reality`/`memetic`/`antimeme`/`entity`), 30+ Pure-Cultist hidden recipes, and additional E.G.O/protocol sprites.
- [ ] Add GoI periodic events & O5 special orders via `eventBus` (Blood Moon, Black Market auction, GOC inspection ultimatum, facility power surge).
- [ ] Add PWA `manifest.json` + LAN host option in `server.mjs` for easy phone play on Wi-Fi.
- [ ] Decide on automated test harness (e.g., Node test runner / Playwright for `js/registries/*`) (`待确认`).
- [ ] Confirm whether to remove archived early prototype files (`legacy-layouts.html`, `js/app.js`, `js/diorama.js`) (`待确认`).

## Blocked

- None.
