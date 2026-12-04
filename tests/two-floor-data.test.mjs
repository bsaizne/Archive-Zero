import test from 'node:test';
import assert from 'node:assert/strict';
import {
  GRID_W, GRID_H, TILE_SIZE, SITE_ANCHORS, T_WALL, T_FLOOR, T_GROUND, T_ROAD, T_UTILITY,
  DCLASS_BLOCK, DCLASS_CELLS, isDclassBlockTile,
  T_BEDROCK, T_CELL_FLOOR, T_ISOLATION, T_MEDICAL, T_PAVING, T_DIRT, T_WATER,
  createInitialSiteWorld, findPath,
} from '../js/pa-world.js';
import { createInitialSurfaceWorld, serializeSurface, deserializeSurface, getSurfaceGate } from '../js/pa-surface.js';
import { resolveConvoyRun, findSurfaceFeature, isTileInsideFeature, featureCenterTile, SURFACE_EXPOSURE, CONVOY_INTERVAL } from '../js/surface-rules.js';
import { DEFAULT_FLOOR, FLOOR_B1, FLOOR_G0, FLOOR_IDS, isFloorId, ensureEntityFloor, isOnFloor, nextFloorId } from '../js/floors.js';
import { drawTilesAndWalls, drawHoverGhost, drawMaterialTile, paintStaticTile, markDirtyAround, isSurfaceWorld } from '../js/pa-renderer.js';
import { isDclass, escortNeedFor, pickEscorts, nextFreeCellIndex } from '../js/dclass-rules.js';
import { validateConstructionJob } from '../js/construction.js';
import { normalizeRunSnapshot } from '../js/save-game.js';

function openGrid() {
  return Array.from({ length: GRID_H }, () => new Uint8Array(GRID_W).fill(T_FLOOR));
}

function snapshot() {
  return {
    version: 9,
    cycle: 2,
    world: {
      tiles: Array.from({ length: GRID_H }, () => Array(GRID_W).fill(1)),
      cables: Array.from({ length: GRID_H }, () => Array(GRID_W).fill(0)),
      doors: [], cells: [], objects: [],
    },
    staff: [{ id: 'st-a', kind: 'agent', x: 2.5, y: 3.5, san: 100 }],
    breaches: [{ id: 'br-a', x: 4.5, y: 5.5 }],
    raiders: [{ id: 'ra-a', role: 'assault', x: 6.5, y: 7.5, hp: 40, maxHp: 60 }],
    transfer: { id: 'tr-a', path: [], anomaly: { id: 'an-a', x: 27.5, y: 28.2 } },
    deferredAnomaly: { anomaly: { code: 'X' }, transfer: { anomaly: { id: 'an-b', x: 1.5, y: 1.5 } } },
  };
}

test('floor helpers accept only b1 and g0', () => {
  assert.deepEqual(FLOOR_IDS, ['b1', 'g0']);
  assert.equal(DEFAULT_FLOOR, FLOOR_B1);
  assert.equal(isFloorId('g0'), true);
  assert.equal(isFloorId('B1'), false);
  assert.equal(isFloorId(undefined), false);
  const entity = { id: 'x' };
  assert.equal(ensureEntityFloor(entity).floor, DEFAULT_FLOOR);
  assert.equal(ensureEntityFloor({ floor: FLOOR_G0 }).floor, FLOOR_G0);
  assert.equal(ensureEntityFloor({ floor: 'attic' }).floor, DEFAULT_FLOOR);
  assert.equal(ensureEntityFloor(null), null);
});

test('the surface factory builds a pre-placed, non-buildable G0 floor', () => {
  const surface = createInitialSurfaceWorld();
  assert.equal(surface.floor, FLOOR_G0);
  assert.equal(surface.buildable, false);
  assert.equal(surface.width, GRID_W);
  assert.equal(surface.height, GRID_H);
  assert.equal(surface.tiles.length, GRID_H);
  assert.ok(surface.tiles.every((row) => row.length === GRID_W));
  assert.equal(surface.tiles[0][0], T_GROUND);
  assert.deepEqual([surface.cells, surface.rooms], [[], []]);
  assert.equal(surface.portals.length, 1);
  assert.equal(surface.portals[0].floor, FLOOR_G0);
});

