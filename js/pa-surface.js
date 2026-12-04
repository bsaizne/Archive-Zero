/* ARCHIVE ZERO — Surface floor G0 (M1 data layer, M4 pre-placed content, M7 outdoor palette).
   state.world stays the underground B1 site; state.surface is the pre-placed, non-buildable
   surface area: the headhouse around the main shaft, roads, guard posts, helipad, motor pool,
   the evacuation point, a pond and decorative vegetation. Floor switching and cross-floor
   movement arrived in M2 and M3. */

import {
  GRID_W, GRID_H, T_GROUND, T_ROAD, T_FLOOR, T_WALL, T_PAVING, T_DIRT, T_WATER,
  DOOR_SPECS, OBJECT_SPECS, getPortalsForFloor,
} from './pa-world.js';
import { FLOOR_G0 } from './floors.js';

/* M4: labelled surface zones. The framework stage keeps them pre-placed and non-buildable. */
export const SURFACE_FEATURES = [
  { id: 'admin', kind: 'admin', label: 'ADMIN // 行政区', x: 22, y: 14, w: 13, h: 13 },
  { id: 'gate-south', kind: 'guardpost', label: '南门岗哨', x: 30, y: 74, w: 3, h: 3 },
  { id: 'gate-west', kind: 'guardpost', label: '西门岗哨', x: 3, y: 43, w: 3, h: 3 },
  { id: 'gate-east', kind: 'guardpost', label: '东门岗哨', x: 94, y: 43, w: 3, h: 3 },
  { id: 'motorpool', kind: 'motorpool', label: 'MOTOR POOL // 车队', x: 8, y: 43, w: 14, h: 10 },
  { id: 'helipad', kind: 'helipad', label: 'HELIPAD // 直升机坪', x: 64, y: 43, w: 9, h: 9 },
  { id: 'evac', kind: 'evac', label: 'EVAC // 撤离点', x: 76, y: 10, w: 12, h: 8 },
];

/* M5: GoI raids breach the surface gates; each gate sits on the road at the map edge. */
export const SURFACE_GATES = {
  south: { id: 'south', label: '南门', x: 28.5, y: 78.5, angle: -Math.PI / 2 },
  west: { id: 'west', label: '西门', x: 2.5, y: 41.5, angle: 0 },
  east: { id: 'east', label: '东门', x: 97.5, y: 41.5, angle: Math.PI },
};

export function getSurfaceGate(id = 'south') {
  return SURFACE_GATES[id] || SURFACE_GATES.south;
}

/* M7: decorative vegetation and rocks. Purely visual — they never block routing. */
export const SURFACE_DECOR = [
  { kind: 'tree', tx: 10, ty: 8 }, { kind: 'tree', tx: 14, ty: 12 }, { kind: 'tree', tx: 18, ty: 6 },
  { kind: 'tree', tx: 40, ty: 8 }, { kind: 'tree', tx: 46, ty: 12 }, { kind: 'tree', tx: 52, ty: 6 },
  { kind: 'tree', tx: 58, ty: 14 }, { kind: 'tree', tx: 66, ty: 8 }, { kind: 'tree', tx: 10, ty: 30 },
  { kind: 'tree', tx: 16, ty: 34 }, { kind: 'tree', tx: 40, ty: 30 }, { kind: 'tree', tx: 48, ty: 34 },
  { kind: 'tree', tx: 56, ty: 28 }, { kind: 'tree', tx: 90, ty: 30 }, { kind: 'tree', tx: 12, ty: 62 },
  { kind: 'tree', tx: 18, ty: 68 }, { kind: 'tree', tx: 34, ty: 64 }, { kind: 'tree', tx: 52, ty: 70 },
  { kind: 'tree', tx: 60, ty: 62 }, { kind: 'tree', tx: 88, ty: 58 }, { kind: 'tree', tx: 94, ty: 64 },
  { kind: 'tree', tx: 72, ty: 60 }, { kind: 'tree', tx: 24, ty: 72 }, { kind: 'tree', tx: 20, ty: 76 },
  { kind: 'bush', tx: 6, ty: 20 }, { kind: 'bush', tx: 36, ty: 30 }, { kind: 'bush', tx: 62, ty: 22 },
  { kind: 'bush', tx: 86, ty: 24 }, { kind: 'bush', tx: 30, ty: 58 }, { kind: 'bush', tx: 50, ty: 52 },
  { kind: 'rock', tx: 44, ty: 56 }, { kind: 'rock', tx: 58, ty: 44 }, { kind: 'rock', tx: 26, ty: 50 },
];

