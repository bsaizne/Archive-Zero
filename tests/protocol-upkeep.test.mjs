import test from 'node:test';
import assert from 'node:assert/strict';
import { createInitialSiteWorld } from '../js/pa-world.js';
import { getMissingProtocols } from '../js/containment-rules.js';
import { INITIAL_ANOMALIES } from '../js/data.js';

test('a freshly placed anomaly with its facility is fully maintained', () => {
  const w = createInitialSiteWorld(INITIAL_ANOMALIES[0]);
  const cell = w.cells.find((c) => c.anomaly);
  assert.deepEqual(getMissingProtocols(w, cell, { amnestics: 1, mnestics: 0 }), []);
});

test('stripping the covering facility reports the missing protocol', () => {
  const w = createInitialSiteWorld(INITIAL_ANOMALIES[0]);
  w.objects = w.objects.filter((o) => !['camera', 'security', 'sra', 'faraday'].includes(o.type));
  const cell = w.cells.find((c) => c.anomaly);
  const missing = getMissingProtocols(w, cell, { amnestics: 0, mnestics: 0 });
  assert.ok(missing.some((m) => m.id === 'mirror'), 'mirror should be reported missing');
});

test('every declared protocol is evaluated and labels are returned', () => {
  const w = createInitialSiteWorld(INITIAL_ANOMALIES[0]);
  w.objects = w.objects.filter((o) => !['camera', 'security', 'sra', 'faraday'].includes(o.type));
  const fake = { id: 'x', anomalyData: { protocols: ['sra', 'faraday', 'mirror', 'amnestics', 'mnestics'] } };
  const missing = getMissingProtocols(w, { anomaly: fake }, {});
  assert.deepEqual(missing.map((m) => m.id).sort(), ['amnestics', 'faraday', 'mirror', 'mnestics', 'sra']);
  for (const m of missing) assert.ok(typeof m.label === 'string' && m.label.length > 0);
});

test('stock-based protocols are satisfied by inventory', () => {
  const w = createInitialSiteWorld(INITIAL_ANOMALIES[0]);
  const fake = { id: 'x', anomalyData: { protocols: ['amnestics', 'mnestics'] } };
  assert.equal(getMissingProtocols(w, { anomaly: fake }, { amnestics: 1, mnestics: 1 }).length, 0);
  assert.equal(getMissingProtocols(w, { anomaly: fake }, { amnestics: 0, mnestics: 0 }).length, 2);
});

test('an anomaly with no required protocols is always maintained', () => {
  const w = createInitialSiteWorld(INITIAL_ANOMALIES[0]);
  const fake = { id: 'x', anomalyData: { protocols: [] } };
  assert.deepEqual(getMissingProtocols(w, { anomaly: fake }, {}), []);
});
