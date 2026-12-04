import test from 'node:test';
import assert from 'node:assert/strict';
import {
  spendInsights,
  getCycleSettlementGuard,
  claimMaintenanceReward,
  evaluateDeficitOutcome,
  MAX_CONSECUTIVE_DEFICITS,
} from '../js/economy-transactions.js';
import {
  computeSiteUpkeep,
  computeSiteUpkeepBreakdown,
  computeCellStipendBreakdown,
} from '../js/registries/facility-registry.js';

test('insight payment deducts only the requested pool', () => {
  const original = { reality: 5, memetic: 4, antimeme: 3, entity: 2 };
  const result = spendInsights(original, 'reality', 3);
  assert.equal(result.ok, true);
  assert.deepEqual(result.insights, { reality: 2, memetic: 4, antimeme: 3, entity: 2 });
  assert.deepEqual(original, { reality: 5, memetic: 4, antimeme: 3, entity: 2 });
});

test('cognitive and any payments consume deterministic pools without negatives', () => {
  const cognitive = spendInsights({ memetic: 1, antimeme: 3 }, 'cognitive', 4);
  assert.equal(cognitive.ok, true);
  assert.deepEqual(cognitive.insights, { reality: 0, memetic: 0, antimeme: 0, entity: 0 });
  const any = spendInsights({ reality: 1, memetic: 1, antimeme: 1, entity: 1 }, 'any', 3);
  assert.equal(any.ok, true);
  assert.deepEqual(any.insights, { reality: 0, memetic: 0, antimeme: 0, entity: 1 });
});

test('insufficient insight rejects payment without touching the source', () => {
  const source = { reality: 1, memetic: 2 };
  const result = spendInsights(source, 'any', 4);
  assert.equal(result.ok, false);
  assert.deepEqual(source, { reality: 1, memetic: 2 });
});

test('maintenance grants and insight eligibility are limited to once per cycle', () => {
  const first = claimMaintenanceReward({}, 4, 75);
  assert.equal(first.grant, 75);
  assert.equal(first.insightEligible, true);
  const duplicate = claimMaintenanceReward(first.record, 4, 75);
  assert.equal(duplicate.grant, 0);
  assert.equal(duplicate.insightEligible, false);
  const next = claimMaintenanceReward(duplicate.record, 5, 75);
  assert.equal(next.grant, 75);
});

test('manual cycle settlement rejects early and duplicate submissions', () => {
  const base = { cycle: 3, lastSettledCycle: 2, cycleElapsed: 12, cycleDuration: 35, gameOver: false };
  assert.equal(getCycleSettlementGuard(base, true).ok, false);
  assert.equal(getCycleSettlementGuard(base, false).ok, true);
  assert.equal(getCycleSettlementGuard({ ...base, cycleElapsed: 35 }, true).ok, true);
  assert.equal(getCycleSettlementGuard({ ...base, lastSettledCycle: 3, cycleElapsed: 35 }, true).ok, false);
  assert.equal(getCycleSettlementGuard({ ...base, cycleElapsed: 35, gameOver: true }, true).ok, false);
});

test('site upkeep breakdown scales by real staff, power load, and F2 discount without cycle tax', () => {
  const staff = [
    { kind: 'agent', state: 'idle' },
    { kind: 'engineer', state: 'idle' },
    { kind: 'dclass', state: 'idle' },
    { kind: 'dclass', state: 'dead' },
  ];
  const lowCycle = computeSiteUpkeep({ cycle: 1, anomalyCount: 1, staffCount: 3 });
  const highCycle = computeSiteUpkeep({ cycle: 25, anomalyCount: 1, staffCount: 3 });
  assert.equal(lowCycle, highCycle);

  const bd = computeSiteUpkeepBreakdown({
    staff,
    powerSummary: { totalLoad: 125 },
    occupiedCount: 2,
    generatorCount: 1,
    techMods: { upkeepDiscountMult: 0.85 },
  });
  // base 10 + cells 8 + staff (12+8+4=24) + power round(125*0.08)=10 + gen 4 = 56; 56*0.85 = 47.6 -> 48
  assert.equal(bd.staffTotal, 24);
  assert.equal(bd.powerMaintenance, 10);
  assert.equal(bd.subtotal, 56);
  assert.equal(bd.total, 48);
  assert.equal(bd.discountSaved, 8);
});

test('cell stipend reflects observation decryption, stability quality, and inactive states', () => {
  const baseCell = {
    anomaly: { anomalyData: { tier: 'ZAYIN', observation: 0, stability: 2, maxStability: 3, breached: false } },
  };
  assert.equal(computeCellStipendBreakdown(baseCell).total, 45);
  const fullCell = {
    anomaly: { anomalyData: { tier: 'ZAYIN', observation: 3, stability: 3, maxStability: 3, breached: false } },
  };
  // 45 * 1.45 * 1.2 = 78.3 -> 78
  assert.equal(computeCellStipendBreakdown(fullCell).total, 78);
  const lowStab = {
    anomaly: { anomalyData: { tier: 'ZAYIN', observation: 0, stability: 1, maxStability: 3, breached: false } },
  };
  // 45 * 0.75 = 33.75 -> 34
  assert.equal(computeCellStipendBreakdown(lowStab).total, 34);
  assert.equal(computeCellStipendBreakdown(fullCell, { operational: false }).total, 0);
  assert.equal(computeCellStipendBreakdown(fullCell, { cloaked: true }).total, 0);
});

test('consecutive deficits escalate from warning to ultimatum to mandatory takeover', () => {
  assert.equal(MAX_CONSECUTIVE_DEFICITS, 3);
  assert.deepEqual(evaluateDeficitOutcome(1), { stage: 'warning', gameOver: false, humeDelta: -0.10, stabilityHit: true });
  assert.deepEqual(evaluateDeficitOutcome(2, { hasActiveBreach: false }), { stage: 'ultimatum', gameOver: false, humeDelta: -0.12, stabilityHit: true });
  assert.equal(evaluateDeficitOutcome(2, { hasActiveBreach: true }).gameOver, true);
  assert.equal(evaluateDeficitOutcome(3, { hasActiveBreach: false }).gameOver, true);
});