test('the main shaft is pre-placed on both floors and lands on walkable tiles', () => {
  const world = createInitialSiteWorld(null);
  const surface = createInitialSurfaceWorld();
  assert.equal(world.portals.length, 1);
  const down = world.portals[0];
  const up = surface.portals[0];
  assert.equal(down.floor, FLOOR_B1);
  assert.equal(down.toFloor, FLOOR_G0);
  assert.equal(up.floor, FLOOR_G0);
  assert.equal(up.toFloor, FLOOR_B1);
  assert.deepEqual([down.tx, down.ty, down.toTx, down.toTy], [up.toTx, up.toTy, up.tx, up.ty]);
  assert.equal(world.tiles[down.ty][down.tx], T_FLOOR);
  assert.equal(surface.tiles[up.ty][up.tx], T_FLOOR); // the landing sits inside the headhouse
  assert.equal(world.doors.some((door) => door.tx === down.tx && door.ty === down.ty), false);
  assert.equal(world.objects.some((object) => object.tx === down.tx && object.ty === down.ty), false);
});

test('a route between B1 and the surface goes through the shaft in both directions', () => {
  const world = createInitialSiteWorld(null);
  const surface = createInitialSurfaceWorld();
  const floors = { b1: world, g0: surface };
  const portals = [...world.portals, ...surface.portals];
  const down = findPath(world, 24.5, 5.5, 60.5, 40.5, { actorKind: 'staff', portalContext: { floors, startFloor: 'b1', goalFloor: 'g0', portals } });
  assert.ok(down);
  const downHops = down.filter((step) => step.viaPortal);
  assert.equal(downHops.length, 1);
  assert.equal(downHops[0].floor, 'g0');
  assert.deepEqual([down[down.length - 1].tx, down[down.length - 1].ty, down[down.length - 1].floor], [60, 40, 'g0']);

  const up = findPath(surface, 60.5, 40.5, 24.5, 5.5, { actorKind: 'staff', portalContext: { floors, startFloor: 'g0', goalFloor: 'b1', portals } });
  assert.ok(up);
  assert.equal(up.filter((step) => step.viaPortal).length, 1);
  assert.deepEqual([up[up.length - 1].tx, up[up.length - 1].ty, up[up.length - 1].floor], [24, 5, 'b1']);
});

test('the surface pre-places the headhouse, roads, gates, motor pool, helipad and evacuation point', () => {
  const surface = createInitialSurfaceWorld();
  assert.equal(surface.features.length, 7);
  for (const feature of surface.features) {
    assert.ok(feature.x >= 0 && feature.y >= 0 && feature.x + feature.w <= GRID_W && feature.y + feature.h <= GRID_H, feature.id);
  }
  assert.equal(surface.tiles[20][28], T_FLOOR);
  assert.equal(surface.tiles[14][22], T_WALL);
  assert.equal(surface.tiles[15][23], T_FLOOR);
  assert.equal(surface.tiles[60][28], T_ROAD);
  assert.equal(surface.tiles[41][50], T_ROAD);
  assert.equal(surface.tiles[47][68], T_PAVING);
  assert.equal(surface.tiles[13][81], T_PAVING);
  assert.equal(surface.tiles[54][12], T_DIRT);
  assert.equal(surface.tiles[63][43], T_WATER);
  assert.ok(surface.decor.some((item) => item.kind === 'tree'));
  assert.ok(surface.decor.every((item) => item.tx >= 0 && item.ty >= 0 && item.tx < GRID_W && item.ty < GRID_H));
  assert.ok(surface.doors.some((door) => door.tx === 28 && door.ty === 26));
  assert.ok(surface.doors.some((door) => door.tx === 14 && door.ty === 43));
  assert.ok(surface.objects.some((object) => object.type === 'camera'));
  assert.ok(surface.objects.every((object) => object.powered === true));
});

