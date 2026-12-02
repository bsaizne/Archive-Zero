/* Extensible v0.7 Tech Tree & O5 Clearance Registry (4 Branches x 3 Tiers + Archive Zero Capstone)
   Pure Unlock + Global Passive Model: requires Budget (₵) + Domain Research Insight */

export const DOMAIN_META = {
  reality: { id: 'reality', label: '现实扭曲', short: '现实', color: '#2b5db2' },
  memetic: { id: 'memetic', label: '模因认知', short: '模因', color: '#8a3fc0' },
  antimeme: { id: 'antimeme', label: '逆模因信息', short: '逆模因', color: '#1b7a75' },
  entity: { id: 'entity', label: '实体异变', short: '实体', color: '#b5322e' },
};

export const TECH_BRANCHES = [
  { id: 'reality', name: '① 现实稳态线', insightLabel: '现实洞察', accent: '#2b5db2' },
  { id: 'cognitive', name: '② 认知信息线', insightLabel: '模因/逆模因洞察', accent: '#6b3fc0' },
  { id: 'tactical', name: '③ 特遣武装线', insightLabel: '实体洞察', accent: '#b5322e' },
  { id: 'infra', name: '④ 站点基建线', insightLabel: '任意通用洞察', accent: '#8e5f25' },
];

export const TECH_NODES = [
  // Branch 1: Reality Stabilization
  {
    id: 'R1',
    branch: 'reality',
    tier: 1,
    name: '斯克兰顿基础锚',
    costFunds: 75,
    insightType: 'reality',
    insightCost: 1,
    prereqs: [],
    summary: '解锁【斯克兰顿稳定锚】明码直购（R=260px 蓝色稳态力场）。',
    unlocks: ['buy_sra'],
  },
  {
    id: 'R2',
    branch: 'reality',
    tier: 2,
    name: '广域休谟阵列',
    costFunds: 165,
    insightType: 'reality',
    insightCost: 2,
    prereqs: ['R1'],
    summary: '全站稳定锚半径 +35%（一锚镇多怪），稳定锚抵御周期掉稳概率翻倍。',
    unlocks: [],
  },
  {
    id: 'R3',
    branch: 'reality',
    tier: 3,
    name: '局部现实锚定',
    costFunds: 270,
    insightType: 'reality',
    insightCost: 3,
    prereqs: ['R2'],
    summary: '被稳定锚覆盖的异常每周期结束有 65% 概率自动恢复稳定度 +1，休谟缓回加速。',
    unlocks: [],
  },

  // Branch 2: Cognitive & Info Hazards
  {
    id: 'M1',
    branch: 'cognitive',
    tier: 1,
    name: '法拉第屏蔽笼',
    costFunds: 75,
    insightType: 'cognitive',
    insightCost: 1,
    prereqs: [],
    summary: '解锁【法拉第屏蔽笼】明码直购（R=240px 净化邻格模因乱码与污染）。',
    unlocks: ['buy_faraday'],
  },
  {
    id: 'M2',
    branch: 'cognitive',
    tier: 2,
    name: '记忆与显影协议',
    costFunds: 160,
    insightType: 'cognitive',
    insightCost: 2,
    prereqs: ['M1'],
    summary: '解锁【记忆删除剂】与【W级记忆强化剂】直购；显影锁定时长翻倍。',
    unlocks: ['buy_amnestics', 'buy_mnestics'],
  },
  {
    id: 'M3',
    branch: 'cognitive',
    tier: 3,
    name: '全站模因防火墙',
    costFunds: 265,
    insightType: 'cognitive',
    insightCost: 3,
    prereqs: ['M2'],
    summary: '屏蔽笼覆盖异常完全免疫模因掉稳；逆模因淡化速度减半。',
    unlocks: [],
  },

  // Branch 3: Tactical Armaments
  {
    id: 'C1',
    branch: 'tactical',
    tier: 1,
    name: '防暴收容护具',
    costFunds: 80,
    insightType: 'entity',
    insightCost: 1,
    prereqs: [],
    summary: '解锁【站点特工】明码直招；全员现场巡检 SAN 损耗 -20%。',
    unlocks: ['hire_agent'],
  },
  {
    id: 'C2',
    branch: 'tactical',
    tier: 2,
    name: '异常逆向 E.G.O 穿戴',
    costFunds: 175,
    insightType: 'entity',
    insightCost: 2,
    prereqs: ['C1'],
    summary: '解锁将 E.G.O 拖至特工身上武装：巡检 +50%、SAN 损耗减半、镇压大幅免伤。',
    unlocks: ['equip_ego'],
  },
  {
    id: 'C3',
    branch: 'tactical',
    tier: 3,
    name: 'MTF 重装联队',
    costFunds: 280,
    insightType: 'entity',
    insightCost: 3,
    prereqs: ['C2'],
    summary: '解锁【MTF 九尾狐机动队】直招；突破镇压处置奖金 +50%，免于高危阵亡。',
    unlocks: ['hire_mtf'],
  },

  // Branch 4: Site Infrastructure
  {
    id: 'F1',
    branch: 'infra',
    tier: 1,
    name: '翼区工程强化',
    costFunds: 85,
    insightType: 'any',
    insightCost: 1,
    prereqs: [],
    summary: '解锁 B1 观测翼与 B2 铅壁隔离翼的 Lv.2/Lv.3 设施强化与津贴增幅。',
    unlocks: ['wing_upgrades'],
  },
  {
    id: 'F2',
    branch: 'infra',
    tier: 2,
    name: '深度心理休养舱',
    costFunds: 155,
    insightType: 'any',
    insightCost: 3,
    prereqs: ['F1'],
    summary: 'B3 心理休养室回 SAN 速率翻倍（+30 SAN/秒），周期维护费减免 15%。',
    unlocks: [],
  },
  {
    id: 'F3',
    branch: 'infra',
    tier: 3,
    name: '自动化收容预警锁',
    costFunds: 260,
    insightType: 'any',
    insightCost: 5,
    prereqs: ['F2'],
    summary: '每周期每只异常稳定度首次跌至 1 时，自动触发一次应急拦截并锁定稳度！',
    unlocks: [],
  },

  // Capstone Node
  {
    id: 'Z0',
    branch: 'capstone',
    tier: 4,
    name: '零号归档协议 · ARCHIVE ZERO',
    costFunds: 480,
    insightType: 'any',
    insightCost: 8,
    prereqs: ['R2', 'M2', 'C2', 'F2'],
    minClearance: 5,
    summary: '四线合流终极协议：永久稳固 SITE-09 现实锚点，达成主线通关并开启无尽扩张模式！',
    unlocks: ['victory_archive_zero'],
  },
];

