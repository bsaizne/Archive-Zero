import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeRunSnapshot } from '../js/save-game.js';
import { GRID_W, GRID_H } from '../js/pa-world.js';

function snapshot() {
  return {
    version: 9,
    cycle: 2,
    world: {
      tiles: Array.from({ length: 36 }, () => Array(56).fill(1)),
      cables: Array.from({ length: 36 }, () => Array(56).fill(0)),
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

test('legacy 56x36 saves are padded into the current grid', () => {
  const out = normalizeRunSnapshot(snapshot());
  assert.equal(out.world.tiles.length, GRID_H);
  assert.equal(out.world.tiles[0].length, GRID_W);
  assert.equal(out.world.tiles[0][0], 1);
  assert.equal(out.world.tiles[0][GRID_W - 1], 0);
  assert.equal(out.world.tiles[GRID_H - 1][0], 0);
  assert.equal(out.world.cables.length, GRID_H);
  assert.equal(out.world.width, GRID_W);
  assert.equal(out.world.height, GRID_H);
});

test('legacy surface grids pad with open ground and malformed grids are still rejected', () => {
  const input = snapshot();
  input.surface = {
    floor: 'g0',
    tiles: Array.from({ length: 36 }, () => Array(56).fill(7)),
    doors: [], cells: [], objects: [],
  };
  const out = normalizeRunSnapshot(input);
  assert.equal(out.surface.tiles.length, GRID_H);
  assert.equal(out.surface.tiles[0].length, GRID_W);
  assert.equal(out.surface.tiles[GRID_H - 1][GRID_W - 1], 7);

  const bad = snapshot();
  bad.world.tiles = Array.from({ length: 30 }, () => Array(50).fill(1));
  bad.world.cables = Array.from({ length: 30 }, () => Array(50).fill(0));
  assert.throws(() => normalizeRunSnapshot(bad), /height/);
});

test('invalid grid dimensions are rejected before restoration', () => {
  const input = snapshot();
  input.world.tiles = Array.from({ length: GRID_H }, () => Array(GRID_W).fill(1));
  input.world.cables = Array.from({ length: GRID_H }, () => Array(GRID_W).fill(0));
  input.world.tiles[3] = [1, 2];
  assert.throws(() => normalizeRunSnapshot(input), /row width/);
});

test('invalid staff numbers and unsupported versions are rejected', () => {
  const input = snapshot();
  input.staff[0].x = Number.NaN;
  assert.throws(() => normalizeRunSnapshot(input), /staff position/);
  assert.throws(() => normalizeRunSnapshot({ ...snapshot(), version: 8 }), /version/);
});