test('convoy runs every third cycle and is ambushed by anything hostile on the surface', () => {
  assert.equal(resolveConvoyRun({ cycle: 2, nextCycle: 3, surfaceThreat: false }), null);
  const run = resolveConvoyRun({ cycle: 3, nextCycle: 3, surfaceThreat: false });
  assert.equal(run.delivered, true);
  assert.equal(run.supply, 60 + 18);
  assert.equal(run.amnestics, 1);
  assert.equal(run.nextCycle, 3 + CONVOY_INTERVAL);
  const ambushed = resolveConvoyRun({ cycle: 6, nextCycle: 6, surfaceThreat: true });
  assert.equal(ambushed.delivered, false);
  assert.equal(ambushed.supply, 0);
  assert.equal(ambushed.amnestics, 0);
  assert.equal(ambushed.nextCycle, 9);
  assert.deepEqual(SURFACE_EXPOSURE, { humeLoss: 0.08, fundsLoss: 35 });
});

test('surface zone helpers and the raid gates line up with the layout', () => {
  const surface = createInitialSurfaceWorld();
  const evac = findSurfaceFeature(surface, 'evac');
  assert.ok(evac);
  assert.equal(isTileInsideFeature(evac, evac.x, evac.y), true);
  assert.equal(isTileInsideFeature(evac, evac.x + evac.w, evac.y), false);
  const center = featureCenterTile(evac);
  assert.equal(isTileInsideFeature(evac, center.tx, center.ty), true);
  assert.equal(findSurfaceFeature(surface, 'nope'), null);
  for (const id of ['south', 'west', 'east']) {
    const gate = getSurfaceGate(id);
    assert.equal(gate.id, id);
    const tx = Math.floor(gate.x);
    const ty = Math.floor(gate.y);
    assert.ok(tx >= 0 && ty >= 0 && tx < GRID_W && ty < GRID_H);
    assert.equal(surface.tiles[ty][tx], T_ROAD);
  }
  assert.equal(getSurfaceGate('unknown').id, 'south');
});

test('the shaft landing reaches the helipad and the evacuation point on the surface', () => {
  const surface = createInitialSurfaceWorld();
  const toHelipad = findPath(surface, 28.5, 20.5, 68.5, 47.5, { actorKind: 'staff' });
  assert.ok(toHelipad && toHelipad.length > 0);
  const toEvac = findPath(surface, 28.5, 20.5, 81.5, 13.5, { actorKind: 'staff' });
  assert.ok(toEvac && toEvac.length > 0);
});

test('the pond blocks movement while the lawn stays walkable', () => {
  const surface = createInitialSurfaceWorld();
  const detour = findPath(surface, 38.5, 63.5, 48.5, 63.5, { actorKind: 'staff' });
  assert.ok(detour && detour.length > 10, 'a route across the pond has to walk around it');
  assert.equal(detour.some((step) => surface.tiles[step.ty][step.tx] === T_WATER), false);
  const lawn = findPath(surface, 10.5, 8.5, 12.5, 9.5, { actorKind: 'staff' });
  assert.ok(lawn && lawn.length > 0);
});

