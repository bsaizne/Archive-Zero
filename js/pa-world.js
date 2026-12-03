/* ARCHIVE ZERO v0.9.0 — Prison-Architect Style 2D Top-Down Tilemap, Power Grid, Room Enclosure & A* Pathfinder */

export const TILE_SIZE = 36;
export const GRID_W = 42;
export const GRID_H = 26;

// Floor / Wall Tile Types
export const T_BEDROCK = 0;   // Unexcavated underground rock
export const T_FLOOR = 1;     // Poured concrete corridor / room floor
export const T_WALL = 2;      // Thick structural reinforced concrete wall
export const T_ISOLATION = 3; // Lead-shielded floor (blocks memetic spread & reduces pressure)
export const T_CELL_FLOOR = 4;// Containment cell painted concrete slab
export const T_UTILITY = 5;   // Power/Command industrial floor
export const T_MEDICAL = 6;   // Rest & Psych ward clean tile

export const DOOR_SPECS = {
  std:    { id: 'std',    name: '普通安保门', cost: 25, maxHp: 90,  powered: false, color: '#8a929e' },
  blast:  { id: 'blast',  name: '重型防爆门', cost: 60, maxHp: 260, powered: false, color: '#c48f32' },
  remote: { id: 'remote', name: '远程电控闸', cost: 90, maxHp: 380, powered: true,  color: '#2c8a92' },
};

