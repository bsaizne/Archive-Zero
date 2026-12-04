/* ARCHIVE ZERO v0.18.0 — Prison-Architect Style 2D Top-Down Tilemap (100×80), Multi-Room Zoning, Power Load Grid, GoI Raid Airlocks & A* Pathfinder */

import { computePowerNetworks } from './power-grid.js';
import { getRoomTypeDef, getRoomAt } from './registries/rooms-registry.js';
import { FLOOR_B1, FLOOR_G0 } from './floors.js';

export const TILE_SIZE = 36;
/* Map size follows Prison Architect's small map (100×80). The pre-placed facility keeps its original
   56×36 coordinates in the north-west corner; everything else is bedrock (B1) or open ground (G0). */
export const GRID_W = 100;
export const GRID_H = 80;
export const LEGACY_GRID = { width: 56, height: 36 };
export const SITE_FOCUS = { x: 0, y: 0, width: 56, height: 36 };

/* M3: the main shaft links B1 and G0 at the same tile; each floor lists the hop that starts on it. */
export const SHAFT_PORTALS = [
  { id: 'shaft-main-down', floor: FLOOR_B1, tx: 28, ty: 20, toFloor: FLOOR_G0, toTx: 28, toTy: 20, cost: 2 },
  { id: 'shaft-main-up', floor: FLOOR_G0, tx: 28, ty: 20, toFloor: FLOOR_B1, toTx: 28, toTy: 20, cost: 2 },
];

export function getPortalsForFloor(floorId) {
  return SHAFT_PORTALS.filter((portal) => portal.floor === floorId).map((portal) => ({ ...portal }));
}

/* M9: pre-placed D-class cell block south of the entrance airlock. Inmates live in single cells,
   only leave under escort, and the block cannot be remodelled by the player. */
export const DCLASS_BLOCK = { x1: 19, y1: 31, x2: 36, y2: 38 };
export const DCLASS_CELLS = Array.from({ length: 5 }, (_, index) => ({ index, tx: 20 + index * 3, ty: 36 }));

export function isDclassBlockTile(tx, ty) {
  return tx >= DCLASS_BLOCK.x1 && tx <= DCLASS_BLOCK.x2 && ty >= DCLASS_BLOCK.y1 && ty <= DCLASS_BLOCK.y2;
}

export const SITE_ANCHORS = {
  entranceTiles: [[27, 29], [28, 29]],
  entranceSpawn: { x: 27.5, y: 28.2 },
  commandCenter: { x: 27.5, y: 5.5 },
  spineCenter:   { x: 27.5, y: 11.5 },
  raidAirlocks: [
    {
      id: 'south',
      label: '南侧主气闸',
      angle: -Math.PI / 2,
      doorTiles: [[27, 23], [28, 23], [27, 26], [28, 26]],
      spawns: [{ x: 27.1, y: 29.2 }, { x: 28.1, y: 29.3 }, { x: 27.6, y: 29.7 }],
      marker: { x: 27.5, y: 26.5 },
    },
    {
      id: 'west',
      label: '西侧货运突袭气闸',
      angle: 0,
      doorTiles: [[2, 11], [5, 11]],
      spawns: [{ x: 1.5, y: 10.6 }, { x: 1.5, y: 11.6 }, { x: 1.5, y: 12.2 }],
      marker: { x: 3.5, y: 11.5 },
    },
    {
      id: 'east',
      label: '东侧通风突袭气闸',
      angle: Math.PI,
      doorTiles: [[53, 11], [50, 11]],
      spawns: [{ x: 54.5, y: 10.6 }, { x: 54.5, y: 11.6 }, { x: 54.5, y: 12.2 }],
      marker: { x: 52.5, y: 11.5 },
    },
  ],
};

export function getRaidAirlock(id = 'south') {
  return SITE_ANCHORS.raidAirlocks.find((airlock) => airlock.id === id) || SITE_ANCHORS.raidAirlocks[0];
}

// Floor / Wall Tile Types
export const T_BEDROCK = 0;   // Unexcavated underground rock
export const T_FLOOR = 1;     // Poured concrete corridor / room floor
export const T_WALL = 2;      // Thick structural reinforced concrete wall
export const T_ISOLATION = 3; // Lead-shielded floor (blocks memetic spread & reduces pressure)
export const T_CELL_FLOOR = 4;// Containment cell painted concrete slab
export const T_UTILITY = 5;   // Power/Command industrial floor
export const T_MEDICAL = 6;   // Rest & Psych ward clean tile
export const T_GROUND = 7;    // Surface G0 open ground (state.surface only)
export const T_ROAD = 8;      // Surface G0 asphalt service road (state.surface only)
export const T_PAVING = 9;    // Surface G0 paving stone: sidewalks, pads and yards (state.surface only)
export const T_DIRT = 10;     // Surface G0 bare soil (state.surface only)
export const T_WATER = 11;    // Surface G0 water: decorative and impassable (state.surface only)
export const SURFACE_TILE_MAX = T_WATER;

export const DOOR_SPECS = {
  std:    { id: 'std',    name: '普通安保门', cost: 25, maxHp: 90,  powered: false, color: '#8a929e' },
  blast:  { id: 'blast',  name: '重型防爆门', cost: 60, maxHp: 260, powered: false, color: '#c48f32' },
  remote: { id: 'remote', name: '远程电控闸', cost: 90, maxHp: 380, powered: true,  color: '#2c8a92' },
};

