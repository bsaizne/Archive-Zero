import { getInsightPool } from './registries/tech-tree-registry.js';

const INSIGHT_POOLS = {
  reality: ['reality'],
  cognitive: ['memetic', 'antimeme'],
  entity: ['entity'],
  any: ['reality', 'memetic', 'antimeme', 'entity'],
};

export function spendInsights(insights, type = 'any', cost = 0) {
  const next = {
    reality: Math.max(0, Number(insights?.reality || 0)),
    memetic: Math.max(0, Number(insights?.memetic || 0)),
    antimeme: Math.max(0, Number(insights?.antimeme || 0)),
    entity: Math.max(0, Number(insights?.entity || 0)),
  };
  const amount = Math.max(0, Number(cost || 0));
  if (getInsightPool(next, type) < amount) return { ok: false, insights: next, spent: {} };

  const pools = INSIGHT_POOLS[type] || INSIGHT_POOLS.any;
  const spent = {};
  let remaining = amount;
  pools.forEach((key) => {
    const used = Math.min(next[key], remaining);
    next[key] -= used;
    spent[key] = used;
    remaining -= used;
  });
  return { ok: remaining === 0, insights: next, spent };
}

export function claimMaintenanceReward(record, cycle, baseGrant) {
  const currentCycle = Math.max(1, Math.floor(Number(cycle) || 1));
  const alreadyClaimed = Number(record?.lastMaintGrantCycle) === currentCycle;
  return {
    record: Object.assign({}, record, alreadyClaimed ? {} : { lastMaintGrantCycle: currentCycle }),
    grant: alreadyClaimed ? 0 : Math.max(0, Number(baseGrant) || 0),
    insightEligible: !alreadyClaimed,
  };
}

export function getCycleSettlementGuard({
  cycle = 1,
  lastSettledCycle = 0,
  cycleElapsed = 0,
  cycleDuration = 35,
  gameOver = false,
}, manual = false) {
  if (gameOver) return { ok: false, reason: '本局已结束，不能继续结算。' };
  if (lastSettledCycle >= cycle) return { ok: false, reason: '当前周期已经结算。' };
  if (manual && cycleElapsed < cycleDuration) {
    return { ok: false, reason: '周期尚未结束，剩余 ' + Math.max(0, cycleDuration - cycleElapsed).toFixed(1) + ' 秒。' };
  }
  return { ok: true, reason: '' };
}
