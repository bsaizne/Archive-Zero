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
    description: '一份带拍卖行火漆的清单出现在值班终端，货物来源不明，仅接受一次性结清。',
    weight: 7,
    minCycle: 2,
    dismissible: true,
    choices: [
      { id: 'protocols', label: '购入禁忌协议', detail: '购入封存收容文档。', cost: 110, tags: ['+药剂', '黑市热度+1', '后续追责'] },
      { id: 'ego', label: '竞投 E.G.O 样本', detail: '购入一支 E.G.O 冷藏样本。', cost: 65, tags: ['+E.G.O', '黑市热度+1', '后续追责'] },
      { id: 'decline', label: '焚毁报价单', detail: '销毁密件，不建立账目。', tags: ['黑市热度-1'] },
    ],
  },
  anomaly_whisper: {
    id: 'anomaly_whisper',
    kicker: '监听室 // 非人声片段',
    title: '收容间低语',
    description: '夜班录音捕获一段绕过隔音层的低语，声源指向在押异常。',
    weight: 10,
    minCycle: 2,
    requiresOccupied: true,
    dismissible: true,
    choices: [
      { id: 'fortify', label: '加固收容屏蔽', detail: '追加认知滤波与物理密封。', cost: 90, tags: ['稳度+1', '门禁加固'] },
      { id: 'observe', label: '保持隐蔽监听', detail: '持续记录声源，换取研究线索。', tags: ['+1洞察', '稳度-1', '后续回响'] },
    ],
  },
  research_breakthrough: {
    id: 'research_breakthrough',
    kicker: '研究部 // 加密封存',
    title: '实验数据出现突破',
    description: '交叉实验产出可复现结果，研究主管等待发布指令。',
    weight: 8,
    minCycle: 2,
    dismissible: true,
    choices: [
      { id: 'publish', label: '发布内部论文', detail: '公开数据，登记学术贡献。', tags: ['+2洞察', '后续外部注视'] },
      { id: 'classified', label: '列入机密档案', detail: '压低密级流通范围，将关键结论锁入 SITE-09 黑档。', tags: ['+1洞察', '+密文'] },
    ],
  },
  ci_entrance_raid: {
    id: 'ci_entrance_raid',
    kicker: '混沌分裂者 // 红色入侵警报',
    title: '混沌分裂者入口突袭',
    description: '武装分裂者先遣队渗透地面伪装哨所，携爆破组件逼近南侧入口气闸，企图破坏主电网或撬开收容室。',
    weight: 8,
    minCycle: 3,
    tags: ['goi', 'raid'],
    choices: [
      { id: 'intercept', label: '正面迎击拦截', detail: '放入气闸交火区围剿。' },
      { id: 'fortify_airlock', label: '气闸高压阻绝', detail: '锁闭防爆闸并削弱突袭队 35%。', cost: 65 },
      { id: 'decoy_ransom', label: '投放伪造货单转移', detail: '伪造转运信号诱敌撤退，免交火，休谟受损。', cost: 135 },
    ],
  },
  blood_moon: {
    id: 'blood_moon',
    kicker: '天象观测部 // 猩红月相',
    title: '血月异常共振',
    description: '高空监测到猩红月相辐射，全站休谟场与在押异常剧烈共振。安全渡过后回收观测数据。',
    weight: 7,
    minCycle: 3,
    requiresOccupied: true,
    tags: ['goi', 'blood_moon'],
    choices: [
      { id: 'endure', label: '维持常规观测', detail: '承受 28 秒完整血月共振，渡过后回收观测洞察。' },
      { id: 'hume_shield', label: '过载稳定锚屏蔽', detail: '过载压制共振，缩短至 20 秒并回补休谟。', cost: 80 },
      { id: 'ritual_harvest', label: '逆向采集月相样本', detail: '降盾抽样得 +2 洞察，但一间收容室稳度下降并进入完整血月。' },
    ],
  },
  goc_ultimatum: {
    id: 'goc_ultimatum',
    kicker: 'GOC // 最终外交通牒',
    title: 'GOC 二次巡检通牒',
    description: 'GOC 高级专员就上次稽查记录提出正式质询，重装督察团驻扎外门，要求立即回应最终通牒。',
    weight: 6,
    minCycle: 3,
    followupOnly: true,
    tags: ['goi', 'followup'],
    choices: [
      { id: 'accept_strict', label: '接受 25 秒高压复核', detail: '开放全站严格稽查，通过可洗清记录并获 +3 洞察。' },
      { id: 'formal_restitution', label: '签署外交补偿协定', detail: '支付赔款结案，恢复 GOC 信誉。', cost: 160 },
      { id: 'defy', label: '驱逐观察团', detail: '拒绝复核，O5 扣罚 ₵45，下周期引来分裂者突袭。' },
    ],
  },
  black_market_fallout: {
    id: 'black_market_fallout',
    kicker: '内部审计 // MC&D 追责',
    title: '黑市交易后续风波',
    description: '此前 MC&D 匿名采购留下资金回流痕迹，O5 内务审计与地下讨债中间人同时发来最后通牒。',
    weight: 6,
    minCycle: 3,
    followupOnly: true,
    tags: ['goi', 'followup'],
    choices: [
      { id: 'pay_settlement', label: '结清审计罚金与尾款', detail: '结清内务罚金与黑市尾款，抹除热度。', cost: 115 },
      { id: 'surrender_asset', label: '上缴库存抵账', detail: '上缴 1 份线索/药剂/E.G.O；无库存则扣 ₵85 并扣外勤 SAN。' },
      { id: 'burn_channel', label: '焚毁账本并拒付', detail: '销毁凭证拒付，激怒地下武装立即报复突袭。', tags: ['触发突袭'] },
    ],
  },
  whisper_echo: {
    id: 'whisper_echo',
    kicker: '监听室 // 后续破译回响',
    title: '低语频段破译回响',
    description: '此前持续监听的异常低语经两班次降噪，析出可读规律编码，声源开始回呼监听台。',
    weight: 5,
    minCycle: 2,
    followupOnly: true,
    tags: ['followup'],
    choices: [
      { id: 'compile_report', label: '汇总机密科研简报', detail: '提交已译文本，获 +2 洞察与 1 份密文。', tags: ['+2洞察', '+密文'] },
      { id: 'deep_trace', label: '深挖低语源头频段', detail: '反演声源，获 +2 洞察，但一间收容室稳度 -1。', tags: ['+2洞察', '稳度-1'] },
    ],
  },
  paper_repercussion: {
    id: 'paper_repercussion',
    kicker: '外联部 // 学界与外部注视',
    title: '公开论文引发外部注视',
    description: 'SITE-09 内部论文获多站高引用，但部分数据指纹疑被外部情报网捕捉。',
    weight: 5,
    minCycle: 2,
    followupOnly: true,
    tags: ['followup'],
    choices: [
      { id: 'secure_citation', label: '核拨成果并加固保密', detail: '对外网脱敏封锁，获 +2 洞察与 GOC 信誉 +1。', cost: 45, tags: ['+2洞察', 'GOC+1'] },
      { id: 'open_symposium', label: '全公开学术答辩', detail: '公开答辩获 +2 洞察，但情报外泄将招致下周期突袭。', tags: ['+2洞察', '下周期突袭'] },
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