export const OBJECT_SPECS = {
  generator:     { id: 'generator',     name: '站点主发电机',   cost: 120, reqTech: null, powerSource: true,  radius: 0,   maxHp: 180 },
  capacitor:     { id: 'capacitor',     name: '电网电容模块',   cost: 55,  reqTech: null, powerSource: false, radius: 0,   maxHp: 110 },
  sra:           { id: 'sra',           name: '斯克兰顿稳定锚', cost: 75,  reqTech: 'R1', needsPower: true,   radius: 5.8, maxHp: 120 },
  faraday:       { id: 'faraday',       name: '法拉第屏蔽笼',   cost: 70,  reqTech: 'M1', needsPower: true,   radius: 5.2, maxHp: 120 },
  bed:           { id: 'bed',           name: '心理休养床',     cost: 80,  reqTech: null, needsPower: false,  radius: 0,   maxHp: 100 },
  camera:        { id: 'camera',        name: '监控摄像头',     cost: 45,  reqTech: null, needsPower: true,   radius: 6,   maxHp: 80 },
  security:      { id: 'security',      name: '安保监控台',     cost: 90,  reqTech: 'C1', needsPower: true,   radius: 0,   maxHp: 110 },
  research_desk: { id: 'research_desk', name: '研究分析终端',   cost: 85,  reqTech: null, needsPower: true,   radius: 0,   maxHp: 100 },
  armory_rack:   { id: 'armory_rack',   name: '军械装备架',     cost: 75,  reqTech: null, needsPower: false,  radius: 0,   maxHp: 120 },
  damper:        { id: 'damper',        name: '声学/认知阻尼器', cost: 55,  reqTech: null, needsPower: true,   radius: 3.8, maxHp: 110 },
  cryo_vent:     { id: 'cryo_vent',     name: '低温抑焰喷淋器', cost: 65,  reqTech: null, needsPower: true,   radius: 3.8, maxHp: 110 },
};

export function inBounds(tx, ty) {
  return tx >= 0 && ty >= 0 && tx < GRID_W && ty < GRID_H;
}

export function tileKey(tx, ty) {
  return `${tx},${ty}`;
}

