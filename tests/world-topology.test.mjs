import test from 'node:test';
import assert from 'node:assert/strict';
import {
  GRID_W, GRID_H, SITE_ANCHORS, T_WALL, T_FLOOR,
  createInitialSiteWorld, findPath, findBlockingLockedDoors, tryZoneContainmentCell, getCellAt, getCellDoors,
  getDoorVisualState,
} from '../js/pa-world.js';
import { applyConstructionJob, validateConstructionJob } from '../js/construction.js';
import { evaluateContainment } from '../js/containment-rules.js';
import { ORIGINAL_ANOMALIES } from '../js/registries/original-anomalies-registry.js';

test('A* resolves a continuous path longer than the old 550-step budget', () => {
  const tiles = Array.from({ length: GRID_H }, () => new Uint8Array(GRID_W).fill(T_WALL));
  for (let x = 1; x < GRID_W; x += 2) {
    for (let y = 0; y < GRID_H; y += 1) tiles[y][x] = T_FLOOR;
    if (x + 2 < GRID_W) tiles[x % 4 === 1 ? GRID_H - 1 : 0][x + 1] = T_FLOOR;
  }
  const world = { tiles, doors: [], lockdown: false };
  const path = findPath(world, 1, 0, GRID_W - 1, GRID_H - 1);
  assert.ok(path, 'long path should be reachable');
  assert.ok(path.length > 550);
});

function lRoomWorld(broken = false) {
  const tiles = Array.from({ length: GRID_H }, () => new Uint8Array(GRID_W).fill(T_WALL));
  [[2,2],[3,2],[2,3],[2,4]].forEach(([x,y]) => { tiles[y][x] = T_FLOOR; });
  const doors = [
    { id:'d1',tx:1,ty:2,type:'std',mode:'auto',hp:90,broken,powered:true },
    { id:'d2',tx:3,ty:3,type:'std',mode:'auto',hp:90,broken:false,powered:true },
  ];
  return { tiles, doors, cells: [], objects: [], lockdown: false };
}

test('L-shaped zoning preserves exact tiles and every intact door', () => {
  const world = lRoomWorld();
  const result = tryZoneContainmentCell(world, 2, 2);
  assert.equal(result.ok, true);
  assert.equal(result.cell.tiles.length, 4);
  assert.equal(getCellDoors(world, result.cell).length, 2);
  assert.equal(getCellAt(world, 2, 3), result.cell);
  assert.equal(getCellAt(world, 3, 3), null);
  assert.equal(getCellAt(world, 3, 4), null);
});

test('broken doors cannot form a containment boundary', () => {
  const world = lRoomWorld(true);
  world.doors[1].broken = true;
  const result = tryZoneContainmentCell(world, 2, 2);
  assert.equal(result.ok, false);
});

test('isolation derives from actual room tile majority rather than one placement', () => {
  const world = createInitialSiteWorld(null);
  const cell = world.cells[0];
  const placements = [
    [6,14],[7,14],[8,14],[9,14],[10,14],
    [6,15],[7,15],[8,15],[9,15],[10,15],
  ];
  placements.forEach(([tx, ty], index) => {
    const result = applyConstructionJob(world, { tool:'isolation',tx,ty,label:'铅壁' });
    assert.equal(result.ok, true);
    if (index < 9) assert.equal(cell.isolated, false);
  });
  assert.equal(cell.isolated, true);
});

test('doors cannot overlap equipment and lock visuals follow actual blocking', () => {
  const world = createInitialSiteWorld(null);
  assert.equal(validateConstructionJob(world, { tool:'door_std',tx:9,ty:5 }).ok, false);
  const remote = { type:'remote',mode:'locked',powered:false,broken:false };
  assert.equal(getDoorVisualState(world, remote).locked, false);
  const blast = { type:'blast',mode:'open',powered:true,broken:false };
  world.lockdown = true;
  assert.equal(getDoorVisualState(world, blast).locked, false);
  blast.mode = 'auto';
  assert.equal(getDoorVisualState(world, blast).locked, true);
});

test('100x80 map pre-places south, west and east GoI raid airlocks with powered gates and valid A* routes', () => {
  const world = createInitialSiteWorld(null);
  assert.equal(GRID_W, 100);
  assert.equal(GRID_H, 80);
  assert.equal(world.width, GRID_W);
  assert.equal(world.height, GRID_H);
  assert.equal(SITE_ANCHORS.raidAirlocks.length, 3);
  for (const airlock of SITE_ANCHORS.raidAirlocks) {
    for (const [tx, ty] of airlock.doorTiles) {
      const door = world.doors.find((d) => d.tx === tx && d.ty === ty);
      assert.ok(door, `Missing airlock door at ${tx},${ty}`);
      if (door.type === 'remote') assert.equal(door.powered, true, `Airlock remote door at ${tx},${ty} should be powered`);
    }
    const spawn = airlock.spawns[0];
    const path = findPath(world, spawn.x, spawn.y, Math.floor(SITE_ANCHORS.spineCenter.x), Math.floor(SITE_ANCHORS.spineCenter.y), {
      actorKind: 'breach',
      allowBashDoors: true,
    });
    assert.ok(path && path.length > 0, `Raid airlock ${airlock.id} must have a valid A* route to central spine`);
  }
});

test('broken multi-door groups lose sealed containment effects', () => {
  const anomalyData = structuredClone(ORIGINAL_ANOMALIES.find((a) => a.sprite === 'reddocket'));
  const cell = { id:'R',x1:2,y1:2,x2:3,y2:3,doorTiles:[[1,2],[3,3]],tiles:[[2,2],[3,2],[2,3],[2,4]],sealed:true,lightOn:true,anomaly:{ anomalyData } };
  const world = lRoomWorld();
  world.cells = [cell];
  world.doors[1].broken = true;
  const evaluation = evaluateContainment(world, cell);
  assert.equal(evaluation.factors.some((factor) => factor.id === 'bureaucratic-sealed'), false);
  assert.equal(evaluation.factors.some((factor) => factor.id === 'bureaucratic-open'), true);
});

test('findBlockingLockedDoors locates locked doors and tempUnlockLeft unblocks staff while still blocking breaches', () => {
  const world = createInitialSiteWorld(null);
  world.lockdown = true;
  const blocked = findBlockingLockedDoors(world, 27.5, 5.5, 27.5, 28.2);
  assert.ok(blocked.length >= 1);
  assert.equal(findPath(world, 27.5, 5.5, 27.5, 28.2, { actorKind: 'staff' }), null);

  blocked.forEach((d) => { d.tempUnlockLeft = 10; });
  const staffPath = findPath(world, 27.5, 5.5, 27.5, 28.2, { actorKind: 'staff' });
  assert.ok(staffPath && staffPath.length > 0);
  const breachPath = findPath(world, 27.5, 5.5, 27.5, 28.2, { actorKind: 'breach' });
  assert.equal(breachPath, null);
});
