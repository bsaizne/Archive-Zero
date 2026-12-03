/* Pure SCP Site Management Economy, Wing Upgrades & Breach Cascade Registry (v0.7 Route C)
   Anomalies DO NOT generate electricity — SITE-09 runs on O5 Containment Stipends & Decryption Research Grants */

export const ANOMALY_DOMAIN_MAP = {
  gramophone: 'reality',
  clockwork: 'reality',
  waxseraph: 'reality',
  mimic: 'memetic',
  redshoes: 'memetic',
  stairwell: 'memetic',
  phonebooth: 'antimeme',
  cabinet: 'antimeme',
  ragdoll: 'entity',
  statue: 'entity',
};

export function getAnomalyDomain(anomalyData) {
  if (!anomalyData) return 'reality';
  if (anomalyData.domain) return anomalyData.domain;
  return ANOMALY_DOMAIN_MAP[anomalyData.sprite] || 'reality';
}

export const SCP_ECONOMY = {
  initialFunds: 220,
  cycleDurationSec: 35,
  fieldworkDurationSec: 5.0,
  lockdownCost: 40,
  lockdownDurationSec: 15,
  repairWingCost: 60,
  repairEquipmentCost: 35,
  repairRestBayCost: 40,
  breachSuppressBonus: 80, // Legacy tabletop flat reward; PA uses the tier ratio below.
  breachSuppressRewardRatio: 0.6,
  maxSimultaneousBreachesForNuke: 3,
  // O5 Periodic Containment Stipend per safely contained anomaly
  tierCycleStipend: {
    ZAYIN: 40,
    TETH: 65,
    HE: 105,
    WAW: 165,
    ALEPH: 260,
  },
  // Immediate Research Grant when agent decrypts a [REDACTED] rule
  tierDecryptGrant: {
    ZAYIN: 45,
    TETH: 65,
    HE: 90,
    WAW: 120,
    ALEPH: 155,
  },
  // Repeat maintenance grant when anomaly is already 3/3 decrypted
  tierMaintGrant: {
    ZAYIN: 18,
    TETH: 26,
    HE: 38,
    WAW: 52,
    ALEPH: 75,
  },
  // SAN drain per fieldwork inspection
  tierFieldSanDrain: {
    ZAYIN: 8,
    TETH: 16,
    HE: 26,
    WAW: 38,
    ALEPH: 52,
  },
  // Breach initial lockdown fee / fine deducted immediately
  tierBreachFine: {
    ZAYIN: 30,
    TETH: 45,
    HE: 65,
    WAW: 90,
    ALEPH: 130,
  },
  // Periodic containment pressure probability per cycle
  tierCyclePressureChance: {
    ZAYIN: 0.08,
    TETH: 0.22,
    HE: 0.42,
    WAW: 0.65,
    ALEPH: 0.85,
  },
  // Direct Procurement Catalog (gated by Tech Tree!)
  procurementCatalog: [
    { id: 'dclass', kind: 'personnel', label: 'D 级人员 ×2', cost: 45, upkeepDelta: 12, reqTech: null, desc: '廉价消耗人员：可巡检低危怪或应急阻挡低危突破（会牺牲；每周期维护 +₵12）。' },
    { id: 'sra', kind: 'protocol', protoId: 'sra', label: '斯克兰顿稳定锚', cost: 75, reqTech: 'R1', desc: 'R=260px 蓝色稳态力场，保护多只怪物不掉稳。' },
    { id: 'faraday', kind: 'protocol', protoId: 'faraday', label: '法拉第屏蔽笼', cost: 70, reqTech: 'M1', desc: 'R=240px 净化周围模因乱码与精神污染。' },
    { id: 'agent', kind: 'personnel', label: '站点特工 ×1', cost: 95, upkeepDelta: 6, reqTech: 'C1', desc: '专业收容员，可穿戴 E.G.O、巡检解密与镇压突破（每周期维护 +₵6）。' },
    { id: 'amnestics', kind: 'protocol', protoId: 'amnestics', label: 'A级记忆删除剂', cost: 55, reqTech: 'M2', desc: '拖至怪物回稳+1 / 拖至特工满SAN / 应急压制突破。' },
    { id: 'mnestics', kind: 'protocol', protoId: 'mnestics', label: 'W级记忆强化剂', cost: 65, reqTech: 'M2', desc: '显影锁定逆模因，破解逆模因隐身突破的唯一钥匙。' },
    { id: 'mtf', kind: 'personnel', label: 'MTF 九尾狐联队', cost: 165, upkeepDelta: 6, reqTech: 'C3', desc: '重装机动特遣队，无惧高危突破的王牌战力（每周期维护 +₵6）。' },
  ],
  wingUpgrades: {
    B1: {
      1: { level: 1, label: 'Lv.1 基础观测翼', upgradeCost: 110, fieldworkSpeedMult: 1.2, stipendMult: 1.0 },
      2: { level: 2, label: 'Lv.2 增效观测网', upgradeCost: 195, fieldworkSpeedMult: 1.4, stipendMult: 1.15 },
      3: { level: 3, label: 'Lv.3 全息主控翼', upgradeCost: 0, fieldworkSpeedMult: 1.65, stipendMult: 1.3 },
    },
    B2: {
      1: { level: 1, label: 'Lv.1 双层铅壁翼', upgradeCost: 120, pressureMult: 0.65, sanMult: 0.85 },
      2: { level: 2, label: 'Lv.2 稳压屏蔽层', upgradeCost: 210, pressureMult: 0.45, sanMult: 0.68 },
      3: { level: 3, label: 'Lv.3 绝对隔离舱群', upgradeCost: 0, pressureMult: 0.25, sanMult: 0.5 },
    },
  },
  agentRoster: [
    { name: '特工 · 苏砚', subtitle: '站点收容员 · 冷静/洞察' },
    { name: '特工 · 陈昼', subtitle: '外勤收容员 · 压迫/镇压' },
    { name: '特工 · 陆沉', subtitle: '逆模因专员 · 沟通/灵视' },
    { name: '特工 · 江离', subtitle: '重装监护员 · 高抗压' },
    { name: '特工 · 白祁', subtitle: '档案研究员 · 洞察/稳态' },
    { name: '特工 · 沈砚', subtitle: '机动观测员 · 均衡收容' },
  ],
};