export function createInitialSiteWorld(firstAnomaly) {
  const tiles = Array.from({ length: GRID_H }, () => new Uint8Array(GRID_W));
  const cables = Array.from({ length: GRID_H }, () => new Uint8Array(GRID_W));
  const powered = Array.from({ length: GRID_H }, () => new Uint8Array(GRID_W));

  const fillRect = (x1, y1, x2, y2, type) => {
    for (let y = y1; y <= y2; y++) {
      for (let x = x1; x <= x2; x++) {
        if (inBounds(x, y)) tiles[y][x] = type;
      }
    }
  };

  const hollowBox = (x1, y1, x2, y2, floorType, wallType = T_WALL) => {
    fillRect(x1, y1, x2, y2, wallType);
    fillRect(x1 + 1, y1 + 1, x2 - 1, y2 - 1, floorType);
  };

  // 1. Main Underground Facility Shell (x: 5..50, y: 2..23 — leaving huge South expansion bedrock y:24..34 + West/East airlock flanks!)
  hollowBox(5, 2, 50, 23, T_FLOOR, T_WALL);

  // 2. North Core Rooms (y: 2..8)
  // Power Station (x: 5..18, y: 2..8)
  hollowBox(5, 2, 18, 8, T_UTILITY);
  // Central Command & Guard Ready Hall (x: 18..37, y: 2..8)
  hollowBox(18, 2, 37, 8, T_FLOOR);
  // Medical & Psych Rest Ward (x: 37..50, y: 2..8)
  hollowBox(37, 2, 50, 8, T_MEDICAL);

  // 3. Main Horizontal Spine Corridor runs at y = 9..12 across the whole facility!
  fillRect(6, 9, 49, 12, T_FLOOR);

  // 4. Bulkhead Choke Walls separating West Wing (B1), Central Hub, and East Wing (B2)!
  fillRect(20, 9, 20, 23, T_WALL);
  fillRect(35, 9, 35, 23, T_WALL);

  // Central Security Lobby (x: 21..34, y: 9..22)
  fillRect(21, 9, 34, 22, T_FLOOR);

  // Pre-placed South Main Entrance Double-Gated Airlock (x: 25..30, y: 23..30)
  hollowBox(25, 23, 30, 30, T_FLOOR);
  fillRect(26, 26, 29, 26, T_WALL); // Intermediate airlock gate wall at y=26
  tiles[30][27] = T_FLOOR;          // Outer south approach threshold
  tiles[30][28] = T_FLOOR;

  // Pre-placed West Service GoI Raid Airlock (x: 1..5, y: 9..13)
  hollowBox(2, 9, 5, 13, T_UTILITY);
  fillRect(1, 10, 1, 12, T_FLOOR);  // Outer breach staging pocket west of (2,11)

  // Pre-placed East Cargo GoI Raid Airlock (x: 50..54, y: 9..13)
  hollowBox(50, 9, 53, 13, T_UTILITY);
  fillRect(54, 10, 54, 12, T_FLOOR); // Outer breach staging pocket east of (53,11)

  // 5. West Wing — B1 Observation Containment Cells (x: 5..20, y: 13..23, vertical spine x: 12..13)
  fillRect(6, 9, 19, 22, T_FLOOR);
  hollowBox(5, 13, 11, 18, T_CELL_FLOOR);  // B1-01
  hollowBox(5, 18, 11, 23, T_CELL_FLOOR);  // B1-02
  hollowBox(14, 13, 20, 18, T_CELL_FLOOR); // B1-03
  hollowBox(14, 18, 20, 23, T_CELL_FLOOR); // B1-04

  // 6. East Wing — B2 Double-Lead Shielded Isolation Cells (x: 35..50, y: 13..23, vertical spine x: 42..43)
  fillRect(36, 9, 49, 22, T_ISOLATION);
  hollowBox(35, 13, 41, 18, T_ISOLATION);  // B2-01
  hollowBox(35, 18, 41, 23, T_ISOLATION);  // B2-02
  hollowBox(44, 13, 50, 18, T_ISOLATION);  // B2-03
  hollowBox(44, 18, 50, 23, T_ISOLATION);  // B2-04

  // 7. Physical Doors embedded in walls
  const doors = [];
  const addDoor = (tx, ty, type, orient = 'h', label = '') => {
    const spec = DOOR_SPECS[type] || DOOR_SPECS.std;
    tiles[ty][tx] = T_FLOOR; // Walkable when open!
    doors.push({
      id: `door-${tx}-${ty}`,
      tx,
      ty,
      type,
      orient, // 'h' (wall runs left-right, walk north-south) or 'v' (wall runs up-down, walk east-west)
      label,
      hp: spec.maxHp,
      maxHp: spec.maxHp,
      broken: false,
      mode: 'auto', // 'auto' | 'locked' | 'open'
      openAmt: 0,   // 0 = closed, 1 = fully slid open
      powered: false,
    });
  };

  // North utility room doors
  addDoor(11, 8, 'blast', 'h', '发电室门');
  addDoor(27, 8, 'std',   'h', '整备大厅门');
  addDoor(28, 8, 'std',   'h', '整备大厅门');
  addDoor(43, 8, 'std',   'h', '休养室门');

  // Wing Chokepoint Remote Powered Bulkhead Gates!
  addDoor(20, 11, 'remote', 'v', 'B1 远程防爆闸');
  addDoor(35, 11, 'remote', 'v', 'B2 远程防爆闸');

  // Pre-placed GoI Raid Airlock Doors (South double-gated + West + East!)
  addDoor(27, 23, 'blast',  'h', '南侧内气闸');
  addDoor(28, 23, 'blast',  'h', '南侧内气闸');
  addDoor(27, 26, 'blast',  'h', '南侧外气闸');
  addDoor(28, 26, 'blast',  'h', '南侧外气闸');
  addDoor(2,  11, 'blast',  'v', '西侧外气闸');
  addDoor(5,  11, 'remote', 'v', '西侧内气闸');
  addDoor(53, 11, 'blast',  'v', '东侧外气闸');
  addDoor(50, 11, 'remote', 'v', '东侧内气闸');

  // B1 Cell Doors (opening into x=12..13 vertical corridor!)
  addDoor(11, 15, 'blast', 'v', 'B1-01 舱门');
  addDoor(11, 20, 'std',   'v', 'B1-02 舱门');
  addDoor(14, 15, 'std',   'v', 'B1-03 舱门');
  addDoor(14, 20, 'std',   'v', 'B1-04 舱门');

  // B2 Isolation Cell Doors (opening into x=42..43 vertical corridor!)
  addDoor(41, 15, 'blast', 'v', 'B2-01 舱门');
  addDoor(41, 20, 'blast', 'v', 'B2-02 舱门');
  addDoor(44, 15, 'blast', 'v', 'B2-03 舱门');
  addDoor(44, 20, 'blast', 'v', 'B2-04 舱门');

  // M9: D-class cell block — canteen band in the north, five single cells in the south, electronic doors.
  hollowBox(19, 31, 36, 38, T_FLOOR);
  fillRect(20, 34, 35, 34, T_WALL);
  for (let i = 0; i < 5; i += 1) fillRect(22 + i * 3, 35, 22 + i * 3, 37, T_WALL);
  fillRect(35, 35, 35, 37, T_WALL);
  addDoor(27, 31, 'std', 'h', 'D 级监舍门');
  addDoor(28, 31, 'std', 'h', 'D 级监舍门');
  for (let i = 0; i < 5; i += 1) addDoor(20 + i * 3, 34, 'std', 'h', `D 级牢房 ${i + 1}`);

  // 8. Designated Containment Cells (8 initial spacious 5×4 cells — huge South bedrock ready to excavate!)
  const cells = [
    { id: 'B1-01', wing: 'B1', isolated: false, x1: 6,  y1: 14, x2: 10, y2: 17, doorX: 11, doorY: 15, anomaly: null },
    { id: 'B1-02', wing: 'B1', isolated: false, x1: 6,  y1: 19, x2: 10, y2: 22, doorX: 11, doorY: 20, anomaly: null },
    { id: 'B1-03', wing: 'B1', isolated: false, x1: 15, y1: 14, x2: 19, y2: 17, doorX: 14, doorY: 15, anomaly: null },
    { id: 'B1-04', wing: 'B1', isolated: false, x1: 15, y1: 19, x2: 19, y2: 22, doorX: 14, doorY: 20, anomaly: null },
    { id: 'B2-01', wing: 'B2', isolated: true,  x1: 36, y1: 14, x2: 40, y2: 17, doorX: 41, doorY: 15, anomaly: null },
    { id: 'B2-02', wing: 'B2', isolated: true,  x1: 36, y1: 19, x2: 40, y2: 22, doorX: 41, doorY: 20, anomaly: null },
    { id: 'B2-03', wing: 'B2', isolated: true,  x1: 45, y1: 14, x2: 49, y2: 17, doorX: 44, doorY: 15, anomaly: null },
    { id: 'B2-04', wing: 'B2', isolated: true,  x1: 45, y1: 19, x2: 49, y2: 22, doorX: 44, doorY: 20, anomaly: null },
  ];

  // Place Day 1 starting anomaly into B1-01!
  if (firstAnomaly) {
    const a = structuredClone(firstAnomaly);
    cells[0].anomaly = {
      id: `anom-${a.uid || 'start'}`,
      code: a.code,
      name: a.name,
      tier: a.tier,
      level: 1,
      cellId: 'B1-01',
      x: 8.5,
      y: 15.8,
      vx: 0,
      vy: 0,
      anomalyData: a,
      antimemeState: null,
    };
  }

  // 9. Placed Functional Objects (Generator + Starting Capacitor, Starting SRA, 2 Medical Beds, Security Console & 2 CCTV Cameras)
  const objects = [
    { id: 'obj-gen-1',      type: 'generator', tx: 9,  ty: 5,  hp: 180, maxHp: 180, damaged: false, powered: true },
    { id: 'obj-cap-1',      type: 'capacitor', tx: 11, ty: 5,  hp: 110, maxHp: 110, damaged: false, powered: true },
    { id: 'obj-sra-1',      type: 'sra',       tx: 12, ty: 15, hp: 120, maxHp: 120, damaged: false, powered: true },
    { id: 'obj-bed-1',      type: 'bed',       tx: 41, ty: 5,  hp: 100, maxHp: 100, damaged: false, powered: true, occupantId: null },
    { id: 'obj-bed-2',      type: 'bed',       tx: 46, ty: 5,  hp: 100, maxHp: 100, damaged: false, powered: true, occupantId: null },
    { id: 'obj-security-1', type: 'security',  tx: 27, ty: 6,  hp: 110, maxHp: 110, damaged: false, powered: false },
    { id: 'obj-camera-1',   type: 'camera',    tx: 27, ty: 11, hp: 80,  maxHp: 80,  damaged: false, powered: false },
    { id: 'obj-camera-2',   type: 'camera',    tx: 27, ty: 21, hp: 80,  maxHp: 80,  damaged: false, powered: false },
  ];

  // 9b. Pre-designated North Core Functional Rooms (players can zone more rooms anywhere!)
  const rooms = [
    { id: 'PWR-01', type: 'power',    x1: 6,  y1: 3, x2: 17, y2: 7 },
    { id: 'SEC-01', type: 'security', x1: 19, y1: 3, x2: 36, y2: 7 },
    { id: 'MED-01', type: 'medical',  x1: 38, y1: 3, x2: 49, y2: 7 },
  ];

  // 10. Pre-wired Power Cables connecting Generator -> Full Spine -> Both Raid Airlock Remote Gates, B1/B2 Bulkheads & CCTV!
  const layCable = (x1, y1, x2, y2) => {
    let cx = x1;
    let cy = y1;
    cables[cy][cx] = 1;
    while (cx !== x2) {
      cx += Math.sign(x2 - cx);
      cables[cy][cx] = 1;
    }
    while (cy !== y2) {
      cy += Math.sign(y2 - cy);
      cables[cy][cx] = 1;
    }
  };
  layCable(9, 5, 11, 11);
  layCable(5, 11, 50, 11);  // Full power backbone: West Airlock (5,11) -> B1 Gate (20,11) -> Hub -> B2 Gate (35,11) -> East Airlock (50,11)!
  layCable(12, 11, 12, 15); // Powers starting SRA in B1!
  layCable(27, 11, 27, 6);  // Powers Security Console & Central Camera!
  layCable(27, 11, 27, 21); // Powers South Entrance approach Camera!

  const world = {
    width: GRID_W,
    height: GRID_H,
    tiles,
    cables,
    powered,
    doors,
    cells,
    rooms,
    objects,
    portals: getPortalsForFloor(FLOOR_B1),
    powerSummary: null,
    lockdown: false,
  };

  recomputePowerGrid(world);
  return world;
}

