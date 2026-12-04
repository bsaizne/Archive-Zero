import { DEFAULT_FLOOR, isFloorId } from './floors.js';
import { GRID_W, GRID_H, LEGACY_GRID, T_GROUND, SURFACE_TILE_MAX } from './pa-world.js';

function assert(condition, message) {
  if (!condition) throw new Error(message);
}
function isObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}
function validateGrid(world, key, width, height, maxValue) {
  const grid = world[key];
  assert(Array.isArray(grid) && grid.length === height, 'Invalid ' + key + ' height');
  grid.forEach((row) => {
    assert(Array.isArray(row) && row.length === width, 'Invalid ' + key + ' row width');
    row.forEach((value) => assert(Number.isInteger(value) && value >= 0 && value <= maxValue, 'Invalid ' + key + ' cell value'));
  });
}
function validatePositioned(items, key, width, height) {
  assert(Array.isArray(items), 'Invalid ' + key + ' collection');
  items.forEach((item) => {
    assert(isObject(item), 'Invalid ' + key + ' entry');
    assert(Number.isInteger(item.tx) && Number.isInteger(item.ty), 'Invalid ' + key + ' coordinates');
    assert(item.tx >= 0 && item.ty >= 0 && item.tx < width && item.ty < height, 'Out-of-bounds ' + key + ' entry');
  });
}

/* v9 saves predate the two-floor work, so a missing floor means B1; an unknown floor is a corrupt save. */
function normalizeEntityFloor(entity, key) {
  if (!isObject(entity)) return;
  if (entity.floor === undefined || entity.floor === null) {
    entity.floor = DEFAULT_FLOOR;
    return;
  }
  assert(isFloorId(entity.floor), 'Invalid ' + key + ' floor');
}

function validatePortals(portals, key, width, height) {
  assert(Array.isArray(portals), 'Invalid ' + key + ' portals collection');
  portals.forEach((portal) => {
    assert(isObject(portal), 'Invalid ' + key + ' portal entry');
    assert(Number.isInteger(portal.tx) && Number.isInteger(portal.ty), 'Invalid ' + key + ' portal coordinates');
    assert(portal.tx >= 0 && portal.ty >= 0 && portal.tx < width && portal.ty < height, 'Out-of-bounds ' + key + ' portal');
    assert(isFloorId(portal.floor) && isFloorId(portal.toFloor), 'Invalid ' + key + ' portal floor');
    assert(Number.isInteger(portal.toTx) && Number.isInteger(portal.toTy), 'Invalid ' + key + ' portal target coordinates');
    assert(portal.toTx >= 0 && portal.toTy >= 0 && portal.toTx < width && portal.toTy < height, 'Out-of-bounds ' + key + ' portal target');
  });
}

/* Saves written on the original 56×36 grid are padded into the current grid and stay version 9.
   A later map growth only needs another legacy size and the same padding step. */
function isLegacyGrid(grid) {
  return Array.isArray(grid) && grid.length === LEGACY_GRID.height
    && grid.every((row) => Array.isArray(row) && row.length === LEGACY_GRID.width);
}

function migrateGrid(grid, width, height, fill = 0) {
  if (width <= LEGACY_GRID.width && height <= LEGACY_GRID.height) return grid;
  if (!isLegacyGrid(grid)) return grid;
  const padded = grid.map((row) => row.concat(new Array(width - LEGACY_GRID.width).fill(fill)));
  while (padded.length < height) padded.push(new Array(width).fill(fill));
  return padded;
}