test('the D-class cell block is pre-placed, reachable and protected', () => {
  const world = createInitialSiteWorld(null);
  assert.equal(DCLASS_CELLS.length, 5);
  assert.equal(world.tiles[DCLASS_BLOCK.y1][DCLASS_BLOCK.x1], T_WALL);
  for (const cell of DCLASS_CELLS) {
    assert.equal(world.tiles[cell.ty][cell.tx], T_FLOOR);
    const path = findPath(world, 24.5, 5.5, cell.tx + 0.5, cell.ty + 0.5, { actorKind: 'staff' });
    assert.ok(path && path.length > 0, 'cell ' + cell.index + ' must be reachable from the command hall');
  }
  assert.ok(world.doors.some((door) => door.tx === 27 && door.ty === 31));
  assert.ok(world.doors.some((door) => door.tx === 20 && door.ty === 34));
  assert.equal(isDclassBlockTile(19, 31), true);
  assert.equal(isDclassBlockTile(18, 31), false);
  assert.equal(validateConstructionJob(world, { tool: 'demolish', tx: 19, ty: 31 }).ok, false);
  assert.equal(validateConstructionJob(world, { tool: 'wall', tx: 10, ty: 30 }).ok, true);
});

test('D-class escort rules follow the SCP documents', () => {
  assert.equal(isDclass({ kind: 'dclass' }), true);
  assert.equal(isDclass({ kind: 'agent' }), false);
  assert.equal(isDclass(null), false);
  assert.equal(escortNeedFor('normal'), 2);
  assert.equal(escortNeedFor('special'), 3);
  const staff = [
    { id: 'a', kind: 'agent', x: 10, y: 10, state: 'idle' },
    { id: 'b', kind: 'mtf', x: 12, y: 10, state: 'idle' },
    { id: 'c', kind: 'agent', x: 30, y: 10, state: 'idle' },
    { id: 'd', kind: 'engineer', x: 11, y: 10, state: 'idle' },
    { id: 'e', kind: 'agent', x: 11, y: 10, state: 'idle', escortTargetId: 'x' },
    { id: 'f', kind: 'dclass', x: 11, y: 10, state: 'confined' },
    { id: 'g', kind: 'agent', x: 11, y: 10, state: 'dead' },
  ];
  assert.deepEqual(pickEscorts(staff, 2, { x: 11, y: 10 }).map((member) => member.id), ['a', 'b']);
  assert.equal(pickEscorts(staff, 5, null).length, 3);
  assert.equal(pickEscorts(staff, 0, null).length, 0);
  assert.equal(nextFreeCellIndex(DCLASS_CELLS, [{ kind: 'dclass', cellIndex: 0 }, { kind: 'dclass', cellIndex: 1 }]), 2);
  assert.equal(nextFreeCellIndex(DCLASS_CELLS, DCLASS_CELLS.map((cell) => ({ kind: 'dclass', cellIndex: cell.index }))), -1);
});

test('surface serialization round-trips through JSON', () => {
  const surface = createInitialSurfaceWorld();
  surface.tiles[3][4] = T_WALL;
  const round = deserializeSurface(JSON.parse(JSON.stringify(serializeSurface(surface))));
  assert.ok(round.tiles[0] instanceof Uint8Array);
  assert.equal(round.tiles[3][4], T_WALL);
  assert.equal(round.tiles[0][0], T_GROUND);
  assert.equal(round.floor, FLOOR_G0);
  assert.equal(round.buildable, false);
  assert.equal(round.features.length, 7);
  assert.equal(round.decor.length, createInitialSurfaceWorld().decor.length);
  const legacy = deserializeSurface({ tiles: Array.from({ length: GRID_H }, () => Array(GRID_W).fill(T_GROUND)) });
  assert.equal(legacy.features.length, 7);
  assert.ok(legacy.decor.length > 0);
  assert.throws(() => deserializeSurface({ tiles: [[1, 2]] }), /surface/);
});