/* Connected-Component BFS Power Grid with Generator + Capacitor Load Limits */
export function recomputePowerGrid(world) {
  return computePowerNetworks(world);
}

const doorIndexes = new WeakMap();
const objectIndexes = new WeakMap();

function getPositionedIndex(world, key, store) {
  const items = world[key];
  const previous = store.get(world);
  if (previous && previous.items === items && previous.length === items.length) return previous.index;
  const index = new Map();
  items.forEach(function (item) { index.set(item.ty * GRID_W + item.tx, item); });
  store.set(world, { items: items, length: items.length, index: index });
  return index;
}

export function getDoorAt(world, tx, ty) {
  return getPositionedIndex(world, 'doors', doorIndexes).get(ty * GRID_W + tx) || null;
}

export function getObjectAt(world, tx, ty) {
  return getPositionedIndex(world, 'objects', objectIndexes).get(ty * GRID_W + tx) || null;
}

export function getCellTiles(cell) {
  if (Array.isArray(cell?.tiles)) return cell.tiles;
  const tiles = [];
  for (let y = cell.y1; y <= cell.y2; y += 1) {
    for (let x = cell.x1; x <= cell.x2; x += 1) tiles.push([x, y]);
  }
  return tiles;
}

export function getCellDoors(world, cell) {
  if (Array.isArray(cell?.doorTiles)) {
    return cell.doorTiles
      .map(([tx, ty]) => getDoorAt(world, tx, ty))
      .filter(Boolean);
  }
  return world.doors.filter((door) =>
    door.tx >= cell.x1 - 1 && door.tx <= cell.x2 + 1 && door.ty >= cell.y1 - 1 && door.ty <= cell.y2 + 1 &&
    (door.tx === cell.x1 - 1 || door.tx === cell.x2 + 1 || door.ty === cell.y1 - 1 || door.ty === cell.y2 + 1));
}

