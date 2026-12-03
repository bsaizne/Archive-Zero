# 《ARCHIVE ZERO》（代号 SITE-09 ARCHITECT）产品需求文档（PRD）

> **当前基线**：v0.15.6 Research Disclosure & Cached Rendering
> **文档范围**：仅描述当前源码已实现的架构与机制；历史原型不作为主入口。
> **运行方式**：`node server.mjs`，访问 `http://127.0.0.1:5178/`（端口可由 `PORT` 覆盖）。

## 1. 产品现状

- 主游戏是 `42×26` 全屏 2D 俯视角 Canvas 收容站点：施工扩建、供电网、房间收容、人员外勤、异常突破、镇压与全站封锁共用同一世界状态。
- 当前经营循环包含非模态调拨事件、异常转运、周期结算、四谱系洞察与 13 节点科技树；撕箔、档案卡和研究/外交终端仍由主程序复用。
- 运行时为浏览器原生 ES Modules + Node.js 内置 HTTP 服务，零依赖、无构建步骤；美术锁定 Style A，0 外部图片、0 emoji。

## 2. 主入口与渲染地图

**`index.html` → `js/pa-app.js` → `js/pa-world.js` / `js/pa-renderer.js` → `css/pa.css`**

- `index.html` 只由 `pa-app.js` 启动当前游戏；主样式为 `pa.css`，共享样式为 `tokens.css`、`card.css`、`pa-shared.css`、`themes.css`。
- `pa-app.js` 负责输入/HUD、调拨事件、人员与施工调度、收容研究、经济、科技和持久化编排；`eventBus` 也在此导出。
- `pa-world.js` 负责地形、门/设施、精确房间 tiles 与多门组、BFS 供电、堆 A*、弱空间索引及封锁通行规则。
- `pa-renderer.js` 负责 Canvas 表现；静态地板/墙体进入 tile-keyed 离屏缓存，破口、照明、房间状态、精确凹形填充/边框和施工预览保持动态。

## 3. 当前系统边界

| 系统 | 当前实现与职责 |
| --- | --- |
| 施工 | `construction.js` 定义费用、校验、寻路和原子完成；`pa-app.js` 管理出资队列与 Engineer 自动施工，`pa-renderer.js` 绘制工地和进度。 |
| 收容 | `registries/containment-registry.js` 声明特性、设施、邻室互动与突变；`containment-rules.js` 提供无 DOM 的实时求值。 |
| 研究 | `anomaly-research.js` 负责幂等迁移、纯视图选择、未知信息遮蔽和证据日志；`card.js` 使用净化后的卡片视图。 |
| 经济 | `facility-registry.js` 提供站点费用与周期参数；`economy-transactions.js` 保证洞察支付确定性及周期防重复结算。 |
| 存档 | `save-game.js` 校验并规范化运行/meta 快照；`pa-app.js` 写入 `archive_zero_pa_v9` 与 `archive_zero_pa_meta_v1`，保留损坏备份和单次恢复。 |
| 时钟 | `simulation-clock.js` 提供固定步进、积压上限和按模拟速率换算概率；`simulationTime`、`lastSettledCycle` 入档，运行中每 10 秒自动保存。 |
| 拓扑缓存 | `topology-cache.js` 以结构签名和 WeakMap 缓存收容可达性；墙、门、供电和房间结构变化会失效重建。 |
| Staff | `staff-rules.js` 统一 SAN 归零后的死亡、撤退、崩溃结果并清理命令；`pa-app.js` 负责任务释放、自动休养与全灭判定。 |
| Server | `server.mjs` 导出可测试静态服务器，限制公开文件、GET/HEAD、本机 Host 与路径边界，并提供 CSP、nosniff、ETag/304。 |
| Tests | `tests/*.test.mjs` 使用零依赖 `node:test`；`node --test tests/*.test.mjs` 当前共 41 项永久回归。 |

### 未知优先研究

- 现役异常初始不直接公开完整六轴数值、协议需求和天赋；外勤逐步鉴定特性与环境因素，不能由视图选择器反写研究状态。
- 新发现写入带 `simulationTime`、`cellId` 的实验日志，最多保留 12 条；突变证据至少到研究等级 2 才公开。
- 未发现配方继续遵守 zero-spoiler；`archive_zero_meta_v3` 仅供过滤迁移读取，PA 不写入该旧键。

## 4. 内容现役与休眠边界

- **10 active**：`data.js` 的 `INITIAL_ANOMALIES` 与 `PACK_POOL` 合计 10 个现役异常；`packs-registry.js` 的 `ALL_ANOMALIES` 只合并这两组。
- **6 dormant originals**：`original-anomalies-registry.js` 的 6 个原创异常及 `original-pixel-art.js` 的专属绘制仍保留，但不进入现役抽取、事件或 Codex；`anomaly-art-registry.js` 集中保存现役与休眠调色板。
- 非模态调拨 desk 是当前事件/转运入口；撕箔与物理卡美术是可复用共享模块，不应再把主界面描述为旧 Pack Shelf 自由桌面。

## 5. 历史三组与共享文件边界

| 历史组 | 独立入口与专属模块 |
| --- | --- |
| 早期布局对比 | `legacy-layouts.html` + `js/app.js` + `js/diorama.js` |
| v0.7 密教自由桌面 | `legacy-tabletop.html` + `js/tabletop.js` + `js/tabletop-data.js`；`spatial-rules.js` 属于该桌面空间规则 |
| v0.8 地下纵向剖面 | `legacy-cross-section.html` + `js/site-app.js` + `js/site-sprites.js` + `css/site.css` |

- 三组历史入口均保留且不能替代 `index.html`；它们仍由 `server.mjs` 的公开白名单明确放行。
- `data.js`、`card.js`、`pixel-art.js`、`pack.js`、`audio.js`、`sigils.js` 以及部分 registry/CSS 是现役与历史共享文件。现役通用界面样式已抽至 `pa-shared.css`；`layout.css` 和 `tabletop.css` 仅由历史入口加载，修改其他共享模块仍需考虑历史原型兼容性。

## 6. 当前验证基线

- `node --test tests/*.test.mjs`：41/41 通过；`server.mjs`、`js/*.js`、`js/registries/*.js`、`tests/*.mjs` 均通过 `node --check`。
- 文档同步不改变游戏规则，不删除历史原型，不引入依赖、外部图片或 emoji。
