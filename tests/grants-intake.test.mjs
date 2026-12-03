import test from 'node:test';
import assert from 'node:assert/strict';

import { createInitialSiteWorld, recomputePowerGrid } from '../js/pa-world.js';
import { ALL_ANOMALIES } from '../js/registries/packs-registry.js';
import {
  createInitialGrantsState,
  acceptGrant,
  evaluateActiveGrants,
  selectIntakeAnomaly,
} from '../js/grants-intake.js';

test('grants enforce active cap, pay advance once, and auto-complete on architectural milestones', () => {
  let g = createInitialGrantsState();
  const r1 = acceptGrant(g, 'grant_power_expansion');
  assert.equal(r1.ok, true);
  assert.equal(r1.advance, 50);
  g = r1.grantsState;

  const r2 = acceptGrant(g, 'grant_defense_readiness');
  assert.equal(r2.ok, true);
  g = r2.grantsState;

  // 3rd simultaneous grant rejected
  const r3 = acceptGrant(g, 'grant_south_expansion');
  assert.equal(r3.ok, false);

  const world = createInitialSiteWorld(null);
  // Before adding 2nd capacitor or deploying to airlock, neither completes
  let ev = evaluateActiveGrants(g, {
    world,
    staff: [],
    powerSummary: world.powerSummary,
    deployment: {},
    goiState: { ciRaidsRepelled: 0 },
    isCellOperational: () => true,
  });
  assert.equal(ev.newlyCompleted.length, 0);

  // Add 2nd capacitor and deploy to south_airlock -> both complete!
  world.objects.push({ id: 'cap-2', type: 'capacitor', tx: 10, ty: 5, hp: 110, maxHp: 110, damaged: false, powered: true });
  recomputePowerGrid(world);
  ev = evaluateActiveGrants(ev.grantsState, {
    world,
    staff: [],
    powerSummary: world.powerSummary,
    deployment: { south_airlock: { agents: 1, mtf: 0 } },
    goiState: { ciRaidsRepelled: 0 },
    isCellOperational: () => true,
  });
  assert.equal(ev.newlyCompleted.length, 2);
  assert.equal(ev.grantsState.active.length, 0);
  assert.equal(ev.grantsState.completed.length, 2);

  // Completed grant cannot be re-accepted
  const dup = acceptGrant(ev.grantsState, 'grant_power_expansion');
  assert.equal(dup.ok, false);
});

test('voluntary intake gates high-risk tiers by cycle and returns signing bonus without mutating catalog', () => {
  const lockedHigh = selectIntakeAnomaly({
    tierId: 'high',
    cycle: 2,
    activeAnomalies: ALL_ANOMALIES,
    occupiedCodes: [],
  });
  assert.equal(lockedHigh.ok, false);

  const low = selectIntakeAnomaly({
    tierId: 'low',
    cycle: 1,
    activeAnomalies: ALL_ANOMALIES,
    occupiedCodes: [ALL_ANOMALIES[0].code],
    rng: () => 0.1,
  });
  assert.equal(low.ok, true);
  assert.equal(low.signingBonus, 35);
  assert.ok(['ZAYIN', 'TETH'].includes(low.anomaly.tier));

  const high = selectIntakeAnomaly({
    tierId: 'high',
    cycle: 4,
    activeAnomalies: ALL_ANOMALIES,
    occupiedCodes: [],
    rng: () => 0.2,
  });
  assert.equal(high.ok, true);
  assert.equal(high.signingBonus, 120);
  assert.ok(['WAW', 'ALEPH'].includes(high.anomaly.tier));
});
