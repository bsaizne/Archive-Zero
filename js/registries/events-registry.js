/* SITE-09 Incident Telegraph Registry — declarative event data and weighted selection. */

export const EVENT_DEFS = {
  o5_requisition: {
    id: 'o5_requisition',
    kicker: 'O5 议会 // 优先电令',
    title: '特别征调配额',
    description: 'O5 指挥部已核准 SITE-09 的紧急征调申请。以下资源仅可签收一项，回执将在本周期末归档。',
    weight: 12,
    minCycle: 1,
    dismissible: true,
    choices: [
      { id: 'funds', label: '签收应急预算', detail: '启用监督者特别拨款，补充站点周转资金。', tags: ['+预算'] },
      { id: 'dclass', label: '接收 D 级人员', detail: '押运批次已待命，人员档案随密封清单移交。', tags: ['+人员'] },
      { id: 'repairs', label: '调派检修班组', detail: '优先修复受损收容设备，恢复设施运行余量。', cost: 45, tags: ['修复设施'] },
    ],
  },
  personnel_convoy: {
    id: 'personnel_convoy',
    kicker: '人事部 // 地面押运',
    title: '人员护送车队抵达',
    description: '外部车队已通过身份核验，停车坪封锁程序生效。请按当前收容压力指定本次交接编制。',
    weight: 11,
    minCycle: 1,
    dismissible: true,
    choices: [
      { id: 'dclass', label: '接收 D 级编队', detail: '补充低风险作业人力，押运记录转入人事黑档。', cost: 40, tags: ['+2 D级'] },
      { id: 'agent', label: '签收外勤特工', detail: '调入一名受训特工，负责异常调查与现场处置。', cost: 85, tags: ['+1 特工'] },
      { id: 'mtf', label: '申请 MTF 驻守', detail: '机动特遣小组下车列队，重火力装备同步入库。', cost: 140, tags: ['+1 MTF'] },
    ],
  },
  anomaly_transfer: {
    id: 'anomaly_transfer',
    kicker: '收容委员会 // 转运通告',
    title: '异常项目移交请求',
    description: '邻近站点收容区超载，申请将一项已编级异常转入 SITE-09。转运风险与周期津贴随附件报送。',
    weight: 9,
    minCycle: 2,
    dismissible: true,
    choices: [
      { id: 'accept', label: '核准接收', detail: '开放隔离气闸，按押运序列办理异常入站交接。', cost: 60, tags: ['+新异常', '+长期津贴'] },
      { id: 'decline', label: '拒绝转运', detail: '以收容余量不足为由退回公函，本站不承担责任。', tags: ['无消耗'] },
    ],
  },
  equipment_fault: {
    id: 'equipment_fault',
    kicker: '工程部 // 红色故障单',
    title: '收容母线异常压降',
    description: '值班工程员报告主母线绝缘击穿，多区设备进入降级运行。必须立即指定抢修或断电隔离方案。',
    weight: 13,
    minCycle: 1,
    choices: [
      { id: 'repair', label: '执行带电抢修', detail: '领用备件并派出检修组，尽快恢复故障设备。', cost: 75 },
      { id: 'blackout', label: '切断区域供电', detail: '执行紧急停电隔离，以运行中断换取检修安全。' },
    ],
  },
  goc_inspection: {
    id: 'goc_inspection',
    kicker: 'GOC // 外交照会',
    title: '全球超自然联盟稽查',
    description: 'GOC 观察团已抵达外门，要求核查异常库存与伤亡报表。其授权文件真实，来意仍待确认。',
    weight: 7,
    minCycle: 3,
    choices: [
      { id: 'accept', label: '开放稽查通道', detail: '按外交规程提交档案，允许观察团进入指定区域。', tags: ['影响GOC声誉'] },
      { id: 'bribe', label: '递交秘密捐赠', detail: '通过中间账户安排预算，促使稽查报告提前结案。', cost: 120, tags: ['GOC声誉-1', '2周期后有后续'] },
    ],
  },
  black_market: {
    id: 'black_market',
    kicker: 'MC&D // 无回址密件',
    title: '黑市拍卖私密报价',
    description: '一份带有拍卖行火漆的清单出现在值班终端。货物来源不予说明，款项只接受一次性结清。',
    weight: 7,
    minCycle: 2,
    dismissible: true,
    choices: [
      { id: 'protocols', label: '购入禁忌协议', detail: '买下封装在铅盒中的收容文档，来源栏已被焚毁。', cost: 110, tags: ['+药剂', '黑市热度+1', '2周期后有后续'] },
      { id: 'ego', label: '竞投 E.G.O 样本', detail: '签收一支标有身份切片的冷藏安瓿，检验结果概不保证。', cost: 65, tags: ['+E.G.O', '黑市热度+1', '2周期后有后续'] },
      { id: 'decline', label: '焚毁报价单', detail: '切断匿名信道并销毁密件，不与卖方建立账目。', tags: ['黑市热度-1'] },
    ],
  },
  anomaly_whisper: {
    id: 'anomaly_whisper',
    kicker: '监听室 // 非人声片段',
    title: '收容间低语',
    description: '夜班录音捕获一段绕过隔音层的低语，声源定位指向在押异常。监听员未报告即时认知损害。',
    weight: 10,
    minCycle: 2,
    requiresOccupied: true,
    dismissible: true,
    choices: [
      { id: 'fortify', label: '加固收容屏蔽', detail: '追加认知滤波与物理密封，阻断低语继续外泄。', cost: 90, tags: ['稳度+1', '门禁加固'] },
      { id: 'observe', label: '保持隐蔽监听', detail: '不干预声源，持续记录语句以换取研究线索。', tags: ['+1洞察', '+₵45', '稳度-1', '2周期后有后续'] },
    ],
  },
  research_breakthrough: {
    id: 'research_breakthrough',
    kicker: '研究部 // 加密封存',
    title: '实验数据出现突破',
    description: '交叉实验已产出可复现结果，研究主管等待发布指令。公开成果可换取声望，也可能引来不必要的注视。',
    weight: 8,
    minCycle: 2,
    dismissible: true,
    choices: [
      { id: 'publish', label: '发布内部论文', detail: '向基金会研究网络公开数据，按规程登记学术贡献。', tags: ['+₵65', '2周期后有后续'] },
      { id: 'classified', label: '列入机密档案', detail: '压低密级流通范围，将关键结论锁入 SITE-09 黑档。', tags: ['+1洞察', '+密文'] },
    ],
  },
  ci_entrance_raid: {
    id: 'ci_entrance_raid',
    kicker: '混沌分裂者 // 红色入侵警报',
    title: '混沌分裂者入口突袭',
    description: '武装分裂者先遣队已渗透地面伪装哨所，正携带爆破组件逼近 SITE-09 南侧入口气闸，企图破坏主电网或强行撬开收容室。',
    weight: 8,
    minCycle: 3,
    tags: ['goi', 'raid'],
    choices: [
      { id: 'intercept', label: '正面迎击拦截', detail: '拉响站内防卫警报，允许先遣队进入气闸交火区，由本站特工与 MTF 现场围剿夺取情报。' },
      { id: 'fortify_airlock', label: '气闸高压阻绝', detail: '立即锁闭入口防爆闸并引爆外廊阻绝弹，削弱突袭小队 35% 战力后再展开交战。', cost: 65 },
      { id: 'decoy_ransom', label: '投放伪造货单转移', detail: '拨出应急经费伪造高价值转运信号诱敌撤退，免于交火但造成休谟与声誉损失。', cost: 135 },
    ],
  },
  blood_moon: {
    id: 'blood_moon',
    kicker: '天象观测部 // 猩红月相',
    title: '血月异常共振',
    description: '高空监测到罕见猩红月相辐射，全站休谟场与在押异常产生剧烈共振。共振将持续数日等效时段，安全渡过后可回收高价值观测数据。',
    weight: 7,
    minCycle: 3,
    requiresOccupied: true,
    tags: ['goi', 'blood_moon'],
    choices: [
      { id: 'endure', label: '维持常规观测', detail: '承受 28 秒完整血月共振（收容压迫显著上升），渡过后获得 O5 危境津贴与异常洞察。' },
      { id: 'hume_shield', label: '过载稳定锚屏蔽', detail: '注入过载电力压制共振潮，缩短至 20 秒并大幅降低冲击，同时回补站点休谟。', cost: 80 },
      { id: 'ritual_harvest', label: '逆向采集月相样本', detail: '主动降盾抽样以立即获得 +2 领域洞察，但立即导致一间收容室稳定度下降并进入完整血月。' },
    ],
  },
  goc_ultimatum: {
    id: 'goc_ultimatum',
    kicker: 'GOC // 最终外交通牒',
    title: 'GOC 二次巡检通牒',
    description: '全球超自然联盟高级专员对上次稽查中的异常记录或秘密捐赠提出正式质询，已派重装督察团驻扎外门，要求立即回应最终通牒。',
    weight: 6,
    minCycle: 3,
    followupOnly: true,
    tags: ['goi', 'followup'],
    choices: [
      { id: 'accept_strict', label: '接受 25 秒高压复核', detail: '开放全站严格稽查（期间不可出现突破、入侵或失效收容室）；通过可洗清记录并获 +₵150 与 +1 洞察。' },
      { id: 'formal_restitution', label: '签署外交补偿协定', detail: '支付正式外交通牒赔款与档案审查费，当场结案并恢复 GOC 外交信誉。', cost: 160 },
      { id: 'defy', label: '驱逐观察团', detail: '强硬拒绝越权复核并将其请出气闸；O5 将扣罚纪律金 ₵45，且外交真空将在下周期引来分裂者突袭。' },
    ],
  },
  black_market_fallout: {
    id: 'black_market_fallout',
    kicker: '内部审计 // MC&D 追责',
    title: '黑市交易后续风波',
    description: '此前与 MC&D 黑市的匿名采购留下了异常编码与资金回流痕迹——O5 内务审计处与地下讨债中间人几乎同时发来最后通牒。',
    weight: 6,
    minCycle: 3,
    followupOnly: true,
    tags: ['goi', 'followup'],
    choices: [
      { id: 'pay_settlement', label: '结清审计罚金与尾款', detail: '动用站点预算平息内务调查并结清黑市尾款，彻底抹除交易流水热度。', cost: 115 },
      { id: 'surrender_asset', label: '上缴库存抵账', detail: '交出 1 份线索、记忆药剂或闲置 E.G.O 作为审计交代（无库存时改扣 ₵85 并对一名外勤问询扣 SAN）。' },
      { id: 'burn_channel', label: '焚毁账本并拒付', detail: '强行销毁黑市凭证并切断匿名频道；不花预算，但激怒地下武装立即从入口发动报复突袭。', tags: ['触发突袭'] },
    ],
  },
  whisper_echo: {
    id: 'whisper_echo',
    kicker: '监听室 // 后续破译回响',
    title: '低语频段破译回响',
    description: '此前持续监听的异常低语经过两班次频谱降噪，析出了一段可读的收容规律编码，同时声源开始尝试回呼监听台。',
    weight: 5,
    minCycle: 2,
    followupOnly: true,
    tags: ['followup'],
    choices: [
      { id: 'compile_report', label: '汇总机密科研简报', detail: '切断实时直连并提交已译文本，直接获取 +2 领域洞察与 1 份机密密文。', tags: ['+2洞察', '+密文'] },
      { id: 'deep_trace', label: '深挖低语源头频段', detail: '承受轻微收容波动强行反演声源，换取 O5 专项拨款 +₵110 与 +1 洞察，但一间收容室稳度 -1。', tags: ['+₵110', '+1洞察', '稳度-1'] },
    ],
  },
  paper_repercussion: {
    id: 'paper_repercussion',
    kicker: '外联部 // 学界与外部注视',
    title: '公开论文引发外部注视',
    description: 'SITE-09 此前发布的内部论文在多站学术通报中获得高度引用，O5 核拨了成果嘉奖，但部分数据指纹疑似被外部情报网捕捉。',
    weight: 5,
    minCycle: 2,
    followupOnly: true,
    tags: ['followup'],
    choices: [
      { id: 'secure_citation', label: '核拨成果并加固保密', detail: '动用 ₵45 对外网节点进行脱敏封锁，仍保留 O5 成果嘉奖 +₵140 与 GOC 信誉 +1。', cost: 45, tags: ['+₵140', 'GOC+1'] },
      { id: 'open_symposium', label: '全公开学术答辩', detail: '省下保密经费并收获 +₵150 与 +1 洞察，但情报外泄将在下周期招致混沌分裂者突袭。', tags: ['+₵150', '+1洞察', '下周期突袭'] },
    ],
  },
};

