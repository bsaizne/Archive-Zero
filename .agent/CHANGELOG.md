# CHANGELOG

## 2026-12-05

### 科技树排版改为常规树形（节点链 + 连线 + 详情条，未发版）
- 科技树不再是「卡片网格」，改为真树排版（js/pa-app.js、css/pa-shared.css）：每分支一条节点链，节点为紧凑胶囊（状态圆点 + 代号 + 名称），节点间以带箭头的长连接线（rail）相连、前置点亮转绿发光；点击节点在底部详情条显示描述/花费/研发按钮。状态优先选中项高亮。保持深色科技板配色不变。
- 验证：node --check 通过；node --test 135/135；无头渲染确认 12 节点 / 8 连线 / 详情条正常、无异常。
## 2026-12-05

### 科技树视觉重做 — 深色全息科技终端（未发版）
- 科技树弹窗改为深色科技板（css/pa-shared.css，#techModal 作用域）：不透明深蓝底 + 网格 + 外发光描边；分支 lane 半透明深色带、节点深色卡带分支色描边，三态（锁定暗 / 可研发金色脉冲 / 已激活绿色发光）；连接线改为发光光轨（前置点亮转绿发光）；active tab、资源条、capstone 全部适配深色。
- 修复弹窗背景半透明透出游戏画面导致观感脏乱的问题（background 与 background-image 冲突 → 纯色底 + 网格层）；弹窗层级提到 z-index 80，避免被地图警报浮条遮挡。
- 验证：node --check 通过；node --test 135/135；无头实渲染确认科技树完整、遮罩不透明、无异常。
## 2026-12-05

### 删除强制失败机制 — 仅主动撤离结束一局（未发版）
- 移除所有强制失败结案（js/pa-app.js）：`triggerGameOver` 对除 `evacuated` 外的一切结局立即返回；休谟归零不再启动 CK 20s 倒计时（只告警）、3 处突破不再触发 O5 核弹、连续赤字不再被 O5 接管。一局现在只有全员主动撤离才会结束。
- 验证：node --check 通过；node --test 135/135；无头实跑确认正常启动运行、无结案弹窗、无控制台异常。
## 2026-12-05

### 移除「三种强制结案预警」板块（未发版）
- 目标追踪 popover 删除「三种强制结案预警（避免踩线）」整块（休谟归零 / 3 处突破核爆 / 连续赤字接管三条预告）——该预警不符合实际玩法、徒增噪音。保留底层失败判定与主线里程碑/难度展示不变。
- 验证：node --check 通过；node --test 135/135；无头验证 popover 渲染正常、无异常。
## 2026-12-05

### 文案精简 — 去除多余解释性文本、改用专业术语（未发版）
- 精简玩家可见文案（index.html、difficulty-registry、events/packs/facility/toolbar/tech 各 registry）：弹窗说明段、卡包/设施/工具描述、科技节点 summary、难度摘要、HUD title 统一改为简洁专业表述，删除教学式啰嗦与口语（如「可从容画墙建室…」「不出异常！」「唯一钥匙」等）。
- 同步修正事件 detail/tags 中因 #40 事件去现金而过时的数值（+₵45/+₵110/+₵140/+₵150/O5 危境津贴等 → 洞察）。
- 保留异常档案 quote/rules 氛围文本与操作失败反馈（pushTicker 指引），仅精简说明性文字。
- 验证：node --check 全通过；node --test 135/135 通过；无头浏览器确认弹窗文案精简后无溢出、无控制台异常。
## 2026-12-04

### 科技树 UI 重构 — 真·树状图谱（未发版）
- 把原来「4 列卡片堆叠」改为树状布局（css/pa-shared.css、js/pa-app.js）：每条分支一条横向 lane，T1→T2→T3 节点从左到右递进，节点间用前置连线（已点亮=绿色实线、未满足=灰色虚线）；节点三态（已激活绿/可研发金/锁定灰）+ Tn 层级徽标、名称、花费与操作按钮；窄屏自动堆叠并隐藏连线。
- 验证：node --check 通过；node --test 135/135 通过；无头浏览器验证 4 lane × 12 节点渲染正常、无控制台异常。
## 2026-12-04

### 事件去现金 + 外交情报台重做（未发版）
- **事件不再凭空给钱**：血月退散、异常低语、低语回声、论文发表、GOC 稽查/高压复核等事件，把现金奖励全部改为产出洞察/协议/稳定度；血月退散只给洞察不给钱。
- **外交重做为情报/关系博弈**（新增 js/diplomacy.js）：删除「选异常→交换」表单，改为 O5/GoI 外交情报台——GOC/黑市/混沌分裂者/蛇之手四方态度仪表盘，提供「向 GOC 交好」（花预算提升关系、撤销在途通牒）与「情报预判」（花 1 洞察预报下次威胁）两个非买卖操作。
- **验证**：node --check 通过；node --test 135/135 通过（新增 tests/diplomacy.test.mjs 5 项）；无头验证外交面板渲染正常、无控制台异常。
## 2026-12-04

### 经营循环重做 — 禁止卖异常 / 协议转为日常维持 / 研究产出经济（未发版）
- **删除叛卖（`js/pa-app.js`、`js/registries/recipes-registry.js`）**：`runTalkOp` 对在押异常的「移交换钱」分支改为拒绝（`[收容纪律] 在押异常不可移交或出售`）；删除 `goi_sell_keter` 配方（黑市交割 240+MTF）。收容物不再能以任何形式出售。
- **协议=日常维持（`js/containment-rules.js`、`js/pa-app.js`、`js/data.js`）**：新增 `getMissingProtocols`，为 10 个异常各声明必需协议（sra/faraday/mirror/amnestics/mnestics，依据其档案规则分配）；周期结算中每缺 1 项协议扣 1 稳定度——维持收容成为持续成本，协议不再是突破后才有用的摆设。
- **研究产出经济（新增 `js/economy-research.js`）**：值守研究分析室中，满解密(3/3)在押异常每周期产出研究拨款 + 按域概率补给协议（memetic→A级、antimeme→W级），形成「收容→研究→协议/资源→维持收容」闭环，使满员良好运营的监狱严格优于空监狱。
- **UI**：`index.html` 研究/外交弹窗标题与说明去掉「转交高危异常换巨额预算」的误导文案。
- **测试**：新增 `tests/protocol-upkeep.test.mjs`(5)、`tests/economy-research.test.mjs`(7)，更新 `tests/recipes-registry.test.mjs`（配方数 -1，卖异常改为「不可出售」断言）；全套 **130/130** 通过；无头浏览器验证跨周期资金增长、无控制台异常。

## 2026-12-04

### 人物与收容物建模重置 — RimWorld 式 8 向骨架动作（未发版）
- **新模块（`js/actor-rig.js`）**：新增纯前端骨架渲染器。人物拆为头 / 躯干 / 双臂 / 双腿分件，按 `angle` 量化到 8 向俯视，行走时按步态相位交替摆腿、反相摆臂，静止时呼吸脉冲；朝向经 `facingDepth` 区分正/背面（面朝上时头发覆盖+手臂置于身后）。零依赖、零外部图、零 emoji，纯 Risograph 扁平墨线。导出纯函数 `quantizeOctant / octantVector / facingDepth / gaitPhase / limbSwing / breathe / paletteFor / anomalyIdleTransform` 供测试。
- **接入（`js/pa-renderer.js`）**：`drawTopDownStaff` 与 `drawTopDownRaider` 的人形部分改为调用 `drawActorRig`（特工/MTF/工程师/D级/袭击者各有专属调色板），保留视锥、选择环、EGO 光环、阴影、HP/SAN 条、工作进度条、名称牌等叠加层。删除旧的椭圆躯干+圆头几何体。
- **收容物待机动效（世界层）**：`drawTopDownAnomaly` 用 `anomalyIdleTransform` 为每个异常套用差异化待机（悬浮/上下浮动/左右摇摆/旋转），剪影随动、接地阴影固定、风险色环固定，增加俯视立体感。
- **收容物卡片（`js/pixel-art.js`）**：`renderStyledDiorama` 复用同一 idle 变换，按整像素吸附做悬浮/浮动，并加随动接触阴影（悬空时收缩），保持像素画清晰。
- **画面异常修复（无头浏览器定位）**：初版替换 `drawTopDownStaff` / `drawTopDownRaider` 身体时，误删了这两个函数各自开头的 `ctx.save()` 所对应的 `ctx.restore()`，导致每帧每个单位净泄漏一层 canvas 状态栈，累积后污染整个图层，使地图墙体/房间/门全部消失（只剩地板）。用无头 Chrome + CDP 抓取 `Runtime.exceptionThrown`（无）、对照 `git stash` 前后的 HEAD 截图确认是本批改动引入，再逐个统计 `ctx.save/restore` 平衡定位到两处缺失 restore。已补齐两处 `ctx.restore()`，地图与卡片 diorama 恢复正常。
- **验证**：`node --check` 全部通过；`node --test --experimental-test-isolation=none tests/*.test.mjs` **118/118** 通过（新增 `tests/actor-rig.test.mjs` 9 项）。无头浏览器（Chrome 158 + CDP）实渲染：初始视图房间/墙/门/设备齐全，角色为分件骨架小人，卡片 diorama 正常。