export function normalizeRunSnapshot(input, { width = GRID_W, height = GRID_H } = {}) {
  assert(isObject(input), 'Save root must be an object');
  assert(input.version === 9, 'Unsupported save version');
  const snapshot = structuredClone(input);
  assert(isObject(snapshot.world), 'Missing world snapshot');
  snapshot.world.tiles = migrateGrid(snapshot.world.tiles, width, height);
  snapshot.world.cables = migrateGrid(snapshot.world.cables, width, height);
  snapshot.world.width = width;
  snapshot.world.height = height;
  validateGrid(snapshot.world, 'tiles', width, height, 6);
  validateGrid(snapshot.world, 'cables', width, height, 1);
  validatePositioned(snapshot.world.doors || [], 'doors', width, height);
  assert(Array.isArray(snapshot.world.cells), 'Invalid cells collection');
  if ('rooms' in snapshot.world && snapshot.world.rooms !== undefined) {
    assert(Array.isArray(snapshot.world.rooms), 'Invalid rooms collection');
  }
  assert(Array.isArray(snapshot.world.objects), 'Invalid objects collection');
  if ('portals' in snapshot.world && snapshot.world.portals !== undefined) {
    validatePortals(snapshot.world.portals, 'world', width, height);
  }
  snapshot.world.objects.forEach((object) => {
    assert(isObject(object) && Number.isInteger(object.tx) && Number.isInteger(object.ty), 'Invalid object entry');
    assert(object.tx >= 0 && object.ty >= 0 && object.tx < width && object.ty < height, 'Out-of-bounds object');
  });
  assert(Array.isArray(snapshot.staff), 'Invalid staff collection');
  snapshot.staff.forEach((staff) => {
    assert(isObject(staff) && typeof staff.id === 'string' && typeof staff.kind === 'string', 'Invalid staff identity');
    assert(Number.isFinite(staff.x) && Number.isFinite(staff.y), 'Invalid staff position');
    assert(!('san' in staff) || Number.isFinite(staff.san), 'Invalid staff SAN');
    normalizeEntityFloor(staff, 'staff');
  });
  ['cycle', 'cycleElapsed', 'lastSettledCycle', 'simulationTime', 'funds', 'hume'].forEach((key) => {
    if (key in snapshot) assert(Number.isFinite(Number(snapshot[key])), 'Invalid numeric field: ' + key);
  });
  ['breaches', 'raiders', 'eventQueue', 'eventLog', 'recentEventIds', 'timedEvents', 'constructionJobs', 'patrolDraft'].forEach((key) => {
    if (key in snapshot) assert(Array.isArray(snapshot[key]), 'Invalid array field: ' + key);
  });
  if (Array.isArray(snapshot.raiders)) {
    snapshot.raiders.forEach((raider) => {
      assert(isObject(raider) && typeof raider.id === 'string' && typeof raider.role === 'string', 'Invalid raider identity');
      assert(Number.isFinite(raider.x) && Number.isFinite(raider.y), 'Invalid raider position');
      assert(Number.isFinite(raider.hp) && Number.isFinite(raider.maxHp) && raider.maxHp > 0, 'Invalid raider HP');
      normalizeEntityFloor(raider, 'raider');
    });
  }
  if (Array.isArray(snapshot.breaches)) {
    snapshot.breaches.forEach((breach) => {
      assert(isObject(breach), 'Invalid breach entry');
      normalizeEntityFloor(breach, 'breach');
    });
  }
  if (isObject(snapshot.transfer)) {
    normalizeEntityFloor(snapshot.transfer, 'transfer');
    normalizeEntityFloor(snapshot.transfer.anomaly, 'transfer anomaly');
  }
  if (isObject(snapshot.deferredAnomaly)) {
    normalizeEntityFloor(snapshot.deferredAnomaly.transfer, 'deferred transfer');
    normalizeEntityFloor(snapshot.deferredAnomaly.transfer?.anomaly, 'deferred anomaly');
  }
  if ('goiState' in snapshot && snapshot.goiState !== null && snapshot.goiState !== undefined) {
    assert(isObject(snapshot.goiState), 'Invalid goiState object');
  }
  if ('surface' in snapshot && snapshot.surface !== null && snapshot.surface !== undefined) {
    const surface = snapshot.surface;
    assert(isObject(surface), 'Invalid surface object');
    assert(isFloorId(surface.floor) && surface.floor !== DEFAULT_FLOOR, 'Invalid surface floor');
    surface.tiles = migrateGrid(surface.tiles, width, height, T_GROUND);
    validateGrid(surface, 'tiles', width, height, SURFACE_TILE_MAX);
    validatePositioned(surface.doors || [], 'surface doors', width, height);
    assert(Array.isArray(surface.cells), 'Invalid surface cells collection');
    if ('rooms' in surface && surface.rooms !== undefined) {
      assert(Array.isArray(surface.rooms), 'Invalid surface rooms collection');
    }
    assert(Array.isArray(surface.objects), 'Invalid surface objects collection');
    surface.objects.forEach((object) => {
      assert(isObject(object) && Number.isInteger(object.tx) && Number.isInteger(object.ty), 'Invalid surface object entry');
      assert(object.tx >= 0 && object.ty >= 0 && object.tx < width && object.ty < height, 'Out-of-bounds surface object');
    });
    if ('portals' in surface && surface.portals !== undefined) {
      validatePortals(surface.portals, 'surface', width, height);
    }
    if ('features' in surface && surface.features !== undefined) {
      assert(Array.isArray(surface.features), 'Invalid surface features collection');
      surface.features.forEach((feature) => {
        assert(isObject(feature) && typeof feature.id === 'string' && typeof feature.kind === 'string', 'Invalid surface feature entry');
        assert(Number.isInteger(feature.x) && Number.isInteger(feature.y) && Number.isInteger(feature.w) && Number.isInteger(feature.h), 'Invalid surface feature bounds');
        assert(feature.x >= 0 && feature.y >= 0 && feature.x + feature.w <= width && feature.y + feature.h <= height, 'Out-of-bounds surface feature');
      });
    }
    if ('decor' in surface && surface.decor !== undefined) {
      assert(Array.isArray(surface.decor), 'Invalid surface decor collection');
      surface.decor.forEach((item) => {
        assert(isObject(item) && typeof item.kind === 'string', 'Invalid surface decor entry');
        assert(Number.isInteger(item.tx) && Number.isInteger(item.ty), 'Invalid surface decor coordinates');
        assert(item.tx >= 0 && item.ty >= 0 && item.tx < width && item.ty < height, 'Out-of-bounds surface decor');
      });
    }
  }
  if ('difficulty' in snapshot && snapshot.difficulty !== null && snapshot.difficulty !== undefined) {
    assert(typeof snapshot.difficulty === 'string', 'Invalid difficulty field');
  }
  if ('deployment' in snapshot && snapshot.deployment !== null && snapshot.deployment !== undefined) {
    assert(isObject(snapshot.deployment), 'Invalid deployment object');
  }
  if ('grants' in snapshot && snapshot.grants !== null && snapshot.grants !== undefined) {
    assert(isObject(snapshot.grants), 'Invalid grants object');
  }
  return snapshot;
}