test('findPath without a portal context keeps its single-floor behaviour', () => {
  const world = { tiles: openGrid(), doors: [], lockdown: false };
  const legacy = findPath(world, 1, 1, 5, 1);
  assert.equal(legacy.length, 4);
  assert.deepEqual(findPath(world, 1, 1, 5, 1, { portalContext: null }), legacy);
  assert.deepEqual(findPath(world, 1, 1, 5, 1, { actorKind: 'staff', portals: [] }), legacy);
  assert.ok(legacy.every((step) => !('floor' in step) && !('viaPortal' in step)));

  const site = createInitialSiteWorld(null);
  const route = findPath(site, SITE_ANCHORS.entranceSpawn.x, SITE_ANCHORS.entranceSpawn.y, SITE_ANCHORS.commandCenter.x, SITE_ANCHORS.commandCenter.y, { actorKind: 'staff' });
  assert.ok(route && route.length > 0);
  assert.ok(route.every((step) => !('floor' in step)));
});

test('a portal hop crosses a sealed wall and marks the landing step', () => {
  const b1 = openGrid();
  for (let y = 0; y < GRID_H; y += 1) b1[y][10] = T_WALL;
  const floors = { b1: { tiles: b1, doors: [] }, g0: { tiles: openGrid(), doors: [] } };
  assert.equal(findPath(floors.b1, 2, 2, 20, 2), null);
  const path = findPath(floors.b1, 2, 2, 20, 2, {
    portalContext: { floors, startFloor: 'b1', goalFloor: 'b1', portals: [{ floor: 'b1', tx: 5, ty: 2, toFloor: 'b1', toTx: 15, toTy: 2 }] },
  });
  assert.ok(path);
  assert.equal(path.filter((step) => step.viaPortal).length, 1);
  assert.deepEqual(path.find((step) => step.viaPortal), { tx: 15, ty: 2, floor: 'b1', viaPortal: true });
  assert.deepEqual(path[path.length - 1], { tx: 20, ty: 2, floor: 'b1' });
});

test('a cross-floor goal needs a portal and every step carries its floor', () => {
  const b1 = openGrid();
  for (let y = 0; y < GRID_H; y += 1) b1[y][10] = T_WALL;
  const floors = { b1: { tiles: b1, doors: [] }, g0: { tiles: openGrid(), doors: [] } };
  const portal = [{ floor: 'b1', tx: 4, ty: 2, toFloor: 'g0', toTx: 4, toTy: 2 }];
  const path = findPath(floors.b1, 2, 2, 8, 2, { portalContext: { floors, startFloor: 'b1', goalFloor: 'g0', portals: portal } });
  assert.ok(path);
  assert.equal(path.filter((step) => step.viaPortal).length, 1);
  assert.deepEqual(path[path.length - 1], { tx: 8, ty: 2, floor: 'g0' });
  assert.ok(path.some((step) => step.floor === 'b1'));
  assert.equal(findPath(floors.b1, 2, 2, 8, 2, { portalContext: { floors, startFloor: 'b1', goalFloor: 'g0', portals: [] } }), null);
  assert.deepEqual(
    findPath(floors.b1, 2, 2, 6, 2, { portalContext: { floors: {}, startFloor: 'b1' } }),
    findPath(floors.b1, 2, 2, 6, 2),
  );
});

test('a portal that lands on rock is ignored', () => {
  const g0 = openGrid();
  g0[2][4] = T_WALL;
  const floors = { b1: { tiles: openGrid(), doors: [] }, g0: { tiles: g0, doors: [] } };
  const path = findPath(floors.b1, 2, 2, 8, 2, {
    portalContext: { floors, startFloor: 'b1', goalFloor: 'g0', portals: [{ floor: 'b1', tx: 4, ty: 2, toFloor: 'g0', toTx: 4, toTy: 2 }] },
  });
  assert.equal(path, null);
});

test('v9 saves without floors migrate every mover to B1', () => {
  const out = normalizeRunSnapshot(snapshot());
  assert.equal(out.staff[0].floor, DEFAULT_FLOOR);
  assert.equal(out.breaches[0].floor, DEFAULT_FLOOR);
  assert.equal(out.raiders[0].floor, DEFAULT_FLOOR);
  assert.equal(out.transfer.floor, DEFAULT_FLOOR);
  assert.equal(out.transfer.anomaly.floor, DEFAULT_FLOOR);
  assert.equal(out.deferredAnomaly.transfer.anomaly.floor, DEFAULT_FLOOR);
  assert.equal('surface' in out, false);
});