## 2026-12-04

### 地下扩建 — 施工队列支持「从边缘自动推进」（未发版）
- **问题**：玩家反馈「无法在基础建筑外扩建」。核查后并非校验层禁止——`validateConstructionJob` 只查 `inBounds`（0..99 / 0..79）与 D 级监舍区，从不限制到原 56×36 外壳；真正的阻塞在**派工可达性**：开挖（`demolish`）是唯一能把基岩变地板的扩建起手式，但工程师需要一个可通行的相邻格才能动工，整片外围都是基岩；旧逻辑里空闲工程师只取「队列中第一个 queued 任务」，若它不可达就给自己设 `retryAt` 后**反复重试同一格**，同时该任务被标成 `assigned` 后别的工程师无法接手 —— 于是远处的开挖任务永远卡死，看起来就是「点了没反应」。
- **修复（`js/pa-app.js`）**：新增 `tryAssignReachableJob()`，空闲工程师改为**扫描队列、只认领当前真的能寻路到达的 queued 任务**；不可达的任务打上 0.9s 冷却后跳过（每帧最多探测 24 项，避免拖动刷一大片时每帧寻路风暴）。已认领任务若中途变得不可达，则**退回队列**（清 `assignedStaffId`、给短冷却）并立即改认领一个可达任务，而不是死磕岩层。这样随着前沿逐格挖通，更深的开挖任务会自动变为可达并被接手 —— 拖一大片开挖会从边缘向内「自动推进」。
- **验证**：`node --check js/pa-app.js` 通过；`node --test --experimental-test-isolation=none tests/*.test.mjs` **109/109** 通过；另用真实模块做逻辑探针：把开挖队列故意排成「远→近」(60,58,55,59,56,57)，工程师仍按 55→60 逐格挖通全部 6 格（PASS）。浏览器目视验证待做。

## 2026-12-04

### M9 D 级人员监管 — 监舍、押解、封锁回收（未发版）
- **依据**：SCP 维基《D级人员的雇佣、利用以及管理方法》《D级人员的职务分配及职务后续处理基准书》《伦理委员会D级人员住宿规则》——D 级主要来自死刑犯，默认关押在单人牢房，外出必须有人监视。
- **监舍（`js/pa-world.js`、`js/construction.js`）**：B1 南侧预置 D 级监舍（19..36 × 31..38：食堂带 + 5 间单人牢房 + 电子门），`DCLASS_CELLS` 导出牢房位；监舍范围禁止施工、拆除与划区。
- **规则（`js/dclass-rules.js`、`js/pa-app.js`）**：D 级默认 `confined` 关押（缓慢恢复、不游荡、不被自主 AI 派遣、不能手动移动、不能去休养室）；入职与普通任务需 2 名押解员，巡检 / 镇压等特殊任务需 3 名监视人员，人数不足直接拒绝任务；押解员自动指派并全程跟随；任务结束或封锁时 D 级被押回牢房。
- **界面**：人员卡显示「监舍关押 / 押解执勤」并禁用撤退休养；征召按钮说明押解要求。
- **验证**：`node --check` 59/59 通过；`node --test tests/*.test.mjs` **109/109** 通过（新增监舍可达与保护、押解规则 2 项）；浏览器目视验证待做。

### 地形缓存局部重绘 — 施工改一格只重画 5×5（未发版）
- **局部重绘（`js/pa-renderer.js`）**：地形缓存不再每帧拼整表签名字符串，也不再在变化时重画整层；改为每帧用类型化数组比对瓦片，只重画变化格及其两格邻域（墙影、路面标线、水岸都依赖邻居）。静态绘制拆成 `paintStaticTile()`，每格都完整覆盖自己的格子，所以局部重绘与整层重绘结果一致。
- **验证**：`node --check` 58/58 通过；`node --test tests/*.test.mjs` **107/107** 通过（新增单格重绘覆盖与脏区标记 2 项）；浏览器目视验证待做。

### M7 地表材质重做 — 参照监狱建筑师的户外材质分离（未发版）
- **户外调色板（`js/pa-world.js`、`js/pa-renderer.js`）**：新增 `T_PAVING` / `T_DIRT` / `T_WATER` 三种地表瓦片；草地改为饱和绿 + 草叶簇（不再画网格），泥土＝卵石 + 暗斑，铺石＝错缝石板，沥青＝深灰 + 人行道带 + 白色中线，水面＝波纹 + 暗岸。
- **布局（`js/pa-surface.js`）**：直升机坪、撤离点与车库地面改用铺石；新增泥土场与一口池塘；新增 `decor`（24 棵树、6 丛灌木、3 块岩石），纯装饰、不影响寻路。
- **规则（`js/pa-world.js`、`js/save-game.js`）**：水面不可通行（单层与跨层寻路都绕行）；地表瓦片上限放宽到 `T_WATER`，`decor` 随存档保存并校验，旧存档读档恢复默认装饰。
- **验证**：`node --check` 58/58 通过；`node --test tests/*.test.mjs` **105/105** 通过（新增池塘绕行与装饰校验）；浏览器目视验证待做。

### M6 基础材质 — 参照监狱建筑师的程序化瓦片材质（未发版）
- **材质系统（`js/pa-renderer.js`）**：新增 `drawMaterialTile()` 与 `MATERIAL_TONES`，每种瓦片一套可读材质，并用确定性哈希给每格 4 档色差，大面积地板不再是一片平涂；细节只用色调与墨线，仍是 Style A 的纸本语言、零外部图片。
- **地下**：基岩＝地层斜线 + 砂粒；混凝土＝伸缩缝 + 骨料点 + 偶发发丝裂纹；收容室＝内嵌边框；铅壁＝交叉排线 + 四角铆钉；工业＝琥珀封层 + 花纹钢板钉；医疗＝四分缝 + 十字标。
- **地表**：空地＝点彩 + 草丛；路面＝砂粒 + 路缘石 + 直道中线虚线（按相邻瓦片判断走向，路口不画）。
- **墙体与门**：墙顶双色浇筑 + 模板缝 + 对拉孔；门洞加钢框。
- **验证**：`node --check` 58/58 通过；`node --test tests/*.test.mjs` **104/104** 通过（新增材质绘制与路面标线 2 项）；浏览器目视验证待做。

### M5 双层站点规则与平衡 — 地表暴露、车队补给、撤离点撤退、GoI 从地表进入（未发版）
- **地表暴露（`js/pa-app.js`、`js/surface-rules.js`）**：突破异常到达地表后强制显形，并在每次能力脉冲额外流失休谟 0.08、预算 ₵35；非实体类异常在地表改为游荡开阔地。
- **车队补给（`js/surface-rules.js`、`js/pa-app.js`）**：每 3 个班次一支补给车队自车库出发，送达 ₵60 + 周期 ×6（上限 +120）与记忆删除剂 ×1；地表有分裂者或突破异常时车队被拦截，本轮补给全损。车队状态随存档保存。
- **撤离点撤退（`js/pa-app.js`、`index.html`、`css/pa.css`）**：右上角新增【撤离】按钮（4 秒内二次点击确认），全员经主竖井前往地表撤离点；抵达后员工离场（`evacuated`），全部在编人员离场即触发「全员撤离 — 站点封存」结案。
- **GoI 突袭改为地表进入（`js/pa-surface.js`、`js/pa-app.js`）**：突袭改从南 / 西 / 东三处地表大门攻入，再经主竖井下潜；B1 气闸保留为结构但不再作为入口。
- **验证**：`node --check` 58/58 通过；`node --test tests/*.test.mjs` **102/102** 通过（新增车队结算、撤离点与大门位置 2 项）；浏览器目视验证待做。

### M4 双层站点地表预置内容 — 行政区、岗哨、直升机坪、车队、撤离点（未发版）
- **布局（`js/pa-surface.js`）**：`createInitialSurfaceWorld()` 预置主竖井所在的行政区（22..34 × 14..26，含三道门、两台摄像头与安保台）、南 / 西 / 东三处岗哨、三车位车队车库、直升机坪、撤离点以及连接它们的路面；全部为只读内容，地表仍不可建造。
- **新瓦片与渲染（`js/pa-world.js`、`js/pa-renderer.js`）**：新增 `T_ROAD = 8` 路面瓦片；地表按 `surface.features` 绘制直升机坪 H 标、车队车位、撤离点虚线框与各区标签。
- **存档（`js/save-game.js`、`js/pa-surface.js`）**：地表瓦片上限放宽到 `T_ROAD`，`features` 随存档保存并校验；M4 之前的存档没有 `features` 时读档恢复默认预置内容。
- **验证**：`node --check` 57/57 通过；`node --test tests/*.test.mjs` **100/100** 通过（新增地表预置布局、竖井到直升机坪 / 撤离点可达 2 项）；浏览器目视验证待做。