export function refreshCellIsolation(world) {
  world.cells.forEach((cell) => {
    const tiles = getCellTiles(cell);
    const isolated = tiles.filter(([tx, ty]) => world.tiles[ty]?.[tx] === T_ISOLATION).length;
    cell.isolated = tiles.length > 0 && isolated * 2 >= tiles.length;
  });
}

export function getDoorVisualState(world, door) {
  const securityDoor = door.type === 'blast' || door.type === 'remote';
  const locked = !door.broken && isDoorBlocking(world, door, 'staff') &&
    (door.mode === 'locked' || (world.lockdown && securityDoor));
  return { locked, unpoweredOpen: door.type === 'remote' && !door.powered };
}

export function getCellAt(world, tx, ty) {
  return world.cells.find((cell) => {
    if (Array.isArray(cell.tiles)) return cell.tiles.some(([x, y]) => x === tx && y === ty);
    return tx >= cell.x1 && tx <= cell.x2 && ty >= cell.y1 && ty <= cell.y2;
  }) || null;
}

/* Check whether a Door currently blocks a specific actor ('staff' | 'breach') */
export function isDoorBlocking(world, door, actorKind = 'staff') {
  if (!door || door.broken) return false;
  if (door.mode === 'open') return false;

  // Remote Powered Door loses lock when unpowered (Cabin in the Woods blackout failure!)
  if (door.type === 'remote' && !door.powered) {
    return false;
  }

  if (actorKind === 'breach') {
    // Breached anomalies are blocked by ANY closed unbroken door (must bash through!)
    return true;
  }

  // Staff logic
  if (actorKind === 'staff' && (door.tempUnlockLeft || 0) > 0) return false;
  if (door.mode === 'locked') return true;
  if (world.lockdown && (door.type === 'blast' || door.type === 'remote')) {
    // During LOCKDOWN, Blast & Remote doors hold shut until opened/overridden!
    return true;
  }
  return false;
}

function heapPush(heap, item) {
  let index = heap.length;
  heap.push(item);
  while (index > 0) {
    const parent = (index - 1) >> 1;
    if (heap[parent].f <= item.f) break;
    heap[index] = heap[parent];
    index = parent;
  }
  heap[index] = item;
}

function heapPop(heap) {
  const root = heap[0];
  const tail = heap.pop();
  if (heap.length > 0) {
    let index = 0;
    while (true) {
      const left = index * 2 + 1;
      const right = left + 1;
      if (left >= heap.length) break;
      let child = left;
      if (right < heap.length && heap[right].f < heap[left].f) child = right;
      if (heap[child].f >= tail.f) break;
      heap[index] = heap[child];
      index = child;
    }
    heap[index] = tail;
  }
  return root;
}

/* Door traversal cost for one entered tile; null means the tile cannot be entered at all. */
function doorStepCost(world, door, actorKind, ignoreLockedDoors, allowBashDoors) {
  if (!door) return 1;
  if (!isDoorBlocking(world, door, actorKind)) return 1.4;
  if (ignoreLockedDoors) return 2.0;
  if (!allowBashDoors) return null;
  return door.type === 'remote' ? 14 : door.type === 'blast' ? 9 : 4;
}

