import { findPath, getCellDoors, SITE_ANCHORS } from './pa-world.js';

const worldCache = new WeakMap();
let totalHits = 0;
let totalMisses = 0;

function cellCenter(cell) {
  if (Array.isArray(cell.tiles) && cell.tiles.length > 0) {
    const sum = cell.tiles.reduce(function (acc, point) {
      return { x: acc.x + point[0] + 0.5, y: acc.y + point[1] + 0.5 };
    }, { x: 0, y: 0 });
    return { x: sum.x / cell.tiles.length, y: sum.y / cell.tiles.length };
  }
  return { x: (cell.x1 + cell.x2 + 1) / 2, y: (cell.y1 + cell.y2 + 1) / 2 };
}

function cellSignature(cell) {
  return [cell.id, cell.x1, cell.y1, cell.x2, cell.y2,
    JSON.stringify(cell.tiles || null), JSON.stringify(cell.doorTiles || null)].join(':');
}

export function getTopologySignature(world) {
  let hash = 2166136261;
  function mix(value) {
    const text = String(value);
    for (let i = 0; i < text.length; i += 1) {
      hash ^= text.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
  }
  world.tiles.forEach(function (row) {
    for (let x = 0; x < row.length; x += 1) mix(row[x]);
  });
  world.doors.forEach(function (door) {
    mix([door.id, door.tx, door.ty, door.type, door.hp, door.broken, door.powered].join(','));
  });
  world.cells.forEach(function (cell) { mix(cellSignature(cell)); });
  return (hash >>> 0).toString(36);
}

function getWorldCache(world) {
  const signature = getTopologySignature(world);
  let cache = worldCache.get(world);
  if (!cache || cache.signature !== signature) {
    cache = { signature: signature, containment: new Map() };
    worldCache.set(world, cache);
  }
  return cache;
}

export function isContainmentOperationalCached(world, cell, options) {
  if (!cell) return false;
  const entranceTiles = options?.entranceTiles || SITE_ANCHORS.entranceTiles;
  const doors = getCellDoors(world, cell);
  if (doors.length === 0 || !doors.every(function (door) {
    return !door.broken && door.hp > 0 && (door.type !== 'remote' || door.powered);
  })) return false;
  const cache = getWorldCache(world);
  const key = cellSignature(cell);
  if (cache.containment.has(key)) {
    totalHits += 1;
    return cache.containment.get(key);
  }
  totalMisses += 1;
  const center = cellCenter(cell);
  const result = entranceTiles.some(function (point) {
    return Boolean(findPath(world, center.x, center.y, point[0], point[1], {
      actorKind: 'breach', allowBashDoors: true,
    }));
  });
  cache.containment.set(key, result);
  return result;
}

export function getTopologyCacheStats() {
  return { hits: totalHits, misses: totalMisses };
}