### M3 双层站点跨层移动 — 主竖井 portal、员工/突破/分裂者跨层、战斗/视野/CCTV/收容的楼层过滤（未发版）
- **主竖井（`js/pa-world.js`、`js/pa-surface.js`）**：新增 `SHAFT_PORTALS` 与 `getPortalsForFloor()`，B1 与 G0 在 (28,20) 互设竖井；两层 `portals` 随存档保存，`save-game.js` 按 portal 规则校验 world 与 surface。
- **跨层寻路与移动（`js/pa-app.js`）**：新增 `findFloorPath()` / `getPortalContext()` / `onSameFloor()`；同层仍走单层 A*，跨层目标经 portal 多层搜索；员工、分裂者、突破异常与押运四条移动循环在 portal 步骤切换楼层并落在对侧格；选中员工后点击竖井可派往另一层。
- **楼层过滤**：交战、开火视线、模因脉冲、设备破坏、收容撬门、门禁抢修、摄像头加成与封锁判定都要求同层或 B1；B1 专属工作状态（休养 / 值守 / 巡检 / 施工）在地表自动解除；地表点击只做选中、派遣与移动，建造工具仍只在 B1。
- **渲染（`js/pa-renderer.js`）**：两层各绘制本层竖井舱口；突破异常改为按 breach 楼层绘制（`breachSprites`），监控叠层不再锁死在 B1。
- **文字基线修复（`js/pa-renderer.js`）**：收容室模板绘制不再把 `textBaseline='top'` 泄漏给后续绘制；每帧开头重置文字状态，门禁悬停卡片、异常名牌、分裂者标签与事件标记都显式使用 `alphabetic` 基线，文字不再溢出卡片。
- **验证**：`node --check` 57/57 通过；`node --test tests/*.test.mjs` **98/98** 通过（新增竖井预置、B1↔G0 往返路径、world portal 校验、悬停卡片文字回归 4 项）；浏览器目视验证待做。

### 地图扩容 — 100×80（监狱建筑师小型地图），旧 56×36 存档自动补齐（未发版）
- **规格参考**：监狱建筑师小型 100×80、中型 150×120、大型 200×160；本次先扩到小型，后续加大时复用同一套补齐逻辑。
- **网格（`js/pa-world.js`）**：`GRID_W` / `GRID_H` 改为 100 / 80，新增 `LEGACY_GRID`（56×36）与 `SITE_FOCUS`；设施坐标、3 个突袭气闸、部署扇区与房间全部保持原位，新增区域是基岩（地下）与空地（地表）。
- **存档迁移（`js/save-game.js`）**：`normalizeRunSnapshot()` 默认尺寸改为当前网格；检测到 56×36 旧网格时自动补齐（地下补基岩、地表补空地），版本号仍为 9，畸形网格照旧拒绝。
- **镜头（`js/pa-app.js`）**：`fitCameraToSite()` 改为框住 `SITE_FOCUS`；最小缩放按视口动态计算，保证永远能缩到看见整张地图。
- **验证**：`node --check` 57/57 通过；`node --test tests/*.test.mjs` **94/94** 通过（新增旧网格补齐与地表补齐 2 项）；浏览器目视验证待做。

### M2 双层站点渲染与楼层切换 — 两层地形缓存、楼层按钮 / F 键、地下外围地层纹理（未发版）
- **两层地形（`js/pa-renderer.js`）**：地形缓存按楼层对象各存一层（`WeakMap`），B1 与 G0 互不驱逐；新增 `T_GROUND` 地表瓦片配色，地表层不再绘制 B1 模板文字（`isSurfaceWorld()`）。
- **外围纹理**：地下层四周绘制按世界坐标锚定的水平岩层带与地图描边（只画可见范围），地表层四周绘制开阔地形与虚线勘界。
- **楼层切换（`js/pa-app.js`、`index.html`、`css/pa.css`）**：新增 `state.viewFloor`（不写入存档）、左上角 `#btnFloorToggle` 楼层按钮与快捷键 `F`，状态栏楼层指示位同步显示 `B1 地下` / `G0 地表`。
- **按楼层过滤**：渲染只画当前楼层的员工、突破、分裂者与押运；电网 / 监控 / 部署叠层与建造工具在地表层停用，画布点击在地表层不触发任何 B1 操作。
- **验证**：`node --check` 57/57 通过；`node --test tests/*.test.mjs` **92/92** 通过（新增楼层归属与渲染冒烟 2 项）；浏览器目视验证待做。

### M1 双层站点数据层 — `state.surface`、实体 `floor`、v9 迁移与 `findPath` portal 上下文（未发版）
- **楼层 id（`js/floors.js`）**：新增无依赖叶子模块，导出 `FLOOR_B1` / `FLOOR_G0` / `FLOOR_IDS` / `DEFAULT_FLOOR`、`isFloorId()` 与 `ensureEntityFloor()`。
- **地表 G0（`js/pa-surface.js`、`js/pa-world.js`）**：新增 `createInitialSurfaceWorld()` / `serializeSurface()` / `deserializeSurface()` 与瓦片常量 `T_GROUND = 7`；`state.surface` 是 56×36 全空地、不可建造、集合为空的预置楼层（内容在 M4 预置）。
- **实体 `floor`（`js/pa-app.js`）**：初始员工、新聘员工、突破、分裂者小队与三处押运创建点写入 `floor: 'b1'`，`buildRunSnapshot()` 与读档路径再统一兜底。
- **存档 additive 字段与 v9 迁移（`js/save-game.js`）**：`normalizeRunSnapshot()` 为 staff / raiders / breaches / transfer / deferred 补默认 `floor: 'b1'`（未知楼层判为损坏存档），并在 `surface` 存在时按 world 同规则校验瓦片、集合与 portal。
- **`findPath` portal 上下文（`js/pa-world.js`）**：原单层搜索改名 `findPathOnFloor`，逻辑不变（门禁代价抽成 `doorStepCost`）；新增 `portalContext: { floors, startFloor, goalFloor, portals }` 的多层 Dijkstra，步骤带 `floor`，经 portal 落地的步骤带 `viaPortal: true`，上下文不可用时回退单层搜索。
- **验证**：`node --check` 57/57 通过；`node --test tests/*.test.mjs` **90/90** 通过（新增 `tests/two-floor-data.test.mjs` 共 10 项）。

### M0 双层站点第一步 — 状态栏分组、加粗分隔线与楼层指示位（未发版）
- **状态栏分组（`index.html`、`css/pa.css`）**：`.hud-status` 的直接子元素改为 品牌 | 楼层指示位 | 状态组（危险度、班次） | 资源组（预算、收支账本、电网负荷、休谟、洞察）；两个组用 `.hud-group` 包裹并带 `role="group"` 与 `aria-label`。
- **加粗分隔线**：组与组之间使用 `2px` 的 `--chrome-mute` 竖线，组内条目仍是 `1px` 的 `--chrome-line`。
- **楼层指示位**：新增只读占位 `#floorIndicator.hud-floor`（`elevator` 象形图标 + `B1` + `地下`），楼层切换按钮与快捷键留到 M2；窄屏（≤1040px）隐藏“地下”文字。
- **兼容性**：所有既有 id 与 `.hud-ico[data-ico]` 水合路径不变，`updateHUD()` 中 `dangerEl.parentElement` 仍指向 `.hud-danger`，无测试依赖状态栏结构。
- **验证**：`node --check` 54/54 通过；`node --test tests/*.test.mjs` 80/80 通过（沙箱内默认并行模式会 `spawn EPERM`，改用 `--experimental-test-isolation=none` 单进程运行）。
- **流程变更**：按用户要求删除 Orca / DSH 派发流程（整个 `.agents/` 目录与 `AGENTS.md` 多代理章节），改为单代理 Plan → Implement → Verify → Review，记录于 `DECISIONS.md` #31。

### v0.21.0 UI Shell Overhaul — Prison-Architect Chrome, Catalog-Paper Tips & System Fonts
- **Market Research**: Studied Lobotomy Corporation, Prison Architect (classic + 2), SCP: Site Director, SCP: New Management, SCP Architect X, Papers Please, Citizen Sleeper, Control and Obra Dinn, plus two live browser screenshot rounds and three style demos; three earlier directions (archival print, terminal, brutalist) were rejected by the user.
- **Tokens & Components (`css/tokens.css`, `css/pa-shared.css`)**: Added chrome/card palettes and system-only font stacks; buttons, backdrops, close buttons and window shells lost their radius, blur, gradients and hover lift.
- **HUD (`index.html`, `css/pa.css`, `js/pa-app.js`)**: Replaced the clipped pill row with left speed controls, a centered status strip (danger segments + icon/number pairs with semantic colors) and right entry buttons with badges; all entries are reachable at 1280px.
- **Bottom Toolbar**: Blueprint square buttons with labels, red emergency blocks, dark sub-tool palette, and horizontal scrolling rows on mobile.
- **Dossier Windows**: Tech, Ops, Codex and Save modals share one tab bar and use catalog-paper sheets with hard edges.
- **Tips**: Ticker, briefing banner, context pill and every `title` tooltip now render as catalog cards (red top rule, call number, punched hole, hard shadow); `setupTooltips` keeps `aria-label` for accessibility.
- **Icon Rebuild (`js/sigils.js`)**: Replaced the 1.65px etched outlines with 47 solid pictograms on the same 24 grid (2.6px line weight, 1–3 solid shapes each) after the user reported they were unreadable at 16px; added `facility`, `cctv` and `shield` and reassigned the toolbar so no two buttons share a glyph.
- **Verification**: 54/54 files passing `node --check`, **80/80 permanent `node:test` checks**, `git diff --check`, 0-emoji scan, and desktop/mobile Chrome screenshots with 0 console errors and no horizontal overflow. Dossier tab switching is verified statically only.

