/* ARCHIVE ZERO v0.12.0 — 60fps Prison-Architect Top-Down 2D Canvas Renderer
   Style A Architectural Concrete × Blueprint Palette | ZERO external images, ZERO emojis */

import {
  TILE_SIZE,
  GRID_W,
  GRID_H,
  T_BEDROCK,
  T_FLOOR,
  T_WALL,
  T_ISOLATION,
  T_CELL_FLOOR,
  T_UTILITY,
  T_MEDICAL,
  T_GROUND,
  T_ROAD,
  T_PAVING,
  T_DIRT,
  T_WATER,
  DOOR_SPECS,
  OBJECT_SPECS,
  inBounds,
  getDoorAt,
  getDoorVisualState,
  getCellTiles,
} from './pa-world.js';
import { getAnomalyPalette } from './registries/anomaly-art-registry.js';
import { getRoomTypeDef, getRoomTiles } from './registries/rooms-registry.js';
import { FLOOR_G0 } from './floors.js';

const TIER_COLORS = {
  ZAYIN: '#3d8c6e',
  TETH:  '#2f6db8',
  HE:    '#7d4cc9',
  WAW:   '#cf8a1d',
  ALEPH: '#b52b2b',

};

/* The underground site carries the B1 stencil labels; the surface floor has none until M4. */
export function isSurfaceWorld(world) {
  return Boolean(world) && world.floor === FLOOR_G0;
}

function drawFloorLabels(ctx) {
  const labels = [
    { x: 27.5, y: 32.6, text: 'D-CLASS BLOCK // D 级监舍' },
    { x: 11.5, y: 3.6,  text: 'POWER STATION // 发电室' },
    { x: 27.5, y: 3.6,  text: 'SECURITY HUB // 整备大厅' },
    { x: 43.5, y: 3.6,  text: 'PSYCH WARD // 心理休养室' },
    { x: 12.5, y: 10.6, text: 'B1 · 常规观测翼' },
    { x: 42.5, y: 10.6, text: 'B2 · 双层铅壁隔离翼' },
    { x: 3.5,  y: 8.2,  text: 'WEST AIRLOCK // 西侧突袭气闸' },
    { x: 52.5, y: 8.2,  text: 'EAST AIRLOCK // 东侧突袭气闸' },
    { x: 27.5, y: 31.3, text: 'SITE-09 SOUTH AIRLOCK // 南侧主气闸' },
    { x: 12.5, y: 29.2, text: 'SOUTH EXPANSION BEDROCK // 南部可扩建基岩区' },
    { x: 42.5, y: 29.2, text: 'SOUTH EXPANSION BEDROCK // 南部可扩建基岩区' },
  ];
  ctx.save();
  ctx.font = 'bold 10px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(38, 50, 68, 0.56)';
  labels.forEach((l) => {
    ctx.fillText(l.text, l.x * TILE_SIZE, l.y * TILE_SIZE);
  });
  ctx.restore();
}

/* M6: base materials in the Prison Architect tradition — one readable material per tile type with
   deterministic per-tile variation, so large floors never look flat. Style A keeps the paper palette:
   every detail is a tone shift or ink hatching, never an image. */
const MATERIAL_TONES = {
  [T_BEDROCK]: ['#d8d2c3', '#d4cebf', '#dad5c7', '#d1cbbb'],
  [T_FLOOR]: ['#e5e0d4', '#e3ded1', '#e7e2d7', '#e1dccd'],
  [T_CELL_FLOOR]: ['#d8d3c5', '#d6d1c2', '#dad5c8', '#d4cfc0'],
  [T_ISOLATION]: ['#cfd9e3', '#ccd7e1', '#d2dce6', '#c9d4de'],
  [T_UTILITY]: ['#dad4c2', '#d8d2bf', '#dcd6c5', '#d5cfbc'],
  [T_MEDICAL]: ['#e2efe9', '#dfede6', '#e4f0eb', '#ddebe4'],
  // Surface palette follows Prison Architect's outdoor separation: grass, soil, paving, asphalt, water.
  [T_GROUND]: ['#a9b97f', '#a3b478', '#aebd85', '#9eb071'],
  [T_DIRT]: ['#c9b48e', '#c4ae87', '#cdb993', '#c0aa82'],
  [T_PAVING]: ['#d2cec3', '#cdc9be', '#d5d1c7', '#cac6ba'],
  [T_ROAD]: ['#5d5f63', '#595b5f', '#616367', '#56585c'],
  [T_WATER]: ['#8fb3c4', '#8aafc0', '#94b8c9', '#86abbd'],
};

function tileHash(x, y) {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263)) ^ 0x5bf03635;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return (h ^ (h >>> 16)) >>> 0;
}

function drawSpeckles(ctx, px, py, S, hash, count, color, size) {
  ctx.fillStyle = color;
  for (let i = 0; i < count; i += 1) {
    const sx = px + 3 + ((hash >>> (i * 3)) % (S - 8));
    const sy = py + 3 + ((hash >>> (i * 3 + 2)) % (S - 8));
    ctx.fillRect(sx, sy, size, size);
  }
}

/* Paints one tile of the given material; walls are left to the wall pass. */
export function drawMaterialTile(ctx, tiles, x, y, S) {
  const type = tiles[y][x];
  if (type === T_WALL) return;
  const tones = MATERIAL_TONES[type];
  if (!tones) return;
  const px = x * S;
  const py = y * S;
  const hash = tileHash(x, y);
  const variant = hash & 3;
  ctx.fillStyle = tones[variant];
  ctx.fillRect(px, py, S, S);

  if (type === T_BEDROCK) {
    // Unexcavated rock: strata hatching and grit.
    ctx.strokeStyle = 'rgba(54, 72, 96, 0.14)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let i = 0; i < 3; i += 1) {
      const oy = py + 7 + i * 10 + variant * 2;
      const ox = px + 4 + ((hash >>> (i * 4)) % 10);
      ctx.moveTo(ox, oy + 6);
      ctx.lineTo(ox + 12, oy);
    }
    ctx.stroke();
    drawSpeckles(ctx, px, py, S, hash, 3, 'rgba(54, 72, 96, 0.09)', 2);
    ctx.strokeStyle = 'rgba(54, 72, 96, 0.07)';
    ctx.strokeRect(px + 0.5, py + 0.5, S - 1, S - 1);
    return;
  }
  if (type === T_FLOOR) {
    // Poured concrete: expansion joints, aggregate speckle and the odd hairline crack.
    ctx.strokeStyle = 'rgba(34, 27, 37, 0.065)';
    ctx.lineWidth = 1;
    ctx.strokeRect(px + 0.5, py + 0.5, S - 1, S - 1);
    drawSpeckles(ctx, px, py, S, hash, 3, 'rgba(34, 27, 37, 0.05)', 2);
    if (variant === 0) {
      ctx.strokeStyle = 'rgba(34, 27, 37, 0.11)';
      ctx.beginPath();
      ctx.moveTo(px + 6 + (hash % 6), py + 8);
      ctx.lineTo(px + 14 + (hash % 5), py + 17);
      ctx.lineTo(px + 11 + (hash % 7), py + 27);
      ctx.stroke();
    }
    return;
  }
  if (type === T_CELL_FLOOR) {
    // Painted containment slab: inset border and stencil ticks.
    ctx.strokeStyle = 'rgba(34, 27, 37, 0.08)';
    ctx.lineWidth = 1;
    ctx.strokeRect(px + 0.5, py + 0.5, S - 1, S - 1);
    ctx.strokeStyle = 'rgba(34, 27, 37, 0.11)';
    ctx.strokeRect(px + 4.5, py + 4.5, S - 9, S - 9);
    drawSpeckles(ctx, px, py, S, hash, 2, 'rgba(34, 27, 37, 0.05)', 2);
    return;
  }
  if (type === T_ISOLATION) {
    // Lead-shielded plate: crosshatch and corner rivets.
    ctx.strokeStyle = 'rgba(47, 90, 140, 0.15)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(px + 4, py + S - 4); ctx.lineTo(px + S - 4, py + 4);
    ctx.moveTo(px + 4, py + 14); ctx.lineTo(px + 14, py + 4);
    ctx.moveTo(px + S - 14, py + S - 4); ctx.lineTo(px + S - 4, py + S - 14);
    ctx.stroke();
    ctx.fillStyle = 'rgba(47, 90, 140, 0.32)';
    ctx.fillRect(px + 4, py + 4, 2, 2);
    ctx.fillRect(px + S - 6, py + 4, 2, 2);
    ctx.fillRect(px + 4, py + S - 6, 2, 2);
    ctx.fillRect(px + S - 6, py + S - 6, 2, 2);
    ctx.strokeStyle = 'rgba(47, 90, 140, 0.14)';
    ctx.strokeRect(px + 0.5, py + 0.5, S - 1, S - 1);
    return;
  }
  if (type === T_UTILITY) {
    // Industrial floor: amber seal coat and diamond-plate studs.
    ctx.fillStyle = 'rgba(167, 119, 47, 0.06)';
    ctx.fillRect(px + 2, py + 2, S - 4, S - 4);
    ctx.fillStyle = 'rgba(167, 119, 47, 0.2)';
    for (let i = 0; i < 4; i += 1) {
      ctx.fillRect(px + 8 + (i % 2) * 18, py + 8 + Math.floor(i / 2) * 18, 2, 2);
    }
    return;
  }
  if (type === T_MEDICAL) {
    // Clean ward tile: quarter joints and a faint cross on every fourth tile.
    ctx.strokeStyle = 'rgba(47, 125, 100, 0.1)';
    ctx.lineWidth = 1;
    ctx.strokeRect(px + 0.5, py + 0.5, S - 1, S - 1);
    ctx.beginPath();
    ctx.moveTo(px + S / 2, py + 1); ctx.lineTo(px + S / 2, py + S - 1);
    ctx.moveTo(px + 1, py + S / 2); ctx.lineTo(px + S - 1, py + S / 2);
    ctx.stroke();
    if (variant === 0) {
      ctx.fillStyle = 'rgba(47, 125, 100, 0.2)';
      ctx.fillRect(px + S / 2 - 5, py + S / 2 - 1, 10, 2);
      ctx.fillRect(px + S / 2 - 1, py + S / 2 - 5, 2, 10);
    }
    return;
  }
  if (type === T_GROUND) {
    // Grass: no grid at all, just blade clusters so the lawn reads as one continuous field.
    ctx.strokeStyle = 'rgba(52, 74, 44, 0.34)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let i = 0; i < 3; i += 1) {
      const gx = px + 5 + ((hash >>> (i * 4)) % (S - 12));
      const gy = py + 9 + ((hash >>> (i * 4 + 2)) % (S - 16));
      ctx.moveTo(gx, gy + 5); ctx.lineTo(gx - 2, gy);
      ctx.moveTo(gx + 3, gy + 5); ctx.lineTo(gx + 3, gy - 1);
      ctx.moveTo(gx + 6, gy + 5); ctx.lineTo(gx + 8, gy);
    }
    ctx.stroke();
    drawSpeckles(ctx, px, py, S, hash, 3, 'rgba(52, 74, 44, 0.14)', 2);
    return;
  }
  if (type === T_DIRT) {
    // Bare soil: pebbles and a darker blotch.
    drawSpeckles(ctx, px, py, S, hash, 5, 'rgba(92, 70, 44, 0.28)', 2);
    ctx.fillStyle = 'rgba(92, 70, 44, 0.12)';
    ctx.fillRect(px + 4 + (hash % 8), py + 6 + ((hash >>> 3) % 8), 14, 9);
    return;
  }
  if (type === T_PAVING) {
    // Paving stone: two courses of offset slabs with inked joints.
    ctx.strokeStyle = 'rgba(34, 27, 37, 0.16)';
    ctx.lineWidth = 1;
    ctx.strokeRect(px + 0.5, py + 0.5, S - 1, S - 1);
    const seam = px + ((variant % 2) ? S * 0.25 : S * 0.75);
    const seam2 = seam + S / 2 > px + S - 1 ? seam - S / 2 : seam + S / 2;
    ctx.beginPath();
    ctx.moveTo(px, py + S / 2); ctx.lineTo(px + S, py + S / 2);
    ctx.moveTo(seam, py); ctx.lineTo(seam, py + S / 2);
    ctx.moveTo(seam2, py + S / 2); ctx.lineTo(seam2, py + S);
    ctx.stroke();
    return;
  }
  if (type === T_WATER) {
    // Water: ripple arcs and a darker bank against anything that is not water.
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let i = 0; i < 2; i += 1) {
      const wx = px + 7 + ((hash >>> (i * 5)) % 12);
      const wy = py + 11 + i * 12;
      ctx.moveTo(wx, wy);
      ctx.quadraticCurveTo(wx + 6, wy - 4, wx + 12, wy);
    }
    ctx.stroke();
    const isWater = (tx, ty) => tx >= 0 && ty >= 0 && tx < GRID_W && ty < GRID_H && tiles[ty][tx] === T_WATER;
    ctx.fillStyle = 'rgba(40, 70, 86, 0.3)';
    if (!isWater(x - 1, y)) ctx.fillRect(px, py, 2, S);
    if (!isWater(x + 1, y)) ctx.fillRect(px + S - 2, py, 2, S);
    if (!isWater(x, y - 1)) ctx.fillRect(px, py, S, 2);
    if (!isWater(x, y + 1)) ctx.fillRect(px, py + S - 2, S, 2);
    return;
  }
  // Asphalt: grit, a paving-stone sidewalk band against anything that is not road, and lane dashes on straight runs.
  drawSpeckles(ctx, px, py, S, hash, 4, 'rgba(255, 255, 255, 0.06)', 2);
  const isRoad = (tx, ty) => tx >= 0 && ty >= 0 && tx < GRID_W && ty < GRID_H && tiles[ty][tx] === T_ROAD;
  const left = isRoad(x - 1, y);
  const right = isRoad(x + 1, y);
  const up = isRoad(x, y - 1);
  const down = isRoad(x, y + 1);
  ctx.fillStyle = '#cfcbc0';
  if (!left) ctx.fillRect(px, py, 7, S);
  if (!right) ctx.fillRect(px + S - 7, py, 7, S);
  if (!up) ctx.fillRect(px, py, S, 7);
  if (!down) ctx.fillRect(px, py + S - 7, S, 7);
  ctx.fillStyle = 'rgba(34, 27, 37, 0.3)';
  if (!left) ctx.fillRect(px + 6, py, 1, S);
  if (!right) ctx.fillRect(px + S - 7, py, 1, S);
  if (!up) ctx.fillRect(px, py + 6, S, 1);
  if (!down) ctx.fillRect(px, py + S - 7, S, 1);
  let dash = null;
  if (left && right && !up && !down) dash = 'h';
  else if (up && down && !left && !right) dash = 'v';
  else if (left && right && up && down) {
    const wide = isRoad(x - 2, y) && isRoad(x + 2, y);
    const tall = isRoad(x, y - 2) && isRoad(x, y + 2);
    if (wide && !tall) dash = 'h';
    else if (tall && !wide) dash = 'v';
  }
  if (dash === 'h') {
    ctx.fillStyle = 'rgba(244, 240, 228, 0.9)';
    ctx.fillRect(px + S * 0.25, py + S / 2 - 1, S * 0.5, 2);
  } else if (dash === 'v') {
    ctx.fillStyle = 'rgba(244, 240, 228, 0.9)';
    ctx.fillRect(px + S / 2 - 1, py + S * 0.25, 2, S * 0.5);
  }
}

