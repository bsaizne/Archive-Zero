/* SITE-09 O5 Architectural Grants & Voluntary Anomaly Intake — Prison-Architect paced economy.
   Pure DOM-free grant evaluation and voluntary intake tier logic. */

import { evaluateRoomStatus } from './registries/rooms-registry.js';

export const MAX_ACTIVE_GRANTS = 2;

export const GRANT_DEFS = [
  {
    id: 'grant_basic_containment',
    title: 'O5 初期收容合规拨款',
    desc: '在押异常达到 2 项，且所有在押收容室保持门禁完整与有效通道。',
    advance: 60,
    reward: 120,
    check({ world, isCellOperational }) {
      const occupied = (world?.cells || []).filter((c) => c.anomaly);
      const valid = occupied.filter((c) => !c.anomaly.anomalyData?.breached && isCellOperational(world, c));
      return {
        done: occupied.length >= 2 && valid.length === occupied.length,
        summary: `合格在押收容室 ${valid.length}/2`,
      };
    },
  },
  {
    id: 'grant_power_expansion',
    title: '站点电网扩容合同',
    desc: '全站拥有至少 2 台完好电网电容（或 2 台完好发电机），且电网无过载跳闸。',
    advance: 50,
    reward: 110,
    check({ world, powerSummary }) {
      const objects = world?.objects || [];
      const caps = objects.filter((o) => o.type === 'capacitor' && !o.damaged).length;
      const gens = objects.filter((o) => o.type === 'generator' && !o.damaged).length;
      const expanded = caps >= 2 || gens >= 2;
      const stable = !powerSummary?.overloaded && (powerSummary?.totalCapacity || 0) > 0;
      return {
        done: expanded && stable,
        summary: `电容 ${caps}/2 · 发电机 ${gens}/2 · ${stable ? '供电正常' : '电网异常'}`,
      };
    },
  },
  {
    id: 'grant_security_network',
    title: '安保值守与监控网建设',
    desc: '建成并值守 1 间安保值班室（通电监控台 + 人员坐岗），且全站通电监控摄像头 ≥ 3。',
    advance: 60,
    reward: 130,
    check({ world, staff }) {
      const mannedSec = (world?.rooms || []).some((r) => {
        if (r.type !== 'security') return false;
        const st = evaluateRoomStatus(world, r, staff);
        return st.operational && st.mannedCount > 0;
      });
      const cams = (world?.objects || []).filter((o) => o.type === 'camera' && !o.damaged && o.powered).length;
      return {
        done: mannedSec && cams >= 3,
        summary: `安保坐岗 ${mannedSec ? '已值守' : '待部署'} · 通电探头 ${cams}/3`,
      };
    },
  },
  {
    id: 'grant_research_wing',
    title: '研究分析室落成拨款',
    desc: '划定 1 间合规通电的研究分析室（含研究终端），且至少 1 项异常研究达到 Lv.2。',
    advance: 70,
    reward: 150,
    check({ world, staff }) {
      const labOk = (world?.rooms || []).some((r) => r.type === 'research' && evaluateRoomStatus(world, r, staff).operational);
      const researched = (world?.cells || []).some((c) => (c.anomaly?.anomalyData?.containmentResearch?.level || 0) >= 2);
      return {
        done: labOk && researched,
        summary: `研究分析室 ${labOk ? '已运行' : '未建成'} · Lv.2 档案 ${researched ? '已达成' : '0/1'}`,
      };
    },
  },
  {
    id: 'grant_defense_readiness',
    title: '多气闸防卫战备拨款',
    desc: '在任一突袭气闸部署驻守编制，或成功击退至少 1 波混沌分裂者突袭。',
    advance: 80,
    reward: 160,
    check({ deployment, goiState }) {
      const airlockDeployed = ['south_airlock', 'west_airlock', 'east_airlock'].some(
        (id) => ((deployment?.[id]?.agents || 0) + (deployment?.[id]?.mtf || 0)) > 0,
      );
      const repelled = (goiState?.ciRaidsRepelled || 0) >= 1;
      return {
        done: airlockDeployed || repelled,
        summary: airlockDeployed ? '气闸已部署防卫' : `已击退突袭 ${goiState?.ciRaidsRepelled || 0}/1 波`,
      };
    },
  },
  {
    id: 'grant_south_expansion',
    title: '南部基岩扩建工程拨款',
    desc: '开挖南部扩建基岩区（y ≥ 24），并成功划定至少 1 间新收容室或新功能房间。',
    advance: 90,
    reward: 200,
    check({ world }) {
      const southCell = (world?.cells || []).some((c) => c.y1 >= 24);
      const southRoom = (world?.rooms || []).some((r) => r.y1 >= 24);
      const done = southCell || southRoom;
      return {
        done,
        summary: done ? '南部新区域已划定落成' : '等待在南部基岩区（y≥24）划定新房间',
      };
    },
  },
];