### v0.20.0 Phase C — Manual Save Slots, JSON Export/Import, Confirmed New Run & Difficulty Presets
- **DOM-Free Slot Manager & Envelopes (`js/save-slots.js`)**: Added 4 manual slots (`archive_zero_pa_slot_1..4`) holding validated v9 payloads inside `archive-zero-save-slot` envelopes, `archive-zero-save-export` envelopes for JSON export, import validation (bare v9 snapshots accepted; unknown or too-new envelopes, non-JSON and >4 MB payloads rejected), slot listing with `empty`/`ok`/`corrupt`/`error` states, quota-safe writes and deterministic export filenames.
- **Difficulty Presets (`js/difficulty-registry.js`)**: Added 4 declarative presets (`intern` / `standard` / `hardened` / `apocalypse`) scaling initial funds, stipend, upkeep, cycle containment pressure (clamped to ≤0.97 so it stays a probability), fieldwork SAN drain and raider HP, plus optional raid reinforcements; persisted in `archive_zero_pa_settings_v1` and inside every run snapshot.
- **Save Manager, Confirmed New Run & Staged Loads (`js/pa-app.js`, `index.html`, `css/pa.css`)**: Extracted `buildRunSnapshot()` shared by autosave and slots, added `suppressAutoSave` so staged loads and new runs cannot be overwritten by `pagehide`/periodic writes, slot save/load/export/delete with two-step arming, JSON import into a chosen slot, a real New Run confirmation dialog with difficulty selection (replacing the double-click arming), difficulty rows in the Objectives popover, and topmost-modal focus trapping.
- **Raid Scaling & Schema (`js/goi-events.js`, `js/save-game.js`)**: `createCiRaidSquad` accepts backward-compatible `extraRoles` / `hpMult`, and `normalizeRunSnapshot` validates the optional `difficulty` field.
- **Verification**: **80/80 permanent `node:test` checks across 18 files** (+13 new in `difficulty-registry.test.mjs` and `save-slots.test.mjs`), 54/54 files passing `node --check`, `git diff --check`, 0-emoji check, and two temporary zero-dependency Chrome CDP runs (0 console errors) covering slot save/load/export/import/delete, invalid-import rejection, confirmed new run on `hardened` (₵198 start), difficulty persistence and slot independence from the autosave.

### v0.18.1 Three-Level Bottom Toolbar Taxonomy (Category → Subcategory → Tool)
- **Declarative Toolbar Registry (`js/registries/toolbar-registry.js`)**: Extracted bottom build/facility/staff/protocol menus into a pure 3-level hierarchy: `选择` / `建造`（结构墙地、门禁闸口、房间划区） / `设施`（电力管网、收容与安保、站点设备） / `编制`（人员征召、执勤调度） / `协议`（战术消耗）.
- **Compact UI & Interaction (`index.html`, `js/pa-app.js`, `css/pa.css`)**: Added subcategory tabs (`.pa-subcat-bar`) with item counts, color-coded room-zone dots, inline active-tool description strip (`.pa-tool-hint`), per-category subcategory memory, click-to-collapse on active category, and scoped auto-Utilities view (`设施 → 电力管网` only).
- **Verification**: Added `tests/toolbar-registry.test.mjs` (2 checks, 59 total permanent tests); passed `node --check` and `node --test tests/toolbar-registry.test.mjs`.

## 2026-12-03

### v0.18.0 Prison Architect Core Framework (Multi-Room Zoning, Power Load, Deployment [D], Autonomy, O5 Grants & Voluntary Intake)
- **Multi-Room Zoning & New Objects (`js/registries/rooms-registry.js`, `js/pa-world.js`, `js/construction.js`)**: Added 5 functional room types (`power`, `security`, `medical`, `research`, `armory`) with enclosed flood-fill zoning (`tryZoneFunctionalRoom`), pre-zoned North core rooms (`PWR-01`, `SEC-01`, `MED-01`), and 3 new Engineer-constructed objects: `capacitor` (`+45` capacity), `research_desk` (manned passive Insight generation + click-to-research), and `armory_rack` (automatic E.G.O auto-equip).
- **Connected-Component Power Load & Overload Trips (`js/power-grid.js`)**: Upgraded `recomputePowerGrid` to compute per-circuit capacity (`100` per generator, `+45` per capacitor) vs real consumer load (`remote` 15, `sra`/`faraday` 25, `camera` 10, `security`/`research_desk` 20). Overloaded circuits trip cleanly with HUD/canvas alerts until capacity expands; starting site begins at `125/145`.
- **Deployment View `[D]`, Staff Autonomy & Danger Thermometer (`js/deployment.js`, `js/pa-app.js`, `js/pa-renderer.js`)**: Added `[D]` sector deployment overlay (`b1`, `b2`, `hub`, 3 raid airlocks, `south_expansion`, and zoned `security`/`research`/`armory` rooms) with left-click `+1` / right-click `-1` and 1-click recommended defense deployment. Deployed/idle staff now autonomously intercept raids & breaches, run routine wing fieldwork, man Security consoles (`+30%` CCTV suppression DPS & site-wide response) and Research terminals (`+1` Insight / 18s), recover `+30%` faster in operational Medical wards, and auto-equip E.G.O at Armories. Added top-HUD **Power Load** and **Site Danger Thermometer**.
- **O5 Grants, Voluntary Intake & Dormant Pack Cleanup (`js/grants-intake.js`, `index.html`, `css/pa.css`)**: Upgraded the non-modal Dispatch Desk into a 3-tab Command Desk (`电报调度` / `O5 拨款` / `自主接收`) with 6 architectural grants (advance + auto-completion rewards, max 2 active) and cycle-gated Voluntary Intake tiers with signing bonuses. Removed dormant foil-pack modal DOM (`#reqPackModal`, `#packModal`, `#choiceModal`) and dead ceremony handlers from `pa-app.js`.
- **Verification**: Expanded to **57 permanent `node:test` checks** (`power-grid.test.mjs`, `rooms-deployment.test.mjs`, `grants-intake.test.mjs` +8 checks), 47/47 files passing `node --check`, `git diff --check`, 0-emoji check, and live Chrome CDP regression verifying HUD load/danger, Deployment `[D]` persistence, O5 Grants, Voluntary Intake, Mobile `390×844` zero overflow, and 0 console errors.

### v0.17.0 Expanded 56×36 Site Map, GoI Raid Airlocks & Legacy Prototype Cleanup
- **56×36 Expanded Architectural Floorplan (`js/pa-world.js`, `js/pa-renderer.js`, `js/topology-cache.js`)**: Expanded SITE-09 from `42×26` to `56×36` (`SITE_ANCHORS` exported as single source of truth), adding 8 symmetric `5×4` B1/B2 cells, a 4-tile main spine corridor, 2 starting CCTV cameras, an 11-row South expansion bedrock wing, and **3 pre-placed GoI Raid Airlocks** (South double-gated main entrance + West Service Airlock + East Cargo Airlock, each wired with powered inner remote bulkhead gates).
- **Multi-Airlock GoI Raids (`js/goi-events.js`, `js/pa-app.js`, `js/save-game.js`)**: `ci_entrance_raid` now selects and telegraphs a target airlock (`south`/`west`/`east`) with a canvas radar marker; `fortify_airlock` locks that exact airlock's doors and weakens the arriving squad; updated camera min-scale (`0.18` mobile / `0.26` desktop) and v9 save grid validation (`56×36`, safely backing up legacy `42×26` saves to `_corrupt_backup`).
- **Legacy Prototype Cleanup (`server.mjs`, `tests/server.test.mjs`)**: Removed 13 archived early prototype files (`legacy-layouts.html`, `legacy-tabletop.html`, `legacy-cross-section.html`, `js/app.js`, `js/diorama.js`, `js/tabletop.js`, `js/tabletop-data.js`, `js/registries/spatial-rules.js`, `js/site-app.js`, `js/site-sprites.js`, `css/site.css`, `css/layout.css`, `css/tabletop.css`) per user confirmation and tightened `server.mjs` public allowlist to `index.html`, `css/`, and `js/`.
- **Verification**: 40/40 JS/MJS files passing `node --check`, **49/49 permanent `node:test` checks** passing (including 3-airlock A* connectivity, multi-airlock squad spawn, and removed legacy 404 checks), `git diff --check`, and live Chrome CDP verification (Desktop `1280×800`, Mobile `390×844` zero overflow, West Airlock raid fortify & spawn, legacy `42×26` save backup recovery, 0 console errors).

