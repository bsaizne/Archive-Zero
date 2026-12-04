import {
  T_BEDROCK,
  T_FLOOR,
  T_WALL,
  T_ISOLATION,
  DOOR_SPECS,
  OBJECT_SPECS,
  inBounds,
  getDoorAt,
  getObjectAt,
  getCellAt,
  findPath,
  recomputePowerGrid,
  refreshCellIsolation,
  isDclassBlockTile,
} from './pa-world.js';

const BASE_JOB_SPECS = {
  wall: { label: '混凝土墙', cost: 10, duration: 1.4 },
  demolish: { label: '开挖/拆墙', cost: 5, duration: 1.8 },
  isolation: { label: '铅壁隔离地', cost: 20, duration: 1.2 },
  cable: { label: '供电电缆', cost: 5, duration: 0.8 },
};

const OBJECT_DURATIONS = {
  generator: 4,
  capacitor: 2.2,
  sra: 3,
  faraday: 3,
  bed: 2.4,
  camera: 1.8,
  security: 3,
  research_desk: 2.8,
  armory_rack: 2.6,
  damper: 2.5,
  cryo_vent: 2.6,
};

export function getConstructionSpec(tool) {
  if (BASE_JOB_SPECS[tool]) return { ...BASE_JOB_SPECS[tool] };
  if (tool.startsWith('door_')) {
    const spec = DOOR_SPECS[tool.slice(5)];
    if (!spec) return null;
    return {
      label: spec.name,
      cost: spec.cost,
      duration: tool === 'door_std' ? 2 : tool === 'door_blast' ? 3 : 3.6,
    };
  }
  if (tool.startsWith('obj_')) {
    const type = tool.slice(4);
    const spec = OBJECT_SPECS[type];
    if (!spec) return null;
    return { label: spec.name, cost: spec.cost, duration: OBJECT_DURATIONS[type] || 2.5 };
  }
  return null;
}

export function isConstructionTool(tool) {
  return Boolean(getConstructionSpec(tool));
}

function inferDoorOrientation(world, tx, ty) {
  const leftWall = inBounds(tx - 1, ty) && world.tiles[ty][tx - 1] === T_WALL;
  const rightWall = inBounds(tx + 1, ty) && world.tiles[ty][tx + 1] === T_WALL;
  return leftWall || rightWall ? 'h' : 'v';
}

export function validateConstructionJob(world, job) {
  const spec = getConstructionSpec(job.tool);
  if (!spec) return { ok: false, reason: '未知施工类型。' };
  const { tx, ty, tool } = job;
  if (!inBounds(tx, ty)) return { ok: false, reason: '超出建筑边界。' };
  if (isDclassBlockTile(tx, ty)) return { ok: false, reason: 'D 级监舍是预置监管设施，不可改造。' };
  const tile = world.tiles[ty][tx];

  if (tool === 'wall') {
    if (tile === T_WALL) return { ok: false, reason: '该处已经有墙体。' };
    if (getDoorAt(world, tx, ty) || getObjectAt(world, tx, ty) || getCellAt(world, tx, ty)?.anomaly) {
      return { ok: false, reason: '该处被门禁、设施或异常占用，无法筑墙。' };
    }
  } else if (tool === 'demolish') {
    if (!getDoorAt(world, tx, ty) && tile !== T_WALL && tile !== T_BEDROCK) {
      return { ok: false, reason: '该处没有可开挖或拆除的结构。' };
    }
  } else if (tool === 'isolation') {
    if (tile === T_WALL || tile === T_BEDROCK || tile === T_ISOLATION) {
      return { ok: false, reason: '该处无法铺设铅壁隔离地板。' };
    }
  } else if (tool === 'cable') {
    if (world.cables[ty][tx]) return { ok: false, reason: '该处已经铺设电缆。' };
  } else if (tool.startsWith('door_')) {
    if (getDoorAt(world, tx, ty)) return { ok: false, reason: '该处已经安装门禁。' };
    if (getObjectAt(world, tx, ty) || getCellAt(world, tx, ty)?.anomaly) return { ok: false, reason: '该处被设施或异常占用，无法安装门禁。' };
  } else if (tool.startsWith('obj_')) {
    if (tile === T_WALL || tile === T_BEDROCK || getObjectAt(world, tx, ty) || getDoorAt(world, tx, ty)) {
      return { ok: false, reason: '请将设施放置在空旷的室内地板上。' };
    }
  }

  return { ok: true, cost: tool === 'demolish' && getDoorAt(world, tx, ty) ? 0 : spec.cost };
}

