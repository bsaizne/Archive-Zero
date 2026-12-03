import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeRunSnapshot } from '../js/save-game.js';

function snapshot() {
  return {
    version: 9,
    cycle: 2,
    world: {
      tiles: Array.from({ length: 26 }, () => Array(42).fill(1)),
      cables: Array.from({ length: 26 }, () => Array(42).fill(0)),
      doors: [], cells: [], objects: [],
    },
    staff: [{ id: 'st-a', kind: 'agent', x: 2.5, y: 3.5, san: 100 }],
  };
}

test('valid run snapshot is normalized through a defensive clone', () => {
  const input = snapshot();
  const output = normalizeRunSnapshot(input);
  output.world.tiles[0][0] = 2;
  assert.equal(input.world.tiles[0][0], 1);
  assert.equal(output.staff[0].id, 'st-a');
});

test('invalid grid dimensions are rejected before restoration', () => {
  const input = snapshot();
  input.world.tiles[3] = [1, 2];
  assert.throws(() => normalizeRunSnapshot(input), /row width/);
});

test('invalid staff numbers and unsupported versions are rejected', () => {
  const input = snapshot();
  input.staff[0].x = Number.NaN;
  assert.throws(() => normalizeRunSnapshot(input), /staff position/);
  assert.throws(() => normalizeRunSnapshot({ ...snapshot(), version: 8 }), /version/);
});
