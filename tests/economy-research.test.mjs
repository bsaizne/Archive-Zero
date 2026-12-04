import test from 'node:test';
import assert from 'node:assert/strict';
import { computeResearchYield, applyResearchYield } from '../js/economy-research.js';

function cell(over = {}) {
  return { id: 'B1-01', anomaly: { anomalyData: { name: 'x', tier: 'HE', observation: 3, breached: false, realm: 'reality', ...over } } };
}

test('a fully-decrypted anomaly in a manned lab yields funds', () => {
  const y = computeResearchYield(cell(), { manned: true, rng: () => 0.99 });
  assert.equal(y.active, true);
  assert.ok(y.funds > 0);
});

test('nothing yields unless fully decrypted (observation < 3)', () => {
  const y = computeResearchYield(cell({ observation: 2 }), { manned: true });
  assert.equal(y.active, false);
  assert.equal(y.funds, 0);
});

test('nothing yields without a manned research wing', () => {
  const y = computeResearchYield(cell(), { manned: false });
  assert.equal(y.active, false);
});

test('breached anomalies never yield', () => {
  const y = computeResearchYield(cell({ breached: true }), { manned: true });
  assert.equal(y.active, false);
});

test('protocol re-supply follows the domain and the drop roll', () => {
  const memetic = cell({ realm: 'trauma', metaTrait: 'memetic', sprite: 'mimic' });
  const yHit = computeResearchYield(memetic, { manned: true, rng: () => 0 });
  assert.ok(yHit.protocol === 'amnestics' || yHit.protocol === 'mnestics');
  const yMiss = computeResearchYield(memetic, { manned: true, rng: () => 0.999 });
  assert.equal(yMiss.protocol, null);
});

test('applyResearchYield credits funds and inventory', () => {
  const sink = { funds: 0, inventory: { amnestics: 0, mnestics: 0 } };
  const summary = applyResearchYield(cell({ tier: 'ALEPH' }), sink, { manned: true, rng: () => 0 });
  assert.ok(summary);
  assert.ok(sink.funds > 0);
  assert.equal(sink.inventory.amnestics + sink.inventory.mnestics, 1);
});

test('applyResearchYield returns null when inactive', () => {
  const sink = { funds: 0, inventory: { amnestics: 0, mnestics: 0 } };
  assert.equal(applyResearchYield(cell({ observation: 0 }), sink, { manned: true }), null);
  assert.equal(sink.funds, 0);
});