### v0.16.0 GoI Periodic Events & Raids (`eventBus`)
- **Pure GoI Consequence State Machine (`js/goi-events.js`)**: Added DOM-free GoI state tracking (`gocStanding`, `gocUltimatumArmed`, `blackMarketDeals`, `blackMarketHeat`, `ciRaidsRepelled`, `bloodMoonCount`, `pendingFollowups`), deterministic follow-up scheduling/popping, Blood Moon modifiers, Black Market asset-surrender selection, and Chaos Insurgency squad spawning.
- **4 Expanded GoI Events (`js/registries/events-registry.js`)**: Added `ci_entrance_raid` (intercept / fortify airlock / decoy ransom), `blood_moon` (endure / overload SRA shield / ritual harvest), `goc_ultimatum` (25s strict audit / diplomatic restitution / defy -> schedules next-cycle CI raid), and `black_market_fallout` (pay settlement / surrender inventory asset / burn channel -> immediate retaliation raid). Follow-up events remain gated until armed by player choices or failed inspections.
- **Physical CI Entrance Raids & Blood Moon Runtime (`js/pa-app.js`, `js/pa-renderer.js`, `css/pa.css`)**: Raiders physically spawn at the south Entrance Airlock, path via A*, bash closed/locked doors with sparks, sabotage generators/SRA (`saboteur`), pry occupied cell doors (`breacher`), and suppress nearby staff (`gunner`). Players click raiders or the top alert banner to dispatch combat staff; unified SAN outcomes (`js/staff-rules.js`) clear `targetRaiderId` on collapse/death. Added Style A top-down armed CI silhouettes, crimson Blood Moon Risograph vignette, and Dispatch Desk GoI intel strip (`GOC 外交` / `黑市热度` / `击退分裂者`). Wired periodic follow-up dispatch through `eventBus` (`cycleSettled`, `goiRaidStarted`, `goiRaidRepelled`, `bloodMoonStarted`, `bloodMoonEnded`) and persisted `raiders` + `goiState` in `js/save-game.js` with schema validation.
- **Verification**: Expanded to **48 permanent `node:test` checks** (`tests/goi-events.test.mjs` +7 checks), 47/47 files passing `node --check`, `git diff --check`, 0-emoji check, and live desktop/mobile/legacy Chrome + CDP regression verifying all 4 GoI events, raider combat/save-reload persistence, Blood Moon countdown, strict inspection, asset surrender, 0 console errors, and 0 horizontal overflow.

### v0.15.8 Foundation Hardening Complete
- **Maintenance Economy Cap**: First-time decryption grants remain unchanged; repeat maintenance grants and insight eligibility are limited to once per anomaly per cycle through a pure claim transaction. Repeat inspections still provide stability/research without printing money.
- **Final Evidence**: 41 permanent node:test checks, all JS/MJS syntax, git diff --check, active-entry zero external resources and zero emoji. Comprehensive Chrome verified construction, research, once-per-cycle maintenance, all three historical entries and Mobile 390×844 with 0 console errors or overflow.
- **Scope Boundary**: Resource/cycle transactions, atomic saves, fixed simulation time, world invariants, topology caches, staff SAN lifecycle, research disclosure/logs, static rendering, shared CSS/docs, accessibility and server hardening are complete. Original anomalies remain dormant; floors, map expansion and GoI/content growth are future feature work.

### v0.15.7 Shared Layer & Accessibility
- **Active CSS Extraction**: Added `css/pa-shared.css` (1834 lines, 39.5KB) and removed layout/tabletop stylesheets from index. Legacy entries retain their original files. Chrome compared 1238 desktop/dynamic/mobile elements' computed styles, rects and pseudo-elements with 0 differences; active entry no longer requests the 4946-line historical pair.
- **Accessibility & Motion**: Added modal dialog roles/labels, focus entry/trapping/return, Canvas fallback/label, focus-visible styles, selectable research text and global reduced-motion behavior. Reduced motion also disables world FX/tick animation and card tilt. Restored browser page zoom.
- **Input Boundaries**: Unified mobile minimum camera scale, clear keyboard state on blur, and cancel/refund first-touch paint jobs when a second finger begins pinch zoom. PRD.md and .agent/INDEX.md now describe the verified current architecture.
- **Verification**: 40 permanent tests, all syntax/diff checks, 1238-element CSS equivalence, and final Chrome resource/dialog focus/reduced motion/pinch refund/mobile scenarios passed with 0 console errors or overflow.

### v0.15.6 Research Disclosure & Cached Rendering
- **Idempotent Research Migration & Pure Selectors**: Partial containmentResearch saves now hydrate level, traits, factors, mutation and logs without erasing progress. View selectors no longer mutate state. Sanitized card DTOs redact every unknown radar axis, protocol requirement and talent; legacy cards without research state remain unchanged.
- **Persistent Experiment Logs**: Fieldwork records newly discovered traits and environment factors with simulationTime/cellId, capped at 12 entries. Mutation evidence remains redacted until level 2; Inspector shows recent confirmed experiments even when their factors are not active.
- **Static/Dynamic Canvas Split**: Floors, shadows and walls render into an offscreen tile-keyed layer. Dynamic breach, low-stability, lighting and exact concave room borders/fills remain live. Pending placement and upgraded SRA previews now match actual tiles/radii. Top-down palettes moved to `anomaly-art-registry.js`.
- **Verification**: Expanded to 40 permanent node:test checks for migration, pure selectors, redaction, evidence logs and mutation gating. Chrome verified six unknown radar axes, no initial protocol/talent leak, experiment logs, dynamic lighting under terrain cache, construction invalidation and Mobile 390×844 with 0 console errors or overflow.

### v0.15.5 Topology Cache, Staff Lifecycle & Server Hardening
- **Topology Signatures & Spatial Indexes**: Added `js/topology-cache.js` with structural FNV signatures and cached containment A*. Weak door/object indexes refresh on collection replacement or size changes. Tests prove cache hits and invalidation after wall edits, broken/repaired doors, remote power loss and cell tile/door changes.
- **Unified SAN Outcomes**: Added `js/staff-rules.js` for deterministic death, withdrawal and collapse. Fieldwork, combat and memetic pulses now clear invalid orders through one commit path, release construction ownership, preserve valid auto-rest and check staff wipe consistently.
- **Hardened Static Runtime**: Rebuilt `server.mjs` as an exported testable server. Added public HTML/CSS/JS allowlists, URL decoding, path.relative/realpath boundaries, GET/HEAD and Host restrictions, nosniff/CSP, Content-Length and mtime/size ETag with 304 support. Project docs, tests, .agent and server source are no longer publicly served.
- **Verification**: Expanded to 35 permanent node:test checks. Raw HTTP tests cover public/legacy entries, private files, traversal, invalid encoding, methods, Host, HEAD and revalidation. Hardened-port Chrome verified CSP, cache hits, construction, fieldwork, SAN collapse/auto-rest and Mobile 390×844 with 0 console errors or overflow.

### v0.15.4 World Topology Invariants
- **Heap A* & Safe Search Budget**: Replaced linear open-list extraction with a true binary heap, default budget GRID_W*GRID_H*4, closed-node filtering before expansion and per-search door index. A permanent fixture proves a forced 566-tile route no longer fails under the old 550 budget.
- **Exact Room Shapes & Door Groups**: Added getCellTiles/getCellDoors, exact L-shaped tile queries and centers, doorTiles persistence and broken-door zoning rejection. Construction updates door groups and refreshes isolation; containment qualification and sealing now consider every door.
- **Derived Isolation & Unified Door Visuals**: A single isolation tile no longer flags a whole room; majority of actual tiles is required. Door/equipment overlap is rejected, all structural demolition emits containment feedback, and door visuals use the same blocking semantics as simulation.
- **Verification**: Expanded to 22 permanent node:test checks for long paths, L-shapes, broken doors, isolation majority, overlap, visuals and broken multi-door sealing. Real Chrome verified construction, fieldwork, sealing, Desktop 1280×800 and Mobile 390×844 with 0 console errors or overflow.

### v0.15.3 Atomic Saves & Simulation Clock
- **Schema Validation & One-Commit Restore**: Added `js/save-game.js` with defensive-clone, version, grid, coordinate, staff, numeric and array checks. `tryRestoreSave` now builds and hydrates a candidate world before a single Object.assign; rejected saves cannot partially mutate state and are preserved under `archive_zero_pa_v9_corrupt_backup`. Restores no longer grant free engineers.
- **Fixed Simulation Time**: Added `js/simulation-clock.js` and a 60Hz fixed-step main loop with explicit capped backlog handling. Construction retries use persisted simulationTime, idle wandering uses rate-based probabilities, and game rules no longer depend on visual tick or render fps. Added 10-second periodic saves plus pagehide, visibilitychange and blur handlers.
- **Isolated Active Meta**: New `archive_zero_pa_meta_v1` migrates the legacy key once with active anomaly/recipe allowlists, numeric normalization and dormant-content filtering. Legacy pages remain readable but cannot pollute active meta afterward.
- **Verification**: Expanded to 16 permanent node:test checks for snapshot validation, meta migration, fixed-step frame-rate equivalence, backlog caps and rate probabilities. Real Chrome verified filtered migration, namespace isolation, periodic simulation saves, paused clock, no free engineer, corrupt rejection and backup with 0 console errors.

