import test from 'node:test';
import assert from 'node:assert/strict';
import { createInitialSiteWorld, T_WALL, recomputePowerGrid } from '../js/pa-world.js';
import { isContainmentOperationalCached, getTopologyCacheStats, getTopologySignature } from '../js/topology-cache.js';

test('containment queries hit cache without changing results', () => {
  const world = createInitialSiteWorld(null);
  const cell = world.cells[0];
  const first = isContainmentOperationalCached(world, cell);
  const before = getTopologyCacheStats().hits;
  const second = isContainmentOperationalCached(world, cell);
  assert.equal(first, true);
  assert.equal(second, true);
  assert.equal(getTopologyCacheStats().hits, before + 1);
});

test('wall edits invalidate structural reachability cache', () => {
  const world = createInitialSiteWorld(null);
  const cell = world.cells[0];
  assert.equal(isContainmentOperationalCached(world, cell), true);
  for (let y = 0; y < world.tiles.length; y += 1) {
    for (let x = 0; x < world.tiles[y].length; x += 1) world.tiles[y][x] = T_WALL;
  }
  assert.notEqual(getTopologySignature(world), getTopologySignature(createInitialSiteWorld(null)));
  assert.equal(isContainmentOperationalCached(world, cell), false);
});

test('broken and repaired doors invalidate containment qualification', () => {
  const world = createInitialSiteWorld(null);
  const cell = world.cells[0];
  const door = world.doors.find((candidate) => candidate.tx === cell.doorX && candidate.ty === cell.doorY);
  assert.equal(isContainmentOperationalCached(world, cell), true);
  door.broken = true;
  door.hp = 0;
  assert.equal(isContainmentOperationalCached(world, cell), false);
  door.broken = false;
  door.hp = door.maxHp;
  assert.equal(isContainmentOperationalCached(world, cell), true);
});

test('remote power loss and recovery invalidate qualification', () => {
  const world = createInitialSiteWorld(null);
  const cell = world.cells[0];
  const door = world.doors.find((candidate) => candidate.tx === cell.doorX && candidate.ty === cell.doorY);
  door.type = 'remote';
  door.powered = true;
  assert.equal(isContainmentOperationalCached(world, cell), true);
  door.powered = false;
  assert.equal(isContainmentOperationalCached(world, cell), false);
  door.powered = true;
  recomputePowerGrid(world);
  assert.equal(isContainmentOperationalCached(world, cell), true);
});

test('cell tile and door group changes produce new signatures', () => {
  const world = createInitialSiteWorld(null);
  const cell = world.cells[0];
  const initial = getTopologySignature(world);
  cell.tiles = [[3,11],[4,11],[5,11]];
  assert.notEqual(getTopologySignature(world), initial);
  const changed = getTopologySignature(world);
  cell.doorTiles = [[10,12]];
  assert.notEqual(getTopologySignature(world), changed);
});
