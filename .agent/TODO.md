# TODO

## P0 — Current

- [x] Foundation hardening and final full regression completed (v0.15.8).
- [x] Phase A core-loop overhaul: organic site economy ledger, O5 goals & 3-cycle deficit takeover, T1 tech pacing & zero-spoiler study diagnostics, `3×` speed, and transfer arrival feedback.
- [x] Phase B + Version Badge (`v0.19.0`): physical containment environment hardware (`obj_damper`, `obj_cryo_vent` replacing Inspector weather buttons), combat temp-unlock & staff `HP / SAN / morale`, and interactive dispatch queue + event follow-up chains.

## P1 — Next

- [x] Phase C: Manual save slots, JSON export/import, confirmed New Run dialog, and difficulty presets (keep 6 original anomalies dormant).
- [ ] Playtest v0.20.0 difficulty presets and tune `hardened` / `apocalypse` multipliers if the tightened economy proves unplayable.
- [ ] Decide whether the temporary Chrome CDP save-slot smoke flow should become permanent `node:test` coverage (Playwright remains unapproved).

## P1 — UI Shell (v0.21.0, done)

- [x] Prison-Architect shell language: tokens, flat components, HUD strip, blueprint toolbar, tabbed dossier windows.
- [x] Catalog-paper tips: ticker, briefing, context pill and all `title` tooltips.
- [x] System-only font stacks (no bundled font files).
- [ ] Manually click a dossier tab to confirm window switching (static verification only).
- [x] Rebuild `js/sigils.js` as solid pictograms (47 icons, no duplicate glyphs in HUD/toolbar).
- [ ] Consider an analog clock panel and room floor stencil labels.

## P1 — 双层站点 G0/B1（已批准，待实施）

设计要点：`state.world` 保持为地下 B1，新增 `state.surface` 作为地表 G0（框架阶段只预置、不可建造）；实体加 `floor` 字段默认 `'b1'`；`findPath` 增加可选 portal 上下文且默认行为不变；楼层切换用角落按钮 + 快捷键。

- [ ] M0 状态栏按「状态 / 资源」分组 + 加粗分隔线 + 楼层指示位（`index.html`、`css/pa.css`）。
- [ ] M1 数据层：`state.surface`、实体 `floor`、存档 additive 字段与 v9 迁移、`findPath` portal 上下文。
- [ ] M2 渲染与切换：两层地形缓存、楼层切换按钮 + 快捷键、地下层外围岩层/地层纹理。
- [ ] M3 跨层移动：竖井 portal、员工/突破异常/分裂者跨层、战斗/视野/CCTV/收容判定的楼层过滤。
- [ ] M4 地表预置内容：行政区、岗哨、直升机坪、车队、撤离点。
- [ ] M5 规则与平衡：异常在地表的后果、车队补给、撤离点撤退、GoI 突袭改为地表进入。

## P2 — Later

- [ ] Expand content via registries: 25+ total anomalies with at least 18 original entries balanced across the 4 domains (`reality`/`memetic`/`antimeme`/`entity`), 30+ Pure-Cultist hidden recipes, and distinct top-down entity animations for every anomaly.
- [ ] Split remaining UI/input orchestration in `js/pa-app.js` into dedicated modules (`ui/`, `input/`, `sim/`) if complexity grows further.
- [ ] Add PWA `manifest.json` + LAN host option in `server.mjs`.
- [ ] Expand the zero-dependency `node:test` suite with permanent browser CDP smoke coverage (`Playwright` remains unapproved).

## Blocked

- None.
