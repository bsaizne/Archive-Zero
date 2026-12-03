import test from 'node:test';
import assert from 'node:assert/strict';

import {
  createInitialSiteWorld,
  tryZoneFunctionalRoom,
  T_WALL,
  T_FLOOR,
} from '../js/pa-world.js';
import { evaluateRoomStatus } from '../js/registries/rooms-registry.js';
import {
  createInitialDeployment,
  adjustSectorDeployment,
  getDeploymentSectors,
  assignStaffToDeploymentSectors,
  planAutonomousStaffOrder,
  computeSiteDangerLevel,
} from '../js/deployment.js';

test('initial North rooms are pre-zoned and custom enclosed rooms can be zoned as research or armory', () => {
  const world = createInitialSiteWorld(null);
  assert.equal(world.rooms.length, 3);
  const secRoom = world.rooms.find((r) => r.type === 'security');
  assert.ok(secRoom);
  assert.equal(evaluateRoomStatus(world, secRoom, []).operational, true);

  // Carve an enclosed 4x3 room in South bedrock (x: 8..13, y: 26..30) with 1 door
  for (let y = 26; y <= 30; y++) {
    for (let x = 8; x <= 13; x++) {
      const border = x === 8 || x === 13 || y === 26 || y === 30;
      world.tiles[y][x] = border ? T_WALL : T_FLOOR;
    }
  }
  world.tiles[26][10] = T_FLOOR;
  world.doors.push({ id: 'd-lab', tx: 10, ty: 26, type: 'std', orient: 'h', hp: 90, maxHp: 90, broken: false, mode: 'auto', powered: true });

  const zoned = tryZoneFunctionalRoom(world, 10, 28, 'research');
  assert.equal(zoned.ok, true);
  assert.equal(zoned.room.type, 'research');
  assert.equal(zoned.room.id, 'LAB-01');

  // Cannot zone containment cell as functional room
  const blocked = tryZoneFunctionalRoom(world, 8, 15, 'armory');
  assert.equal(blocked.ok, false);
});

test('deployment allocation and autonomous planner cover station manning, auto-fieldwork, combat, and armory E.G.O', () => {
  const world = createInitialSiteWorld({
    uid: 'start', code: 'A-01', name: '测试异常', tier: 'TETH',
    stability: 2, maxStability: 3, breached: false, decrypted: false,
  });
  let dep = createInitialDeployment();
  dep = adjustSectorDeployment(dep, 'room:SEC-01', 'agents', 1);
  dep = adjustSectorDeployment(dep, 'b1', 'agents', 1);

  const staff = [
    { id: 'st-1', kind: 'agent', san: 100, maxSan: 100, x: 26.5, y: 5.5, state: 'idle', equippedEgo: null },
    { id: 'st-2', kind: 'agent', san: 100, maxSan: 100, x: 12.5, y: 11.5, state: 'idle', equippedEgo: null },
    { id: 'st-3', kind: 'mtf', san: 120, maxSan: 120, x: 27.5, y: 20.5, state: 'idle', equippedEgo: null },
  ];

  const sectors = getDeploymentSectors(world);
  assert.ok(sectors.some((s) => s.id === 'room:SEC-01'));
  const assignments = assignStaffToDeploymentSectors(world, staff, dep);
  assert.equal(assignments.get('st-1')?.id, 'room:SEC-01');
  assert.equal(assignments.get('st-2')?.id, 'b1');

  // st-1 assigned to SEC-01 should man the security console
  const manOrder = planAutonomousStaffOrder({
    staffMember: staff[0],
    sector: assignments.get('st-1'),
    world,
    allStaff: staff,
  });
  assert.equal(manOrder?.kind, 'man_station');
  assert.equal(manOrder?.role, 'security');

  // st-2 assigned to b1 should run auto-fieldwork on B1-01
  const workOrder = planAutonomousStaffOrder({
    staffMember: staff[1],
    sector: assignments.get('st-2'),
    world,
    allStaff: staff,
    cycle: 1,
  });
  assert.equal(workOrder?.kind, 'fieldwork');
  assert.equal(workOrder?.cellId, 'B1-01');

  // MTF auto-responds site-wide to a Chaos Insurgency raider
  const combatOrder = planAutonomousStaffOrder({
    staffMember: staff[2],
    sector: null,
    world,
    allStaff: staff,
    raiders: [{ id: 'r-1', x: 2.0, y: 11.5 }],
  });
  assert.equal(combatOrder?.kind, 'combat_raider');
  assert.equal(combatOrder?.raiderId, 'r-1');

  // Armory auto-equip when inventory has spare E.G.O
  world.rooms.push({ id: 'ARM-01', type: 'armory', x1: 21, y1: 14, x2: 24, y2: 17 });
  world.objects.push({ id: 'rack-1', type: 'armory_rack', tx: 22, ty: 15, hp: 120, maxHp: 120, damaged: false, powered: true });
  const equipOrder = planAutonomousStaffOrder({
    staffMember: staff[1],
    sector: assignments.get('st-2'),
    world,
    allStaff: staff,
    inventory: { egos: [{ id: 'ego-1', name: 'E.G.O · 样本' }] },
  });
  assert.equal(equipOrder?.kind, 'equip_ego');
});

test('site danger thermometer scales with breaches, raiders, overload, and blood moon', () => {
  const world = createInitialSiteWorld(null);
  const calm = computeSiteDangerLevel({ world, powerSummary: world.powerSummary });
  assert.equal(calm.level, 'low');

  const high = computeSiteDangerLevel({
    world,
    raiders: [{ id: 'r1' }],
    timedEvents: [{ type: 'blood_moon' }],
    powerSummary: { overloaded: true, totalLoad: 160, totalCapacity: 145 },
  });
  assert.ok(high.score >= 50);
  assert.ok(['high', 'critical'].includes(high.level));
});