export function getTechNode(id) {
  return TECH_NODES.find((n) => n.id === id) || null;
}

export function getInsightPool(insights = {}, type = 'any') {
  const r = insights.reality || 0;
  const m = insights.memetic || 0;
  const a = insights.antimeme || 0;
  const e = insights.entity || 0;
  if (type === 'reality') return r;
  if (type === 'cognitive') return m + a;
  if (type === 'entity') return e;
  return r + m + a + e;
}

export function computeO5Clearance({ safeAnomalyCount = 0, decryptedRulesCount = 0, unlockedTechCount = 0 }) {
  const score = safeAnomalyCount * 2 + decryptedRulesCount + unlockedTechCount * 2;
  if (score >= 22) return 5;
  if (score >= 15) return 4;
  if (score >= 9) return 3;
  if (score >= 4) return 2;
  return 1;
}

export function canUnlockTech(nodeId, { funds = 0, insights = {}, unlockedTechs = new Set(), clearance = 1 }) {
  const node = getTechNode(nodeId);
  if (!node) return { ok: false, reason: '未知科技节点' };
  if (unlockedTechs.has(node.id)) return { ok: false, reason: '已研发' };
  const missingPrereq = node.prereqs.find((pid) => !unlockedTechs.has(pid));
  if (missingPrereq) {
    const p = getTechNode(missingPrereq);
    return { ok: false, reason: `需前置：${p?.name || missingPrereq}` };
  }
  if (node.minClearance && clearance < node.minClearance) {
    return { ok: false, reason: `需 O5 站点评级 Lv.${node.minClearance}` };
  }
  const haveInsight = getInsightPool(insights, node.insightType);
  if (haveInsight < node.insightCost) {
    return { ok: false, reason: `科研洞察不足（${haveInsight}/${node.insightCost}）` };
  }
  if (funds < node.costFunds) {
    return { ok: false, reason: `站点预算不足（需 ₵${node.costFunds}）` };
  }
  return { ok: true, reason: '可立即研发' };
}

export function getTechModifiers(unlockedTechs = new Set()) {
  const has = (id) => unlockedTechs.has(id);
  return {
    sraRadiusMult: has('R2') ? 1.35 : 1.0,
    sraProtectChance: has('R2') ? 0.85 : 0.45,
    sraAutoHeal: has('R3'),
    mnesticLockMult: has('M2') ? 2 : 1,
    faradayImmuneMemetic: has('M3'),
    antimemeFadeMult: has('M3') ? 0.5 : 1.0,
    sanDrainMult: has('C1') ? 0.8 : 1.0,
    canEquipEgo: has('C2'),
    breachBonusMult: has('C3') ? 1.5 : 1.0,
    mtfImmuneCasualty: has('C3'),
    canUpgradeWings: has('F1'),
    restRatePerSec: has('F2') ? 30 : 15,
    upkeepDiscountMult: has('F2') ? 0.85 : 1.0,
    autoWarningLock: has('F3'),
    archiveZeroComplete: has('Z0'),
  };
}