/* Grid A* with a true binary heap, door indexing and a map-wide safe search budget. */
function findPathOnFloor(world, sx, sy, gx, gy, {
  actorKind = 'staff',
  allowBashDoors = false,
  ignoreLockedDoors = false,
  maxSteps = GRID_W * GRID_H * 4,
} = {}) {
  const startX = Math.floor(sx);
  const startY = Math.floor(sy);
  const goalX = Math.floor(gx);
  const goalY = Math.floor(gy);
  if (!inBounds(startX, startY) || !inBounds(goalX, goalY)) return null;
  if (startX === goalX && startY === goalY) return [{ tx: goalX, ty: goalY }];

  const total = GRID_W * GRID_H;
  const gScore = new Float32Array(total);
  gScore.fill(1e9);
  const cameFrom = new Int32Array(total);
  cameFrom.fill(-1);
  const closed = new Uint8Array(total);
  const doorByTile = new Map(world.doors.map((door) => [door.ty * GRID_W + door.tx, door]));
  const startIdx = startY * GRID_W + startX;
  const goalIdx = goalY * GRID_W + goalX;
  gScore[startIdx] = 0;
  const open = [{ idx: startIdx, f: Math.abs(goalX - startX) + Math.abs(goalY - startY) }];
  const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  let expanded = 0;

  while (open.length > 0 && expanded < maxSteps) {
    const cur = heapPop(open);
    if (closed[cur.idx]) continue;
    closed[cur.idx] = 1;
    expanded += 1;
    if (cur.idx === goalIdx) {
      const path = [];
      let p = goalIdx;
      while (p !== -1 && p !== startIdx) {
        path.push({ tx: p % GRID_W, ty: Math.floor(p / GRID_W) });
        p = cameFrom[p];
      }
      path.reverse();
      return path;
    }

    const cx = cur.idx % GRID_W;
    const cy = Math.floor(cur.idx / GRID_W);
    for (const [dx, dy] of dirs) {
      const nx = cx + dx;
      const ny = cy + dy;
      if (!inBounds(nx, ny)) continue;
      const nIdx = ny * GRID_W + nx;
      if (closed[nIdx]) continue;
      const tile = world.tiles[ny][nx];
      if (tile === T_WALL || tile === T_BEDROCK || tile === T_WATER) continue;

      const stepCost = doorStepCost(world, doorByTile.get(nIdx), actorKind, ignoreLockedDoors, allowBashDoors);
      if (stepCost === null) continue;
      const candG = gScore[cur.idx] + stepCost;
      if (candG < gScore[nIdx]) {
        cameFrom[nIdx] = cur.idx;
        gScore[nIdx] = candG;
        const heuristic = Math.abs(goalX - nx) + Math.abs(goalY - ny);
        heapPush(open, { idx: nIdx, f: candG + heuristic });
      }
    }
  }
  return null;
}

/* Portal context for cross-floor travel (M1 data layer, consumed by M3 movement).
   floors: { <floorId>: worldLike }, startFloor / goalFloor: ids inside `floors`,
   portals: [{ floor, tx, ty, toFloor, toTx, toTy, cost? }] one-way hops between tiles.
   An unusable context yields null so the caller can fall back to the single-floor search. */
function normalizePortalContext(portalContext) {
  if (!portalContext || typeof portalContext !== 'object') return null;
  const floors = portalContext.floors;
  if (!floors || typeof floors !== 'object') return null;
  const floorIds = Object.keys(floors).filter((id) => floors[id] && Array.isArray(floors[id].tiles));
  const startFloor = floorIds.indexOf(portalContext.startFloor);
  if (startFloor < 0) return null;
  const goalFloor = portalContext.goalFloor === undefined || portalContext.goalFloor === null
    ? startFloor
    : floorIds.indexOf(portalContext.goalFloor);
  if (goalFloor < 0) return null;
  const total = GRID_W * GRID_H;
  const portals = [];
  for (const portal of Array.isArray(portalContext.portals) ? portalContext.portals : []) {
    if (!portal || typeof portal !== 'object') continue;
    const fromFloor = floorIds.indexOf(portal.floor);
    const toFloor = floorIds.indexOf(portal.toFloor);
    if (fromFloor < 0 || toFloor < 0) continue;
    if (![portal.tx, portal.ty, portal.toTx, portal.toTy].every(Number.isInteger)) continue;
    if (!inBounds(portal.tx, portal.ty) || !inBounds(portal.toTx, portal.toTy)) continue;
    const cost = Number.isFinite(portal.cost) ? Math.max(0, Number(portal.cost)) : 0;
    portals.push({
      from: fromFloor * total + portal.ty * GRID_W + portal.tx,
      to: toFloor * total + portal.toTy * GRID_W + portal.toTx,
      cost,
    });
  }
  return { floorIds, grids: floorIds.map((id) => floors[id]), startFloor, goalFloor, portals };
}

/* Multi-floor A* over the portal graph: a node is (floor, tile) and each portal hop is one extra edge.
   Steps carry `floor`, and a step reached through a portal also carries `viaPortal: true`.
   Portal hops make the Manhattan heuristic inadmissible, so this search runs as Dijkstra (f = g). */