export function normalizeMetaSnapshot(input, {
  allowedAnomalies = [],
  allowedRecipes = [],
  defaultAnomaly = null,
} = {}) {
  const source = isObject(input) ? input : {};
  const anomalySet = new Set(allowedAnomalies);
  const recipeSet = new Set(allowedRecipes);
  const discoveredAnomalies = Array.isArray(source.discoveredAnomalies)
    ? [...new Set(source.discoveredAnomalies.filter((code) => anomalySet.has(code)))]
    : [];
  if (defaultAnomaly && anomalySet.has(defaultAnomaly) && !discoveredAnomalies.includes(defaultAnomaly)) {
    discoveredAnomalies.unshift(defaultAnomaly);
  }
  const discoveredRecipes = Array.isArray(source.discoveredRecipes)
    ? [...new Set(source.discoveredRecipes.filter((id) => recipeSet.has(id)))]
    : [];
  return {
    discoveredAnomalies,
    discoveredRecipes,
    bestCycle: Number.isFinite(Number(source.bestCycle)) ? Math.max(1, Math.floor(Number(source.bestCycle))) : 1,
    totalBreachesSuppressed: Number.isFinite(Number(source.totalBreachesSuppressed)) ? Math.max(0, Math.floor(Number(source.totalBreachesSuppressed))) : 0,
  };
}