export const OBJECT_SPECS = {
  generator: { id: 'generator', name: '站点主发电机', cost: 120, reqTech: null, powerSource: true,  radius: 0,   maxHp: 180 },
  sra:       { id: 'sra',       name: '斯克兰顿稳定锚', cost: 75,  reqTech: 'R1', needsPower: true,   radius: 5.8, maxHp: 120 },
  faraday:   { id: 'faraday',   name: '法拉第屏蔽笼',   cost: 70,  reqTech: 'M1', needsPower: true,   radius: 5.2, maxHp: 120 },
  bed:       { id: 'bed',       name: '心理休养床',     cost: 80,  reqTech: null, needsPower: false,  radius: 0,   maxHp: 100 },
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

  // 1. Main Underground Facility Shell (x: 2..39, y: 2..20 — leaving y:21..24 as expansion bedrock!)
  hollowBox(2, 2, 39, 19, T_FLOOR, T_WALL);

  // 2. North Core Rooms (y: 2..7)
  // Power Station (x: 2..11, y: 2..7)
  hollowBox(2, 2, 11, 7, T_UTILITY);
  // Central Command & Guard Ready Hall (x: 11..29, y: 2..7)
  hollowBox(11, 2, 29, 7, T_FLOOR);
  // Medical & Psych Rest Ward (x: 29..39, y: 2..7)
  hollowBox(29, 2, 39, 7, T_MEDICAL);

  // 3. Main Horizontal Spine Corridor runs at y = 8..10 across the whole facility!
  fillRect(3, 8, 38, 10, T_FLOOR);

  // 4. Bulkhead Choke Walls separating West Wing (B1), Central Hub, and East Wing (B2)!
  // Left Bulkhead Wall at x = 15 (y: 8..19)
  fillRect(15, 8, 15, 19, T_WALL);
  // Right Bulkhead Wall at x = 26 (y: 8..19)
  fillRect(26, 8, 26, 19, T_WALL);

  // Central Security Lobby & Entrance Airlock (x: 16..25, y: 8..19)
  fillRect(16, 8, 25, 18, T_FLOOR);
  // Entrance Airlock hallway at bottom center (x: 19..22, y: 19..23)
  hollowBox(18, 19, 23, 24, T_FLOOR);
  tiles[19][20] = T_FLOOR;
  tiles[19][21] = T_FLOOR;
  tiles[24][20] = T_FLOOR;
  tiles[24][21] = T_FLOOR;

  // 5. West Wing — B1 Observation Containment Cells (4 cells: 2x2 grid in x:2..15, y:11..19)
  // Upper row: y:11..15 -> Cell 1 (x:2..8), Cell 2 (x:8..15)
  // Corridor: y:15 is wall, wait -> let's put 4 cells cleanly opening onto the y=8..10 corridor & y=14..15 lower corridor!
  // Actually: 2 cells opening UP onto y=8..10 corridor (y:11..14) + 2 cells below (y:15..19) with a clean vertical corridor at x=8..9!
  // Let's make West Wing super crisp & spacious:
  // Vertical wing corridor at x: 8..9 (y: 8..18)
  // Left column of 2 cells: x: 2..7 (CELL-01 y:11..14, CELL-02 y:15..19)
  // Right column of 2 cells: x: 10..15 (CELL-03 y:11..14, CELL-04 y:15..19)
  fillRect(3, 8, 14, 18, T_FLOOR);
  hollowBox(2, 10, 7, 14, T_CELL_FLOOR);  // CELL-01
  hollowBox(2, 14, 7, 19, T_CELL_FLOOR);  // CELL-02
  hollowBox(10, 10, 15, 14, T_CELL_FLOOR);// CELL-03
  hollowBox(10, 14, 15, 19, T_CELL_FLOOR);// CELL-04

  // 6. East Wing — B2 Double-Lead Shielded Isolation Cells (mirror of West Wing!)
  // Vertical wing corridor at x: 32..33 (y: 8..18)
  // Left column of 2 cells: x: 26..31 (CELL-05 y:10..14, CELL-06 y:14..19)
  // Right column of 2 cells: x: 34..39 (CELL-07 y:10..14, CELL-08 y:14..19)
  fillRect(27, 8, 38, 18, T_ISOLATION);
  hollowBox(26, 10, 31, 14, T_ISOLATION); // CELL-05
  hollowBox(26, 14, 31, 19, T_ISOLATION); // CELL-06
  hollowBox(34, 10, 39, 14, T_ISOLATION); // CELL-07
  hollowBox(34, 14, 39, 19, T_ISOLATION); // CELL-08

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
  addDoor(8, 7, 'blast', 'h', '发电室门');
  addDoor(20, 7, 'std', 'h', '大厅门');
  addDoor(33, 7, 'std', 'h', '休养室门');

  // Wing Chokepoint Remote Powered Bulkhead Gates! (Key tactical lockdown points!)
  addDoor(15, 9, 'remote', 'v', 'B1 远程防爆闸');
  addDoor(26, 9, 'remote', 'v', 'B2 远程防爆闸');

  // Entrance Security Gate
  addDoor(20, 19, 'blast', 'h', '站点入口闸');
  addDoor(21, 19, 'blast', 'h', '站点入口闸');

  // B1 Cell Doors (opening into x=8..9 vertical corridor!)
  addDoor(7, 12, 'blast', 'v', 'B1-01 舱门');
  addDoor(7, 16, 'std',   'v', 'B1-02 舱门');
  addDoor(10, 12, 'std',  'v', 'B1-03 舱门');
  addDoor(10, 16, 'std',  'v', 'B1-04 舱门');

  // B2 Isolation Cell Doors (opening into x=32..33 vertical corridor!)
  addDoor(31, 12, 'blast', 'v', 'B2-01 舱门');
  addDoor(31, 16, 'blast', 'v', 'B2-02 舱门');
  addDoor(34, 12, 'blast', 'v', 'B2-03 舱门');
  addDoor(34, 16, 'blast', 'v', 'B2-04 舱门');

  // 8. Designated Containment Cells (8 initial cells — players can build & zone MORE!)
  const cells = [
    { id: 'B1-01', wing: 'B1', isolated: false, x1: 3, y1: 11, x2: 6, y2: 13, doorX: 7,  doorY: 12, anomaly: null },
    { id: 'B1-02', wing: 'B1', isolated: false, x1: 3, y1: 15, x2: 6, y2: 18, doorX: 7,  doorY: 16, anomaly: null },
    { id: 'B1-03', wing: 'B1', isolated: false, x1: 11, y1: 11, x2: 14, y2: 13, doorX: 10, doorY: 12, anomaly: null },
    { id: 'B1-04', wing: 'B1', isolated: false, x1: 11, y1: 15, x2: 14, y2: 18, doorX: 10, doorY: 16, anomaly: null },
    { id: 'B2-01', wing: 'B2', isolated: true,  x1: 27, y1: 11, x2: 30, y2: 13, doorX: 31, doorY: 12, anomaly: null },
    { id: 'B2-02', wing: 'B2', isolated: true,  x1: 27, y1: 15, x2: 30, y2: 18, doorX: 31, doorY: 16, anomaly: null },
    { id: 'B2-03', wing: 'B2', isolated: true,  x1: 35, y1: 11, x2: 38, y2: 13, doorX: 34, doorY: 12, anomaly: null },
    { id: 'B2-04', wing: 'B2', isolated: true,  x1: 35, y1: 15, x2: 38, y2: 18, doorX: 34, doorY: 16, anomaly: null },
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
      x: 4.5,
      y: 12.2,
      vx: 0,
      vy: 0,
      anomalyData: a,
      antimemeState: null,
    };
  }

  // 9. Placed Functional Objects (Generator, Starting SRA Anchor, 2 Medical Rest Beds)
  const objects = [
    { id: 'obj-gen-1', type: 'generator', tx: 5, ty: 4, hp: 180, maxHp: 180, damaged: false, powered: true },
    { id: 'obj-sra-1', type: 'sra',       tx: 8, ty: 12, hp: 120, maxHp: 120, damaged: false, powered: true },
    { id: 'obj-bed-1', type: 'bed',       tx: 32, ty: 4, hp: 100, maxHp: 100, damaged: false, powered: true, occupantId: null },
    { id: 'obj-bed-2', type: 'bed',       tx: 36, ty: 4, hp: 100, maxHp: 100, damaged: false, powered: true, occupantId: null },
  ];

  // 10. Pre-wired Power Cables connecting Generator (5,4) -> Corridor Spine -> B1 SRA & Both Remote Bulkhead Gates!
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
  layCable(5, 4, 8, 9);
  layCable(8, 9, 8, 12);   // Powers starting SRA in B1!
  layCable(8, 9, 26, 9);   // Runs across central spine, powering BOTH B1 (15,9) and B2 (26,9) Remote Bulkhead Gates!
  layCable(26, 9, 32, 9);  // Ready power stub into East Wing (B2)!

  const world = {
    width: GRID_W,
    height: GRID_H,
    tiles,
    cables,
    powered,
    doors,
    cells,
    objects,
    lockdown: false,
  };

  recomputePowerGrid(world);
  return world;
}

