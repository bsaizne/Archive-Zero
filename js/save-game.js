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

export function normalizeRunSnapshot(input, { width = 56, height = 36 } = {}) {
  assert(isObject(input), 'Save root must be an object');
  assert(input.version === 9, 'Unsupported save version');
  const snapshot = structuredClone(input);
  assert(isObject(snapshot.world), 'Missing world snapshot');
  validateGrid(snapshot.world, 'tiles', width, height, 6);
  validateGrid(snapshot.world, 'cables', width, height, 1);
  validatePositioned(snapshot.world.doors || [], 'doors', width, height);
  assert(Array.isArray(snapshot.world.cells), 'Invalid cells collection');
  if ('rooms' in snapshot.world && snapshot.world.rooms !== undefined) {
    assert(Array.isArray(snapshot.world.rooms), 'Invalid rooms collection');
  }
  assert(Array.isArray(snapshot.world.objects), 'Invalid objects collection');
  snapshot.world.objects.forEach((object) => {
    assert(isObject(object) && Number.isInteger(object.tx) && Number.isInteger(object.ty), 'Invalid object entry');
    assert(object.tx >= 0 && object.ty >= 0 && object.tx < width && object.ty < height, 'Out-of-bounds object');
  });
  assert(Array.isArray(snapshot.staff), 'Invalid staff collection');
  snapshot.staff.forEach((staff) => {
    assert(isObject(staff) && typeof staff.id === 'string' && typeof staff.kind === 'string', 'Invalid staff identity');
    assert(Number.isFinite(staff.x) && Number.isFinite(staff.y), 'Invalid staff position');
    assert(!('san' in staff) || Number.isFinite(staff.san), 'Invalid staff SAN');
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
    });
  }
  if ('goiState' in snapshot && snapshot.goiState !== null && snapshot.goiState !== undefined) {
    assert(isObject(snapshot.goiState), 'Invalid goiState object');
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