### v0.15.2 Transaction Foundations
- **Recipe Mode & Output Boundaries**: Added legacy/PA recipe filtering so unsupported mega-anchor and legacy-only inputs return no match instead of silently losing outputs. PA spawn adapters reject unknown outputs, return source cards for exact targeting, and report active recipe count separately (12 PA / 16 legacy).
- **One-Shot Targets & No Free Fallbacks**: High-risk sale now consumes the exact cell before granting ₵240 + one MTF; EGO extraction marks the source and cannot repeat; cross-experiment breaches hit the intended cell. Removed free staff diplomacy rewards and unmatched anomaly/clue reports.
- **Atomic Tech & Idempotent Cycles**: Added `js/economy-transactions.js` for deterministic insight pool payments and manual/automatic settlement guards. Tech now deducts both funds and the correct insight pools. Persisted lastSettledCycle blocks early, duplicate and game-over settlement without affecting automatic cycle progress.
- **Permanent Regression**: Established zero-dependency `node:test` files under `tests/` (8 passing tests) for insight costs, cycle guards, recipe modes, one-shot EGO and target consumption. Real Chrome verified tech payment, sale consumption, staff fallback, EGO, no free cross report, exact-target breach and manual/automatic cycle idempotency with 0 console errors.

### v0.15.1 Unknown-First Research Foundations & Content Freeze
- **Course Correction**: User clarified that anomalies must be unknown until players experiment and that roster expansion was premature. Removed all 6 original entries from active acquisition and Codex pools (restored to 10); preserved their registry/art as dormant source rather than deleting work.
- **Persistent Research State**: Added `js/anomaly-research.js`. Initial, transferred, packed and legacy-save anomalies receive redacted archive rules, observation 0 and empty trait/factor evidence. Existing research survives saves without resetting revealed rules.
- **Experiment-Gated Disclosure**: Fieldwork reveals archive black bars plus one trait and up to two active environment factors per inspection. Exact pressure unlocks at level 2; mutation identity and mutation-factor labels remain redacted until then. Auto room assignment no longer uses undisclosed memetic traits.
- **Verification**: Passed all JS/MJS `node --check`, `git diff --check`, domain tests for dormant roster/default unknown/staged unlock/mutation redaction/persistence, and real Chrome tests for initial redaction, two fieldwork unlocks, reload persistence, 10-entry Codex, Desktop `1280×800`, and Mobile `390×844` with 0 console errors or horizontal overflow.

### v0.15.0 Original Anomaly Combos
- **Prototype 6–8 original anomalies with composable traits, distinct containment answers, and real two-way synergies/conflicts rather than stat reskins**: Added Cablewight (power/sonic), Inkmoth (gaze/light/memetic), Saintbell (sonic/isolation/SRA feedback), Null Orchard (antimeme/spore symbiosis), Red Docket (seal/audit/record anchoring), and Cinder Saint (aurora/embers/reality/entity). Total roster is now 16 with 6 original entries.
- **Real Combination Gameplay**: Added conductive power dependence, sonic isolation and SRA feedback, spore/Faraday conflict, Red Docket sealing and CCTV audit penalties, sonic-to-conductive propagation, calming-to-sonic counters, two-way memetic/spore feeding, and record-to-antimeme anchoring. Existing aurora/embers rules compose with the new dual-element Cinder Saint.
- **Original Procedural Art & Acquisition**: Added `js/original-pixel-art.js` with six animated dioramas plus distinct top-down silhouettes and palettes. `js/registries/original-anomalies-registry.js` joins all pack/event/Codex pools without changing the existing archive schema or adding image assets.
- **Verification**: Passed all JS/MJS `node --check`, `git diff --check`, roster/schema and signature-rule tests, plus real Chrome checks for the 16-entry Codex, six inspectors, six unique diorama signatures, Red Docket sealing, Desktop `1280×800`, and Mobile `390×844` with 0 console errors or horizontal overflow.

### v0.14.0 Containment Rules Framework
- **Composable Trait & Rule Registry**: Added `js/registries/containment-registry.js` for anomaly traits, sprite profile additions, facility/environment rules, directional neighbor interactions and weighted run mutations. Domain, metaTrait, weather, protocols and mutation traits merge without per-anomaly controller branches.
- **Pure Live Resolver**: Added `js/containment-rules.js` to evaluate facility coverage, lighting, isolation, door power and nearby anomaly traits. One result now drives cycle pressure/recovery, fieldwork SAN drain, Hume pulses and Inspector explanations. Interaction rules apply once per rule/target and identify the source cell.
- **Real Mechanics & Run Mutations**: Migrated Statue gaze plus Aurora/Embers archive descriptions into actual pressure, stability, SAN and Hume effects. CCTV and lighting now have explicitly designed effects on gaze targets; calming auras affect nearby memetic targets. New unique anomalies roll a weighted mutation once on intake; the result persists in anomalyData and never rerolls on relocation or reload.
- **Verification**: Passed all JS/MJS `node --check`, `git diff --check`, focused domain tests for traits, CCTV/light, directional interactions, calming auras, mutation persistence and facility tradeoffs, plus real Chrome checks for Inspector traits, live cycle stability loss, CCTV lighting, Desktop `1280×800`, and Mobile `390×844` with 0 console errors or horizontal overflow.

### v0.13.0 Construction Crew & Queued Jobs
- **Construction Worker/Engineer visual building animation and queued construction jobs**: Wall, demolition, isolation, door, cable and object tools now create funded jobs in `js/construction.js` instead of mutating the map instantly. Initial and hireable Engineers claim jobs automatically, use A\* to reach safe adjacent/target work tiles, and complete each build over a tool-specific duration.
- **Visible Sites, Cancellation & Persistence**: Added numbered dashed blueprint sites, diagonal hatching, active percentage bars, Engineer hardhats/wrench animation, sparks, and completion feedback. Right-clicking a site cancels for a full refund; explicit staff orders release assignments without losing progress. Queued and in-flight jobs survive save/reload and resume without double charging.
- **Role Separation & Legacy Saves**: Engineers focus on construction and are excluded from automatic fieldwork/combat; recruitment costs ₵70. Older saves without an Engineer receive one at the Entrance, while the existing `archive_zero_pa_v9` format remains backward-compatible.
- **Verification**: Passed all JS/MJS `node --check`, `git diff --check`, focused domain checks for every construction type (including locked-door demolition), and temporary zero-dependency Chrome CDP scenarios for a two-job backlog, three physical wall completions, cancellation refund, reload recovery, Desktop `1280×800`, and Mobile `390×844` with 0 console errors or horizontal overflow.

### v0.12.0 Room Quick Actions & Mobile Zoom
- **Occupied & Empty Room Inspectors**: Any Containment Cell now opens the existing non-modal inspector. Empty rooms show operational status, door HP, isolation and lighting; occupied rooms retain archival cards, fieldwork and protocol actions.
- **Physical Relocation & Door Actions**: Added same-entity A\* relocation with source-room exclusion and persistent defer/resume, `std → blast → remote` upgrades (₵40/₵65), and actual room sealing synchronized with direct door clicks and repairs.
- **Lighting & One-Handed Mobile Zoom**: Added persistent visual-only room lighting with `LIGHTS OFF` canvas treatment (no anomaly-rule changes), plus a `+ / − / 居中` zoom pill on `<=600px` that hides automatically under the Inspector or Dispatch Desk.
- **Verification**: Passed all JS/MJS `node --check`, active-entry 0-emoji, `git diff --check`, and real Chrome tests for empty inspection, two-step upgrades, seal toggles, lighting persistence, physical relocation B1-01 → B1-03 with identity preservation, zoom effects, overlay hiding, Desktop `1280×800`, and Mobile `390×844` with 0 console errors or horizontal overflow.

### v0.11.0 Patrol Routes & CCTV Surveillance
- **Prison-Architect Patrol Routes**: Added a `巡逻路线` tool with 2–8 clickable waypoints, per-hop and closing-loop reachability checks, numbered draft/assigned route rendering, and automatic Agent/MTF assignment. Patrols follow A\* continuously, pause for blocked doors or medical rest, resume after recovery, persist through saves, and cancel on explicit move/fieldwork/combat orders.
- **Powered CCTV & Security Consoles**: Added buildable `camera` (₵45) and `security` (₵90, C1) objects with procedural top-down sprites and power/damage states. SITE-09 starts with an online Security Hub console and central corridor camera so the system is visible immediately.
- **Surveillance View (`V`) & Combat Benefit**: Added an optional contrast overlay showing Staff vision and powered camera coverage; an online Security console expands each camera by 1.5 tiles. Suppression inside covered positions receives +20% DPS. Selecting CCTV construction tools opens the view automatically; mobile dock controls remain responsive.
- **Verification**: Passed all JS/MJS `node --check`, active-entry 0-emoji, `git diff --check`, and real Chrome tests for four-waypoint patrol assignment/looping/save recovery/manual cancellation, saved bed-route recovery and post-rest patrol resume, CCTV suppression timing (`1380ms` covered vs `1758ms` uncovered), camera construction/tech gating, Desktop `1280×800`, and Mobile `390×844` with 0 console errors or horizontal overflow.

