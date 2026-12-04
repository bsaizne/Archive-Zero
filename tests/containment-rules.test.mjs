import test from 'node:test';
import assert from 'node:assert/strict';
import { createInitialSiteWorld } from '../js/pa-world.js';
import { evaluateContainment } from '../js/containment-rules.js';
import { INITIAL_ANOMALIES } from '../js/data.js';

test('damper and cryo_vent physical hardware modify containment pressure and neutralize embers-aurora runaway', () => {
  const world = createInitialSiteWorld(INITIAL_ANOMALIES[0]);
  const cellA = world.cells.find((c) => c.id === 'B1-01');
  const cellB = world.cells.find((c) => c.id === 'B1-02');
  const embersAnom = structuredClone(INITIAL_ANOMALIES.find((a) => a.weather === 'embers') || INITIAL_ANOMALIES[0]);
  const auroraAnom = structuredClone(INITIAL_ANOMALIES.find((a) => a.weather === 'aurora') || INITIAL_ANOMALIES[1]);
  embersAnom.weather = 'embers';
  auroraAnom.weather = 'aurora';

  cellA.anomaly = { id: 'a1', anomalyData: embersAnom };
  cellB.anomaly = { id: 'b1', anomalyData: auroraAnom };

  const baseline = evaluateContainment(world, cellB);
  assert.equal(baseline.factors.some((f) => f.id === 'embers-aurora-runaway'), true);
  assert.equal(baseline.cycleStabilityDelta, -1);
  assert.equal(baseline.environment.coveredByDamper, false);
  assert.equal(baseline.environment.coveredByCryo, false);

  world.objects.push(
    { id: 'obj-damper', type: 'damper', tx: cellB.x1 + 1, ty: cellB.y1 + 1, powered: true, damaged: false },
    { id: 'obj-cryo', type: 'cryo_vent', tx: cellB.x1 + 2, ty: cellB.y1 + 1, powered: true, damaged: false },
  );

  const mitigated = evaluateContainment(world, cellB);
  assert.equal(mitigated.environment.coveredByDamper, true);
  assert.equal(mitigated.environment.coveredByCryo, true);
  assert.equal(mitigated.cycleStabilityDelta, 0);
  assert.equal(mitigated.factors.some((f) => f.id === 'damper-calm-field'), true);
  assert.equal(mitigated.factors.some((f) => f.id === 'cryo-thermal-suppress'), true);
  assert.equal(mitigated.factors.some((f) => f.id === 'cryo-neutralize-runaway'), true);
  assert.ok(mitigated.pressureMult < baseline.pressureMult);
});