test('world portals are validated like surface portals', () => {
  const input = snapshot();
  input.world.portals = [{ id: 'shaft-main-down', floor: 'b1', tx: 28, ty: 20, toFloor: 'g0', toTx: 28, toTy: 20 }];
  assert.equal(normalizeRunSnapshot(input).world.portals.length, 1);
  input.world.portals[0].toFloor = 'roof';
  assert.throws(() => normalizeRunSnapshot(input), /world portal floor/);
});

test('explicit floors survive and unknown floors are rejected', () => {
  const input = snapshot();
  input.staff[0].floor = FLOOR_G0;
  assert.equal(normalizeRunSnapshot(input).staff[0].floor, FLOOR_G0);
  input.raiders[0].floor = 'attic';
  assert.throws(() => normalizeRunSnapshot(input), /raider floor/);
});

test('a saved surface is validated like the world', () => {
  const input = snapshot();
  input.surface = serializeSurface(createInitialSurfaceWorld());
  input.surface.portals = [{ id: 'shaft-1', floor: 'g0', tx: 27, ty: 28, toFloor: 'b1', toTx: 27, toTy: 28 }];
  const out = normalizeRunSnapshot(input);
  assert.equal(out.surface.floor, FLOOR_G0);
  assert.equal(out.surface.portals.length, 1);

  const badGrid = snapshot();
  badGrid.surface = serializeSurface(createInitialSurfaceWorld());
  badGrid.surface.tiles[2] = [1, 2];
  assert.throws(() => normalizeRunSnapshot(badGrid), /row width/);

  const wrongFloor = snapshot();
  wrongFloor.surface = { ...serializeSurface(createInitialSurfaceWorld()), floor: FLOOR_B1 };
  assert.throws(() => normalizeRunSnapshot(wrongFloor), /surface floor/);

  const badDecor = snapshot();
  badDecor.surface = serializeSurface(createInitialSurfaceWorld());
  badDecor.surface.decor = [{ kind: 'tree', tx: 140, ty: 4 }];
  assert.throws(() => normalizeRunSnapshot(badDecor), /decor/);

  const badPortal = snapshot();
  badPortal.surface = serializeSurface(createInitialSurfaceWorld());
  badPortal.surface.portals = [{ id: 'shaft-1', floor: 'g0', tx: 27, ty: 28, toFloor: 'roof', toTx: 27, toTy: 28 }];
  assert.throws(() => normalizeRunSnapshot(badPortal), /portal floor/);
});

test('floor membership and the toggle helper', () => {
  assert.equal(isOnFloor({ floor: 'b1' }, FLOOR_B1), true);
  assert.equal(isOnFloor({ floor: 'g0' }, FLOOR_B1), false);
  assert.equal(isOnFloor({}, FLOOR_B1), true);
  assert.equal(isOnFloor({ floor: 'attic' }, FLOOR_B1), true);
  assert.equal(isOnFloor(null, FLOOR_G0), false);
  assert.equal(nextFloorId(FLOOR_B1), FLOOR_G0);
  assert.equal(nextFloorId(FLOOR_G0), FLOOR_B1);
  assert.equal(nextFloorId('attic'), FLOOR_G0);
});

function stubContext() {
  const gradient = { addColorStop() {} };
  const calls = { fillRect: 0, fillText: 0, strokeRect: 0 };
  const ctx = {
    fillStyle: '', strokeStyle: '', lineWidth: 1, font: '', textAlign: '', textBaseline: '', lineCap: '', lineJoin: '', globalAlpha: 1,
    fillRect() { calls.fillRect += 1; },
    strokeRect() { calls.strokeRect += 1; },
    fillText() { calls.fillText += 1; },
    measureText(text) { return { width: String(text).length * 6 }; },
    createLinearGradient() { return gradient; },
    createRadialGradient() { return gradient; },
    save() {}, restore() {}, beginPath() {}, closePath() {}, moveTo() {}, lineTo() {},
    stroke() {}, fill() {}, arc() {}, rect() {}, clip() {}, setLineDash() {}, quadraticCurveTo() {},
    translate() {}, scale() {}, rotate() {}, clearRect() {}, drawImage() {},
  };
  return { ctx, calls };
}