### v0.10.0 Event-Driven Dispatch & Physical Anomaly Transfers
- **Non-Modal Dispatch Desk**: Replaced the main-loop Requisition Pack modal and even-cycle mandatory 3-Choose-1 with a responsive archival telegraph desk. The world continues simulating while players inspect events; one active event plus two queued events are allowed, with one optional ₵30 manual request per cycle and an eight-entry outcome log.
- **8 Weighted Random Events**: Added `js/registries/events-registry.js` for O5 Requisition, Personnel Convoy, Anomaly Transfer, Equipment Fault, GOC Inspection, Black Market, Anomaly Whisper, and Research Breakthrough. Choices produce real budget, staff, inventory, repair, stability, insight, timed blackout, and inspection outcomes via `eventBus`.
- **Physical Entrance-to-Cell Transfers**: New anomalies arrive as top-down entities at the South Entrance Airlock and follow staff A\* routes to the selected valid Containment Cell. The Inspector/Codex keeps `1:2` archival cards; foil-pack code remains dormant for reference rather than being deleted.
- **Persistence & Map Feedback**: Active/queued events, recent event history, logs, timed blackouts/inspections, and in-progress transfers survive auto-save/resume. Whisper sources, inspections, repairs, and moving transfers have pulsing canvas map markers.
- **Independent Review Hardening**: New-game-only O5 grants prevent refresh farming; Select-only placement preserves building/repairs; entrance defer/resume survives saves; source-tagged blackouts never repair later battle damage; whisper targets verify anomaly identity; two-clue recipes create high-risk transfers only when queue capacity exists; countdowns update text without replacing focused buttons.
- **Verification**: Passed all JS/MJS `node --check`, active-entry 0-emoji, `git diff --check`, and a temporary zero-dependency Chrome CDP suite covering all 8 event classes, non-modal time progression, cycle queueing, save/reload, timed blackout recovery and source ownership, GOC settlement, mid-transfer/defer recovery and arrival, O5 anti-farming, clue capacity/reward identity, whisper identity, stable focus, Desktop `1280×800`, and Mobile `390×844` with 0 console errors or horizontal overflow.

### v0.9.1 P0 Riot Hardening & Context Orders
- **Add right-click context cancel / quick-order**: Right-click now cancels the active build/protocol tool or directs the selected staff member to move, perform fieldwork, or suppress a breach. Right-drag camera panning remains intact, and `pointercancel` no longer issues accidental map commands.
- **Playtest full multi-cycle Prison-Architect runs**: Fixed combat pursuit stalling after a moving anomaly leaves the old A\* endpoint; tuned ALEPH Entity door DPS (`1.45 → 1.25`), WAW/ALEPH suppression scaling, and breach rewards (`60%` of the tier fine, `+0.08` Hume). Kept starting wall/cable costs at `₵10/₵5` after live tests found exploit fixes more important than price increases.
- **Containment, Repair & Cascade Hardening**: Cells require an intact door (Remote must be powered) and a structural entrance route to receive anomalies, earn stipends, or count as secure. Reality equipment pulses require LOS and deal `60 HP` instead of instant destruction; nearby breaches block repairs; repairs cost `₵15/35/55` by door type or `₵65` for a Generator. Entity chain hits require a real adjacent door and share an `18s` per-target immunity across attackers.
- **Verification**: Passed all JS/MJS `node --check`, active-entry 0-emoji, `git diff --check`, and a temporary zero-dependency Chrome CDP suite at `1280×800` with 0 console errors. Covered right-click/right-drag, sealed and broken cells, damaged-door locking, 3-pulse Generator blackout + Remote fail-open, contested/safe repairs, low-tier/WAW/ALEPH suppression, dual-Entity chain immunity, missing-door immunity, split MTF suppression, and Cycles 2–5.