/* BFS Power Grid Propagation from Intact Generators through Cables */
export function recomputePowerGrid(world) {
  for (let y = 0; y < GRID_H; y++) {
    world.powered[y].fill(0);
  }
  const queue = [];
  const visited = new Uint8Array(GRID_W * GRID_H);

  world.objects.forEach((obj) => {
    if (obj.type === 'generator' && !obj.damaged) {
      // Generator energizes its own 3x3 neighborhood + connected cables
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const nx = obj.tx + dx;
          const ny = obj.ty + dy;
          if (!inBounds(nx, ny)) continue;
          const idx = ny * GRID_W + nx;
          if (!visited[idx]) {
            visited[idx] = 1;
            world.powered[ny][nx] = 1;
            if (world.cables[ny][nx] || (dx === 0 && dy === 0)) {
              queue.push([nx, ny]);
            }
          }
        }
      }
    }
  });

  const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  let head = 0;
  while (head < queue.length) {
    const [cx, cy] = queue[head++];
    for (const [dx, dy] of dirs) {
      const nx = cx + dx;
      const ny = cy + dy;
      if (!inBounds(nx, ny)) continue;
      const idx = ny * GRID_W + nx;
      if (visited[idx]) continue;
      if (world.cables[ny][nx]) {
        visited[idx] = 1;
        world.powered[ny][nx] = 1;
        queue.push([nx, ny]);
      }
    }
  }

  // Update power state on every Door & Object (powered if on or 1-tile adjacent to powered cable!)
  const hasAdjacentPower = (tx, ty) => {
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const nx = tx + dx;
        const ny = ty + dy;
        if (inBounds(nx, ny) && world.powered[ny][nx]) return true;
      }
    }
    return false;
  };

  world.doors.forEach((d) => {
    d.powered = hasAdjacentPower(d.tx, d.ty);
  });
  world.objects.forEach((o) => {
    if (o.type === 'generator') o.powered = !o.damaged;
    else o.powered = !o.damaged && hasAdjacentPower(o.tx, o.ty);
  });
}