function buildSurfaceLayout() {
  const tiles = Array.from({ length: GRID_H }, () => new Uint8Array(GRID_W).fill(T_GROUND));
  const doors = [];
  const objects = [];
  const fillRect = (x1, y1, x2, y2, type) => {
    for (let y = y1; y <= y2; y += 1) {
      for (let x = x1; x <= x2; x += 1) {
        if (x >= 0 && y >= 0 && x < GRID_W && y < GRID_H) tiles[y][x] = type;
      }
    }
  };
  const hollowBox = (x1, y1, x2, y2, floorType) => {
    fillRect(x1, y1, x2, y2, T_WALL);
    fillRect(x1 + 1, y1 + 1, x2 - 1, y2 - 1, floorType);
  };
  const addDoor = (tx, ty, type, orient, label) => {
    const spec = DOOR_SPECS[type] || DOOR_SPECS.std;
    tiles[ty][tx] = T_FLOOR;
    doors.push({
      id: `sdoor-${tx}-${ty}`,
      tx,
      ty,
      type,
      orient,
      label,
      hp: spec.maxHp,
      maxHp: spec.maxHp,
      broken: false,
      mode: 'auto',
      openAmt: 0,
      powered: false,
    });
  };

  // Roads: south approach, east-west service road, headhouse-to-evacuation link and its spur.
  fillRect(27, 27, 29, GRID_H - 1, T_ROAD);
  fillRect(2, 40, GRID_W - 3, 42, T_ROAD);
  fillRect(35, 19, 80, 21, T_ROAD);
  fillRect(81, 18, 83, 39, T_ROAD);

  // Administrative headhouse around the main shaft (28,20), with a reception band south of the hall.
  hollowBox(22, 14, 34, 26, T_FLOOR);
  fillRect(23, 22, 26, 22, T_WALL);
  fillRect(30, 22, 33, 22, T_WALL);
  addDoor(28, 26, 'std', 'h', '行政区南门');
  addDoor(22, 20, 'std', 'v', '行政区西门');
  addDoor(34, 20, 'std', 'v', '行政区东门');

  // Guard posts at the three gates.
  hollowBox(30, 74, 32, 76, T_FLOOR);
  addDoor(30, 75, 'std', 'v', '南门岗哨');
  hollowBox(3, 43, 5, 45, T_FLOOR);
  addDoor(4, 43, 'std', 'h', '西门岗哨');
  hollowBox(94, 43, 96, 45, T_FLOOR);
  addDoor(95, 43, 'std', 'h', '东门岗哨');

  // Motor pool garage with three bays facing the service road.
  hollowBox(8, 43, 21, 52, T_PAVING);
  addDoor(11, 43, 'blast', 'h', '车库 1 号门');
  addDoor(14, 43, 'blast', 'h', '车库 2 号门');
  addDoor(17, 43, 'blast', 'h', '车库 3 号门');

  // Helipad slab and the evacuation apron in paving stone.
  fillRect(64, 43, 72, 51, T_PAVING);
  fillRect(76, 10, 87, 17, T_PAVING);

  // Bare soil around the working yards, and a pond south-east of the headhouse.
  fillRect(7, 53, 22, 55, T_DIRT);
  fillRect(63, 52, 73, 53, T_DIRT);
  fillRect(75, 18, 88, 19, T_DIRT);
  fillRect(40, 60, 46, 66, T_WATER);

  // Headhouse security: two cameras and a console, always powered on the surface grid.
  const addObject = (id, type, tx, ty) => {
    const spec = OBJECT_SPECS[type];
    objects.push({ id, type, tx, ty, hp: spec.maxHp, maxHp: spec.maxHp, damaged: false, powered: true });
  };
  addObject('sobj-camera-1', 'camera', 24, 16);
  addObject('sobj-camera-2', 'camera', 32, 16);
  addObject('sobj-security-1', 'security', 28, 16);

  return { tiles, doors, objects };
}

export function createInitialSurfaceWorld() {
  const { tiles, doors, objects } = buildSurfaceLayout();
  return {
    floor: FLOOR_G0,
    width: GRID_W,
    height: GRID_H,
    buildable: false,
    tiles,
    doors,
    cells: [],
    rooms: [],
    objects,
    portals: getPortalsForFloor(FLOOR_G0),
    features: SURFACE_FEATURES.map((feature) => ({ ...feature })),
    decor: SURFACE_DECOR.map((item) => ({ ...item })),
    lockdown: false,
  };
}

/* Snapshot-safe copy: typed tile rows become plain arrays. */
export function serializeSurface(surface) {
  return {
    floor: FLOOR_G0,
    width: GRID_W,
    height: GRID_H,
    buildable: false,
    tiles: surface.tiles.map((row) => Array.from(row)),
    doors: surface.doors || [],
    cells: surface.cells || [],
    rooms: surface.rooms || [],
    objects: surface.objects || [],
    portals: surface.portals || [],
    features: surface.features || [],
    decor: surface.decor || [],
    lockdown: Boolean(surface.lockdown),
  };
}

/* Rebuilds the runtime surface from a validated snapshot; the framework stage stays non-buildable.
   Snapshots written before M4 / M7 carry no features or decor, so the pre-placed content is restored. */
export function deserializeSurface(raw) {
  if (!raw || !Array.isArray(raw.tiles) || raw.tiles.length !== GRID_H) throw new Error('Invalid surface tiles');
  const tiles = raw.tiles.map((row) => {
    if (!Array.isArray(row) || row.length !== GRID_W) throw new Error('Invalid surface tile row');
    return Uint8Array.from(row);
  });
  return {
    floor: FLOOR_G0,
    width: GRID_W,
    height: GRID_H,
    buildable: false,
    tiles,
    doors: Array.isArray(raw.doors) ? raw.doors : [],
    cells: Array.isArray(raw.cells) ? raw.cells : [],
    rooms: Array.isArray(raw.rooms) ? raw.rooms : [],
    objects: Array.isArray(raw.objects) ? raw.objects : [],
    portals: Array.isArray(raw.portals) ? raw.portals : [],
    features: Array.isArray(raw.features) ? raw.features : SURFACE_FEATURES.map((feature) => ({ ...feature })),
    decor: Array.isArray(raw.decor) ? raw.decor : SURFACE_DECOR.map((item) => ({ ...item })),
    lockdown: Boolean(raw.lockdown),
  };
}
