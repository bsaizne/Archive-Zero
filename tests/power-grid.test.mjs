import test from 'node:test';
import assert from 'node:assert/strict';

import { createInitialSiteWorld, recomputePowerGrid } from '../js/pa-world.js';
import { POWER_GENERATOR_CAPACITY, POWER_CAPACITOR_BONUS } from '../js/power-grid.js';

test('initial 56x36 power grid starts balanced under capacity with 1 generator and 1 capacitor', () => {
  const world = createInitialSiteWorld(null);
  const pwr = world.powerSummary;
  assert.ok(pwr);
  assert.equal(pwr.overloaded, false);
  assert.equal(pwr.totalCapacity, POWER_GENERATOR_CAPACITY + POWER_CAPACITOR_BONUS);
  assert.ok(pwr.totalLoad > 0 && pwr.totalLoad <= pwr.totalCapacity);
  const westRemote = world.doors.find((d) => d.tx === 5 && d.ty === 11);
  assert.equal(westRemote?.powered, true);
});

test('exceeding connected grid capacity trips overload and adding a capacitor restores power', () => {
  const world = createInitialSiteWorld(null);
  // Add an SRA (25 load) directly on the powered spine -> exceeds 145 capacity!
  world.objects.push({ id: 'obj-sra-extra', type: 'sra', tx: 16, ty: 11, hp: 120, maxHp: 120, damaged: false, powered: false });
  const tripped = recomputePowerGrid(world);
  assert.equal(tripped.overloaded, true);
  assert.ok(tripped.totalLoad > tripped.totalCapacity);
  const westRemote = world.doors.find((d) => d.tx === 5 && d.ty === 11);
  assert.equal(westRemote?.powered, false);
  assert.equal(westRemote?.overloaded, true);

  // Add a second capacitor next to generator cable at (10,5) -> +45 capacity restores grid!
  world.objects.push({ id: 'obj-cap-2', type: 'capacitor', tx: 10, ty: 5, hp: 110, maxHp: 110, damaged: false, powered: false });
  const restored = recomputePowerGrid(world);
  assert.equal(restored.overloaded, false);
  assert.equal(restored.totalCapacity, POWER_GENERATOR_CAPACITY + POWER_CAPACITOR_BONUS * 2);
  assert.equal(westRemote?.powered, true);
});

test('separate generator circuits compute load and overload independently', () => {
  const world = createInitialSiteWorld(null);
  // Build an isolated second generator in the south expansion without touching the north cable grid
  world.objects.push({ id: 'obj-gen-2', type: 'generator', tx: 10, ty: 28, hp: 180, maxHp: 180, damaged: false, powered: false });
  world.objects.push({ id: 'obj-lab-2', type: 'research_desk', tx: 11, ty: 28, hp: 100, maxHp: 100, damaged: false, powered: false });
  // Overload the north grid only
  world.objects.push({ id: 'obj-sra-trip', type: 'sra', tx: 16, ty: 11, hp: 120, maxHp: 120, damaged: false, powered: false });
  const summary = recomputePowerGrid(world);
  assert.equal(summary.networks.length, 2);
  assert.equal(summary.networks[0].overloaded, true);
  assert.equal(summary.networks[1].overloaded, false);
  const labDesk = world.objects.find((o) => o.id === 'obj-lab-2');
  assert.equal(labDesk?.powered, true);
});
