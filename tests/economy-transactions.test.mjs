import test from 'node:test';
import assert from 'node:assert/strict';
import { spendInsights, getCycleSettlementGuard, claimMaintenanceReward } from '../js/economy-transactions.js';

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
