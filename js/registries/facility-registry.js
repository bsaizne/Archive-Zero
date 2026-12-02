/* Extensible Facility Management Registry (v0.6 Blueprint Site Tycoon)
   Declares containment units, upgrade tiers, support bays, SAN drain, and economy rates */

export const FACILITY_ECONOMY = {
  initialFunds: 180,
  repairDoorCost: 55,
  breachSuppressBonus: 80,
  tierFundsYield: {
    ZAYIN: 30,
    TETH: 46,
    HE: 68,
    WAW: 105,
    ALEPH: 165,
  },
  tierSanDrain: {
    ZAYIN: 6,
    TETH: 12,
    HE: 20,
    WAW: 30,
    ALEPH: 44,
  },
  tierWorkDuration: {
    ZAYIN: 6.5,
    TETH: 7.5,
    HE: 8.5,
    WAW: 9.5,
    ALEPH: 10.5,
  },
  tierPressureChance: {
    ZAYIN: 0.04,
    TETH: 0.14,
    HE: 0.28,
    WAW: 0.44,
    ALEPH: 0.62,
  },
  recruitCosts: {
    dclass: 45,
    agent: 95,
    mtf: 165,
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

export const ROOM_UPGRADES = {
  1: {
    level: 1,
    label: 'Lv.1 基础收容舱',
    upgradeCost: 105,
    yieldMult: 1.0,
    speedMult: 1.0,
    sanDrainMult: 1.0,
    pressureMult: 1.0,
    autoHealEvery: 0,
  },
  2: {
    level: 2,
    label: 'Lv.2 强化防爆门',
    upgradeCost: 185,
    yieldMult: 1.25,
    speedMult: 1.12,
    sanDrainMult: 0.78,
    pressureMult: 0.62,
    autoHealEvery: 3,
  },
  3: {
    level: 3,
    label: 'Lv.3 自动休谟力场',
    upgradeCost: 0,
    yieldMult: 1.55,
    speedMult: 1.25,
    sanDrainMult: 0.55,
    pressureMult: 0.35,
    autoHealEvery: 2,
  },
};

export const REST_BAY_UPGRADES = {
  1: { level: 1, label: 'Lv.1 心理休养室', sanPerSec: 15, upgradeCost: 90 },
  2: { level: 2, label: 'Lv.2 深度安神舱', sanPerSec: 28, upgradeCost: 0 },
};

export function getRoomUpgradeDef(level = 1) {
  return ROOM_UPGRADES[Math.max(1, Math.min(3, level))] || ROOM_UPGRADES[1];
}

export function createInitialRooms() {
  return [
    // B1 Wing: Control & Observation (+20% work speed, standard walls)
    {
      id: 'room-b1-1',
      code: 'B1-01',
      wing: 'B1',
      isolated: false,
      wingSpeedMult: 1.2,
      buildCost: 95,
      built: true,
      level: 1,
      damaged: false,
      anomalyCard: null,
      agentCard: null,
      deviceCard: null,
      progress: 0,
      cyclesCompleted: 0,
    },
    {
      id: 'room-b1-2',
      code: 'B1-02',
      wing: 'B1',
      isolated: false,
      wingSpeedMult: 1.2,
      buildCost: 95,
      built: false,
      level: 1,
      damaged: false,
      anomalyCard: null,
      agentCard: null,
      deviceCard: null,
      progress: 0,
      cyclesCompleted: 0,
    },
    {
      id: 'room-b1-3',
      code: 'B1-03',
      wing: 'B1',
      isolated: false,
      wingSpeedMult: 1.2,
      buildCost: 115,
      built: false,
      level: 1,
      damaged: false,
      anomalyCard: null,
      agentCard: null,
      deviceCard: null,
      progress: 0,
      cyclesCompleted: 0,
    },
    // B2 Wing: Double-Shielded Lead Isolation (blocks memetics, halves pressure)
    {
      id: 'room-b2-1',
      code: 'B2-01',
      wing: 'B2',
      isolated: true,
      wingSpeedMult: 1.0,
      buildCost: 135,
      built: true,
      level: 1,
      damaged: false,
      anomalyCard: null,
      agentCard: null,
      deviceCard: null,
      progress: 0,
      cyclesCompleted: 0,
    },
    {
      id: 'room-b2-2',
      code: 'B2-02',
      wing: 'B2',
      isolated: true,
      wingSpeedMult: 1.0,
      buildCost: 135,
      built: false,
      level: 1,
      damaged: false,
      anomalyCard: null,
      agentCard: null,
      deviceCard: null,
      progress: 0,
      cyclesCompleted: 0,
    },
    {
      id: 'room-b2-3',
      code: 'B2-03',
      wing: 'B2',
      isolated: true,
      wingSpeedMult: 1.0,
      buildCost: 165,
      built: false,
      level: 1,
      damaged: false,
      anomalyCard: null,
      agentCard: null,
      deviceCard: null,
      progress: 0,
      cyclesCompleted: 0,
    },
  ];
}

export function computeRoomWorkDuration(room) {
  if (!room?.anomalyCard?.anomalyData) return 7.5;
  const tier = room.anomalyCard.anomalyData.tier || 'TETH';
  const base = FACILITY_ECONOMY.tierWorkDuration[tier] || 7.5;
  const upg = getRoomUpgradeDef(room.level);
  const speed = (room.wingSpeedMult || 1) * upg.speedMult;
  return Math.max(3.2, base / speed);
}

export function computeRoomYield(room) {
  if (!room?.anomalyCard?.anomalyData) return { energy: 0, funds: 0 };
  const anom = room.anomalyCard.anomalyData;
  const upg = getRoomUpgradeDef(room.level);
  const deviceEgoBonus = room.deviceCard?.aspects?.includes('ego') ? 1.35 : 1.0;
  const levelBonus = 1 + ((room.anomalyCard.level || 1) - 1) * 0.25;
  const baseEnergy = Math.max(1, Math.round((anom.energyYield || 1) * 0.45));
  const energy = Math.max(1, Math.round(baseEnergy * (upg.level >= 3 ? 1.4 : 1) * deviceEgoBonus));
  const baseFunds = FACILITY_ECONOMY.tierFundsYield[anom.tier] || 40;
  const funds = Math.round(baseFunds * upg.yieldMult * levelBonus * deviceEgoBonus);
  return { energy, funds };
}

export function computeRoomSanDrain(room) {
  if (!room?.anomalyCard?.anomalyData) return 0;
  const tier = room.anomalyCard.anomalyData.tier || 'TETH';
  const base = FACILITY_ECONOMY.tierSanDrain[tier] || 12;
  const upg = getRoomUpgradeDef(room.level);
  const sraReduction = room.deviceCard?.protoId === 'sra' || room.deviceCard?.protoId === 'faraday' ? 0.65 : 1.0;
  const isoReduction = room.isolated ? 0.85 : 1.0;
  return Math.max(2, Math.round(base * upg.sanDrainMult * sraReduction * isoReduction));
}