export function createConstructionJob({ id, seq, tool, tx, ty, cost, world }) {
  const spec = getConstructionSpec(tool);
  if (!spec) return null;
  return {
    id,
    seq,
    tool,
    tx,
    ty,
    label: spec.label,
    cost: cost ?? spec.cost,
    duration: spec.duration,
    elapsed: 0,
    status: 'queued',
    assignedStaffId: null,
    retryAt: 0,
    orient: tool.startsWith('door_') ? inferDoorOrientation(world, tx, ty) : null,
  };
}

export function findConstructionPath(world, staff, job, options = {}) {
  const targetTile = world.tiles[job.ty]?.[job.tx];
  const needsAdjacent = job.tool === 'wall' || job.tool === 'demolish' || targetTile === T_WALL || targetTile === T_BEDROCK;
  const targets = needsAdjacent
    ? [[1, 0], [-1, 0], [0, 1], [0, -1]]
        .map(([dx, dy]) => ({ tx: job.tx + dx, ty: job.ty + dy }))
        .filter(({ tx, ty }) => inBounds(tx, ty) && world.tiles[ty][tx] !== T_WALL && world.tiles[ty][tx] !== T_BEDROCK)
    : [{ tx: job.tx, ty: job.ty }];

  let best = null;
  targets.forEach(({ tx, ty }) => {
    const path = findPath(world, staff.x, staff.y, tx, ty, { actorKind: 'staff', ...options });
    if (path && (!best || path.length < best.length)) best = path;
  });
  return best;
}

export function applyConstructionJob(world, job) {
  const validation = validateConstructionJob(world, job);
  if (!validation.ok) return validation;
  const { tx, ty, tool } = job;
  let affectsContainment = false;
  let needsPower = false;

  if (tool === 'wall') {
    world.tiles[ty][tx] = T_WALL;
    affectsContainment = true;
  } else if (tool === 'demolish') {
    const door = getDoorAt(world, tx, ty);
    if (door) {
      world.doors = world.doors.filter((d) => d.id !== door.id);
      world.cells.forEach((cell) => {
        if (cell.doorTiles) cell.doorTiles = cell.doorTiles.filter(([x, y]) => x !== tx || y !== ty);
      });
    }
    affectsContainment = true;
    world.tiles[ty][tx] = T_FLOOR;
  } else if (tool === 'isolation') {
    world.tiles[ty][tx] = T_ISOLATION;
  } else if (tool === 'cable') {
    world.cables[ty][tx] = 1;
    recomputePowerGrid(world);
  } else if (tool.startsWith('door_')) {
    const type = tool.slice(5);
    const spec = DOOR_SPECS[type];
    world.tiles[ty][tx] = T_FLOOR;
    world.doors.push({
      id: `door-${tx}-${ty}-${job.id}`,
      tx,
      ty,
      type,
      orient: job.orient || inferDoorOrientation(world, tx, ty),
      label: spec.name,
      hp: spec.maxHp,
      maxHp: spec.maxHp,
      broken: false,
      mode: 'auto',
      openAmt: 0,
      powered: false,
    });
    world.cells.forEach((cell) => {
      const touchesDoor = Array.isArray(cell.tiles) && cell.tiles.some(([x, y]) => Math.abs(x - tx) + Math.abs(y - ty) === 1);
      if (!touchesDoor) return;
      const doors = new Set((cell.doorTiles || []).map(([x, y]) => x + ',' + y));
      doors.add(tx + ',' + ty);
      cell.doorTiles = [...doors].map((key) => key.split(',').map(Number));
    });
    needsPower = type === 'remote';
    recomputePowerGrid(world);
  } else if (tool.startsWith('obj_')) {
    const type = tool.slice(4);
    const spec = OBJECT_SPECS[type];
    world.objects.push({
      id: `obj-${job.id}`,
      type,
      tx,
      ty,
      hp: spec.maxHp,
      maxHp: spec.maxHp,
      damaged: false,
      powered: false,
    });
    needsPower = Boolean(spec.needsPower);
    recomputePowerGrid(world);
  }

  if (affectsContainment || tool === 'isolation' || tool.startsWith('door_')) refreshCellIsolation(world);
  return { ok: true, affectsContainment, needsPower, label: job.label };
}