function findPathAcrossFloors(ctx, sx, sy, gx, gy, {
  actorKind = 'staff',
  allowBashDoors = false,
  ignoreLockedDoors = false,
  maxSteps = GRID_W * GRID_H * 4,
} = {}) {
  const total = GRID_W * GRID_H;
  const nodeCount = total * ctx.floorIds.length;
  const gScore = new Float32Array(nodeCount);
  gScore.fill(1e9);
  const cameFrom = new Int32Array(nodeCount);
  cameFrom.fill(-1);
  const closed = new Uint8Array(nodeCount);
  const viaPortal = new Uint8Array(nodeCount);
  const doorMaps = ctx.grids.map((grid) => new Map((grid.doors || []).map((door) => [door.ty * GRID_W + door.tx, door])));
  const portalEdges = new Map();
  for (const portal of ctx.portals) {
    const edges = portalEdges.get(portal.from) || [];
    edges.push(portal);
    portalEdges.set(portal.from, edges);
  }
  const startIdx = ctx.startFloor * total + sy * GRID_W + sx;
  const goalIdx = ctx.goalFloor * total + gy * GRID_W + gx;
  const stepOf = (idx) => {
    const tile = idx % total;
    const step = { tx: tile % GRID_W, ty: Math.floor(tile / GRID_W), floor: ctx.floorIds[Math.floor(idx / total)] };
    if (viaPortal[idx]) step.viaPortal = true;
    return step;
  };
  if (startIdx === goalIdx) return [stepOf(goalIdx)];
  gScore[startIdx] = 0;
  const open = [{ idx: startIdx, f: 0 }];
  const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  let expanded = 0;

  while (open.length > 0 && expanded < maxSteps) {
    const cur = heapPop(open);
    if (closed[cur.idx]) continue;
    closed[cur.idx] = 1;
    expanded += 1;
    if (cur.idx === goalIdx) {
      const path = [];
      let p = goalIdx;
      while (p !== -1 && p !== startIdx) {
        path.push(stepOf(p));
        p = cameFrom[p];
      }
      path.reverse();
      return path;
    }

    const floor = Math.floor(cur.idx / total);
    const tile = cur.idx % total;
    const cx = tile % GRID_W;
    const cy = Math.floor(tile / GRID_W);
    const grid = ctx.grids[floor];
    const relax = (nIdx, stepCost, throughPortal) => {
      if (closed[nIdx]) return;
      const candG = gScore[cur.idx] + stepCost;
      if (candG >= gScore[nIdx]) return;
      cameFrom[nIdx] = cur.idx;
      gScore[nIdx] = candG;
      if (throughPortal) viaPortal[nIdx] = 1;
      heapPush(open, { idx: nIdx, f: candG });
    };
    for (const [dx, dy] of dirs) {
      const nx = cx + dx;
      const ny = cy + dy;
      if (!inBounds(nx, ny)) continue;
      const nTile = ny * GRID_W + nx;
      const type = grid.tiles[ny][nx];
      if (type === T_WALL || type === T_BEDROCK || type === T_WATER) continue;
      const stepCost = doorStepCost(grid, doorMaps[floor].get(nTile), actorKind, ignoreLockedDoors, allowBashDoors);
      if (stepCost === null) continue;
      relax(floor * total + nTile, stepCost, false);
    }
    for (const portal of portalEdges.get(cur.idx) || []) {
      const toFloor = Math.floor(portal.to / total);
      const toTile = portal.to % total;
      const toGrid = ctx.grids[toFloor];
      const type = toGrid.tiles[Math.floor(toTile / GRID_W)][toTile % GRID_W];
      if (type === T_WALL || type === T_BEDROCK || type === T_WATER) continue;
      const landingCost = doorStepCost(toGrid, doorMaps[toFloor].get(toTile), actorKind, ignoreLockedDoors, allowBashDoors);
      if (landingCost === null) continue;
      relax(portal.to, landingCost + portal.cost, true);
    }
  }
  return null;
}

/* Public pathfinder: without a portal context this is the unchanged single-floor search. */
export function findPath(world, sx, sy, gx, gy, options = {}) {
  const startX = Math.floor(sx);
  const startY = Math.floor(sy);
  const goalX = Math.floor(gx);
  const goalY = Math.floor(gy);
  if (!inBounds(startX, startY) || !inBounds(goalX, goalY)) return null;
  if (options && options.portalContext) {
    const ctx = normalizePortalContext(options.portalContext);
    // An unusable context falls back to the single-floor search instead of failing the caller's move.
    if (ctx) return findPathAcrossFloors(ctx, startX, startY, goalX, goalY, options);
  }
  return findPathOnFloor(world, startX, startY, goalX, goalY, options);
}

export function findBlockingLockedDoors(world, sx, sy, gx, gy, options = {}) {
  const path = findPath(world, sx, sy, gx, gy, { actorKind: 'staff', ignoreLockedDoors: true, ...options });
  if (!path) return [];
  const floors = options.portalContext?.floors;
  const seen = new Set();
  const blocking = [];
  for (const step of path) {
    const grid = step.floor && floors ? floors[step.floor] : world;
    const door = grid ? getDoorAt(grid, step.tx, step.ty) : null;
    if (door && !seen.has(door.id) && isDoorBlocking(world, door, 'staff')) {
      seen.add(door.id);
      blocking.push(door);
    }
  }
  return blocking;
}
/* Flood-fill enclosed room detection so players can build & zone custom Containment Cells! */
export function tryZoneContainmentCell(world, tx, ty) {
  if (!inBounds(tx, ty)) return { ok: false, reason: '超出建筑边界' };
  if (isDclassBlockTile(tx, ty)) return { ok: false, reason: 'D 级监舍是预置监管设施，不可改造。' };
  const t = world.tiles[ty][tx];
  if (t === T_WALL || t === T_BEDROCK) return { ok: false, reason: '请点击房间内部地板来划定收容室' };
  if (getCellAt(world, tx, ty)) return { ok: false, reason: '该区域已经是收容室' };
  if (getRoomAt(world, tx, ty)) return { ok: false, reason: '该区域已划定为其他功能房间' };

  const visited = new Set();
  const queue = [[tx, ty]];
  visited.add(tileKey(tx, ty));
  const roomTiles = [];
  const adjacentDoors = [];
  const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];

  while (queue.length > 0) {
    const [cx, cy] = queue.shift();
    roomTiles.push([cx, cy]);
    if (roomTiles.length > 30) {
      return { ok: false, reason: '空间未封闭或过大（收容室需用墙体与门围合，面积 4~30 格）' };
    }
    for (const [dx, dy] of dirs) {
      const nx = cx + dx;
      const ny = cy + dy;
      if (!inBounds(nx, ny)) return { ok: false, reason: '房间未封闭' };
      const door = getDoorAt(world, nx, ny);
      if (door && !door.broken && door.hp > 0) {
        if (!adjacentDoors.includes(door)) adjacentDoors.push(door);
        continue;
      }
      const nt = world.tiles[ny][nx];
      if (nt === T_WALL || nt === T_BEDROCK) continue;
      const k = tileKey(nx, ny);
      if (!visited.has(k)) {
        visited.add(k);
        queue.push([nx, ny]);
      }
    }
  }

  if (roomTiles.length < 4) return { ok: false, reason: '收容室内部空间至少需要 4 格' };
  if (adjacentDoors.length === 0) return { ok: false, reason: '请先为该封闭房间安装一扇安保门/防爆门' };

  let x1 = Infinity, y1 = Infinity, x2 = -Infinity, y2 = -Infinity;
  let isoCount = 0;
  roomTiles.forEach(([rx, ry]) => {
    x1 = Math.min(x1, rx);
    y1 = Math.min(y1, ry);
    x2 = Math.max(x2, rx);
    y2 = Math.max(y2, ry);
    if (world.tiles[ry][rx] === T_ISOLATION) isoCount += 1;
    else world.tiles[ry][rx] = T_CELL_FLOOR;
  });

  const isolated = isoCount >= roomTiles.length / 2;
  const num = world.cells.length + 1;
  const cell = {
    id: `C-${String(num).padStart(2, '0')}`,
    wing: isolated ? 'B2' : 'B1',
    isolated,
    x1,
    y1,
    x2,
    y2,
    doorX: adjacentDoors[0].tx,
    doorY: adjacentDoors[0].ty,
    doorTiles: adjacentDoors.map((door) => [door.tx, door.ty]),
    tiles: roomTiles.map(([x, y]) => [x, y]),
    anomaly: null,
  };
  world.cells.push(cell);
  return { ok: true, cell };
}