### v0.9.0 SITE-09 ARCHITECT (Prison-Architect 2D Top-Down Canvas Redesign)
- **Full-Viewport 2D Top-Down Canvas Engine**: Replaced the DOM-heavy v0.8 vertical cross-section (archived cleanly to `legacy-cross-section.html`) with a pure 60fps Prison-Architect style 2D tilemap simulation (`js/pa-world.js`, `js/pa-renderer.js`, `js/pa-app.js`, `css/pa.css`, `index.html`). Over 92% of the viewport is now an open pannable/zoomable `42×26` architectural floorplan with 3D-extruded walls, southern drop-shadows, animated sliding doors, and top-down round-headed characters & SCP anomalies.
- **Real Building, Flood-Fill Cell Zoning & Utilities Power Grid (`U`)**: Added Prison-Architect build/paint tools (Concrete Walls, Excavate/Demolish, Lead-Shielded Isolation Floor, Standard/Blast/Powered Remote Doors, Flood-Fill Containment Cell Zoning, Power Cables, Generators, SRA, Faraday, Medical Rest Beds) with BFS power propagation and an indigo blueprint Utilities overlay (`U` key).
- **A\* Pathfinding, 4-Domain Breach Riots & Master `LOCKDOWN`**: Implemented real grid A\* pathfinding for staff fieldwork, medical auto-rest, combat flanking, and escaped anomaly riots. Breached anomalies physically bash doors (`hp` + sparks); Reality breaches sabotage Generators causing blackouts that fail-open Remote Bulkhead Doors; master `紧急封锁` locks down all Blast & powered Remote doors site-wide.
- **Verification**: Passed `node --check` on all JS/MJS files, 0-emoji check, and live browser playtests at `1280×800` & `390×844` (`0` console errors, `0` horizontal overflow; verified Utilities overlay, A\* fieldwork `+₵45` & `+1` insight, Build flyout, master Lockdown, and Foil Pack → cell placement). Synced `PRD.md`, `.agent/DECISIONS.md` (#9), `.agent/STATE.md`, and `.agent/TODO.md`.

### v0.8.0 Underground Multi-Layer Architectural Cross-Section (Option A)
- **Primary Stage Redesign**: Upgraded `index.html` from the flat freeform card tabletop to an adaptive full-viewport 4-level Underground Architectural Cross-Section (`G0 / B1 / B2 / B3`) powered by `js/site-app.js`, `js/site-sprites.js`, and `css/site.css`, preserving the v0.7.1 tabletop intact at `legacy-tabletop.html`.
- **Live Pixel Corridor Simulation & 3-Tier Physical Lockdowns**: Added procedural corridor rendering (`js/site-sprites.js`) with walking personnel (`Agent`, `D-Class`, `MTF`), animated vertical central elevator cab, 5s chamber fieldwork dispatch, and 4-domain corridor breach rampages (`Entity` door/neighbor bashing, `Reality` equipment-shocking waves, `Memetic` corridor glitch & SAN drain, `Antimeme` cloaked prowling needing W-Class Mnestics sonar pulse) with tactical suppression combat beams. Implemented Level 1 Chamber Airlock Seal (`doorHp`), Level 2 Corridor Bulkhead Blast Gates (`left`/`right`), and Level 3 Floor Elevator Shaft Lockdown (`₵40`, `20s`).
- **Tactical Hand & Command Terminal**: Added bottom `SITE STAFF` + `TACTICAL HAND` dock for zero-friction click-to-dispatch / click-to-deploy gameplay, pack-to-chamber placement banner, `研究/外交` Command Terminal preserving all 16 Pure-Cultist hidden recipes, mid-run auto-save/resume (`archive_zero_site_v8`), and Codex 2-click reset.
- **v0.7.1 Tabletop Polish (retained in `legacy-tabletop.html`)**: Fixed HUD right-edge clipping on `1280×800` & `390×844`, moved desktop ticker to bottom-right with auto-dismiss, added modal auto-pause & cycle directive queueing, 2-line Tech Tree node headers, SVG breach shock lines + lockdown seal bar, and auto-tidy/save/resume.
- **Verification**: Passed `node --check` on all JS/MJS files, 0-emoji check, and live browser playtests on Desktop (`1280×800`) and Mobile (`390×844`) with 0 console/runtime errors and 0 horizontal overflow. Synced `PRD.md`, `.agent/DECISIONS.md` (#8), `.agent/STATE.md`, and `.agent/TODO.md`.

## 2026-12-02

### v0.5 Core Loop & Scheme A Tabletop Redesign (Dual-Wing Layout + Decoupled Economy + Auto-Breach)
- **Tabletop Layout (Scheme A)**: Removed the boxed vertical `#sectorHub`, redundant `UNSEAL` Verb, and duplicate desk `TIME PASSES` clock tile (`index.html`, `js/tabletop-data.js`, `js/registries/spatial-rules.js`, `css/tabletop.css`). Rebuilt into symmetrical upper containment wings (`B1` + `B2`), an open unboxed horizontal Action Strip (`.action-strip-guide` + 3 aligned core Verbs `WORK`/`STUDY`/`TALK` + dynamic right-flank `BREACH` tile), and a full-width lower `B3` staging deck.
- **Decoupled Pack Economy**: Removed refund energy from `standard`, `highrisk`, and `blackmarket` anomaly packs (`js/registries/packs-registry.js`), eliminated free odd-cycle tabletop pouch drops, and turned even-cycle 3-Choose-1 into a pure anomaly-only mandatory containment directive (`isMandatoryDirective` in `js/tabletop.js`) so the top Pack Shelf drives genuine Energy spending decisions.
- **Automatic Qliphoth Stability & Breach Loop**: Removed the manual `#btnSpawnBreach` debug button from the HUD (`index.html`, `js/tabletop.js`), added visible `稳 X/Y` stability badges (`.dc-stab-pill`) & low-stability warnings (`.is-low-stability`), and wired `adjustAnomalyStability()` automatic breach triggers from 4 real gameplay causes (red spatial hazards via `redHazardCardIds`, expired `精神污染`, unshielded memetic `WORK`, unpaid upkeep & Cycle ≥3 containment pressure, mitigated by SRA & Amnestics).
- Updated `.agent/DECISIONS.md` (#2 & #5) and verified via `node --check` (15/15), Node ESM v0.5 assertions, and live browser testing at `1280×800` & `390×844` (`0` console errors, `0` failed requests).

### v0.4.1 Mobile Responsive & Touch Adaptation
- Updated `index.html` with `viewport-fit=cover` / `user-scalable=no`, `.desktop-only-hint` span on `.paused-indicator`, and a mobile-only floating zoom dock (`#mobileZoomDock`: `+` / `−` / `全览↔聚焦`).
- Implemented multi-touch 2-finger pinch-to-zoom (`0.30×–1.45×`), 1-finger pan with seamless pointer handoff, `pointercancel` cleanup on cards/viewport/tear slider, touch double-tap for pouches & W-Class Mnestics, and dynamic HUD-aware `centerCamera()` (`focus` readable default at ~0.54× vs `overview` full-desk fit) in `js/tabletop.js`.
- Added responsive stylesheets in `css/tabletop.css` & `css/layout.css` (`touch-action: none`, `env(safe-area-inset-*)`, 2-row compact mobile HUD, Bottom Sheet `.inspect-drawer`, vertically stacked `.pack-modal-box.is-revealed` with `198×396` `1:2` card, 1-column horizontal `.choice-pouch-card`, single-column `.codex-grid`, and compact `.verb-drawer` / `.desk-ticker`).
- Verified across `390×844` portrait phone, `844×390` landscape phone, and `1280×800` desktop (`0` console errors, `0` failed requests, `0px` horizontal overflow, zero desktop regression) plus `node --check` on all 15 JS/MJS files.

### v0.4 SCP Meta UI Anomalies (Memetic Corruption + Antimemetic Fade & W-Class Mnestics)
- Added declarative `js/registries/meta-ui-registry.js` defining per-anomaly memetic text corruption profiles (`mimic`, `redshoes`, `stairwell`), ticker whispers, and 3-stage antimemetic cognitive fade/cloaking rules (`clear` → `fading` after 12s untouched → `cloaked` after 1 untouched cycle).
- Added 5th official containment protocol `W级记忆强化剂` (`mnestics`) across `js/data.js`, `js/sigils.js` (etched eye-ampoule SVG), `js/pixel-art.js` (`SPRITE_MNESTICS`), and `js/audio.js` (`playMnesticPulse`, `playMemeticGlitch`).
- Extended `js/registries/spatial-rules.js` (`memeticInfected` for all neighbors within 265px of unshielded memetic sources outside B2; `mnesticRevealed` 260px teal detection field) and `js/registries/recipes-registry.js` (added `invert_amnestics_to_mnestics` + inline `work_mnestics_antimeme`, bringing total hidden recipes to `16`).
- Wired live Risograph ink-misregistration corruption, antimemetic cloaking interaction block & stealth Hume drain (`hume-unregistered`), double-click/inspector full-desk `.mnestic-pulse-wave` scan (2-cycle anti-fade lock), and B2/Faraday instant text restoration in `js/tabletop.js` and `css/tabletop.css`.
- Verified via `node --check` (15/15 files PASS), Node ESM registry unit assertions (ALL PASS), and `1280×800` live browser playthrough (`0` console errors, `0` failed requests; live verified `F-06-88` & `O-10-999` neighbor corruption + B2 restoration + `W级记忆强化剂` pulse wave).

### v0.3.5 P0 Polish & 1280×800 Visual Verification
- Fixed non-anomaly pack reveal hint text (`#packRevealHint` in `index.html`, dynamic branching in `js/tabletop.js` `finishTear()`): Logistics/Blackmarket supply manifests now display tactical supply guidance instead of referencing the `1:2` 3D archival card, while anomaly reveals keep the 3D tilt hint (plus duplicate-ascension note).
- Verified `1280×800` layout in live browser (`0` console errors, `0` failed requests) and adjusted `centerCamera()` vertical safe corridor (`(vh - 106) / 820`), `.paused-indicator` (`bottom: 10px`), and `.verb-drawer` (`bottom: 44px`) in `js/tabletop.js` / `css/tabletop.css` so Pack Shelf clears `.hud-bar` (`+12.24px`), `#sectorB3` clears `.paused-indicator` (`+7.76px`), and `#verbDrawer` clears `.paused-indicator` (`+9.55px`) with zero overlap.
- Re-ran `node --check` across all 14 JS/MJS files (`ALL PASS`).
- Initialized Git repository (`main` branch), added `.gitignore`, linked `origin` to `https://github.com/bsaizne/Archive-Zero.git`, and pushed initial v0.3.5 backup.

### Context Archive Initialization
- Updated `AGENTS.md` (preserved all existing user/tool context rules and appended verified project commands, directories, legacy boundaries, and design invariants).
- Populated `.agent/STATE.md`, `.agent/TODO.md`, `.agent/INDEX.md`, `.agent/DECISIONS.md`, and `.agent/CHANGELOG.md` based on verified files and `node --check` results (14/14 JS/MJS files passed).
- Synced `PRD.md` (and Artifact PRD) to v0.3.5 covering the Stacklands physical Pack Shelf, real-time flowing cycle bar, per-cycle restock/unlock, and 14 hidden recipes; archived completed PRD-sync TODO.

### Recorded Project Milestones (v0.1 → v0.3.5, Verified from Current Codebase)
- **v0.1 (Legacy Comparison Prototype)**: Built Scheme 1 (Archival Desk) & Scheme 3 (Blueprint Facility Cross-Section) comparison demo (`legacy-layouts.html`, `js/app.js`, `js/diorama.js`) with `1:2` 3D linen card (`css/card.css`, `js/card.js`), foil pack renderer (`js/pack.js`), and Web Audio synth (`js/audio.js`).
- **v0.2 (Cultist Tabletop + Scheme D + Style A Lock + SCP/Lobotomy Overhaul)**:
  - Implemented Cultist-style freeform pan/zoom tabletop (`index.html`, `css/tabletop.css`, `js/tabletop.js`) with Verbs, bidirectional Aspect highlighting, magnetic crisis slots, and Scheme D blueprint sectors + compass radii + blue/gold/red spatial links.
  - Replaced all emojis with custom etched SVG sigils (`js/sigils.js`), locked Style A (`css/themes.css`), and redrew 10 authentic SCP × Lobotomy abnormalities inside `96×52` concrete Containment Cells (`js/data.js`, `js/pixel-art.js`).
  - Fixed `1:2` card `cqi` container query bug (moved `container-type: inline-size` to `.card-face`) and upgraded pack reveal into a `720px` side-by-side vitrine (`css/layout.css`).
- **v0.3 (Registry Architecture + Pack Core Engine)**:
  - Extracted declarative registries (`js/registries/packs-registry.js`, `recipes-registry.js`, `spatial-rules.js`) and added `eventBus` + `PRD.md`.
  - Implemented Lean Day 1 start (`js/tabletop-data.js`), 4 themed foil packs, 3-Choose-1 blind-quote ritual, and duplicate anomaly ascension (`Lv.2+`).
- **v0.3.5 (Stacklands Physical Pack Shelf + Real-Time Cycle Rhythm)**:
  - Replaced shop modal with physical 4-slot Pack Shelf directly on the tabletop (drag Energy to buy, per-cycle restock & unlock at Cycle 2/3).
  - Added top-HUD real-time flowing cycle progress bar, `结算本周期` shortcut, every-cycle periodic draws, single-row 1280px HUD polish, adjusted `centerCamera()`, and moved `.paused-indicator` to bottom-center.

### Notes

- Created `checkpoint-2026-12-02-174024.md` checkpoint (0 modified/untracked file(s)).

### Notes

- Created `checkpoint-2026-12-03-180545.md` checkpoint (12 modified/untracked file(s)).

### Notes

- Created `checkpoint-2026-12-03-201613.md` checkpoint (35 modified/untracked file(s)).

### Notes

- Handover 2026-12-04 18:25: M0–M7, M9 tier A, the 100×80 map expansion, the dirty-rectangle terrain cache and the outdoor surface palette are implemented and verified (109/109 `node:test` checks) but **uncommitted**, and no browser pass has been done. `agent-context checkpoint` could not run because the CLI is not installed in this environment.

### Notes

- Created `checkpoint-2026-12-04-111157.md` checkpoint (25 modified/untracked file(s)).
