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

## P1 — 双层站点 G0/B1（M0–M5 已实现，待目视验证与提交）

设计要点：`state.world` 保持为地下 B1，新增 `state.surface` 作为地表 G0（框架阶段只预置、不可建造）；实体加 `floor` 字段默认 `'b1'`；`findPath` 增加可选 portal 上下文且默认行为不变；楼层切换用角落按钮 + 快捷键。

- [x] M0 状态栏按「状态 / 资源」分组 + 加粗分隔线 + 楼层指示位（`index.html`、`css/pa.css`；已完成，待浏览器目视确认）。
- [x] M1 数据层：`state.surface`、实体 `floor`、存档 additive 字段与 v9 迁移、`findPath` portal 上下文（已完成；新增 `js/floors.js`、`js/pa-surface.js`、`tests/two-floor-data.test.mjs`）。
- [x] M2 渲染与切换：两层地形缓存、楼层切换按钮 + 快捷键、地下层外围岩层/地层纹理（已完成，待浏览器目视确认）。
- [x] M3 跨层移动：竖井 portal、员工/突破异常/分裂者跨层、战斗/视野/CCTV/收容判定的楼层过滤（已完成，待浏览器目视确认）。
- [x] M4 地表预置内容：行政区、岗哨、直升机坪、车队、撤离点（已完成，待浏览器目视确认）。
- [x] M5 规则与平衡：异常在地表的后果、车队补给、撤离点撤退、GoI 突袭改为地表进入（已完成，待浏览器目视确认）。

## P1 — 地图扩容（PA 小型 100×80）

- [x] 网格 56×36 → 100×80：设施保持原坐标，旧 56×36 存档读档自动补齐（v9 不变），默认镜头仍框住原设施（已完成，待浏览器目视确认）。
- [ ] 以后若再加大到 150×120（PA 中型）：补齐逻辑已通用，只需再加一档旧尺寸，并评估地形缓存内存（每层约 93MB）。
- [x] 地下扩建修复：派工改为「可达优先」，开挖队列从已挖通边缘自动向外推进（#37，`js/pa-app.js`；109/109 通过，浏览器目视待做）。

## P1 — 基础材质（M6）

- [x] 参照监狱建筑师的程序化基础材质：每种瓦片一套可读材质 + 每格色差、路面路缘与中线、墙顶模板缝、门框（已完成，待浏览器目视确认）。
- [x] M7 地表材质重做（参照监狱建筑师户外）：草地 / 泥土 / 铺石 / 沥青 / 水五种材质、路面人行道带与中线、树木灌木岩石装饰、池塘不可通行（已完成，待浏览器目视确认）。
- [x] 地形缓存改为脏矩形局部重绘：施工改一格只重画 5×5 邻域，不再整层重画（已完成）。
- [ ] 后续可继续细化：对象底座材质、门扇细节、树木阻挡寻路。
- [x] 人物与收容物建模重置：RimWorld 式 8 向骨架（头/躯干/双臂/双腿、行走摆腿摆臂、静止呼吸），世界层收容物差异化待机动效，卡片 diorama 复用同款 idle 悬浮（#38，`js/actor-rig.js`；118/118 通过，浏览器目视待做）。
- [x] 经营循环重做（#39）：禁止卖异常、协议改为日常维持（缺则掉稳度）、研究产出经济（满解密+值守研究室→拨款/协议补给）；130/130 通过，无头验证跨周期正常。
- [x] 科技树 UI 真·树状图谱重构（#41）：分支横向 lane + T1/T2/T3 递进 + 前置连线三态高亮，窄屏回退；135/135 通过，无头验证渲染正常。
- [x] 事件去现金 + 外交情报台重做（#40）：事件只产出洞察/协议/稳定度；外交改为四方派系情报博弈（GOC交好撤通牒、洞察预判威胁），不买卖异常/人员；135/135 通过。
- [ ] 科技树 UI 真·树状图谱重构（分支层级节点 + 前置连线，锁定/就绪/已激活三态高亮）。

## P1 — D 级人员监管（M9，A 档）

- [x] B1 预置 D 级监舍（5 间单人牢房），范围禁止施工与划区。
- [x] D 级默认关押：不游荡、不被自主 AI 派遣、不能手动移动、不能去休养室。
- [x] 押解：入职与普通任务 2 人、巡检 / 镇压 3 人，自动指派并全程跟随，人数不足拒绝任务。
- [x] 任务结束或封锁时押回牢房。
- [ ] B 档：合同期（到期记忆删除后解雇，表现突出可重新聘用）。
- [ ] C 档：子等级（IV 等只做高危任务）、任务后点名检疫、伦理待遇文案。

## P2 — Later

- [ ] Expand content via registries: 25+ total anomalies with at least 18 original entries balanced across the 4 domains (`reality`/`memetic`/`antimeme`/`entity`), 30+ Pure-Cultist hidden recipes, and distinct top-down entity animations for every anomaly.
- [ ] Split remaining UI/input orchestration in `js/pa-app.js` into dedicated modules (`ui/`, `input/`, `sim/`) if complexity grows further.
- [ ] Add PWA `manifest.json` + LAN host option in `server.mjs`.
- [ ] Expand the zero-dependency `node:test` suite with permanent browser CDP smoke coverage (`Playwright` remains unapproved).

## Blocked

- None.