function recordingContext() {
  const gradient = { addColorStop() {} };
  const log = { rects: [], texts: [] };
  const ctx = {
    fillStyle: '', strokeStyle: '', lineWidth: 1, font: '', textAlign: 'left', textBaseline: 'top', lineCap: '', lineJoin: '', globalAlpha: 1,
    fillRect(x, y, w, h) { log.rects.push({ x, y, w, h, fill: this.fillStyle }); },
    strokeRect() {},
    fillText(text, x, y) { log.texts.push({ text, x, y, baseline: this.textBaseline, align: this.textAlign }); },
    measureText(text) { return { width: String(text).length * 7 }; },
    createLinearGradient() { return gradient; },
    createRadialGradient() { return gradient; },
    save() {}, restore() {}, beginPath() {}, closePath() {}, moveTo() {}, lineTo() {},
    stroke() {}, fill() {}, arc() {}, rect() {}, clip() {}, setLineDash() {}, quadraticCurveTo() {},
    translate() {}, scale() {}, rotate() {}, clearRect() {}, drawImage() {},
  };
  return { ctx, log };
}

test('the door hover card keeps its label inside the card even when a stale baseline leaks in', () => {
  const world = createInitialSiteWorld(null);
  const door = world.doors.find((candidate) => candidate.type === 'blast');
  const { ctx, log } = recordingContext();
  ctx.textBaseline = 'top'; // what the containment-cell stencil pass used to leave behind
  drawHoverGhost(ctx, { tx: door.tx, ty: door.ty }, 'select', null, 1, world);
  const card = log.rects.find((rect) => rect.h === 17);
  const label = log.texts[log.texts.length - 1];
  assert.ok(card, 'the hover card should be drawn');
  assert.equal(label.baseline, 'alphabetic');
  assert.ok(label.y > card.y && label.y < card.y + card.h, 'the label baseline must sit inside the card');
  assert.ok(label.x >= card.x && label.x <= card.x + card.w, 'the label must be centred inside the card');
});

test('every base material paints its tile and varies its tone', () => {
  const uniform = (type) => Array.from({ length: GRID_H }, () => new Uint8Array(GRID_W).fill(type));
  for (const type of [T_BEDROCK, T_FLOOR, T_CELL_FLOOR, T_ISOLATION, T_UTILITY, T_MEDICAL, T_GROUND, T_DIRT, T_PAVING, T_ROAD, T_WATER]) {
    const { ctx, log } = recordingContext();
    drawMaterialTile(ctx, uniform(type), 3, 4, TILE_SIZE);
    assert.ok(log.rects.length >= 1, 'material ' + type + ' should paint');
    assert.equal(log.rects[0].w, TILE_SIZE);
  }
  const wall = recordingContext();
  drawMaterialTile(wall.ctx, uniform(T_WALL), 1, 1, TILE_SIZE);
  assert.equal(wall.log.rects.length, 0, 'walls are left to the wall pass');

  const tones = new Set();
  for (let x = 0; x < 8; x += 1) {
    const { ctx, log } = recordingContext();
    drawMaterialTile(ctx, uniform(T_FLOOR), x, x * 3, TILE_SIZE);
    tones.add(log.rects[0].fill);
  }
  assert.ok(tones.size > 1, 'a large floor must not be one flat tone');
});