export function getGrantDef(id) {
  return GRANT_DEFS.find((g) => g.id === id) || null;
}

export function createInitialGrantsState() {
  return {
    active: [],
    completed: [],
  };
}

export function normalizeGrantsState(raw) {
  const validIds = new Set(GRANT_DEFS.map((g) => g.id));
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return createInitialGrantsState();
  const completed = Array.isArray(raw.completed) ? [...new Set(raw.completed.filter((id) => validIds.has(id)))] : [];
  const completedSet = new Set(completed);
  const active = Array.isArray(raw.active)
    ? [...new Set(raw.active.filter((id) => validIds.has(id) && !completedSet.has(id)))].slice(0, MAX_ACTIVE_GRANTS)
    : [];
  return { active, completed };
}

export function acceptGrant(grantsState, grantId) {
  const next = normalizeGrantsState(grantsState);
  const def = getGrantDef(grantId);
  if (!def) return { ok: false, reason: '未知拨款合同。', grantsState: next, advance: 0 };
  if (next.completed.includes(grantId)) return { ok: false, reason: '该拨款合同已完成。', grantsState: next, advance: 0 };
  if (next.active.includes(grantId)) return { ok: false, reason: '该拨款合同正在执行中。', grantsState: next, advance: 0 };
  if (next.active.length >= MAX_ACTIVE_GRANTS) {
    return { ok: false, reason: `最多同时承接 ${MAX_ACTIVE_GRANTS} 份 O5 建站拨款合同。`, grantsState: next, advance: 0 };
  }
  next.active.push(grantId);
  return { ok: true, grantsState: next, advance: def.advance, def };
}

export function evaluateActiveGrants(grantsState, context) {
  const next = normalizeGrantsState(grantsState);
  const newlyCompleted = [];
  const remaining = [];
  for (const id of next.active) {
    const def = getGrantDef(id);
    if (!def) continue;
    const status = def.check(context);
    if (status.done) {
      next.completed.push(id);
      newlyCompleted.push({ def, reward: def.reward });
    } else {
      remaining.push(id);
    }
  }
  next.active = remaining;
  return { grantsState: next, newlyCompleted };
}

export const INTAKE_TIERS = [
  {
    id: 'low',
    label: '低危收容配额',
    badge: 'ZAYIN / TETH',
    tiers: ['ZAYIN', 'TETH'],
    minCycle: 1,
    signingBonus: 35,
    desc: '低风险基础异常，适合初期扩建与稳定现金流。',
  },
  {
    id: 'medium',
    label: '中危收容配额',
    badge: 'HE',
    tiers: ['HE'],
    minCycle: 2,
    signingBonus: 70,
    desc: '中等危级异常，周期津贴更高但需要更完整的屏蔽与安保部署。',
  },
  {
    id: 'high',
    label: '高危收容配额',
    badge: 'WAW / ALEPH',
    tiers: ['WAW', 'ALEPH'],
    minCycle: 4,
    signingBonus: 120,
    desc: '极高危级异常，签收补贴与津贴丰厚，务必提前配齐 B2 铅壁隔离与 MTF 防线。',
  },
];

export function getIntakeTierDef(tierId) {
  return INTAKE_TIERS.find((t) => t.id === tierId) || null;
}

export function selectIntakeAnomaly({
  tierId,
  cycle = 1,
  activeAnomalies = [],
  occupiedCodes = [],
  rng = Math.random,
}) {
  const tier = getIntakeTierDef(tierId);
  if (!tier) return { ok: false, reason: '未知接收危级。', anomaly: null };
  if (cycle < tier.minCycle) return { ok: false, reason: `该危级接收配额需在第 ${tier.minCycle} 周期解锁。`, anomaly: null };

  const candidates = activeAnomalies.filter((a) => tier.tiers.includes(a.tier));
  if (!candidates.length) return { ok: false, reason: '当前档案库无对应危级异常。', anomaly: null };

  const fresh = candidates.filter((a) => !occupiedCodes.includes(a.code));
  const pool = fresh.length ? fresh : candidates;
  const pick = pool[Math.floor(rng() * pool.length)] || pool[0];
  return { ok: true, tier, anomaly: structuredClone(pick), signingBonus: tier.signingBonus };
}
