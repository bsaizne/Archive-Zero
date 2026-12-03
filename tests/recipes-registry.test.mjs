import test from 'node:test';
import assert from 'node:assert/strict';
import { matchAndExecuteRecipe, getTotalRecipeCount } from '../js/registries/recipes-registry.js';

function apiMock() {
  const calls = { spawned: [], funds: 0, consumed: [], discoveries: [] };
  return {
    calls,
    spawn(spec) { calls.spawned.push(spec); return spec; },
    addFunds(amount) { calls.funds += amount; },
    addInsight() {},
    spawnMtf() {},
    consumeTarget(target) { calls.consumed.push(target); },
    recordDiscovery(id) { calls.discoveries.push(id); },
    log() {},
  };
}
const anomaly = (overrides = {}) => ({
  id: 'cell-a', kind: 'anomaly', tier: 'WAW', name: '测试异常',
  anomalyData: { observation: 3, ego: '测试武装', sprite: 'clockwork', ...overrides },
  ...overrides,
});

test('active mode count excludes unsupported legacy-only recipes', () => {
  assert.equal(getTotalRecipeCount(), 16);
  assert.equal(getTotalRecipeCount('pa'), 12);
});

test('PA rejects mega-anchor output instead of silently deleting it', () => {
  const api = apiMock();
  const matched = matchAndExecuteRecipe({ kind: 'study', slots: [{ card: anomaly() }, { card: { kind: 'protocol', protoId: 'sra' } }] }, api, { mode: 'pa' });
  assert.equal(matched, false);
  assert.equal(api.calls.spawned.length, 0);
});

test('E.G.O extraction is one-shot per anomaly', () => {
  const card = anomaly();
  const api = apiMock();
  const verb = { kind: 'study', slots: [{ card }, { card: null }] };
  assert.equal(matchAndExecuteRecipe(verb, api, { mode: 'pa' }), true);
  assert.equal(card.anomalyData.egoExtracted, true);
  assert.equal(matchAndExecuteRecipe(verb, api, { mode: 'pa' }), false);
  assert.equal(api.calls.spawned.filter((spec) => spec.kind === 'ego').length, 1);
});

test('high-risk sale consumes the exact target before rewarding once', () => {
  const card = anomaly();
  const api = apiMock();
  const verb = { kind: 'talk', slots: [{ card }] };
  assert.equal(matchAndExecuteRecipe(verb, api, { mode: 'pa' }), true);
  assert.deepEqual(api.calls.consumed, [card]);
  assert.equal(api.calls.funds, 240);
});
