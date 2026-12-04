import test from 'node:test';
import assert from 'node:assert/strict';
import { matchAndExecuteRecipe, getTotalRecipeCount, diagnoseStudyAttempt, RECIPE_REGISTRY } from '../js/registries/recipes-registry.js';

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
  // #39 removed the sell-anomaly recipe, so each count drops by one.
  assert.equal(getTotalRecipeCount(), 15);
  assert.equal(getTotalRecipeCount('pa'), 11);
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

test('a high-risk anomaly can never be sold for cash (#39)', () => {
  // Talk on a WAW/ALEPH anomaly must not match, consume, or pay out — anomalies are never handed over.
  for (const tier of ['WAW', 'ALEPH']) {
    const card = anomaly({ tier });
    const api = apiMock();
    const verb = { kind: 'talk', slots: [{ card }] };
    assert.equal(matchAndExecuteRecipe(verb, api, { mode: 'pa' }), false, tier + ' must not be sellable');
    assert.deepEqual(api.calls.consumed, [], tier + ' must not be consumed');
    assert.equal(api.calls.funds, 0, tier + ' must not pay out');
  }
});

test('diagnoseStudyAttempt gives non-spoiler diagnostics without leaking recipe names', () => {
  const incomplete = diagnoseStudyAttempt([{ card: anomaly({ observation: 1 }) }], { mode: 'pa' });
  assert.equal(incomplete.code, 'incomplete_observation');
  assert.match(incomplete.message, /1\/3/);

  const already = diagnoseStudyAttempt([{ card: anomaly({ observation: 3, egoExtracted: true, sprite: 'gramophone' }) }], { mode: 'pa' });
  assert.equal(already.code, 'ego_already_extracted');

  const partner = diagnoseStudyAttempt([{ card: { kind: 'clue', name: '测试密文' } }], { mode: 'pa' });
  assert.equal(partner.code, 'needs_partner');

  const mismatch = diagnoseStudyAttempt([
    { card: anomaly({ observation: 3, egoExtracted: true, sprite: 'clockwork' }) },
    { card: { kind: 'personnel', name: '特工' } },
  ], { mode: 'pa' });
  assert.equal(mismatch.code, 'partial_resonance');

  const none = diagnoseStudyAttempt([{ card: { kind: 'personnel', name: '特工' } }], { mode: 'pa' });
  assert.equal(none.code, 'no_resonance');

  const forbidden = RECIPE_REGISTRY.map((r) => r.discoveryLabel);
  for (const res of [incomplete, already, partner, mismatch, none]) {
    for (const label of forbidden) {
      assert.equal(res.message.includes(label), false);
    }
  }
});