export function getDoorAt(world, tx, ty) {
  return world.doors.find((d) => d.tx === tx && d.ty === ty) || null;
}

export function getObjectAt(world, tx, ty) {
  return world.objects.find((o) => o.tx === tx && o.ty === ty) || null;
}

export function getCellAt(world, tx, ty) {
  return world.cells.find((c) => tx >= c.x1 && tx <= c.x2 && ty >= c.y1 && ty <= c.y2) || null;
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
  if (door.mode === 'locked') return true;
  if (world.lockdown && (door.type === 'blast' || door.type === 'remote')) {
    // During LOCKDOWN, Blast & Remote doors hold shut until opened/overridden!
    return true;
  }
  return false;
}

/* Fast Grid A* Pathfinder (returns array of { tx, ty } waypoints, or null if unreachable) */
export function findPath(world, sx, sy, gx, gy, { actorKind = 'staff', allowBashDoors = false, maxSteps = 550 } = {}) {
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

  const startIdx = startY * GRID_W + startX;
  const goalIdx = goalY * GRID_W + goalX;
  gScore[startIdx] = 0;

  // Lightweight binary min-heap for instant 60fps pathfinding
  const open = [{ idx: startIdx, f: Math.abs(goalX - startX) + Math.abs(goalY - startY) }];
  const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  let expanded = 0;

  while (open.length > 0 && expanded < maxSteps) {
    expanded += 1;
    // Pop min f
    let bestI = 0;
    for (let i = 1; i < open.length; i++) {
      if (open[i].f < open[bestI].f) bestI = i;
    }
    const cur = open.splice(bestI, 1)[0];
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
    if (closed[cur.idx]) continue;
    closed[cur.idx] = 1;

    const cx = cur.idx % GRID_W;
    const cy = Math.floor(cur.idx / GRID_W);

    for (const [dx, dy] of dirs) {
      const nx = cx + dx;
      const ny = cy + dy;
      if (!inBounds(nx, ny)) continue;
      const nIdx = ny * GRID_W + nx;
      if (closed[nIdx]) continue;

      const t = world.tiles[ny][nx];
      if (t === T_WALL || t === T_BEDROCK) continue;

      let stepCost = 1;
      const door = getDoorAt(world, nx, ny);
      if (door) {
        const blocked = isDoorBlocking(world, door, actorKind);
        if (blocked) {
          if (!allowBashDoors) continue;
          // Breached monsters prefer open paths, but will bash doors if needed
          stepCost = door.type === 'remote' ? 14 : door.type === 'blast' ? 9 : 4;
        } else {
          stepCost = 1.4;
        }
      }

      const candG = gScore[cur.idx] + stepCost;
      if (candG < gScore[nIdx]) {
        cameFrom[nIdx] = cur.idx;
        gScore[nIdx] = candG;
        const h = Math.abs(goalX - nx) + Math.abs(goalY - ny);
        open.push({ idx: nIdx, f: candG + h });
      }
    }
  }
  return null;
}

/* Flood-fill enclosed room detection so players can build & zone custom Containment Cells! */
export function tryZoneContainmentCell(world, tx, ty) {
  if (!inBounds(tx, ty)) return { ok: false, reason: '超出建筑边界' };
  const t = world.tiles[ty][tx];
  if (t === T_WALL || t === T_BEDROCK) return { ok: false, reason: '请点击房间内部地板来划定收容室' };
  if (getCellAt(world, tx, ty)) return { ok: false, reason: '该区域已经是收容室' };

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
      if (door) {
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
    anomaly: null,
  };
  world.cells.push(cell);
  return { ok: true, cell };
}