/* Flood-fill enclosed room detection for Prison-Architect functional rooms (Power, Security, Medical, Research, Armory) */
export function tryZoneFunctionalRoom(world, tx, ty, roomType) {
  const def = getRoomTypeDef(roomType);
  if (!def) return { ok: false, reason: '未知功能房间类型' };
  if (!inBounds(tx, ty)) return { ok: false, reason: '超出建筑边界' };
  if (isDclassBlockTile(tx, ty)) return { ok: false, reason: 'D 级监舍是预置监管设施，不可改造。' };
  const t = world.tiles[ty][tx];
  if (t === T_WALL || t === T_BEDROCK) return { ok: false, reason: `请点击封闭房间内部地板划定${def.name}` };
  if (getCellAt(world, tx, ty)) return { ok: false, reason: '该区域已是收容室，无法改划为功能房间' };
  const existing = getRoomAt(world, tx, ty);
  if (existing) {
    if (existing.type === roomType) return { ok: false, reason: `该区域已经是${def.name}（${existing.id}）` };
    existing.type = roomType;
    return { ok: true, room: existing, reassigned: true };
  }

  const visited = new Set();
  const queue = [[tx, ty]];
  visited.add(tileKey(tx, ty));
  const roomTiles = [];
  const adjacentDoors = [];
  const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];

  while (queue.length > 0) {
    const [cx, cy] = queue.shift();
    roomTiles.push([cx, cy]);
    if (roomTiles.length > 96) {
      return { ok: false, reason: `空间未封闭或过大（${def.name}需用墙体与门围合，面积 ${def.minTiles}~96 格）` };
    }
    for (const [dx, dy] of dirs) {
      const nx = cx + dx;
      const ny = cy + dy;
      if (!inBounds(nx, ny)) return { ok: false, reason: '房间未封闭' };
      const door = getDoorAt(world, nx, ny);
      if (door && !door.broken && door.hp > 0) {
        if (!adjacentDoors.includes(door)) adjacentDoors.push(door);
        continue;
      }
      const nt = world.tiles[ny][nx];
      if (nt === T_WALL || nt === T_BEDROCK) continue;
      const k = tileKey(nx, ny);
      if (!visited.has(k)) {
        visited.add(k);
        queue.push([nx, ny]);
      }
    }
  }

  if (roomTiles.length < def.minTiles) {
    return { ok: false, reason: `${def.name}内部空间至少需要 ${def.minTiles} 格` };
  }
  if (adjacentDoors.length === 0) {
    return { ok: false, reason: `请先为该封闭房间安装门禁再划定${def.name}` };
  }

  let x1 = Infinity, y1 = Infinity, x2 = -Infinity, y2 = -Infinity;
  roomTiles.forEach(([rx, ry]) => {
    x1 = Math.min(x1, rx);
    y1 = Math.min(y1, ry);
    x2 = Math.max(x2, rx);
    y2 = Math.max(y2, ry);
    if (roomType === 'power' && world.tiles[ry][rx] === T_FLOOR) world.tiles[ry][rx] = T_UTILITY;
    else if (roomType === 'medical' && world.tiles[ry][rx] === T_FLOOR) world.tiles[ry][rx] = T_MEDICAL;
  });

  if (!Array.isArray(world.rooms)) world.rooms = [];
  const count = world.rooms.filter((r) => r.type === roomType).length + 1;
  const room = {
    id: `${def.codePrefix}-${String(count).padStart(2, '0')}`,
    type: roomType,
    x1,
    y1,
    x2,
    y2,
    tiles: roomTiles.map(([x, y]) => [x, y]),
    doorTiles: adjacentDoors.map((d) => [d.tx, d.ty]),
  };
  world.rooms.push(room);
  return { ok: true, room };
}