export function createInitialWings() {
  return {
    B1: { code: 'B1', level: 1, damaged: false, lockdownLeft: 0 },
    B2: { code: 'B2', level: 1, damaged: false, lockdownLeft: 0 },
  };
}

export function computeSiteUpkeep({ cycle = 1, anomalyCount = 1, staffCount = 2, techMods = null }) {
  const base = 26 + (cycle - 1) * 10 + Math.max(0, anomalyCount - 1) * 10 + Math.max(0, staffCount - 2) * 6;
  const mult = techMods?.upkeepDiscountMult ?? 1.0;
  return Math.round(base * mult);
}

export function computeAnomalyCycleStipend(card, { wing = null, auroraBoosted = false, cloaked = false } = {}) {
  if (!card || card.kind !== 'anomaly' || !card.anomalyData) return 0;
  if (card.anomalyData.breached || cloaked) return 0;
  const base = SCP_ECONOMY.tierCycleStipend[card.anomalyData.tier] || 40;
  const lvMult = 1 + ((card.level || 1) - 1) * 0.3;
  const wingMult = wing && !wing.damaged && wing.code === 'B1'
    ? (SCP_ECONOMY.wingUpgrades.B1[wing.level]?.stipendMult || 1.0)
    : 1.0;
  const auroraMult = auroraBoosted ? 1.25 : 1.0;
  return Math.round(base * lvMult * wingMult * auroraMult);
}