export function getEventDef(id) {
  return EVENT_DEFS[id] || null;
}

export function isFollowupEventArmed(def, goiState) {
  if (!def?.followupOnly) return true;
  if (!goiState) return false;
  if (def.id === 'goc_ultimatum') return Boolean(goiState.gocUltimatumArmed);
  if (def.id === 'black_market_fallout') return Number(goiState.blackMarketHeat || 0) > 0;
  return false;
}

export function rollEventDef({
  cycle,
  recentIds = [],
  excludedIds = [],
  occupiedCount = 1,
  goiState = null,
  rng = Math.random,
}) {
  const eligible = Object.values(EVENT_DEFS).filter((def) => (
    cycle >= def.minCycle
    && (!def.requiresOccupied || occupiedCount > 0)
    && !excludedIds.includes(def.id)
    && isFollowupEventArmed(def, goiState)
  ));
  if (!eligible.length) return null;

  const fresh = eligible.filter((def) => !recentIds.includes(def.id));
  const pool = fresh.length ? fresh : eligible;
  const totalWeight = pool.reduce((sum, def) => sum + def.weight, 0);
  let cursor = rng() * totalWeight;

  for (const def of pool) {
    cursor -= def.weight;
    if (cursor < 0) return def;
  }
  return pool[pool.length - 1];
}
