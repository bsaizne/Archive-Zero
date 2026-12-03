import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeMetaSnapshot } from '../js/save-game.js';

test('meta migration filters dormant content, invalid recipes and numbers', () => {
  const input = {
    discoveredAnomalies: ['A-1', 'DORMANT', 'A-1'],
    discoveredRecipes: ['known', 'legacy-only'],
    bestCycle: -4,
    totalBreachesSuppressed: 'not-a-number',
  };
  const result = normalizeMetaSnapshot(input, {
    allowedAnomalies: ['A-1', 'A-2'],
    allowedRecipes: ['known'],
    defaultAnomaly: 'A-1',
  });
  assert.deepEqual(result, {
    discoveredAnomalies: ['A-1'],
    discoveredRecipes: ['known'],
    bestCycle: 1,
    totalBreachesSuppressed: 0,
  });
  assert.deepEqual(input.discoveredAnomalies, ['A-1', 'DORMANT', 'A-1']);
});

test('empty meta receives only the active default anomaly', () => {
  const result = normalizeMetaSnapshot(null, { allowedAnomalies: ['A-1'], allowedRecipes: [], defaultAnomaly: 'A-1' });
  assert.deepEqual(result.discoveredAnomalies, ['A-1']);
});