test('a static tile repaint covers its whole cell, so partial repaints are safe', () => {
  const tiles = Array.from({ length: GRID_H }, () => new Uint8Array(GRID_W).fill(T_FLOOR));
  tiles[5][5] = T_WALL;
  for (const [x, y] of [[5, 5], [5, 6], [4, 4], [10, 10]]) {
    const { ctx, log } = recordingContext();
    paintStaticTile(ctx, tiles, x, y, TILE_SIZE);
    assert.ok(log.rects.length >= 1);
    assert.deepEqual([log.rects[0].x, log.rects[0].y, log.rects[0].w, log.rects[0].h], [x * TILE_SIZE, y * TILE_SIZE, TILE_SIZE, TILE_SIZE]);
  }
  const shadow = recordingContext();
  paintStaticTile(shadow.ctx, tiles, 5, 6, TILE_SIZE);
  assert.ok(shadow.log.rects.some((rect) => rect.h === 9), 'the wall above casts a shadow into the tile below');
});

test('a changed tile marks a two-tile neighbourhood for repaint', () => {
  const corner = new Uint8Array(GRID_W * GRID_H);
  markDirtyAround(corner, 0, 0);
  assert.equal(corner.reduce((sum, flag) => sum + flag, 0), 9);
  const mid = new Uint8Array(GRID_W * GRID_H);
  markDirtyAround(mid, 50, 40);
  assert.equal(mid.reduce((sum, flag) => sum + flag, 0), 25);
  assert.equal(mid[40 * GRID_W + 50], 1);
  assert.equal(mid[38 * GRID_W + 48], 1);
  assert.equal(mid[37 * GRID_W + 50], 0);
});

test('roads get curbs and lane dashes only on straight runs', () => {
  const tiles = Array.from({ length: GRID_H }, () => new Uint8Array(GRID_W).fill(T_GROUND));
  for (let x = 2; x <= 12; x += 1) tiles[10][x] = T_ROAD;
  const lane = 'rgba(244, 240, 228, 0.9)';

  const straight = recordingContext();
  drawMaterialTile(straight.ctx, tiles, 6, 10, TILE_SIZE);
  assert.ok(straight.log.rects.some((rect) => rect.fill === lane && rect.h === 2 && rect.w === TILE_SIZE / 2), 'straight run gets a lane dash');
  assert.ok(straight.log.rects.some((rect) => rect.fill === '#cfcbc0' && rect.h === 7 && rect.w === TILE_SIZE), 'road edge gets a sidewalk band');

  const isolated = recordingContext();
  drawMaterialTile(isolated.ctx, tiles, 20, 20, TILE_SIZE);
  assert.equal(isolated.log.rects.some((rect) => rect.fill === lane), false);

  const single = recordingContext();
  tiles[10][6] = T_GROUND;
  drawMaterialTile(single.ctx, tiles, 6, 10, TILE_SIZE);
  assert.equal(single.log.rects.some((rect) => rect.fill === lane), false, 'a one-tile stub has no lane dash');
});

test('the surface floor renders every ground tile and skips the B1 stencil labels', () => {
  const surface = createInitialSurfaceWorld();
  assert.equal(isSurfaceWorld(surface), true);
  assert.equal(isSurfaceWorld(createInitialSiteWorld(null)), false);
  assert.equal(isSurfaceWorld(null), false);

  const staticPass = stubContext();
  drawTilesAndWalls(staticPass.ctx, surface, 0, { staticOnly: true });
  assert.ok(staticPass.calls.fillRect >= GRID_W * GRID_H, 'every surface tile is painted at least once');

  const surfaceDynamic = stubContext();
  drawTilesAndWalls(surfaceDynamic.ctx, surface, 0, { dynamicOnly: true });
  assert.equal(surfaceDynamic.calls.fillText, 0);

  const siteDynamic = stubContext();
  drawTilesAndWalls(siteDynamic.ctx, createInitialSiteWorld(null), 0, { dynamicOnly: true });
  assert.ok(siteDynamic.calls.fillText > 0);
});