/* Static terrain for one tile: its material, its wall, or the shadow a wall above casts onto it.
   Every tile fully covers its own cell, so repainting a subset is identical to a full pass. */
function paintWallShadow(ctx, x, y, S) {
  const px = x * S;
  const py = y * S;
  const grad = ctx.createLinearGradient(px, py, px, py + 9);
  grad.addColorStop(0, 'rgba(20, 18, 28, 0.28)');
  grad.addColorStop(1, 'rgba(20, 18, 28, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(px, py, S, 9);
}

function paintWall(ctx, tiles, x, y, S) {
  const px = x * S;
  const py = y * S;
  const southIsWall = inBounds(x, y + 1) && tiles[y + 1][x] === T_WALL;
  ctx.fillStyle = (tileHash(x, y) & 1) ? '#3b424d' : '#3e4551';
  ctx.fillRect(px, py, S, S);
  ctx.fillStyle = '#4e5766';
  ctx.fillRect(px + 2, py + 2, S - 4, southIsWall ? S - 2 : S - 8);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
  ctx.fillRect(px + 2, py + S / 2, S - 4, 1);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
  ctx.fillRect(px + 7, py + 7, 2, 2);
  ctx.fillRect(px + S - 9, py + 7, 2, 2);
  if (!southIsWall) {
    ctx.fillStyle = '#252a33';
    ctx.fillRect(px, py + S - 6, S, 6);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
    ctx.fillRect(px, py + S - 7, S, 1);
  }
}

export function paintStaticTile(ctx, tiles, x, y, S) {
  drawMaterialTile(ctx, tiles, x, y, S);
  if (tiles[y][x] === T_WALL) paintWall(ctx, tiles, x, y, S);
  else if (y > 0 && tiles[y - 1][x] === T_WALL) paintWallShadow(ctx, x, y, S);
}

/* A changed tile can alter its neighbours' look (wall shadows, road dashes, water banks),
   so the two-tile neighbourhood around it is marked for repaint. */
export function markDirtyAround(dirty, x, y) {
  for (let yy = Math.max(0, y - 2); yy <= Math.min(GRID_H - 1, y + 2); yy += 1) {
    for (let xx = Math.max(0, x - 2); xx <= Math.min(GRID_W - 1, x + 2); xx += 1) dirty[yy * GRID_W + xx] = 1;
  }
}

export function drawTilesAndWalls(ctx, world, tick, { staticOnly = false, dynamicOnly = false } = {}) {
  const S = TILE_SIZE;
  const { tiles } = world;

  // 1. Static terrain pass, one tile at a time
  if (!dynamicOnly) for (let y = 0; y < GRID_H; y += 1) {
    for (let x = 0; x < GRID_W; x += 1) paintStaticTile(ctx, tiles, x, y, S);
  }

  // 2. Containment Cell Stencil Framing & Hazard Corner Brackets
  const prevTextAlign = ctx.textAlign;
  const prevTextBaseline = ctx.textBaseline;
  if (!staticOnly) world.cells.forEach((cell) => {
    const roomTiles = getCellTiles(cell);
    const roomKeys = new Set(roomTiles.map(([x, y]) => x + ',' + y));
    const anchor = [...roomTiles].sort((a, b) => a[1] - b[1] || a[0] - b[0])[0] || [cell.x1, cell.y1];
    const x = anchor[0] * S;
    const y = anchor[1] * S;
    const breached = Boolean(cell.anomaly?.anomalyData?.breached);
    const lowStab = Boolean(cell.anomaly && !breached && cell.anomaly.anomalyData.stability <= 1);
    const fillRoom = () => roomTiles.forEach(([tx, ty]) => ctx.fillRect(tx * S, ty * S, S, S));

    if (breached) {
      ctx.fillStyle = tick % 8 < 4 ? 'rgba(181, 45, 42, 0.22)' : 'rgba(181, 45, 42, 0.08)';
      fillRoom();
    } else if (lowStab) {
      ctx.fillStyle = 'rgba(207, 138, 29, 0.12)';
      fillRoom();
    }
    if (cell.lightOn === false) {
      ctx.fillStyle = 'rgba(15, 20, 31, 0.58)';
      fillRoom();
      ctx.fillStyle = 'rgba(231, 201, 139, 0.62)';
      ctx.font = 'bold 8px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('LIGHTS OFF', x + S / 2, y + S - 5);
    }

    ctx.strokeStyle = breached ? '#c92e2e' : cell.isolated ? 'rgba(47, 90, 140, 0.45)' : 'rgba(167, 119, 47, 0.45)';
    ctx.lineWidth = breached ? 2 : 1.25;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    roomTiles.forEach(([tx, ty]) => {
      const px = tx * S, py = ty * S;
      if (!roomKeys.has(tx + ',' + (ty - 1))) { ctx.moveTo(px + 3, py + 3); ctx.lineTo(px + S - 3, py + 3); }
      if (!roomKeys.has(tx + ',' + (ty + 1))) { ctx.moveTo(px + 3, py + S - 3); ctx.lineTo(px + S - 3, py + S - 3); }
      if (!roomKeys.has((tx - 1) + ',' + ty)) { ctx.moveTo(px + 3, py + 3); ctx.lineTo(px + 3, py + S - 3); }
      if (!roomKeys.has((tx + 1) + ',' + ty)) { ctx.moveTo(px + S - 3, py + 3); ctx.lineTo(px + S - 3, py + S - 3); }
    });
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = breached ? '#a82222' : 'rgba(34, 42, 56, 0.45)';
    ctx.font = 'bold 9.5px "JetBrains Mono", monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(cell.id, x + 7, y + 6);
  });
  ctx.textAlign = prevTextAlign;
  ctx.textBaseline = prevTextBaseline;

  if (!staticOnly && !isSurfaceWorld(world)) drawFloorLabels(ctx);

}


/* One cached terrain layer per floor object, so B1 and G0 never evict each other.
   The layer is repainted per dirty tile instead of per frame: a wall edit repaints a 5×5 patch,
   not all 8000 tiles, and the per-frame cost is one typed-array comparison pass. */
const terrainCache = new WeakMap();
function drawCachedTerrain(ctx, world, tick) {
  const S = TILE_SIZE;
  const total = GRID_W * GRID_H;
  const { tiles } = world;
  let cached = terrainCache.get(world);
  if (!cached) {
    const layer = document.createElement('canvas');
    layer.width = GRID_W * S;
    layer.height = GRID_H * S;
    cached = { layer, layerCtx: layer.getContext('2d'), tiles: new Uint8Array(total), dirty: new Uint8Array(total), primed: false };
    terrainCache.set(world, cached);
  }

  let changed = 0;
  for (let y = 0; y < GRID_H; y += 1) {
    const row = tiles[y];
    const base = y * GRID_W;
    for (let x = 0; x < GRID_W; x += 1) {
      if (cached.tiles[base + x] === row[x]) continue;
      cached.tiles[base + x] = row[x];
      markDirtyAround(cached.dirty, x, y);
      changed += 1;
    }
  }

  if (cached.layerCtx && (!cached.primed || changed > 0)) {
    const layerCtx = cached.layerCtx;
    if (!cached.primed) {
      for (let y = 0; y < GRID_H; y += 1) {
        for (let x = 0; x < GRID_W; x += 1) paintStaticTile(layerCtx, tiles, x, y, S);
      }
      cached.primed = true;
    } else {
      for (let y = 0; y < GRID_H; y += 1) {
        const base = y * GRID_W;
        for (let x = 0; x < GRID_W; x += 1) {
          if (cached.dirty[base + x]) paintStaticTile(layerCtx, tiles, x, y, S);
        }
      }
    }
    cached.dirty.fill(0);
  }

  if (cached.layer) ctx.drawImage(cached.layer, 0, 0);
  drawTilesAndWalls(ctx, world, tick, { dynamicOnly: true });
}

function drawDoors(ctx, world, tick) {
  const S = TILE_SIZE;
  world.doors.forEach((door) => {
    const px = door.tx * S;
    const py = door.ty * S;
    const spec = DOOR_SPECS[door.type] || DOOR_SPECS.std;
    const isLocked = getDoorVisualState(world, door).locked;

    // Door floor threshold plate inside a steel frame
    ctx.fillStyle = '#9aa0a8';
    ctx.fillRect(px + 2, py + 2, S - 4, S - 4);
    ctx.strokeStyle = '#252a33';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(px + 1.75, py + 1.75, S - 3.5, S - 3.5);

    if (door.broken) {
      // Smashed jagged door frame
      ctx.strokeStyle = '#c9322e';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(px + 4, py + 4);
      ctx.lineTo(px + 12, py + 14);
      ctx.lineTo(px + 6, py + S - 5);
      ctx.moveTo(px + S - 4, py + 4);
      ctx.lineTo(px + S - 12, py + 18);
      ctx.lineTo(px + S - 6, py + S - 4);
      ctx.stroke();
      return;
    }

    const slide = Math.max(0, Math.min(1, door.openAmt || 0));
    const doorCol = door.type === 'remote' && !door.powered
      ? '#6e5252'
      : isLocked
        ? '#b5322e'
        : spec.color;

    ctx.save();
    if (door.orient === 'h') {
      // Horizontal wall doorway (slides left & right)
      const leafW = (S / 2 - 2) * (1 - slide * 0.86);
      ctx.fillStyle = '#1f242c';
      ctx.fillRect(px, py + S / 2 - 6, S, 12);
      ctx.fillStyle = doorCol;
      ctx.fillRect(px + 2, py + S / 2 - 4, leafW, 8);
      ctx.fillRect(px + S - 2 - leafW, py + S / 2 - 4, leafW, 8);
      if (door.type === 'blast' && leafW > 6) {
        ctx.fillStyle = '#1b1d22';
        ctx.fillRect(px + 5, py + S / 2 - 4, 3, 8);
        ctx.fillRect(px + S - 8, py + S / 2 - 4, 3, 8);
      }
    } else {
      // Vertical wall doorway (slides up & down)
      const leafH = (S / 2 - 2) * (1 - slide * 0.86);
      ctx.fillStyle = '#1f242c';
      ctx.fillRect(px + S / 2 - 6, py, 12, S);
      ctx.fillStyle = doorCol;
      ctx.fillRect(px + S / 2 - 4, py + 2, 8, leafH);
      ctx.fillRect(px + S / 2 - 4, py + S - 2 - leafH, 8, leafH);
      if (door.type === 'blast' && leafH > 6) {
        ctx.fillStyle = '#1b1d22';
        ctx.fillRect(px + S / 2 - 4, py + 5, 8, 3);
        ctx.fillRect(px + S / 2 - 4, py + S - 8, 8, 3);
      }
    }

    // Status LED dot on door center
    const ledCol = door.type === 'remote' && !door.powered
      ? (tick % 6 < 3 ? '#ff4242' : '#4a1818')
      : isLocked
        ? '#ff544f'
        : door.mode === 'open'
          ? '#4ce0a0'
          : '#e7c98b';
    ctx.fillStyle = ledCol;
    ctx.beginPath();
    ctx.arc(px + S / 2, py + S / 2, 3, 0, Math.PI * 2);
    ctx.fill();

    // Unpowered remote door warning tag
    if (door.type === 'remote' && !door.powered) {
      ctx.fillStyle = '#b52828';
      ctx.font = 'bold 7.5px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('断电', px + S / 2, py - 2);
    }

    // Door HP Bar if damaged by bashing
    if (door.hp < door.maxHp) {
      const pct = Math.max(0, door.hp / door.maxHp);
      ctx.fillStyle = 'rgba(0,0,0,0.75)';
      ctx.fillRect(px + 2, py - 6, S - 4, 4);
      ctx.fillStyle = pct < 0.35 ? '#ff4242' : '#f1c253';
      ctx.fillRect(px + 3, py - 5, (S - 6) * pct, 2);
    }
    ctx.restore();
  });
}

function drawObjects(ctx, world, tick, utilitiesView, sraRadiusMult) {
  const S = TILE_SIZE;
  world.objects.forEach((obj) => {
    const cx = (obj.tx + 0.5) * S;
    const cy = (obj.ty + 0.5) * S;
    const spec = OBJECT_SPECS[obj.type];

    // Field radius ring for SRA / Faraday / Damper / Cryo Vent (subtle in normal view, vivid in Utilities view!)
    if ((obj.type === 'sra' || obj.type === 'faraday' || obj.type === 'damper' || obj.type === 'cryo_vent') && obj.powered && !obj.damaged) {
      const rTiles = spec.radius * (obj.type === 'sra' ? sraRadiusMult : 1);
      const rPx = rTiles * S;
      ctx.save();
      const fillMap = {
        sra: utilitiesView ? 'rgba(54, 134, 232, 0.14)' : 'rgba(54, 134, 232, 0.045)',
        faraday: utilitiesView ? 'rgba(138, 86, 224, 0.14)' : 'rgba(138, 86, 224, 0.045)',
        damper: utilitiesView ? 'rgba(45, 138, 118, 0.15)' : 'rgba(45, 138, 118, 0.045)',
        cryo_vent: utilitiesView ? 'rgba(58, 142, 196, 0.15)' : 'rgba(58, 142, 196, 0.045)',
      };
      const strokeMap = {
        sra: utilitiesView ? 'rgba(84, 168, 255, 0.85)' : 'rgba(47, 109, 184, 0.34)',
        faraday: utilitiesView ? 'rgba(176, 128, 255, 0.85)' : 'rgba(125, 76, 201, 0.34)',
        damper: utilitiesView ? 'rgba(72, 194, 166, 0.88)' : 'rgba(45, 138, 118, 0.34)',
        cryo_vent: utilitiesView ? 'rgba(110, 198, 248, 0.88)' : 'rgba(58, 142, 196, 0.34)',
      };
      ctx.fillStyle = fillMap[obj.type];
      ctx.strokeStyle = strokeMap[obj.type];
      ctx.lineWidth = utilitiesView ? 2 : 1.25;
      ctx.setLineDash([6, 5]);
      ctx.beginPath();
      ctx.arc(cx, cy, rPx, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    // Object Top-Down Sprite
    ctx.save();
    if (obj.type === 'generator') {
      // Heavy industrial Generator housing
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.fillRect(cx - 15, cy - 12, 32, 28);
      ctx.fillStyle = obj.damaged ? '#5e2323' : '#363f4d';
      ctx.fillRect(cx - 16, cy - 14, 32, 28);
      ctx.strokeStyle = obj.damaged ? '#ff524d' : '#d6a447';
      ctx.lineWidth = 2;
      ctx.strokeRect(cx - 16, cy - 14, 32, 28);
      // Spinning turbine coils
      ctx.strokeStyle = obj.damaged ? '#ff6a6a' : '#f1c253';
      ctx.lineWidth = 2;
      const ang = obj.damaged ? 0 : tick * 0.28;
      ctx.beginPath();
      ctx.arc(cx, cy, 8, 0, Math.PI * 2);
      ctx.moveTo(cx - Math.cos(ang) * 7, cy - Math.sin(ang) * 7);
      ctx.lineTo(cx + Math.cos(ang) * 7, cy + Math.sin(ang) * 7);
      ctx.stroke();
      ctx.fillStyle = obj.damaged ? '#ff4242' : '#4ce0a0';
      ctx.fillRect(cx + 9, cy - 11, 4, 4);
    } else if (obj.type === 'sra') {
      // Scranton Reality Anchor circular pylon
      ctx.fillStyle = '#263242';
      ctx.beginPath();
      ctx.arc(cx, cy, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = obj.damaged ? '#ff4d4d' : obj.powered ? '#68b6ff' : '#858f9e';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = obj.damaged ? '#a82222' : obj.powered ? '#88ccff' : '#555d69';
      ctx.beginPath();
      ctx.arc(cx, cy, 5 + (obj.powered ? Math.sin(tick * 0.35) * 1.2 : 0), 0, Math.PI * 2);
      ctx.fill();
    } else if (obj.type === 'faraday') {
      // Copper Faraday Cage emitter
      ctx.fillStyle = '#2d243b';
      ctx.fillRect(cx - 12, cy - 12, 24, 24);
      ctx.strokeStyle = obj.damaged ? '#ff4d4d' : obj.powered ? '#c090ff' : '#807a8a';
      ctx.lineWidth = 1.8;
      ctx.strokeRect(cx - 12, cy - 12, 24, 24);
      ctx.beginPath();
      ctx.moveTo(cx - 12, cy); ctx.lineTo(cx + 12, cy);
      ctx.moveTo(cx, cy - 12); ctx.lineTo(cx, cy + 12);
      ctx.stroke();
    } else if (obj.type === 'bed') {
      // Medical Psych Rest Bed
      ctx.fillStyle = '#b9c6c0';
      ctx.fillRect(cx - 14, cy - 10, 28, 20);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(cx - 12, cy - 8, 8, 16);
      ctx.fillStyle = '#4e9c7d';
      ctx.fillRect(cx - 3, cy - 8, 15, 16);
      ctx.strokeStyle = '#315447';
      ctx.lineWidth = 1.2;
      ctx.strokeRect(cx - 14, cy - 10, 28, 20);
    } else if (obj.type === 'camera') {
      // Ceiling CCTV: wall mount, articulated arm, housing and top-down lens.
      const online = obj.powered && !obj.damaged;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(Number.isFinite(obj.angle) ? obj.angle : 0);
      ctx.fillStyle = 'rgba(18, 22, 30, 0.24)';
      ctx.fillRect(-12, -5, 26, 12);
      ctx.fillStyle = '#596372';
      ctx.fillRect(-14, -7, 6, 14);
      ctx.strokeStyle = '#252c36';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(-14, -7, 6, 14);
      ctx.beginPath();
      ctx.moveTo(-8, 0);
      ctx.lineTo(-3, 0);
      ctx.stroke();
      ctx.fillStyle = obj.damaged ? '#673638' : '#d2d5d2';
      ctx.beginPath();
      ctx.moveTo(-4, -7);
      ctx.lineTo(10, -6);
      ctx.lineTo(14, -3);
      ctx.lineTo(14, 4);
      ctx.lineTo(9, 7);
      ctx.lineTo(-4, 6);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = obj.damaged ? '#ff524d' : '#283340';
      ctx.stroke();
      ctx.fillStyle = '#26313e';
      ctx.beginPath();
      ctx.arc(10, 0, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = online ? '#68e8f5' : obj.damaged ? '#ff524d' : '#77818c';
      ctx.beginPath();
      ctx.arc(10.5, -0.5, online ? 2.2 : 1.7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = online ? '#4ce0a0' : '#6d737b';
      ctx.fillRect(-2, -4, 2.5, 2.5);
      ctx.restore();
    } else if (obj.type === 'security') {
      // Security monitoring console with three top-down screen panels.
      const online = obj.powered && !obj.damaged;
      const screenCol = obj.damaged ? '#9b3738' : online ? '#65d8dc' : '#505b67';
      ctx.fillStyle = 'rgba(18, 22, 30, 0.24)';
      ctx.fillRect(cx - 14, cy - 11, 30, 25);
      ctx.fillStyle = obj.damaged ? '#593438' : '#344353';
      ctx.fillRect(cx - 15, cy - 13, 30, 24);
      ctx.strokeStyle = obj.damaged ? '#ff524d' : '#1f2a36';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(cx - 15, cy - 13, 30, 24);
      for (let i = 0; i < 3; i++) {
        const sx = cx - 12 + i * 8.5;
        ctx.fillStyle = '#18232e';
        ctx.fillRect(sx, cy - 10, 7, 8);
        ctx.fillStyle = screenCol;
        ctx.fillRect(sx + 1, cy - 9, 5, 5.5);
        if (online && !obj.damaged) {
          ctx.fillStyle = 'rgba(238, 255, 244, 0.72)';
          ctx.fillRect(sx + 1.5, cy - 8 + ((tick + i) % 3), 4, 0.8);
        }
      }
      ctx.fillStyle = '#9da8aa';
      ctx.fillRect(cx - 10, cy + 1, 20, 6);
      ctx.fillStyle = '#48545e';
      for (let x = -8; x <= 6; x += 3.5) {
        ctx.fillRect(cx + x, cy + 2.5, 2, 1.5);
        ctx.fillRect(cx + x, cy + 5, 2, 1.5);
      }
      ctx.fillStyle = online ? '#4ce0a0' : obj.damaged ? '#ff524d' : '#7b8288';
      ctx.fillRect(cx + 11, cy + 3, 2, 2);
    } else if (obj.type === 'capacitor') {
      const online = obj.powered && !obj.damaged;
      ctx.fillStyle = 'rgba(18, 22, 30, 0.22)';
      ctx.fillRect(cx - 12, cy - 11, 25, 23);
      ctx.fillStyle = obj.damaged ? '#5d3434' : '#586259';
      ctx.fillRect(cx - 12, cy - 12, 24, 22);
      ctx.strokeStyle = obj.overloaded ? '#ff524d' : '#263029';
      ctx.lineWidth = 1.6;
      ctx.strokeRect(cx - 12, cy - 12, 24, 22);
      // Dual copper capacitor coils
      [-5.5, 5.5].forEach((ox) => {
        ctx.fillStyle = '#c48f32';
        ctx.beginPath();
        ctx.arc(cx + ox, cy - 2, 4.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = online ? '#88f2c2' : obj.overloaded ? '#ff524d' : '#4a545a';
        ctx.beginPath();
        ctx.arc(cx + ox, cy - 2, 1.8, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.fillStyle = '#d4cbb5';
      ctx.fillRect(cx - 8, cy + 5, 16, 2.6);
    } else if (obj.type === 'research_desk') {
      const online = obj.powered && !obj.damaged;
      ctx.fillStyle = 'rgba(18, 22, 30, 0.22)';
      ctx.fillRect(cx - 14, cy - 10, 29, 22);
      ctx.fillStyle = '#5c4e68';
      ctx.fillRect(cx - 14, cy - 11, 28, 20);
      ctx.strokeStyle = obj.overloaded ? '#ff524d' : '#2a2234';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(cx - 14, cy - 11, 28, 20);
      // Archival dossier pages + analysis terminal screen
      ctx.fillStyle = '#f2ead9';
      ctx.fillRect(cx - 11, cy - 8, 9, 13);
      ctx.fillStyle = '#1f2836';
      ctx.fillRect(cx + 1, cy - 8, 10, 9);
      ctx.fillStyle = online ? '#b58cff' : '#535e69';
      ctx.fillRect(cx + 2, cy - 7, 8, 6.5);
      if (online) {
        ctx.fillStyle = 'rgba(255, 250, 240, 0.8)';
        ctx.fillRect(cx + 3, cy - 5 + (tick % 3), 6, 1);
      }
    } else if (obj.type === 'armory_rack') {
      ctx.fillStyle = 'rgba(18, 22, 30, 0.24)';
      ctx.fillRect(cx - 13, cy - 11, 27, 23);
      ctx.fillStyle = '#473634';
      ctx.fillRect(cx - 13, cy - 12, 26, 22);
      ctx.strokeStyle = '#251a19';
      ctx.lineWidth = 1.6;
      ctx.strokeRect(cx - 13, cy - 12, 26, 22);
      // 3 armored locker slots with brass E.G.O clasps
      for (let i = 0; i < 3; i++) {
        const sx = cx - 10 + i * 7.2;
        ctx.fillStyle = '#2e2524';
        ctx.fillRect(sx, cy - 9, 5.5, 16);
        ctx.fillStyle = '#d9a441';
        ctx.fillRect(sx + 1.2, cy - 2, 3, 2.5);
      }
    } else if (obj.type === 'damper') {
      const online = obj.powered && !obj.damaged;
      ctx.fillStyle = 'rgba(16, 24, 24, 0.22)';
      ctx.beginPath();
      ctx.arc(cx + 1, cy + 1, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#2e4a44';
      ctx.beginPath();
      ctx.arc(cx, cy, 11.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = obj.overloaded ? '#ff524d' : online ? '#72d8bf' : '#657874';
      ctx.lineWidth = 1.8;
      ctx.stroke();
      // Acoustic baffle rings
      ctx.strokeStyle = online ? 'rgba(168, 242, 222, 0.8)' : 'rgba(160, 175, 170, 0.45)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(cx, cy, 6.2, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = online ? '#7bf0d2' : '#465250';
      ctx.beginPath();
      ctx.arc(cx, cy, 2.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (obj.type === 'cryo_vent') {
      const online = obj.powered && !obj.damaged;
      ctx.fillStyle = 'rgba(16, 24, 34, 0.22)';
      ctx.fillRect(cx - 11, cy - 10, 23, 22);
      ctx.fillStyle = '#29455c';
      ctx.fillRect(cx - 11, cy - 11, 22, 22);
      ctx.strokeStyle = obj.overloaded ? '#ff524d' : online ? '#7bd3ff' : '#5f7386';
      ctx.lineWidth = 1.8;
      ctx.strokeRect(cx - 11, cy - 11, 22, 22);
      // Twin cryo nozzle heads
      [-5, 5].forEach((ox) => {
        ctx.fillStyle = online ? '#bceaff' : '#667686';
        ctx.beginPath();
        ctx.arc(cx + ox, cy, 3.2, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.fillStyle = online ? '#e5f7ff' : '#4a5a68';
      ctx.fillRect(cx - 6, cy - 8, 12, 2.5);
    }

    if (obj.damaged) {
      ctx.fillStyle = '#d9302c';
      ctx.font = 'bold 8px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('离线·点修', cx, cy - 17);
    } else if (obj.overloaded) {
      ctx.fillStyle = '#d9302c';
      ctx.font = 'bold 8px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('电网过载!', cx, cy - 17);
    } else if (spec?.needsPower && !obj.powered) {
      ctx.fillStyle = '#b56e18';
      ctx.font = 'bold 8px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('需接线', cx, cy - 17);
    }
    ctx.restore();
  });
}

function drawSurveillanceOverlay(ctx, world, staff) {
  const S = TILE_SIZE;
  const baseCameraRadius = OBJECT_SPECS.camera?.radius;
  if (!Number.isFinite(baseCameraRadius)) return;

  const hasSecurity = world.objects.some((obj) =>
    obj.type === 'security' && obj.powered && !obj.damaged);
  const cameraRadius = baseCameraRadius + (hasSecurity ? 1.5 : 0);
  const sources = world.objects
    .filter((obj) => obj.type === 'camera' && obj.powered && !obj.damaged)
    .map((obj) => ({
      x: obj.tx + 0.5,
      y: obj.ty + 0.5,
      radius: cameraRadius,
      camera: true,
    }));
  staff.forEach((st) => {
    if (st.state === 'dead') return;
    sources.push({ x: st.x, y: st.y, radius: 3.8, camera: false });
  });

  ctx.save();
  // Tile-based comparison wash: unseen space remains readable, never fully hidden.
  ctx.fillStyle = 'rgba(18, 28, 43, 0.46)';
  for (let ty = 0; ty < GRID_H; ty++) {
    for (let tx = 0; tx < GRID_W; tx++) {
      const x = tx + 0.5;
      const y = ty + 0.5;
      const covered = sources.some((source) => {
        const dx = x - source.x;
        const dy = y - source.y;
        return dx * dx + dy * dy <= source.radius * source.radius;
      });
      if (!covered) ctx.fillRect(tx * S, ty * S, S, S);
    }
  }

  // Active camera footprints and the shorter, mobile staff field of view.
  sources.forEach((source) => {
    ctx.beginPath();
    ctx.arc(source.x * S, source.y * S, source.radius * S, 0, Math.PI * 2);
    ctx.fillStyle = source.camera
      ? 'rgba(70, 190, 205, 0.075)'
      : 'rgba(241, 194, 83, 0.035)';
    ctx.fill();
    ctx.strokeStyle = source.camera
      ? 'rgba(71, 181, 198, 0.72)'
      : 'rgba(214, 177, 91, 0.26)';
    ctx.lineWidth = source.camera ? 1.5 : 1;
    ctx.setLineDash(source.camera ? [7, 5] : [2, 6]);
    ctx.stroke();
  });
  ctx.setLineDash([]);
  ctx.restore();
}

function drawPatrolRoute(ctx, route, draft = false) {
  const rawWaypoints = Array.isArray(route) ? route : route?.waypoints;
  if (!Array.isArray(rawWaypoints)) return;
  const waypoints = rawWaypoints.filter((wp) =>
    Number.isFinite(wp?.tx) && Number.isFinite(wp?.ty) && inBounds(wp.tx, wp.ty));
  if (waypoints.length === 0) return;

  const S = TILE_SIZE;
  const rawIndex = Number.isFinite(route?.index) ? Math.trunc(route.index) : 0;
  const currentIndex = !draft && waypoints.length > 0
    ? ((rawIndex % waypoints.length) + waypoints.length) % waypoints.length
    : -1;
  const color = draft ? '#e4ad37' : '#398da2';

  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo((waypoints[0].tx + 0.5) * S, (waypoints[0].ty + 0.5) * S);
  for (let i = 1; i < waypoints.length; i++) {
    ctx.lineTo((waypoints[i].tx + 0.5) * S, (waypoints[i].ty + 0.5) * S);
  }
  if (!draft && waypoints.length > 1) ctx.closePath();
  ctx.strokeStyle = 'rgba(25, 31, 39, 0.34)';
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.strokeStyle = color;
  ctx.lineWidth = draft ? 2.2 : 1.9;
  ctx.setLineDash(draft ? [7, 5] : [5, 5]);
  ctx.stroke();
  ctx.setLineDash([]);

  waypoints.forEach((wp, index) => {
    const px = (wp.tx + 0.5) * S;
    const py = (wp.ty + 0.5) * S;
    const current = index === currentIndex;
    if (current) {
      ctx.fillStyle = 'rgba(241, 194, 83, 0.2)';
      ctx.beginPath();
      ctx.arc(px, py, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#f1c253';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(px, py, 10.5, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = draft || current ? '#f1c253' : '#28596b';
    ctx.strokeStyle = draft || current ? '#6f4a12' : '#d2f0ed';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(px, py, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = draft || current ? '#2a241c' : '#f4f0df';
    ctx.font = 'bold 8px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(index + 1), px, py + 0.5);
  });
  ctx.restore();
}

function drawPatrolRoutes(ctx, staff, patrolDraft) {
  staff.forEach((st) => {
    if (st.state !== 'dead' && st.patrol) drawPatrolRoute(ctx, st.patrol);
  });
  if (!Array.isArray(patrolDraft) || patrolDraft.length === 0) return;
  if (patrolDraft.some((entry) => Array.isArray(entry?.waypoints))) {
    patrolDraft.forEach((route) => drawPatrolRoute(ctx, route, true));
  } else {
    drawPatrolRoute(ctx, patrolDraft, true);
  }
}

function drawFunctionalRooms(ctx, world) {
  const rooms = Array.isArray(world?.rooms) ? world.rooms : [];
  if (!rooms.length) return;
  const S = TILE_SIZE;
  ctx.save();
  rooms.forEach((room) => {
    const def = getRoomTypeDef(room.type);
    if (!def) return;
    const tiles = getRoomTiles(room);
    ctx.fillStyle = def.fillColor;
    tiles.forEach(([tx, ty]) => {
      ctx.fillRect(tx * S, ty * S, S, S);
    });
    const rx = room.x1 * S + 3;
    const ry = room.y1 * S + 3;
    const rw = (room.x2 - room.x1 + 1) * S - 6;
    const rh = (room.y2 - room.y1 + 1) * S - 6;
    ctx.strokeStyle = def.borderColor;
    ctx.lineWidth = 1.4;
    ctx.setLineDash([5, 4]);
    ctx.strokeRect(rx, ry, rw, rh);
    ctx.setLineDash([]);
    ctx.font = 'bold 9px "JetBrains Mono", monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = def.textColor;
    ctx.fillText(`${room.id} · ${def.name}`, rx + 5, ry + 4);
  });
  ctx.restore();
}

function drawDeploymentOverlay(ctx, world, deployment, deploymentSectors, tick) {
  const S = TILE_SIZE;
  const sectors = Array.isArray(deploymentSectors) ? deploymentSectors : [];
  ctx.save();
  ctx.fillStyle = 'rgba(26, 36, 46, 0.42)';
  ctx.fillRect(0, 0, GRID_W * S, GRID_H * S);

  sectors.forEach((sector) => {
    const entry = deployment?.[sector.id] || { agents: 0, mtf: 0 };
    const total = (entry.agents || 0) + (entry.mtf || 0);
    const b = sector.bounds;
    const x = b.x1 * S + 3;
    const y = b.y1 * S + 3;
    const w = (b.x2 - b.x1 + 1) * S - 6;
    const h = (b.y2 - b.y1 + 1) * S - 6;
    const isRoom = sector.kind === 'room';
    const isAirlock = sector.kind === 'airlock';

    ctx.fillStyle = total > 0
      ? (isAirlock ? 'rgba(184, 72, 54, 0.24)' : 'rgba(68, 152, 114, 0.24)')
      : (isRoom ? 'rgba(94, 128, 178, 0.16)' : 'rgba(220, 210, 188, 0.08)');
    ctx.fillRect(x, y, w, h);

    ctx.strokeStyle = total > 0
      ? (isAirlock ? '#e67862' : '#74e0b0')
      : (isAirlock ? '#d9a441' : '#8fb3d4');
    ctx.lineWidth = total > 0 ? 2.4 : 1.5;
    ctx.setLineDash(total > 0 ? [] : [6, 4]);
    ctx.strokeRect(x, y, w, h);
    ctx.setLineDash([]);

    const cx = x + w / 2;
    const cy = y + h / 2;
    const badgeText = `${sector.label} | 特工 ${entry.agents || 0} · MTF ${entry.mtf || 0}`;
    ctx.font = 'bold 10px "JetBrains Mono", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const tw = ctx.measureText(badgeText).width + 16;
    ctx.fillStyle = total > 0 ? 'rgba(22, 34, 30, 0.92)' : 'rgba(26, 32, 42, 0.86)';
    ctx.fillRect(cx - tw / 2, cy - 11, tw, 22);
    ctx.strokeStyle = total > 0 ? '#74e0b0' : 'rgba(218, 206, 182, 0.55)';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(cx - tw / 2, cy - 11, tw, 22);
    ctx.fillStyle = total > 0 ? '#e8fff3' : '#f0e7d5';
    ctx.fillText(badgeText, cx, cy);
  });
  ctx.restore();
}

function drawUtilitiesOverlay(ctx, world, tick) {
  const S = TILE_SIZE;
  if (!Array.isArray(world.cables) || !Array.isArray(world.powered)) return;
  // Crisp Prison-Architect indigo blueprint wash
  ctx.fillStyle = 'rgba(20, 34, 56, 0.56)';
  ctx.fillRect(0, 0, GRID_W * S, GRID_H * S);

  // Draw Power Cables network with animated current flow!
  const overloaded = Boolean(world.powerSummary?.overloaded);
  ctx.save();
  ctx.lineCap = 'round';
  for (let y = 0; y < GRID_H; y++) {
    for (let x = 0; x < GRID_W; x++) {
      if (!world.cables[y][x]) continue;
      const cx = (x + 0.5) * S;
      const cy = (y + 0.5) * S;
      const isPwr = Boolean(world.powered[y][x]);
      const col = isPwr ? '#f5c74c' : overloaded ? (tick % 6 < 3 ? '#ff5a52' : '#9c302c') : '#6c7788';

      ctx.strokeStyle = col;
      ctx.lineWidth = isPwr ? 4.5 : 3;
      ctx.beginPath();
      if (inBounds(x + 1, y) && world.cables[y][x + 1]) {
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + S, cy);
      }
      if (inBounds(x, y + 1) && world.cables[y + 1][x]) {
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx, cy + S);
      }
      ctx.stroke();

      // Node dot + live spark pulse
      ctx.fillStyle = isPwr && (x + y + Math.floor(tick / 2)) % 4 === 0 ? '#ffffff' : col;
      ctx.beginPath();
      ctx.arc(cx, cy, isPwr ? 3.5 : 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Draw live load/capacity gauge above intact generators
  const pwr = world.powerSummary;
  if (pwr && pwr.totalCapacity > 0) {
    world.objects.filter((o) => o.type === 'generator' && !o.damaged).forEach((gen) => {
      const gx = (gen.tx + 0.5) * S;
      const gy = (gen.ty - 0.55) * S;
      const label = `负荷 ${pwr.totalLoad}/${pwr.totalCapacity}${pwr.overloaded ? ' 过载!' : ''}`;
      ctx.font = 'bold 9.5px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      const w = ctx.measureText(label).width + 12;
      ctx.fillStyle = pwr.overloaded ? 'rgba(130, 26, 26, 0.94)' : 'rgba(20, 34, 52, 0.9)';
      ctx.fillRect(gx - w / 2, gy - 9, w, 16);
      ctx.fillStyle = pwr.overloaded ? '#ffd6d4' : '#f5d26b';
      ctx.fillText(label, gx, gy + 2);
    });
  }
  ctx.restore();
}


function drawConstructionJobs(ctx, jobs, tick) {
  const S = TILE_SIZE;
  jobs.forEach((job) => {
    const px = job.tx * S;
    const py = job.ty * S;
    const progress = Math.max(0, Math.min(1, (job.elapsed || 0) / (job.duration || 1)));
    const active = job.status === 'building';
    const color = job.tool === 'demolish' ? '#b84d45' : '#c28b2c';

    ctx.save();
    ctx.fillStyle = active ? 'rgba(241, 194, 83, 0.24)' : 'rgba(203, 156, 58, 0.13)';
    ctx.fillRect(px + 2, py + 2, S - 4, S - 4);
    ctx.strokeStyle = color;
    ctx.lineWidth = active ? 2.4 : 1.7;
    ctx.setLineDash(active ? [] : [4, 3]);
    ctx.strokeRect(px + 3, py + 3, S - 6, S - 6);
    ctx.setLineDash([]);

    ctx.globalAlpha = active ? 0.55 : 0.28;
    ctx.beginPath();
    ctx.rect(px + 4, py + 4, S - 8, S - 8);
    ctx.clip();
    ctx.strokeStyle = color;
    ctx.lineWidth = 1;
    for (let offset = -S; offset < S * 2; offset += 8) {
      ctx.beginPath();
      ctx.moveTo(px + offset, py + S);
      ctx.lineTo(px + offset + S, py);
      ctx.stroke();
    }
    ctx.restore();

    ctx.save();
    ctx.fillStyle = 'rgba(28, 25, 31, 0.88)';
    ctx.fillRect(px + 3, py + 3, 17, 11);
    ctx.fillStyle = '#f5eedc';
    ctx.font = 'bold 7px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(job.seq).padStart(2, '0'), px + 11.5, py + 8.5);

    ctx.fillStyle = 'rgba(28, 25, 31, 0.85)';
    ctx.fillRect(px + 4, py + S - 8, S - 8, 4);
    ctx.fillStyle = active ? '#f1c253' : '#8e7950';
    ctx.fillRect(px + 5, py + S - 7, (S - 10) * (active ? progress : 0), 2);
    if (active || tick % 12 < 6) {
      ctx.fillStyle = active ? '#f5eedc' : color;
      ctx.font = 'bold 7px ui-monospace, monospace';
      ctx.textAlign = 'right';
      ctx.fillText(active ? `${Math.floor(progress * 100)}%` : '待工', px + S - 4, py + 9);
    }
    ctx.restore();
  });
}

function drawTopDownStaff(ctx, st, selectedId, tick) {
  if (st.state === 'dead') return;
  const S = TILE_SIZE;
  const px = st.x * S;
  const py = st.y * S;
  const isSel = st.id === selectedId;
  const sway = st.state === 'moving' || st.state === 'building' ? Math.sin(tick * 0.7) * 1.8 : 0;

  ctx.save();

  // Subtle tactical flashlight / patrol vision cone for Agents & MTF
  if (st.kind === 'agent' || st.kind === 'mtf') {
    const ang = st.angle || 0;
    const coneLen = st.kind === 'mtf' ? 92 : 68;
    const grad = ctx.createRadialGradient(px, py, 6, px, py, coneLen);
    grad.addColorStop(0, st.kind === 'mtf' ? 'rgba(104, 232, 245, 0.16)' : 'rgba(255, 244, 210, 0.14)');
    grad.addColorStop(1, 'rgba(255, 244, 210, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.arc(px, py, coneLen, ang - 0.38, ang + 0.38);
    ctx.closePath();
    ctx.fill();
  }

  // Selected ring & A* destination path preview
  if (isSel) {
    if (st.path && st.path.length > 0) {
      ctx.strokeStyle = 'rgba(214, 164, 71, 0.85)';
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(px, py);
      st.path.forEach((wp) => ctx.lineTo((wp.tx + 0.5) * S, (wp.ty + 0.5) * S));
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.strokeStyle = '#f1c253';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(px, py, 16, 0, Math.PI * 2);
    ctx.stroke();
  }

  // E.G.O Golden Halo
  if (st.equippedEgo) {
    ctx.strokeStyle = '#e8b648';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(px, py, 14, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Ground drop shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
  ctx.beginPath();
  ctx.ellipse(px, py + 7, 10, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Iconic Prison-Architect Top-Down Body + Round Head!
  const bodyCol = st.kind === 'mtf' ? '#203047' : st.kind === 'engineer' ? '#bd8a2f' : st.kind === 'dclass' ? '#e06c28' : '#315785';
  ctx.translate(px, py);
  ctx.rotate((st.angle || 0) * 0.15);

  // Shoulders / Torso oval
  ctx.fillStyle = bodyCol;
  ctx.strokeStyle = '#1b1a20';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.ellipse(0, 2 + sway * 0.4, 10, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Weapon / Clipboard prop
  if (st.kind === 'mtf') {
    ctx.fillStyle = '#cad4e0';
    ctx.fillRect(6, -1, 10, 3);
  } else if (st.state === 'fieldwork') {
    ctx.fillStyle = '#f5eedc';
    ctx.fillRect(6, -2, 6, 7);
  } else if (st.kind === 'engineer') {
    ctx.save();
    ctx.translate(7, 0);
    ctx.rotate(st.state === 'building' ? Math.sin(tick * 0.9) * 0.75 : 0.2);
    ctx.strokeStyle = '#d7dde0';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(9, 5);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(-1, -1, 3, 0.3, Math.PI * 1.55);
    ctx.stroke();
    ctx.restore();
  }

  // Round Head
  ctx.fillStyle = st.kind === 'mtf' ? '#1c2633' : '#f2d6b6';
  ctx.beginPath();
  ctx.arc(0, -3 + sway * 0.3, 6.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Visor / Hair cap
  if (st.kind === 'mtf') {
    ctx.fillStyle = '#68e8f5';
    ctx.fillRect(-3.5, -5.5, 7, 2.8);
  } else if (st.kind === 'engineer') {
    ctx.fillStyle = '#f1c253';
    ctx.beginPath();
    ctx.arc(0, -4.5 + sway * 0.3, 6.4, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(-7, -4.8 + sway * 0.3, 14, 2);
  } else {
    ctx.fillStyle = st.kind === 'dclass' ? '#4a382c' : '#262130';
    ctx.beginPath();
    ctx.arc(0, -4.5 + sway * 0.3, 6.2, Math.PI, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();

  // Compact HP (top) & SAN (bottom) micro-bars
  const maxHp = Math.max(1, Number(st.maxHp || 100));
  const hpPct = Math.max(0, Math.min(1, Number(st.hp ?? maxHp) / maxHp));
  const sanPct = Math.max(0, Math.min(1, st.san / (st.maxSan || 100)));
  ctx.fillStyle = 'rgba(18, 16, 24, 0.82)';
  ctx.fillRect(px - 11, py - 21, 22, 6);
  ctx.fillStyle = hpPct < 0.35 ? '#ff4a4a' : hpPct < 0.65 ? '#e7b54a' : '#58c97a';
  ctx.fillRect(px - 10, py - 20, 20 * hpPct, 1.8);
  ctx.fillStyle = sanPct < 0.35 ? '#ff4a4a' : sanPct < 0.65 ? '#e7b54a' : '#5caeff';
  ctx.fillRect(px - 10, py - 17.5, 20 * sanPct, 1.8);

  if (st.state === 'fieldwork' || st.state === 'building') {
    const fwPct = Math.min(1, (st.workElapsed || 0) / (st.workDuration || 5));
    ctx.fillStyle = 'rgba(24, 20, 34, 0.85)';
    ctx.fillRect(px - 15, py - 27, 30, 4.5);
    ctx.fillStyle = '#f1c253';
    ctx.fillRect(px - 14, py - 26, 28 * fwPct, 2.5);
  }
}

function drawTopDownAnomaly(ctx, anom, breachState, tick, isSelected) {
  const S = TILE_SIZE;
  const px = anom.x * S;
  const py = anom.y * S;
  const ad = anom.anomalyData;
  const pal = getAnomalyPalette(ad.sprite);
  const tierCol = TIER_COLORS[ad.tier] || '#3d8c6e';
  const breached = Boolean(ad.breached);
  const cloaked = (breachState && breachState.domain === 'antimeme' && !breachState.revealed) ||
    (!breached && anom._cloaked);
  const pulse = Math.sin(tick * 0.35) * 1.8;

  ctx.save();
  if (cloaked) ctx.globalAlpha = 0.14;

  // Selection or Breach Aura Ring
  if (breached) {
    ctx.strokeStyle = 'rgba(220, 44, 44, 0.9)';
    ctx.fillStyle = 'rgba(220, 44, 44, 0.16)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(px, py, 18 + (tick % 6), 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (isSelected) {
    ctx.strokeStyle = '#f1c253';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(px, py, 19, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Memetic double-vision ink offset
  if (ad.metaTrait === 'memetic' && !cloaked) {
    ctx.globalAlpha = 0.4;
    ctx.fillStyle = '#5da8ff';
    ctx.beginPath();
    ctx.arc(px - 3, py, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e5484d';
    ctx.beginPath();
    ctx.arc(px + 3, py, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  // Distinct Top-Down Entity Silhouette
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.ellipse(px, py + 8, 12, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = pal.body;
  ctx.strokeStyle = '#1b1721';
  ctx.lineWidth = 2;

  if (ad.sprite === 'gramophone' || ad.sprite === 'clockwork') {
    ctx.beginPath();
    ctx.rect(px - 10, py - 10, 20, 20);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = pal.accent;
    ctx.beginPath();
    ctx.arc(px, py, 5 + pulse * 0.4, 0, Math.PI * 2);
    ctx.fill();
  } else if (ad.sprite === 'waxseraph') {
    ctx.beginPath();
    ctx.moveTo(px, py - 14);
    ctx.lineTo(px + 14, py + 4);
    ctx.lineTo(px, py + 11);
    ctx.lineTo(px - 14, py + 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = pal.accent;
    ctx.beginPath();
    ctx.arc(px, py - 2, 4.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (ad.sprite === 'wirewight') {
    for (let i = 0; i < 5; i += 1) {
      ctx.beginPath();
      ctx.arc(px - 10 + i * 5, py + Math.sin(tick * 0.35 + i) * 3, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.fillStyle = pal.accent;
    ctx.fillRect(px + 7, py - 2, 3, 3);
  } else if (ad.sprite === 'inkmoth') {
    const wing = 9 + Math.abs(pulse) * 1.5;
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(px - wing, py - 11);
    ctx.lineTo(px - wing, py + 10);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(px + wing, py - 11);
    ctx.lineTo(px + wing, py + 10);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = pal.accent;
    ctx.fillRect(px - 1.5, py - 7, 3, 14);
  } else if (ad.sprite === 'saintbell') {
    ctx.beginPath();
    ctx.moveTo(px - 7, py - 11);
    ctx.lineTo(px + 7, py - 11);
    ctx.lineTo(px + 11, py + 9);
    ctx.lineTo(px - 11, py + 9);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.strokeStyle = pal.accent;
    ctx.beginPath();
    ctx.arc(px, py, 14 + (tick % 5), -0.7, 0.7);
    ctx.stroke();
  } else if (ad.sprite === 'nullorchard') {
    ctx.fillRect(px - 9, py + 3, 18, 8);
    for (let i = -1; i <= 1; i += 1) {
      ctx.strokeStyle = pal.body;
      ctx.beginPath(); ctx.moveTo(px + i * 6, py + 4); ctx.lineTo(px + i * 6 + pulse * 0.4, py - 9); ctx.stroke();
      ctx.fillStyle = pal.accent;
      ctx.beginPath(); ctx.arc(px + i * 6 + pulse * 0.4, py - 10, 4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#1b1721';
      ctx.beginPath(); ctx.arc(px + i * 6 + pulse * 0.4, py - 10, 2, 0, Math.PI * 2); ctx.fill();
    }
  } else if (ad.sprite === 'reddocket') {
    ctx.fillRect(px - 8, py - 12, 16, 22);
    ctx.strokeRect(px - 8, py - 12, 16, 22);
    ctx.fillStyle = pal.accent;
    ctx.fillRect(px, py + 2, 7, 6);
    ctx.fillStyle = '#1b1721';
    ctx.fillRect(px - 5, py - 8, 9, 1.5);
    ctx.fillRect(px - 5, py - 4, 7, 1.5);
  } else if (ad.sprite === 'cindersaint') {
    ctx.beginPath();
    ctx.moveTo(px, py - 12); ctx.lineTo(px + 10, py + 9); ctx.lineTo(px - 10, py + 9); ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.strokeStyle = pal.accent;
    ctx.beginPath(); ctx.arc(px, py - 2, 13 + pulse * 0.5, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = pal.accent;
    ctx.fillRect(px - 3, py - 4, 6, 6);
  } else {
    ctx.beginPath();
    ctx.arc(px, py, 11 + pulse * 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = pal.accent;
    ctx.fillRect(px - 5, py - 4, 3.5, 3.5);
    ctx.fillRect(px + 1.5, py - 4, 3.5, 3.5);
  }

  // Risk-tier outer badge ring
  ctx.strokeStyle = tierCol;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(px, py, 14, 0, Math.PI * 2);
  ctx.stroke();

  ctx.restore();

  // Revealed Antimeme teal lock-on reticle
  if (breachState && breachState.domain === 'antimeme' && breachState.revealed) {
    ctx.strokeStyle = '#4ce8dc';
    ctx.lineWidth = 1.8;
    ctx.strokeRect(px - 17, py - 17, 34, 34);
  }

  // Overhead Stability Pips (or Suppression Progress Bar if Breached!)
  if (breached && breachState && !cloaked) {
    const pct = Math.max(0, Math.min(1, (breachState.suppressProgress || 0) / 100));
    ctx.fillStyle = 'rgba(18, 12, 20, 0.9)';
    ctx.fillRect(px - 20, py - 26, 40, 5.5);
    ctx.fillStyle = '#ff4242';
    ctx.fillRect(px - 19, py - 25, 38 * (1 - pct), 3.5);
    if (pct > 0) {
      ctx.fillStyle = '#4ce0a0';
      ctx.fillRect(px - 19 + 38 * (1 - pct), py - 25, 38 * pct, 3.5);
    }
  } else if (!cloaked) {
    const maxS = ad.maxStability || 3;
    const totalW = maxS * 7 - 2;
    for (let i = 0; i < maxS; i++) {
      ctx.fillStyle = i < ad.stability ? (ad.stability <= 1 ? '#ff4a4a' : '#4cc793') : 'rgba(24, 20, 30, 0.45)';
      ctx.fillRect(px - totalW / 2 + i * 7, py - 23, 5, 4);
    }
  }

  // Compact Entity Nameplate
  ctx.save();
  ctx.font = 'bold 9.5px "JetBrains Mono", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  const label = cloaked ? '??? [隐身]' : ad.name;
  const tw = ctx.measureText(label).width + 8;
  ctx.fillStyle = breached ? 'rgba(168, 28, 28, 0.9)' : 'rgba(24, 22, 30, 0.78)';
  ctx.fillRect(px - tw / 2, py + 15, tw, 13);
  ctx.fillStyle = '#f8f3e6';
  ctx.fillText(label, px, py + 24.5);
  ctx.restore();
}

function drawWorldFx(ctx, fxList, now) {
  const S = TILE_SIZE;
  fxList.forEach((fx) => {
    const age = (now - fx.startAt) / fx.duration;
    if (age < 0 || age > 1) return;
    const alpha = 1 - age;
    ctx.save();
    ctx.globalAlpha = alpha;

    if (fx.type === 'beam') {
      ctx.strokeStyle = fx.color || '#f1c253';
      ctx.lineWidth = fx.width || 2.8;
      ctx.beginPath();
      ctx.moveTo(fx.x1 * S, fx.y1 * S);
      ctx.lineTo(fx.x2 * S, fx.y2 * S);
      ctx.stroke();
    } else if (fx.type === 'sparks') {
      const cx = fx.x * S;
      const cy = fx.y * S;
      for (let i = 0; i < 7; i++) {
        const ang = (i / 7) * Math.PI * 2 + fx.seed;
        const r = age * 26;
        ctx.fillStyle = i % 2 === 0 ? '#ffd875' : '#ff4d47';
        ctx.fillRect(cx + Math.cos(ang) * r, cy + Math.sin(ang) * r, 3.5, 3.5);
      }
    } else if (fx.type === 'shockwave') {
      ctx.strokeStyle = fx.color || '#5da8ff';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(fx.x * S, fx.y * S, 10 + age * (fx.maxRadius || 220), 0, Math.PI * 2);
      ctx.stroke();
    } else if (fx.type === 'sonar') {
      const r = 16 + age * 1400;
      ctx.strokeStyle = '#54f0e0';
      ctx.lineWidth = 4;
      ctx.fillStyle = 'rgba(42, 198, 186, 0.08)';
      ctx.beginPath();
      ctx.arc(fx.x * S, fx.y * S, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (fx.type === 'floatText') {
      ctx.font = 'bold 12px "JetBrains Mono", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = fx.warn ? '#ff4a4a' : '#215b46';
      ctx.fillText(fx.text, fx.x * S, fx.y * S - age * 28);
    }
    ctx.restore();
  });
}

function drawTopDownRaider(ctx, raider, tick) {
  const S = TILE_SIZE;
  const px = raider.x * S;
  const py = raider.y * S;
  const pulse = 0.55 + Math.abs(Math.sin(tick * 0.28)) * 0.45;
  const accent = raider.role === 'saboteur' ? '#c96b2b' : raider.role === 'breacher' ? '#b8322c' : '#8f2424';

  ctx.save();
  // Hostile tactical ring
  ctx.strokeStyle = `rgba(184, 50, 44, ${pulse.toFixed(2)})`;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(px, py, 14 + (tick % 4), 0, Math.PI * 2);
  ctx.stroke();

  // Drop shadow
  ctx.fillStyle = 'rgba(20, 14, 12, 0.34)';
  ctx.beginPath();
  ctx.ellipse(px + 2, py + 4, 10, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.translate(px, py);
  ctx.rotate(raider.angle || 0);

  // Armored tactical shoulders (Chaos Insurgency olive-slate)
  ctx.fillStyle = '#333d32';
  ctx.strokeStyle = '#1b1d18';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(-9, -10, 15, 20, 4);
  ctx.fill();
  ctx.stroke();

  // Crimson-ochre chevron badge on shoulder pack
  ctx.strokeStyle = accent;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-6, -4);
  ctx.lineTo(-2, 0);
  ctx.lineTo(-6, 4);
  ctx.stroke();

  // Carbine / breaching tool barrel pointing forward
  ctx.fillStyle = '#1e2124';
  ctx.fillRect(3, 2, 13, 3.2);
  ctx.fillStyle = accent;
  ctx.fillRect(12, 2.4, 3, 2.4);

  // Gas-mask helmet
  ctx.fillStyle = '#252925';
  ctx.beginPath();
  ctx.arc(0, 0, 6.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#121412';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  // Dual crimson visor lenses
  ctx.fillStyle = '#e5534b';
  ctx.fillRect(2.5, -3.2, 2.4, 2.1);
  ctx.fillRect(2.5, 1.1, 2.4, 2.1);

  ctx.restore();

  // Overhead HP bar & compact CI callsign tag
  const hpRatio = Math.max(0, Math.min(1, (raider.hp || 0) / Math.max(1, raider.maxHp || 100)));
  const bw = 28;
  ctx.save();
  ctx.fillStyle = 'rgba(26, 18, 18, 0.88)';
  ctx.fillRect(px - bw / 2 - 1, py - 21, bw + 2, 5);
  ctx.fillStyle = '#d9483b';
  ctx.fillRect(px - bw / 2, py - 20, bw * hpRatio, 3);
  ctx.font = 'bold 8.5px "JetBrains Mono", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  const tag = raider.role === 'breacher' ? 'CI 破门' : raider.role === 'saboteur' ? 'CI 破坏' : 'CI 突袭';
  const tw = ctx.measureText(tag).width + 8;
  ctx.fillStyle = 'rgba(34, 18, 18, 0.9)';
  ctx.fillRect(px - tw / 2, py - 34, tw, 12);
  ctx.fillStyle = '#f8d8ce';
  ctx.fillText(tag, px, py - 25);
  ctx.restore();
}

function drawEventMarkers(ctx, markers, tick) {
  markers.forEach((marker) => {
    const S = TILE_SIZE;
    const px = marker.x * S;
    const py = marker.y * S;
    const pulse = 14 + (tick % 8);
    const toneColor = marker.tone === 'danger'
      ? '#e5484d'
      : marker.tone === 'crimson'
        ? '#c73a4a'
        : marker.tone === 'goc'
          ? '#6fb0d6'
          : '#f1c253';
    ctx.save();
    ctx.strokeStyle = toneColor;
    ctx.fillStyle = 'rgba(38, 31, 45, 0.88)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(px, py - pulse);
    ctx.lineTo(px + pulse, py);
    ctx.lineTo(px, py + pulse);
    ctx.lineTo(px - pulse, py);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.font = 'bold 9px "JetBrains Mono", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    const width = ctx.measureText(marker.label).width + 10;
    ctx.fillStyle = 'rgba(38, 31, 45, 0.9)';
    ctx.fillRect(px - width / 2, py - 34, width, 14);
    ctx.fillStyle = toneColor;
    ctx.fillText(marker.label, px, py - 24);
    ctx.restore();
  });
}

export function drawHoverGhost(ctx, hoverTile, activeTool, pendingAnomaly, sraRadiusMult = 1, world = null) {
  if (!hoverTile || !inBounds(hoverTile.tx, hoverTile.ty)) return;
  const S = TILE_SIZE;
  const px = hoverTile.tx * S;
  const py = hoverTile.ty * S;

  if (pendingAnomaly) {
    ctx.strokeStyle = '#f1c253';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(px + 1, py + 1, S - 2, S - 2);
    return;
  }
  if (!activeTool || activeTool === 'select') {
    ctx.strokeStyle = 'rgba(214, 164, 71, 0.55)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(px + 1, py + 1, S - 2, S - 2);
    const hoverDoor = world ? getDoorAt(world, hoverTile.tx, hoverTile.ty) : null;
    if (hoverDoor) {
      const stateLabel = hoverDoor.broken
        ? '破损(点按抢修)'
        : (hoverDoor.tempUnlockLeft || 0) > 0
          ? `临时放行 ${Math.ceil(hoverDoor.tempUnlockLeft)}s`
          : hoverDoor.mode === 'locked'
            ? '已锁死(点按放行)'
            : '自动(点按锁死)';
      const tip = `${hoverDoor.label || '安保门'} · ${Math.ceil(hoverDoor.hp)}/${hoverDoor.maxHp} · ${stateLabel}`;
      ctx.save();
      ctx.font = 'bold 9.5px "JetBrains Mono", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'alphabetic';
      const tw = ctx.measureText(tip).width + 14;
      const bx = px + S / 2 - tw / 2;
      const by = py - 22 < 0 ? py + S + 5 : py - 22;
      ctx.fillStyle = 'rgba(28, 24, 34, 0.92)';
      ctx.fillRect(bx, by, tw, 17);
      ctx.strokeStyle = 'rgba(231, 201, 139, 0.72)';
      ctx.lineWidth = 1;
      ctx.strokeRect(bx, by, tw, 17);
      ctx.fillStyle = '#f8f2e4';
      ctx.fillText(tip, px + S / 2, by + 11.5);
      ctx.restore();
    }
    return;
  }

  ctx.save();
  ctx.fillStyle = 'rgba(214, 164, 71, 0.28)';
  ctx.strokeStyle = '#d9a032';
  ctx.lineWidth = 2;
  ctx.fillRect(px + 1, py + 1, S - 2, S - 2);
  ctx.strokeRect(px + 1, py + 1, S - 2, S - 2);

  // Preview radius for SRA / Faraday / Damper / Cryo Vent placement!
  if (activeTool === 'obj_sra' || activeTool === 'obj_faraday' || activeTool === 'obj_damper' || activeTool === 'obj_cryo_vent') {
    const objKey = activeTool.slice(4);
    const spec = OBJECT_SPECS[objKey];
    const strokeByType = {
      sra: 'rgba(66, 148, 240, 0.85)',
      faraday: 'rgba(154, 96, 240, 0.85)',
      damper: 'rgba(68, 186, 156, 0.85)',
      cryo_vent: 'rgba(92, 186, 240, 0.85)',
    };
    ctx.strokeStyle = strokeByType[objKey] || 'rgba(66, 148, 240, 0.85)';
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.arc(px + S / 2, py + S / 2, spec.radius * (objKey === 'sra' ? sraRadiusMult : 1) * S, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.restore();
}

/* M2: layered rock strata around the excavated underground site so the void reads as geology.
   Only the visible band range is painted, and band positions stay anchored to world space. */
const STRATA_ORIGIN_Y = -200 * TILE_SIZE;
function drawStrataSurround(ctx, camera, cw, ch) {
  const S = TILE_SIZE;
  const mapW = GRID_W * S;
  const mapH = GRID_H * S;
  const x0 = Math.floor(-camera.x / camera.scale) - S;
  const y0 = Math.floor(-camera.y / camera.scale) - S;
  const x1 = Math.ceil((cw - camera.x) / camera.scale) + S;
  const y1 = Math.ceil((ch - camera.y) / camera.scale) + S;
  ctx.fillStyle = '#bdb6a6';
  ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
  const tones = ['rgba(92, 84, 70, 0.10)', 'rgba(58, 70, 88, 0.07)', 'rgba(124, 98, 60, 0.08)', 'rgba(38, 42, 50, 0.10)'];
  let y = STRATA_ORIGIN_Y;
  let index = 0;
  while (y < y1) {
    const bandH = (2 + ((index * 7) % 5)) * S;
    if (y + bandH > y0) {
      ctx.fillStyle = tones[index % tones.length];
      ctx.fillRect(x0, y, x1 - x0, bandH);
      ctx.fillStyle = 'rgba(34, 27, 37, 0.12)';
      ctx.fillRect(x0, y, x1 - x0, 1);
    }
    y += bandH;
    index += 1;
  }
  ctx.strokeStyle = 'rgba(34, 27, 37, 0.3)';
  ctx.lineWidth = 3;
  ctx.strokeRect(-1.5, -1.5, mapW + 3, mapH + 3);
}

/* M2: open terrain beyond the surveyed surface grid. */
function drawSurfaceSurround(ctx, camera, cw, ch) {
  const S = TILE_SIZE;
  const x0 = Math.floor(-camera.x / camera.scale) - S;
  const y0 = Math.floor(-camera.y / camera.scale) - S;
  const x1 = Math.ceil((cw - camera.x) / camera.scale) + S;
  const y1 = Math.ceil((ch - camera.y) / camera.scale) + S;
  ctx.fillStyle = '#cdd2bd';
  ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
  ctx.strokeStyle = 'rgba(58, 78, 58, 0.35)';
  ctx.lineWidth = 2;
  ctx.setLineDash([8, 6]);
  ctx.strokeRect(-1, -1, GRID_W * S + 2, GRID_H * S + 2);
  ctx.setLineDash([]);
}

/* M7: decorative trees, bushes and rocks; purely visual, so they never affect routing. */
function drawSurfaceDecor(ctx, surface) {
  const decor = Array.isArray(surface.decor) ? surface.decor : [];
  if (!decor.length) return;
  const S = TILE_SIZE;
  for (const item of decor) {
    const cx = (item.tx + 0.5) * S;
    const cy = (item.ty + 0.5) * S;
    if (item.kind === 'tree') {
      ctx.fillStyle = 'rgba(20, 28, 18, 0.22)';
      ctx.beginPath(); ctx.arc(cx + 4, cy + 5, 15, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#5f7f4a';
      ctx.beginPath(); ctx.arc(cx, cy, 15, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(34, 52, 28, 0.7)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = '#7a9a5e';
      ctx.beginPath(); ctx.arc(cx - 4, cy - 4, 7, 0, Math.PI * 2); ctx.fill();
    } else if (item.kind === 'bush') {
      ctx.fillStyle = 'rgba(20, 28, 18, 0.2)';
      ctx.beginPath(); ctx.arc(cx + 3, cy + 4, 9, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#6d8a52';
      ctx.beginPath();
      ctx.arc(cx - 4, cy, 7, 0, Math.PI * 2);
      ctx.arc(cx + 4, cy + 1, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(34, 52, 28, 0.6)';
      ctx.lineWidth = 1;
      ctx.stroke();
    } else if (item.kind === 'rock') {
      ctx.fillStyle = 'rgba(20, 28, 18, 0.2)';
      ctx.fillRect(cx - 6, cy + 4, 16, 6);
      ctx.fillStyle = '#9a978c';
      ctx.beginPath();
      ctx.moveTo(cx - 9, cy + 6); ctx.lineTo(cx - 5, cy - 6); ctx.lineTo(cx + 4, cy - 8); ctx.lineTo(cx + 10, cy + 2); ctx.lineTo(cx + 6, cy + 7);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(34, 27, 37, 0.5)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }
}

/* M4: glyphs and labels for the pre-placed surface zones. */
function drawSurfaceFeatures(ctx, surface) {
  const features = Array.isArray(surface.features) ? surface.features : [];
  if (!features.length) return;
  const S = TILE_SIZE;
  ctx.save();
  for (const feature of features) {
    const x = feature.x * S;
    const y = feature.y * S;
    const w = feature.w * S;
    const h = feature.h * S;
    const cx = x + w / 2;
    const cy = y + h / 2;
    if (feature.kind === 'helipad') {
      ctx.strokeStyle = 'rgba(34, 42, 56, 0.55)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, Math.min(w, h) / 2 - 8, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = 'rgba(34, 42, 56, 0.55)';
      ctx.font = `bold ${Math.round(Math.min(w, h) * 0.4)}px "JetBrains Mono", monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('H', cx, cy + 2);
    } else if (feature.kind === 'motorpool') {
      ctx.fillStyle = 'rgba(47, 90, 140, 0.22)';
      ctx.strokeStyle = 'rgba(34, 42, 56, 0.5)';
      ctx.lineWidth = 1.5;
      for (let bay = 0; bay < 3; bay += 1) {
        const vx = x + (2 + bay * 4.4) * S;
        const vy = y + 3 * S;
        ctx.fillRect(vx, vy, 2.6 * S, 5 * S);
        ctx.strokeRect(vx, vy, 2.6 * S, 5 * S);
      }
    } else if (feature.kind === 'evac') {
      ctx.strokeStyle = 'rgba(207, 138, 29, 0.75)';
      ctx.lineWidth = 2;
      ctx.setLineDash([7, 5]);
      ctx.strokeRect(x + 3, y + 3, w - 6, h - 6);
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.moveTo(cx - 14, cy + 8); ctx.lineTo(cx, cy - 8); ctx.lineTo(cx + 14, cy + 8);
      ctx.stroke();
    }
    ctx.font = 'bold 10px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = 'rgba(38, 50, 68, 0.72)';
    ctx.fillText(feature.label, cx, y - 6 < 12 ? y + h + 16 : y - 6);
  }
  ctx.restore();
}

/* M3: shaft hatches that link B1 and G0; each floor draws the hops that start on it. */
function drawPortals(ctx, world, activeFloor) {
  const portals = Array.isArray(world.portals) ? world.portals : [];
  if (!portals.length) return;
  const S = TILE_SIZE;
  for (const portal of portals) {
    if (activeFloor && portal.floor !== activeFloor) continue;
    const px = portal.tx * S;
    const py = portal.ty * S;
    ctx.fillStyle = '#2b313b';
    ctx.fillRect(px + 3, py + 3, S - 6, S - 6);
    ctx.strokeStyle = '#c48f32';
    ctx.lineWidth = 2;
    ctx.strokeRect(px + 4, py + 4, S - 8, S - 8);
    const cx = px + S / 2;
    const cy = py + S / 2;
    ctx.beginPath();
    ctx.moveTo(cx - 6, cy - 2); ctx.lineTo(cx, cy - 8); ctx.lineTo(cx + 6, cy - 2);
    ctx.moveTo(cx - 6, cy + 2); ctx.lineTo(cx, cy + 8); ctx.lineTo(cx + 6, cy + 2);
    ctx.stroke();
  }
}

export function renderSiteCanvas(canvas, {
  world,
  activeFloor = null,
  breachSprites = [],
  camera,
  staff,
  breaches,
  raiders = [],
  bloodMoon = null,
  fxList,
  utilitiesView,
  surveillanceView = false,
  deploymentView = false,
  deployment = {},
  deploymentSectors = [],
  patrolDraft = [],
  constructionJobs = [],
  activeTool,
  hoverTile,
  selectedStaffId,
  selectedCellId,
  pendingAnomaly,
  transfers = [],
  eventMarkers = [],
  sraRadiusMult = 1,
  tick = 0,
  now = performance.now(),
}) {
  if (!canvas || !world) return;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const cw = canvas.clientWidth || window.innerWidth;
  const ch = canvas.clientHeight || window.innerHeight;
  if (canvas.width !== Math.round(cw * dpr) || canvas.height !== Math.round(ch * dpr)) {
    canvas.width = Math.round(cw * dpr);
    canvas.height = Math.round(ch * dpr);
  }

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.save();
  ctx.scale(dpr, dpr);
  // Label cards below assume the canvas defaults; reset them so no earlier pass can leak a baseline.
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';

  // Outer blueprint parchment void
  ctx.fillStyle = '#cbc5b6';
  ctx.fillRect(0, 0, cw, ch);

  // Apply Camera Transform
  ctx.translate(camera.x, camera.y);
  ctx.scale(camera.scale, camera.scale);

  // 0. Surround: rock strata around the underground site, open terrain around the surface grid
  if (isSurfaceWorld(world)) drawSurfaceSurround(ctx, camera, cw, ch);
  else drawStrataSurround(ctx, camera, cw, ch);

  // 1. Tiles, Containment Cell Stencils & 3D Extruded Concrete Walls
  drawCachedTerrain(ctx, world, tick);
  drawFunctionalRooms(ctx, world);

  // 2. Highlight empty containment cells when placing a newly unpacked anomaly!
  if (pendingAnomaly) {
    const S = TILE_SIZE;
    world.cells.forEach((cell) => {
      if (cell.anomaly) return;
      ctx.fillStyle = tick % 10 < 5 ? 'rgba(241, 194, 83, 0.34)' : 'rgba(241, 194, 83, 0.16)';
      ctx.strokeStyle = '#c98816';
      ctx.lineWidth = 2.5;
      getCellTiles(cell).forEach(([tx, ty]) => {
        ctx.fillRect(tx * S, ty * S, S, S);
        ctx.strokeRect(tx * S + 2, ty * S + 2, S - 4, S - 4);
      });
    });
  }

  // 3. Doors & Functional Objects
  drawDoors(ctx, world, tick);
  drawObjects(ctx, world, tick, utilitiesView, sraRadiusMult);
  drawPortals(ctx, world, activeFloor);
  if (isSurfaceWorld(world)) {
    drawSurfaceFeatures(ctx, world);
    drawSurfaceDecor(ctx, world);
  }
  drawConstructionJobs(ctx, constructionJobs, tick);

  // 4. Utilities Power Grid Overlay (if toggled via U or button!)
  if (utilitiesView) {
    drawUtilitiesOverlay(ctx, world, tick);
  }

  // 5. Optional surveillance comparison, deployment sectors and patrol planning underlay.
  if (surveillanceView) {
    drawSurveillanceOverlay(ctx, world, staff);
  }
  if (deploymentView) {
    drawDeploymentOverlay(ctx, world, deployment, deploymentSectors, tick);
  }
  drawPatrolRoutes(ctx, staff, patrolDraft);

  // 6. Living Top-Down Staff Characters
  staff.forEach((st) => drawTopDownStaff(ctx, st, selectedStaffId, tick));

  // 7. Contained & Breached Top-Down Anomalies + Chaos Insurgency Raiders
  world.cells.forEach((cell) => {
    if (!cell.anomaly) return;
    const br = breaches.find((b) => b.anomalyId === cell.anomaly.id) || null;
    if (br) return; // breached anomalies follow their breach floor and are drawn by the sprite pass
    drawTopDownAnomaly(ctx, cell.anomaly, null, tick, cell.id === selectedCellId);
  });
  breachSprites.forEach(({ anomaly, breach }) => {
    drawTopDownAnomaly(ctx, anomaly, breach, tick, breach.originCellId === selectedCellId);
  });
  transfers.forEach((transfer) => drawTopDownAnomaly(ctx, transfer.anomaly, null, tick, false));
  raiders.forEach((raider) => drawTopDownRaider(ctx, raider, tick));
  drawEventMarkers(ctx, eventMarkers, tick);

  // 7. Live World Combat Beams, Door Sparks, Shockwaves & Sonar Pulses
  drawWorldFx(ctx, fxList, now);

  // 8. Build / Tool Hover Ghost Cursor
  drawHoverGhost(ctx, hoverTile, activeTool, pendingAnomaly, sraRadiusMult, world);

  ctx.restore();

  // 9. Blood Moon Risograph Crimson-Sepia Atmospheric Wash
  if (bloodMoon?.active) {
    ctx.save();
    ctx.scale(dpr, dpr);
    const wave = tick === 0 ? 0.5 : (0.5 + 0.5 * Math.sin(now * 0.0022));
    const edgeA = (bloodMoon.mitigated ? 0.1 : 0.16) + wave * (bloodMoon.mitigated ? 0.04 : 0.08);
    const bvg = ctx.createRadialGradient(cw / 2, ch / 2, Math.min(cw, ch) * 0.22, cw / 2, ch / 2, Math.max(cw, ch) * 0.68);
    bvg.addColorStop(0, `rgba(130, 26, 36, ${(bloodMoon.mitigated ? 0.03 : 0.06).toFixed(3)})`);
    bvg.addColorStop(1, `rgba(128, 22, 34, ${edgeA.toFixed(3)})`);
    ctx.fillStyle = bvg;
    ctx.fillRect(0, 0, cw, ch);
    ctx.restore();
  }

  // 10. Screen-edge Subtle Crimson Lockdown / Breach / Raid Strobe Vignette
  if (world.lockdown || breaches.length > 0 || raiders.length > 0) {
    ctx.save();
    ctx.scale(dpr, dpr);
    const pulseA = tick === 0 ? 0.12 : (0.08 + Math.abs(Math.sin(now * 0.004)) * 0.1);
    const vg = ctx.createRadialGradient(cw / 2, ch / 2, Math.min(cw, ch) * 0.35, cw / 2, ch / 2, Math.max(cw, ch) * 0.65);
    vg.addColorStop(0, 'rgba(181, 32, 32, 0)');
    vg.addColorStop(1, `rgba(181, 32, 32, ${pulseA.toFixed(3)})`);
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, cw, ch);
    ctx.restore();
  }
}
