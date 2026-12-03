import test from 'node:test';
import assert from 'node:assert/strict';
import { advanceFixedSteps, probabilityForRate } from '../js/simulation-clock.js';

test('fixed stepping produces the same simulation steps across render rates', () => {
  for (const fps of [30, 60, 120]) {
    let accumulator = 0, steps = 0;
    for (let frame = 0; frame < fps; frame += 1) {
      const result = advanceFixedSteps(accumulator, 1 / fps);
      accumulator = result.accumulator;
      steps += result.steps;
    }
    assert.equal(steps, 60, 'fps=' + fps);
    assert.ok(accumulator < 1 / 60);
  }
});

test('backlog cap explicitly drops whole overdue steps and preserves fraction', () => {
  const result = advanceFixedSteps(0, 2, { maxSteps: 15 });
  assert.equal(result.steps, 15);
  assert.equal(result.dropped, true);
  assert.ok(result.accumulator >= 0 && result.accumulator < 1 / 60);
});

test('probability is based on simulation rate rather than frame count', () => {
  const once = probabilityForRate(0.48, 0.5);
  const twice = 1 - Math.pow(1 - probabilityForRate(0.48, 0.25), 2);
  assert.ok(Math.abs(once - twice) < 1e-12);
});
